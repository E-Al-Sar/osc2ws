const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');
const colors = require('colors/safe');

class WebInterface {
    constructor(userNotifications, notificationSystem, port = 8080) {
        this.userNotifications = userNotifications;
        this.notificationSystem = notificationSystem;
        this.port = port;
        this.server = null;
    }

    start() {
        this.server = http.createServer((req, res) => {
            this.handleRequest(req, res);
        });

        this.server.listen(this.port, () => {
            console.log(colors.cyan(`Web interface running on http://localhost:${this.port}`));
        });
    }

    handleRequest(req, res) {
        const parsedUrl = url.parse(req.url, true);
        const method = req.method;
        const pathname = parsedUrl.pathname;

        // Set CORS headers
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

        if (method === 'OPTIONS') {
            res.writeHead(200);
            res.end();
            return;
        }

        try {
            if (pathname === '/' || pathname === '/index.html') {
                this.serveMainPage(res);
            } else if (pathname === '/api/users') {
                this.handleUsersAPI(req, res, method);
            } else if (pathname === '/api/status') {
                this.handleStatusAPI(req, res);
            } else if (pathname === '/api/config') {
                this.handleConfigAPI(req, res, method);
            } else if (pathname === '/api/test') {
                this.handleTestAPI(req, res);
            } else {
                this.send404(res);
            }
        } catch (error) {
            console.error(colors.red('Web interface error:'), error);
            this.sendError(res, 500, 'Internal Server Error');
        }
    }

    serveMainPage(res) {
        const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Zoom User Notifications</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f5f5f5;
        }
        .container {
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            margin-bottom: 20px;
        }
        h1, h2 {
            color: #333;
        }
        .user-list {
            margin: 10px 0;
        }
        .user-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 10px;
            border: 1px solid #ddd;
            margin: 5px 0;
            border-radius: 4px;
        }
        .user-online {
            background-color: #e8f5e8;
            border-color: #4caf50;
        }
        .user-offline {
            background-color: #fafafa;
            border-color: #ccc;
        }
        .status-indicator {
            width: 10px;
            height: 10px;
            border-radius: 50%;
            margin-right: 10px;
        }
        .status-online {
            background-color: #4caf50;
        }
        .status-offline {
            background-color: #ccc;
        }
        button {
            background-color: #2196f3;
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 4px;
            cursor: pointer;
        }
        button:hover {
            background-color: #1976d2;
        }
        .delete-btn {
            background-color: #f44336;
        }
        .delete-btn:hover {
            background-color: #d32f2f;
        }
        .test-btn {
            background-color: #ff9800;
        }
        .test-btn:hover {
            background-color: #f57c00;
        }
        input[type="text"] {
            padding: 8px;
            border: 1px solid #ddd;
            border-radius: 4px;
            margin-right: 10px;
        }
        .config-section {
            margin: 20px 0;
        }
        .config-item {
            margin: 10px 0;
        }
        label {
            display: block;
            margin-bottom: 5px;
            font-weight: bold;
        }
        input[type="checkbox"] {
            margin-right: 8px;
        }
        .notification-log {
            height: 200px;
            overflow-y: auto;
            border: 1px solid #ddd;
            padding: 10px;
            background-color: #f9f9f9;
            font-family: monospace;
            font-size: 12px;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔔 Zoom User Notifications</h1>
        <p>Monitor specific users joining and leaving Zoom meetings</p>
    </div>

    <div class="container">
        <h2>👥 Monitored Users</h2>
        <div>
            <input type="text" id="newUserInput" placeholder="Enter username to monitor">
            <button onclick="addUser()">Add User</button>
            <button class="test-btn" onclick="testNotifications()">Test Notifications</button>
        </div>
        <div id="userList" class="user-list"></div>
    </div>

    <div class="container">
        <h2>⚙️ Notification Settings</h2>
        <div class="config-section">
            <div class="config-item">
                <label>
                    <input type="checkbox" id="desktopEnabled"> Desktop Notifications
                </label>
            </div>
            <div class="config-item">
                <label>
                    <input type="checkbox" id="soundEnabled"> Sound Notifications
                </label>
            </div>
            <div class="config-item">
                <label>
                    <input type="checkbox" id="showOnJoin"> Show on Join
                </label>
            </div>
            <div class="config-item">
                <label>
                    <input type="checkbox" id="showOnLeave"> Show on Leave
                </label>
            </div>
            <button onclick="saveConfig()">Save Settings</button>
        </div>
    </div>

    <div class="container">
        <h2>📋 Notification Log</h2>
        <div id="notificationLog" class="notification-log"></div>
        <button onclick="clearLog()">Clear Log</button>
    </div>

    <script>
        let notificationLog = [];
        
        async function loadUsers() {
            try {
                const response = await fetch('/api/users');
                const users = await response.json();
                
                const statusResponse = await fetch('/api/status');
                const status = await statusResponse.json();
                
                const userList = document.getElementById('userList');
                userList.innerHTML = '';
                
                users.forEach(user => {
                    const isOnline = status[user] === 'online';
                    const userItem = document.createElement('div');
                    userItem.className = \`user-item \${isOnline ? 'user-online' : 'user-offline'}\`;
                    userItem.innerHTML = \`
                        <div>
                            <span class="status-indicator \${isOnline ? 'status-online' : 'status-offline'}"></span>
                            <strong>\${user}</strong> - \${isOnline ? 'Online' : 'Offline'}
                        </div>
                        <button class="delete-btn" onclick="removeUser('\${user}')">Remove</button>
                    \`;
                    userList.appendChild(userItem);
                });
            } catch (error) {
                console.error('Error loading users:', error);
            }
        }
        
        async function addUser() {
            const input = document.getElementById('newUserInput');
            const username = input.value.trim();
            
            if (!username) return;
            
            try {
                const response = await fetch('/api/users', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username })
                });
                
                if (response.ok) {
                    input.value = '';
                    loadUsers();
                    logNotification('info', \`Added \${username} to monitored users\`);
                }
            } catch (error) {
                console.error('Error adding user:', error);
            }
        }
        
        async function removeUser(username) {
            try {
                const response = await fetch('/api/users', {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username })
                });
                
                if (response.ok) {
                    loadUsers();
                    logNotification('info', \`Removed \${username} from monitored users\`);
                }
            } catch (error) {
                console.error('Error removing user:', error);
            }
        }
        
        async function loadConfig() {
            try {
                const response = await fetch('/api/config');
                const config = await response.json();
                
                document.getElementById('desktopEnabled').checked = config.desktop.enabled;
                document.getElementById('soundEnabled').checked = config.sound.enabled;
                document.getElementById('showOnJoin').checked = config.desktop.showOnJoin;
                document.getElementById('showOnLeave').checked = config.desktop.showOnLeave;
            } catch (error) {
                console.error('Error loading config:', error);
            }
        }
        
        async function saveConfig() {
            const config = {
                desktop: {
                    enabled: document.getElementById('desktopEnabled').checked,
                    showOnJoin: document.getElementById('showOnJoin').checked,
                    showOnLeave: document.getElementById('showOnLeave').checked
                },
                sound: {
                    enabled: document.getElementById('soundEnabled').checked
                }
            };
            
            try {
                const response = await fetch('/api/config', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(config)
                });
                
                if (response.ok) {
                    logNotification('success', 'Configuration saved successfully');
                }
            } catch (error) {
                console.error('Error saving config:', error);
            }
        }
        
        async function testNotifications() {
            try {
                const response = await fetch('/api/test', { method: 'POST' });
                if (response.ok) {
                    logNotification('info', 'Test notifications sent');
                }
            } catch (error) {
                console.error('Error testing notifications:', error);
            }
        }
        
        function logNotification(type, message) {
            const timestamp = new Date().toLocaleTimeString();
            const logEntry = \`[\${timestamp}] \${type.toUpperCase()}: \${message}\`;
            notificationLog.push(logEntry);
            
            const logElement = document.getElementById('notificationLog');
            logElement.textContent = notificationLog.slice(-50).join('\\n');
            logElement.scrollTop = logElement.scrollHeight;
        }
        
        function clearLog() {
            notificationLog = [];
            document.getElementById('notificationLog').textContent = '';
        }
        
        // Auto-refresh users every 5 seconds
        setInterval(loadUsers, 5000);
        
        // Initial load
        loadUsers();
        loadConfig();
        
        // Handle Enter key in input
        document.getElementById('newUserInput').addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                addUser();
            }
        });
    </script>
</body>
</html>
        `;

        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(html);
    }

    async handleUsersAPI(req, res, method) {
        if (method === 'GET') {
            const users = this.userNotifications.getMonitoredUsers();
            this.sendJSON(res, users);
        } else if (method === 'POST') {
            const body = await this.getRequestBody(req);
            const { username } = JSON.parse(body);
            this.userNotifications.addMonitoredUser(username);
            this.sendJSON(res, { success: true });
        } else if (method === 'DELETE') {
            const body = await this.getRequestBody(req);
            const { username } = JSON.parse(body);
            this.userNotifications.removeMonitoredUser(username);
            this.sendJSON(res, { success: true });
        }
    }

    handleStatusAPI(req, res) {
        const status = this.userNotifications.getCurrentStatus();
        this.sendJSON(res, status);
    }

    async handleConfigAPI(req, res, method) {
        if (method === 'GET') {
            const config = this.notificationSystem.getConfig();
            this.sendJSON(res, config);
        } else if (method === 'POST') {
            const body = await this.getRequestBody(req);
            const newConfig = JSON.parse(body);
            this.notificationSystem.updateConfig(newConfig);
            this.sendJSON(res, { success: true });
        }
    }

    handleTestAPI(req, res) {
        this.notificationSystem.testNotifications();
        this.sendJSON(res, { success: true });
    }

    getRequestBody(req) {
        return new Promise((resolve) => {
            let body = '';
            req.on('data', chunk => {
                body += chunk.toString();
            });
            req.on('end', () => {
                resolve(body);
            });
        });
    }

    sendJSON(res, data) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(data));
    }

    send404(res) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
    }

    sendError(res, statusCode, message) {
        res.writeHead(statusCode, { 'Content-Type': 'text/plain' });
        res.end(message);
    }

    stop() {
        if (this.server) {
            this.server.close();
            console.log(colors.yellow('Web interface stopped'));
        }
    }
}

module.exports = { WebInterface };