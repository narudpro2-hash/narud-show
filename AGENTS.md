# AGENTS.md — NaruD Show

Instruções para agentes que trabalharem neste projeto.

## Visão geral

NaruD Show é a plataforma do músico: página pública do show (`/show/[slug]`) com repertório, pedidos de música e gorjetas Pix, mais um painel autenticado (`/painel`) para gerenciar repertório, pedidos e gorjetas.

Stack: Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4 + `zod` + `node:sqlite` + `qrcode` + Vitest. Gerenciador: `pnpm`.

## Comandos

```bash
pnpm dev          # dev server (next dev --webpack) em http://localhost:3000
pnpm build        # build de produção (next build --webpack)
pnpm start        # servidor de produção
pnpm lint         # eslint .
pnpm typecheck    # tsc --noEmit
pnpm test         # vitest run
pnpm seed         # dados demo (demo@narud.show / demo1234, slug banda-horizonte)
node scripts/generate-icons.mjs   # regenerar ícones PNG 192/512

docker compose up -d --build     # produção (ver DEPLOY.md)
```

Neste ambiente o `npm` está quebrado; use o pnpm do corepack:

```bash
node /root/.cache/node/corepack/pnpm/9.15.9/bin/pnpm.cjs <comando>
```

O build precisa de `--webpack` neste ambiente (Turbopack falha com `Invalid symlink` local).

O `next.config.ts` usa `output: "standalone"` para o container: o artefato de execução é `.next/standalone/server.js` (com `.next/static` e `public` copiados ao lado). `Dockerfile`, `docker-compose.yml` e `DEPLOY.md` descrevem a publicação em VPS/Docker com SQLite persistido em `./data`.

## Arquitetura

- `src/app/api/*`: rotas REST. Autenticadas usam `getCurrentUser()` + `getDb()`; públicas de escrita usam `checkSameOrigin` + `rateLimit`.
- `src/app/painel/*`: server components que redirecionam para `/entrar` sem sessão; layouts/páginas usam `getCurrentUser`.
- `src/app/show/[slug]/page.tsx`: server component `force-dynamic` com `generateMetadata`; renderiza `ShowClient`.
- `src/app/api/shows/[slug]/queue/route.ts`: fila pública do show (`getPublicShowQueue`) — só título/artista de quem está tocando e das próximas, nunca dados do solicitante.
- `src/components/show/ShowClient.tsx`: busca/filtro, modal de pedido, fila do palco com polling de 10s, acompanhamento de pedidos via `localStorage` + polling em `/api/shows/[slug]/requests`, e geração de gorjeta Pix em `/api/shows/[slug]/tips`.
- `src/components/panel/*`: `LivePanel` (polling de `/api/live` a cada 5s), `RepertoireManager`, `ProfileForm`, `PanelNav`.
- `src/components/panel/StageTools.tsx`: abas de palco; `Teleprompter` (rolagem via `requestAnimationFrame`, letras/cifras de `songs.notes`) e `Tuner` (microfone do navegador + `detectPitch`).
- `src/lib/pitch.ts`: `detectPitch` (YIN: diferença, média cumulativa normalizada, limiar 0,15, interpolação parabólica) e `frequencyToNote` (A4 = 440 Hz, cents). Puro e testável em Node; o áudio só existe no cliente.
- `src/lib/share.ts`: `createShareToken` (12 bytes → base64url de 16 caracteres), `isValidShareToken`, `sharePath`.
- `src/components/panel/LibraryManager.tsx` + `src/app/painel/biblioteca/page.tsx`: biblioteca com busca/filtro e gestão de links públicos por música.
- `src/app/b/[token]/page.tsx`: página pública somente leitura de uma música compartilhada (não expõe o token no HTML além da URL nem dados privados do dono).
- `src/app/api/songs/[id]/share/route.ts`: `POST` cria/reaproveita token (só o dono), `DELETE` revoga.
- `src/lib/repositories/show-sessions.ts`: `closeShowSession` (transação que cria a sessão e vincula pedidos/gorjetas em aberto) e `listShowSessionReports` (agregados calculados a partir dos registros arquivados).
- `src/app/api/show-sessions/route.ts`: `POST` encerra o show atual (401 sem sessão, 422 sem atividade).
- `src/components/panel/ShowHistory.tsx` + `src/app/painel/historico/page.tsx`: relatório por show encerrado e confirmação de gorjetas arquivadas (reusa `PATCH /api/tips/[id]`).
- Painel ao vivo, contadores e gorjetas consideram apenas registros em aberto (`show_id IS NULL`); o público continua acompanhando pedidos antigos por `getPublicRequestStatuses`.
- `src/lib/csv.ts`: `escapeCsvField`/`toCsv` (separador `;`), `centsToCsvAmount` (decimal com vírgula) e `withUtf8Bom`. A exportação fica em `src/app/api/show-sessions/export/route.ts` (`listArchivedTipsByUser` → CSV com `Content-Disposition: attachment`).
- `src/lib/repositories/password-resets.ts`: tokens de redefinição (guarda apenas sha256; um token por usuário; valida expiração; remoção em uso único).
- `src/lib/mailer.ts`: envio plugável via Resend (`RESEND_API_KEY`/`EMAIL_FROM`) e fallback de log. `NARUD_DEV_SHOW_RESET_LINK=true` expõe o link na resposta apenas em desenvolvimento.
- `src/app/api/auth/forgot-password` e `.../reset-password`: resposta genérica (sem revelar e-mails cadastrados), rate limit, redefinição em transação que consome o token e encerra as sessões do usuário.
- Páginas `/recuperar-senha` e `/redefinir-senha` com os formulários em `src/components/auth/`.
- `src/lib/db.ts`: `createDb(filename)` (use `":memory:"` em testes), `getDb()` singleton com WAL em `data/narud.db`. Ignorado no git.
- `src/lib/repositories/*`: todo SQL fica aqui (`users`, `sessions`, `songs`, `requests`, `tips`). Toda operação de escrita do músico recebe `userId` e filtra por ele.
- `src/lib/pix.ts`: TLV + CRC16-CCITT; `buildPixPayload` monta BR Code estático (sem valor) ou dinâmico (com valor, txid). Chave Pix validada pelo próprio builder.
- `src/lib/session.ts`: cookie `narud_session` httpOnly, sameSite=lax, 30 dias; banco guarda sha256 do token.
- `src/lib/http.ts`: `jsonError`, `parseJson`, `rateLimit` em memória, `checkSameOrigin`, `clientIp`.
- `src/lib/validation.ts`: schemas zod; mensagens de erro em pt-BR expostas via `zodErrorMessage`.
- `src/lib/domain.ts`: labels/status e categorias de música.
- `src/lib/status-ui.ts`: classes Tailwind de badges de status (compartilhadas entre painel e show).
- `src/lib/format.ts`: `formatBRL`, `formatDateTime`/`formatTime` com timezone fixo `America/Sao_Paulo` (evita mismatch de hidratação).
- `supabase/migrations/0001_init.sql`: schema PostgreSQL de referência para a futura migração ao Supabase (não conectado).

## Convenções

- Responder sempre em pt-BR; código/identificadores em inglês, textos de UI em pt-BR.
- Datas no banco em ISO UTC (`new Date().toISOString()`); exibição em `America/Sao_Paulo`.
- Validação com zod antes de tocar no banco; erros de negócio em pt-BR com status HTTP adequado.
- Rotas públicas de escrita: `rateLimit` + `checkSameOrigin`; nunca expor dados de outros usuários (ver `getPublicRequestStatuses`).
- Server components buscam dados via repositórios; mutações no cliente usam `apiRequest` (`src/lib/api-client.ts`) e `router.refresh()`.
- UI escura “palco à noite”: classes utilitárias em `src/app/globals.css` (`card`, `btn`, `btn-primary`, `btn-secondary`, `btn-ghost`, `btn-danger`, `btn-sm`, `input`, `label`, `badge`, `chip-button`, `bg-stage-glow`). Reutilize essas classes em vez de estilos inline.
- Ícones em `src/components/icons.tsx` (SVG). Não adicionar biblioteca de ícones sem necessidade.
- Sempre que exibir um link para o usuário (referência, link público, Pix etc.), coloque um `CopyButton` ao lado para copiar com um toque.
- Client components precisam de `"use client"`; evite `setState` síncrono dentro de `useEffect` (regra do ESLint `react-hooks/set-state-in-effect`).
- Testes Vitest em `src/**/*.test.ts`; sempre `createDb(":memory:")`, nunca o banco real.
- Não commitar/pushar sem confirmação explícita; nunca commitar segredos (`.env.local` está no `.gitignore`).

## Estado atual / pendências

- MVP local funcionando em SQLite; Supabase ainda não conectado (sem credenciais).
- Seed demo: `demo@narud.show` / `demo1234`, show em `/show/banda-horizonte`.
- Grafia da marca **NaruD** ainda a confirmar com o usuário.
- Fase 2 concluída: teleprompter, afinador cromático, biblioteca musical e links compartilhados (por música, revogáveis).
- Histórico: “Encerrar show” no painel ao vivo arquiva pedidos/gorjetas em `show_sessions`; relatório em `/painel/historico`.
- Migrações leves de schema ficam em `ensureMigrations` em `src/lib/db.ts` (ex.: `share_token` e `show_id` adicionados a bancos antigos).
- Afinador depende de `getUserMedia` (HTTPS ou localhost) e do suporte do navegador a Web Audio.
