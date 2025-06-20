from flask import Blueprint, jsonify, render_template, request, make_response, send_from_directory
from datetime import datetime, timedelta
import subprocess
import json
from functools import lru_cache
import time
from config import Config

bp = Blueprint('main', __name__)

def execute_ssh_command(server, command):
    """Execute SSH command using subprocess"""
    ssh_command = [
        'sshpass', '-p', server['password'],
        'ssh', '-o', 'StrictHostKeyChecking=no',
        '-o', 'ConnectTimeout=5',
        f"{server['username']}@{server['ip']}",
        command
    ]
    
    try:
        result = subprocess.run(
            ssh_command,
            capture_output=True,
            text=True,
            timeout=5
        )
        if result.returncode == 0:
            return result.stdout.strip()
        return None
    except subprocess.TimeoutExpired:
        return None
    except Exception as e:
        print(f"Error executing command: {e}")
        return None

def get_memory_status(usage_percent):
    """Return memory status based on usage percentage"""
    if usage_percent >= 90:
        return 'critical'
    elif usage_percent >= 70:
        return 'warning'
    elif usage_percent >= 50:
        return 'moderate'
    else:
        return 'normal'

def get_storage_status(usage_percent):
    """Return storage status based on usage percentage"""
    if usage_percent >= 90:
        return 'critical'
    elif usage_percent >= 80:
        return 'warning'
    elif usage_percent >= 60:
        return 'moderate'
    else:
        return 'normal'

@bp.route('/')
def index():
    return render_template('index.html')

@bp.route('/static/<path:filename>')
def static_files(filename):
    response = make_response(send_from_directory('static', filename))
    response.headers['Cache-Control'] = 'public, max-age=3600'
    return response

@bp.route('/api/time')
def get_time():
    response = jsonify({
        'timestamp': datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S'),
        'timezone': 'UTC'
    })
    response.headers['Cache-Control'] = 'no-store, must-revalidate'
    return response

@lru_cache(maxsize=1)
def get_cached_server_status():
    servers = []
    for server in Config.SERVERS:
        try:
            # Test connection
            test_cmd = "echo 'ok'"
            status = execute_ssh_command(server, test_cmd)
            
            if status == 'ok':
                # Get memory info
                memory_cmd = "free -b | grep Mem"
                memory_output = execute_ssh_command(server, memory_cmd)
                memory = None
                if memory_output:
                    parts = memory_output.split()
                    total = int(parts[1])
                    used = int(parts[2])
                    free = int(parts[3])
                    shared = int(parts[4])
                    buffers = int(parts[5])
                    cached = int(parts[6])
                    
                    real_used = used - buffers - cached
                    usage_percent = (real_used / total) * 100
                    
                    memory = {
                        'total': total,
                        'used': used,
                        'free': free,
                        'shared': shared,
                        'buffers': buffers,
                        'cached': cached,
                        'real_used': real_used,
                        'usage_percent': round(usage_percent, 1),
                        'status': get_memory_status(usage_percent)
                    }

                # Get storage info
                storage_cmd = "df -h | tail -n +2"
                storage_output = execute_ssh_command(server, storage_cmd)
                storage = []
                if storage_output:
                    for line in storage_output.splitlines():
                        parts = line.split()
                        if len(parts) >= 6:
                            usage_percent = float(parts[4].rstrip('%'))
                            storage.append({
                                'filesystem': parts[0],
                                'size': parts[1],
                                'used': parts[2],
                                'available': parts[3],
                                'percent': usage_percent,
                                'mountpoint': parts[5],
                                'status': get_storage_status(usage_percent)
                            })

                # Get SSH connections
                ssh_cmd = "who | awk '{print $1,$5}'"
                ssh_output = execute_ssh_command(server, ssh_cmd)
                ssh_connections = []
                if ssh_output:
                    for line in ssh_output.splitlines():
                        if '(' in line and ')' in line:
                            user, ip_with_parens = line.split()
                            ip = ip_with_parens.strip('()')
                            ssh_connections.append({'user': user, 'ip': ip})

                # Get running services
                services_cmd = "systemctl list-units --type=service --state=running --no-legend | awk '{print $1,$4}'"
                services_output = execute_ssh_command(server, services_cmd)
                services = []
                if services_output:
                    for line in services_output.splitlines():
                        parts = line.split(None, 1)
                        if len(parts) == 2:
                            service_name, description = parts
                            services.append({
                                'name': service_name.replace('.service', ''),
                                'description': description
                            })

                # Get CPU info
                cpu_cmd = "top -bn1 | grep '%Cpu' | awk '{print $2}'"
                cpu_output = execute_ssh_command(server, cpu_cmd)
                cpu = float(cpu_output) if cpu_output else None

                servers.append({
                    'name': server['name'],
                    'status': 'online',
                    'memory': memory,
                    'storage': storage,
                    'ssh_connections': ssh_connections,
                    'services': services,
                    'cpu': cpu
                })
            else:
                servers.append({
                    'name': server['name'],
                    'status': 'offline',
                    'error': 'Connection failed'
                })
        except Exception as e:
            servers.append({
                'name': server['name'],
                'status': 'offline',
                'error': str(e)
            })
    
    return {'servers': servers, 'timestamp': time.time()}

@bp.route('/api/status')
def get_status():
    cached_status = get_cached_server_status()
    if time.time() - cached_status['timestamp'] > Config.CACHE_TIMEOUT:
        get_cached_server_status.cache_clear()
        cached_status = get_cached_server_status()
    
    # Add group information to each server
    for server in cached_status['servers']:
        # Find which group this server belongs to
        for group, servers in Config.SERVER_GROUPS.items():
            if any(s['name'] == server['name'] for s in servers):
                server['group'] = group
                break
    
    response = jsonify(cached_status)
    response.headers['Cache-Control'] = 'public, max-age=30'
    return response


@bp.route('/api/user_services', methods=['POST'])
def user_services():
    data = request.get_json()
    if not data or 'server' not in data:
        return jsonify({'success': False, 'error': 'Missing parameters'}), 400

    # Find the server config by name or IP
    server = next((s for s in Config.SERVERS if s['name'] == data['server'] or s['ip'] == data['server']), None)
    if not server:
        return jsonify({'success': False, 'error': 'Server not found'}), 404

    # Run the SSH command remotely to get user services info
    remote_cmd = """
who | awk '{print $1, $2, $3, $4, $5}' | tr -d '()' | while read user tty date time ip; do ps -ft "$tty" | awk -v u="$user" -v i="$ip" -v d="$date" -v t="$time" 'NR>1 {printf "USER=%s IP=%s LOGIN=%s %s TTY=%s PID=%s CMD=%s\\n", u, i, d, t, $2, $1, substr($0, index($0,$8))}'; done
"""

    output = execute_ssh_command(server, remote_cmd)
    process_list = []
    if output:
        for line in output.splitlines():
            parts = line.split()
            try:
                user = parts[0].split('=')[1]
                ip = parts[1].split('=')[1]
                login_date = parts[2].split('=')[1]
                login_time = parts[3]
                tty = parts[4].split('=')[1]
                pid = parts[5].split('=')[1]
                cmd = ' '.join(parts[6:])[4:]  # Remove "CMD="

                process_list.append({
                    "user": user,
                    "ip": ip,
                    "login_date": login_date,
                    "login_time": login_time,
                    "tty": tty,
                    "pid": pid,
                    "cmd": cmd
                })
            except Exception:
                continue

    return jsonify({"success": True, "processes": process_list})

@bp.route('/api/kick_ssh', methods=['POST'])
def kick_ssh_user():
    data = request.get_json()
    if not data or 'server' not in data or 'ip' not in data:
        return jsonify({'success': False, 'error': 'Missing parameters'})
    
    server = next((s for s in Config.SERVERS if s['name'].replace(' ', '-').lower() == data['server']), None)
    if not server:
        return jsonify({'success': False, 'error': 'Server not found'})

    try:
        cmd = f"who | grep {data['ip']} | awk '{{print $2}}' | xargs -r pkill -9 -t"
        result = execute_ssh_command(server, cmd)
        return jsonify({'success': True})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})