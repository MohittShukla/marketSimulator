#!/bin/bash
# HFT Dashboard Launcher
# Starts the WebSocket relay and the Vite dev server.

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "╔══════════════════════════════════════════╗"
echo "║   🚀 HFT ENGINE DASHBOARD LAUNCHER      ║"
echo "╚══════════════════════════════════════════╝"
echo ""

# Compile the C++ engine if needed
if [ ! -f "$SCRIPT_DIR/engine_server" ] || [ "$SCRIPT_DIR/server_main.cpp" -nt "$SCRIPT_DIR/engine_server" ]; then
  echo "⚙️  Compiling C++ engine..."
  g++ -std=c++17 -O2 -o "$SCRIPT_DIR/engine_server" "$SCRIPT_DIR/server_main.cpp"
  echo "✅ Engine compiled."
fi

# Start WebSocket relay in background
echo "🔌 Starting WebSocket relay on ws://localhost:8765..."
node "$SCRIPT_DIR/relay/server.js" &
RELAY_PID=$!

# Start Vite dev server in background
echo "🌐 Starting Dashboard on http://localhost:5173..."
cd "$SCRIPT_DIR/dashboard" && npm run dev &
VITE_PID=$!

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Dashboard:  http://localhost:5173"
echo "  WebSocket:  ws://localhost:8765"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Press Ctrl+C to stop all services."
echo ""

# Trap Ctrl+C to kill both
cleanup() {
  echo ""
  echo "🛑 Shutting down..."
  kill $RELAY_PID 2>/dev/null
  kill $VITE_PID 2>/dev/null
  wait
  echo "✅ All services stopped."
}
trap cleanup SIGINT SIGTERM

# Wait for both processes
wait
