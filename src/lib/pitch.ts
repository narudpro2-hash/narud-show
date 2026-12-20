// Detecção de tom (algoritmo YIN) e conversão frequência → nota musical.
// Tudo processado no navegador; sem dependências externas.

export const MIN_PITCH_FREQUENCY = 60;
export const MAX_PITCH_FREQUENCY = 1500;
export const NOTE_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
] as const;

export type PitchNote = {
  frequency: number;
  noteName: string;
  octave: number;
  label: string;
  midi: number;
  cents: number;
  targetFrequency: number;
};

const YIN_THRESHOLD = 0.15;
const YIN_UNVOICED = 0.35;
const MIN_RMS = 0.01;

/**
 * Estima a frequência fundamental (em Hz) de um buffer de áudio usando YIN.
 * Retorna null para silêncio, ruído sem periodicidade ou parâmetros inválidos.
 */
export function detectPitch(
  buffer: Float32Array,
  sampleRate: number,
): number | null {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0) return null;
  if (buffer.length < 512) return null;

  const size = buffer.length;
  let mean = 0;
  for (let i = 0; i < size; i++) mean += buffer[i]!;
  mean /= size;

  const samples = new Float32Array(size);
  let energy = 0;
  for (let i = 0; i < size; i++) {
    const value = buffer[i]! - mean;
    samples[i] = value;
    energy += value * value;
  }
  const rms = Math.sqrt(energy / size);
  if (rms < MIN_RMS) return null;

  const minLag = Math.max(2, Math.floor(sampleRate / MAX_PITCH_FREQUENCY));
  const maxLag = Math.min(
    size - 2,
    Math.floor(sampleRate / MIN_PITCH_FREQUENCY),
  );
  if (minLag >= maxLag) return null;

  // 1. Função de diferença d(τ).
  const difference = new Float32Array(maxLag + 2);
  for (let lag = 1; lag <= maxLag + 1; lag++) {
    let sum = 0;
    const limit = size - lag;
    for (let i = 0; i < limit; i++) {
      const delta = samples[i]! - samples[i + lag]!;
      sum += delta * delta;
    }
    difference[lag] = sum;
  }

  // 2. Média cumulativa normalizada d'(τ).
  const normalized = new Float32Array(maxLag + 2);
  normalized[0] = 1;
  let runningSum = 0;
  for (let lag = 1; lag <= maxLag + 1; lag++) {
    runningSum += difference[lag]!;
    normalized[lag] =
      runningSum > 0 ? (difference[lag]! * lag) / runningSum : 1;
  }

  // 3. Primeiro vale abaixo do limiar (senão, o mínimo global).
  let bestLag = -1;
  for (let lag = minLag; lag <= maxLag; lag++) {
    if (normalized[lag]! < YIN_THRESHOLD) {
      let candidate = lag;
      while (
        candidate + 1 <= maxLag &&
        normalized[candidate + 1]! < normalized[candidate]!
      ) {
        candidate++;
      }
      bestLag = candidate;
      break;
    }
  }

  if (bestLag === -1) {
    let minValue = Number.POSITIVE_INFINITY;
    for (let lag = minLag; lag <= maxLag; lag++) {
      const value = normalized[lag]!;
      if (value < minValue) {
        minValue = value;
        bestLag = lag;
      }
    }
    // Sinal aperiódico (ruído): não confia no mínimo.
    if (bestLag === -1 || minValue > YIN_UNVOICED) return null;
  }

  // 4. Interpolação parabólica no entorno do vale.
  const previous = normalized[bestLag - 1]!;
  const current = normalized[bestLag]!;
  const next = normalized[bestLag + 1]!;
  const curvature = previous - 2 * current + next;
  let shift = curvature !== 0 ? (0.5 * (previous - next)) / curvature : 0;
  if (!Number.isFinite(shift) || Math.abs(shift) > 1) shift = 0;

  const frequency = sampleRate / (bestLag + shift);
  if (
    !Number.isFinite(frequency) ||
    frequency < MIN_PITCH_FREQUENCY ||
    frequency > MAX_PITCH_FREQUENCY
  ) {
    return null;
  }
  return frequency;
}

/** Converte uma frequência em nota (temperamento igual, A4 = 440 Hz por padrão). */
export function frequencyToNote(
  frequency: number,
  referenceA4 = 440,
): PitchNote | null {
  if (
    !Number.isFinite(frequency) ||
    frequency <= 0 ||
    !Number.isFinite(referenceA4) ||
    referenceA4 <= 0
  ) {
    return null;
  }

  const midiExact = 69 + 12 * Math.log2(frequency / referenceA4);
  if (!Number.isFinite(midiExact)) return null;

  const nearestMidi = Math.round(midiExact);
  if (nearestMidi < 0 || nearestMidi > 127) return null;

  // `|| 0` normaliza -0 para 0 (evita "-0 cents" na UI e nos testes).
  const cents = Math.round((midiExact - nearestMidi) * 100) || 0;
  const noteName = NOTE_NAMES[((nearestMidi % 12) + 12) % 12] ?? "C";
  const octave = Math.floor(nearestMidi / 12) - 1;

  return {
    frequency,
    noteName,
    octave,
    label: `${noteName}${octave}`,
    midi: nearestMidi,
    cents,
    targetFrequency: referenceA4 * 2 ** ((nearestMidi - 69) / 12),
  };
}
