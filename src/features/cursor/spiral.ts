const windowMs = 1400;
const travelPx = 200;
const turnsRequired = 4;
const reversals = 8;

export function spiralDetector() {
  let last: { x: number; y: number; time: number } | undefined;
  let heading: number | undefined;
  const turns: { time: number; angle: number; distance: number }[] = [];
  let rotation = 0;
  let length = 0;

  return (x: number, y: number, time: number): boolean => {
    const dx = x - (last?.x ?? x);
    const dy = y - (last?.y ?? y);
    const distance = Math.hypot(dx, dy);
    if (!last || time - last.time > 180 || distance > 80) {
      turns.length = 0;
      rotation = length = 0;
      heading = undefined;
      last = { x, y, time };
      return false;
    }
    if (distance < 3) return false;
    last = { x, y, time };
    const next = Math.atan2(dy, dx);
    const delta = next - (heading ?? next);
    const angle = Math.atan2(Math.sin(delta), Math.cos(delta));
    heading = next;
    if (Math.abs(angle) > 2.4) {
      turns.length = 0;
      rotation = length = 0;
      return false;
    }
    turns.push({ time, angle, distance });
    rotation += angle;
    length += distance;
    while (turns[0].time < time - windowMs) {
      const oldest = turns.shift()!;
      rotation -= oldest.angle;
      length -= oldest.distance;
    }
    if (Math.abs(rotation) < 2 * Math.PI * turnsRequired || length < travelPx) return false;
    last = undefined;
    return true;
  };
}

export function shakeDetector() {
  let anchor: { x: number; y: number; time: number } | undefined;
  type Stroke = { x: number; y: number; length: number; time: number };
  let run: Stroke | undefined;
  const strokes: Stroke[] = [];

  return (x: number, y: number, time: number): boolean => {
    if (!anchor || time - anchor.time > 220) {
      anchor = { x, y, time };
      run = undefined;
      strokes.length = 0;
      return false;
    }
    const dx = x - anchor.x;
    const dy = y - anchor.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 6) return false;
    anchor = { x, y, time };
    const ux = dx / distance;
    const uy = dy / distance;
    if (!run || time - run.time > windowMs || run.x * ux + run.y * uy < 0.85) {
      run = { x: ux, y: uy, length: 0, time };
    }
    run.length += distance;
    if (run.length < 18) return false;
    while (strokes.length && strokes[0].time < time - windowMs) strokes.shift();
    const previous = strokes.at(-1);
    if (previous !== run) {
      if (previous && previous.x * run.x + previous.y * run.y > -0.85) strokes.length = 0;
      run.time = time;
      strokes.push(run);
    }
    if (strokes.length <= reversals || strokes.reduce((sum, stroke) => sum + stroke.length, 0) < travelPx) return false;
    anchor = undefined;
    return true;
  };
}
