// ============================================================================
// SENTIO TRADE — WEBSOCKET HOOK (Real-time tick stream from backend)
// ============================================================================

"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import type { TickEvent, AlertPayload, NewsCluster } from "./types";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:4000/ws";

type WSEvent =
  | { event: "tick"; data: TickEvent }
  | { event: "cluster:created"; data: NewsCluster }
  | { event: "cluster:updated"; data: NewsCluster }
  | { event: "alert:triggered"; data: { payload: AlertPayload } };

export function useWebSocket(userId: string | null, onMessage: (event: WSEvent) => void) {
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const connect = useCallback(() => {
    try {
      const finalUserId = userId || "demo-user";
      const ws = new WebSocket(`${WS_URL}?userId=${finalUserId}`);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        console.log(`[WS] Connected to Sentio Trade backend for user: ${finalUserId}`);
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as WSEvent;
          onMessage(parsed);
        } catch {
          /* skip malformed */
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        setTimeout(connect, 3000); // Auto-reconnect
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch {
      setTimeout(connect, 3000);
    }
  }, [userId, onMessage]);

  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) {
        wsRef.current.onclose = null; // Prevent reconnect on cleanup
        wsRef.current.close();
      }
    };
  }, [connect]);

  return { isConnected };
}
