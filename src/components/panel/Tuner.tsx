"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MicIcon } from "@/components/icons";
import { detectPitch, frequencyToNote, type PitchNote } from "@/lib/pitch";

const SAMPLE_INTERVAL_MS = 70;
const IN_TUNE_CENTS = 5;

type WindowWithWebkitAudio = Window &
  typeof globalThis & { webkitAudioContext?: typeof AudioContext };

export function Tuner() {
  const [listening, setListening] = useState(false);
  const [starting, setStarting] = useState(false);
  const [note, setNote] = useState<PitchNote | null>(null);
  const [error, setError] = useState<string | null>(null);

  const contextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const bufferRef = useRef<Float32Array<ArrayBuffer> | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastSampleRef = useRef(0);
  const smoothedRef = useRef<number | null>(null);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    analyserRef.current = null;
    bufferRef.current = null;

    const context = contextRef.current;
    contextRef.current = null;
    if (context && context.state !== "closed") {
      void context.close();
    }

    smoothedRef.current = null;
    lastSampleRef.current = 0;
    setListening(false);
    setNote(null);
    setStarting(false);
  }, []);

  async function start() {
    if (listening || starting) return;
    setError(null);

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError(
        "Seu navegador não permite acesso ao microfone aqui. Use um navegador atualizado em HTTPS ou localhost.",
      );
      return;
    }

    setStarting(true);
    let stream: MediaStream | null = null;
    let context: AudioContext | null = null;

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });

      const AudioContextClass =
        window.AudioContext ??
        (window as WindowWithWebkitAudio).webkitAudioContext;
      if (!AudioContextClass) {
        throw new Error("Web Audio API indisponível neste navegador.");
      }

      context = new AudioContextClass();
      await context.resume();

      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0;
      source.connect(analyser);

      streamRef.current = stream;
      contextRef.current = context;
      analyserRef.current = analyser;
      bufferRef.current = new Float32Array(analyser.fftSize);
      smoothedRef.current = null;
      lastSampleRef.current = 0;

      setStarting(false);
      setListening(true);
    } catch (caught) {
      stream?.getTracks().forEach((track) => track.stop());
      if (context && context.state !== "closed") {
        void context.close();
      }
      setStarting(false);

      const name = caught instanceof DOMException ? caught.name : "";
      if (name === "NotAllowedError" || name === "SecurityError") {
        setError(
          "Permissão de microfone negada. Libere o microfone nas configurações do navegador e tente de novo.",
        );
      } else if (
        name === "NotFoundError" ||
        name === "OverconstrainedError"
      ) {
        setError("Nenhum microfone encontrado neste dispositivo.");
      } else if (name === "NotReadableError") {
        setError(
          "O microfone está em uso por outro aplicativo. Feche-o e tente novamente.",
        );
      } else {
        setError(
          caught instanceof Error
            ? caught.message
            : "Não foi possível acessar o microfone.",
        );
      }
    }
  }

  useEffect(() => {
    if (!listening) return;

    let cancelled = false;

    const tick = (now: number) => {
      if (cancelled) return;

      const analyser = analyserRef.current;
      const context = contextRef.current;
      const buffer = bufferRef.current;

      if (
        analyser &&
        context &&
        buffer &&
        now - lastSampleRef.current >= SAMPLE_INTERVAL_MS
      ) {
        lastSampleRef.current = now;
        analyser.getFloatTimeDomainData(buffer);
        const frequency = detectPitch(buffer, context.sampleRate);

        if (frequency === null) {
          smoothedRef.current = null;
          setNote(null);
        } else {
          const previous = smoothedRef.current;
          const closeToPrevious =
            previous !== null &&
            Math.abs(Math.log2(frequency / previous)) < 0.08;
          const smoothed = closeToPrevious
            ? previous * 0.7 + frequency * 0.3
            : frequency;
          smoothedRef.current = smoothed;
          setNote(frequencyToNote(smoothed));
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [listening]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      analyserRef.current = null;
      bufferRef.current = null;
      const context = contextRef.current;
      contextRef.current = null;
      if (context && context.state !== "closed") {
        void context.close();
      }
    };
  }, []);

  const inTune = note !== null && Math.abs(note.cents) <= IN_TUNE_CENTS;
  const meterPosition = note
    ? Math.min(100, Math.max(0, note.cents + 50))
    : 50;

  let guidance: string;
  if (starting) {
    guidance = "Aguardando permissão do microfone...";
  } else if (!listening) {
    guidance = "Ligue o microfone para começar a afinar.";
  } else if (!note) {
    guidance = "Ouvindo... toque uma nota perto do microfone.";
  } else if (inTune) {
    guidance = "No tom!";
  } else if (note.cents > 0) {
    guidance = `Afine para baixo — ${Math.abs(note.cents)} cents acima`;
  } else {
    guidance = `Afine para cima — ${Math.abs(note.cents)} cents abaixo`;
  }

  return (
    <div className="space-y-4">
      <div className="card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <MicIcon className="h-5 w-5 text-brand-300" /> Afinador cromático
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Para violão, guitarra, baixo, cavaquinho, cordas ou voz.
            </p>
          </div>
          <button
            type="button"
            onClick={listening ? stop : () => void start()}
            disabled={starting}
            className={`btn ${listening ? "btn-secondary" : "btn-primary"}`}
          >
            <MicIcon className="h-4 w-4" />
            {starting
              ? "Ligando..."
              : listening
                ? "Desligar microfone"
                : "Ligar microfone"}
          </button>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
          >
            {error}
          </p>
        )}

        <div className="mt-10 flex flex-col items-center text-center">
          <p className="text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase">
            Nota detectada
          </p>
          <p
            aria-live="polite"
            className={`mt-2 text-7xl font-extrabold tracking-tight tabular-nums sm:text-8xl ${
              inTune
                ? "text-mint-400"
                : note
                  ? "text-brand-300"
                  : "text-slate-700"
            }`}
          >
            {note?.label ?? "—"}
          </p>

          {note ? (
            <div className="mt-3 space-y-1">
              <p className="text-sm font-semibold text-slate-200 tabular-nums">
                {note.frequency.toFixed(1)} Hz
                <span className="mx-1.5 text-slate-600">·</span>
                {note.cents > 0 ? "+" : ""}
                {note.cents} cents
              </p>
              <p className="text-xs text-slate-500 tabular-nums">
                Alvo {note.label}: {note.targetFrequency.toFixed(1)} Hz
              </p>
            </div>
          ) : null}

          <div className="mx-auto mt-9 w-full max-w-md" aria-hidden="true">
            <div className="relative h-3 rounded-full border border-white/10 bg-white/5">
              <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white/40" />
              <span className="absolute inset-y-0 left-1/2 w-8 -translate-x-1/2 rounded-full bg-mint-400/15" />
              {note && (
                <span
                  className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink-950 shadow-lg transition-[left] duration-75"
                  style={{
                    left: `${meterPosition}%`,
                    backgroundColor: inTune
                      ? "var(--color-mint-400)"
                      : "var(--color-brand-400)",
                  }}
                />
              )}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-slate-500">
              <span>-50 cents · abaixo</span>
              <span>0</span>
              <span>+50 cents · acima</span>
            </div>
          </div>

          <p
            className={`mt-6 text-sm font-semibold ${
              inTune
                ? "text-mint-400"
                : note
                  ? "text-brand-200"
                  : "text-slate-400"
            }`}
          >
            {guidance}
            {inTune ? " ✓" : ""}
          </p>
        </div>
      </div>

      <div className="card space-y-2 p-5 text-xs leading-relaxed text-slate-500 sm:p-6">
        <p>
          Funciona melhor em ambiente silencioso, com o instrumento perto do
          microfone. O áudio é processado apenas no seu navegador — nada é
          gravado nem enviado.
        </p>
        <p>
          Afinação padrão de violão/guitarra (da mais grave para a mais aguda):{" "}
          <span className="font-semibold text-slate-400">
            E2 · A2 · D3 · G3 · B3 · E4
          </span>
          .
        </p>
      </div>
    </div>
  );
}
