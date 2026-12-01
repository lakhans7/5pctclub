#!/usr/bin/env bash
# Tears down the temporary public tunnel + the production server on :3200.
# Your `next dev` on :3000 and everything else is left alone.
set -e
echo "Stopping cloudflared tunnel…"
pkill -f "cloudflared tunnel --url http://localhost:3200" 2>/dev/null || true
echo "Stopping next start on :3200…"
lsof -ti:3200 | xargs kill 2>/dev/null || true
echo "Done. The public URL is now dead."
echo "To also undo the demo-password rotation, run: npm run db:seed"
