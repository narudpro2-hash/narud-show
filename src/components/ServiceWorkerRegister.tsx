"use client";

import { useEffect } from "react";

/** Registra o service worker apenas em produção (PWA instalável). */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Falha no registro não impede o uso do app.
    });
  }, []);

  return null;
}
