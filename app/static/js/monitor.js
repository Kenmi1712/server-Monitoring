// --- Helper Functions ---

function getCPUStatus(cpuPercent) {
    if (cpuPercent === null || cpuPercent === undefined) return '';
    const cpu = parseFloat(cpuPercent);
    if (isNaN(cpu)) return '';
    if (cpu >= 90) return 'critical';
    if (cpu >= 70) return 'warning';
    if (cpu >= 50) return 'moderate';
    return 'normal';
}

function calculateMemoryPercent(used, total) {
    if (!used || !total || isNaN(used) || isNaN(total) || total === 0) {
        return 0;
    }
    used = Math.max(0, parseFloat(used));
    total = Math.max(0, parseFloat(total));
    const percent = (used / total) * 100;
    return Math.max(0, Math.min(100, percent));
}

function formatBytes(bytes, decimals = 2) {
    if (bytes === null || bytes === undefined || isNaN(bytes)) return 'N/A';

    // Convert string to number and handle scientific notation
    bytes = Number(bytes);
    if (isNaN(bytes) || bytes === 0) return 'N/A';

    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];

    // Handle very small numbers
    if (bytes < 1) return '0 B';

    const i = Math.floor(Math.log(bytes) / Math.log(k));

    // Ensure we don't exceed our sizes array
    const sizeIndex = Math.min(i, sizes.length - 1);

    return parseFloat((bytes / Math.pow(k, sizeIndex)).toFixed(dm)) + ' ' + sizes[sizeIndex];
}


function getStorageBarColor(status) {
    switch (status) {
        case 'critical':
            return '#f44336';
        case 'warning':
            return '#ff9800';
        case 'moderate':
            return '#2196F3';
        case 'normal':
            return '#4caf50';
        default:
            return '#b3b3b3';
    }
}

function calculateFreeSpace(total, used) {
    if (total === null || used === null) return null;
    const free = total - used;
    return free >= 0 ? free : null;
}

function validateStorageData(drive) {
    // Convert values to proper bytes
    const convertToBytes = (value) => {
        if (value === null || value === undefined || value === '') return null;
        const num = Number(value);
        return isNaN(num) ? null : num;
    };

    // Process the drive data
    const size = convertToBytes(drive.size);
    const used = convertToBytes(drive.used);
    const free = convertToBytes(drive.free);
    const percent = parseFloat(drive.percent);

    return {
        mountpoint: drive.mountpoint || 'Unknown',
        filesystem: drive.filesystem || 'Unknown',
        size: size,
        used: used,
        free: free,
        percent: !isNaN(percent) ? percent : 0,
        status: drive.status || 'normal'
    };
}


function validateMemoryData(memory) {
    if (!memory) return null;
    return {
        total: Number(memory.total) || 0,
        used: Number(memory.used) || 0,
        free: Number(memory.free) || 0,
        buffers: Number(memory.buffers) || 0,
        cached: Number(memory.cached) || 0,
        status: memory.status || 'normal'
    };
}

function drawMemoryPieChart(canvas, memoryData) {
    if (!canvas || !memoryData) return;
    const existingChart = Chart.getChart(canvas);
    if (existingChart) existingChart.destroy();
    const ctx = canvas.getContext('2d');
    const total = Math.abs(parseFloat(memoryData.total)) || 0;
    const used = Math.max(0, parseFloat(memoryData.used));
    const cached = Math.max(0, parseFloat(memoryData.cached));
    const buffers = Math.max(0, parseFloat(memoryData.buffers));
    const free = Math.max(0, parseFloat(memoryData.free));
    const data = [
        Math.max(0, Math.min(used, total)),
        Math.max(0, Math.min(cached, total)),
        Math.max(0, Math.min(buffers, total)),
        Math.max(0, Math.min(free, total))
    ];
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Used', 'Cached', 'Buffers', 'Free'],
            datasets: [{
                data: data,
                backgroundColor: [
                    '#e57373', // Used - Soft Red
                    '#64b5f6', // Cached - Soft Blue
                    '#fff176', // Buffers - Soft Yellow
                    '#81c784' // Free - Soft Green
                ],
                borderWidth: 1.5,
                borderColor: 'rgba(0,0,0,0.09)',
                hoverBorderColor: '#fff',
                hoverBorderWidth: 2,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '63%',
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(22,22,22,0.98)',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    borderColor: 'rgba(200,200,200,0.16)',
                    borderWidth: 1.2,
                    cornerRadius: 6,
                    padding: 12,
                    callbacks: {
                        label: (context) => {
                            const value = context.raw;
                            const percentage = calculateMemoryPercent(value, total);
                            return `${context.label}: ${formatBytes(value)} (${percentage.toFixed(1)}%)`;
                        }
                    }
                }
            },
            animation: {
                animateScale: true,
                animateRotate: true
            }
        }
    });
}

// --- API and UI Functions ---

function updateTimeDisplay() {
    fetch('/api/time')
        .then(response => response.json())
        .then(data => {
            const timeElement = document.getElementById('current-time');
            if (timeElement && data.timestamp) {
                // Assume data.timestamp is "YYYY-MM-DD HH:MM:SS" in UTC
                // Parse as UTC
                const [dateStr, timeStr] = data.timestamp.split(' ');
                const [year, month, day] = dateStr.split('-').map(Number);
                const [hour, minute, second] = timeStr.split(':').map(Number);
                // Create a UTC date
                const utcDate = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
                // Convert to IST (Asia/Kolkata)
                const options = {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: false,
                    timeZone: 'Asia/Kolkata'
                };
                const istDateTime = utcDate.toLocaleString('en-GB', options);
                // Format: YYYY-MM-DD HH:MM:SS
                const [d, m, y] = istDateTime.split(',')[0].split('/');
                const t = istDateTime.split(',')[1].trim();
                timeElement.textContent = `${y}-${m}-${d} ${t}`;
            }
        })
        .catch(error => console.error('Error updating time:', error));
}

function showServerDetails(serverName) {
    const loading = document.getElementById('loading');
    if (loading) loading.style.display = 'flex';

    function renderStorageCard(drive, serverName) {
        const validDrive = validateStorageData(drive);
        if (validDrive.free === null && validDrive.size !== null && validDrive.used !== null) {
            validDrive.free = calculateFreeSpace(validDrive.size, validDrive.used);
        }
        return `
             <div class="storage-card" 
             data-mount="${validDrive.mountpoint}"
             data-server="${serverName}">
                <div class="storage-info">
                    <div class="storage-mount">${validDrive.mountpoint}</div>
                    <div class="storage-filesystem">${validDrive.filesystem}</div>
                </div>
                <div class="storage-bar-container">
                    <div class="storage-bar ${validDrive.status}" 
                        style="width:${validDrive.percent}%; background:${getStorageBarColor(validDrive.status)}"></div>
                </div>
                <div class="storage-stats">
                    <div class="storage-stat">
                        <div class="storage-stat-value total">${(drive.size)}</div>
                        <div class="storage-stat-label">Total</div>
                    </div>
                    <div class="storage-stat">
                        <div class="storage-stat-value used">${(drive.used)}</div>
                        <div class="storage-stat-label">Used</div>
                    </div>
                    <div class="storage-stat">
                        <div class="storage-stat-value free">${(drive.available)}</div>
                        <div class="storage-stat-label">Free</div>
                    </div>
                    <div class="storage-stat">
                        <div class="storage-stat-value usage ${validDrive.status}">
                            ${Math.round(validDrive.percent)}%
                        </div>
                        <div class="storage-stat-label">Usage</div>
                    </div>
                </div>
            </div>
        `;
    }

    fetch('/api/status')
        .then(response => {
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            return response.json();
        })
        .then(data => {
                const server = data.servers.find(s => s.name === serverName);
                if (!server) throw new Error('Server not found');
                const modal = document.getElementById('server-details-modal');
                const content = document.getElementById('modal-content');

                // Prepare user_services fallback if empty (will be overridden by live fetch below)
                let userServices = Array.isArray(server.user_services) ? server.user_services.slice() : [];
                if (!userServices.length && server.ssh_connections && server.ssh_connections.length > 0) {
                    userServices = server.ssh_connections.map(conn => ({
                        user: conn.user || 'Unknown',
                        tty: conn.tty || 'N/A',
                        from: conn.ip || '',
                        what: 'SSH Session'
                    }));
                }

                content.innerHTML = `
                <div class="modal-header">
                    <h2>${server.name}</h2>
                    <span class="status-badge ${server.status}">${server.status}</span>
                    <button class="close-btn" onclick="closeModal()"><i class="fas fa-times"></i></button>
                </div>
                <div class="tabs">
                    <div class="tab active" data-tab="tab-storage-memory">Storage & Memory</div>
                    <div class="tab" data-tab="tab-ssh">SSH Users</div>
                    <div class="tab" data-tab="tab-services">Services</div>
                    <div class="tab" data-tab="tab-user-services">User Services</div>
                </div>
                <div class="tab-content tab-storage-memory active">
                    <div class="memory-section detail-card">
                        <h3><i class="fas fa-memory"></i> Memory Usage</h3>
                        ${(() => {
                            const mem = validateMemoryData(server.memory);
                            if (!mem) return '<div class="no-data">No memory data available</div>';
                            return `
                                <div class="memory-details">
                                    <div class="memory-chart-container">
                                        <canvas id="memory-chart-${server.name}"></canvas>
                                    </div>
                                    <div class="memory-stats">
                                        <div class="memory-stat">
                                            <div class="memory-stat-value total">
                                                ${formatBytes(mem.total)}
                                                <div class="memory-stat-percent">100%</div>
                                            </div>
                                            <div class="memory-stat-label">Total</div>
                                        </div>
                                        <div class="memory-stat">
                                            <div class="memory-stat-value used ${mem.status}">
                                                ${formatBytes(mem.used)}
                                                <div class="memory-stat-percent">
                                                    ${calculateMemoryPercent(mem.used, mem.total).toFixed(1)}%
                                                </div>
                                            </div>
                                            <div class="memory-stat-label">Used</div>
                                        </div>
                                        <div class="memory-stat">
                                            <div class="memory-stat-value cached">
                                                ${formatBytes(mem.cached)}
                                                <div class="memory-stat-percent">
                                                    ${calculateMemoryPercent(mem.cached, mem.total).toFixed(1)}%
                                                </div>
                                            </div>
                                            <div class="memory-stat-label">Cached</div>
                                        </div>
                                        <div class="memory-stat">
                                            <div class="memory-stat-value buffers">
                                                ${formatBytes(mem.buffers)}
                                                <div class="memory-stat-percent">
                                                    ${calculateMemoryPercent(mem.buffers, mem.total).toFixed(1)}%
                                                </div>
                                            </div>
                                            <div class="memory-stat-label">Buffers</div>
                                        </div>
                                        <div class="memory-stat">
                                            <div class="memory-stat-value free">
                                                ${formatBytes(mem.free)}
                                                <div class="memory-stat-percent">
                                                    ${calculateMemoryPercent(mem.free, mem.total).toFixed(1)}%
                                                </div>
                                            </div>
                                            <div class="memory-stat-label">Free</div>
                                        </div>
                                    </div>
                                </div>
                            `;
                        })()}
                    </div>
                    <div class="storage-section detail-card">
                        <h3><i class="fas fa-hdd"></i> Storage</h3>
                        ${server.storage && server.storage.length > 0 ? `
                            <div class="storage-grid">
                                ${server.storage.map(drive => renderStorageCard(drive, server.name)).join('')}
                            </div>
                        ` : `<div class="no-data">No storage data available</div>`}
                    </div>
                </div>
                <div class="tab-content tab-ssh">
                    <div class="ssh-section detail-card">
                        <h3><i class="fas fa-users"></i> Active SSH Connections</h3>
                        ${server.ssh_connections && server.ssh_connections.length > 0 ? `
                            <div class="ssh-list">
                                ${server.ssh_connections.map(conn => `
                                    <div class="ssh-item">
                                        <div class="ssh-info">
                                            <div class="ssh-user">
                                                <i class="fas fa-user"></i>
                                                ${conn.user}
                                            </div>
                                            <div class="ssh-ip">
                                                <i class="fas fa-network-wired"></i>
                                                ${conn.ip}
                                            </div>
                                        </div>
                                        <button class="kick-button" onclick="kickSSHUser('${serverName.toLowerCase()}', '${conn.ip}')">
                                            <i class="fas fa-user-slash"></i>
                                            Kick User
                                        </button>
                                    </div>
                                `).join('')}
                            </div>
                        ` : `<div class="no-data">No active SSH connections</div>`}
                    </div>
                </div>
                <div class="tab-content tab-services">
                    <div class="services-section detail-card">
                        <h3><i class="fas fa-cogs"></i> Running Services</h3>
                        ${server.services && server.services.length > 0 ? `
                            <div class="services-grid">
                                ${server.services.map(service => `
                                    <div class="service-item">
                                        <span class="service-status-dot"></span>
                                        <div class="service-info">
                                            <div class="service-name">${service.name}</div>
                                            <div class="service-description">${service.description || ''}</div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        ` : `<div class="no-data">No running services found</div>`}
                    </div>
                </div>
                <div class="tab-content tab-user-services">
                    <div class="user-services-section detail-card" id="user-services-content">
                        <h3><i class="fas fa-users-cog"></i> User Services/Commands</h3>
                        <div class="no-data">Loading user services...</div>
                    </div>
                </div>
            `;

            // Tab switching logic
            const tabs = content.querySelectorAll('.tab');
            const tabContents = content.querySelectorAll('.tab-content');
            tabs.forEach(tab => {
                tab.onclick = () => {
                    tabs.forEach(t => t.classList.remove('active'));
                    tab.classList.add('active');
                    tabContents.forEach(tc => tc.classList.remove('active'));
                    content.querySelector(`.tab-content.${tab.dataset.tab}`).classList.add('active');
                };
            });

            // Draw memory chart
            setTimeout(() => {
                if (server.memory) {
                    const memoryCanvas = document.getElementById(`memory-chart-${server.name}`);
                    if (memoryCanvas) drawMemoryPieChart(memoryCanvas, validateMemoryData(server.memory));
                }
            }, 100);

            // Fetch user services live
            fetch('/api/user_services', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ server: server.name })
            })
            .then(res => res.json())
            .then(data => {
                const section = document.getElementById('user-services-content');
                if (!section) return;
                if (data.success && Array.isArray(data.processes) && data.processes.length > 0) {
                    section.innerHTML = `
                        <h3><i class="fas fa-users-cog"></i> User Services/Commands</h3>
                        <div class="user-services-grid">
                            <div class="user-services-header">
                                <span>User</span>
                                <span>TTY</span>
                                <span>IP</span>
                                <span>Login Date</span>
                                <span>Login Time</span>
                                <span>PID</span>
                                <span>Command</span>
                            </div>
                            ${data.processes.map(us => `
                                <div class="user-services-row">
                                    <span>${us.user}</span>
                                    <span>${us.tty}</span>
                                    <span>${us.ip}</span>
                                    <span>${us.login_date}</span>
                                    <span>${us.login_time}</span>
                                    <span>${us.pid}</span>
                                    <span>${us.cmd}</span>
                                </div>
                            `).join('')}
                        </div>
                    `;
                } else {
                    section.innerHTML = `<div class="no-data">No user services data available</div>`;
                }
            })
            .catch(() => {
                const section = document.getElementById('user-services-content');
                if (section) section.innerHTML = `<div class="no-data">Failed to load user services</div>`;
            });

            modal.style.display = 'block';
            setTimeout(() => modal.classList.add('show'), 10);
        })
        .catch(error => {
            console.error('Error showing server details:', error);
            showError('Failed to load server details');
        })
        .finally(() => {
            if (loading) loading.style.display = 'none';
        });
}


function closeModal() {
    const modal = document.getElementById('server-details-modal');
    if (modal) {
        modal.classList.remove('show');
        setTimeout(() => { modal.style.display = 'none'; }, 300);
    }
}

// Make sure it's available globally for inline event handlers
window.closeModal = closeModal;


// ... all your other code remains ...

// --- Custom Context Menu and Modal for 'du' Command ---
document.addEventListener('DOMContentLoaded', function() {
    // Create context menu once
    let contextMenu = document.createElement('div');
    contextMenu.id = 'custom-context-menu';
    contextMenu.innerHTML = `<div class="menu-item" id="menu-du">Analyze space (du -xh)</div>`;
    document.body.appendChild(contextMenu);

    // Create output modal once
    let duModal = document.createElement('div');
    duModal.id = 'du-output-modal';
    duModal.className = 'modal';
    duModal.innerHTML = `
        <div class="modal-content du-modal-content">
            <button class="close-btn" id="close-du-modal"><i class="fas fa-times"></i></button>
            <h2 style="margin-top:0">Directory Usage</h2>
            <div id="du-output-content" class="du-output-content">Loading...</div>
        </div>
    `;
    document.body.appendChild(duModal);

   let currentMount = null;
let currentServer = null;  // Add this line

document.body.addEventListener('contextmenu', function(e) {
    let card = e.target.closest('.storage-card');
    if (card) {
        e.preventDefault();
        currentMount = card.getAttribute('data-mount');
        currentServer = card.getAttribute('data-server');  // Add this line
        contextMenu.style.top = e.pageY + 'px';
        contextMenu.style.left = e.pageX + 'px';
        contextMenu.style.display = 'block';
    } else {
        contextMenu.style.display = 'none';
    }
});

    // Hide menu elsewhere
    document.addEventListener('click', function(e) {
        if (!e.target.closest('#custom-context-menu')) {
            contextMenu.style.display = 'none';
        }
    });

    // Run du and show modal
document.getElementById('menu-du').onclick = function(e) {
    contextMenu.style.display = 'none';
    if (!currentMount || !currentServer) return;  // Check both
    openDUModal(currentMount, currentServer);  // Pass both
};

    // Close modal
    document.getElementById('close-du-modal').onclick = function() {
    const modal = document.getElementById('du-output-modal');
    modal.classList.remove('show');
    setTimeout(() => { modal.style.display = 'none'; }, 300);
};

    // ESC key closes modal
    document.addEventListener('keydown', function(e) {
        if (e.key === "Escape") duModal.style.display = 'none';
    });
});

function formatDuOutput(output) {
    if (!output) return '<div class="no-data">No output</div>';
    const lines = output.split('\n').filter(Boolean);
    const parsed = lines.map(line => {
        const match = line.match(/^(\S+)\s+(.+)$/);
        if (match) return { size: match[1], path: match[2] };
        return null;
    }).filter(Boolean);

    // Find the two biggest dirs
    const toBytes = s => {
        const m = s.match(/^([\d.]+)([KMGTP]?)/);
        if (!m) return 0;
        const num = parseFloat(m[1]);
        const mul = { '': 1, K: 1024, M: 1024**2, G: 1024**3, T: 1024**4, P: 1024**5 }[m[2]] || 1;
        return num * mul;
    };
    const sorted = [...parsed].sort((a, b) => toBytes(b.size) - toBytes(a.size));
    const biggestDirs = sorted.slice(0, 2).map(e => e.path);

    return `<table class="du-table">
        <thead>
            <tr><th>Size</th><th>Directory</th></tr>
        </thead>
        <tbody>
            ${parsed.map(entry => {
                const isRoot = entry.path.trim() === '/';
                const isBiggest = biggestDirs.includes(entry.path);
                return `<tr class="${isRoot ? 'du-root-row' : ''} ${isBiggest ? 'du-biggest-row' : ''}">
                    <td>${entry.size}</td>
                    <td>${entry.path}</td>
                </tr>`;
            }).join('')}
        </tbody>
    </table>`;
}

function openDUModal(mount, serverName) {
    const modal = document.getElementById('du-output-modal');
    const outputDiv = document.getElementById('du-output-content');
    modal.style.display = 'block';
    setTimeout(() => modal.classList.add('show'), 10);
    outputDiv.innerHTML = `<span>Running <b>sudo du -xh --max-depth=1 ${mount}</b> on ${serverName}...</span>`;
    fetch('/api/run_du', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ mount: mount, server: serverName })
    })
.then(res => res.json())
.then(data => {
    if (data.output)
        outputDiv.innerHTML = formatDuOutput(data.output);
    else
        outputDiv.innerHTML = `<b style="color:red;">${escapeHTML(data.error||'No output')}</b>`;
});
}

document.getElementById('close-du-modal').onclick = function() {
    const modal = document.getElementById('du-output-modal');
    modal.classList.remove('show');
    setTimeout(() => { modal.style.display = 'none'; }, 300);
};

document.addEventListener('keydown', function(e) {
    if (e.key === "Escape") {
        const modal = document.getElementById('du-output-modal');
        modal.classList.remove('show');
        setTimeout(() => { modal.style.display = 'none'; }, 300);
    }
});



function escapeHTML(str) {
    return (str || "").replace(/[&<>"']/g, function(ch) {
        return ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;',
            '"': '&quot;', "'": '&#39;'
        })[ch];
    });
}


function generateServerStats(server) {
    if (server.status !== 'online') {
        return `
            <div class="error-message">
                <i class="fas fa-exclamation-circle"></i>
                ${server.error || 'Server is offline'}
            </div>
        `;
    }

    return `
        <div class="server-stats">
            <div class="stat-box">
                <div class="stat-value ${server.memory?.status || ''}">
                    ${server.memory ? calculateMemoryPercent(
                        Math.max(0, server.memory.used),
                        server.memory.total
                    ).toFixed(1) + '%' : 'N/A'}
                </div>
                <div class="stat-label">
                    <i class="fas fa-memory"></i> Memory
                </div>
            </div>
            <div class="stat-box">
                <div class="stat-value ${getCPUStatus(server.cpu)}">
                    ${server.cpu ? parseFloat(server.cpu).toFixed(1) + '%' : 'N/A'}
                </div>
                <div class="stat-label">
                    <i class="fas fa-microchip"></i> CPU
                </div>
            </div>
        </div>
    `;
}


function updateServerStatus() {
    
    const loading = document.getElementById('loading');
    if (loading) loading.style.display = 'flex';
    fetch('/api/status')
        .then(response => response.json())
        .then(data => {
                const statusDiv = document.getElementById('server-status');
                if (!statusDiv) return;
                const serversHtml = data.servers.map(server => `
                <div class="server-card ${server.status}" onclick="showServerDetails('${server.name}')">
                    <div class="server-name">
                        ${server.name}
                        <span class="status-badge ${server.status}">${server.status}</span>
                    </div>
                    ${server.status === 'online' ? `
                        <div class="server-stats">
                            <div class="stat-box">
                                <div class="stat-value ${server.memory?.status || ''}">
                                    ${server.memory ? calculateMemoryPercent(
                                        Math.max(0, server.memory.used),
                                        server.memory.total
                                    ).toFixed(1) + '%' : 'N/A'}
                                </div>
                                <div class="stat-label">
                                    <i class="fas fa-memory"></i> Memory
                                </div>
                            </div>
                            <div class="stat-box">
                                <div class="stat-value ${getCPUStatus(server.cpu)}">
                                    ${server.cpu ? parseFloat(server.cpu).toFixed(1) + '%' : 'N/A'}
                                </div>
                                <div class="stat-label">
                                    <i class="fas fa-microchip"></i> CPU
                                </div>
                            </div>
                        </div>
                        <div class="server-stats storage-summary">
                            ${server.storage ? server.storage.map(drive => {
                                const validDrive = validateStorageData(drive);
                                return validDrive.mountpoint === '/' ? `
                                    <div class="stat-box">
                                        <div class="stat-value ${validDrive.status}">
                                            ${isNaN(validDrive.percent) ? '0%' : validDrive.percent + '%'}
                                        </div>
                                        <div class="stat-label">
                                            <i class="fas fa-hdd"></i> Root
                                        </div>
                                    </div>
                                ` : '';
                            }).join('') : ''}
                        </div>
                        ${server.ssh_connections && server.ssh_connections.length > 0 ? `
                            <div class="ssh-summary">
                                <i class="fas fa-users"></i>
                                ${server.ssh_connections.length} active connection${server.ssh_connections.length > 1 ? 's' : ''}
                            </div>
                        ` : ''}
                    ` : `
                        <div class="error-message">
                            <i class="fas fa-exclamation-circle"></i>
                            ${server.error || 'Server is offline'}
                        </div>
                    `}
                </div>
            `).join('');
            statusDiv.innerHTML = serversHtml;
        })
        .catch(error => {
            console.error('Error updating server status:', error);
            showError('Failed to update server status');
        })
        .finally(() => {
            if (loading) loading.style.display = 'none';
        });
        re_load = true;
}

function updateServerStatus() {
    const loading = document.getElementById('loading');
    if (loading) loading.style.display = 'flex';

    fetch('/api/status')
        .then(response => {
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            return response.json();
        })
        .then(data => {
            // Mapping of group->container id in your HTML
            const groupToContainer = {
                data: 'data-servers',
                deployment: 'deployment-servers',
                stagging: 'staging-servers',
                gpus: 'gpu-servers',
                nginx: 'nginx-servers',
                development: 'development-servers'
            };

            // Prepare group buckets
            const serverGroups = {};
            Object.keys(groupToContainer).forEach(g => serverGroups[g] = []);

            if (!data || !Array.isArray(data.servers)) {
                // If no servers, clear all containers
                Object.values(groupToContainer).forEach(id => {
                    const container = document.getElementById(id);
                    if (container) container.innerHTML = '<div class="no-data">No server status data available</div>';
                });
                return;
            }

            // Assign servers to their groups
            data.servers.forEach(server => {
                // server.group should be set by your backend, fallback to "data" if not set
                const group = server.group && groupToContainer[server.group] ? server.group : 'data';
                serverGroups[group].push(server);
            });

            // Render each group into its section
            Object.entries(groupToContainer).forEach(([group, containerId]) => {
                const container = document.getElementById(containerId);
                if (!container) return;
                const servers = serverGroups[group];
                if (!servers.length) {
                    container.innerHTML = '<div class="no-data">No servers in this group</div>';
                    return;
                }
                container.innerHTML = servers.map(server => `
                    <div class="server-card ${server.status}" onclick="showServerDetails('${server.name}')">
                        <div class="server-name">
                            ${server.name}
                            <span class="status-badge ${server.status}">${server.status}</span>
                        </div>
                        ${server.status === 'online' ? `
                            <div class="server-stats">
                                <div class="stat-box">
                                    <div class="stat-value ${server.memory?.status || ''}">
                                        ${server.memory
                                            ? (calculateMemoryPercent(
                                                Math.max(0, server.memory.used),
                                                server.memory.total
                                            ) || 0).toFixed(1) + '%'
                                            : 'N/A'}
                                    </div>
                                    <div class="stat-label">
                                        <i class="fas fa-memory"></i> Memory
                                    </div>
                                </div>
                                <div class="stat-box">
                                    <div class="stat-value ${getCPUStatus(server.cpu)}">
                                        ${server.cpu
                                            ? parseFloat(server.cpu).toFixed(1) + '%'
                                            : 'N/A'}
                                    </div>
                                    <div class="stat-label">
                                        <i class="fas fa-microchip"></i> CPU
                                    </div>
                                </div>
                            </div>
                            <div class="server-stats storage-summary">
                                ${server.storage ? server.storage.map(drive => {
                                    const validDrive = validateStorageData(drive);
                                    return validDrive.mountpoint === '/' ? `
                                        <div class="stat-box">
                                            <div class="stat-value ${validDrive.status}">
                                                ${typeof validDrive.percent === 'number' && validDrive.percent >= 0
                                                    ? validDrive.percent + '%'
                                                    : 'N/A'}
                                            </div>
                                            <div class="stat-label">
                                                <i class="fas fa-hdd"></i> Root
                                            </div>
                                        </div>
                                    ` : '';
                                }).join('') : ''}
                            </div>
                            ${server.ssh_connections && server.ssh_connections.length > 0 ? `
                                <div class="ssh-summary">
                                    <i class="fas fa-users"></i>
                                    ${server.ssh_connections.length} active connection${server.ssh_connections.length > 1 ? 's' : ''}
                                </div>
                            ` : ''}
                        ` : `
                            <div class="error-message">
                                <i class="fas fa-exclamation-circle"></i>
                                ${server.error || 'Server is offline'}
                            </div>
                        `}
                    </div>
                `).join('');
            });
        })
        .catch(error => {
            console.error('Error updating server status:', error);
            showError('Failed to update server status');
        })
        .finally(() => {
            if (loading) loading.style.display = 'none';
        });
}

function kickSSHUser(server, ip) {
    if (!confirm(`Are you sure you want to kick the user with IP ${ip}?`)) return;
    fetch('/api/kick_ssh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ server, ip })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showError('User kicked successfully');
            updateServerStatus();
            if (document.getElementById('server-details-modal').classList.contains('show')) {
                showServerDetails(server);
            }
        } else {
            throw new Error(data.error || 'Failed to kick user');
        }
    })
    .catch(error => {
        console.error('Error kicking SSH user:', error);
        showError(`Failed to kick user: ${error.message}`);
    });
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-notification';
    errorDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i><span>${message}</span>`;
    document.body.appendChild(errorDiv);
    setTimeout(() => errorDiv.classList.add('show'), 100);
    setTimeout(() => {
        errorDiv.classList.remove('show');
        setTimeout(() => errorDiv.remove(), 300);
    }, 3000);
}

// --- Initialization ---
window.showServerDetails = showServerDetails;
window.closeModal = closeModal;
window.kickSSHUser = kickSSHUser;

var re_load = false

document.addEventListener('DOMContentLoaded', () => {
    updateTimeDisplay();

    setInterval(updateTimeDisplay, 1000);
    if (re_load === true){
    updateServerStatus();
    setInterval(updateServerStatus, 30000);
    }
    updateServerStatus();
});
// Utility functions
function formatTimestamp() {
    const now = new Date();
    return now.toISOString().slice(0, 19).replace('T', ' ');
}

function getDangerLevel(alert) {
    const thresholds = {
        CPU: { high: 90, medium: 75 },
        Memory: { high: 90, medium: 75 },
        Storage: { high: 90, medium: 75 }
    };

    if (alert.type === 'Offline') return 'high';
    
    const value = parseFloat(alert.message.match(/\d+(\.\d+)?/)[0]);
    const threshold = thresholds[alert.type];
    
    if (threshold) {
        if (value >= threshold.high) return 'high';
        if (value >= threshold.medium) return 'medium';
        return 'low';
    }
    
    return 'medium';
}

// Alert handling
function updateAlerts(data) {
    // Update counts
    document.getElementById('total-servers').textContent = data.total_servers;
    document.getElementById('alert-servers').textContent = data.alert_servers;
    document.getElementById('alerts-count').textContent = data.alerts.length;

    // Update alerts list
    const alertsContainer = document.getElementById('alerts-container');
    alertsContainer.innerHTML = '';

    data.alerts.forEach(alert => {
        const dangerLevel = getDangerLevel(alert);
        const alertCard = document.createElement('div');
        alertCard.className = `alert-card danger-${dangerLevel}`;
        alertCard.innerHTML = `
            <div class="alert-server">${alert.server}</div>
            <div class="alert-type">${alert.type}</div>
            <div class="alert-message">${alert.message}</div>
            <div class="alert-timestamp">${formatTimestamp()}</div>
        `;

        alertCard.addEventListener('click', () => showAlertDetail(alert));
        alertsContainer.appendChild(alertCard);
    });
}

function showAlertDetail(alert) {
    const modal = document.getElementById('alert-detail-modal');
    if (!modal) {
        // Create alert detail modal if it doesn't exist
        const detailModal = document.createElement('div');
        detailModal.id = 'alert-detail-modal';
        detailModal.className = 'modal alert-detail-modal';
        document.body.appendChild(detailModal);
    }

    const dangerLevel = getDangerLevel(alert);
    modal.innerHTML = `
        <div class="modal-content">
            <span class="close-modal">&times;</span>
            <div class="alert-detail">
                <div class="alert-detail-header">
                    <span class="alert-detail-type danger-${dangerLevel}">${alert.type}</span>
                    <span class="alert-detail-server">${alert.server}</span>
                </div>
                <div class="alert-detail-info">
                    <div class="detail-item">
                        <span class="detail-label">Status</span>
                        <span class="detail-value">${alert.type}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Message</span>
                        <span class="detail-value">${alert.message}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Last Updated</span>
                        <span class="detail-value">${formatTimestamp()}</span>
                    </div>
                </div>
            </div>
        </div>
    `;

    modal.style.display = 'block';
    setupModalClose(modal);
}

function setupModalClose(modal) {
    const closeBtn = modal.querySelector('.close-modal');
    closeBtn.onclick = () => modal.style.display = 'none';
}

// Initialize
function initializeMonitoring() {
    // Update current time
    const timeElement = document.getElementById('current-time');
    if (timeElement) {
        setInterval(() => {
            timeElement.textContent = formatTimestamp();
        }, 1000);
    }

    // Setup alerts button
    const alertsBtn = document.getElementById('alertsBtn');
    const alertsModal = document.getElementById('alerts-modal');
    
    alertsBtn.addEventListener('click', () => {
        alertsModal.style.display = 'block';
    });

    // Setup modal close handlers
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.closest('.modal').style.display = 'none';
        });
    });

    // Close modal with Escape key
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            document.querySelectorAll('.modal').forEach(modal => {
                modal.style.display = 'none';
            });
        }
    });

    // Close modal when clicking outside
    window.addEventListener('click', (event) => {
        if (event.target.classList.contains('modal')) {
            event.target.style.display = 'none';
        }
    });

    // Initial fetch and setup interval
    fetchAlerts();
    setInterval(fetchAlerts, 30000);
}

function fetchAlerts() {
    fetch('/api/alerts')
        .then(response => response.json())
        .then(data => {
            updateAlerts(data);
        })
        .catch(error => {
            console.error('Error fetching alerts:', error);
        });
}

// Start when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeMonitoring);
} else {
    initializeMonitoring();
}
// console.log(JSON.stringify(yourStatusObject, null, 2));