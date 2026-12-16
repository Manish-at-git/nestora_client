/** Shared browser WebSocket client; feature modules can subscribe without reconnect logic. */

import apiClient from "@/services/api/apiClient";

export interface SocketMessage {
  type: string;
  [key: string]: unknown;
}

type MessageListener = (message: SocketMessage) => void;

const backendUrl = (import.meta.env.VITE_BACKEND_URL || "") as string;
const configuredWsUrl = (import.meta.env.VITE_WS_URL || "") as string;
const wsOrigin = (configuredWsUrl || backendUrl).replace(/\/$/, "").replace(/^http(s?):/, "ws$1:");
const baseSocketUrl = `${wsOrigin}/api/ws`;
const usesCrossOriginWs = Boolean(
  configuredWsUrl && configuredWsUrl.replace(/\/$/, "") !== backendUrl.replace(/\/$/, "")
);

async function resolveSocketUrl(): Promise<string> {
  if (!usesCrossOriginWs) {
    return baseSocketUrl;
  }
  const response = await apiClient.get<{ data?: { token?: string } }>("/ws/token");
  const token = response.data?.data?.token;
  if (!token) {
    throw new Error("Missing WebSocket authentication token");
  }
  return `${baseSocketUrl}?token=${encodeURIComponent(token)}`;
}

class SocketClient {
  private socket: WebSocket | null = null;
  private connection: Promise<void> | null = null;
  private readonly listeners = new Set<MessageListener>();

  async connect(): Promise<void> {
    if (this.socket?.readyState === WebSocket.OPEN) return;
    if (this.connection) return this.connection;

    this.connection = (async () => {
      const socketUrl = await resolveSocketUrl();
      await new Promise<void>((resolve, reject) => {
        const socket = new WebSocket(socketUrl);
        this.socket = socket;

        socket.onopen = () => {
          resolve();
        };
        socket.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data) as SocketMessage;
            this.listeners.forEach((listener) => listener(message));
          } catch {
            // Ignore malformed transport messages; domain consumers only receive JSON events.
          }
        };
        socket.onerror = () => {
          reject(new Error("Realtime connection failed"));
        };
        socket.onclose = () => {
          this.socket = null;
        };
      });
    })().finally(() => {
      this.connection = null;
    });

    return this.connection;
  }

  send(type: string, payload: Record<string, unknown> = {}): void {
    if (this.socket?.readyState !== WebSocket.OPEN) return;
    this.socket.send(JSON.stringify({ type, ...payload }));
  }

  onMessage(listener: MessageListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  disconnect(): void {
    this.socket?.close();
    this.socket = null;
    this.connection = null;
  }
}

export const socketClient = new SocketClient();

/** Function API for feature code that should not depend on the client implementation class. */
export const connectSocket = (): Promise<void> => socketClient.connect();
export const sendSocketMessage = (
  type: string,
  payload: Record<string, unknown> = {}
): void => socketClient.send(type, payload);
export const listenSocketMessage = (listener: MessageListener): (() => void) =>
  socketClient.onMessage(listener);
export const disconnectSocket = (): void => socketClient.disconnect();
