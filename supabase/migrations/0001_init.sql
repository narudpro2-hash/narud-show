-- NaruD Show — schema inicial (PostgreSQL / Supabase)
-- Referência para a etapa de migração do SQLite local para o Supabase.
-- O app ainda roda em SQLite (src/lib/db.ts); ao conectar o Supabase será
-- preciso ajustar os repositórios (tipos de data e nomes de colunas).
-- Aplicação: painel SQL do Supabase ou `supabase db push`.

CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  stage_name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  bio TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  pix_key TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower
  ON public.users (lower(email));
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_slug_lower
  ON public.users (lower(slug));

CREATE TABLE IF NOT EXISTS public.sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON public.sessions (user_id);

CREATE TABLE IF NOT EXISTS public.songs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  artist TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Outras',
  notes TEXT NOT NULL DEFAULT '',
  reference_url TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT true,
  share_token TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_songs_user ON public.songs (user_id, active);

CREATE TABLE IF NOT EXISTS public.show_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_show_sessions_user
  ON public.show_sessions (user_id, ended_at DESC);

CREATE TABLE IF NOT EXISTS public.requests (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  song_id TEXT REFERENCES public.songs(id) ON DELETE SET NULL,
  show_id TEXT REFERENCES public.show_sessions(id) ON DELETE SET NULL,
  song_title TEXT NOT NULL,
  song_artist TEXT NOT NULL DEFAULT '',
  guest_name TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pendente'
    CHECK (status IN ('pendente', 'na_fila', 'tocando', 'concluido', 'recusado')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_requests_user
  ON public.requests (user_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.tips (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  show_id TEXT REFERENCES public.show_sessions(id) ON DELETE SET NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  guest_name TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'informada'
    CHECK (status IN ('informada', 'recebida')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  received_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_tips_user
  ON public.tips (user_id, status, created_at DESC);

-- O app usa o próprio hash de senha (scrypt) e sessões no banco, então o
-- Row Level Security fica desativado para as tabelas acessadas pelo servidor
-- com a service role. Ao expor leitura pública direta, criar políticas RLS.
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.songs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.show_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tips ENABLE ROW LEVEL SECURITY;
