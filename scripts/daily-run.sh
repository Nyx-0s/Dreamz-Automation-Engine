#!/bin/zsh
set -euo pipefail

PROJECT_DIR="/Users/ruhilfuturetechnologies/.gemini/antigravity/scratch/dreamz-automation-engine"
cd "$PROJECT_DIR"

export PATH="/Users/ruhilfuturetechnologies/.local/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin"

DAY=$(date +%u)
case "$DAY" in
  1) LANG="german" ;;
  2) LANG="ielts" ;;
  3) LANG="french" ;;
  4) LANG="pte" ;;
  5) LANG="japanese" ;;
  6) LANG="spanish" ;;
  *) LANG="english" ;;
esac

echo "[$(date)] Starting daily DREAMZ agent for language: $LANG" >> "$PROJECT_DIR/output/daily.log"
mkdir -p "$PROJECT_DIR/output"

if [ -f "$PROJECT_DIR/.env" ] && grep -q "YOUTUBE_REFRESH_TOKEN=" "$PROJECT_DIR/.env"; then
  node "$PROJECT_DIR/scripts/video-agent.mjs" --lang="$LANG" --upload >> "$PROJECT_DIR/output/daily.log" 2>&1
else
  node "$PROJECT_DIR/scripts/video-agent.mjs" --lang="$LANG" >> "$PROJECT_DIR/output/daily.log" 2>&1
fi

echo "[$(date)] Finished daily DREAMZ agent for language: $LANG" >> "$PROJECT_DIR/output/daily.log"
