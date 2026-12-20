# Deploy do NaruD Show

O NaruD Show roda em qualquer servidor com **Docker** (VPS, PC, Render, Fly.io, Railway...). O banco é SQLite em arquivo, persistido em `./data`.

> A Vercel não é indicada para este setup: funções serverless não mantêm o arquivo SQLite. Para Vercel seria necessário migrar para Postgres/Supabase primeiro.

## Pré-requisitos no servidor

- Docker Engine + Docker Compose v2
- Porta 3000 liberada (ou proxy reverso com HTTPS)

## Primeira publicação (VPS)

1. Clone o repositório:

   ```bash
   git clone https://github.com/narudpro2-hash/narud-show.git
   cd narud-show
   ```

2. Crie o `.env` com o domínio real:

   ```bash
   cp .env.example .env
   # edite NEXT_PUBLIC_APP_URL=https://seu-dominio.com
   ```

3. Suba o container:

   ```bash
   docker compose up -d --build
   ```

4. Abra `http://IP-DO-SERVIDOR:3000` para conferir e crie sua conta em `/cadastrar`.

## HTTPS com domínio (Caddy)

Exemplo de `Caddyfile` na mesma máquina:

```
seu-dominio.com {
    reverse_proxy 127.0.0.1:3000
}
```

O Caddy gera o certificado SSL automaticamente. Configure o DNS do domínio apontando para o IP do servidor.

## Atualizar uma versão nova

```bash
git pull
docker compose up -d --build
```

## Backup do banco

```bash
cp data/narud.db backup/narud-$(date +%F).db
```

Faça backup antes de cada atualização.

## Variáveis de ambiente

| Variável | Descrição |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | URL pública (QR Codes, links de e-mail) |
| `NARUD_DB_PATH` | Caminho do SQLite (padrão no container: `/app/data/narud.db`) |
| `RESEND_API_KEY` | Envio de e-mail (opcional) |
| `EMAIL_FROM` | Remetente dos e-mails (opcional) |
| `NARUD_DEV_SHOW_RESET_LINK` | Só desenvolvimento; nunca ative em produção |

Nunca versione `.env` (já está no `.gitignore`).
