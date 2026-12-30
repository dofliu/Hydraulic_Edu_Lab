import React, { useEffect, useRef } from 'react';
import { tr } from '../i18n';

export interface Sample {
  t: number;
  /** 系統壓力（bar） */
  p: number;
  /** 缸的位置（mm） */
  x: number;
}

const SPAN = 20;

/** 最近 20 秒的系統壓力與缸的位置 */
export const Trend: React.FC<{ samples: Sample[]; frame: number; stroke: number }> = ({ samples, frame, stroke }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const top = Math.max(40, Math.ceil(Math.max(0, ...samples.map((s) => s.p)) / 20) * 20);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#E3E6E1';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, (h * i) / 4);
      ctx.lineTo(w, (h * i) / 4);
      ctx.stroke();
    }
    if (samples.length < 2) return;
    const end = samples[samples.length - 1].t;
    const line = (pick: (s: Sample) => number, max: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      for (const s of samples) {
        if (end - s.t > SPAN) continue;
        const x = w - ((end - s.t) / SPAN) * w;
        const y = h - 3 - (Math.max(0, pick(s)) / max) * (h - 8);
        if (started) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
        started = true;
      }
      ctx.stroke();
    };
    if (stroke > 0) line((s) => s.x, stroke, '#2E6FD9');
    line((s) => s.p, top, '#E2694A');
  }, [samples, frame, stroke, top]);

  return (
    <figure className="trend">
      <figcaption>
        <span className="p">{tr('系統壓力（刻度到 {0} bar）', top)}</span>
        {stroke > 0 && <span className="x">{tr('缸的位置（到 {0} mm）', stroke.toFixed(0))}</span>}
        <span className="t">{tr('最近 20 秒')}</span>
      </figcaption>
      <canvas ref={ref} role="img" aria-label={tr('最近 20 秒的系統壓力與缸的位置')} />
    </figure>
  );
};
