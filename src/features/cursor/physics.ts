export function shortestAngleDiff(from: number, to: number): number {
  let diff = (to - from + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  return diff - Math.PI;
}

export function cursorPhysics(width: number, height: number) {
  // Unified 2D Signed Distance Field over all 4 viewport borders
  const sampleObstacleField = (px: number, py: number, clearance: number) => {
    let minDist = Infinity;
    let totalOverlap = 0;
    let nearCount = 0;
    let threatX = px;
    let threatY = py;
    let normX = 0;
    let normY = 0;
    let hitKind: 'none' | 'edge' = 'none';

    const clampedX = Math.max(0, Math.min(width, px));
    const clampedY = Math.max(0, Math.min(height, py));
    const walls: ReadonlyArray<readonly [number, number, number, number, number]> = [
      [px, 1, 0, 0, clampedY],
      [width - px, -1, 0, width, clampedY],
      [py, 0, 1, clampedX, 0],
      [height - py, 0, -1, clampedX, height],
    ];
    for (let wi = 0; wi < walls.length; wi++) {
      const [wDist, wnx, wny, wtx, wty] = walls[wi];
      if (wDist < clearance + 10) {
        nearCount += 1;
      }
      if (wDist < clearance) {
        totalOverlap += clearance - wDist;
      }
      if (wDist < minDist) {
        minDist = wDist;
        threatX = wtx;
        threatY = wty;
        normX = wnx;
        normY = wny;
        if (wDist < clearance) hitKind = 'edge';
      }
    }

    return {
      minDist,
      overlap: Math.max(0, clearance - minDist),
      totalOverlap,
      nearCount,
      threatX,
      threatY,
      normX,
      normY,
      hitKind,
    };
  };

  // Iterative projection against viewport borders
  const pushOutOfObstacles = (x: number, y: number, clearance: number) => {
    let px = x;
    let py = y;
    let hit = false;
    let normX = 0;
    let normY = 0;
    let threatX = x;
    let threatY = y;
    let minThreatDist = Infinity;

    if (px < clearance) {
      hit = true;
      minThreatDist = px;
      threatX = 0;
      threatY = Math.max(0, Math.min(height, py));
      px = clearance;
      normX += 1;
    } else if (px > width - clearance) {
      const dR = width - px;
      hit = true;
      if (dR < minThreatDist) {
        minThreatDist = dR;
        threatX = width;
        threatY = Math.max(0, Math.min(height, py));
      }
      px = width - clearance;
      normX -= 1;
    }

    if (py < clearance) {
      hit = true;
      if (py < minThreatDist) {
        minThreatDist = py;
        threatX = Math.max(0, Math.min(width, px));
        threatY = 0;
      }
      py = clearance;
      normY += 1;
    } else if (py > height - clearance) {
      const dB = height - py;
      hit = true;
      if (dB < minThreatDist) {
        threatX = Math.max(0, Math.min(width, px));
        threatY = height;
      }
      py = height - clearance;
      normY -= 1;
    }

    const nLen = Math.hypot(normX, normY);
    if (nLen > 0.001) {
      normX /= nLen;
      normY /= nLen;
    }
    return { x: px, y: py, hit, normX, normY, threatX, threatY };
  };

  const findClearPocket = (
    anchorX: number,
    anchorY: number,
    prefAngle: number,
    baseR: number,
    clearance: number,
  ) => {
    const candidateRadii = [baseR, baseR + 28, baseR + 60, baseR + 98, baseR + 140, baseR + 184];
    const angleSteps = 36;
    let bestScore = Infinity;
    let bestX = Math.max(clearance, Math.min(width - clearance, anchorX + Math.cos(prefAngle) * baseR));
    let bestY = Math.max(clearance, Math.min(height - clearance, anchorY + Math.sin(prefAngle) * baseR));
    let bestAngle = prefAngle;
    let foundClear = false;

    for (let ri = 0; ri < candidateRadii.length; ri++) {
      const rad = candidateRadii[ri];
      for (let ai = 0; ai < angleSteps; ai++) {
        const a = prefAngle + (ai / angleSteps) * Math.PI * 2;
        const cx = anchorX + Math.cos(a) * rad;
        const cy = anchorY + Math.sin(a) * rad;
        const ev = sampleObstacleField(cx, cy, clearance);
        const angDist = Math.abs(shortestAngleDiff(prefAngle, a));
        const pinchPenalty = ev.nearCount >= 2 ? (ev.nearCount - 1) * 900 : 0;
        const score = ev.totalOverlap * 240 + pinchPenalty + angDist * 14 + (rad - baseR) * 0.5;
        if (score < bestScore) {
          bestScore = score;
          bestX = cx;
          bestY = cy;
          bestAngle = a;
          if (ev.totalOverlap === 0 && ev.nearCount <= 1) foundClear = true;
        }
      }
      if (foundClear && ri >= 1) break;
    }

    const safe = pushOutOfObstacles(bestX, bestY, clearance);
    return { x: safe.x, y: safe.y, angle: bestAngle, clear: foundClear };
  };

  // The inset viewport is convex, so the segment to a safe goal stays inside.
  function followGoal(x: number, y: number, goalX: number, goalY: number, clearance: number, dt: number, dodging: boolean) {
    const goal = pushOutOfObstacles(goalX, goalY, clearance);
    const dx = goal.x - x;
    const dy = goal.y - y;
    const alpha = Math.min(1 - Math.exp(-(dodging ? 14 : 11) * dt), 2640 * dt / Math.max(1, Math.hypot(dx, dy)));
    return pushOutOfObstacles(x + dx * alpha, y + dy * alpha, clearance);
  }

  return { sampleObstacleField, pushOutOfObstacles, findClearPocket, followGoal };
}
