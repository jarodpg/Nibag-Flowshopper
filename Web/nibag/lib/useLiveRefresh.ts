"use client";
import { useEffect, useState } from "react";

export function useLiveRefresh(refetch: () => unknown) {
  const [message, setMessage] = useState("");

  useEffect(() => {
    let ws: WebSocket | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let pending: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    function connect() {
      ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws/bo`);
      ws.onmessage = () => {
        if (pending) return;
        pending = setTimeout(() => {
          pending = undefined;
          refetch();
          setMessage(`Données mises à jour à ${new Date().toLocaleTimeString("fr-FR")}`);
        }, 2000);
      };
      ws.onclose = () => {
        if (!stopped) timer = setTimeout(connect, 3000);
      };
    }
    connect();

    return () => {
      stopped = true;
      clearTimeout(timer);
      clearTimeout(pending);
      ws?.close();
    };
  }, [refetch]);

  return message;
}
