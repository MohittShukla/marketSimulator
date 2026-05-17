/**
 * HFT Engine WebSocket Relay
 * 
 * Spawns the C++ engine_server as a child process,
 * pipes commands from WebSocket clients to its stdin,
 * and broadcasts JSON state events from its stdout.
 */

const { spawn } = require('child_process');
const { WebSocketServer } = require('ws');
const path = require('path');

const PORT = 8765;
const ENGINE_PATH = path.join(__dirname, '..', 'engine_server');

let engine = null;
let clients = new Set();

function spawnEngine() {
  console.log('[RELAY] Spawning C++ engine...');
  engine = spawn(ENGINE_PATH, [], {
    stdio: ['pipe', 'pipe', 'pipe'],
    cwd: path.join(__dirname, '..'),
  });

  let buffer = '';

  engine.stdout.on('data', (data) => {
    buffer += data.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop(); // Keep incomplete line in buffer

    for (const line of lines) {
      if (line.startsWith('EVENT:')) {
        const colonIdx = line.indexOf(':', 6);
        const eventType = line.substring(6, colonIdx);
        const payload = line.substring(colonIdx + 1);

        const message = JSON.stringify({
          type: eventType,
          data: JSON.parse(payload),
          timestamp: Date.now(),
        });

        for (const client of clients) {
          if (client.readyState === 1) {
            client.send(message);
          }
        }
      }
    }
  });

  engine.stderr.on('data', (data) => {
    // Engine stderr (trade prints etc) - just log them
    // console.log('[ENGINE]', data.toString());
  });

  engine.on('close', (code) => {
    console.log(`[RELAY] Engine exited with code ${code}`);
    engine = null;
  });

  engine.on('error', (err) => {
    console.error('[RELAY] Engine spawn error:', err);
    engine = null;
  });
}

function sendToEngine(command) {
  if (engine && engine.stdin.writable) {
    engine.stdin.write(command + '\n');
  }
}

function restartEngine() {
  if (engine) {
    engine.kill();
    engine = null;
  }
  setTimeout(() => {
    spawnEngine();
    // Wait a bit for the engine to start, then seed
    setTimeout(() => {
      sendToEngine('SEED');
    }, 300);
  }, 200);
}

// --- WebSocket Server ---
const wss = new WebSocketServer({ port: PORT });

wss.on('connection', (ws) => {
  console.log('[RELAY] Client connected');
  clients.add(ws);

  // If engine isn't running, start it
  if (!engine) {
    spawnEngine();
    setTimeout(() => sendToEngine('SEED'), 300);
  } else {
    // Send current state to new client
    sendToEngine('STATE');
  }

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());
      
      switch (msg.action) {
        case 'ADD_ORDER':
          sendToEngine(`ADD ${msg.qty} ${msg.price} ${msg.isBuy ? 1 : 0}`);
          break;
        case 'DELETE_ORDER':
          sendToEngine(`DELETE ${msg.orderId}`);
          break;
        case 'GET_STATE':
          sendToEngine('STATE');
          break;
        case 'RESET':
          restartEngine();
          break;
        default:
          console.log('[RELAY] Unknown action:', msg.action);
      }
    } catch (err) {
      console.error('[RELAY] Parse error:', err);
    }
  });

  ws.on('close', () => {
    console.log('[RELAY] Client disconnected');
    clients.delete(ws);
  });
});

console.log(`[RELAY] WebSocket server running on ws://localhost:${PORT}`);

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n[RELAY] Shutting down...');
  if (engine) engine.kill();
  wss.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  if (engine) engine.kill();
  wss.close();
  process.exit(0);
});
