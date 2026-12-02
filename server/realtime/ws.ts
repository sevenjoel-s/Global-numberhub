import type { Server as HttpServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { adminAuth } from '../auth.ts';

interface AuthenticatedClient {
  ws: WebSocket;
  uid: string;
}

const clients = new Set<AuthenticatedClient>();

export function attachWebSocketServer(httpServer: HttpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    let clientRecord: AuthenticatedClient | null = null;

    const authTimeout = setTimeout(() => {
      if (!clientRecord && ws.readyState === WebSocket.OPEN) {
        ws.close(4001, 'Authentication timeout');
      }
    }, 10000);

    ws.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as { type?: string; token?: string };
        if (msg.type === 'auth' && typeof msg.token === 'string') {
          const decoded = await adminAuth.verifyIdToken(msg.token);
          if (!decoded.email_verified) {
            ws.close(4003, 'Verified email required');
            return;
          }
          clearTimeout(authTimeout);
          clientRecord = { ws, uid: decoded.uid };
          clients.add(clientRecord);
          ws.send(JSON.stringify({ type: 'connected', uid: decoded.uid, timestamp: new Date().toISOString() }));
        } else if (msg.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
        }
      } catch {
        ws.close(4002, 'Invalid authentication token');
      }
    });

    ws.on('close', () => {
      clearTimeout(authTimeout);
      if (clientRecord) {
        clients.delete(clientRecord);
      }
    });
  });

  return wss;
}

export function emitUserRealtimeEvent(
  uid: string,
  event: {
    type: 'order:status' | 'sms:received' | 'sms:status' | 'call:event' | 'notification:new';
    payload: Record<string, unknown>;
  }
) {
  const serialized = JSON.stringify({
    ...event,
    timestamp: new Date().toISOString(),
  });
  for (const client of clients) {
    if (client.uid === uid && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(serialized);
    }
  }
}
