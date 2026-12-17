precision highp float;

uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;

varying vec2 vUv;

// --- noise -------------------------------------------------------------
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

const mat2 ROT = mat2(0.8, 0.6, -0.6, 0.8);

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 6; i++) {
    v += a * noise(p);
    p = ROT * p * 2.03;
    a *= 0.5;
  }
  return v;
}

// --- sky ---------------------------------------------------------------
void main() {
  vec2 uv = vUv;                       // 0,0 bottom-left
  float aspect = uResolution.x / uResolution.y;
  vec2 p = vec2(uv.x * aspect, uv.y);

  // vertical gradient: deep blue at the top, pale near the horizon
  vec3 top = vec3(0.16, 0.42, 0.86);
  vec3 mid = vec3(0.42, 0.68, 0.95);
  vec3 low = vec3(0.86, 0.93, 0.99);
  vec3 sky = mix(low, mid, smoothstep(0.0, 0.55, uv.y));
  sky = mix(sky, top, smoothstep(0.45, 1.0, uv.y));

  // warm sun glow, top right
  vec2 sun = vec2(0.88 * aspect, 1.08);
  float glow = exp(-length(p - sun) * 2.2);
  sky += vec3(1.0, 0.96, 0.88) * glow * 0.35;

  // cumulus: domain-warped fbm drifting slowly, nudged by the pointer
  float t = uTime * 0.012;
  vec2 q = p * 1.7 + vec2(t, 0.0) + uMouse * 0.03;
  float warp = fbm(q * 0.45 + vec2(1.7, t * 0.5));
  float n = fbm(q + warp * 0.9);

  // where clouds gather: right side and the lower band; keep the top-left clear for the headline
  float gather = 0.6 * smoothstep(0.25, 1.0, uv.x)
               + 0.85 * smoothstep(0.55, 0.0, uv.y)
               - 0.45 * smoothstep(0.45, 0.9, uv.y) * smoothstep(0.6, 0.1, uv.x)
               - 0.55 * smoothstep(0.55, 0.85, uv.y); // clear band behind the nav and copy
  gather = clamp(gather, 0.0, 1.0);

  // a narrow threshold band gives puffy clouds with defined edges
  float th = mix(0.66, 0.46, gather);
  float cover = smoothstep(th, th + 0.06, n);
  float density = smoothstep(th, th + 0.3, n);

  // light from above: compare with a sample slightly lower to shade the undersides
  float below = fbm(q + vec2(0.0, -0.08) + warp * 0.9);
  float lit = clamp((n - below) * 7.0 + 0.72, 0.0, 1.0);
  vec3 cloud = mix(vec3(0.72, 0.80, 0.93), vec3(1.0), lit);
  cloud = mix(cloud, vec3(0.82, 0.88, 0.97), density * 0.25); // soft blue-grey bellies
  vec3 col = mix(sky, cloud, cover);

  // thin high streaks in the upper sky
  float streak = fbm(vec2(p.x * 0.5 + uTime * 0.02, p.y * 7.0));
  col += smoothstep(0.62, 0.92, streak) * 0.07 * smoothstep(0.45, 1.0, uv.y);

  // soft haze near the bottom so the page can fade to white
  col = mix(col, vec3(0.96, 0.98, 1.0), smoothstep(0.22, 0.0, uv.y) * 0.6);

  // tiny dither to avoid banding in the gradient
  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;

  gl_FragColor = vec4(col, 1.0);
}
