// 宇宙開発の歴史の絵。時代ごとに空と色を替え、最後は塔の腕がロケットを受け止める
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, GROUND = -7;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v) => Math.min(1, Math.max(0, v)), ease = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const std = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...o });
const basic = (color, o) => new THREE.MeshBasicMaterial({ color, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
const cyl = (a, b, h, m, x, y, z, n = 20) => mesh(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z);
const ball = (r, m, x, y, z, n = 16) => mesh(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), m, x, y, z);
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
// 位置と回転を焼き込んで 1 回の描画にまとめる
function merged(list, m, cast = true) {
  const o = mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), m); o.castShadow = cast; return o;
}
const put = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
const B = (w, h, d, ...at) => put(new THREE.BoxGeometry(w, h, d), ...at);
const C = (a, b, h, n, ...at) => put(new THREE.CylinderGeometry(a, b, h, n), ...at);
const tex = (seed, size, draw, rep) => { const t = canvasTex(size, (g) => draw(g, size, rng(seed))); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } return t; };

const specks = (g, s, r, n, cols, a = 0.5, b = 3) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(r() * s, r() * s, a + r() * (b - a), 0, TAU); g.fill(); } };
const soil = () => tex(3, 512, (g, s, r) => {
  g.fillStyle = '#a58f6c'; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 42) { g.fillStyle = '#6f5c42'; g.fillRect(0, y, s, 15); g.fillStyle = '#c4af89'; g.fillRect(0, y + 17, s, 6); }
  specks(g, s, r, 2600, ['#564530', '#d8c49c', '#837050'], 0.6, 3);
  g.strokeStyle = '#d9c78f'; for (let i = 0; i < 260; i++) { const x = r() * s, y = r() * s; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 26 - 13, y - r() * 20); g.stroke(); }
}, 1);
const tiles = (seed, base, line, dots, n = 4) => tex(seed, 512, (g, s, r) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s); specks(g, s, r, 1800, dots, 0.5, 2.6);
  g.strokeStyle = line; g.lineWidth = 6; for (let i = 0; i <= n; i++) { const k = i * s / n; g.beginPath(); g.moveTo(k, 0); g.lineTo(k, s); g.moveTo(0, k); g.lineTo(s, k); g.stroke(); }
  g.fillStyle = line; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const [a, b] of [[0.14, 0.14], [0.86, 0.14], [0.14, 0.86], [0.86, 0.86]]) { g.beginPath(); g.arc((i + a) * s / n, (j + b) * s / n, 4, 0, TAU); g.fill(); }
}, 1);
const regolith = () => tex(8, 512, (g, s, r) => {
  g.fillStyle = '#a7a9b0'; g.fillRect(0, 0, s, s); specks(g, s, r, 4000, ['#71747e', '#d9dbe2', '#8c8f99'], 0.5, 2.4);
  for (let i = 0; i < 40; i++) { const x = r() * s, y = r() * s, q = 5 + r() * r() * 34; g.fillStyle = '#7b7e88'; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); g.strokeStyle = '#e6e8ee'; g.lineWidth = q * 0.18; g.beginPath(); g.arc(x, y, q, 0.3, 3.5); g.stroke(); }
}, 1);
const cells = () => tex(11, 512, (g, s) => {
  g.fillStyle = '#c9a24a'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const q = g.createLinearGradient(i * 86, j * 86, i * 86 + 80, j * 86 + 80); q.addColorStop(0, '#3f6fd0'); q.addColorStop(1, '#132a66'); g.fillStyle = q; g.fillRect(i * s / 6 + 4, j * s / 6 + 4, s / 6 - 8, s / 6 - 8); g.fillStyle = '#9fc0ff55'; g.fillRect(i * s / 6 + 26, j * s / 6 + 4, 3, s / 6 - 8); g.fillRect(i * s / 6 + 56, j * s / 6 + 4, 3, s / 6 - 8); }
}, 1);
const windows = (seed, wall, on, off) => tex(seed, 256, (g, s, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, s, s);
  for (let x = 10; x < s; x += 42) for (let y = 14; y < s; y += 52) { g.fillStyle = r() < 0.55 ? on : off; g.fillRect(x, y, 24, 30); g.fillStyle = wall; g.fillRect(x + 11, y, 2, 30); }
}, 1);
// 大陸と雲。どの地図の形でもない
const planet = (seed, sea, land, cloud) => tex(seed, 1024, (g, s, r) => {
  g.fillStyle = sea; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 26; i++) { let x = r() * s, y = s * 0.12 + r() * s * 0.76; for (let k = 0; k < 14; k++) { g.fillStyle = land[k % land.length]; g.beginPath(); g.ellipse(x, y, 14 + r() * 40, 10 + r() * 30, r() * 3, 0, TAU); g.fill(); x += r() * 60 - 30; y += r() * 46 - 23; } }
  g.strokeStyle = cloud; g.lineCap = 'round'; for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s; g.lineWidth = 4 + r() * 16; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 50, y - 30 + r() * 60, x + 60 + r() * 90, y + r() * 30 - 15); g.stroke(); }
});

// 地球。海と大陸、雲、昼と夜の境目、夜側の街の灯。模様は球面の雑音で作るので継ぎ目がない
function earthBall(radius, sunDir, detail = 3.1) {
  const m = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, detail: { value: detail }, sunDir: { value: sunDir.normalize() } },
    vertexShader: 'varying vec3 o,n,e; void main(){ o = normalize(position); n = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); e = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float time, detail; uniform vec3 sunDir; varying vec3 o,n,e;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
      float nz(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h(i), h(i+vec3(1,0,0)), f.x), mix(h(i+vec3(0,1,0)), h(i+vec3(1,1,0)), f.x), f.y), mix(mix(h(i+vec3(0,0,1)), h(i+vec3(1,0,1)), f.x), mix(h(i+vec3(0,1,1)), h(i+vec3(1,1,1)), f.x), f.y), f.z); }
      float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * nz(p); p *= 2.13; a *= .5; } return s; }
      void main(){
        vec3 N = normalize(n), V = normalize(e), p = o * detail + 7.;
        float g = fbm(p + fbm(p * 1.7) * .9), land = smoothstep(.535, .553, g);
        vec3 ground = mix(vec3(.05,.22,.07), vec3(.42,.3,.12), smoothstep(.45,.62, fbm(p * 2.6)));
        ground = mix(ground, vec3(.8,.84,.9), smoothstep(.76,.86, abs(o.y)));
        vec3 sea = mix(vec3(.004,.04,.2), vec3(.02,.2,.42), smoothstep(.45,.54, g));
        vec3 c = mix(sea, ground, land);
        vec3 q = o * detail * 1.35 + vec3(time * .012, 0., 0.);
        float cl = smoothstep(.5,.72, fbm(q + vec3(fbm(q * 1.4), fbm(q * 1.4 + 5.), 0.) * 1.8));
        c = mix(c, vec3(.92), cl * .92);
        float d = dot(N, sunDir), day = smoothstep(-.08,.22, d);
        vec3 lit = c * (.25 + 1.1 * max(d, 0.)) + vec3(1.,.95,.8) * pow(max(dot(reflect(-sunDir, N), V), 0.), 24.) * (1. - land) * (1. - cl) * .7;
        float towns = step(.56, fbm(o * 14.)) * step(.55, nz(o * 110.)) * land * (1. - cl * .8);
        vec3 night = c * vec3(.012,.018,.04) + vec3(3.,1.7,.45) * towns;
        vec3 col = mix(night, lit, day);
        col += vec3(1.,.36,.12) * exp(-d * d * 60.) * .16;
        col += vec3(.2,.5,1.4) * pow(1. - abs(dot(N, V)), 2.6) * (.12 + day);
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const o = fx(new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 64), m));
  o.frustumCulled = false;
  return o;
}

const MATS = {};
const once = (k, f) => MATS[k] || (MATS[k] = f());
const mat = (n) => once(n, () => {
  if (n === 'straw' || n === 'field') return std('#ffffff', { map: soil(), bumpMap: soil(), bumpScale: 3, vertexColors: true, roughness: 0.95 });
  if (n === 'moon' || n === 'snow') return std('#ffffff', { map: regolith(), bumpMap: regolith(), bumpScale: 4, vertexColors: n === 'snow', roughness: 0.95 });
  if (n === 'station') return std('#8fb8e8', { map: tiles(5, '#2a3a5c', '#8fd8ff', ['#31466e', '#22304e'], 3), vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, roughness: 0.2, metalness: 0.4, emissive: lin('#0c2038') });
  if (n === 'solar') return std('#ffffff', { map: cells(), roughness: 0.22, metalness: 0.45, emissive: lin('#16305f'), emissiveIntensity: 0.35 });
  if (n === 'table') return std('#ffffff', { map: tiles(14, '#d5dae2', '#7d8796', ['#b7bfcc', '#eef1f6']), vertexColors: true, roughness: 0.35, metalness: 0.45 });
  return std('#ffffff', { map: tiles(5, '#cfc8b8', '#8d8574', ['#a9a190', '#e8e1d0'], 3), vertexColors: true, roughness: 0.7 });
});

// ---- 空。画面いっぱいの 1 枚に時代の色を描く ----
const sky = { era: { value: 0 }, time: { value: 0 }, dusk: { value: 0 }, moon: { value: 0 } };
function skyQuad() {
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false,
    uniforms: { ...sky, c: { value: ['#c4c4c4', '#565656', '#f2c48a', '#2f7f86', '#9fd4ff', '#2f7fe0', '#010103', '#05060e', '#02030b', '#0b1b45', '#ffb35c', '#43317a'].map((h) => lin(h)) } },
    vertexShader: 'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,.9999,1.);}',
    fragmentShader: `varying vec2 p;uniform float era,time,dusk,moon;uniform vec3 c[12];
float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 q){return n(q)*.55+n(q*2.3)*.3+n(q*5.1)*.15;}
vec3 pair(int k){return mix(c[k*2],c[k*2+1],smoothstep(.15,.95,p.y));}
void main(){
  float e=clamp(era,0.,4.);int i=int(min(floor(e),3.));float f=e-float(i);
  vec3 col=mix(pair(i),pair(i+1),smoothstep(0.,1.,f));
  float cloud=smoothstep(.45,.8,fbm(p*vec2(5.,8.)+vec2(time*.02,0.)));
  col=mix(col,col*1.35+.05,cloud*(1.-smoothstep(2.1,2.7,e)));
  float old=1.-smoothstep(.3,.9,e);
  float puffy=smoothstep(.5,.66,fbm(p*vec2(3.2,6.5)+vec2(time*.025,0.)));
  col=mix(col,vec3(.82),puffy*old*.8);
  float space=smoothstep(2.4,3.,e);
  col*=1.-.8*moon*space;
  for(int k=0;k<2;k++){vec2 q=p*vec2(1.6,1.)*(60.+float(k)*55.);vec2 id=floor(q);float s=step(.955,h(id+float(k)*7.));
    col+=space*s*smoothstep(.32,0.,length(fract(q)-.5))*(.5+.5*sin(time*2.+h(id)*30.))*vec3(.9,.95,1.3)*(1.-dusk);}
  col+=space*(1.-dusk)*(1.-moon)*vec3(.05,.03,.12)*smoothstep(.45,.85,fbm(p*3.+4.));
  vec3 eve=mix(c[10],c[11],smoothstep(.84,1.02,p.y));
  eve+=vec3(1.2,.75,.3)*exp(-length((p-vec2(.2,.83))*vec2(1.4,4.))*3.5);
  eve=mix(eve,eve*.5+vec3(.3,.06,.1),smoothstep(.5,.75,fbm(p*vec2(3.,24.)+vec2(time*.015,0.))));
  col=mix(col,eve,dusk);
  gl_FragColor=vec4(col,1.);
}` });
  const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); o.frustumCulled = false; o.renderOrder = -1000; return o;
}

// ---- 乗り物と小物 ----
function smokePool(n, color, group, anim) {
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) } },
    vertexShader: 'varying float a; void main(){ vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.); a = abs(dot(normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 c; varying float a; void main(){ gl_FragColor = vec4(c, .5 * a * a * a); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' }), n), o = new THREE.Object3D(), ps = Array.from({ length: n }, () => ({ life: 0, p: V3(0, 0, 0), v: V3(0, 0, 0), s: 1, max: 1 }));
  let at = 0, last = 0; m.frustumCulled = false; group.add(fx(m));
  anim.push((t) => {
    const dt = Math.min(0.05, Math.max(0, t - last)); last = t;
    ps.forEach((p, i) => { if (p.life > 0) { p.life -= dt; p.p.addScaledVector(p.v, dt); p.v.multiplyScalar(1 - dt); } o.position.copy(p.p); o.scale.setScalar(p.life > 0 ? p.s * (1.4 - p.life / p.max) * Math.min(1, p.life * 2) : 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.instanceMatrix.needsUpdate = true;
  });
  return (x, y, z, vx, vy, vz, s, life) => { const p = ps[at++ % n]; p.p.set(x, y, z); p.v.set(vx, vy, vz); p.s = s; p.life = p.max = life; };
}
function flame(r, len) {
  const g = new THREE.Group();
  for (const [k, c, o] of [[1, '#ff6a1a', 0.55], [0.62, '#ffc24a', 0.8], [0.32, '#fff6d8', 1]]) {
    const q = fx(new THREE.Mesh(new THREE.ConeGeometry(r * k, len * (0.45 + k * 0.55), 18, 1, true).rotateX(Math.PI).translate(0, -len * (0.45 + k * 0.55) / 2, 0), basic(lin(c).multiplyScalar(2), { transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))); g.add(q);
  }
  return g;
}

// 個数だけ決めておき、置き場所は毎フレーム時刻から計算する煙や灯
function swarm(n, geo, material, group) {
  const m = new THREE.InstancedMesh(geo, material, n), o = new THREE.Object3D();
  m.frustumCulled = false; group.add(fx(m));
  const set = (i, x, y, z, sx, sy = sx) => { o.position.set(x, y, z); o.scale.set(sx, sy, sx); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < n; i++) set(i, 0, 0, 0, 0);
  return { m, set };
}
const soft = (color, k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) }, k: { value: k } },
  vertexShader: 'varying float a; void main(){ vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.); a = abs(dot(normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }',
  fragmentShader: 'uniform vec3 c; uniform float k; varying float a; void main(){ gl_FragColor = vec4(c, k * a * a); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' });

// 最後の大きなロケット。台の下にぶら下がる形で描き、頭の輪が台
const RAD = 2, FOOT = 11.6;
function booster(m, anim, group) {
  const g = new THREE.Group(), steel = std('#dfe5ee', { metalness: 0.7, roughness: 0.3, emissive: lin('#1c2230') }), dark = std('#2a2f3b', { metalness: 0.6, roughness: 0.4 }), hot = std('#8a5a3a', { metalness: 0.8, roughness: 0.35, emissive: lin('#ff7a2a'), emissiveIntensity: 0.6 });
  g.add(cyl(RAD, RAD, 10.6, steel, 0, -5.5, 0, 48));
  const bands = []; for (let y = -1.3; y > -10.4; y -= 1.15) bands.push(C(RAD + 0.025, RAD + 0.025, 0.07, 48, 0, y, 0));
  // 片面の耐熱の黒と帯
  g.add(merged(bands, dark, false), mesh(new THREE.CylinderGeometry(RAD + 0.012, RAD + 0.012, 9.4, 40, 1, true, -Math.PI * 0.2, Math.PI * 0.5), std('#343a48', { metalness: 0.5, roughness: 0.55 }), 0, -6, 0, false));
  g.add(cyl(RAD + 0.16, RAD + 0.04, 0.34, dark, 0, -0.2, 0, 48), box(1.9, 0.1, 1.9, std('#545c6c', { metalness: 0.5 }), 0, -0.04, 0), cyl(RAD, RAD + 0.2, 0.7, dark, 0, -11, 0, 48));
  // 頭の格子の舵と、受け止め用の腕かけ
  const fins = [], pins = [];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, q = RAD + 0.62; for (let k = -3; k <= 3; k++) fins.push(B(0.07, 0.9, 0.07, Math.cos(a) * q - Math.sin(a) * k * 0.17, -1.05, Math.sin(a) * q + Math.cos(a) * k * 0.17)); for (const y of [-0.62, -1.05, -1.48]) fins.push(B(0.09, 0.08, 1.12, Math.cos(a) * q, y, Math.sin(a) * q, 0, -a)); fins.push(B(0.7, 0.14, 0.14, Math.cos(a) * (RAD + 0.25), -1.05, Math.sin(a) * (RAD + 0.25), 0, -a)); }
  for (const s of [-1, 1]) pins.push(B(0.6, 0.34, 0.7, s * 1.52, -2.25, -s * 1.52, 0, Math.PI / 4));
  g.add(box(0.16, 9.6, 0.3, std('#e0672a', { emissive: lin('#3a1400') }), RAD * Math.cos(0.75), -5.6, -RAD * Math.sin(0.75)));
  g.add(merged(fins, std('#8992a3', { metalness: 0.7, roughness: 0.35 })), merged(pins, std('#ffc24a', { emissive: lin('#ff9a1a'), emissiveIntensity: 0.7 })));
  const bells = []; for (let i = 0; i < 9; i++) { const a = i / 8 * TAU, q = i === 8 ? 0 : 1.42; bells.push(C(0.28, 0.5, 0.7, 16, Math.cos(a) * q, -11.55, Math.sin(a) * q)); }
  g.add(merged(bells, hot));
  const fire = new THREE.Group(); fire.position.y = -11.9; g.add(fire);
  const plume = flame(1.95, 7.5); fire.add(plume);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, q = flame(0.5, 4.2); q.position.set(Math.cos(a) * 1.35, 0, Math.sin(a) * 1.35); fire.add(q); }
  const lamps = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; lamps.push(put(new THREE.SphereGeometry(0.1, 8, 6), Math.cos(a) * (RAD + 0.1), -0.34, Math.sin(a) * (RAD + 0.1))); }
  g.add(merged(lamps, basic(lin('#9fe8ff').multiplyScalar(2.2)), false));
  // 炎の照り返し。灯の数が途中で変わらないよう、消すときは強さを 0 にする
  const light = new THREE.PointLight('#ff8a2a', 0, 45, 1.6); group.add(light);
  // 尾を引く煙は、少し前にロケットがいた高さへ置く。地面に近いと横へ広がる
  const N = 70, trail = swarm(N, new THREE.IcosahedronGeometry(1, 2), soft(lin('#f2b58e'), 0.36), group), dust = swarm(90, new THREE.IcosahedronGeometry(1, 2), soft(lin('#d99a80'), 0.45), group);
  const height = (s) => m.a[1] + (m.b[1] - m.a[1]) * s * s * (3 - 2 * s);
  let done = null;
  anim.push((t, w) => {
    g.position.set(m.px, m.py, m.pz);
    const s = m.s;
    if (s < 1) done = null; else if (done === null) done = t - (w.caughtT === undefined ? 0 : w.t - w.caughtT);
    const off = done === null ? 0 : ease(0.8, 1.7, t - done), power = ease(0.005, 0.06, s) * (1 - off), flick = 1 + 0.12 * Math.sin(t * 31) + 0.07 * Math.sin(t * 53);
    const foot = m.py - 11.9, room = foot - (GROUND + 0.7), len = Math.min(1, Math.max(0.1, room / 7.5));
    fire.visible = power > 0.01; fire.scale.set(power * (1 + (1 - len) * 0.7) * (1 + 0.06 * Math.sin(t * 47)), len * flick * power, power * (1 + (1 - len) * 0.7) * (1 + 0.06 * Math.cos(t * 43)));
    light.position.set(m.px + 2.6, Math.max(GROUND + 1.6, foot - 2.2), m.pz + 1.2); light.intensity = 110 * power * flick;
    for (let i = 0; i < N; i++) {
      const age = (i + (t * 9 % 1)) * 0.07, then = s - age / m.time, a = i * 2.4 + Math.floor(t * 9) * 2.4;
      const alive = then > 0 && s > 0 ? (1 - off) * Math.min(1, age * 3) : 0, out = 1.2 + age * 0.9, side = Math.PI + Math.sin(a) * 1.25;
      // 煙は機体の奥にだけ置き、機体と腕を隠さない
      trail.set(i, m.px + Math.cos(side) * out - 1, Math.max(GROUND + 0.8, height(then) - 13.2 + age * 1.6), m.pz + Math.sin(side) * out, alive * (0.35 + age * 0.3));
    }
    // 地面を打った炎の煙は、受け止めたあともしばらく残る
    const near = 1 - ease(1, 7, room), fade = done === null ? 1 : 1 - ease(1, 3.4, t - done);
    for (let i = 0; i < 90; i++) {
      const k = (t * 0.75 + i * 0.618) % 1, a = i * 2.39996, q = 1.6 + k * 8.5;
      dust.set(i, m.px + Math.cos(a) * q - 1.5, GROUND + 0.5 + k * (0.6 + (i % 5) * 0.35), m.pz + Math.sin(a) * q, s > 0 ? near * fade * (0.3 + k * 1.1) * (1 - k * k * k) : 0);
    }
  });
  return g;
}

function mover(m, kit) {
  const { anim, base } = kit, o = new THREE.Group();
  const follow = () => { o.position.set(m.px, m.py, m.pz); const a = kit.world.t - m.hit, k = m.hit && a < 0.5 ? Math.sin(a * 30) * Math.exp(-a * 8) * 0.25 : 0; o.scale.set(1 + k, 1 - k, 1 + k); };
  if (m.skin === 'booster') return (seat = booster(m, anim, base));
  if (m.skin === 'hay') {
    const straw = std('#e8d9a0', { roughness: 1, map: tex(21, 256, (g, s, r) => { g.fillStyle = '#d8c27c'; g.fillRect(0, 0, s, s); for (let i = 0; i < 500; i++) { g.strokeStyle = r() < 0.5 ? '#8a7440' : '#f6e9b8'; g.lineWidth = 2; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 30 - 15, y + r() * 8); g.stroke(); } }) });
    o.add(cyl(m.r, m.r, 0.56, straw, 0, 0.28, 0), ball(m.r * 0.95, straw, 0, 0.56, 0)); o.children[1].scale.y = 0.55;
    anim.push(follow);
  } else if (m.skin === 'goat') {
    const hide = std('#f2eee4', { roughness: 0.95 }), ink = std('#2b2622'), body = new THREE.Group();
    const t = ball(0.3, hide, 0, 0.45, 0); t.scale.set(1.35, 0.85, 0.8); body.add(t, ball(0.17, hide, 0.42, 0.72, 0), box(0.16, 0.12, 0.14, ink, 0.56, 0.68, 0), box(0.06, 0.16, 0.04, ink, 0.52, 0.55, 0));
    for (const s of [-1, 1]) { const h = mesh(new THREE.ConeGeometry(0.045, 0.24, 8), ink, 0.36, 0.95, s * 0.09); h.rotation.z = 0.6; body.add(h); body.add(box(0.1, 0.05, 0.2, ink, 0.36, 0.78, s * 0.2)); }
    const legs = [[0.22, 0.14], [0.22, -0.14], [-0.22, 0.14], [-0.22, -0.14]].map(([x, z]) => { const l = box(0.08, 0.34, 0.08, ink, x, 0.17, z); body.add(l); return l; });
    o.add(body); let px = m.px;
    anim.push((t) => { o.position.set(m.px, m.py, m.pz); const d = m.px - px; px = m.px; if (Math.abs(d) > 1e-4) body.rotation.y = d > 0 ? 0 : Math.PI; legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 8 + i * 1.7) * 0.35; }); });
  } else if (m.skin === 'rock') {
    const r = mesh(new THREE.DodecahedronGeometry(m.r * 1.15, 1), mat('moon'), 0, 0.3, 0); r.scale.y = 0.8; o.add(r); anim.push(follow);
  } else if (m.skin === 'crate') {
    const gold = std('#e8b64a', { metalness: 0.8, roughness: 0.3, emissive: lin('#5a3c08') }), q = new THREE.Group();
    q.add(box(0.56, 0.56, 0.56, gold, 0, 0, 0), box(0.6, 0.1, 0.6, std('#f4f6fa'), 0, 0, 0), box(0.1, 0.6, 0.6, std('#f4f6fa'), 0, 0, 0)); o.add(q);
    anim.push((t) => { o.position.set(m.px, m.py, m.pz); q.position.y = 0.45 + Math.sin(t * 1.7) * 0.06; q.rotation.set(t * 0.5, t * 0.7, 0); });
  } else if (m.skin === 'antenna') {
    const metal = std('#f0e6d2', { metalness: 0.5, roughness: 0.35 }), orange = std('#e8702a'), arm = [B(m.len * 2, 0.12, 0.16, 0, 0, 0)];
    for (let x = -m.len + 0.3; x < m.len; x += 0.42) arm.push(B(0.05, 0.34, 0.05, x, 0.08, 0));
    o.add(merged(arm, metal), cyl(0.2, 0.28, 0.62, orange, 0, 0.03, 0));
    for (const s of [-1, 1]) { const d = mesh(new THREE.SphereGeometry(0.34, 18, 8, 0, TAU, 0, 1.1), std('#2f9a92', { side: THREE.DoubleSide, metalness: 0.4 }), s * m.len, 0.34, 0); d.rotation.z = Math.PI + s * 0.7; o.add(d); }
    anim.push(() => { o.position.set(m.x, m.y + 0.3, m.z); o.rotation.y = m.yaw; });
  } else if (m.skin === 'globe') {
    const map = planet(31, '#2f8a8c', ['#f0a250', '#e8c078', '#d97a35'], '#ffffff55'), skin = std('#ffffff', { map, roughness: 0.4 }), brass = std('#e8a040', { metalness: 0.8, roughness: 0.28 }), turn = new THREE.Group();
    const top = mesh(new THREE.CircleGeometry(m.r, 56), std('#ffffff', { map, roughness: 0.5 }), 0, 0.004, 0); top.rotation.x = -Math.PI / 2;
    const half = mesh(new THREE.SphereGeometry(m.r, 48, 20, 0, TAU, Math.PI / 2, Math.PI / 2), skin); half.scale.y = 0.85;
    turn.add(top, half);
    for (let i = 0; i < 3; i++) { const q = mesh(new THREE.TorusGeometry(m.r * (0.32 + i * 0.3), 0.025, 6, 64), brass, 0, 0.012, 0); q.rotation.x = Math.PI / 2; turn.add(q); }
    for (let i = 0; i < 6; i++) { const s = box(m.r * 1.9, 0.014, 0.03, brass, 0, 0.012, 0); s.rotation.y = i * Math.PI / 6; turn.add(s); }
    const rim = mesh(new THREE.TorusGeometry(m.r + 0.06, 0.09, 10, 72), brass, 0, -0.02, 0); rim.rotation.x = Math.PI / 2;
    o.add(turn, rim);
    // 回る人工衛星。鳴るたびに輪が広がる
    const sat = new THREE.Group(), chrome = std('#f4f4f0', { metalness: 0.9, roughness: 0.15, emissive: lin('#555048') });
    sat.add(ball(0.26, chrome, 0, 0, 0)); for (const [a, b] of [[0.5, 0.4], [0.5, -0.4], [-0.5, 0.4], [-0.5, -0.4]]) { const r = cyl(0.012, 0.012, 1.1, chrome, -0.45, a * 0.5, b * 0.5, 5); r.rotation.set(b, 0, Math.PI / 2 - a); sat.add(r); }
    const wave = fx(new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), basic(lin('#ffd9a0').multiplyScalar(2), { transparent: true, side: THREE.DoubleSide, depthWrite: false }))); wave.rotation.x = -Math.PI / 2; sat.add(wave); o.add(sat);
    anim.push((t) => { o.position.set(m.x, m.y, m.z); turn.rotation.y = m.yaw; const a = t * 0.9; sat.position.set(Math.cos(a) * (m.r + 1.1), 1.5 + Math.sin(a * 2) * 0.4, Math.sin(a) * (m.r + 1.1)); sat.rotation.y = -a; const k = t * 0.72 % 1; wave.scale.setScalar(0.3 + k * 1.6); wave.material.opacity = (1 - k) * 0.8; });
  } else return null;
  return o;
}

// ---- 景色 ----
// 1926 畑。木の枠から小さな液体燃料ロケットが上がる
function farm(add, anim, r) {
  const g = new THREE.Group(), ink = std('#3a332b', { roughness: 0.9 }), wood = std('#7a6248', { roughness: 0.9 }), pale = std('#d9d2c2', { roughness: 0.8 });
  const land = soil().clone(); land.needsUpdate = true; land.repeat.set(9, 9);
  const f = mesh(new THREE.PlaneGeometry(44, 36), std('#c9c2b2', { map: land, roughness: 1 }), 48, 0.4, 52, false); f.rotation.x = -Math.PI / 2; g.add(f);
  const tufts = [], posts = [], trunks = [], leaves = [];
  for (let i = 0; i < 420; i++) tufts.push(C(0, 0.07 + r() * 0.08, 0.2 + r() * 0.35, 4, 28 + r() * 40, 0.55, 36 + r() * 32));
  g.add(merged(tufts, std('#8a8466'), false));
  for (let i = 0; i < 26; i++) { const x = 29 + i * 1.15; posts.push(B(0.14, 0.9, 0.14, x, 0.85, 59.5), B(1.15, 0.1, 0.08, x + 0.57, 1.1, 59.5)); }
  g.add(merged(posts, wood));
  for (const [x, z, s] of [[31, 55, 1.3], [33.5, 58, 1], [52, 45, 1.4], [55, 49, 1], [46, 43.5, 1.1], [29.5, 50, 0.9]]) { trunks.push(C(0.14 * s, 0.22 * s, 1.6 * s, 7, x, 0.4 + 0.8 * s, z)); for (let k = 0; k < 6; k++) leaves.push(put(new THREE.IcosahedronGeometry((0.5 + r() * 0.4) * s, 1), x + (r() - 0.5) * s, 0.4 + (1.8 + r() * 0.8) * s, z + (r() - 0.5) * s)); }
  g.add(merged(trunks, ink), merged(leaves, std('#565c48', { flatShading: true })));
  // 納屋と風車
  g.add(box(3, 2.2, 2.4, wood, 49.5, 1.5, 46.5)); const roof = mesh(new THREE.ConeGeometry(2.35, 1.3, 4), ink, 49.5, 3.25, 46.5); roof.rotation.y = Math.PI / 4; g.add(roof, box(0.7, 1.2, 0.1, pale, 49.5, 1, 47.75));
  const legs = []; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) legs.push(B(0.09, 4, 0.09, a * 0.35, 2, b * 0.35, -b * 0.13, 0, a * 0.13));
  for (const y of [1, 2.2, 3.2]) legs.push(B(1.1 - y * 0.18, 0.06, 0.06, 0, y, 0.6 - y * 0.12), B(0.06, 0.06, 1.1 - y * 0.18, 0.6 - y * 0.12, y, 0));
  const mill = merged(legs, ink); mill.position.set(30, 0.4, 45); g.add(mill);
  const blades = []; for (let i = 0; i < 9; i++) blades.push(B(0.22, 0.85, 0.03, 0, 0.62, 0).rotateZ(i / 9 * TAU));
  const rotor = merged(blades, pale); rotor.position.set(30, 4.45, 45.3); g.add(rotor);
  // 発射の枠と小さなロケット
  const X = 39.5, Z = 45.5, frame = [];
  for (const s of [-1, 1]) frame.push(B(0.08, 3, 0.08, X + s * 0.55, 1.9, Z, 0, 0, s * 0.14), B(0.08, 3, 0.08, X, 1.9, Z + s * 0.55, -s * 0.14));
  frame.push(B(0.8, 0.07, 0.07, X, 2.4, Z), B(0.07, 0.07, 0.8, X, 2.4, Z), B(2.2, 0.2, 2.2, X, 0.5, Z));
  g.add(merged(frame, pale));
  const rocket = new THREE.Group(), tin = std('#f6f3ea', { metalness: 0.6, roughness: 0.3 });
  for (const s of [-1, 1]) rocket.add(cyl(0.035, 0.035, 2.1, tin, s * 0.17, 0, 0, 8));
  rocket.add(cyl(0.14, 0.14, 0.5, tin, 0, 1.15, 0), mesh(new THREE.ConeGeometry(0.15, 0.34, 12), ink, 0, 1.58, 0), cyl(0.22, 0.22, 0.7, tin, 0, -0.75, 0), mesh(new THREE.ConeGeometry(0.22, 0.25, 12), ink, 0, -0.28, 0));
  const fire = flame(0.22, 1.4); fire.position.y = -1.1; rocket.add(fire); rocket.position.set(X, 3.4, Z); rocket.scale.setScalar(1.9); g.add(rocket);
  const puff = smokePool(110, lin('#e8e4dc'), g, anim);
  // 先に飛ぼうとして転ぶ 1 号機と、見守る 2 人
  const FX = 42, FZ = 57.8, dud = new THREE.Group();
  dud.add(cyl(0.3, 0.34, 1.1, tin, 0, 0.85, 0), mesh(new THREE.ConeGeometry(0.3, 0.5, 12), ink, 0, 1.65, 0));
  for (let i = 0; i < 3; i++) { const q = i / 3 * TAU, fin = box(0.08, 0.55, 0.36, ink, Math.sin(q) * 0.38, 0.4, Math.cos(q) * 0.38); fin.rotation.y = q; dud.add(fin); }
  dud.position.set(FX, 0.45, FZ); dud.scale.setScalar(2.6); g.add(dud, box(2.6, 0.14, 2.6, wood, FX, 0.45, FZ));
  const folk = [[45.4, 59], [39.6, 57.2]].map(([x, z]) => {
    const who = new THREE.Group(), arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 0.2, 0.82, 0); a.add(box(0.1, 0.5, 0.1, pale, 0, -0.22, 0)); who.add(a); return a; });
    who.add(cyl(0.16, 0.24, 0.62, ink, 0, 0.57, 0, 10), ball(0.19, pale, 0, 1.08, 0), cyl(0.27, 0.27, 0.05, ink, 0, 1.23, 0, 14), cyl(0.14, 0.16, 0.18, ink, 0, 1.33, 0, 12), box(0.12, 0.3, 0.12, ink, -0.1, 0.13, 0), box(0.12, 0.3, 0.12, ink, 0.1, 0.13, 0));
    who.position.set(x, 0.42, z); who.scale.setScalar(1.8); g.add(who);
    return { who, arms };
  });
  // 流れる雲
  const clouds = swarm(64, new THREE.IcosahedronGeometry(1, 2), soft('#ffffff', 0.55), g), heaps = [[33, 3.5, 40], [55, 3, 42], [44, 5, 36], [27, 6, 55]];
  let tried = null, fail = 0;
  anim.push((t, w) => {
    heaps.forEach(([x, y, z], k) => { for (let i = 0; i < 16; i++) clouds.set(k * 16 + i, x + Math.sin(t * 0.08 + k) * 2.5 + (i % 8 - 3.5) * 0.75 + Math.sin(i * 7) * 0.4, y + (i < 8 ? 0 : 0.55) + Math.sin(i * 3.1) * 0.25, z + Math.cos(i * 5.3) * 0.9, 1.15 - Math.abs(i % 8 - 3.5) * 0.16, 0.8 - Math.abs(i % 8 - 3.5) * 0.1); });
    if (tried !== null && w.t < tried) tried = null;
    if (tried === null && w.ball.x < 47) tried = w.t;
    const a = tried === null ? -1 : w.t - tried;
    // 震えて、少し跳ね、横倒しになる
    const hop = a > 1 && a < 1.9 ? Math.sin((a - 1) / 0.9 * Math.PI) * 2.2 : 0, tip = ease(1.45, 2.3, a);
    const bounce = a > 2.3 ? Math.abs(Math.sin((a - 2.3) * 11)) * Math.exp(-(a - 2.3) * 5) * 0.25 : 0;
    dud.position.set(FX + (a > 0 && a < 1 ? Math.sin(t * 70) * 0.06 : 0) + tip * 1.2, 0.45 + hop + tip * 0.65 + bounce, FZ);
    dud.rotation.z = -tip * 1.52;
    if (a > 0 && a < 3.4 && t > fail) { fail = t + 0.07; const q = t * 31 % TAU; puff(dud.position.x + tip, a < 1.9 ? 0.8 + hop : 1.6, FZ, Math.cos(q) * 1.1, a < 2.3 ? 0.2 : 1.1, Math.sin(q) * 1.1, a < 1 ? 0.45 : 0.75, 1.5); }
    // 飛べば両手を上げて跳ね、転べば頭を抱える
    const won = go !== null && w.t - go > 0.8, lost = !won && a > 1.8;
    folk.forEach(({ who, arms }, i) => {
      who.position.y = 0.42 + (won ? Math.abs(Math.sin(t * 9 + i * 2)) * 0.45 : 0);
      arms.forEach((arm, k) => { arm.rotation.z = (k ? 1 : -1) * (won ? 2.7 + Math.sin(t * 12 + i) * 0.3 : lost ? 0 : 0.15); });
      who.rotation.x = lost ? 0.4 : 0;
    });
  });
  let go = null, next = 0;
  anim.push((t, w) => {
    const b = w.ball; rotor.rotation.z = t * 1.6;
    if (go !== null && w.t < go) go = null;
    if (go === null && Math.hypot(b.x - X, b.z - Z) < 7) go = w.t;
    const a = go === null ? -1 : w.t - go, up = Math.max(0, a - 0.8);
    rocket.position.set(X + up * up * 0.08, 3.4 + up * up * 0.9, Z); rocket.rotation.z = -Math.min(0.5, up * 0.12); rocket.visible = up < 5.5; fire.visible = a > 0.3; fire.scale.y = 1 + 0.3 * Math.sin(t * 40);
    if (a > 0 && a < 6 && t > next) { next = t + 0.05; const q = t * 29 % TAU, low = a < 1.3; puff(rocket.position.x, low ? 0.8 : rocket.position.y - 3, Z, Math.cos(q) * (low ? 2.4 : 0.3), low ? 0.3 : -0.6, Math.sin(q) * (low ? 2.4 : 0.3), low ? 0.55 : 0.34, 2.2); }
  });
  add(g); return g;
}

// 1957 屋上の管制室
function radio(add, anim, r) {
  const g = new THREE.Group(), teal = std('#1f6f74', { roughness: 0.6 }), cream = std('#f2dfb8'), orange = std('#e0672a', { emissive: lin('#3a1400') }), dark = std('#173b44');
  const wall = windows(41, '#245d66', '#ffcf7a', '#12343c'); wall.repeat.set(3, 3);
  g.add(box(7.9, 11, 7.9, std('#ffffff', { map: wall, emissive: '#ffffff', emissiveMap: wall, emissiveIntensity: 0.25 }), 23, -1.2, 43));
  // 屋上の床の模様
  const deco = tex(43, 512, (q, s, k) => { q.fillStyle = '#e9c58c'; q.fillRect(0, 0, s, s); specks(q, s, k, 900, ['#b98a52', '#fbe2b4'], 0.6, 2.4); q.strokeStyle = '#1f6f74'; q.lineWidth = 9; for (let i = 1; i < 6; i++) { q.beginPath(); q.arc(s * 0.62, s * 0.56, i * 46, 0, TAU); q.stroke(); } q.strokeStyle = '#e0672a'; q.lineWidth = 16; q.strokeRect(14, 14, s - 28, s - 28); for (let i = 0; i < 12; i++) { q.beginPath(); q.moveTo(s * 0.62, s * 0.56); q.lineTo(s * 0.62 + Math.cos(i * TAU / 12) * 300, s * 0.56 + Math.sin(i * TAU / 12) * 300); q.lineWidth = 3; q.stroke(); } });
  const floor = mesh(new THREE.PlaneGeometry(7.9, 7.9), std('#ffffff', { map: deco, polygonOffset: true, polygonOffsetFactor: -3 }), 23, 4.506, 43, false); floor.rotation.x = -Math.PI / 2; g.add(floor);
  // 管制卓。丸い画面と点滅する灯
  const green = basic(lin('#7dffc0').multiplyScalar(1.5)), desks = [], knobs = [], lamps = [[], []];
  for (let i = 0; i < 5; i++) { const x = 19.9 + i * 1.5; desks.push(B(1.25, 0.75, 0.6, x, 4.9, 47.55), B(1.25, 0.6, 0.18, x, 5.55, 47.75, -0.25)); knobs.push(C(0.2, 0.2, 0.04, 18, x - 0.25, 5.6, 47.62, Math.PI / 2 - 0.25)); for (let k = 0; k < 4; k++) lamps[(i + k) % 2].push(B(0.09, 0.06, 0.09, x + 0.1 + k * 0.13, 5.3, 47.3)); }
  g.add(merged(desks, teal), merged(knobs, green, false));
  const blink = lamps.map((l, i) => { const m = basic(lin(i ? '#ffcf4a' : '#ff5a3a')); g.add(merged(l, m, false)); return m; });
  // 大きな皿のアンテナと鉄塔
  const dish = new THREE.Group(); dish.add(mesh(new THREE.SphereGeometry(2.1, 36, 10, 0, TAU, Math.PI - 0.85, 0.85), std('#f2dfb8', { side: THREE.DoubleSide, roughness: 0.4 }), 0, 1.75, 0), cyl(0.04, 0.04, 1.7, dark, 0, 0.5, 0, 6), ball(0.14, orange, 0, 1.35, 0));
  dish.position.set(14.5, 4.2, 44); g.add(dish, cyl(0.2, 0.5, 11.4, dark, 14.5, -1.5, 44, 6));
  const mast = []; for (let y = 0; y < 14; y += 0.9) for (const s of [-1, 1]) mast.push(B(0.06, 1.2, 0.06, 17.2 + s * (0.55 - y * 0.03), y - 6, 49.5), B(0.04, 1.2, 0.04, 17.2, y - 6, 49.5, 0, 0, s * 0.7));
  g.add(merged(mast, orange));
  const beacon = ball(0.16, basic(lin('#ff5a3a').multiplyScalar(3)), 17.2, 8, 49.5); g.add(beacon);
  // まわりの町
  const town = windows(44, '#c4763f', '#fff0c0', '#5a3a2a'), town2 = windows(45, '#2b7b80', '#ffd58a', '#153c44'), a = [], b2 = [];
  for (let i = 0; i < 46; i++) { const x = 6 + r() * 34, z = 31 + r() * 30; if (x > 17 && x < 32 && z > 31 && z < 50) continue; const h = 2 + r() * 6; (i % 2 ? a : b2).push(B(1.6 + r() * 1.6, h, 1.6 + r() * 1.6, x, GROUND + h / 2, z)); }
  g.add(merged(a, std('#ffffff', { map: town, emissive: '#ffffff', emissiveMap: town, emissiveIntensity: 0.18 })), merged(b2, std('#ffffff', { map: town2, emissive: '#ffffff', emissiveMap: town2, emissiveIntensity: 0.18 })));
  const street = tiles(46, '#2b4a52', '#e0a050', ['#1c353c', '#3d6670'], 3); street.repeat.set(10, 10);
  const q = mesh(new THREE.PlaneGeometry(40, 34), std('#ffffff', { map: street }), 17, GROUND, 45, false); q.rotation.x = -Math.PI / 2; g.add(q);
  for (const [x, z, h] of [[29, 40, 5.5], [15, 37, 4]]) { g.add(cyl(0.05, 0.05, h, cream, x, 4.5 - h / 2, z, 6), ball(0.2, orange, x, 4.6, z)); }
  anim.push((t) => { dish.rotation.set(0.55, t * 0.35, 0); blink[0].color.copy(lin('#ff5a3a')).multiplyScalar(t * 2 % 1 < 0.5 ? 2.5 : 0.3); blink[1].color.copy(lin('#ffcf4a')).multiplyScalar(t * 2 % 1 < 0.5 ? 0.3 : 2.5); beacon.visible = t % 1.4 < 0.7; });
  add(g); return g;
}

// 1960 年代の発射台
function pad(add, anim) {
  const g = new THREE.Group(), red = std('#e5483a', { roughness: 0.45 }), white = std('#f6f7fb', { roughness: 0.3 }), gray = std('#7b8494', { metalness: 0.4 }), yellow = std('#ffc933', { emissive: lin('#3a2a00') });
  const deck = tex(51, 1024, (q, s, k) => {
    q.fillStyle = '#b9bfc9'; q.fillRect(0, 0, s, s); specks(q, s, k, 3000, ['#8e96a3', '#d8dde5'], 0.8, 3);
    q.strokeStyle = '#7b8494'; q.lineWidth = 4; for (let i = 0; i <= 11; i++) { q.beginPath(); q.moveTo(0, i * s / 11); q.lineTo(s, i * s / 11); q.stroke(); }
    const x = s / 2, y = s * 0.77; for (let i = 0; i < 32; i++) { q.fillStyle = i % 2 ? '#20242c' : '#ffc933'; q.beginPath(); q.arc(x, y, 205, i * TAU / 32, (i + 1) * TAU / 32); q.arc(x, y, 160, (i + 1) * TAU / 32, i * TAU / 32, true); q.fill(); }
    q.fillStyle = '#2c313c'; q.beginPath(); q.arc(x, y, 150, 0, TAU); q.fill(); q.strokeStyle = '#ff8a3a'; q.lineWidth = 9; for (let i = -130; i <= 130; i += 37) { const w = Math.sqrt(150 * 150 - i * i); q.beginPath(); q.moveTo(x - w, y + i); q.lineTo(x + w, y + i); q.stroke(); }
    q.fillStyle = '#e5483a'; for (let i = 0; i < 6; i++) { const yy = 40 + i * 80; q.beginPath(); q.moveTo(s * 0.5, yy + 46); q.lineTo(s * 0.62, yy); q.lineTo(s * 0.62, yy + 24); q.lineTo(s * 0.5, yy + 70); q.lineTo(s * 0.38, yy + 24); q.lineTo(s * 0.38, yy); q.fill(); }
  });
  const top = mesh(new THREE.PlaneGeometry(4.92, 10.92), std('#ffffff', { map: deck, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -3 }), 21.5, 4.506, 27.5, false); top.rotation.x = -Math.PI / 2; g.add(top);
  const legs = []; for (let z = 22.5; z <= 33; z += 2.5) for (const x of [19.4, 23.6]) legs.push(B(0.3, 11.4, 0.3, x, -1.4, z)); for (let z = 22.5; z < 32; z += 2.5) for (const x of [19.4, 23.6]) for (let y = -5; y < 3; y += 2.6) legs.push(B(0.08, 3.6, 0.08, x, y + 1.3, z + 1.25, 0.77));
  g.add(merged(legs, red));
  // 段を重ねた白いロケットと、赤い支え塔
  const X = 27, Z = 24; g.add(cyl(1.25, 1.25, 6.4, white, X, 1.2, Z, 36), cyl(0.85, 1.25, 1, gray, X, 4.9, Z, 36), cyl(0.85, 0.85, 3.6, white, X, 7.2, Z, 30), cyl(0.5, 0.85, 0.8, gray, X, 9.4, Z), cyl(0.5, 0.5, 1.6, white, X, 10.6, Z), mesh(new THREE.ConeGeometry(0.5, 1.3, 24), white, X, 12, Z), cyl(0.05, 0.05, 1.4, red, X, 13.3, Z, 6));
  const stripes = []; for (const [y, q] of [[-0.5, 1.27], [3.2, 1.27], [6.2, 0.87], [8.6, 0.87]]) stripes.push(C(q, q, 0.34, 36, X, y, Z)); g.add(merged(stripes, std('#20242c')));
  const fins = []; for (let i = 0; i < 4; i++) fins.push(B(1.1, 1.8, 0.12, 1.55, -1.3, 0).rotateY(i * Math.PI / 2 + Math.PI / 4).translate(X, 0, Z)); g.add(merged(fins, red));
  const tower = []; for (let y = -7; y < 12; y += 1.3) { for (const [a, b] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) tower.push(B(0.14, 1.3, 0.14, X - 2.8 + a, y + 0.65, Z + b)); tower.push(B(1.5, 0.1, 0.1, X - 2.8, y, Z + 0.7), B(0.1, 0.1, 1.5, X - 2.1, y, Z), B(0.07, 1.9, 0.07, X - 2.8, y + 0.65, Z + 0.7, 0, 0, 0.83)); }
  for (const y of [2.6, 7.4]) tower.push(B(1.6, 0.22, 0.5, X - 1.35, y, Z)); g.add(merged(tower, red));
  // 球のタンクと管
  for (const [x, z] of [[14.5, 31], [15.5, 35], [29, 32]]) g.add(ball(1.3, white, x, 0, z, 28), cyl(0.15, 0.15, 7, gray, x, -3.5, z), mesh(new THREE.TorusGeometry(1.32, 0.07, 8, 40).rotateX(Math.PI / 2), yellow, x, 0, z));
  g.add(merged([C(0.14, 0.14, 8, 10, 18, -2, 31, 0, 0, Math.PI / 2), C(0.14, 0.14, 7, 10, 19, -2, 35, 0, 0, Math.PI / 2)], yellow));
  const ground = tiles(52, '#59636f', '#8b96a4', ['#454e59', '#6f7a88'], 4); ground.repeat.set(9, 9);
  const f = mesh(new THREE.PlaneGeometry(30, 30), std('#ffffff', { map: ground }), 22, GROUND + 0.02, 27, false); f.rotation.x = -Math.PI / 2; g.add(f);
  const lamps = []; for (let i = 0; i < 9; i++) for (const x of [18.95, 24.05]) lamps.push(put(new THREE.SphereGeometry(0.11, 8, 6), x, 4.75, 22.5 + i * 1.3));
  const lm = basic(lin('#ffd25a')); g.add(merged(lamps, lm, false));
  anim.push((t) => lm.color.copy(lin('#ffd25a')).multiplyScalar(1.6 + Math.sin(t * 5)));
  add(g); return g;
}

// 噴射の上昇気流。炎の筒と立ちのぼる煙
function blast(f, kit) {
  const g = new THREE.Group(), x = f.x + f.w / 2, z = f.z + f.d / 2, h = f.y0 - f.y1;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 v;uniform float t;void main(){float s=sin(v.x*62.8+sin(v.y*14.-t*9.)*2.)*.5+.5;float u=fract(v.y*3.-t*2.2);float k=(pow(s,3.)*.55+smoothstep(.85,1.,u)*.5)*(1.-v.y)*smoothstep(0.,.1,v.y);vec3 c=mix(vec3(1.6,.6,.15),vec3(.45,.7,1.6),smoothstep(.1,.7,v.y));gl_FragColor=vec4(c*k,1.);}' });
  const tube = fx(new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.9, h, 40, 1, true), m)); tube.position.set(x, f.y1 + h / 2, z); g.add(tube);
  const puff = smokePool(80, lin('#fff2e4'), g, kit.anim);
  let next = 0;
  kit.anim.push((t, w) => { m.uniforms.t.value = t; const near = Math.hypot(w.ball.x - x, w.ball.z - z) < 6; if (near && t > next) { next = t + 0.05; const a = t * 41 % TAU, q = 1.7 + (t * 13 % 1) * 0.6; puff(x + Math.cos(a) * q, 4.2, z + Math.sin(a) * q, Math.cos(a) * 1.6, 0.8 + (t * 7 % 1), Math.sin(a) * 1.6, 0.42, 1.8); } });
  return g;
}

// 1969 月
function moonland(add, anim, r) {
  const g = new THREE.Group(), rock = mat('moon'), gold = std('#e8b64a', { metalness: 0.85, roughness: 0.3, emissive: lin('#3a2604'), flatShading: true }), silver = std('#e8ebf2', { metalness: 0.7, roughness: 0.3 });
  const under = []; for (let i = 0; i < 80; i++) { const x = 2 + r() * 16, z = 20.6 + r() * 6, q = 0.7 + r() * 1.3; if (x > 9.8 && x < 13) continue; under.push(put(new THREE.DodecahedronGeometry(q, 0), x, 12.4 - q - r() * 1.6, z)); }
  g.add(merged(under, std('#6d7078', { map: regolith(), flatShading: true })));
  // 玉についてくる地面。向こう側を丸く切り落として地平線にし、その上に黒い空と地球を見せる。模様は世界の座標に固定
  const FLOOR = 11.15, at = { value: new THREE.Vector2(10, 23.5) };
  const floorMat = new THREE.ShaderMaterial({ uniforms: { at },
    // 面の座標は画面の世界とずれているので、玉の位置からの差で模様を固定する
    vertexShader: 'uniform vec2 at; varying vec3 w; void main(){ w = position + vec3(at.x, 0., at.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec2 at; varying vec3 w;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float holes(vec2 p, float size, float keep){ vec2 g = p / size, i = floor(g); float v = 0.;
        for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 c = i + vec2(x, y); if (h(c + 9.) > keep) continue; vec2 d = g - c - vec2(h(c), h(c + 3.)); float rad = .16 + .3 * h(c + 5.), q = length(d) / rad;
          float side = dot(normalize(d + 1e-4), vec2(.72,.69)); v += q < 1. ? side * .34 * smoothstep(.2, 1., q) - .09 : -side * .26 * exp(-(q - 1.) * (q - 1.) * 14.); }
        return v; }
      void main(){
        vec2 d = w.xz - at; float z = w.z - 23.5, u = -(d.x + z) * .707, r = (d.x - z) * .707, edge = 5.4 - r * r * .012;
        // 右の端と地平線の角は丸くつなぐ
        float rim = 4. - length(max(vec2(u - edge + 4., w.x - 15.3), 0.));
        if (rim < 0.) discard;
        float k = .3 + (nz(w.xz * .7) - .5) * .12 + (nz(w.xz * 9.) - .5) * .09 + holes(w.xz, 3.4, .5) * .7 + holes(w.xz + 13., 1.1, .45) * .45;
        vec3 c = vec3(.9,.92,1.) * max(k, .03);
        c += vec3(.55,.58,.66) * smoothstep(.35, 0., rim);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const plain = fx(new THREE.Mesh(new THREE.PlaneGeometry(56, 56).rotateX(-Math.PI / 2), floorMat)); plain.frustumCulled = false; g.add(plain);
  // 低い日が作る長い影
  const shade = basic('#000000', { transparent: true, opacity: 0.55, depthWrite: false });
  const shadow = (x, z, len, wide) => { const o = fx(new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2).translate(0.92, 0, 0), shade)); o.position.set(x, FLOOR + 0.03, z); o.rotation.y = -0.65; o.scale.set(len / 2, 1, wide / 2); return o; };
  // 着陸船の形(自作)と、観測の道具
  const L = new THREE.Group(); L.add(mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.9, 8), gold, 0, 1.3, 0), mesh(new THREE.DodecahedronGeometry(0.85, 0), silver, 0, 2.3, 0), box(0.4, 0.4, 0.1, std('#10151f', { metalness: 0.9, roughness: 0.1 }), 0.2, 2.4, 0.74), cyl(0.3, 0.5, 0.4, std('#555b66'), 0, 0.7, 0));
  const legs = []; for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2 + 0.78; legs.push(B(0.09, 1.7, 0.09, 1.3, 0.75, 0, 0, 0, 0.5).rotateY(q), C(0.28, 0.28, 0.07, 12, 1.72, 0.03, 0).rotateY(q)); }
  L.add(merged(legs, silver)); L.position.set(14.6, FLOOR, 18.2); g.add(L, shadow(14.6, 18.2, 6, 2.2));
  const dish = new THREE.Group(); dish.add(cyl(0.05, 0.05, 1.4, silver, 0, 0.7, 0, 8), mesh(new THREE.SphereGeometry(0.7, 24, 8, 0, TAU, Math.PI - 0.8, 0.8), std('#f2f4f8', { side: THREE.DoubleSide }), 0, 2.05, 0)); dish.position.set(3, FLOOR, 18.6); g.add(dish, shadow(3, 18.6, 4, 1));
  // 旗のない目印の棒
  const pole = [], red = []; for (let i = 0; i < 6; i++) (i % 2 ? red : pole).push(C(0.09, 0.09, 0.55, 8, 9.6, FLOOR + 0.28 + i * 0.55, 19.2));
  g.add(merged(pole, std('#f4f4f4', { emissive: lin('#555555') })), merged(red, std('#e8452a', { emissive: lin('#601000') })), ball(0.24, gold, 9.6, FLOOR + 3.5, 19.2), shadow(9.6, 19.2, 6.5, 0.45));
  // 月の車
  const rover = new THREE.Group(); rover.add(box(1.7, 0.22, 1, silver, 0, 0.62, 0), box(0.5, 0.45, 0.8, gold, -0.45, 0.95, 0), cyl(0.04, 0.04, 1.1, silver, 0.55, 1.25, 0.3, 6), mesh(new THREE.SphereGeometry(0.42, 16, 6, 0, TAU, 0, 0.9), std('#f2f4f8', { side: THREE.DoubleSide }), 0.55, 1.45, 0.3));
  const wheels = [-0.65, 0.65].flatMap((x) => [-0.6, 0.6].map((z) => { const q = mesh(new THREE.TorusGeometry(0.28, 0.11, 8, 16), std('#2a2d34', { roughness: 0.8 }), x, 0.38, z); rover.add(q); return q; }));
  const rs = shadow(0, 0, 3.2, 1.3); g.add(rover, rs);
  // 宇宙服の人。低い重力でゆっくり大きく跳ねて手を振る
  const man = new THREE.Group(), suit = std('#f4f6fa', { emissive: lin('#3a3c44') }), arm = new THREE.Group();
  man.add(mesh(new THREE.CapsuleGeometry(0.27, 0.34, 4, 10), suit, 0, 0.78, 0), ball(0.27, suit, 0, 1.36, 0), mesh(new THREE.SphereGeometry(0.2, 14, 10), std('#ffb52a', { metalness: 0.9, roughness: 0.15, emissive: lin('#5a3000') }), 0.1, 1.37, 0.12), box(0.3, 0.5, 0.24, suit, -0.2, 0.95, -0.2));
  for (const x of [-0.14, 0.14]) man.add(box(0.19, 0.5, 0.22, suit, x, 0.3, 0));
  arm.add(box(0.15, 0.62, 0.15, suit, 0, 0.3, 0)); arm.position.set(0.3, 0.98, 0); man.add(arm, box(0.15, 0.55, 0.15, suit, -0.36, 0.78, 0));
  const ms = shadow(12.2, 19, 2.6, 0.8); g.add(man, ms);
  const prints = []; for (let i = 0; i < 26; i++) prints.push(put(new THREE.CircleGeometry(0.21, 10).scale(1, 1.8, 1), 17.5 - i * 0.34, 13.02, 24.6 + Math.sin(i * 0.5) * 0.4 + (i % 2) * 0.35, -Math.PI / 2, 1.3));
  g.add(merged(prints, basic(lin('#2a2c34'), { transparent: true, opacity: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), false));
  anim.push((t, w) => {
    const b = w.ball;
    at.value.set(b.x, b.z); plain.position.set(b.x, FLOOR, b.z); plain.visible = b.z > 18.3 && b.y > 9.5;
    dish.rotation.y = t * 0.3;
    const x = 6.2 + Math.sin(t * 0.35) * 2.6, v = Math.cos(t * 0.35);
    rover.position.set(x, FLOOR + Math.abs(Math.sin(t * 7)) * 0.03, 18.3); rover.rotation.y = v > 0 ? 0 : Math.PI; rs.position.set(x, FLOOR + 0.03, 18.3);
    for (const q of wheels) q.rotation.z = -x * 3;
    const k = (t % 2.6) / 2.6, up = k < 0.75 ? 4 * (k / 0.75) * (1 - k / 0.75) : 0;
    man.position.set(12.2, FLOOR + up * 1.5, 19); man.rotation.y = 0.75; ms.scale.setScalar(1 - up * 0.3); arm.rotation.z = -0.35 - Math.sin(t * 5) * 0.45;
  });
  add(g); return g;
}

// 1998 からのステーションと、下の地球
function station(add, anim, r) {
  const g = new THREE.Group(), white = std('#eef1f7', { metalness: 0.35, roughness: 0.35 }), gold = std('#dfae45', { metalness: 0.85, roughness: 0.3, emissive: lin('#2a1c02') }), dark = std('#3a4152', { metalness: 0.6 });
  // 筒の区画。窓の灯り
  const win = [];
  const module = (x, y, z, len, rad, axis) => {
    const rz = axis === 'x' ? Math.PI / 2 : 0, rx = axis === 'z' ? Math.PI / 2 : 0;
    g.add(mesh(put(new THREE.CylinderGeometry(rad, rad, len, 28), 0, 0, 0, rx, 0, rz), white, x, y, z));
    const rings = []; for (let k = -len / 2; k <= len / 2 + 0.01; k += len / 4) rings.push(put(new THREE.TorusGeometry(rad + 0.03, 0.07, 6, 30), axis === 'x' ? k : 0, 0, axis === 'z' ? k : 0, 0, axis === 'x' ? Math.PI / 2 : 0));
    g.add(mesh(mergeGeometries(rings), gold, x, y, z));
    for (let k = -len / 2 + 0.7; k < len / 2; k += 1.2) win.push(put(new THREE.SphereGeometry(0.2, 10, 8), x + (axis === 'x' ? k : rad * 0.74), y + rad * 0.7, z + (axis === 'z' ? k : rad * 0.74)));
  };
  module(1.6, 12, 7.5, 9, 1.15, 'z'); module(12, 11.6, 4.5, 6, 1.05, 'x'); module(6.5, 10.9, 7.5, 8, 1.3, 'z'); module(-1.8, 11.8, 9, 5, 0.85, 'x');
  g.add(merged(win, basic(lin('#ffe6a0').multiplyScalar(2)), false));
  // 大きな太陽電池の翼
  const sun = mat('solar'), wings = [];
  for (const [x, z] of [[-7, 4], [-7, 14], [17, 0], [17, 8]]) {
    const w = new THREE.Group(); const p = mesh(new THREE.BoxGeometry(7.5, 0.06, 2.6, 1, 1, 1), sun); const t = p.geometry.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * 3, t.getY(i));
    sun.map.wrapS = sun.map.wrapT = THREE.RepeatWrapping;
    w.add(p, box(7.7, 0.12, 0.12, gold, 0, 0, 0)); w.position.set(x, 10.5, z); g.add(w); wings.push(w);
  }
  g.add(merged([B(30, 0.3, 0.3, 5, 10.3, 4), B(14, 0.3, 0.3, 4, 10.3, 9)].flatMap((q) => q), dark));
  // 無重力の透明な管。縁だけ光るガラスと輪の骨組み、玉の通るらせんの灯
  const glass = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 n, e; varying vec2 q; void main(){ q = uv; n = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); e = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec3 n, e; varying vec2 q; void main(){ float rim = pow(1. - abs(dot(normalize(n), normalize(e))), 2.2); float line = step(.94, fract(q.x * 12.)); gl_FragColor = vec4(mix(vec3(.25,.6,1.), vec3(1.), rim), .05 + rim * .55 + line * .1); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' });
  const tube = fx(new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.75, 9, 48, 1, true).rotateX(Math.PI / 2), glass)); tube.position.set(6.5, 14.5, 7.5); g.add(tube);
  const ribs = []; for (const z of [3, 5.25, 7.5, 9.75, 12]) ribs.push(put(new THREE.TorusGeometry(2.78, z === 3 || z === 12 ? 0.22 : 0.09, 8, 56), 6.5, 14.5, z));
  g.add(merged(ribs, white));
  const coil = []; for (let i = 0; i <= 72; i++) { const z = 10.8 - 7.2 * i / 72, a = -Math.PI / 2 + i / 72 * TAU; coil.push(V3(6 + 2.25 * Math.cos(a), 14.55 + 1.7 * Math.sin(a), z)); }
  const beads = coil.filter((_, i) => i % 3 === 0).map((p) => put(new THREE.SphereGeometry(0.11, 8, 6), p.x, p.y, p.z));
  const cm = basic(lin('#6fe0ff').multiplyScalar(2.4)); g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 120, 0.035, 6), cm, 0, 0, 0, false), merged(beads, cm, false));
  // 漂う物。水の玉、紙、工具
  const things = [];
  const water = new THREE.MeshPhysicalMaterial({ color: '#8fd4ff', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.7, emissive: lin('#1a5a8a') });
  for (let i = 0; i < 22; i++) {
    const q = i % 3 === 0 ? ball(0.1 + r() * 0.16, water, 0, 0, 0) : i % 3 === 1 ? box(0.24, 0.02, 0.32, std('#fdfdf6'), 0, 0, 0) : cyl(0.05, 0.05, 0.5, i % 2 ? gold : std('#ff7a5a'), 0, 0, 0, 8);
    q.userData = { x: 2.6 + r() * 8, y: 13.6 + r() * 2.4, z: 3 + r() * 9, p: r() * 9 }; q.castShadow = false; g.add(q); things.push(q);
  }
  const tail = []; for (let i = 0; i < 9; i++) tail.push(C(0.05, 0.05, 1.2, 6, 3.4 + i * 0.8, 11.9, -1.9, 0, 0, Math.PI / 2));
  g.add(merged(tail, dark));
  anim.push((t) => {
    for (const q of things) { const u = q.userData; q.position.set(u.x + Math.sin(t * 0.3 + u.p) * 0.6, u.y + Math.sin(t * 0.5 + u.p * 2) * 0.35, u.z + Math.cos(t * 0.27 + u.p) * 0.6); q.rotation.set(t * 0.4 + u.p, t * 0.3, u.p); }
    wings.forEach((w, i) => { w.rotation.x = 0.35 + Math.sin(t * 0.2 + i) * 0.15; });
  });
  add(g); return g;
}

// 岬の海岸線。向き a の陸の半径。手前左 (a = 0.65) は入り江
const coast = (a) => 24 + 5 * Math.sin(3 * a + 1) + 2.5 * Math.sin(7 * a) - 20 * Math.exp(-(((a - 0.65) / 0.42) ** 2));
const landX = (a, q) => (q < coast(a > Math.PI ? a - TAU : a) - 0.6 ? Infinity : -Infinity);

function shoreline(X, Z) {
  const uniforms = { time: { value: 0 }, fire: { value: 0 }, at: { value: new THREE.Vector2(X, Z) } };
  const m = new THREE.ShaderMaterial({ transparent: true, uniforms,
    vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `varying vec3 w; uniform float time, fire; uniform vec2 at;
float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){
  vec2 p=w.xz-at; float r=length(p), a=atan(p.y,p.x), k=(a-.65)/.42;
  float edge=24.+5.*sin(3.*a+1.)+2.5*sin(7.*a)-20.*exp(-k*k);
  float d=r-edge+(n(p*.45)-.5)*2.;
  // 海。夕日の色の筋、左奥へ伸びる日の道
  float wave=n(vec2(p.x*1.4-time*.5,p.y*.45))*.6+n(vec2(p.x*3.1+time*.8,p.y*1.1))*.4;
  vec3 sea=mix(vec3(.11,.035,.13),vec3(.34,.09,.17),smoothstep(10.,80.,r));
  sea+=vec3(.55,.2,.09)*smoothstep(.62,.82,wave)*(.35+.65*smoothstep(15.,70.,r));
  float path=exp(-pow((p.y-6.+p.x*.3)/(5.-p.x*.09),2.))*step(p.x,-12.);
  sea+=vec3(1.5,.75,.25)*path*smoothstep(.45,.75,wave);
  // 岸の灯りが水に落ちる筋
  float col=floor(p.y*1.1);
  sea+=vec3(1.,.55,.2)*step(.72,h(vec2(col,3.)))*exp(-max(d,0.)*.3)*smoothstep(.35,.7,wave)*smoothstep(.45,.1,abs(fract(p.y*1.1)-.5));
  // 炎の映り込み。塔の足元から手前の入り江へゆれて伸びる
  vec2 dir=vec2(.82,.57); float along=dot(p,dir), side=dot(p,vec2(-dir.y,dir.x))+sin(along*2.2-time*7.)*.35;
  float beam=exp(-pow(side/(1.1+along*.07),2.))*smoothstep(3.,6.,along)*exp(-max(along-6.,0.)*.075);
  sea+=vec3(2.6,1.,.25)*beam*fire*(.3+.9*smoothstep(.35,.7,wave));
  // 陸。草地、道、発射場の舗装
  vec3 land=mix(vec3(.03,.028,.035),vec3(.085,.055,.045),n(p*.35)*.7+n(p*1.7)*.3);
  float road=min(abs(p.y-6.*sin(p.x*.09)-1.)+step(-7.,p.x)*99., abs(r-17.));
  land=mix(land,vec3(.14,.11,.12),smoothstep(1.,.8,road));
  float lamps=smoothstep(.22,.08,length(vec2(fract(a*17./2.)-.5,(abs(r-17.)-1.1)*.6)));
  land+=vec3(2.,1.1,.4)*lamps;
  float apron=smoothstep(10.6,10.,r);
  vec3 slab=vec3(.13,.1,.12)*(.85+.3*n(p*.8))*(1.-.35*step(.96,fract(r*.55)))*(1.-.3*step(.97,fract(a*12./6.2832)));
  land=mix(land,slab,apron);
  land+=vec3(1.3,.5,.12)*fire*exp(-r*r/130.);
  vec3 c=mix(land,sea,smoothstep(-.15,.15,d));
  c+=vec3(.9,.55,.4)*smoothstep(.45,.0,abs(d-.3))*(.25+.2*sin(time*2.+p.x+p.y));
  // 遠くは夕もやに変わり、空へ消える
  c=mix(c,vec3(.75,.27,.14),smoothstep(45.,100.,r));
  gl_FragColor=vec4(c,1.-smoothstep(80.,125.,r));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const o = fx(new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), m)); o.position.set(X, GROUND + 0.04, Z); o.renderOrder = -20;
  return { mesh: o, uniforms };
}

// 基地のタンクと建物、対岸の丘
function harbor(X, Z) {
  const g = new THREE.Group(), r = rng(88), white = std('#d9d2cc', { metalness: 0.3, roughness: 0.4 }), wall = std('#453a52'), hill = basic('#2a1234'), tanks = [], legs = [], blocks = [], lights = [], hills = [];
  const on = (dx, dz) => [X + dx, Z + dz];
  for (const [dx, dz, q] of [[-15, -8, 1.9], [-18, -3, 1.6], [-12, -13, 1.5]]) { const [x, z] = on(dx, dz); tanks.push(put(new THREE.SphereGeometry(q, 18, 12), x, GROUND + q + 0.7, z)); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) legs.push(B(0.22, q + 0.7, 0.22, x + a * q * 0.6, GROUND + (q + 0.7) / 2, z + b * q * 0.6)); }
  for (const [dx, dz] of [[-14, 7], [-14, 10], [-17, 8.5]]) { const [x, z] = on(dx, dz); tanks.push(C(1.1, 1.1, 3.6, 18, x, GROUND + 1.8, z)); tanks.push(put(new THREE.SphereGeometry(1.1, 18, 8, 0, TAU, 0, Math.PI / 2), x, GROUND + 3.6, z)); }
  for (const [dx, dz, wd, ht, dp] of [[-9, 14, 4, 2.2, 3], [-4, -16, 5, 3, 3.5], [3, -18, 3, 1.6, 3], [-19, 2, 2.5, 4.4, 2.5]]) {
    const [x, z] = on(dx, dz); blocks.push(B(wd, ht, dp, x, GROUND + ht / 2, z));
    for (let y = 0.6; y < ht; y += 0.8) for (let k = -dp / 2 + 0.4; k < dp / 2; k += 0.7) if (r() < 0.6) lights.push(B(0.06, 0.28, 0.32, x + wd / 2 + 0.03, GROUND + y, z + k));
  }
  // 入り江の向こうに低い丘を並べて水平線を切る
  for (let i = 0; i < 14; i++) {
    const a = 1.75 + i * 0.2 + r() * 0.1, q = 58 + r() * 20, x = X + Math.cos(a) * q, z = Z + Math.sin(a) * q, wd = 6 + r() * 9, ht = 1.5 + r() * 4;
    hills.push(put(new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, Math.PI / 2).scale(wd, ht, wd), x, GROUND, z));
    for (let k = 0; k < 9; k++) { const s = r() * 2 - 1; lights.push(B(0.3, 0.22, 0.3, x + wd * Math.sqrt(1 - s * s) * 0.98, GROUND + 0.3 + r() * 0.5, z + s * wd)); }
  }
  g.add(merged(tanks, white), merged(legs, wall), merged(blocks, wall), merged(hills, hill, false), merged(lights, basic(lin('#ffc25a').multiplyScalar(2.2)), false));
  return g;
}

// 2024 塔と 2 本の腕
const ARM = 5.25;
function catcher(add, anim, world) {
  const g = new THREE.Group(), steel = std('#c4604a', { metalness: 0.45, roughness: 0.4, emissive: lin('#3a1008') }), orange = std('#ff8a2a', { emissive: lin('#5a2400'), roughness: 0.4 }), dark = std('#2b303c', { metalness: 0.5 });
  const TX = 0.6, TZ = -7.4, X = 6, Z = -2.95, H = 1.6, lattice = [];
  for (let y = GROUND; y < 18; y += 2) {
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) lattice.push(B(0.42, 2, 0.42, TX + a * H, y + 1, TZ + b * H));
    for (const s of [-1, 1]) lattice.push(B(2 * H, 0.2, 0.2, TX, y, TZ + s * H), B(0.2, 0.2, 2 * H, TX + s * H, y, TZ), B(0.14, 3.75, 0.14, TX, y + 1, TZ + s * H, 0, 0, s * 1.01), B(0.14, 3.75, 0.14, TX + s * H, y + 1, TZ, s * 1.01));
  }
  g.add(merged(lattice, steel), box(4.2, 0.8, 4.2, dark, TX, 19.4, TZ), cyl(0.1, 0.1, 4, steel, TX, 21.8, TZ, 6));
  const beacons = []; for (let y = GROUND + 3; y < 20; y += 4) for (const [a, b] of [[1, 1], [1, -1], [-1, 1]]) beacons.push(put(new THREE.SphereGeometry(0.17, 8, 6), TX + a * (H + 0.25), y, TZ + b * (H + 0.25)));
  const bm = basic(lin('#ff5a3a')); g.add(merged(beacons, bm, false));
  // 腕は塔の台車を軸に、左右からロケットをはさむ
  const dx = X - TX, dz = Z - TZ, L = Math.hypot(dx, dz), aim = Math.atan2(-dz, dx), OUT = 1.9;
  const carriage = new THREE.Group(); carriage.position.set(TX + dx / L * OUT, ARM, TZ + dz / L * OUT); g.add(carriage);
  carriage.add(box(4, 2.4, 4, dark, -OUT * dx / L, 0, -OUT * dz / L));
  const arms = [-1, 1].map((s) => {
    const pivot = new THREE.Group(), len = L - OUT + 3.8, parts = [], glow = [];
    pivot.position.set(-dz / L * 2.72 * s, 0, dx / L * 2.72 * s);
    for (const y of [-0.55, 0.3]) parts.push(B(len, 0.34, 0.66, len / 2 - 0.6, y, 0));
    for (let x = -0.4; x < len - 0.8; x += 0.95) parts.push(B(0.2, 1, 0.44, x, -0.12, 0), B(0.16, 1.2, 0.3, x + 0.47, -0.12, 0, 0, 0, 0.9));
    for (let x = 0.2; x < len - 0.7; x += 0.72) glow.push(B(0.3, 0.13, 0.36, x, 0.54, 0));
    const lamp = basic(lin('#ffe08a').multiplyScalar(2));
    pivot.add(merged(parts, orange), merged(glow, lamp, false)); pivot.scale.y = 1.35; carriage.add(pivot);
    return { pivot, s, lamp };
  });
  // 入り江の岬。地面と海を 1 枚で描き、遠くは空に溶かして板の縁を消す
  const shore = shoreline(X, Z); g.add(shore.mesh);
  g.add(cyl(3.4, 3.9, 0.8, dark, X, GROUND + 0.4, Z, 40), mesh(new THREE.TorusGeometry(3.5, 0.1, 8, 60).rotateX(Math.PI / 2), orange, X, GROUND + 0.82, Z));
  const ring = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; ring.push(put(new THREE.SphereGeometry(0.18, 8, 6), X + Math.cos(a) * 5.6, GROUND + 0.25, Z + Math.sin(a) * 5.6)); }
  const rm = basic(lin('#8fd8ff')); g.add(merged(ring, rm, false));
  // 炎が地面に落とす光の輪
  const spot = tex(63, 256, (q, s) => { const o = q.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2); o.addColorStop(0, '#fff2c0'); o.addColorStop(0.3, '#ff8a2a'); o.addColorStop(1, '#000000'); q.fillStyle = o; q.fillRect(0, 0, s, s); });
  const glow = fx(new THREE.Mesh(new THREE.CircleGeometry(11, 48).rotateX(-Math.PI / 2), basic('#ffffff', { map: spot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); glow.position.set(X, GROUND + 0.86, Z); g.add(glow);
  // 見上げる灯の光の柱
  const beams = [[-6, 9], [15, 5], [13, -15]].map(([x, z]) => { const c = fx(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.15, 19, 20, 1, true).translate(0, 9.5, 0), basic(lin('#bcd6ff'), { transparent: true, opacity: 0.035, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))); c.position.set(x, GROUND, z); c.userData.to = V3(X - x, 11, Z - z).normalize(); g.add(c, box(0.8, 0.6, 0.8, dark, x, GROUND + 0.3, z)); return c; });
  // 見物の人。受け止めると両手を上げて跳ねる
  const r = rng(77), person = mergeGeometries([C(0.14, 0.2, 0.56, 7, 0, 0.3, 0), put(new THREE.SphereGeometry(0.15, 8, 6), 0, 0.74, 0), B(0.07, 0.42, 0.07, -0.22, 0.68, 0, 0, 0, 0.5), B(0.07, 0.42, 0.07, 0.22, 0.68, 0, 0, 0, -0.5)].map((q) => (q.index ? q.toNonIndexed() : q)));
  const crowd = swarm(260, person, basic('#ffffff'), g), folk = [];
  for (let i = 0; i < 260; i++) { const a = Math.PI * (0.42 + r() * 1.5), q = 6.6 + r() * r() * 9; folk.push([X + Math.cos(a) * q, Z + Math.sin(a) * q, r() * 9, 0.75 + r() * 0.35]); crowd.m.setColorAt(i, lin(['#ffd9a8', '#ff8a5a', '#8fd8ff', '#fff2d0', '#ff6a8a', '#9fe0b0'][i % 6])); }
  // 町の灯り。受け止めた所から外へ順に灯る
  const town = swarm(520, new THREE.BoxGeometry(0.26, 0.2, 0.26), basic('#ffffff'), g), homes = [];
  for (let i = 0; i < 520; i++) { const a = r() * TAU, q = 7 + Math.sqrt(r()) * 27; homes.push([X + Math.cos(a) * q, Z + Math.sin(a) * q, q, Math.cos(a) * q < landX(a, q) ? 0.6 + r() * r() * 1.6 : 0]); town.m.setColorAt(i, lin(['#ffd25a', '#ffb347', '#fff0c0', '#ff8a3a', '#bfe8ff'][i % 5]).multiplyScalar(2.2)); }
  // 花火。時刻だけで形が決まる
  const HUE = ['#ffd25a', '#ff6a5a', '#7dffc0', '#8fd8ff', '#ff9ad0'], sparks = swarm(6 * 46, new THREE.SphereGeometry(0.24, 6, 5), basic('#ffffff'), g);
  for (let i = 0; i < 6 * 46; i++) sparks.m.setColorAt(i, lin(HUE[Math.floor(i / 46) % 5]).multiplyScalar(2.6));
  let done = null;
  const flash = fx(new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.05, 6, 72).rotateX(Math.PI / 2), basic(lin('#ffe9a0').multiplyScalar(1.6), { transparent: true, depthWrite: false }))); flash.position.set(X, ARM + 0.6, Z); g.add(flash);
  anim.push((t, w) => {
    const m = world.movers.find((q) => q.skin === 'booster'), s = m.s, shut = ease(0.76, 0.995, s);
    if (s < 1) done = null; else if (done === null) done = t - (w.caughtT === undefined ? 0 : w.t - w.caughtT);
    const age = done === null ? -1 : t - done;
    // 閉じた瞬間、腕と台車が重みで沈んで戻る
    carriage.position.y = ARM - (age >= 0 ? 0.3 * Math.exp(-age * 4) * Math.sin(age * 16) : 0);
    for (const a of arms) { a.pivot.rotation.y = aim - a.s * 0.72 * (1 - shut); a.lamp.color.copy(lin(s >= 1 ? '#8affb0' : '#ffe08a')).multiplyScalar(s >= 1 ? 3 : 1.4 + (s > 0.3 ? Math.sin(t * 12) : 0.5)); }
    const hit = age >= 0 && age < 0.9; flash.visible = hit; flash.scale.setScalar(1 + Math.max(0, age) * 4.5); flash.material.opacity = 0.45 * Math.max(0, 1 - age / 0.9);
    const power = ease(0.005, 0.06, s) * (age < 0 ? 1 : 1 - ease(0.8, 2, age)), close = 1 - ease(4, 14, m.py - 11.9 - GROUND);
    shore.uniforms.time.value = t; shore.uniforms.fire.value = power * (0.55 + 0.45 * close);
    glow.visible = power * close > 0.01; glow.material.opacity = power * (0.35 + 0.6 * close) * (0.92 + 0.08 * Math.sin(t * 31)); glow.scale.setScalar(0.6 + 0.4 * close);
    rm.color.copy(lin('#8fd8ff')).multiplyScalar(1.2 + Math.sin(t * 3) * 0.6);
    bm.color.copy(lin('#ff5a3a')).multiplyScalar(t % 1.2 < 0.6 ? 3 : 0.5);
    beams.forEach((c, i) => { c.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(c.userData.to.x + Math.sin(t * 0.5 + i * 2) * 0.12 * (1 - shut), c.userData.to.y, c.userData.to.z).normalize()); });
    folk.forEach(([x, z, p, h], i) => { const up = age > 0 ? Math.abs(Math.sin(t * 8 + p)) * 0.5 * ease(0, 0.3, age) : 0; crowd.set(i, x, GROUND + 0.05 + up, z, h); });
    homes.forEach(([x, z, q, h], i) => { const on = age < 0 ? (i % 9 === 0 ? 0.6 : 0) : ease(0, 1.5, 7 + age * 13 - q); town.set(i, x, GROUND + 0.14, z, on * h); });
    for (let k = 0; k < 6; k++) {
      const u = age < 0 ? -1 : age - 0.15 - k * 0.34, cycle = u < 0 ? -1 : u % 2.04, n = u < 0 ? 0 : Math.floor(u / 2.04);
      const a = k * 2.1 + n * 1.3, cx = X - 15 + Math.cos(a) * 4, cy = 8 + (k * 2.7 % 6), cz = Z + Math.sin(a) * 11, spread = 4.6 * (1 - Math.exp(-Math.max(0, cycle) * 4));
      for (let i = 0; i < 46; i++) { const y = 1 - (i + 0.5) / 23, q = Math.sqrt(1 - y * y), p = i * 2.39996; sparks.set(k * 46 + i, cx + Math.cos(p) * q * spread, cy + y * spread - Math.max(0, cycle) ** 2 * 0.6, cz + Math.sin(p) * q * spread, cycle < 0 ? 0 : Math.max(0, 1 - cycle / 1.3)); }
    }
  });
  const yard = harbor(X, Z); g.add(yard);
  g.userData.land = [shore.mesh, yard, crowd.m, town.m];
  add(g); return g;
}

// ---- 時代と画面 ----
const film = { old: { value: 1 }, duo: { value: 0 }, warm: { value: 0 }, time: { value: 0 } };
// 玉の居場所から時代を決める。0 畑、1 屋上、2 発射台、3 月、4 ステーションと帰り
function eraAt(b) {
  if (b.z <= 18.5) return 4;
  if (b.x < 19 && b.z < 28 && b.y > 10) return 3;
  if (b.z < 33) return 2 + ease(7, 13.5, b.y);
  if (b.x < 32.5) return 1 + ease(36, 32, b.z);
  return ease(34.6, 31.4, b.x);
}
let era = 0, dusk = 0, far = 0, posed = false, seat = null, earth = null, rise = null, zones = [];
const mid = V3(0, 0, 0), aim = V3(0, 0, 0), look = new THREE.Matrix4(), turn = new THREE.Quaternion();

export default {
  ground: GROUND, dust: [0.05, 0.25, '#ffffff'],
  floor: { main: ['#ffffff', '#e8e4da'], straw: ['#ffffff', '#e4ddcc'], table: ['#ffffff', '#dfe4ee'], station: ['#ffffff', '#dfe4ee'], snow: ['#ffffff', '#e8eaf2'] },
  trim: { color: '#ffd27a', metalness: 0.7, roughness: 0.3 }, rail: { color: '#e8ebf2', metalness: 0.8, roughness: 0.3 },
  mat,
  side: (k) => (k === 'field' || k === 'straw' ? once('s1', () => std('#6f5f48', { map: soil(), roughness: 1, side: THREE.DoubleSide })) : k === 'moon' || k === 'snow' ? once('s2', () => std('#7a7d86', { map: regolith(), side: THREE.DoubleSide })) : once('s3', () => std('#3b4458', { metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide }))),
  skirt: (w) => (w.cell.mat === 'straw' ? 2.6 : 0.5),
  mover,
  float: blast,
  // 月の砂だまり
  jelly({ w, h, d }) {
    const g = new THREE.Group(), r = rng(9), dust = std('#c9c4b8', { map: regolith(), roughness: 1, flatShading: true }), lumps = [];
    for (let i = 0; i < 40; i++) lumps.push(put(new THREE.DodecahedronGeometry(0.06 + r() * 0.1, 0), (r() - 0.5) * (w - 0.2), h / 2 - 0.02, (r() - 0.5) * (d - 0.2)));
    g.add(box(w, h, d, dust, 0, 0, 0), merged(lumps, dust, false));
    return g;
  },
  // 通ると灯る 2 本の管制灯
  check(c, i, kit) {
    const g = new THREE.Group(), pole = std('#aab3c4', { metalness: 0.7 }), lamp = std('#554433', { emissive: lin('#ffb347'), emissiveIntensity: 0 });
    for (const [a, b] of [[0.16, 0.16], [c.w - 0.16, c.d - 0.16]]) g.add(cyl(0.035, 0.05, 0.8, pole, c.x + a, c.h + 0.4, c.z + b, 8), ball(0.13, lamp, c.x + a, c.h + 0.86, c.z + b, 10));
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; lamp.emissive.copy(lin(on ? '#7dffb0' : '#ffb347')); lamp.emissiveIntensity = on ? 2.6 : 0.5 + 0.4 * Math.sin(t * 3); });
    return g;
  },
  goal(G, kit) { const g = new THREE.Group(); return g; },
  sky(g, W, H) { g.fillStyle = '#777777'; g.fillRect(0, 0, W, H); },
  post: {
    uniforms: film,
    fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 px;uniform float old,duo,warm,time;varying vec2 v;
float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  float f=floor(time*18.);
  vec2 q=v+old*vec2((h(vec2(f,1.))-.5)*.0016,(h(vec2(f,2.))-.5)*.0028);
  vec3 c=texture2D(tDiffuse,q).rgb;float l=dot(c,vec3(.299,.587,.114));
  vec2 cell=floor(v/px/1.6);
  float g=clamp((l-.5)*1.22+.5,0.,1.)+(h(cell+f*7.13)-.5)*.2;
  for(int i=0;i<3;i++){float n=float(i),x=h(vec2(floor(time*(2.+n)),n+3.));
    float line=1.-smoothstep(0.,1.3,abs(v.x-x-sin(v.y*9.+f)*.0015)/px.x);
    g+=line*(i==1?-.4:.34)*step(.3,h(vec2(floor(time*(2.+n)),n+9.)))*step(.2,h(vec2(cell.y*.05,f+n)));}
  vec2 d=v/px/23.;vec2 id=floor(d);float spot=step(.994,h(id+f*3.7))*smoothstep(.45,.1,length(fract(d)-.5));
  g=mix(g,h(id)>.5?.02:.98,spot);
  float vig=smoothstep(.95,.28,length((v-.5)*vec2(1.,1.15)));
  vec3 bw=vec3(g)*vec3(1.03,1.,.94)*(.93+.14*h(vec2(f,5.)))*mix(.35,1.05,vig);
  c=mix(c,bw,old);
  vec3 two=mix(vec3(.04,.19,.23),vec3(.92,.47,.19),smoothstep(.08,.6,l));two=mix(two,vec3(1.,.93,.78),smoothstep(.58,.95,l));
  two+=(h(cell)-.5)*.09;
  c=mix(c,two*mix(.72,1.,vig),duo*.78);
  vec3 vivid=clamp(mix(vec3(l),c,1.3),0.,1.)*vec3(1.05,1.,.93)+(h(cell+f)-.5)*.045;
  c=mix(c,vivid,warm);
  gl_FragColor=vec4(c,1.);
}`,
  },
  mood: (t, w, { sun, rim, haze, bloom, camera, dt }) => {
    const b = w.ball, m = w.movers.find((q) => q.skin === 'booster'), to = eraAt(b), k = Math.min(1, (dt || 0.016) * 2.4);
    era += (to - era) * (Math.abs(to - era) > 0.8 ? 0.25 : k); const s = m.s;
    dusk = ease(0.12, 0.75, s);
    sky.era.value = era; sky.time.value = t; sky.dusk.value = dusk;
    sky.moon.value += ((b.z > 18.5 && b.z < 29 && b.y > 10.5 && b.x < 19.4 ? 1 : 0) - sky.moon.value) * k;
    film.time.value = t % 100; film.old.value = 1 - ease(0.35, 0.95, era); film.duo.value = ease(0.35, 0.95, era) * (1 - ease(1.35, 1.9, era)); film.warm.value = ease(1.35, 1.9, era) * (1 - ease(2.4, 3, era));
    sun.color.set('#ffffff').lerp(lin('#ffd9a8'), ease(0.5, 1, era) * (1 - ease(1.5, 2, era))).lerp(lin('#cfdcff'), ease(2.5, 3, era)).lerp(lin('#ffb070'), dusk);
    sun.intensity = 3 - 0.4 * ease(2.5, 3, era) + 1.6 * (1 - ease(0.35, 1.2, era)); if (rim) rim.intensity = 1 + 1.6 * ease(2.5, 3, era);
    haze.color.set('#9a9a9a').lerp(lin('#3f8a8a'), ease(0, 1, era)).lerp(lin('#8fc4f0'), ease(1, 2, era)).lerp(lin('#0a1030'), ease(2, 3, era)).lerp(lin('#7a4a7a'), dusk);
    if (bloom) bloom.strength = 0.18 + 0.3 * ease(2.5, 3, era);
    if (zones.length) {
      const [farmG, radioG, padG, moonG, stationG, catchG] = zones;
      farmG.visible = era < 1.3; radioG.visible = era > 0.15 && era < 2.5; padG.visible = era > 1.1 && era < 3.6; moonG.visible = era > 2.4 && b.z > 9; stationG.visible = era > 2.7 && b.z < 25 && s < 0.2; catchG.visible = b.z < 12; for (const q of catchG.userData.land) q.visible = s > 0.25;
      earth.visible = era > 2.6 && s < 0.7 && !(b.z > 18.3 && b.y > 9.5); earth.rotation.y = t * 0.012; earth.material.uniforms.time.value = t;
    }
    // 月の地平線から昇る地球は、画面の決まった場所に置く
    if (rise) {
      rise.visible = era > 2.4 && b.z > 18.3 && b.z < 29 && b.x < 19.4 && b.y > 9.5;
      if (rise.visible) {
        const d = camera.far - 110 + 40, size = d * Math.tan(camera.fov * Math.PI / 360) * 0.27;
        camera.updateMatrixWorld();
        aim.set(-0.46, 0.62, 0.5).unproject(camera).sub(camera.position).normalize();
        rise.parent.worldToLocal(rise.position.copy(camera.position).addScaledVector(aim, d)); rise.scale.setScalar(size);
        rise.rotation.set(0.35, t * 0.05, 0.3); rise.material.uniforms.time.value = t;
      }
    }
    // 最後は低い所から見て、ロケットを画面の真ん中に大きく置く。降りる間は炎まで、閉じる瞬間は寄り、歓声が広がると引く
    far = b.z < -0.5 ? ease(0.02, 0.22, s) : 0;
    if (camera.view && seat && (far > 0.001 || posed)) {
      const d = camera.far - 110, v = camera.view;
      posed = far > 0.001;
      camera.position.set(1, 0.98, 1).setLength(d); camera.lookAt(0, 0, 0);
      if (posed) {
        const age = w.caughtT === undefined ? 0 : w.t - w.caughtT, out = ease(0.9, 2.6, age);
        const dist = 35 - 8 * ease(0.55, 0.97, s) + 10 * out;
        seat.getWorldPosition(mid); mid.y += 1.7 - 0.268 * dist;
        aim.set(1, 0.23, -0.02).setLength(dist * Math.max(1, 0.95 * v.height / v.width)).add(mid);
        look.lookAt(aim, mid, camera.up); look.setPosition(aim); turn.setFromRotationMatrix(look);
        camera.position.lerp(aim, far); camera.quaternion.slerp(turn, far);
        camera.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.offsetY * (1 - far), v.width, v.height);
        camera.far = d + 150;
      } else camera.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.fullHeight * 0.07, v.width, v.height);
    }
  },
  build(kit) {
    const { group, anim, world } = kit, r = rng(26), add = (o) => group.add(o);
    era = 0; dusk = 0; far = 0; posed = false;
    group.add(skyQuad());
    zones = [farm(add, anim, r), radio(add, anim, r), pad(add, anim), moonland(add, anim, r), station(add, anim, r), catcher(add, anim, world)];
    const map = planet(71, '#1c4f9c', ['#3f8a4a', '#c9b074', '#2f6f3a'], '#ffffff99');
    earth = earthBall(70, V3(-0.78, 0.1, 0.22), 6.2); earth.position.set(-14, -80, -8); earth.rotation.z = 0.5; group.add(earth);
    rise = earthBall(1, V3(-0.5, 0.75, 0.45)); rise.visible = false; group.add(rise);
  },
};
