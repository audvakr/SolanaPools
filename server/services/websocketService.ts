import { WebSocketServer, WebSocket } from "ws";
import { Server } from "http";

export class WebSocketService {
  private wss: WebSocketServer;
  private clients: Set<WebSocket> = new Set();

  constructor(server: Server) {
    this.wss = new WebSocketServer({ 
      server: server,
      path: '/ws'
    });

    this.wss.on('connection', (ws: WebSocket) => {
      console.log('New WebSocket client connected');
      this.clients.add(ws);

      ws.on('close', () => {
        console.log('WebSocket client disconnected');
        this.clients.delete(ws);
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.clients.delete(ws);
      });

      // Send initial connection confirmation
      this.sendToClient(ws, 'connection', { status: 'connected' });
    });
  }

  private sendToClient(ws: WebSocket, type: string, data: any) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type, data }));
    }
  }

  broadcast(type: string, data: any) {
    const message = JSON.stringify({ type, data });
    
    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });

    // Clean up closed connections
    this.clients.forEach((client) => {
      if (client.readyState !== WebSocket.OPEN) {
        this.clients.delete(client);
      }
    });
  }

  getConnectedClientsCount(): number {
    return this.clients.size;
  }
}
