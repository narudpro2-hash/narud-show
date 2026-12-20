import Link from "next/link";
import { Logo } from "@/components/Logo";
import {
  ArrowRightIcon,
  HeartIcon,
  ListIcon,
  QrIcon,
  RadioIcon,
  SparklesIcon,
  WalletIcon,
} from "@/components/icons";
import { getCurrentUser } from "@/lib/session";

const mockSongs = [
  { title: "Evidências", artist: "Chitãozinho & Xororó", category: "Sertanejo" },
  { title: "Anunciação", artist: "Alceu Valença", category: "MPB" },
  { title: "Trem-Bala", artist: "Ana Vilela", category: "Pop" },
];

const steps = [
  {
    number: "01",
    title: "Escaneie o QR Code",
    text: "A plateia aponta a câmera para o QR Code do show. Sem baixar app, sem cadastro: o repertório abre na hora.",
    icon: QrIcon,
  },
  {
    number: "02",
    title: "Escolha a música",
    text: "O público navega pelo repertório, busca por título ou artista e envia o pedido direto para o painel do músico.",
    icon: ListIcon,
  },
  {
    number: "03",
    title: "Mande a gorjeta",
    text: "Reconheça o artista com um Pix gerado na hora. O valor cai direto para o músico, sem intermediários.",
    icon: HeartIcon,
  },
];

const musicianFeatures = [
  {
    title: "Repertório organizado",
    text: "Cadastre músicas por categoria, com letra, cifra, observações e link de referência.",
    icon: ListIcon,
  },
  {
    title: "Pedidos em tempo real",
    text: "Receba solicitações da plateia ao vivo e organize a fila: aceitar, tocar agora ou recusar.",
    icon: RadioIcon,
  },
  {
    title: "Gorjetas via Pix",
    text: "Cada gorjeta gera um QR Code e um Pix Copia e Cola com o valor escolhido pelo público.",
    icon: WalletIcon,
  },
  {
    title: "QR Code do seu show",
    text: "Seu link e seu QR Code prontos para imprimir, colar no palco ou compartilhar nas redes.",
    icon: QrIcon,
  },
];

const upcoming = [
  "Biblioteca musical",
  "Letras e cifras",
  "Links de referência",
  "Afinador digital",
  "Teleprompter",
];

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-dvh bg-stage-glow">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-5">
        <Logo />
        <nav
          className="hidden items-center gap-6 text-sm text-slate-300 sm:flex"
          aria-label="Navegação principal"
        >
          <a className="transition-colors hover:text-white" href="#como-funciona">
            Como funciona
          </a>
          <a className="transition-colors hover:text-white" href="#musicos">
            Para músicos
          </a>
        </nav>
        <div className="flex items-center gap-2">
          {user ? (
            <Link href="/painel" className="btn btn-primary btn-sm">
              Ir para o painel
            </Link>
          ) : (
            <>
              <Link href="/entrar" className="btn btn-ghost btn-sm">
                Entrar
              </Link>
              <Link href="/cadastrar" className="btn btn-primary btn-sm">
                Criar meu show
              </Link>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="mx-auto grid w-full max-w-6xl items-center gap-14 px-5 pt-10 pb-20 lg:grid-cols-[1.05fr_0.95fr] lg:pt-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-brand-400/25 bg-brand-400/10 px-3.5 py-1.5 text-xs font-semibold text-brand-200">
              <SparklesIcon className="h-3.5 w-3.5" />
              Para músicos, bandas e artistas independentes
            </p>
            <h1 className="mt-6 text-4xl leading-[1.08] font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              O público escolhe.
              <span className="block">O músico toca.</span>
              <span className="block bg-gradient-to-r from-brand-300 via-brand-400 to-pulse-400 bg-clip-text text-transparent">
                A música aproxima.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              No show, a plateia escaneia o QR Code, vê o repertório, pede a
              próxima música e manda uma gorjeta via Pix. Tudo na hora, sem
              instalar nada.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/cadastrar"
                className="btn btn-primary px-6 py-3.5 text-base"
              >
                Criar meu show grátis
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <a href="#como-funciona" className="btn btn-secondary px-6 py-3.5 text-base">
                Ver como funciona
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-mint-400" />
                Sem app para o público
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-400" />
                Gorjetas via Pix direto pro músico
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-pulse-400" />
                Link e QR Code do seu show
              </li>
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-sm lg:justify-self-end">
            <div
              className="absolute -inset-10 -z-10 rounded-full bg-brand-400/10 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="rounded-[2.5rem] border border-white/10 bg-ink-900 p-3 shadow-2xl shadow-black/60"
              role="img"
              aria-label="Prévia da página do show: Banda Horizonte, com repertório e botões para pedir música e mandar gorjeta."
            >
              <div className="overflow-hidden rounded-[2rem] border border-white/5 bg-[#0a0a13]">
                <div className="bg-gradient-to-br from-brand-400/20 via-pulse-500/10 to-transparent px-5 pt-5 pb-5">
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                    <span>narud.show/show/banda-horizonte</span>
                    <span className="inline-flex items-center gap-1.5 text-mint-400">
                      <span className="live-dot" />
                      ao vivo
                    </span>
                  </div>
                  <div className="mt-4 flex items-center gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-pulse-500 text-base font-extrabold text-ink-950">
                      BH
                    </span>
                    <span>
                      <span className="block text-base font-bold text-white">
                        Banda Horizonte
                      </span>
                      <span className="block text-xs text-slate-400">
                        Sábado, 21h · Bar do Zé
                      </span>
                    </span>
                  </div>
                </div>
                <div className="space-y-2.5 px-4 pb-5">
                  {mockSongs.map((song) => (
                    <div
                      key={song.title}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/5 bg-white/[0.03] px-3.5 py-3"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-white">
                          {song.title}
                        </span>
                        <span className="block truncate text-xs text-slate-400">
                          {song.artist} · {song.category}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-brand-400/15 px-2.5 py-1 text-[11px] font-semibold text-brand-200">
                        Pedir
                      </span>
                    </div>
                  ))}
                  <div className="flex gap-2 pt-1.5">
                    <span className="flex flex-1 items-center justify-center rounded-xl bg-brand-400 px-3 py-2.5 text-xs font-bold text-ink-950">
                      Pedir música
                    </span>
                    <span className="flex items-center justify-center gap-1.5 rounded-xl border border-pulse-400/30 bg-pulse-500/10 px-3 py-2.5 text-xs font-bold text-pulse-400">
                      <HeartIcon className="h-3.5 w-3.5" />
                      Gorjeta
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="como-funciona"
          className="mx-auto w-full max-w-6xl scroll-mt-6 px-5 py-16"
        >
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-brand-300">Como funciona</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Do QR Code ao aplauso em três passos
            </h2>
            <p className="mt-3 text-slate-400">
              O público participa pelo navegador do celular. O músico acompanha
              tudo pelo painel — no celular ou no computador.
            </p>
          </div>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <li key={step.number} className="card p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-widest text-brand-400">
                      {step.number}
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-brand-300">
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {step.text}
                  </p>
                </li>
              );
            })}
          </ol>
        </section>

        <section id="musicos" className="mx-auto w-full max-w-6xl scroll-mt-6 px-5 py-16">
          <div className="card bg-gradient-to-br from-white/[0.05] to-white/[0.02] p-7 sm:p-10 lg:p-12">
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
              <div>
                <p className="text-sm font-semibold text-brand-300">Para músicos</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Menos papel, mais conexão com a plateia
                </h2>
                <p className="mt-4 leading-relaxed text-slate-300">
                  Organize seu repertório, receba pedidos em tempo real e
                  transforme reconhecimento em renda extra — sem intermediários
                  e sem complicação.
                </p>
                <Link href="/cadastrar" className="btn btn-primary mt-7">
                  Criar meu show grátis
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {musicianFeatures.map((feature) => {
                  const Icon = feature.icon;
                  return (
                    <div
                      key={feature.title}
                      className="rounded-2xl border border-white/10 bg-ink-900/50 p-5"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-400/15 text-brand-300">
                        <Icon className="h-5 w-5" />
                      </span>
                      <h3 className="mt-4 text-sm font-bold text-white">
                        {feature.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                        {feature.text}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="mt-10 border-t border-white/10 pt-6">
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Chegando nas próximas versões
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {upcoming.map((item) => (
                  <li
                    key={item}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-slate-300"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 pb-20">
          <div className="relative overflow-hidden rounded-3xl border border-brand-400/20 bg-gradient-to-r from-brand-400/15 via-pulse-500/10 to-transparent px-6 py-12 text-center sm:px-12">
            <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Seu próximo show pode ser mais interativo.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-slate-300">
              Crie sua conta, monte o repertório e leve o QR Code para o palco.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href={user ? "/painel" : "/cadastrar"}
                className="btn btn-primary px-6 py-3 text-base"
              >
                {user ? "Ir para o painel" : "Criar meu show grátis"}
              </Link>
              {!user && (
                <Link href="/entrar" className="btn btn-secondary px-6 py-3 text-base">
                  Já tenho conta
                </Link>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/5">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-xs text-slate-500 sm:flex-row">
          <Logo compact />
          <p>© {new Date().getFullYear()} NaruD Show · uma plataforma ND System</p>
        </div>
      </footer>
    </div>
  );
}
