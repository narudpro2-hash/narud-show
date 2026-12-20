// Service worker mínimo do NaruD Show.
// Por enquanto mantém o app "instalável" (PWA) sem cache agressivo:
// o conteúdo sempre vem da rede para evitar dados desatualizados no show ao vivo.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Requisições seguem direto para a rede (comportamento padrão do navegador).
});
