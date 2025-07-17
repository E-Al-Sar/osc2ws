# Sound Files for Zoom User Notifications

This directory contains sound files that will be played when users join or leave Zoom meetings.

## Default Sound Files

The system looks for these files:
- `join.wav` - Played when a monitored user joins the meeting
- `leave.wav` - Played when a monitored user leaves the meeting

## Adding Custom Sounds

1. **Supported Formats**: WAV files are recommended for best compatibility
2. **File Names**: Use exactly `join.wav` and `leave.wav` (case-sensitive)
3. **Volume**: Keep sounds brief (1-3 seconds) and at reasonable volume levels

## Creating Simple Sound Files

If you don't have sound files, you can create simple beep sounds using system tools:

### Linux (using sox):
```bash
# Install sox if not available
sudo apt-get install sox

# Create a simple beep for join (higher pitch)
sox -n join.wav synth 0.5 sine 800

# Create a simple beep for leave (lower pitch)
sox -n leave.wav synth 0.5 sine 400
```

### Linux (using ffmpeg):
```bash
# Install ffmpeg if not available
sudo apt-get install ffmpeg

# Create a simple tone for join
ffmpeg -f lavfi -i "sine=frequency=800:duration=0.5" join.wav

# Create a simple tone for leave
ffmpeg -f lavfi -i "sine=frequency=400:duration=0.5" leave.wav
```

### macOS:
```bash
# Use system sounds or create with sox (install via Homebrew)
brew install sox
sox -n join.wav synth 0.5 sine 800
sox -n leave.wav synth 0.5 sine 400
```

## Alternative: Use System Sounds

If you prefer to use existing system sounds, you can copy them:

### Linux:
```bash
# Copy system notification sound for join
cp /usr/share/sounds/alsa/Front_Left.wav join.wav

# Copy system alert sound for leave
cp /usr/share/sounds/alsa/Front_Right.wav leave.wav
```

### macOS:
```bash
# Copy system sounds (convert to WAV if needed)
cp /System/Library/Sounds/Ping.aiff join.wav
cp /System/Library/Sounds/Sosumi.aiff leave.wav
```

## Testing Sounds

You can test your sound files using the web interface at http://localhost:8080 by clicking the "Test Notifications" button.

## Troubleshooting

1. **No sound playing**: Check that your system has audio output enabled
2. **Permission errors**: Make sure the sound files are readable by the application
3. **Format issues**: Ensure files are in WAV format and not corrupted
4. **Volume issues**: Adjust system volume or use audio editing software to modify sound levels

## Configuration

Sound notifications can be enabled/disabled in the web interface or by modifying the `notification-config.json` file:

```json
{
  "sound": {
    "enabled": true,
    "joinSound": "join.wav",
    "leaveSound": "leave.wav",
    "volume": 0.7
  }
}
```