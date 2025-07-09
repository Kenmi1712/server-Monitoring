class Config:
    SECRET_KEY = "your-secret-key"
    CACHE_TIMEOUT = 30  # seconds

    # Group your servers by category
    SERVER_GROUPS = {
        "data": [
            {
                "name": "2.67",
                "ip": "192.168.2.67",
                "username": "isro",
                "password": "admin@123",
            },
            {
                "name": "2.135",
                "ip": "192.168.2.135",
                "username": "download_user",
                "password": "Vedas@123",
            },
            {
                "name": "2.68",
                "ip": "192.168.2.68",
                "username": "sambauser",
                "password": "samba@123",
            }
            # {"name": "2.149", "ip": "192.168.2.19", "username": "sc", "password": "s@123"},
            # Add more data servers...
        ],
        "deployment": [
            {
                "name": "2.64",
                "ip": "192.168.2.64",
                "username": "sac",
                "password": "sac@123",
            },
            {
                "name": "2.65",
                "ip": "192.168.2.65",
                "username": "sac",
                "password": "sac@123",
            },
            {
                "name": "2.145",
                "ip": "192.168.2.145",
                "username": "sac",
                "password": "sac@123",
            },
            {
                "name": "2.147",
                "ip": "192.168.2.147",
                "username": "sac",
                "password": "sac@123",
            },
            # Add deployment servers...
        ],
        "stagging": [
            {
                "name": "2.137",
                "ip": "192.168.2.137",
                "username": "sac",
                "password": "sac@123",
            },
            {
                "name": "2.61",
                "ip": "192.168.2.61",
                "username": "sac",
                "password": "sac@123",
            },
            {
                "name": "2.62",
                "ip": "192.168.2.62",
                "username": "sac",
                "password": "sac123",
            },
            # Add staging servers...
        ],
        "gpus": [
            {
                "name": "213 - V100",
                "ip": "192.168.2.213",
                "username": "sac",
                "password": "sac123",
            },
            {
                "name": "214 - V100",
                "ip": "192.168.2.214",
                "username": "sac",
                "password": "sac123",
            },
            {
                "name": "231 - H100",
                "ip": "192.168.2.231",
                "username": "sac",
                "password": "sac@123",
            },
            # Add GPU servers...
        ],
        "nginx": [
            {
                "name": "2.138",
                "ip": "192.168.2.138",
                "username": "sac",
                "password": "sac@123",
            }
            # Add nginx servers...
        ],
        "development": [
            {
                "name": "Mihir",
                "ip": "192.168.2.202",
                "username": "sac",
                "password": "Mihir@1712",
            },
            {
                "name": "Harish",
                "ip": "192.168.2.220",
                "username": "sac",
                "password": "sac123",
            },
            # Add development servers...
        ],
    }

    # Flatten servers list for backward compatibility
    SERVERS = [server for group in SERVER_GROUPS.values() for server in group]
