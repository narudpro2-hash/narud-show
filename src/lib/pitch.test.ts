import { describe, expect, it } from "vitest";
import { detectPitch, frequencyToNote } from "./pitch";

function sineWave(
  frequency: number,
  sampleRate = 44100,
  length = 2048,
  amplitude = 0.6,
): Float32Array {
  const buffer = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    buffer[i] = amplitude * Math.sin((2 * Math.PI * frequency * i) / sampleRate);
  }
  return buffer;
}

describe("detectPitch", () => {
  it("detecta o Lá 440 Hz com precisão", () => {
    const frequency = detectPitch(sineWave(440), 44100);
    expect(frequency).not.toBeNull();
    expect(frequency!).toBeCloseTo(440, 0);
  });

  it("detecta notas graves e agudas dentro da faixa", () => {
    const low = detectPitch(sineWave(82.41), 44100);
    const high = detectPitch(sineWave(329.63), 44100);
    const veryHigh = detectPitch(sineWave(880, 48000), 48000);

    expect(low).toBeCloseTo(82.41, 0);
    expect(high).toBeCloseTo(329.63, 0);
    expect(veryHigh).toBeCloseTo(880, 0);
  });

  it("detecta corretamente em outra taxa de amostragem", () => {
    const frequency = detectPitch(sineWave(440, 48000), 48000);
    expect(frequency).toBeCloseTo(440, 0);
  });

  it("retorna null para silêncio ou sinal muito baixo", () => {
    const silence = new Float32Array(2048);
    expect(detectPitch(silence, 44100)).toBeNull();

    const quiet = sineWave(440, 44100, 2048, 0.002);
    expect(detectPitch(quiet, 44100)).toBeNull();
  });

  it("retorna null para ruído sem periodicidade", () => {
    const noise = new Float32Array(2048);
    let seed = 12345;
    for (let i = 0; i < noise.length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      noise[i] = (seed / 0xffffffff) * 2 - 1;
    }
    expect(detectPitch(noise, 44100)).toBeNull();
  });

  it("retorna null para parâmetros inválidos", () => {
    const wave = sineWave(440);
    expect(detectPitch(wave, 0)).toBeNull();
    expect(detectPitch(wave, -44100)).toBeNull();
    expect(detectPitch(wave, Number.NaN)).toBeNull();
    expect(detectPitch(new Float32Array(100), 44100)).toBeNull();
  });
});

describe("frequencyToNote", () => {
  it("mapeia 440 Hz para A4 com zero cents", () => {
    const note = frequencyToNote(440);
    expect(note).toMatchObject({
      noteName: "A",
      octave: 4,
      label: "A4",
      midi: 69,
      cents: 0,
      targetFrequency: 440,
    });
  });

  it("mapeia frequências conhecidas para notas corretas", () => {
    expect(frequencyToNote(82.41)).toMatchObject({ label: "E2", cents: 0 });
    expect(frequencyToNote(261.63)).toMatchObject({ label: "C4", cents: 0 });
    expect(frequencyToNote(466.16)).toMatchObject({ label: "A#4", cents: 0 });
    expect(frequencyToNote(329.63)).toMatchObject({ label: "E4", cents: 0 });
  });

  it("calcula desvio em cents para cima e para baixo", () => {
    const sharp = frequencyToNote(440 * 2 ** (10 / 1200));
    expect(sharp).not.toBeNull();
    expect(sharp!.label).toBe("A4");
    expect(sharp!.cents).toBe(10);

    const flat = frequencyToNote(440 * 2 ** (-25 / 1200));
    expect(flat).not.toBeNull();
    expect(flat!.label).toBe("A4");
    expect(flat!.cents).toBe(-25);

    const midpoint = frequencyToNote(440 * 2 ** (0.5 / 12));
    expect(midpoint?.label).toBe("A#4");
    expect(Math.abs(midpoint!.cents)).toBe(50);
  });

  it("aceita referência A4 alternativa", () => {
    const note = frequencyToNote(432, 432);
    expect(note?.label).toBe("A4");
    expect(note?.cents).toBe(0);
  });

  it("retorna null para valores inválidos", () => {
    expect(frequencyToNote(0)).toBeNull();
    expect(frequencyToNote(-440)).toBeNull();
    expect(frequencyToNote(Number.NaN)).toBeNull();
    expect(frequencyToNote(Number.POSITIVE_INFINITY)).toBeNull();
    expect(frequencyToNote(440, 0)).toBeNull();
  });
});
