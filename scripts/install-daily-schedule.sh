#!/bin/zsh
set -euo pipefail

PLIST="$HOME/Library/LaunchAgents/com.dreamz.automation.daily.plist"
SCRIPT="/Users/ruhilfuturetechnologies/.gemini/antigravity/scratch/dreamz-automation-engine/scripts/daily-run.sh"

chmod +x "$SCRIPT"
mkdir -p "$HOME/Library/LaunchAgents"

cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.dreamz.automation.daily</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/zsh</string>
    <string>$SCRIPT</string>
  </array>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key>
    <integer>9</integer>
    <key>Minute</key>
    <integer>0</integer>
  </dict>
  <key>StandardOutPath</key>
  <string>/Users/ruhilfuturetechnologies/.gemini/antigravity/scratch/dreamz-automation-engine/output/daily.log</string>
  <key>StandardErrorPath</key>
  <string>/Users/ruhilfuturetechnologies/.gemini/antigravity/scratch/dreamz-automation-engine/output/daily.log</string>
</dict>
</plist>
EOF

launchctl unload "$PLIST" 2>/dev/null || true
launchctl load "$PLIST"

echo "Daily 9:00 AM DREAMZ automation installed!"
echo "Logs: /Users/ruhilfuturetechnologies/.gemini/antigravity/scratch/dreamz-automation-engine/output/daily.log"
echo "To stop anytime: launchctl unload $PLIST"
