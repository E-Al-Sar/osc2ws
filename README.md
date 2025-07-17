# Zoom User Notifications System

An enhanced OSC to WebSocket proxy that provides real-time notifications when specific users join or leave Zoom meetings. This system extends the original `osc2ws` functionality with advanced user monitoring capabilities.

## ✨ Features

### Original OSC2WS Features
- OSC to WebSocket proxy for browser integration
- Real-time message forwarding
- Social Stream.Ninja integration

### New User Notification Features
- 🔔 **Real-time User Monitoring**: Track when specific users join/leave Zoom meetings
- 🖥️ **Desktop Notifications**: Native system notifications (Linux with libnotify)
- 🔊 **Sound Alerts**: Customizable audio notifications for join/leave events
- 🌐 **Web Interface**: Easy-to-use web dashboard for configuration
- 📧 **Email Notifications**: Optional email alerts for important users
- 🔗 **Webhook Support**: Integration with external services
- 💾 **Persistent Configuration**: Settings saved automatically
- 🎯 **Selective Monitoring**: Choose exactly which users to monitor

## 🚀 Quick Start

### Prerequisites
- Node.js (v12 or higher)
- ZoomOSC (for Zoom integration)
- Linux with libnotify-bin (for desktop notifications)

### Installation

1. **Clone/Download the project**
   ```bash
   git clone <repository-url>
   cd zoom-user-notifications
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Install system dependencies (Linux)**
   ```bash
   # For desktop notifications
   sudo apt-get install libnotify-bin
   
   # For sound generation (optional)
   sudo apt-get install sox
   ```

4. **Start the system**
   ```bash
   node main.js
   ```

5. **Access the web interface**
   Open http://localhost:8080 in your browser

## 📋 Setup Instructions

### 1. Configure ZoomOSC
- Download and install ZoomOSC from [Liminal Entertainment](https://www.liminalet.com/zoomosc)
- Configure ZoomOSC to send OSC messages to port 1241 (for user notifications)
- Ensure ZoomOSC is running and connected to your Zoom meeting

### 2. Configure Monitored Users
Using the web interface at http://localhost:8080:
- Add usernames you want to monitor
- Configure notification preferences
- Test notifications to ensure everything works

### 3. Setup Sound Files (Optional)
Create sound files in the `sounds/` directory:
```bash
cd sounds
# Create simple beep sounds
sox -n join.wav synth 0.5 sine 800
sox -n leave.wav synth 0.5 sine 400
```

### 4. Configure Email Notifications (Optional)
Edit `notification-config.json`:
```json
{
  "email": {
    "enabled": true,
    "smtp": {
      "host": "smtp.gmail.com",
      "port": 587,
      "secure": false,
      "auth": {
        "user": "your-email@gmail.com",
        "pass": "your-app-password"
      }
    },
    "from": "your-email@gmail.com",
    "to": ["recipient@example.com"]
  }
}
```

## 🔧 Configuration

### Ports Used
- **1240**: Original OSC receiver (from in_osc.js)
- **1241**: User notifications OSC receiver
- **8000**: WebSocket server
- **8080**: Web interface

### Configuration Files
- `monitored-users.json`: List of users to monitor
- `notification-config.json`: Notification preferences
- `sounds/`: Directory for audio files

### ZoomOSC Integration
The system listens for these OSC messages from ZoomOSC:
- `/zoomosc/user/online` - User joins meeting
- `/zoomosc/user/offline` - User leaves meeting
- `/zoomosc/participant/list` - Participant list updates

## 🌐 Web Interface

Access the web interface at http://localhost:8080

### Features:
- **User Management**: Add/remove monitored users
- **Real-time Status**: See who's currently online/offline
- **Notification Settings**: Configure desktop, sound, and other notifications
- **Test Notifications**: Verify your setup works
- **Live Log**: View recent notification activity

## 🔔 Notification Types

### 1. Desktop Notifications
- Native system notifications (Linux with libnotify)
- Configurable timeout and urgency levels
- Different icons for join/leave events

### 2. Sound Notifications
- Customizable WAV files for join/leave events
- Cross-platform audio support
- Volume control

### 3. Console Notifications
- Colored console output with timestamps
- Always enabled for debugging

### 4. Email Notifications
- SMTP support for email alerts
- HTML and plain text formats
- Multiple recipients supported

### 5. Webhook Notifications
- HTTP POST requests to external services
- JSON payload with event details
- Configurable endpoints

## 📁 Project Structure

```
zoom-user-notifications/
├── main.js                    # Main application entry point
├── user-notifications.js     # User monitoring system
├── notification-system.js    # Multi-channel notification handler
├── web-interface.js          # Web dashboard
├── in_osc.js                 # Original OSC receiver
├── out_ws.js                 # WebSocket server
├── sounds/                   # Audio notification files
│   ├── README.md
│   ├── join.wav             # Join sound (create this)
│   └── leave.wav            # Leave sound (create this)
├── monitored-users.json     # User configuration (auto-generated)
├── notification-config.json # Notification settings (auto-generated)
└── README.md
```

## 🛠️ API Reference

### Web Interface API

#### Get Monitored Users
```
GET /api/users
Response: ["John Doe", "Jane Smith"]
```

#### Add Monitored User
```
POST /api/users
Body: {"username": "New User"}
```

#### Remove Monitored User
```
DELETE /api/users
Body: {"username": "User to Remove"}
```

#### Get User Status
```
GET /api/status
Response: {"John Doe": "online", "Jane Smith": "offline"}
```

#### Get/Update Configuration
```
GET /api/config
POST /api/config
Body: {notification configuration object}
```

#### Test Notifications
```
POST /api/test
```

## 🔍 Troubleshooting

### Common Issues

1. **No notifications appearing**
   - Check that ZoomOSC is running and connected
   - Verify OSC port configuration (1241)
   - Test notifications using the web interface

2. **Desktop notifications not working**
   - Install libnotify-bin: `sudo apt-get install libnotify-bin`
   - Check if notify-send is available: `which notify-send`

3. **Sound notifications not playing**
   - Ensure sound files exist in `sounds/` directory
   - Check audio system is working
   - Install audio tools: `sudo apt-get install sox`

4. **Web interface not accessible**
   - Check if port 8080 is available
   - Look for firewall blocking the port
   - Verify the server started successfully

5. **ZoomOSC not sending user events**
   - Ensure ZoomOSC Pro is used (user online/offline events)
   - Check ZoomOSC configuration
   - Verify Zoom meeting is active

### Debug Mode
Enable debug logging by setting environment variable:
```bash
DEBUG=true node main.js
```

## 📝 Development

### Adding New Notification Types
1. Extend `NotificationSystem` class
2. Add configuration options
3. Update web interface
4. Test thoroughly

### Extending OSC Integration
1. Modify `user-notifications.js`
2. Add new OSC message handlers
3. Update documentation

## 📄 License

This project extends the original osc2ws under the ISC license.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📞 Support

For issues and questions:
1. Check the troubleshooting section
2. Review the web interface logs
3. Check console output for errors
4. Create an issue with detailed information

## 🔄 Version History

- **v2.0.0**: Added user notification system
- **v1.0.0**: Original osc2ws functionality

---

**Note**: This system requires ZoomOSC Pro for full functionality, as the free version may not provide all user online/offline events.
