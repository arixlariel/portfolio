#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uScroll;
uniform float uScrollVel;
uniform float uDark;
uniform vec2 uMouse;
uniform float uReduced;
uniform float uQuake;
uniform float uAlienSuper;
uniform float uAlienDizzy;
uniform vec2 uSpin;
out vec4 outColor;

mat2 rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

vec2 map(vec3 p) {
  float quietMask = 1.0 - uDark;
  float motionMask = 1.0 - uReduced;
  float quake = uQuake * quietMask * motionMask;
  float superFx = uAlienSuper * quietMask * motionMask;
  float dizzyFx = uAlienDizzy * quietMask * motionMask;

  if (quake > 0.001) {
    p += vec3(
      sin(uTime * 40.0) * 0.13,
      cos(uTime * 34.0) * 0.10,
      sin(uTime * 28.0) * 0.08
    ) * quake;
    p.xz *= rot(sin(uTime * 25.0) * 0.38 * quake);
    p.xy *= rot(cos(uTime * 21.0) * 0.30 * quake);
  }

  if (dizzyFx > 0.001) {
    float r = length(p.xy);
    p.xy *= rot(sin(uTime * 3.8 + r * 2.2) * 0.42 * dizzyFx + r * 0.55 * dizzyFx);
    p.xz *= rot(cos(uTime * 2.9) * 0.35 * dizzyFx);
    p += vec3(sin(uTime * 4.4), cos(uTime * 3.9), 0.0) * 0.14 * dizzyFx;
  }

  p.xz *= rot(uSpin.x + uScroll * 4.8 + uMouse.x * 0.9);
  p.xy *= rot(uSpin.y + uMouse.y * 0.6);

  // Helical twist driven by scroll + chaos quake burst; relaxes smoothly to zero at #contact or reduced motion
  vec3 pt = p - vec3(0.0, 0.1, 0.0);
  float twist = (0.35 + uScroll * 2.85 + sin(uTime * 19.0) * 1.45 * quake) * quietMask * motionMask;
  pt.xz *= rot(pt.y * twist);
  float starHarmonic = superFx > 0.001
    ? sin(atan(pt.z, pt.x) * 5.0 + uTime * 7.5) * 0.065 * superFx
    : 0.0;
  float d1 = sdTorus(pt, vec2(0.96 + sin(uTime * 30.0) * 0.05 * quake + superFx * 0.06, 0.36)) - starHarmonic;

  vec3 p2 = p - vec3(
    sin(uTime * 0.85) * 1.18 + cos(uTime * 30.0) * 0.19 * quake,
    cos(uTime * 0.65) * 0.66 + sin(uTime * 26.0) * 0.17 * quake,
    0.36
  );
  p2.xy *= rot(uTime * 0.75 + uScroll * 1.8 * quietMask * motionMask + quake * 2.1);
  float d2 = sdCapsule(p2, vec3(-0.36, 0.0, 0.0), vec3(0.36, 0.0, 0.0), 0.28);

  vec3 p3 = p - vec3(
    -cos(uTime * 0.75) * 1.08 + sin(uTime * 32.0) * 0.18 * quake,
    -0.62 + sin(uTime) * 0.34 + cos(uTime * 36.0) * 0.15 * quake,
    -0.2
  );
  float d3 = length(p3) - (0.42 + sin(uTime * 28.0) * 0.035 * quake);

  float d = smin(d1, d2, 0.28);
  float id = d1 < d2 ? 1.0 : 2.0;
  if (d3 < d) {
    d = smin(d, d3, 0.22);
    id = 3.0;
  }
  return vec2(d, id);
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.003, 0.0);
  return normalize(vec3(
    map(p + e.xyy).x - map(p - e.xyy).x,
    map(p + e.yxy).x - map(p - e.yxy).x,
    map(p + e.yyx).x - map(p - e.yyx).x
  ));
}

vec3 sampleBg(vec2 screenUv) {
  float quietMask = 1.0 - uDark;
  float motionMask = 1.0 - uReduced;
  float superFx = uAlienSuper * quietMask * motionMask;
  float dizzyFx = uAlienDizzy * quietMask * motionMask;

  vec2 centeredUv = screenUv - 0.5;
  float distC = length(centeredUv);
  if (dizzyFx > 0.001) {
    float swirl = (0.45 - distC) * 1.8 * dizzyFx + sin(uTime * 4.0 - distC * 8.0) * 0.08 * dizzyFx;
    centeredUv *= rot(swirl);
    screenUv = centeredUv + 0.5;
  }

  float diag = clamp(screenUv.x * 0.58 + (1.0 - screenUv.y) * 0.42 + uMouse.x * 0.05, 0.0, 1.0);

  // 0% Gallery Off-White -> 28% Acid Lime/Volt -> 55% Cyan/Hot Pink -> 76% Neon Coral/Violet -> Quiet Obsidian
  vec3 g0A = vec3(0.980, 0.976, 0.961); // #FAF9F5
  vec3 g0B = vec3(0.949, 0.937, 0.902); // #F2EFE6

  vec3 g1A = vec3(0.800, 1.000, 0.000); // #CCFF00
  vec3 g1B = vec3(1.000, 0.941, 0.122); // #FFF01F

  vec3 g2A = vec3(0.000, 0.898, 1.000); // #00E5FF
  vec3 g2B = vec3(1.000, 0.310, 0.847); // #FF4FD8

  vec3 g3A = vec3(1.000, 0.369, 0.227); // #FF5E3A
  vec3 g3B = vec3(0.722, 0.420, 1.000); // #B86BFF

  vec3 bg0 = mix(g0A, g0B, diag);
  vec3 bg1 = mix(g1A, g1B, diag);
  vec3 bg2 = mix(g2A, g2B, diag);
  vec3 bg3 = mix(g3A, g3B, diag);
  vec3 bgQuiet = vec3(0.031, 0.031, 0.039);

  vec3 bg = mix(bg0, bg1, smoothstep(0.06, 0.28, uScroll));
  bg = mix(bg, bg2, smoothstep(0.32, 0.55, uScroll));
  bg = mix(bg, bg3, smoothstep(0.58, 0.78, uScroll));
  if (superFx > 0.001) {
    float ring = 0.5 + 0.5 * sin(distC * 26.0 - uTime * 9.0);
    vec3 starBg = mix(vec3(1.0, 0.90, 0.0), vec3(1.0, 0.24, 0.50), ring);
    bg = mix(bg, starBg, 0.32 * superFx);
  }
  if (dizzyFx > 0.001) {
    float wave = 0.5 + 0.5 * sin(screenUv.x * 10.0 + screenUv.y * 8.0 + uTime * 5.0);
    vec3 dizzyBg = mix(vec3(0.45, 1.0, 0.16), vec3(0.68, 0.30, 1.0), wave);
    bg = mix(bg, dizzyBg, 0.28 * dizzyFx);
  }
  return mix(bg, bgQuiet, uDark);
}

vec3 shadeScene(vec2 uv, vec2 screenUv) {
  vec3 bg = sampleBg(screenUv);
  vec3 ro = vec3(0.0, 0.0, 3.85);
  vec3 rd = normalize(vec3(uv, -1.55));

  float t = 0.0;
  float matId = 0.0;
  bool hit = false;
  for (int i = 0; i < 36; i++) {
    vec3 p = ro + rd * t;
    vec2 res = map(p);
    if (res.x < 0.003) {
      hit = true;
      matId = res.y;
      break;
    }
    if (t > 8.0) break;
    t += res.x * 0.9;
  }

  if (!hit) return bg;

  vec3 p = ro + rd * t;
  vec3 n = calcNormal(p);
  vec3 v = -rd;
  vec3 l = normalize(vec3(0.6, 0.9, 0.7));

  float ndl = dot(n, l);
  float band = ndl > 0.45 ? 1.0 : (ndl > 0.0 ? 0.76 : 0.52);
  float rim = 1.0 - max(dot(n, v), 0.0);

  // High-impact psychedelic sculpture palette across scroll stops
  vec3 c1 = mix(vec3(0.063, 0.208, 1.000), vec3(0.431, 0.000, 1.000), smoothstep(0.08, 0.30, uScroll));
  c1 = mix(c1, vec3(1.000, 0.302, 0.000), smoothstep(0.34, 0.56, uScroll));
  c1 = mix(c1, vec3(0.000, 1.000, 0.820), smoothstep(0.58, 0.80, uScroll));

  vec3 c2 = mix(vec3(1.000, 0.165, 0.102), vec3(1.000, 0.000, 0.478), smoothstep(0.08, 0.30, uScroll));
  c2 = mix(c2, vec3(0.659, 1.000, 0.000), smoothstep(0.34, 0.56, uScroll));
  c2 = mix(c2, vec3(1.000, 0.816, 0.000), smoothstep(0.58, 0.80, uScroll));

  vec3 c3 = mix(vec3(1.000, 0.902, 0.000), vec3(0.000, 0.941, 1.000), smoothstep(0.08, 0.30, uScroll));
  c3 = mix(c3, vec3(0.094, 0.000, 1.000), smoothstep(0.34, 0.56, uScroll));
  c3 = mix(c3, vec3(1.000, 0.000, 0.235), smoothstep(0.58, 0.80, uScroll));

  vec3 base = matId < 1.5 ? c1 : (matId < 2.5 ? c2 : c3);
  float superFx = uAlienSuper * (1.0 - uDark) * (1.0 - uReduced);
  float dizzyFx = uAlienDizzy * (1.0 - uDark) * (1.0 - uReduced);
  vec3 dayCol = base * band + step(0.6, pow(max(dot(reflect(-l, n), v), 0.0), 28.0)) * (0.38 + superFx * 0.42);
  dayCol += smoothstep(0.45, 0.9, rim) * vec3(1.0, 0.88, 0.12) * 0.55 * superFx;
  dayCol += smoothstep(0.45, 0.9, rim) * vec3(0.62, 1.0, 0.22) * 0.45 * dizzyFx;
  dayCol = mix(dayCol, vec3(0.067, 0.067, 0.078), smoothstep(0.64, 0.72, rim));

  vec3 nightCol = vec3(0.08, 0.085, 0.10) * band + smoothstep(0.55, 0.92, rim) * vec3(0.55, 0.58, 0.65) * 0.55;
  return mix(dayCol, nightCol, uDark);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  vec2 screenUv = gl_FragCoord.xy / uRes;
  float quakeActive = uQuake * (1.0 - uDark) * (1.0 - uReduced);
  if (quakeActive > 0.001) {
    uv += vec2(sin(uTime * 54.0), cos(uTime * 47.0)) * 0.022 * quakeActive;
  }

  vec3 col = shadeScene(uv, screenUv);

  // Chaos-quake chromatic aberration (only runs triple raymarch during quake bursts; zero overhead during normal scroll)
  float chroma = uQuake * 1.35 * (1.0 - uDark) * (1.0 - uReduced);
  if (chroma > 0.01) {
    vec2 offset = vec2(chroma * 0.018, chroma * 0.006);
    vec3 colR = shadeScene(uv + offset, screenUv + offset * 0.6);
    vec3 colB = shadeScene(uv - offset, screenUv - offset * 0.6);
    col = vec3(colR.r, col.g, colB.b);
  }

  outColor = vec4(col, 1.0);
}
