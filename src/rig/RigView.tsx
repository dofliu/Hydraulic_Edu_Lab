import React, { useEffect, useRef } from 'react';
import type { Iso } from '../iso/engine';
import { BASE_H, BASE_W, drawFaces, drawTags } from '../iso/paint';

interface Props {
  /** 每一格畫面呼叫一次，回傳要畫的場景 */
  draw: () => Iso;
  bg: string;
  leader: string;
  label: string;
}

const FRAME_MS = 33;

/** 2.5D 機台的畫布。大小由容器決定；離開畫面時不重畫。 */
export const RigView: React.FC<Props> = ({ draw, bg, leader, label }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const look = useRef({ bg, leader });
  look.current = { bg, leader };

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !host || !ctx) return;
    let size = { w: 0, h: 0, dpr: 1 };
    let visible = true;
    let drawn = 0;

    const render = () => {
      if (!size.w || !size.h) return;
      const ratio = size.w / size.h;
      const vw = ratio >= BASE_W / BASE_H ? BASE_H * ratio : BASE_W;
      const vh = vw / ratio;
      const scale = (size.w * size.dpr) / vw;
      const g = drawRef.current();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = g.sky ?? look.current.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, (vw - BASE_W) * 0.5 * scale, (vh - BASE_H) * 0.5 * scale);
      drawFaces(ctx, g, 1);
      drawTags(ctx, g.tags, look.current.leader, vw, vh, vw / size.w);
    };
    const measure = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (w === size.w && h === size.h && dpr === size.dpr) return;
      size = { w, h, dpr };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      render();
    };
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    measure();
    void document.fonts?.ready.then(render);
    const io = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
    });
    io.observe(host);
    let raf = requestAnimationFrame(function loop(now) {
      raf = requestAnimationFrame(loop);
      if (!visible || now - drawn < FRAME_MS) return;
      drawn = now;
      render();
    });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="rig-canvas" role="img" aria-label={label} />;
};
