// 入口の景色。遠くはUnityのアヒルレースの場面そのもの(look/pool.webp)で、手前の水面とシャボン玉をここで動かしている
// 使いかた: const room = scene(canvas, 水に浮かぶ要素, 画像); room.set({ light, level, orbs })
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D P; uniform vec2 R, C; uniform float F, T, N, S; uniform vec3 M; out vec4 o;
// R 画面の大きさ、C 水ぎわの中心、F 画像1枚の高さ、S 1ドットの細かさ
const float A = 1920. / 946.;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.07 + 7.1; a *= .5; } return s; }
// 画像の端から先は、模様をくり返さず、ぼかした壁の色へ溶けこませる。上のふちの濃い影も薄める
vec3 photo(vec2 p, float b) {
  vec2 u = vec2((p.x - C.x) / (F * A) + .47, 1. - (p.y - C.y) / F); u.y = max(u.y, .002);
  float out_ = max(smoothstep(.2, .02, u.x), smoothstep(.93, 1., u.x)); vec2 q = vec2(clamp(u.x, .17, .94), u.y);
  vec3 far = vec3(0); for (int i = -2; i < 3; i++) far += textureLod(P, q + vec2(0, float(i) * .02), 6.).rgb * .2;
  vec3 c = mix(textureLod(P, clamp(u, 0., 1.), b).rgb, mix(far, vec3(.94, .84, .92), .4), out_);
  return mix(c, vec3(.93, .82, .93), max(smoothstep(.2, 0., u.y) * .5, smoothstep(.45, .1, length((u - vec2(1., 0)) * vec2(1.6, 1.))) * .65));
}
vec3 vivid(vec3 c, float k) { return max(mix(vec3(dot(c, vec3(.3, .6, .1))), c, k), 0.); }
vec3 quiet(vec3 c) { return mix(vivid(c, 1.3), vec3(.97, .87, .95), .1); } // 色を鮮やかにして、遠くなのでほんの少しだけ霞ませる
float wave(vec2 p) { float s = 0., a = 1.; vec2 d = vec2(.8, .6); for (int i = 0; i < 4; i++) { s += sin(dot(p, d) + T * (.5 + .25 * float(i)) + s * .6) * a; d = mat2(.42, .91, -.91, .42) * d * 1.7; a *= .55; } return s; }

vec3 water(vec2 p) {
  float d = (C.y - p.y) / R.y + .004, z = .34 / (d + .035); vec2 q = vec2((p.x - C.x) / R.y * z * 3.2, z * 3.4); // 奥ゆきのある水面の座標
  vec2 e = vec2(.12, 0); float h = wave(q * 1.5); vec2 g = vec2(wave((q + e) * 1.5) - h, wave((q + e.yx) * 1.5) - h) / .12;
  vec2 r = p; r.y = C.y + (C.y - p.y) * 1.15; r += g * vec2(5., 11.) * S * smoothstep(0., .12, d);
  vec3 up = photo(r, 1.5 + d * 4.); up = quiet(up);
  vec2 f = (q + g * .05) * 1.05, id = floor(f), k = abs(fract(f) - .5); float px = z / R.y * 9., far = clamp(px * 1.6, 0., 1.);
  vec3 a = mix(vec3(.55, .77, .86), vec3(.72, .87, .93), hash(id)); a = mix(a, vec3(.80, .74, .92), step(.8, hash(id + 9.)));
  float grout = smoothstep(.47 - px * .5, .47 + px * .5, max(k.x, k.y)); a = mix(a, vec3(.92, .96, .99), grout * .5); a = mix(a, vec3(.70, .81, .90), far);
  float ca = 1. - abs(sin(fbm(q * .9 + T * .06) * 10. + T * .3)); a = mix(a, vec3(.83, .89, .95), .5); a += pow(ca, 5.) * .09 * (1. - far);
  vec3 c = mix(a, up, mix(.92, .20, smoothstep(0., .34, d)));
  return c;
}
void main() {
  vec2 p = gl_FragCoord.xy; vec3 c; bool wet = p.y < C.y;
  if (wet) c = vivid(water(p), 1.3); else c = quiet(photo(p, 1.6));
  // 水ぎわの泡
  if (abs(p.y - C.y) < R.y * .06) { float bx = (p.x - C.x) / R.y, by = (p.y - C.y) / R.y, m = smoothstep(.42, .68, fbm(vec2(bx * 5. + 3., 2.))), top = m * (.018 + .02 * noise(vec2(bx * 26., 1.))), low = m * .016 + .004 * sin(bx * 30. + T * .5);
  float foam = smoothstep(top, top - .008, by) * smoothstep(-low - .006, -low, by) * m;
  if (foam > 0.) { vec2 q = vec2(bx, by) * 95.; float s = 9.; vec2 i = floor(q); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 n = i + vec2(x, y); s = min(s, length(q - n - vec2(hash(n), hash(n + 5.)))); }
    c = mix(c, mix(vec3(.99, .96, 1.), vec3(.88, .82, .93), smoothstep(.2, .9, s) * .6 - by * 6.), foam * .8); } }
  c *= mix(vec3(1), M, wet ? .85 : 1.);
  // シャボン玉
  for (int i = 0; i < 24; i++) { float n = float(i); if (n >= N) break; float s = hash(vec2(n, 1.)), rr = R.y * (.012 + .05 * s * s * s + .012 * hash(vec2(n, 4.)));
    float life = fract(hash(vec2(n, 2.)) + T * (.006 + .008 * (1. - s))); vec2 b = vec2(fract(hash(vec2(n, 3.)) + n * .618) * R.x + sin(T * .4 + n) * rr * .8, mix(C.y - R.y * .22, R.y * 1.08, life));
    vec2 v = (p - b) / rr; v += .035 * vec2(sin(v.y * 3. + T * 1.3 + n), sin(v.x * 3. + T + n)); float l = length(v); if (l > 1.) continue;
    float f = 1. - sqrt(1. - l * l), k = noise(v * 1.9 + vec2(n, T * .13)) + .4 * noise(v * 4.4 - T * .1); vec3 film = mix(vec3(.6), .5 + .5 * cos(6.28318 * (f * 1.9 + k * 1.5 + vec3(0, .33, .67))), .9);
    float a = .7 * (.05 + f * f * (.55 + .7 * smoothstep(.45, .95, k))) * smoothstep(1., .97, l) * smoothstep(0., .08, life);
    c = mix(c, film * .55 + .5, clamp(a, 0., .85)); c += smoothstep(.13, .02, length((v - vec2(-.42, .5)) * vec2(1., 1.7))) * .45; }
  vec2 u = p / R - .5; c = mix(c, c * vec3(.95, .91, .98), smoothstep(.5, 1., length(u * vec2(1.15, 1.))));
  c += (hash(p + fract(T) * 60.) - .5) * .025; o = vec4(c, 1);
}`;

export function scene(cv, aim, src, still) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return { set() {} };
  const pr = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.,0,1);}'], [gl.FRAGMENT_SHADER, FRAG]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(pr, h); }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return { set() {} };
  gl.useProgram(pr);
  const U = Object.fromEntries([...'RCFTNMS'].map(n => [n, gl.getUniformLocation(pr, n)]));
  const want = { light: [1, 1, 1], level: 0, orbs: 3 }, now = { light: [1, 1, 1], level: 0 };
  let seen = true, ready = false, fine = 1, slow = 0, last = 0, time = 20, run = 0, box = null;
  const img = new Image();
  img.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    ready = true; size(); cv.classList.add('on');
  };
  img.src = src;
  const size = () => {
    const b = cv.getBoundingClientRect(), a = aim.getBoundingClientRect(); if (!b.width || !ready) return;
    const s = Math.min(devicePixelRatio, 1.5, Math.sqrt(8e5 * fine / (b.width * b.height))); // 重くならない細かさにする
    cv.width = b.width * s; cv.height = b.height * s; gl.viewport(0, 0, cv.width, cv.height); box = { x: (a.left + a.width / 2 - b.left) * s, y: (a.top + a.height * .74 - b.top) * s, s };
    gl.uniform2f(U.R, cv.width, cv.height); gl.uniform1f(U.S, s); kick();
  };
  const frame = at => {
    run = 0; if (!seen || document.hidden || !box) return;
    const gap = at - last; slow = gap > 45 && gap < 1000 ? slow + 1 : Math.max(0, slow - .5);
    if (slow > 12 && !still) { slow = 0; if (fine > .3) { fine *= .5; size(); } else still = true; } // 重い端末では細かさを下げ、それでも重ければ止め絵にする
    const dt = Math.min(gap / 1000, .1), k = still ? 1 : 1 - Math.exp(-dt * 2.2); last = at; if (!still) time += dt;
    now.light = now.light.map((v, i) => v + (want.light[i] - v) * k); now.level += (want.level - now.level) * k;
    const y = box.y * (1 - now.level);
    gl.uniform2f(U.C, box.x, cv.height - y); gl.uniform1f(U.F, Math.max(y * 1.02, cv.width * .3)); gl.uniform1f(U.T, time); gl.uniform1f(U.N, want.orbs); gl.uniform3fv(U.M, now.light);
    gl.drawArrays(gl.TRIANGLES, 0, 3); if (!still) kick();
  };
  const kick = () => { run ||= requestAnimationFrame(frame); };
  new ResizeObserver(size).observe(cv); new ResizeObserver(size).observe(aim);
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) kick(); }).observe(cv);
  document.addEventListener('visibilitychange', kick);
  return { set(v) { Object.assign(want, v); kick(); } };
}
