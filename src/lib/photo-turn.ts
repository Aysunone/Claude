// Turns the bottle of hero-editorial.jpg itself. The photo's own pixels are projected onto a simple solid that was
// fitted to the photo, so at angle 0 the picture is the photo. The bottle looks the same after every quarter turn, so
// each face fades from how the photo shows it now to how the photo shows the face it is turning into.

type Rect = { x: number; y: number; w: number; h: number };
type V3 = [number, number, number];
type Ring = { r: number; c: number; y: number; at?: ([number, number] | undefined)[] };

/** Photo size, and the camera found by fitting: one unit is 100 px at the bottle's axis. */
const PHOTO = { w: 1344, h: 756 }, CAM = { d: 35.508, horizon: -104.31, x: 892.29, foot: 586.58 };
const NEAR = 25, FAR = 50, QUARTER = Math.PI / 2, STEPS = 6;
const EYE: V3 = [0, (CAM.foot - CAM.horizon) / 100, CAM.d];

const project = ([x, y, z]: V3): [number, number] => { const k = CAM.d / (CAM.d - z); return [CAM.x + 100 * x * k, CAM.horizon + (CAM.foot - CAM.horizon - 100 * y) * k]; };
const turn = ([x, y, z]: V3, a: number): V3 => { const s = Math.sin(a), c = Math.cos(a); return [x * c + z * s, y, z * c - x * s]; };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// `at` is where the photo shows corners 0 to 4 (left cut, front, right cut, right side); the rest are hidden or projected.
const GLASS: Ring[] = [
  { r: 1.114, c: 0.13, y: 0, at: [[756, 594], [758, 595], [955, 615], [966, 615], [1039, 567]] },
  { r: 1.303, c: 0.185, y: 0.202, at: [[732, 570], [740, 577], [958, 599], [981, 599], [1045, 562]] },
  { r: 1.303, c: 0.185, y: 2.751, at: [[732, 317], [739, 319], [958, 331], [985, 333], [1048, 309]] },
  { r: 1.19, c: 0.33, y: 2.906 },
  { r: 0.5, c: 0.29, y: 2.99 },
];
const CAP: Ring[] = [
  { r: 0.85, c: 0.187, y: 3.448, at: [[789, 242], [797, 247], [921, 253], [946, 253], [992, 237]] },
  { r: 0.85, c: 0.187, y: 4.217, at: [[789, 169], [796, 168], [921, 175], [947, 173], [992, 163]] },
  { r: 0.001, c: 0.0005, y: 4.217 },
];

// The sun comes from the left, so the shadow is a band on the stone whose axis runs along (1, LEAN) from the bottle.
// Its width is the bottle's width across the light, which changes as the corners come round.
const LEAN = -0.19;
/** How wide the shadow is at this angle, compared with the photo. */
function shadowWidth(angle: number) {
  const { r, c } = GLASS[1]!, s = r - c, across = (a: number) => Math.max(...([[s, r], [r, s], [r, -s], [s, -r]] as const).map(([x, z]) => { const p = turn([x, 0, z], a - 0.34); return Math.abs(p[2] - LEAN * p[0]); }));
  return across(angle) / across(0);
}

/** Vertex layout: position, photo point now, photo point a quarter turn on, and how squarely the photo saw each. */
function solid(rings: Ring[], yaw: number, out: number[]) {
  const corners = rings.map(({ r, c, y }) => { const s = r - c; return ([[-r, s], [-s, r], [s, r], [r, s], [r, -s], [s, -r], [-s, -r], [-r, -s]] as const).map(([x, z]) => turn([x, y, z], yaw)); });
  const shift = rings.map(({ at }, k) => corners[k]!.map((p, i) => { const q = project(p), m = at?.[i]; return m ? [m[0] - q[0], m[1] - q[1]] as const : [0, 0] as const; }));
  const facing = (a: V3, b: V3, c: V3) => {
    const u = a.map((v, i) => b[i]! - v), w = a.map((v, i) => c[i]! - v), n = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!], e = EYE.map((v, i) => v - a[i]!);
    return Math.max(0, n.reduce((s, v, i) => s + v * e[i]!, 0) / (Math.hypot(...n) * Math.hypot(...e)));
  };
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8, lo = corners[k]!, hi = corners[k + 1]!;
    const see = (q: number) => facing(lo[(i + q) % 8]!, lo[(j + q) % 8]!, hi[(i + q) % 8]!), now = see(0), next = see(2);
    const point = (s: number, t: number) => {
      const blend = (f: (ring: number, corner: number) => number) => mix(mix(f(k, i), f(k, j), s), mix(f(k + 1, i), f(k + 1, j), s), t);
      const p = [0, 1, 2].map((ax) => blend((ring, n) => corners[ring]![n]![ax]!)) as V3;
      const seen = (q: 0 | 2) => { const at = project(turn(p, q ? QUARTER : 0)); return at.map((v, ax) => (v + blend((ring, n) => shift[ring]![(n + q) % 8]![ax]!)) / (ax ? PHOTO.h : PHOTO.w)); };
      out.push(...p, ...seen(0), ...seen(2), now, next);
    };
    for (let a = 0; a < STEPS; a++) for (let b = 0; b < STEPS; b++) {
      const s0 = a / STEPS, s1 = (a + 1) / STEPS, t0 = b / STEPS, t1 = (b + 1) / STEPS;
      point(s0, t0); point(s1, t0); point(s1, t1); point(s0, t0); point(s1, t1); point(s0, t1);
    }
  }
}
/** The round neck: its reflections stay put while it turns, so it keeps the photo's pixels as they are. */
function neck(out: number[]) {
  const N = 48, r = 0.525, y0 = 2.985, y1 = 3.6;
  const point = (a: number, y: number) => { const p: V3 = [Math.sin(a) * r, y, Math.cos(a) * r], [x, v] = project(p), X = mix(891, x, 0.985) / PHOTO.w, Y = Math.max(v, 257) / PHOTO.h; out.push(...p, X, Y, X, Y, 1, 1); };
  for (let i = 0; i < N; i++) { const a = -QUARTER + (i / N) * Math.PI, b = a + Math.PI / N; point(a, y0); point(b, y0); point(b, y1); point(a, y0); point(b, y1); point(a, y1); }
}

const VERT = `#version 300 es
layout(location=0) in vec3 pos; layout(location=1) in vec4 uv; layout(location=2) in vec2 see;
uniform mat4 view; uniform float angle; out vec4 at; flat out vec2 seen; out vec3 local;
void main() { float s = sin(angle), c = cos(angle); at = uv; seen = see; local = pos; gl_Position = view * vec4(pos.x * c + pos.z * s, pos.y, pos.z * c - pos.x * s, 1.); }`;
const FRAG = `#version 300 es
precision highp float; in vec4 at; flat in vec2 seen; in vec3 local; out vec4 color;
uniform sampler2D photo, plate; uniform float fade, wide, glint; uniform vec4 rect; uniform int part;
const float D = ${CAM.d}, HORIZON = ${CAM.horizon.toFixed(2)}, DROP = ${(CAM.foot - CAM.horizon).toFixed(2)}, AXIS = ${CAM.x};
vec2 onPhoto(float x, float z) { float k = D / (D - z); return (vec2(AXIS + 100. * x * k, HORIZON + DROP * k) - rect.xy) / rect.zw; }
// The stone keeps its own grain; only the light on it is taken from where the photo's shadow has the same spot.
vec3 stone(vec2 at) {
  vec3 here = texture(plate, at).rgb; vec2 px = rect.xy + at * rect.zw; float k = (px.y - HORIZON) / DROP, z = D - D / k, x = (px.x - AXIS) / (100. * k), on = smoothstep(.2, 1., x) * smoothstep(506., 516., px.y);
  if (on <= 0.) return here;
  float axis = -.18 + (${LEAN.toFixed(2)}) * x, v = z - axis, m = abs(v), edge = 1.77 + .055 * (x - 1.7), now = edge * wide;
  float from = mix(m < now ? m / wide : m + edge - now, m, smoothstep(edge, edge + 1.3, m)), side = v < 0. ? -1. : 1.;
  vec3 light = textureLod(plate, onPhoto(x, axis + side * from), 2.).rgb, other = textureLod(plate, onPhoto(x, axis - side * from), 2.).rgb;
  light = mix(light, other, glint * (1. - smoothstep(now * .7, now * .92, m)));
  return mix(here, here * clamp(light / max(textureLod(plate, at, 2.).rgb, .02), 0., 3.), on);
}
void main() {
  if (part == 0) { float a = smoothstep(0., .04, at.x) * smoothstep(0., .04, min(at.y, 1. - at.y)); color = vec4(stone(at.xy) * a, a); return; }
  if (part == 1) { vec2 q = abs(local.xz); float d = max(max(q.x, q.y) - 1.1, (q.x + q.y - 2.05) * .7071); color = vec4(vec3(.16, .1, .05), 1.) * (.62 * pow(1. - smoothstep(-.02, .42, d), 2.2)); color.rgb *= color.a; return; }
  float a = (1. - fade) * seen.x, b = fade * seen.y;
  color = vec4(mix(texture(photo, at.xy).rgb, texture(photo, at.zw).rgb, b / max(a + b, 1e-4)), 1.);
}`;

/** Off-centre projection: the canvas is only a window onto the photo. */
function lens({ x, y, w, h }: Rect) {
  const k = NEAR / CAM.d / 100, l = (x - CAM.x) * k, r = (x + w - CAM.x) * k, t = (CAM.horizon - y) * k, b = (CAM.horizon - y - h) * k;
  const A = (r + l) / (r - l), B = (t + b) / (t - b), C = -(FAR + NEAR) / (FAR - NEAR), D = (-2 * FAR * NEAR) / (FAR - NEAR), sx = (2 * NEAR) / (r - l), sy = (2 * NEAR) / (t - b);
  return [sx, 0, 0, 0, 0, sy, 0, 0, A, B, C, -1, -A * EYE[2], -sy * EYE[1] - B * EYE[2], D - C * EYE[2], EYE[2]];
}

/** Starts the turn and returns a function that stops it. Throws without WebGL 2. */
export function turnPhoto(canvas: HTMLCanvasElement, photo: HTMLImageElement, plate: HTMLImageElement, rect: Rect, seconds: number) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!gl) throw new Error("WebGL 2 is missing");
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link");
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const uAngle = at("angle"), uFade = at("fade"), uPart = at("part"), uView = at("view"), uWide = at("wide"), uGlint = at("glint"), view = lens(rect), flat = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  [photo, plate].forEach((image, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  });
  gl.uniform1i(at("photo"), 0); gl.uniform1i(at("plate"), 1); gl.uniform4f(at("rect"), rect.x, rect.y, rect.w, rect.h);

  const data: number[] = [], quad = (p: (s: number, t: number) => V3) => { for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) data.push(...p(s, t), s, 1 - t, s, 1 - t, 1, 1); };
  quad((s, t) => [s * 2 - 1, t * 2 - 1, 0]); quad((s, t) => [s * 4 - 2, 0, 2 - t * 4]);
  solid(GLASS, -0.34, data); solid(CAP, -0.399, data);
  const turning = data.length / 9 - 12; neck(data);
  const still = data.length / 9 - 12 - turning;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  [3, 4, 2].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, [0, 12, 28][i]!); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const draw = (angle: number) => {
    const t = angle / QUARTER;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.uniform1f(uAngle, 0); gl.uniformMatrix4fv(uView, false, flat); gl.uniform1i(uPart, 0); gl.uniform1f(uWide, shadowWidth(angle)); gl.uniform1f(uGlint, Math.sin(2 * angle) ** 2); gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.uniformMatrix4fv(uView, false, view); gl.uniform1f(uAngle, angle - 0.34); gl.uniform1i(uPart, 1); gl.drawArrays(gl.TRIANGLES, 6, 6);
    gl.enable(gl.DEPTH_TEST); gl.uniform1i(uPart, 2); gl.uniform1f(uFade, t * t * (3 - 2 * t)); gl.uniform1f(uAngle, angle); gl.drawArrays(gl.TRIANGLES, 12, turning);
    gl.uniform1f(uAngle, 0); gl.uniform1f(uFade, 0); gl.drawArrays(gl.TRIANGLES, 12 + turning, still);
  };
  let angle = 0, last = 0, frame = 0, visible = true;
  const size = () => { const k = Math.min(devicePixelRatio, 2), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k); if (w && h && (w !== canvas.width || h !== canvas.height)) { canvas.width = w; canvas.height = h; } draw(angle); };
  const tick = (now: number) => {
    // A long gap means the tab slept; carry on from the same pose.
    angle = (angle + (Math.min(now - (last || now), 100) / 1000 / seconds) * Math.PI * 2) % QUARTER; last = now;
    draw(angle); frame = requestAnimationFrame(tick);
  };
  const run = () => { cancelAnimationFrame(frame); last = 0; if (visible) frame = requestAnimationFrame(tick); };
  const ro = new ResizeObserver(size), io = new IntersectionObserver((seen) => { visible = seen.at(-1)!.isIntersecting; run(); });
  size(); ro.observe(canvas); io.observe(canvas);
  return () => { visible = false; cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); gl.getExtension("WEBGL_lose_context")?.loseContext(); };
}
