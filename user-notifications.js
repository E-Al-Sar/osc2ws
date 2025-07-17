const colors = require('colors/safe');
const osc = require('osc');
const internalIp = require('internal-ip');
const fs = require('fs');
const path = require('path');

class UserNotifications {
    constructor() {
        this.port = 1241; // Different port from main OSC receiver
        this.monitoredUsers = new Set(); // Users to monitor for join/leave
        this.currentUsers = new Set(); // Currently online users
        this.notificationCallbacks = []; // Callbacks for notifications
        this.configFile = path.join(__dirname, 'monitored-users.json');
        
        console.log(colors.cyan('Starting User Notifications OSC receiver on port ' + this.port));
        
        // Load monitored users from config file
        this.loadMonitoredUsers();
        
        // Setup the OSC UDP Port for receiving ZoomOSC user events
        this._udpPort = new osc.UDPPort({
            localAddress: internalIp.v4.sync(),
            localPort: this.port,
            metadata: true
        });

        this._udpPort.on('error', function (error) {
            console.error(colors.red('User Notifications OSC Error:'), error);
        });

        this._udpPort.open();

        // Handle incoming OSC messages from ZoomOSC
        this._udpPort.on('message', this.handleOSCMessage.bind(this));
        
        console.log(colors.green('User Notifications system initialized'));
        console.log(colors.yellow('Monitoring users:', Array.from(this.monitoredUsers).join(', ')));
    }

    // Load monitored users from JSON config file
    loadMonitoredUsers() {
        try {
            if (fs.existsSync(this.configFile)) {
                const data = fs.readFileSync(this.configFile, 'utf8');
                const config = JSON.parse(data);
                this.monitoredUsers = new Set(config.users || []);
                console.log(colors.green('Loaded monitored users from config file'));
            } else {
                // Create default config file with example users
                const defaultConfig = {
                    users: [
                        "John Doe",
                        "Jane Smith",
                        "Important Speaker"
                    ]
                };
                this.saveMonitoredUsers(defaultConfig.users);
                this.monitoredUsers = new Set(defaultConfig.users);
                console.log(colors.yellow('Created default monitored users config file'));
            }
        } catch (error) {
            console.error(colors.red('Error loading monitored users:'), error);
            this.monitoredUsers = new Set();
        }
    }

    // Save monitored users to JSON config file
    saveMonitoredUsers(users = null) {
        try {
            const config = {
                users: users || Array.from(this.monitoredUsers),
                lastUpdated: new Date().toISOString()
            };
            fs.writeFileSync(this.configFile, JSON.stringify(config, null, 2));
            console.log(colors.green('Saved monitored users to config file'));
        } catch (error) {
            console.error(colors.red('Error saving monitored users:'), error);
        }
    }

    // Add a user to monitor
    addMonitoredUser(username) {
        this.monitoredUsers.add(username);
        this.saveMonitoredUsers();
        console.log(colors.green(`Added ${username} to monitored users`));
    }

    // Remove a user from monitoring
    removeMonitoredUser(username) {
        this.monitoredUsers.delete(username);
        this.saveMonitoredUsers();
        console.log(colors.yellow(`Removed ${username} from monitored users`));
    }

    // Get list of monitored users
    getMonitoredUsers() {
        return Array.from(this.monitoredUsers);
    }

    // Add a callback for notifications
    addNotificationCallback(callback) {
        this.notificationCallbacks.push(callback);
    }

    // Send notification to all registered callbacks
    sendNotification(type, username, timestamp = new Date()) {
        const notification = {
            type: type, // 'join' or 'leave'
            username: username,
            timestamp: timestamp.toISOString(),
            message: `${username} has ${type === 'join' ? 'joined' : 'left'} the meeting`
        };

        console.log(colors.magenta(`[NOTIFICATION] ${notification.message}`));

        // Send to all registered callbacks
        this.notificationCallbacks.forEach(callback => {
            try {
                callback(notification);
            } catch (error) {
                console.error(colors.red('Error in notification callback:'), error);
            }
        });
    }

    // Handle incoming OSC messages from ZoomOSC
    handleOSCMessage(oscMsg) {
        const args = oscMsg.args.map(arg => arg.value);
        
        // Handle user online/offline events from ZoomOSC
        if (oscMsg.address === '/zoomosc/user/online') {
            const username = args[0];
            if (this.monitoredUsers.has(username) && !this.currentUsers.has(username)) {
                this.currentUsers.add(username);
                this.sendNotification('join', username);
            }
        } else if (oscMsg.address === '/zoomosc/user/offline') {
            const username = args[0];
            if (this.monitoredUsers.has(username) && this.currentUsers.has(username)) {
                this.currentUsers.delete(username);
                this.sendNotification('leave', username);
            }
        }
        // Handle participant list updates to sync current users
        else if (oscMsg.address === '/zoomosc/participant/list') {
            // Args typically contain participant data
            // This helps us maintain accurate state of who's currently online
            const participantData = args[0]; // This might be JSON or structured data
            if (typeof participantData === 'string') {
                try {
                    const participants = JSON.parse(participantData);
                    const currentParticipants = new Set();
                    
                    // Extract usernames from participant data
                    participants.forEach(participant => {
                        if (participant.username) {
                            currentParticipants.add(participant.username);
                        }
                    });
                    
                    // Check for users who joined
                    currentParticipants.forEach(username => {
                        if (this.monitoredUsers.has(username) && !this.currentUsers.has(username)) {
                            this.currentUsers.add(username);
                            this.sendNotification('join', username);
                        }
                    });
                    
                    // Check for users who left
                    this.currentUsers.forEach(username => {
                        if (this.monitoredUsers.has(username) && !currentParticipants.has(username)) {
                            this.currentUsers.delete(username);
                            this.sendNotification('leave', username);
                        }
                    });
                    
                } catch (error) {
                    console.error(colors.red('Error parsing participant list:'), error);
                }
            }
        }
        // Handle other ZoomOSC events that might indicate user presence
        else if (oscMsg.address.startsWith('/zoomosc/user/')) {
            const username = args[0];
            if (this.monitoredUsers.has(username)) {
                // User is active, make sure they're in current users
                if (!this.currentUsers.has(username)) {
                    this.currentUsers.add(username);
                    this.sendNotification('join', username);
                }
            }
        }
    }

    // Get current status of monitored users
    getCurrentStatus() {
        const status = {};
        this.monitoredUsers.forEach(username => {
            status[username] = this.currentUsers.has(username) ? 'online' : 'offline';
        });
        return status;
    }

    // Create a web interface for managing monitored users
    createWebInterface() {
        return {
            addUser: (username) => this.addMonitoredUser(username),
            removeUser: (username) => this.removeMonitoredUser(username),
            getUsers: () => this.getMonitoredUsers(),
            getStatus: () => this.getCurrentStatus(),
            getCurrentUsers: () => Array.from(this.currentUsers)
        };
    }
}

module.exports = { UserNotifications };