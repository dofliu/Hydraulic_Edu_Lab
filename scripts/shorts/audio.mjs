/**
 * 生成 30 秒 YouTube Shorts 背景配樂與轉場音效（44.1 kHz 立體聲 WAV）。
 * 零外部依賴，純數學合成：溫暖電鋼琴和弦＋輕快科技感琶音＋章節轉場提示音。
 */
import { writeFileSync } from 'node:fs';

const SR = 44100;
const DURATION = 30.0;
const N = Math.round(SR * DURATION);

// MIDI 音高轉頻率
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

// 120 BPM → 每拍 0.5s，每小節 2.0s（15 小節 = 30s）
const BPM = 120;
const BEAT = 60 / BPM;

// 明亮、現代教學感的和弦進行（Cadd9 → G/B → Am7 → Fmaj7）
const CHORDS = [
  { bass: 48, notes: [60, 64, 67, 74] }, // Cadd9
  { bass: 47, notes: [59, 62, 67, 71] }, // G/B
  { bass: 45, notes: [57, 60, 64, 67] }, // Am7
  { bass: 41, notes: [53, 57, 60, 64] }, // Fmaj7
];

const ARP_PATTERN = [0, 1, 2, 3, 2, 1, 3, 2];

/** 柔和電鋼琴音色（基頻＋溫潤二次與三次泛音） */
function epiano(phase) {
  return 0.72 * Math.sin(phase) + 0.2 * Math.sin(phase * 2) + 0.08 * Math.sin(phase * 3);
}

/** 寫出 16-bit PCM 立體聲 WAV */
export function generateAudioWav(outPath, chapters = [0, 4.5, 11.5, 20.5, 26.5]) {
  const left = new Float32Array(N);
  const right = new Float32Array(N);

  const addTone = (startSec, durSec, freq, amp, pan, waveFn, decay = 4.5) => {
    const i0 = Math.max(0, Math.floor(startSec * SR));
    const i1 = Math.min(N, Math.floor((startSec + durSec) * SR));
    const gl = Math.cos(((pan + 1) * Math.PI) / 4);
    const gr = Math.sin(((pan + 1) * Math.PI) / 4);
    const attack = 0.012;
    for (let i = i0; i < i1; i++) {
      const t = (i - i0) / SR;
      const envA = t < attack ? t / attack : 1;
      const envR = Math.exp(-decay * Math.max(0, t - attack));
      const fadeEnd = i1 - i < 400 ? (i1 - i) / 400 : 1;
      const s = waveFn(2 * Math.PI * freq * t) * amp * envA * envR * fadeEnd;
      left[i] += s * gl;
      right[i] += s * gr;
    }
  };

  // 1. 和弦襯底與貝斯（每 2 秒換一個和弦）
  for (let bar = 0; bar < 15; bar++) {
    const t0 = bar * 4 * BEAT;
    const ch = CHORDS[bar % CHORDS.length];
    const barDur = Math.min(4 * BEAT, DURATION - t0);
    // 溫暖低音
    addTone(t0, barDur, midi(ch.bass), 0.16, 0, (p) => Math.sin(p) + 0.25 * Math.sin(p * 2), 1.4);
    // 柔和和弦墊音
    ch.notes.forEach((n, idx) => {
      const pan = (idx - 1.5) * 0.28;
      addTone(t0, barDur, midi(n), 0.055, pan, epiano, 1.3);
    });
    // 輕快八分音符琶音（最後 1.5 秒留白收尾）
    if (bar < 14) {
      for (let step = 0; step < 8; step++) {
        const ts = t0 + step * (BEAT / 2);
        if (ts >= DURATION - 1.2) break;
        const note = ch.notes[ARP_PATTERN[step]] + (step % 4 === 3 ? 12 : 0);
        const pan = step % 2 === 0 ? -0.35 : 0.35;
        addTone(ts, 0.36, midi(note), 0.068, pan, epiano, 8.5);
      }
    }
  }

  // 2. 柔和節奏底鼓與輕敲（增加短影片動感）
  for (let beat = 0; beat < 58; beat++) {
    const t0 = beat * BEAT;
    if (t0 >= DURATION - 1.0) break;
    // 每兩拍一個柔順電子底鼓
    if (beat % 2 === 0) {
      const i0 = Math.floor(t0 * SR);
      const len = Math.min(N - i0, Math.floor(0.14 * SR));
      let ph = 0;
      for (let k = 0; k < len; k++) {
        const t = k / SR;
        const f = 115 * Math.exp(-28 * t) + 46;
        ph += (2 * Math.PI * f) / SR;
        const s = Math.sin(ph) * 0.16 * Math.exp(-24 * t);
        left[i0 + k] += s;
        right[i0 + k] += s;
      }
    }
    // 反拍極輕高帽聲
    const th = t0 + BEAT * 0.5;
    if (th < DURATION - 1.2) {
      const i0 = Math.floor(th * SR);
      const len = Math.min(N - i0, Math.floor(0.032 * SR));
      let seed = (beat * 7919 + 17) >>> 0;
      for (let k = 0; k < len; k++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const noise = (seed / 0xffffffff) * 2 - 1;
        const s = noise * 0.022 * Math.exp(-130 * (k / SR));
        left[i0 + k] += s * 0.8;
        right[i0 + k] += s * 1.1;
      }
    }
  }

  // 3. 章節轉場清脆和弦提示音
  chapters.forEach((tc, idx) => {
    if (tc <= 0.05 || tc >= DURATION - 0.4) return;
    const base = idx === chapters.length - 1 ? 72 : 67 + idx * 2;
    addTone(tc, 0.45, midi(base), 0.09, -0.25, epiano, 7.5);
    addTone(tc + 0.06, 0.5, midi(base + 7), 0.09, 0.25, epiano, 7.0);
  });

  // 4. 結尾收束大三和弦（28.4s）
  addTone(28.4, 1.5, midi(60), 0.09, -0.2, epiano, 2.2);
  addTone(28.45, 1.5, midi(67), 0.08, 0.0, epiano, 2.2);
  addTone(28.5, 1.5, midi(72), 0.09, 0.2, epiano, 2.2);

  // 主淡入／淡出與軟限幅
  const buf = Buffer.alloc(44 + N * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + N * 4, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(N * 4, 40);

  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const fadeIn = Math.min(1, t / 0.25);
    const fadeOut = Math.min(1, (DURATION - t) / 0.45);
    const gain = 0.85 * fadeIn * fadeOut;
    const sl = Math.tanh(left[i] * gain);
    const sr = Math.tanh(right[i] * gain);
    buf.writeInt16LE(Math.round(sl * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(sr * 32767), 44 + i * 4 + 2);
  }
  writeFileSync(outPath, buf);
}
