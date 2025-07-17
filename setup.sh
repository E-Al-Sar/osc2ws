#!/bin/bash

# Zoom User Notifications Setup Script
# This script helps you set up the notification system quickly

echo "🔔 Zoom User Notifications Setup"
echo "=================================="
echo

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    echo "Visit: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js found: $(node --version)"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ npm found: $(npm --version)"

# Install Node.js dependencies
echo
echo "📦 Installing Node.js dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed successfully"

# Check operating system and install system dependencies
echo
echo "🔧 Checking system dependencies..."

if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    echo "📱 Linux detected - setting up desktop notifications..."
    
    # Check if notify-send is available
    if ! command -v notify-send &> /dev/null; then
        echo "📥 Installing libnotify-bin for desktop notifications..."
        sudo apt-get update
        sudo apt-get install -y libnotify-bin
        
        if [ $? -eq 0 ]; then
            echo "✅ Desktop notifications enabled"
        else
            echo "⚠️  Failed to install libnotify-bin. Desktop notifications will be disabled."
        fi
    else
        echo "✅ Desktop notifications already available"
    fi
    
    # Check if sox is available for sound generation
    if ! command -v sox &> /dev/null; then
        echo "🔊 Installing sox for sound generation..."
        sudo apt-get install -y sox
        
        if [ $? -eq 0 ]; then
            echo "✅ Sound generation tools installed"
        else
            echo "⚠️  Failed to install sox. You'll need to manually create sound files."
        fi
    else
        echo "✅ Sound generation tools already available"
    fi
    
elif [[ "$OSTYPE" == "darwin"* ]]; then
    echo "🍎 macOS detected"
    echo "⚠️  Desktop notifications are not supported on macOS in this version"
    echo "🔊 Sound notifications should work with built-in audio support"
    
else
    echo "🪟 Windows or other OS detected"
    echo "⚠️  Desktop notifications are not supported on this OS"
    echo "🔊 Sound notifications may have limited support"
fi

# Create sounds directory if it doesn't exist
echo
echo "🔊 Setting up sound files..."
mkdir -p sounds

# Generate simple sound files if sox is available
if command -v sox &> /dev/null; then
    if [ ! -f "sounds/join.wav" ]; then
        echo "🎵 Creating join sound..."
        sox -n sounds/join.wav synth 0.5 sine 800
        echo "✅ Join sound created"
    else
        echo "✅ Join sound already exists"
    fi
    
    if [ ! -f "sounds/leave.wav" ]; then
        echo "🎵 Creating leave sound..."
        sox -n sounds/leave.wav synth 0.5 sine 400
        echo "✅ Leave sound created"
    else
        echo "✅ Leave sound already exists"
    fi
else
    echo "⚠️  Sox not available. Please create sound files manually."
    echo "   See sounds/README.md for instructions"
fi

# Create default configuration files
echo
echo "⚙️  Setting up configuration..."

# Check if monitored-users.json exists
if [ ! -f "monitored-users.json" ]; then
    echo "📝 Creating default monitored users configuration..."
    cat > monitored-users.json << 'EOF'
{
  "users": [
    "John Doe",
    "Jane Smith",
    "Important Speaker"
  ],
  "lastUpdated": "2025-01-27T00:00:00.000Z"
}
EOF
    echo "✅ Default monitored users created"
else
    echo "✅ Monitored users configuration already exists"
fi

# Check if notification-config.json exists
if [ ! -f "notification-config.json" ]; then
    echo "📝 Creating default notification configuration..."
    cat > notification-config.json << 'EOF'
{
  "desktop": {
    "enabled": true,
    "showOnJoin": true,
    "showOnLeave": true,
    "timeout": 5000
  },
  "sound": {
    "enabled": true,
    "joinSound": "join.wav",
    "leaveSound": "leave.wav",
    "volume": 0.7
  },
  "console": {
    "enabled": true,
    "useColors": true,
    "timestamp": true
  },
  "webhook": {
    "enabled": false,
    "url": "",
    "method": "POST"
  },
  "email": {
    "enabled": false,
    "smtp": {
      "host": "",
      "port": 587,
      "secure": false,
      "auth": {
        "user": "",
        "pass": ""
      }
    },
    "from": "",
    "to": []
  }
}
EOF
    echo "✅ Default notification configuration created"
else
    echo "✅ Notification configuration already exists"
fi

# Display final instructions
echo
echo "🎉 Setup Complete!"
echo "=================="
echo
echo "Next steps:"
echo "1. Install and configure ZoomOSC from https://www.liminalet.com/zoomosc"
echo "2. Configure ZoomOSC to send OSC messages to port 1241"
echo "3. Start the notification system:"
echo "   node main.js"
echo "4. Open the web interface at http://localhost:8080"
echo "5. Add the usernames you want to monitor"
echo "6. Test notifications to make sure everything works"
echo
echo "📚 For more information, see README.md"
echo "🐛 For troubleshooting, check the web interface logs"
echo
echo "🔔 Happy monitoring!"