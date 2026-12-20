# NaruD Show

> **O público escolhe, o músico toca e a música aproxima.**

Plataforma para músicos, bandas e artistas independentes: no show, a plateia escaneia um QR Code, acessa o repertório, pede músicas e envia gorjetas via Pix. O músico acompanha pedidos e gorjetas em tempo real pelo painel.

Parte do ecossistema **ND System**.

## O que já está no MVP

- **Conta do músico**: cadastro, login, sessão via cookie httpOnly (30 dias), recuperação de senha por link com token de uso único (1 hora, invalida sessões antigas) e perfil do show (nome artístico, slug, bio, cidade, chave Pix).
- **Repertório**: CRUD de músicas com categoria, letra/cifra/observações, link de referência e ativar/ocultar no show.
- **Página pública do show** (`/show/[slug]`): repertório ativo com busca e filtro por categoria, pedido de música do repertório ou sugestão livre, fila do palco (tocando agora + próximas, atualizada sozinha) e acompanhamento dos próprios pedidos no navegador (polling de status).
- **Gorjetas via Pix**: gera BR Code (Copia e Cola) e QR Code direto para a chave Pix do músico, com valor definido ou livre. O dinheiro vai para a conta do músico; o app só registra e o músico confirma o recebimento.
- **Painel ao vivo** (`/painel/ao-vivo`): pedidos e gorjetas atualizados a cada 5s, com aceitar/colocar na fila, tocar, concluir, recusar e confirmar gorjeta recebida.
- **Ferramentas de palco** (`/painel/ferramentas`): teleprompter com letra/cifra das músicas do repertório (rolagem automática com velocidade e tamanho ajustáveis) e afinador cromático que usa o microfone do navegador (algoritmo YIN; nada é gravado ou enviado).
- **Biblioteca musical** (`/painel/biblioteca`): letras/cifras e referências do repertório com busca no conteúdo, filtro por categoria e **links compartilhados** por música (`/b/[token]`, somente leitura, revogáveis) para enviar à banda.
- **Histórico de shows** (`/painel/historico`): o botão “Encerrar show” no painel ao vivo arquiva a noite numa sessão, zera o painel e gera o relatório (pedidos, pedidos sem resposta, gorjetas recebidas/informadas). Gorjetas ainda não confirmadas ficam no histórico para confirmação, e o relatório pode ser **exportado em CSV** (`/api/show-sessions/export`, pronto para Excel pt-BR).
- **QR Code do show** no painel para imprimir ou mostrar no palco.
- **PWA**: manifest, ícones e service worker básico (instalável; cache simples de assets).

## Stack

- [Next.js 16](https://nextjs.org) (App Router) + React 19 + TypeScript
- Tailwind CSS v4
- `zod` para validação
- `node:sqlite` como banco local do MVP (arquivo em `data/narud.db`)
- `qrcode` para gerar QR Codes (show e Pix)
- `tsx` para rodar o script de seed
- Vitest para testes unitários

> O schema PostgreSQL/Supabase está preparado em `supabase/migrations/0001_init.sql` para a próxima etapa. O app ainda usa SQLite local, então funciona sem nenhuma credencial externa.

## Pré-requisitos

- Node.js **22.5+** (usa `node:sqlite`; o ambiente foi testado com 22.22)
- `pnpm` 9+ (neste ambiente: `node /root/.cache/node/corepack/pnpm/9.15.9/bin/pnpm.cjs <comando>`)

## Como rodar
```bash
pnpm install
pnpm seed          # cria o show demo e 10 músicas em data/narud.db
pnpm dev           # http://localhost:3000 (dev com webpack)
```

Conta demo criada pelo seed:

- E-mail: `demo@narud.show`
- Senha: `demo1234`
- Show público: `http://localhost:3000/show/banda-horizonte`

Para testar outro músico, cadastre-se em `/cadastrar` e use o link/QR Code exibido no painel.

### Variáveis de ambiente

Copie `.env.example` para `.env.local` se quiser personalizar:

| Variável | Descrição | Padrão |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | URL pública usada no link e QR Code do show | host da requisição |
| `NARUD_DB_PATH` | Caminho do arquivo SQLite | `data/narud.db` |
| `RESEND_API_KEY` | Chave da API do Resend para enviar e-mails | sem envio (link no log) |
| `EMAIL_FROM` | Remetente dos e-mails | `NaruD Show <onboarding@resend.dev>` |
| `NARUD_DEV_SHOW_RESET_LINK` | `true` devolve o link de redefinição na resposta (só desenvolvimento) | `false` |

Nunca commite `.env.local` nem chaves Pix reais de terceiros. Sem provedor de e-mail configurado, o link de redefinição de senha aparece no log do servidor; para testar pela tela, rode com `NARUD_DEV_SHOW_RESET_LINK=true`.

## Comandos

| Comando | O que faz |
| --- | --- |
| `pnpm dev` | Servidor de desenvolvimento (`next dev --webpack`) |
| `pnpm build` | Build de produção (`next build --webpack`) |
| `pnpm start` | Sobe o build de produção |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Testes Vitest (`src/**/*.test.ts`) |
| `pnpm seed` | Popula o banco local com o show demo (idempotente) |

> O build usa `--webpack` porque o Turbopack falhou neste ambiente com `Invalid symlink` (erro do ambiente de arquivos). Em outra máquina, `next build` padrão deve funcionar.

## Publicação

O projeto está pronto para rodar em qualquer servidor com Docker (VPS, PC, Render, Fly.io). Passo a passo em [DEPLOY.md](./DEPLOY.md).

```bash
docker compose up -d --build
```

> A Vercel não é indicada para este setup: o SQLite em arquivo não persiste em funções serverless (seria preciso migrar para Postgres/Supabase).

## Estrutura

```
src/
  app/
    api/              rotas REST (auth, songs, profile, live, shows públicas, requests, tips)
    painel/           área autenticada do músico
    show/[slug]/      página pública do show
    entrar/ cadastrar/ telas de autenticação
  components/
    auth/ panel/ show/  componentes de UI (client components)
  lib/
    auth-core.ts      hash scrypt de senha e token de sessão
    db.ts             conexão SQLite + schema
    pix.ts            gerador de BR Code Pix (TLV + CRC16)
    session.ts        cookie de sessão e usuário atual
    repositories/     acesso a users, sessions, songs, requests, tips
    validation.ts     schemas zod
scripts/
  seed.ts             dados demo
  generate-icons.mjs  ícones PNG do PWA
supabase/migrations/  schema PostgreSQL de referência
public/               manifest, service worker, ícones
```

## Testes

Os testes cobrem:

- `pix.test.ts`: TLV, CRC16-CCITT e montagem do BR Code (inclui vetor oficial)
- `pitch.test.ts`: detecção de tom (YIN) com senoides sintéticas e conversão frequência → nota/cents
- `share.test.ts`: formato e unicidade dos tokens de link público
- `csv.test.ts`: escape de campos, separador e BOM UTF-8 da exportação
- `slug.test.ts`: normalização e unicidade de slugs
- `auth-core.test.ts`: hash/verificação de senha e tokens de sessão
- `validation.test.ts`: schemas zod
- `repositories/repositories.test.ts`: repositórios em SQLite `:memory:`

```bash
pnpm test
```

## Segurança e limites do MVP

- Senhas com `scrypt` + sal aleatório; sessões guardam apenas sha256 do token.
- Cookie de sessão `httpOnly`, `sameSite=lax`, `secure` em produção.
- APIs de escrita validam origem (`checkSameOrigin`) e têm rate limit simples em memória.
- Headers de segurança em `next.config.ts`.
- **Gorjetas não passam por gateway**: o app gera o Pix para a chave do músico e registra a intenção. A confirmação é manual no painel. Não há conciliação bancária automática.
- Rate limit em memória não é compartilhado entre instâncias; para produção, migrar para Redis/upstash.
- Sem Supabase conectado ainda: o schema em `supabase/migrations/` é referência para a próxima etapa.

## Próximos passos sugeridos

- Conectar Supabase/Postgres com credenciais em `.env.local` (migrar repositórios de SQLite).
- Verificação de e-mail no cadastro.
- Notificações em tempo real (Supabase Realtime) no lugar do polling.
