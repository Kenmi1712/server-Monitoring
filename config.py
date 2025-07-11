class Config:
    SECRET_KEY = "your-secret-key"
    CACHE_TIMEOUT = 30  # seconds

    # Group your servers by category
    SERVER_GROUPS = {
        "data": [
            {
                "name": "2.67 - V1CS9",
                "ip": "192.168.2.67",
                "username": "isro",
                "password": "admin@123",
            },
            {
                "name": "2.135 - V1C1",
                "ip": "192.168.2.135",
                "username": "download_user",
                "password": "Vedas@123",
            },
            {
                "name": "2.68 - V1CS10",
                "ip": "192.168.2.68",
                "username": "sambauser",
                "password": "samba@123",
            }
            # {"name": "2.149", "ip": "192.168.2.19", "username": "sc", "password": "s@123"},
            # Add more data servers...
        ],
        "deployment": [
            {
                "name": "2.64 - V1CS7",
                "ip": "192.168.2.64",
                "username": "sac",
                "password": "sac@123",
            },
            {
                "name": "2.65 - V1CS2",
                "ip": "192.168.2.65",
                "username": "sac",
                "password": "sac@123",
            },
            {
                "name": "2.145 - V1CS1",
                "ip": "192.168.2.145",
                "username": "sac",
                "password": "sac@123",
            },
            {
                "name": "2.146 - V1CS2",
                "ip": "192.168.2.146",
                "username": "sac",
                "password": "sac@123",
            },
            {
                "name": "2.147 - V1CS3",
                "ip": "192.168.2.147",
                "username": "sac",
                "password": "sac@123",
            },
            {
                "name": "2.148 - V1CS4",
                "ip": "192.168.2.148",
                "username": "sac",
                "password": "sac@123",
            },
            {
                "name": "2.149 - V1CS5",
                "ip": "192.168.2.149",
                "username": "sac",
                "password": "sac@123",
            },
            {
                "name": "2.150 - V1CS6",
                "ip": "192.168.2.150",
                "username": "sac",
                "password": "sac@123",
            }
            # Add deployment servers...
        ],
        "stagging": [
            {
                "name": "2.137 - V1C3",
                "ip": "192.168.2.137",
                "username": "sac",
                "password": "sac@123",
            },
            {
                "name": "2.61 - V1C20",
                "ip": "192.168.2.61",
                "username": "sac",
                "password": "sac@123",
            },
            {
                "name": "2.62 - V1C4",
                "ip": "192.168.2.62",
                "username": "sac",
                "password": "sac123",
            },
            {
                "name": "2.146 - V1CS2",
                "ip": "192.168.2.146",
                "username": "sac",
                "password": "sac@123",
            }
            # Add staging servers...
        ],
        "gpus": [
            {
                "name": "213 - V100 - V1G2",
                "ip": "192.168.2.213",
                "username": "sac",
                "password": "sac123",
            },
            {
                "name": "214 - V100 - V1G3",
                "ip": "192.168.2.214",
                "username": "sac",
                "password": "sac123",
            },
            {
                "name": "231 - H100 - V1G1",
                "ip": "192.168.2.231",
                "username": "sac",
                "password": "sac@123",
            },
            # Add GPU servers...
        ],
        "nginx": [
            {
                "name": "2.138 - V1C19",
                "ip": "192.168.2.138",
                "username": "sac",
                "password": "sac@123",
            },{
                "name": "2.38 - V1C7",
                "ip": "192.168.2.38",
                "username": "sac",
                "password": "sac123",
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
