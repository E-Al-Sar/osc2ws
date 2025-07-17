const colors = require('colors/safe');
const fs = require('fs');
const path = require('path');

class NotificationSystem {
    constructor() {
        this.notificationTypes = {
            DESKTOP: 'desktop',
            SOUND: 'sound',
            CONSOLE: 'console',
            WEBHOOK: 'webhook',
            EMAIL: 'email'
        };
        
        this.config = {
            desktop: {
                enabled: true,
                showOnJoin: true,
                showOnLeave: true,
                timeout: 5000 // 5 seconds
            },
            sound: {
                enabled: true,
                joinSound: 'join.wav',
                leaveSound: 'leave.wav',
                volume: 0.7
            },
            console: {
                enabled: true,
                useColors: true,
                timestamp: true
            },
            webhook: {
                enabled: false,
                url: '',
                method: 'POST'
            },
            email: {
                enabled: false,
                smtp: {
                    host: '',
                    port: 587,
                    secure: false,
                    auth: {
                        user: '',
                        pass: ''
                    }
                },
                from: '',
                to: []
            }
        };
        
        this.loadConfig();
        this.setupDesktopNotifications();
    }
    
    // Load configuration from file
    loadConfig() {
        const configFile = path.join(__dirname, 'notification-config.json');
        try {
            if (fs.existsSync(configFile)) {
                const data = fs.readFileSync(configFile, 'utf8');
                const savedConfig = JSON.parse(data);
                this.config = { ...this.config, ...savedConfig };
                console.log(colors.green('Loaded notification configuration'));
            } else {
                this.saveConfig();
                console.log(colors.yellow('Created default notification configuration'));
            }
        } catch (error) {
            console.error(colors.red('Error loading notification config:'), error);
        }
    }
    
    // Save configuration to file
    saveConfig() {
        const configFile = path.join(__dirname, 'notification-config.json');
        try {
            fs.writeFileSync(configFile, JSON.stringify(this.config, null, 2));
            console.log(colors.green('Saved notification configuration'));
        } catch (error) {
            console.error(colors.red('Error saving notification config:'), error);
        }
    }
    
    // Setup desktop notifications (works on Linux with notify-send)
    setupDesktopNotifications() {
        if (process.platform === 'linux') {
            // Check if notify-send is available
            const { execSync } = require('child_process');
            try {
                execSync('which notify-send', { stdio: 'ignore' });
                this.hasDesktopNotifications = true;
                console.log(colors.green('Desktop notifications available'));
            } catch (error) {
                this.hasDesktopNotifications = false;
                console.log(colors.yellow('Desktop notifications not available (install libnotify-bin)'));
            }
        } else {
            this.hasDesktopNotifications = false;
            console.log(colors.yellow('Desktop notifications only supported on Linux'));
        }
    }
    
    // Send desktop notification
    sendDesktopNotification(title, message, type = 'info') {
        if (!this.config.desktop.enabled || !this.hasDesktopNotifications) return;
        
        const { exec } = require('child_process');
        const urgency = type === 'join' ? 'normal' : 'low';
        const icon = type === 'join' ? 'user-available' : 'user-offline';
        
        const cmd = `notify-send -u ${urgency} -i ${icon} -t ${this.config.desktop.timeout} "${title}" "${message}"`;
        
        exec(cmd, (error) => {
            if (error) {
                console.error(colors.red('Desktop notification error:'), error);
            }
        });
    }
    
    // Play sound notification
    playSoundNotification(type) {
        if (!this.config.sound.enabled) return;
        
        const soundFile = type === 'join' ? this.config.sound.joinSound : this.config.sound.leaveSound;
        const soundPath = path.join(__dirname, 'sounds', soundFile);
        
        if (fs.existsSync(soundPath)) {
            // Try different audio players based on platform
            const { exec } = require('child_process');
            let cmd;
            
            if (process.platform === 'linux') {
                // Try paplay (PulseAudio), then aplay (ALSA)
                cmd = `paplay "${soundPath}" || aplay "${soundPath}"`;
            } else if (process.platform === 'darwin') {
                cmd = `afplay "${soundPath}"`;
            } else if (process.platform === 'win32') {
                cmd = `powershell -c (New-Object Media.SoundPlayer "${soundPath}").PlaySync()`;
            }
            
            if (cmd) {
                exec(cmd, (error) => {
                    if (error) {
                        console.error(colors.red('Sound notification error:'), error);
                    }
                });
            }
        } else {
            console.log(colors.yellow(`Sound file not found: ${soundPath}`));
        }
    }
    
    // Send console notification
    sendConsoleNotification(notification) {
        if (!this.config.console.enabled) return;
        
        const timestamp = this.config.console.timestamp ? 
            `[${new Date().toLocaleTimeString()}] ` : '';
        
        if (this.config.console.useColors) {
            const color = notification.type === 'join' ? colors.green : colors.red;
            const icon = notification.type === 'join' ? '🟢' : '🔴';
            console.log(color(`${timestamp}${icon} ${notification.message}`));
        } else {
            console.log(`${timestamp}${notification.message}`);
        }
    }
    
    // Send webhook notification
    async sendWebhookNotification(notification) {
        if (!this.config.webhook.enabled || !this.config.webhook.url) return;
        
        try {
            const https = require('https');
            const http = require('http');
            const url = require('url');
            
            const parsedUrl = url.parse(this.config.webhook.url);
            const client = parsedUrl.protocol === 'https:' ? https : http;
            
            const data = JSON.stringify({
                ...notification,
                source: 'zoom-user-notifications',
                timestamp: new Date().toISOString()
            });
            
            const options = {
                hostname: parsedUrl.hostname,
                port: parsedUrl.port,
                path: parsedUrl.path,
                method: this.config.webhook.method,
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': data.length
                }
            };
            
            const req = client.request(options, (res) => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    console.log(colors.green('Webhook notification sent successfully'));
                } else {
                    console.error(colors.red(`Webhook error: ${res.statusCode}`));
                }
            });
            
            req.on('error', (error) => {
                console.error(colors.red('Webhook request error:'), error);
            });
            
            req.write(data);
            req.end();
            
        } catch (error) {
            console.error(colors.red('Webhook notification error:'), error);
        }
    }
    
    // Send email notification
    async sendEmailNotification(notification) {
        if (!this.config.email.enabled || this.config.email.to.length === 0) return;
        
        try {
            const nodemailer = require('nodemailer');
            
            const transporter = nodemailer.createTransporter(this.config.email.smtp);
            
            const subject = `Zoom Meeting Alert: ${notification.username} ${notification.type === 'join' ? 'Joined' : 'Left'}`;
            const text = `${notification.message}\n\nTime: ${notification.timestamp}`;
            const html = `
                <h3>Zoom Meeting Alert</h3>
                <p><strong>${notification.message}</strong></p>
                <p><em>Time: ${new Date(notification.timestamp).toLocaleString()}</em></p>
            `;
            
            const mailOptions = {
                from: this.config.email.from,
                to: this.config.email.to.join(', '),
                subject: subject,
                text: text,
                html: html
            };
            
            await transporter.sendMail(mailOptions);
            console.log(colors.green('Email notification sent successfully'));
            
        } catch (error) {
            console.error(colors.red('Email notification error:'), error);
        }
    }
    
    // Main notification handler
    async handleNotification(notification) {
        console.log(colors.blue(`Processing notification: ${notification.type} - ${notification.username}`));
        
        // Console notification (always first)
        this.sendConsoleNotification(notification);
        
        // Desktop notification
        if (this.config.desktop.enabled) {
            const shouldShow = (notification.type === 'join' && this.config.desktop.showOnJoin) ||
                             (notification.type === 'leave' && this.config.desktop.showOnLeave);
            
            if (shouldShow) {
                const title = notification.type === 'join' ? 'User Joined' : 'User Left';
                this.sendDesktopNotification(title, notification.message, notification.type);
            }
        }
        
        // Sound notification
        this.playSoundNotification(notification.type);
        
        // Webhook notification
        await this.sendWebhookNotification(notification);
        
        // Email notification
        await this.sendEmailNotification(notification);
    }
    
    // Update configuration
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        this.saveConfig();
        console.log(colors.green('Notification configuration updated'));
    }
    
    // Get current configuration
    getConfig() {
        return this.config;
    }
    
    // Test notifications
    testNotifications() {
        const testNotification = {
            type: 'join',
            username: 'Test User',
            timestamp: new Date().toISOString(),
            message: 'Test User has joined the meeting'
        };
        
        console.log(colors.yellow('Testing notifications...'));
        this.handleNotification(testNotification);
        
        setTimeout(() => {
            const leaveNotification = {
                ...testNotification,
                type: 'leave',
                message: 'Test User has left the meeting'
            };
            this.handleNotification(leaveNotification);
        }, 2000);
    }
}

module.exports = { NotificationSystem };