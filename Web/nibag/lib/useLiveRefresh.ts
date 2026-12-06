"use client";
import { useEffect, useState } from "react";

export function useLiveRefresh(refetch: () => unknown) {
  const [message, setMessage] = useState("");

  useEffect(() => {
    let ws: WebSocket | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;

    function connect() {
      ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws/bo`);
      ws.onmessage = () => {
        refetch();
        setMessage(`Données mises à jour à ${new Date().toLocaleTimeString("fr-FR")}`);
      };
      ws.onclose = () => {
        if (!stopped) timer = setTimeout(connect, 3000);
      };
    }
    connect();

    return () => {
      stopped = true;
      clearTimeout(timer);
      ws?.close();
    };
  }, [refetch]);

  return message;
}
