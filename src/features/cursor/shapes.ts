export function cursorShapes(ctx: CanvasRenderingContext2D) {
  function traceWeirdBlob(
    cx: number,
    cy: number,
    radius: number,
    t: number,
    stretch: number,
    angle: number,
    lobes: number,
    amp: number,
    spikyBlend = 0,
  ) {
    const steps = 40;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.scale(1 + stretch, Math.max(0.62, 1 - stretch * 0.4));
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const organicWobble =
        Math.sin(a * lobes + t * 3.8) * amp +
        Math.cos(a * (lobes + 2) - t * 2.6) * (amp * 0.55);
      const starSpike = Math.pow(Math.abs(Math.cos(a * 3.5 + t * 4.5)), 2.2) * 0.42 - 0.12;
      const r = radius * (1 + organicWobble * (1 - spikyBlend * 0.5) + starSpike * spikyBlend);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.restore();
  }

  const drawStar4 = (x: number, y: number, r: number, rot: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.34;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.restore();
  };

  const drawStar5 = (x: number, y: number, r: number, rot: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI * 0.5;
      const rad = i % 2 === 0 ? r : r * 0.45;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.restore();
  };

  return { traceWeirdBlob, drawStar4, drawStar5 };
}
