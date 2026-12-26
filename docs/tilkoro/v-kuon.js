// 水が来る日の見た目。乾いた金色の草原が水に沈み、縞の大舟で夕日へ、丘の灯の村に着く。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, canvasTex, rng } from 'tilkoro/scene.js';

const TOP = 2.8, END = [-42, -41];
const C = (c) => new THREE.Color(c), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), UP = V3(0, 1, 0);
const at = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => M.compose(V3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), V3(sx, sy, sz)).clone();

const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 7),
  taper: new THREE.CylinderGeometry(0.3, 0.5, 1, 7),
  cone: new THREE.ConeGeometry(0.5, 1, 12),
  ball: new THREE.SphereGeometry(0.5, 7, 5),
  dot: new THREE.OctahedronGeometry(0.5, 0),
  ring: new THREE.TorusGeometry(0.5, 0.06, 3, 12),
  smile: new THREE.TorusGeometry(0.5, 0.14, 3, 6, Math.PI),
  blade: new THREE.ConeGeometry(0.5, 1, 3),
};

// 色つきの部品をためて、1 回の描画にまとめる
function bag() {
  const list = [];
  const put = (geo, m, color) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv'); g.applyMatrix4(m);
    const n = g.attributes.position.count, c = C(color), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); list.push(g);
  };
  const geo = () => mergeGeometries(list);
  const mesh = (mat, cast = true) => { const m = new THREE.Mesh(geo(), mat); m.castShadow = cast; m.receiveShadow = true; return m; };
  return { put, geo, mesh, list };
}

let PAINT, GLOW;
const paintMat = () => (PAINT ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
const glowMat = () => (GLOW ||= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

const CLOTH = ['#d8402c', '#f0a020', '#1c8a78', '#3050a8', '#c02a78', '#eadfc0', '#6a9a2a', '#e86a1c'];
const SKIN = ['#6a4028', '#7a4a2e', '#5a3420'];

// 人形。向きは +z。sit なら腰を下ろす
function person(b, m, r, o = {}) {
  const P = (geo, x, y, z, sx, sy, sz, col, rx = 0, rz = 0) => b.put(geo, m.clone().multiply(at(x, y, z, 0, sx, sy, sz, rx, rz)), col);
  const cloth = o.cloth || CLOTH[Math.floor(r() * CLOTH.length)], band = CLOTH[Math.floor(r() * CLOTH.length)], skin = SKIN[Math.floor(r() * 3)];
  const y = o.sit ? 0.06 : 0.26;
  if (o.sit) P(G.box, 0, 0.07, 0.08, 0.26, 0.11, 0.3, cloth);
  else { P(G.taper, 0, 0.17, 0, 0.3, 0.34, 0.26, cloth); P(G.cyl, 0, 0.1, 0, 0.3, 0.045, 0.27, band); }
  P(G.taper, 0, y + 0.19, 0, 0.27, 0.24, 0.2, o.top || band);
  P(G.ball, 0, y + 0.41, 0, 0.22, 0.23, 0.21, skin);
  P(G.ball, 0, y + 0.47, -0.015, 0.23, 0.15, 0.22, r() < 0.55 ? cloth : '#1c120c');
  for (const s of [-1, 1]) {
    P(G.dot, s * 0.045, y + 0.425, 0.1, 0.028, 0.034, 0.02, '#140c08');
    const up = o.up ? s * 2.5 : s * 0.55;
    P(G.cyl, s * (o.up ? 0.18 : 0.15), y + (o.up ? 0.35 : 0.2), o.reach ? 0.08 : 0, 0.055, 0.24, 0.055, skin, o.reach ? -1.1 : 0, up);
  }
  P(G.smile, 0, y + 0.38, 0.1, 0.07, 0.05, 0.05, '#f4e4d0', 0, Math.PI);
}

function hut(b, x, y, z, s, ry, r) {
  b.put(G.cyl, at(x, y + 0.55 * s, z, 0, 2 * s, 1.1 * s, 2 * s), ['#c08850', '#b07440', '#c89a62'][Math.floor(r() * 3)]);
  for (let i = 0; i < 3; i++) b.put(G.cyl, at(x, y + (0.2 + i * 0.35) * s, z, 0, 2.04 * s, 0.05 * s, 2.04 * s), '#8a5a30');
  b.put(G.box, at(x + Math.sin(ry) * s, y + 0.45 * s, z + Math.cos(ry) * s, ry, 0.55 * s, 0.9 * s, 0.08), '#3a2416');
  for (let i = 0; i < 3; i++) b.put(G.cone, at(x, y + (1.35 + i * 0.34) * s, z, i * 0.3, (2.9 - i * 0.8) * s, (0.75 - i * 0.08) * s, (2.9 - i * 0.8) * s), ['#c8a050', '#b89040', '#d4ae5c'][i]);
}

function drum(b, x, y, z, s) {
  b.put(G.taper, at(x, y + 0.3 * s, z, 0, 0.8 * s, 0.6 * s, 0.8 * s, Math.PI), '#7a3c1c');
  b.put(G.cyl, at(x, y + 0.62 * s, z, 0, 0.82 * s, 0.07 * s, 0.82 * s), '#e8d4a8');
  for (const h of [0.55, 0.12]) b.put(G.ring, at(x, y + h * s, z, 0, (h > 0.3 ? 0.84 : 0.66) * s, (h > 0.3 ? 0.84 : 0.66) * s, 0.5, Math.PI / 2), '#2a1a10');
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; b.put(G.box, at(x + Math.sin(a) * 0.36 * s, y + 0.34 * s, z + Math.cos(a) * 0.36 * s, a, 0.03, 0.46 * s, 0.03, 0, (i & 1 ? 0.3 : -0.3)), '#e8d4a8'); }
}

function basket(b, x, y, z, s, fill, r) {
  b.put(G.taper, at(x, y + 0.2 * s, z, 0, 0.55 * s, 0.4 * s, 0.55 * s, Math.PI), '#b8883c');
  for (let i = 0; i < 3; i++) b.put(G.ring, at(x, y + (0.08 + i * 0.13) * s, z, 0, (0.4 + i * 0.07) * s, (0.4 + i * 0.07) * s, 0.4, Math.PI / 2), '#8a5c24');
  if (fill) for (let i = 0; i < 6; i++) b.put(G.ball, at(x + (r() - 0.5) * 0.3 * s, y + 0.4 * s, z + (r() - 0.5) * 0.3 * s, 0, 0.17 * s), fill);
}

// 舟の形（長さは z 向き）。上の縁が y=0
function hull(b, len, half, depth, stripes, inner = '#7a4a26') {
  const n = 36, w = (u) => half * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 2.6)), 0.7) + 0.05;
  const lift = (u) => Math.pow(Math.abs(u * 2 - 1), 4) * 0.45;
  const quad = (p, col) => { const g = new THREE.BufferGeometry().setFromPoints([p[0], p[1], p[2], p[0], p[2], p[3]]); g.computeVertexNormals(); b.put(g, new THREE.Matrix4(), col); };
  for (let i = 0; i < n; i++) {
    const u = i / n, v = (i + 1) / n, z0 = (u - 0.5) * len, z1 = (v - 0.5) * len;
    for (const s of [-1, 1]) {
      const prof = [[1, 0.08], [1.04, -0.14], [0.86, -0.34], [0.6, -0.52]];
      for (let k = 0; k < 3; k++) {
        const col = stripes ? ((i + (k === 1 ? 1 : 0)) % 2 ? '#141210' : '#f4eee0') : ['#8a5028', '#6a3a1c', '#4a2a14'][k];
        const P = (uu, z, q) => V3(s * w(uu) * q[0], lift(uu) + q[1] * depth / 0.52, z);
        const f = [P(u, z0, prof[k]), P(u, z0, prof[k + 1]), P(v, z1, prof[k + 1]), P(v, z1, prof[k])];
        quad(s > 0 ? f : [f[3], f[2], f[1], f[0]], col);
      }
      const rim = [V3(s * w(u), lift(u) + 0.08, z0), V3(s * w(v), lift(v) + 0.08, z1)], d = rim[1].clone().sub(rim[0]);
      b.put(G.box, M.compose(rim[0].clone().add(rim[1]).multiplyScalar(0.5), Q.setFromUnitVectors(V3(0, 0, 1), d.clone().normalize()), V3(stripes ? 0.22 : 0.11, 0.09, d.length() + 0.03)).clone(), stripes ? (i % 2 ? '#181412' : '#fff8ea') : '#c89050');
    }
    const fl = [V3(-w(u), -0.02 + lift(u) * 0.5, z0), V3(-w(v), -0.02 + lift(v) * 0.5, z1), V3(w(v), -0.02 + lift(v) * 0.5, z1), V3(w(u), -0.02 + lift(u) * 0.5, z0)];
    quad(fl, i % 3 ? inner : '#8a5a30');
  }
}

/* ---------- 地面と水 ---------- */
const road = (lv, skin) => lv.sheets.filter((s) => s.skin === skin);
function line(s, v, n = 40) { const p = []; for (let i = 0; i <= n; i++) p.push(V3(...s.at(i / n, v))); return p; }

function noise(x, z) { return Math.sin(x * 0.53 + Math.sin(z * 0.31) * 2) * Math.cos(z * 0.47 + Math.sin(x * 0.23) * 2) * 0.6 + Math.sin(x * 1.7 + z * 1.1) * 0.2 + Math.sin(z * 2.3 - x * 0.9) * 0.2; }

function ground(lv) {
  const bank = road(lv, 'climb').flatMap((s) => line(s, 0.5, 60));
  const height = (x, z) => {
    let h = -0.5 + noise(x, z) * 0.16;
    const d = Math.hypot(x - END[0], z - END[1]);
    h += (TOP - 0.3 - h) * smooth(12.5, 5.2, d);
    for (const p of bank) { const q = Math.hypot(x - p.x, z - p.z); if (q < 3.6) h = Math.max(h, -0.5 + (p.y - 0.28 + 0.5) * smooth(3.6, 1.7, q)); }
    return h;
  };
  const geo = new THREE.PlaneGeometry(180, 180, 90, 90); geo.rotateX(-Math.PI / 2); geo.translate(-5, 0, -5);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  const a = C('#d8b050'), b = C('#b08a34'), c = C('#e8c870'), g = C('#8a7a30'), hill = C('#a86a38'), olive = C('#8c8c30'), soil = C('#a8663a'), t = C('#000');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = height(x, z), n = noise(x * 2.1 + 9, z * 2.1); p.setY(i, y);
    t.copy(a).lerp(n > 0 ? c : b, Math.abs(n)).lerp(g, smooth(-0.52, -0.62, y)).lerp(hill, smooth(0.3, 1.6, y));
    const dry = 1 - smooth(0.3, 1.6, y);
    t.lerp(olive, smooth(0.15, 0.6, noise(x * 0.42 + 3, z * 0.42)) * 0.8 * dry).lerp(soil, smooth(0.2, 0.65, noise(x * 0.3 - 7, z * 0.36 + 2)) * 0.75 * dry);
    col.set([t.r, t.g, t.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const map = canvasTex(512, (q, s) => {
    const r = rng(7); q.fillStyle = '#d0d0d0'; q.fillRect(0, 0, s, s);
    for (let i = 0; i < 5200; i++) { const x = r() * s, y = r() * s, v = Math.floor(150 + r() * 105); q.strokeStyle = `rgb(${v},${v},${v})`; q.lineWidth = 1 + r() * 1.6; q.beginPath(); q.moveTo(x, y); q.lineTo(x + (r() - 0.5) * 9, y - 4 - r() * 12); q.stroke(); }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(36, 36);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: 0.95 })); mesh.receiveShadow = true;
  return { mesh, height };
}

function water() {
  const u = { t: { value: 0 }, near: { value: C('#2c8a8a') }, far: { value: C('#9ad0d8') }, shine: { value: C('#ffffff') }, sunDir: { value: V3(-1, 0.25, -1).normalize() }, sun: { value: 0 }, glint: { value: 0 }, tier: { value: 0 }, mid: { value: C('#000000') }, center: { value: V3(0, 0, 0) }, c0: { value: C('#000000') }, c2: { value: C('#000000') } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 p;uniform float t,sun,glint,tier;uniform vec3 near,far,shine,sunDir,mid,center,c0,c2;
      float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
      float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){
        vec3 v=normalize(cameraPosition-p);
        vec2 q=mat2(.8,.6,-.6,.8)*p.xz;
        float a=n(q*.07+vec2(t*.02,0.)), b=n(q*.55+vec2(t*.3,t*.17)), c=n(p.xz*1.3-vec2(t*.4,t*.2));
        float fres=pow(1.-clamp(v.y,0.,1.),2.);
        vec3 col=mix(near,far,clamp(fres*1.1+(a-.5)*.75,0.,1.));
        // 奥ほど地平の色を映す 3 段
        float d=dot(p.xz-center.xz,vec2(-.707,-.707))+(a-.5)*7.+(b-.5)*1.6;
        vec3 sky=mix(mix(c2,mid,smoothstep(-5.,7.,d)),c0,smoothstep(9.,30.,d));
        col=mix(col,sky,tier);
        float line=smoothstep(.035,0.,abs(b-.5))*smoothstep(.45,.8,c);
        col+=shine*line*.16;
        float w1=sin(dot(p.xz,vec2(1.7,1.9))+t*1.3+5.*b), w2=sin(dot(p.xz,vec2(2.6,-.9))-t*1.7+4.*c);
        vec3 nn=normalize(vec3(w1*.09,1.,w2*.09));
        float s=pow(max(dot(reflect(-v,nn),sunDir),0.),40.);
        col+=shine*s*sun*.8;
        // 雲の帯と星の映り
        float cloud=smoothstep(.4,.9,n(p.xz*.05+3.));
        col=mix(col,far,cloud*glint*.4);
        col+=vec3(1.,.95,.85)*glint*step(.985,h(floor(p.xz*.9)))*smoothstep(.45,0.,length(fract(p.xz*.9)-.5));
        gl_FragColor=vec4(col,.93);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat); mesh.rotation.x = -Math.PI / 2; mesh.userData.fx = true; mesh.renderOrder = 1;
  return { mesh, u };
}

// 空のまるい天井。低い所から地平、中、上の 3 色
function dome() {
  const u = { c0: { value: C('#000000') }, c1: { value: C('#000000') }, c2: { value: C('#000000') }, a: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 c0,c1,c2;uniform float a;
      void main(){float h=normalize(d).y;
        vec3 col=mix(c0,c1,smoothstep(.004,.04,h));col=mix(col,c2,smoothstep(.04,.11,h));
        gl_FragColor=vec4(col,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(92, 24, 16), mat); mesh.userData.fx = true; mesh.renderOrder = -2; mesh.frustumCulled = false;
  return { mesh, u };
}

// 葉の房。ふちが不ぞろいの浅い笠
const LEAF = (() => {
  const p = [], n = 11, rim = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, d = i & 1 ? 0.32 : 0.5 + (i % 3) * 0.04; return V3(Math.sin(a) * d, i & 1 ? 0.03 : -0.07, Math.cos(a) * d); });
  for (let i = 0; i < n; i++) p.push(V3(0, 0.16, 0), rim[i], rim[(i + 1) % n], V3(0, -0.02, 0), rim[(i + 1) % n], rim[i]);
  const g = new THREE.BufferGeometry().setFromPoints(p); g.computeVertexNormals(); return g;
})();

function umbrella(b, x, y, z, s, r) {
  const limb = (p, q, w) => { const d = q.clone().sub(p); b.put(G.taper, M.compose(p.clone().add(q).multiplyScalar(0.5), Q.setFromUnitVectors(UP, d.clone().normalize()), V3(w, d.length(), w)).clone(), '#5e3c1e'); };
  const fork = V3(x + 0.1 * s, y + 1.3 * s, z);
  limb(V3(x, y - 0.1, z), fork, 0.46 * s);
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(), end = V3(x + Math.sin(a) * 1.1 * s, y + 2.5 * s, z + Math.cos(a) * 1.1 * s); limb(fork, end, 0.22 * s); }
  for (const [n, d, h, w, col] of [[9, 1.5, 2.45, 1.25, '#566a1e'], [7, 0.95, 2.68, 1.2, '#788a26'], [3, 0.4, 2.92, 1.15, '#a8a432']]) for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + r() * 0.5, q = d * (0.8 + r() * 0.35);
    b.put(LEAF, at(x + Math.sin(a) * q * s, y + (h + r() * 0.14) * s, z + Math.cos(a) * q * s, r() * 6, w * s, 1.5 * s, w * s), col);
  }
}

// こぎ櫂（舟べりの位置が原点）
function oar(p, side, len) {
  p.put(G.cyl, at(side * 0.3, -0.05, 0, 0, 0.05, len, 0.05, 0, side * 0.75), '#d8a860'); p.put(G.box, at(side * (0.3 + len * 0.36), -0.05 - len * 0.4, 0, 0, 0.05, 0.42, 0.2, 0, side * 0.75), '#c83020');
}

// 縞の大舟と乗り手。長さは z 向き。こぎ手は台の外の舟べりに並ぶ
function greatBoat(b, r, hw, hd, paddle) {
  hull(b, hd * 2 + 5.6, hw + 0.85, 0.72, true, '#b87838');
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) {
    const z = -hd - 0.7 + i * (hd * 2 + 1.4) / 10, x = s * (hw + 0.34);
    person(b, at(x, -0.02, z, Math.PI), r, { sit: true, top: '#f4eee0', cloth: i & 1 ? '#c82c1c' : '#1a1614' });
    paddle(s * (hw + 0.52), z - 0.12, s, 1.5);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) b.put(G.box, at(s * (hw + 0.02), 0.06, -hd + 0.25 + i * (hd * 2 - 0.5) / 11, Math.PI / 4, 0.17, 0.12, 0.17), i & 1 ? '#f0c030' : '#c82c1c');
  drum(b, -0.75, 0, hd + 0.65, 1); drum(b, 0.75, 0, hd + 0.65, 0.85);
  person(b, at(-0.75, 0, hd + 1.25, Math.PI), r, { up: true, cloth: '#c82c1c' }); person(b, at(0.75, 0, hd + 1.25, Math.PI), r, { up: true, cloth: '#f0a020' });
  person(b, at(0, 0, -hd - 1.6, Math.PI), r, { up: true, cloth: '#3050a8' });
  for (const [z, col] of [[hd + 1.9, '#c82c1c'], [-hd - 2.3, '#f0c030']]) { b.put(G.cyl, at(0, 0.9, z, 0, 0.07, 1.8, 0.07), '#3a2416'); for (let i = 0; i < 3; i++) b.put(G.box, at(0, 1.62 - i * 0.2, z + 0.3, 0, 0.05, 0.19, 0.6 - i * 0.14), i & 1 ? '#f4eee0' : col); }
}

/* ---------- 場所ごとの飾り ---------- */
const state = { level: -0.72, lamps: [], sunset: null, yawn: 0, night: 0 };

function morning({ anim, r, land, clear, group }) {
  const still = bag(), glow = bag();
  anim.push((t, w) => { group.visible = w.ball.x > 3 && w.ball.z > 6; });

  // 踏まれた小道
  for (const [a, c] of [[[33.6, 27.7], [31, 29]], [[30.7, 26], [30, 28]], [[33.8, 33], [31.5, 31.8]], [[26, 32.4], [28.4, 31]], [[21.8, 32.6], [26, 32.4]], [[23.8, 24], [27, 27]], [[35.5, 22.5], [32.5, 27]], [[31, 29], [42, 24]], [[30, 27], [24, 17]], [[24, 17], [19, 8]], [[33.5, 30.5], [45, 38]]]) {
    const n = 18, pts = [];
    for (let i = 0; i <= n; i++) { const u = i / n, x = a[0] + (c[0] - a[0]) * u + Math.sin(u * 7 + a[0]) * 0.35, z = a[1] + (c[1] - a[1]) * u + Math.sin(u * 5 + a[1]) * 0.35; pts.push([x, z]); }
    for (let i = 0; i < n; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], d = Math.hypot(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      still.put(G.cyl, at(mx, land.height(mx, mz) + 0.02 + (i & 1) * 0.008, mz, Math.atan2(x1 - x0, z1 - z0), 0.68 + (i % 3) * 0.14, 0.03, d * 2.1), '#d8a866');
      if (i % 3 === 0) still.put(G.ball, at(mx + 0.2, land.height(mx, mz) + 0.05, mz - 0.1, i, 0.13, 0.03, 0.2), '#96602c');
    }
  }

  // 揺れる金色の草の株
  const clump = bag();
  for (let i = 0; i < 7; i++) { const a = i * 2.4, l = 0.55 + (i % 3) * 0.2, lean = 0.2 + (i % 4) * 0.13; clump.put(G.blade, at(Math.sin(a) * l * lean * 0.5, l / 2, Math.cos(a) * l * lean * 0.5, a, 0.055, l, 0.035, lean), i & 1 ? '#f4cc58' : '#d8a030'); if (i < 3) clump.put(G.dot, at(Math.sin(a) * l * lean, l, Math.cos(a) * l * lean, a, 0.08, 0.2, 0.08, lean), '#fff0b0'); }
  const spots = [];
  for (let i = 0; i < 4000 && spots.length < 250; i++) {
    const x = 15 + r() * 29, z = 8 + r() * 32;
    if (noise(x * 1.1 + 5, z * 1.1) < -0.1 || !clear(x, z, 1.8) || (Math.abs(x - 28) < 5 && Math.abs(z - 29.5) < 4)) continue;
    spots.push([x, land.height(x, z), z, r() * 6, 0.7 + r() * 0.7]);
  }
  const clumps = new THREE.InstancedMesh(clump.geo(), paintMat(), spots.length); clumps.receiveShadow = true; clumps.frustumCulled = false; group.add(clumps);
  anim.push((t) => {
    if (!group.visible) return;
    spots.forEach(([x, y, z, a, s], i) => { const sway = Math.sin(t * 1.8 + x * 0.5 + z * 0.35) * 0.13; clumps.setMatrixAt(i, at(x, y - 0.03, z, a, s, s, s, sway * Math.cos(a), sway * Math.sin(a))); });
    clumps.instanceMatrix.needsUpdate = true;
  });

  // 角の長い牛の群れ。草を食べながら高い方へ歩く
  [[24.5, 19.5, -2.5], [22.2, 18.2, -2.1], [23.4, 15.6, 2.6], [20.6, 14.6, -2.7], [26, 16.4, -1.8], [21.6, 11.8, 2.2], [25.2, 12.4, -2.4], [28.6, 14.6, 1.9], [19.4, 9, -2.2]].forEach(([x, z, ry], i) => {
    const c = bag(), hide = ['#5a3420', '#eadcc4', '#2a201c', '#a86a3c'][i % 4], patch = i % 4 === 1 ? '#8a5430' : '#eadcc4', graze = i % 3 !== 1;
    c.put(G.ball, at(0, 0.72, 0, 0, 0.72, 0.66, 1.35), hide); c.put(G.ball, at(0, 0.92, 0.3, 0, 0.5, 0.45, 0.55), hide); c.put(G.ball, at(0.22, 0.8, -0.2, 0, 0.34, 0.34, 0.5), patch);
    for (const [kx, kz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) c.put(G.taper, at(kx * 0.2, 0.27, kz * 0.42, 0, 0.17, 0.55, 0.17, Math.PI), hide);
    c.put(G.cyl, at(0, 0.62, -0.72, 0, 0.06, 0.55, 0.06, 0.25), hide);
    const hy = graze ? 0.46 : 1.14, hz = graze ? 0.98 : 0.88;
    c.put(G.taper, at(0, (hy + 0.82) / 2, 0.68, 0, 0.34, 0.55, 0.34, graze ? 2.2 : 0.6), hide);
    c.put(G.ball, at(0, hy, hz, 0, 0.36, 0.34, 0.5, graze ? 0.8 : 0.2), hide); c.put(G.ball, at(0, hy - 0.08, hz + 0.2, 0, 0.27, 0.2, 0.2), '#c8a890');
    for (const k of [-1, 1]) { c.put(G.cone, at(k * 0.27, hy + 0.2, hz - 0.1, 0, 0.1, 0.34, 0.1, 0, -k * 1.2), '#f4e8c8'); c.put(G.cone, at(k * 0.45, hy + 0.37, hz - 0.1, 0, 0.07, 0.3, 0.07, 0, -k * 0.3), '#f4e8c8'); c.put(G.ball, at(k * 0.23, hy + 0.05, hz - 0.13, 0, 0.2, 0.09, 0.09), hide); c.put(G.dot, at(k * 0.14, hy + 0.08, hz + 0.14, 0, 0.06), '#f8f0e0'); }
    const o = c.mesh(paintMat()); o.position.set(x, land.height(x, z), z); o.rotation.y = ry; o.scale.setScalar(i % 5 === 3 ? 0.75 : 1.05); group.add(o);
    anim.push((t) => { o.rotation.x = Math.sin(t * 1.3 + i * 2) * 0.025; });
  });

  // かまどの煙
  const fires = [[32.6, 30.8], [28.3, 25.9], [23.6, 31.2], [34.8, 23.6]];
  for (const [x, z] of fires) {
    const y = land.height(x, z);
    for (let i = 0; i < 7; i++) still.put(G.ball, at(x + Math.sin(i) * 0.3, y + 0.06, z + Math.cos(i) * 0.3, i, 0.2, 0.14, 0.2), '#6a5a50');
    for (let i = 0; i < 3; i++) glow.put(G.cone, at(x + (i - 1) * 0.11, y + 0.2, z, 0, 0.14, 0.36 - Math.abs(i - 1) * 0.1, 0.14), i === 1 ? '#ffd860' : '#ff7820');
  }
  const soft = canvasTex(64, (q, n) => { const k = q.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); k.addColorStop(0, 'rgba(255,255,255,.9)'); k.addColorStop(0.5, 'rgba(255,255,255,.45)'); k.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = k; q.fillRect(0, 0, n, n); });
  const puffs = fires.flatMap(([x, z], j) => Array.from({ length: 8 }, (_, i) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#efe6dc', transparent: true, depthWrite: false })); o.userData.fx = true; group.add(o); return [o, x, z, j, i]; }));
  anim.push((t) => {
    for (const [o, x, z, j, i] of puffs) {
      const u = (t * 0.11 + i / 8 + j * 0.37) % 1;
      o.position.set(x - u * u * 2.6 + Math.sin(u * 9 + j) * 0.16, 0.3 + u * 4, z + u * u * 0.7); o.scale.setScalar(0.4 + u * 1.5); o.material.opacity = 0.5 * (1 - u) * Math.min(1, u * 8);
    }
  });
  group.add(still.mesh(paintMat()));
  const lit = glow.mesh(glowMat(), false); lit.userData.fx = true; group.add(lit);

  // 奥から迫ってくる銀色の水の帯
  const nx = 56, geo = new THREE.PlaneGeometry(112, 112, nx, nx); geo.rotateX(-Math.PI / 2); geo.translate(-6, 0, -6);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, Math.max(land.height(p.getX(i), p.getZ(i)), -0.55) + 0.14);
  const u = { t: { value: 0 }, front: { value: 16 }, a: { value: 1 } };
  const flood = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform float t,front,a;
      void main(){
        float d=front-(p.x+p.z)+sin(p.x*.42+t*.5)*2.4+sin(p.z*.9-p.x*.6)*1.3+sin((p.x-p.z)*1.9+t)*.45;
        if(d<0.)discard;
        float ripple=smoothstep(.82,1.,sin(d*2.3-t*2.+sin(p.x-p.z)*1.5));
        float spark=step(.93,fract(sin(dot(floor(p.xz*2.5),vec2(12.99,78.23)))*43758.5+t*.35));
        vec3 col=mix(vec3(.93,.95,.93),vec3(.45,.66,.78),smoothstep(2.,22.,d));
        col+=ripple*.14+spark*.35+smoothstep(1.1,0.,d)*.5;
        gl_FragColor=vec4(col,a*.95);
        #include <colorspace_fragment>
      }`,
  }));
  flood.userData.fx = true; flood.renderOrder = 2; group.add(flood);
  anim.push((t, w) => { u.t.value = t; u.front.value = 20 + Math.min(w.t, 24) * 0.45; u.a.value = 1 - smooth(-0.7, -0.45, state.level); flood.visible = u.a.value > 0; });
}

// ゴールで見える物。家の灯、たき火、迎える輪、着いた大舟、水に映る灯の筋、月と星
function homecoming({ anim, r, land, group }) {
  const ex = END[0], ez = END[1], night = new THREE.Group(), glow = bag();
  // 画面の手前（カメラ側）へ f、左へ l
  const view = (f, l) => [ex + (f - l) * 0.707, ez + (f + l) * 0.707];
  // 家の窓と戸口の灯（内と外の両側）
  const windows = [];
  for (const [a, d, s] of [[3.0, 6.4, 1.05], [3.55, 6.7, 0.9], [4.1, 6.4, 1.2], [4.7, 6.6, 0.9], [5.25, 6.8, 1], [2.4, 6.8, 0.8], [5.85, 7, 0.75], [1.2, 7.6, 0.6], [1.75, 8.4, 0.7], [5.0, 8.8, 0.65], [6.3, 8.2, 0.6]]) {
    const x = ex + Math.sin(a) * d, z = ez + Math.cos(a) * d, y = land.height(x, z) - 0.1;
    for (const ry of [a + Math.PI, 0.785]) {
      glow.put(G.box, at(x + Math.sin(ry) * 1.02 * s, y + 0.46 * s, z + Math.cos(ry) * 1.02 * s, ry, 0.5 * s, 0.78 * s, 0.07), '#ffb040');
      glow.put(G.box, at(x + Math.sin(ry) * 1.04 * s, y + 0.4 * s, z + Math.cos(ry) * 1.04 * s, ry, 0.24 * s, 0.6 * s, 0.07), '#ffe8a0');
    }
    windows.push([x + 0.7 * s, y + 0.6 * s, z + 0.7 * s]);
  }
  // たき火
  const [fx, fz] = view(-2.6, -1.2), logs = bag(), flame = bag();
  for (let i = 0; i < 6; i++) logs.put(G.cyl, at(Math.sin(i) * 0.3, 0.14, Math.cos(i) * 0.3, i, 0.14, 0.9, 0.14, 1.25), '#4a2a14');
  for (let i = 0; i < 9; i++) { const a = i * 0.7, d = i ? 0.25 : 0; flame.put(G.cone, at(Math.sin(a) * d, 0.3 + (i ? 0.22 : 0.55), Math.cos(a) * d, a, i ? 0.34 : 0.6, i ? 0.6 + (i % 3) * 0.25 : 1.4, i ? 0.34 : 0.6), ['#ffe080', '#ff8c20', '#ff5818'][i % 3]); }
  const pit = logs.mesh(paintMat()); pit.position.set(fx, TOP, fz); night.add(pit);
  const fire = flame.mesh(glowMat(), false); fire.position.set(fx, TOP, fz); fire.userData.fx = true; night.add(fire);
  anim.push((t) => { fire.scale.set(1.25, 1.25 + Math.sin(t * 13) * 0.14 + Math.sin(t * 7.3) * 0.1, 1.25); fire.rotation.y = t * 1.7; });
  // 迎える人の輪
  const ring = [];
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a - 0.9), Math.cos(a - 0.9))) < 0.45) continue;
    const b = bag(); person(b, at(0, 0, 0), r, { up: i % 3 > 0 }); const o = b.mesh(paintMat()); o.position.set(ex + Math.sin(a) * 3.85, TOP, ez + Math.cos(a) * 3.85); o.rotation.y = a + Math.PI; o.scale.setScalar(1.2); night.add(o); ring.push([o, i]);
  }
  anim.push((t) => { for (const [o, i] of ring) o.position.y = TOP + Math.abs(Math.sin(t * 3.4 + i)) * 0.14; });
  // 着いた大舟
  const boat = bag(), hw = 1.3, hd = 2.4;
  greatBoat(boat, r, hw, hd, (x, z, side, len) => { const p = bag(); oar(p, side, len); for (const g of p.list) boat.list.push(g.translate(x, 0.42, z)); });
  const [bx, bz] = view(4, 9.4), ship = boat.mesh(paintMat()); ship.position.set(bx, -0.2 + 0.45, bz); ship.rotation.y = -0.5; ship.scale.setScalar(0.74); night.add(ship);
  const lanterns = [];
  for (const k of [-1, 0, 1]) { const q = V3(0, 0.55, k * 2.9).applyAxisAngle(UP, -0.5).add(ship.position); glow.put(G.ball, at(q.x, q.y, q.z, 0, 0.26, 0.32, 0.26), '#ffc860'); lanterns.push([q.x, q.y, q.z]); }
  const lit = glow.mesh(glowMat(), false); lit.userData.fx = true; night.add(lit);

  const dot = canvasTex(64, (q, s) => { const k = q.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.35, 'rgba(255,255,255,.55)'); k.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = k; q.fillRect(0, 0, s, s); });
  const points = (list, color, size, atten) => { const m = new THREE.Points(new THREE.BufferGeometry().setFromPoints(list.map((p) => V3(...p))), new THREE.PointsMaterial({ map: dot, color, size, sizeAttenuation: atten, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.userData.fx = true; night.add(m); return m; };
  points([...windows, ...lanterns], '#ff9838', 2.6, true).material.opacity = 0.55;
  points([[fx, TOP + 0.9, fz]], '#ff8020', 8, true).material.opacity = 0.6;

  // 水に映る灯の筋。ゆれて切れ切れになる
  const streaks = [], su = { t: { value: 0 }, a: { value: 0 } };
  const smat = new THREE.ShaderMaterial({
    uniforms: su, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 color;varying vec2 q;varying vec3 c,p;void main(){q=uv;c=color;p=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 q;varying vec3 c,p;uniform float t,a;
      void main(){
        float d=dot(p.xz,vec2(.707,.707));
        float cut=smoothstep(-.1,.7,sin(d*7.+t*2.6+sin(q.y*19.)*1.5));
        float x=abs(q.x-.5+sin(d*3.-t*2.)*.16);
        gl_FragColor=vec4(c*1.25,min(1.,a*1.4*cut*smoothstep(.44,.04,x)*smoothstep(0.,.6,q.y)));
        #include <colorspace_fragment>
      }`,
  });
  const streak = (f, l, len, w, color) => {
    const g = new THREE.PlaneGeometry(w, len); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 4); const [x, z] = view(f + len / 2, l); g.translate(x, -0.16, z);
    const c = C(color), a = new Float32Array(12); for (let i = 0; i < 4; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); streaks.push(g);
  };
  for (let i = 0; i < 17; i++) {
    const l = -12 + i * 1.5 + (r() - 0.5) * 0.7; let f = 3;
    while (f < 26 && land.height(...view(f, l)) > -0.3) f += 0.25;
    streak(f - 0.2, l, 7 + r() * 11, 0.7 + r() * 0.7, i % 4 ? '#ffa030' : '#ffd878');
  }
  streak(9, -10, 34, 2, '#c8d4ff');
  const shine = new THREE.Mesh(mergeGeometries(streaks), smat); shine.userData.fx = true; shine.renderOrder = 3; night.add(shine);

  // 月と星
  const sky = (dist, side, y) => [ex - (dist + side) * 0.707, y, ez - (dist - side) * 0.707];
  const moonTex = canvasTex(256, (q, s) => { const k = q.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); k.addColorStop(0, 'rgba(255,250,224,1)'); k.addColorStop(0.36, 'rgba(255,244,208,1)'); k.addColorStop(0.39, 'rgba(230,220,255,.35)'); k.addColorStop(1, 'rgba(200,200,255,0)'); q.fillStyle = k; q.fillRect(0, 0, s, s); q.fillStyle = 'rgba(200,180,150,.35)'; for (const [x, y, d] of [[108, 112, 13], [146, 140, 9], [130, 96, 6]]) { q.beginPath(); q.arc(x, y, d, 0, 7); q.fill(); } });
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, transparent: true, depthWrite: false })); moon.position.set(...sky(40, -11, 10.2)); moon.scale.setScalar(8.5); moon.userData.fx = true; night.add(moon);
  const stars = points(Array.from({ length: 170 }, () => sky(46, (r() - 0.5) * 90, 7.5 + Math.pow(r(), 0.8) * 13)), '#fff4e0', 4, false);
  group.add(night);
  anim.push((t, w) => { const k = state.night; night.visible = k > 0.02; su.t.value = t; su.a.value = k; moon.material.opacity = k; stars.material.opacity = k * (0.85 + Math.sin(t * 3) * 0.15); });
}

function build({ anim, lv, world, group }) {
  const r = rng(41), still = bag(), glow = bag(), afloat = bag();
  const add = (o) => { group.add(o); return o; };
  const land = ground(lv); add(land.mesh);
  const wet = water(); add(wet.mesh); state.water = wet;
  state.dome = dome(); add(state.dome.mesh);

  const clear = (x, z, pad) => lv.sheets.every((s) => s.pts.every((p) => Math.hypot(p[0] - x, p[2] - z) > pad))
    && world.movers.every((m) => !m.b || [0, 0.25, 0.5, 0.75, 1].every((k) => Math.max(Math.abs(x - m.a[0] - (m.b[0] - m.a[0]) * k) - (m.hw || 0), Math.abs(z - m.a[2] - (m.b[2] - m.a[2]) * k) - (m.hd || 0)) > pad * 0.6));

  // 枯れ草の株と、水が来てからの葦・睡蓮
  const tuft = bag();
  for (let i = 0; i < 4; i++) { const a = i * 1.6, l = 0.3 + (i % 3) * 0.1; tuft.put(G.blade, at(Math.sin(a) * 0.09, l / 2, Math.cos(a) * 0.09, a, 0.05, l, 0.03, 0.35, 0), '#ffffff'); }
  const tufts = new THREE.InstancedMesh(tuft.geo(), paintMat(), 780); let n = 0;
  const tc = C('#000');
  for (let i = 0; i < 12000 && n < 780; i++) {
    const x = -56 + r() * 96, z = -54 + r() * 94;
    if (noise(x * 0.7, z * 0.7) < -0.05 || !clear(x, z, 1.9)) continue;
    const y = land.height(x, z), wetz = x < 16 || z < 18;
    tufts.setMatrixAt(n, at(x, y - 0.02, z, r() * 6, 0.8 + r() * 0.9, wetz ? 1.3 + r() * 1.1 : 0.7 + r() * 0.8, 0.8 + r() * 0.9));
    tufts.setColorAt(n++, tc.set(wetz ? ['#6aa030', '#4a8a28', '#8ab838'][i % 3] : ['#e8c060', '#c89c38', '#f0d880'][i % 3]));
  }
  tufts.count = n; tufts.receiveShadow = true; add(tufts);

  const pad = new THREE.CircleGeometry(0.5, 14, 0.25, Math.PI * 2 - 0.5); pad.rotateX(-Math.PI / 2);
  const flower = bag();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; flower.put(G.blade, at(Math.sin(a) * 0.08, 0.07, Math.cos(a) * 0.08, a, 0.08, 0.17, 0.04, 0.9), i & 1 ? '#ffffff' : '#ffc8dc'); }
  flower.put(G.ball, at(0, 0.07, 0, 0, 0.1, 0.07, 0.1), '#ffc020');
  const pads = new THREE.InstancedMesh(pad, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, side: THREE.DoubleSide }), 560);
  const blooms = new THREE.InstancedMesh(flower.geo(), paintMat(), 140), spots = [];
  let np = 0, nf = 0;
  for (let i = 0; i < 9000 && np < 560; i++) {
    const cx = -34 + r() * 56, cz = -36 + r() * 58;
    if (noise(cx * 1.3 + 4, cz * 1.3) < 0.1) continue;
    const x = cx + (r() - 0.5), z = cz + (r() - 0.5);
    if (!clear(x, z, 1.75) || land.height(x, z) > -0.3 || (x > 15 && z > 20)) continue;
    spots.push([x, z, 0.35 + r() * 0.6, r() * 6]);
    pads.setColorAt(np, tc.set(['#4aa838', '#2e8a3a', '#7abc30', '#a8b838'][np % 4])); np++;
    if (nf < 140 && i % 3 === 0) spots[spots.length - 1].push(nf++);
  }
  pads.count = np; blooms.count = nf; add(pads); add(blooms);
  anim.push((t) => {
    const y = state.level + 0.012, show = smooth(-0.56, -0.4, state.level);
    pads.visible = blooms.visible = show > 0;
    if (!show) return;
    spots.forEach(([x, z, s, a, f], i) => {
      pads.setMatrixAt(i, at(x, y + Math.sin(t * 1.4 + a) * 0.006, z, a, s * show));
      if (f !== undefined) blooms.setMatrixAt(f, at(x + 0.1, y, z - 0.1, a, show));
    });
    pads.instanceMatrix.needsUpdate = blooms.instanceMatrix.needsUpdate = true;
  });

  // 村の垣: 杭と編んだ横木
  for (const s of road(lv, 'earth')) for (const v of [0, 1]) {
    const p = line(s, v, 40);
    for (let i = 1; i < p.length - 1; i++) {
      still.put(G.cyl, at(p[i].x, p[i].y + 0.14, p[i].z, 0, 0.07, 0.36 + (i % 3) * 0.04, 0.07), '#8a5a2a');
      const d = p[i + 1].clone().sub(p[i]), mid = p[i].clone().add(p[i + 1]).multiplyScalar(0.5);
      for (const [h, side] of [[0.09, 1], [0.2, -1], [0.27, 1]]) still.put(G.box, at(mid.x + (i & 1 ? side : -side) * d.z * 0.06, mid.y + h, mid.z - (i & 1 ? side : -side) * d.x * 0.06, Math.atan2(d.x, d.z), 0.035, 0.045, d.length() * 1.08), h > 0.15 ? '#c89850' : '#a87830');
    }
  }
  // 泥道の踏み石と足もと、葦の道の束
  for (const s of road(lv, 'mud')) {
    const p = line(s, 0.5, 26);
    for (let i = 2; i < p.length - 2; i++) still.put(G.cyl, at(p[i].x + (i % 2 ? 0.28 : -0.28), p[i].y + 0.008, p[i].z, i, 0.34, 0.02, 0.26), '#6a4428');
    for (const v of [0, 1]) for (const q of line(s, v, 24)) still.put(G.ball, at(q.x, q.y - 0.02, q.z, r() * 6, 0.42, 0.18, 0.32), r() < 0.5 ? '#5a3a20' : '#4a6a24');
  }
  for (const skin of ['reed', 'papyrus']) for (const s of road(lv, skin)) {
    for (const v of [0, 1]) { const p = line(s, v, 26); for (let i = 0; i < p.length - 1; i++) { const d = p[i + 1].clone().sub(p[i]), m = p[i].clone().add(p[i + 1]).multiplyScalar(0.5); still.put(G.cyl, at(m.x, m.y + 0.02, m.z, Math.atan2(d.x, d.z), 0.17, d.length() * 1.05, 0.17, Math.PI / 2), i & 1 ? '#c8b050' : '#a89038'); still.put(G.ring, at(p[i].x, p[i].y + 0.02, p[i].z, Math.atan2(d.x, d.z), 0.22, 0.22, 0.6), '#5a3a1c'); } }
  }
  // 舟の甲板の道は、舟べりとへさきをつける
  for (const s of road(lv, 'deck')) {
    for (const v of [0, 1]) { const p = line(s, v, 20); for (let i = 0; i < p.length - 1; i++) { const d = p[i + 1].clone().sub(p[i]), m = p[i].clone().add(p[i + 1]).multiplyScalar(0.5); still.put(G.box, at(m.x, m.y - 0.02, m.z, Math.atan2(d.x, d.z), 0.14, 0.13, d.length() * 1.06), '#c87830'); still.put(G.box, at(m.x, m.y - 0.3, m.z, Math.atan2(d.x, d.z), 0.1, 0.44, d.length() * 1.06), i % 2 ? '#1c6a78' : '#e8d8b0'); } }
    for (const [u, k] of [[0, -1], [1, 1]]) {
      const a = V3(...s.at(u, 0.5)), b = V3(...s.at(u - k * 0.08, 0.5)), d = a.clone().sub(b).normalize();
      still.put(G.cone, at(a.x + d.x * 0.45, a.y + 0.06, a.z + d.z * 0.45, Math.atan2(d.x, d.z), 0.6, 1.1, 0.3, 1.2), '#8a4a20');
    }
    for (let i = 0; i < 3; i++) {
      const u = 0.2 + i * 0.3, side = i & 1, p = V3(...s.at(u, side ? 0.04 : 0.96));
      if (i === 1) basket(still, p.x, p.y, p.z, 0.8, r() < 0.5 ? '#e86020' : '#d8d0a0', r);
      else { still.put(G.cyl, at(p.x, p.y + 0.12, p.z, r() * 3, 0.24, 0.55, 0.24, Math.PI / 2), CLOTH[Math.floor(r() * 8)]); still.put(G.ball, at(p.x, p.y + 0.3, p.z, 0, 0.3, 0.22, 0.3), CLOTH[Math.floor(r() * 8)]); }
    }
  }
  // 浅瀬の砂の縁
  for (const s of road(lv, 'sand')) for (const v of [0, 1]) for (const q of line(s, v, 30)) {
    still.put(G.ball, at(q.x + (r() - 0.5) * 0.4, q.y - 0.16, q.z + (r() - 0.5) * 0.4, r() * 6, 0.8, 0.24, 0.6), r() < 0.5 ? '#e8cc90' : '#d8b878');
    if (r() < 0.25) still.put(G.dot, at(q.x, q.y + 0.01, q.z, r() * 6, 0.12, 0.07, 0.1), '#fff4e0');
  }
  // 坂は石と土の縁、灯の柱
  for (const s of road(lv, 'climb')) {
    for (const v of [0, 1]) for (const q of line(s, v, 44)) still.put(G.ball, at(q.x, q.y - 0.05, q.z, r() * 6, 0.34, 0.24, 0.3), r() < 0.5 ? '#8a5a3a' : '#a87850');
    for (let i = 1; i < 8; i++) { const p = V3(...s.at(i / 8, i & 1 ? 0 : 1)); lamp(p.x, p.y, p.z, 0.85); }
  }
  function lamp(x, y, z, h) {
    still.put(G.cyl, at(x, y + h / 2, z, 0, 0.06, h, 0.06), '#4a2c16');
    glow.put(G.ball, at(x, y + h + 0.08, z, 0, 0.17, 0.22, 0.17), '#ffc050');
    still.put(G.cone, at(x, y + h + 0.24, z, 0, 0.3, 0.14, 0.3), '#7a4a20');
    state.lamps.push([x, y + h + 0.08, z]);
  }

  // 朝の村
  for (const [x, z, s, ry] of [[34.6, 27.5, 1, -1.2], [30.6, 25.2, 0.85, 0.2], [34.4, 33.6, 0.9, -2.2], [25.6, 33, 0.95, 2.6], [21.5, 33.2, 0.75, 2.9], [23.5, 23.2, 0.8, 0.3], [18, 32, 0.7, 3], [36.5, 22, 0.8, -0.8]]) hut(still, x, land.height(x, z), z, s, ry, r);
  for (const [x, z, ry] of [[32.2, 28.2, -0.7], [27.9, 32.2, 2.3], [31.5, 33, 3.6], [22, 25.8, 0.4], [18.6, 30, 2.6], [25.8, 25.6, 0.9]]) person(still, at(x, clear(x, z, 1.4) ? land.height(x, z) : 0, z, ry), r, {});
  for (const [x, z] of [[32.8, 31.8], [28.2, 27.4], [32.6, 29.6], [26, 29.8]]) basket(still, x, 0, z, 0.9, ['#e8c040', '#d86020', '#8a9a30'][Math.floor(r() * 3)], r);
  // 草原の傘の木
  for (const [x, z, s] of [[38.5, 29.5, 1.35], [28, 38, 1.15], [18.5, 36.5, 1], [29, 18.5, 1.05], [40, 17, 1.3], [33, 13, 1], [15, 35.5, 0.8], [23, 39, 0.9], [24.5, 9, 1.1], [36, 4, 1.2]]) umbrella(still, x, land.height(x, z), z, s, r);
  morning({ anim, r, land, clear, group: add(new THREE.Group()) });

  // 太鼓の広場
  drum(still, 17.4, 0, 24.4, 1.7); person(still, at(18.5, 0, 24.3, -1.5), r, { up: true, cloth: '#d8402c' });
  drum(still, 11.3, 0, 27.6, 1.1); person(still, at(10.4, 0, 27.8, 1.8), r, { reach: true });
  for (const [x, z, ry] of [[11.4, 24.8, 1], [17.4, 28.6, -2], [10.8, 20.5, 1.6], [18, 17.5, -1.5]]) person(still, at(x, -0.1, z, ry), r, { up: ry > 0 });

  // 荷の舟の広場
  for (const [x, z] of [[-0.4, -1.75], [0.7, -1.6], [-1.7, -0.9], [1.6, 1.4], [-0.6, 2.05]]) basket(still, x, 0, z, 1, r() < 0.5 ? '#e8c040' : '#c83020', r);
  drum(still, 1.75, 0, -0.9, 1); still.put(G.box, at(-1.4, 0.2, 1.6, 0.6, 1.1, 0.1, 0.6), '#8a5a30'); still.put(G.box, at(-1.4, 0.33, 1.6, 0.6, 1, 0.16, 0.5), '#d8402c');

  // 水面の生きものと草の島
  const isle = (x, z, s) => {
    afloat.put(G.ball, at(x, -0.42, z, r() * 6, s * 2, 0.55, s * 1.5), '#5a7a28');
    for (let i = 0; i < 22 * s; i++) { const a = r() * 6, d = Math.sqrt(r()) * s * 0.8, h = 0.4 + r() * 0.9; afloat.put(G.blade, at(x + Math.sin(a) * d, -0.2 + h / 2, z + Math.cos(a) * d, a, 0.08, h, 0.05, (r() - 0.5) * 0.4), i % 3 ? '#4a8a28' : '#90b038'); if (i % 5 === 0) afloat.put(G.ball, at(x + Math.sin(a) * d, -0.1 + h, z + Math.cos(a) * d, 0, 0.24, 0.3, 0.24), '#c8c060'); }
  };
  for (const [x, z, s] of [[18.5, 10, 1.6], [9.5, 12, 1.4], [8.6, 7.6, 0.9], [20, 3, 1.8], [8, -5, 1.6], [-11, 8, 2], [-1, -9, 1.3], [-13, -4, 2.2], [1, -18, 2.4], [-11, -22, 1.8], [-24, -9, 2], [-27, -17, 1.6], [-8, -28, 2.3], [-24, -33, 1.7], [-33, -20, 2], [10, -13, 2.2], [3, -30, 2]]) if (clear(x, z, s + 1)) isle(x, z, s);

  const beast = (x, z, ry, s) => {
    const b = bag(), col = '#3a2a22';
    b.put(G.ball, at(0, 0, 0, 0, 1.3, 0.95, 1.9), col);
    b.put(G.ball, at(0, 0.25, 1.05, 0, 0.82, 0.7, 0.85), col);
    b.put(G.ball, at(0, 0.12, 1.45, 0, 0.45, 0.42, 0.55), '#5a4438');
    for (const k of [-1, 1]) {
      b.put(G.ball, at(k * 0.3, 0.64, 0.92, 0, 0.17, 0.24, 0.1), col);
      b.put(G.ball, at(k * 0.2, 0.52, 1.33, 0, 0.14), '#fff8f0'); b.put(G.dot, at(k * 0.21, 0.53, 1.41, 0, 0.07), '#100808');
      for (let i = 0; i < 4; i++) b.put(G.cone, at(k * (0.3 + i * 0.13), 0.6 + i * i * 0.025, 1.0, 0, 0.15 - i * 0.02, 0.24, 0.15 - i * 0.02, 0, -k * (1.4 - i * 0.4)), '#e8dcc0');
    }
    const o = add(b.mesh(paintMat())); o.position.set(x, -0.35, z); o.rotation.y = ry; o.scale.setScalar(s);
    const ph = r() * 6; anim.push((t) => { o.position.y = -0.37 + state.level * 0.3 + Math.sin(t * 0.8 + ph) * 0.06; });
  };
  beast(-9, -8.5, 1, 1.05); beast(-11.5, -9.8, 0.6, 0.9); beast(-15, -8.4, 1.4, 1);

  // 水から顔を出すカバ。耳と目と鼻を上に出し、大あくび。まわりに水の輪
  const round = new THREE.SphereGeometry(0.5, 12, 8), hide = '#6e5466', pink = '#e08c98';
  const ringMat = new THREE.MeshBasicMaterial({ color: '#fff4ec', transparent: true, opacity: 0.8, depthWrite: false });
  const hippo = (x, z, ry, s, yawns) => {
    const head = bag(), jaw = bag();
    head.put(round, at(0, -0.05, -0.55, 0, 1.55, 0.85, 1.25), hide);
    for (const k of [-1, 1]) {
      head.put(round, at(k * 0.62, 0.76, -0.9, 0, 0.21, 0.34, 0.15, 0, -k * 0.45), hide); head.put(round, at(k * 0.62, 0.76, -0.82, 0, 0.1, 0.2, 0.07, 0, -k * 0.45), pink);
      head.put(round, at(k * 0.34, 0.46, -0.36, 0, 0.42, 0.38, 0.46), hide);
      head.put(G.ball, at(k * 0.36, 0.57, -0.17, 0, 0.19, 0.15, 0.12), '#fff8f0'); head.put(G.ball, at(k * 0.36, 0.56, -0.11, 0, 0.1, 0.1, 0.08), '#140808');
      head.put(G.box, at(k * 0.37, 0.67, -0.14, 0, 0.27, 0.07, 0.13, 0, -k * 0.25), '#4a3446');
    }
    // 上あご（付け根が原点）
    jaw.put(round, at(0, 0.14, 0.62, 0, 1.3, 0.46, 1.3), hide); jaw.put(round, at(0, 0.18, 1.02, 0, 1.62, 0.5, 0.8), hide); jaw.put(round, at(0, 0.02, 0.7, 0, 1.3, 0.22, 1.2), pink);
    for (const k of [-1, 1]) {
      jaw.put(round, at(k * 0.4, 0.43, 1.18, 0, 0.42, 0.32, 0.38), hide); jaw.put(G.ball, at(k * 0.4, 0.57, 1.24, 0, 0.22, 0.1, 0.18), '#2a1420'); jaw.put(G.ball, at(k * 0.45, 0.32, 1.38, 0, 0.3, 0.14, 0.1), '#a87888');
      jaw.put(G.cone, at(k * 0.42, -0.14, 1.02, 0, 0.15, 0.3, 0.15, Math.PI), '#fff8e8');
    }
    const g = new THREE.Group(), up = jaw.mesh(paintMat());
    const low = bag();
    low.put(round, at(0, -0.2, 0.55, 0, 1.34, 0.42, 1.25), hide); low.put(round, at(0, -0.07, 0.58, 0, 1.12, 0.2, 1.02), pink); low.put(round, at(0, 0.0, 0.62, 0, 0.62, 0.14, 0.72), '#c05868');
    for (const k of [-1, 1]) { low.put(G.cone, at(k * 0.4, 0.16, 0.96, 0, 0.19, 0.44, 0.19, 0, -k * 0.2), '#fff8e8'); low.put(G.cone, at(k * 0.15, 0.08, 1.08, 0, 0.1, 0.22, 0.1), '#fff8e8'); }
    g.add(head.mesh(paintMat()), up, low.mesh(paintMat())); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); add(g);
    const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.022, 3, 40), ringMat); m.rotation.x = -Math.PI / 2; m.userData.fx = true; add(m); return m; });
    const ph = r() * 6;
    anim.push((t) => {
      const open = yawns ? Math.max(state.yawn, smooth(0.2, 0.9, Math.sin(t * 0.9 + ph))) : 0;
      g.position.y = state.level + 0.1 + open * 0.14 + Math.sin(t * 1.1 + ph) * 0.03;
      up.rotation.x = -open * 0.5; g.rotation.x = -open * 0.08;
      rings.forEach((m, i) => { const q = (t * 0.28 + i / 3 + ph) % 1; m.position.set(x + Math.sin(ry) * 0.3 * s, state.level + 0.025, z + Math.cos(ry) * 0.3 * s); m.scale.setScalar(s * (1 + q * 1.25)); m.visible = state.level > -0.45; });
    });
  };
  hippo(-21.1, -19.6, 0.85, 1.65, true); hippo(-23.6, -15.4, 0.6, 0.85, false); hippo(-14.6, -24.4, 0.5, 1.2, false); hippo(-24.5, -12.5, 1.1, 0.9, false);

  // 水鳥の群れ。首と脚と広げた翼。玉が近づくか、カバが泳ぎだすと舞い上がる
  const bird = bag(), leg = bag();
  bird.put(G.ball, at(0, 0, 0, 0, 0.17, 0.16, 0.38), '#ffffff'); bird.put(G.cone, at(0, 0.01, -0.22, 0, 0.1, 0.18, 0.05, -Math.PI / 2), '#e8e4dc');
  bird.put(G.cyl, at(0, 0.09, 0.19, 0, 0.045, 0.18, 0.045, 0.75), '#ffffff'); bird.put(G.cyl, at(0, 0.21, 0.24, 0, 0.04, 0.14, 0.04, -0.15), '#ffffff');
  bird.put(G.ball, at(0, 0.29, 0.26, 0, 0.085, 0.085, 0.11), '#ffffff'); bird.put(G.cone, at(0, 0.28, 0.37, 0, 0.038, 0.17, 0.038, Math.PI / 2 + 0.1), '#f0a020');
  for (const s of [-1, 1]) { bird.put(G.dot, at(s * 0.042, 0.305, 0.285, 0, 0.025), '#101010'); leg.put(G.cyl, at(s * 0.045, -0.13, 0, 0, 0.022, 0.28, 0.022), '#d86820'); leg.put(G.box, at(s * 0.045, -0.27, 0.03, 0, 0.05, 0.012, 0.09), '#d86820'); }
  const span = [[0, 0.1], [0.3, 0.13], [0.64, -0.02], [0.52, -0.03], [0.58, -0.11], [0.42, -0.09], [0.45, -0.18], [0.27, -0.11], [0, -0.12]];
  const tri = THREE.ShapeUtils.triangulateShape(span.map(([x, z]) => new THREE.Vector2(x, z)), []);
  const wing = new THREE.BufferGeometry().setFromPoints(tri.flat().map((i) => V3(span[i][0], 0, span[i][1]))); wing.computeVertexNormals();
  wing.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tri.flat().flatMap((i) => { const c = C(span[i][0] > 0.4 ? '#2a2830' : '#fbf8f2'); return [c.r, c.g, c.b]; })), 3));
  const birds = new THREE.InstancedMesh(bird.geo(), paintMat(), 36), legs = new THREE.InstancedMesh(leg.geo(), paintMat(), 36);
  const wings = new THREE.InstancedMesh(wing, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.7, emissive: '#403830' }), 72);
  const flock = Array.from({ length: 36 }, (_, i) => { const c = [[-18.4, -28], [-25.6, -21], [-24, -27]][i % 3]; return [c[0] + (r() - 0.5) * 3.2, c[1] + (r() - 0.5) * 2.6, r() * 6, r(), 0]; });
  for (const o of [birds, legs, wings]) { o.frustumCulled = false; add(o); }
  anim.push((t, w) => {
    const b = w.ball, swim = w.movers.find((m) => m.skin === 'hippo');
    birds.visible = legs.visible = wings.visible = b.z < -9 && b.x > -30;
    flock.forEach((q, i) => {
      const [x, z, a, k] = q;
      if (!q[4] && (Math.hypot(b.x - x, b.z - z) < 3 || (swim.going && swim.s > 0.04 && b.z < -12))) q[4] = w.t + k * 1.6;
      if (q[4] > w.t + 2) q[4] = 0;
      const f = q[4] ? Math.max(0, w.t - q[4]) : 0, up = Math.min(2.6 + k * 1.4, f * (0.8 + k * 0.7)), ang = a + f * 0.3;
      const away = Math.min(7, f * 0.8), px = x + Math.sin(ang) * Math.min(1.5, f * 0.6) - away * 0.707, pz = z + Math.cos(ang) * Math.min(1.5, f * 0.6) - away * 0.707, y = state.level + (f ? 0.5 : 0.56) + up, ry = f ? -2.36 + Math.sin(ang) * 0.9 : a;
      const sc = 1.9 + k * 0.5;
      birds.setMatrixAt(i, at(px, y, pz, ry, sc, sc, sc, f ? -0.2 : 0));
      legs.setMatrixAt(i, at(px, y, pz, ry, sc, sc, sc, f ? 1.3 : 0));
      const flap = f ? Math.sin(t * 9 + a * 5) * 0.75 + 0.15 : -1.45;
      for (const s of [0, 1]) wings.setMatrixAt(i * 2 + s, at(px, y + 0.06 * sc, pz, ry, (s ? -sc : sc) * (f ? 1.25 : 0.4), sc, sc * (f ? 1 : 0.8), 0, s ? -flap : flap));
    });
    birds.instanceMatrix.needsUpdate = legs.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
  });

  // 一緒に移る舟の列
  const canoe = () => {
    const b = bag(); hull(b, 3.4, 0.46, 0.34, false);
    person(b, at(0, -0.02, -1, 0), r, { reach: true }); person(b, at(0, -0.02, 0.9, 0), r, { sit: true });
    basket(b, 0, -0.02, 0, 0.8, r() < 0.5 ? '#e8c040' : '#c83020', r); b.put(G.cyl, at(0.34, 0.2, -0.95, 0, 0.04, 1.2, 0.04, 0, -0.7), '#c89858'); b.put(G.box, at(0.72, -0.25, -0.95, 0, 0.16, 0.34, 0.03, 0, -0.7), '#c89858');
    return add(b.mesh(paintMat(), false));
  };
  const lanes = [
    [[20, 14], [18, 4], [10, -4], [6, -14], [-2, -22], [-12, -28], [-22, -34], [-31, -35]],
    [[4, 14], [7, 2], [3, -10], [-3, -16], [-2, -30], [-15, -36], [-28, -40]],
  ].map((p) => new THREE.CatmullRomCurve3(p.map(([x, z]) => V3(x, 0, z))));
  const fleet = [];
  lanes.forEach((c, j) => { for (let i = 0; i < 7; i++) fleet.push([canoe(), c, i / 7 + j * 0.06]); });
  anim.push((t) => {
    for (const [o, c, k] of fleet) {
      const u = (k + t * 0.006) % 1, p = c.getPointAt(u), d = c.getTangentAt(u);
      o.position.set(p.x, state.level + 0.28 + Math.sin(t * 2 + k * 40) * 0.02, p.z); o.rotation.y = Math.atan2(d.x, d.z);
      o.visible = state.level > -0.45 && u > 0.01 && u < 0.99;
    }
  });

  // 浅瀬で待つ人たち（手を振る）
  const wait = [];
  for (const [x, z, ry] of [[-23.4, -22.2, 0.8], [-24.8, -21.9, 0.5], [-26.6, -25.4, 1], [-22, -27, 1.1], [-25.4, -31, 0.7], [-29.6, -26.8, 1.2], [-27.8, -23.8, 0.6]]) {
    const b = bag(); person(b, at(0, 0, 0), r, { up: r() < 0.6 }); const o = add(b.mesh(paintMat())); o.position.set(x, -0.2, z); o.rotation.y = ry; wait.push([o, r() * 6]);
  }
  anim.push((t) => { for (const [o, a] of wait) { o.position.y = -0.2 + Math.abs(Math.sin(t * 3 + a)) * 0.08; o.rotation.z = Math.sin(t * 3 + a) * 0.08; } });

  // 丘の村
  const ex = END[0], ez = END[1];
  for (const [a, d, s] of [[3.0, 6.4, 1.05], [3.55, 6.7, 0.9], [4.1, 6.4, 1.2], [4.7, 6.6, 0.9], [5.25, 6.8, 1], [2.4, 6.8, 0.8], [5.85, 7, 0.75]]) { const x = ex + Math.sin(a) * d, z = ez + Math.cos(a) * d; hut(still, x, land.height(x, z) - 0.1, z, s, a + Math.PI, r); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, x = ex + Math.sin(a) * 4.45, z = ez + Math.cos(a) * 4.45; if (clear(x + Math.sin(a) * 0.4, z + Math.cos(a) * 0.4, 0.9) || i % 3 === 0 && a > 1.4) lamp(x, TOP, z, i & 1 ? 0.7 : 1.1); }
  for (const [a, d, s] of [[1.2, 7.6, 0.6], [1.75, 8.4, 0.7], [5.0, 8.8, 0.65], [6.3, 8.2, 0.6]]) { const x = ex + Math.sin(a) * d, z = ez + Math.cos(a) * d; if (clear(x, z, 2)) hut(still, x, land.height(x, z) - 0.1, z, s, a + Math.PI, r); }
  for (let i = 0; i < 150; i++) {
    const a = r() * 6.3, d = 5.5 + r() * 7, x = ex + Math.sin(a) * d + (i % 3 ? 0 : 7), z = ez + Math.cos(a) * d + (i % 3 ? 0 : 6), y = land.height(x, z);
    if (y < -0.3 || !clear(x, z, 1.8)) continue;
    const q = 0.3 + r() * 0.7;
    still.put(G.ball, at(x, y + q * 0.15, z, r() * 6, q * 1.3, q * 0.8, q), ['#5a6a2a', '#7a7a30', '#4a5a28', '#9a6a40'][i % 4]);
    if (i % 17 === 0 && d > 7) lamp(x, y, z, 0.6);
  }
  drum(still, ex - 2.6, TOP, ez - 1.2, 1.4); drum(still, ex - 1.4, TOP, ez - 2.8, 1.1); drum(still, ex - 3.1, TOP, ez + 0.4, 0.9);
  const dancers = [];
  for (const [x, z] of [[-2.7, 1.6], [-1.9, -1.6], [0.2, -3.2], [1.7, -2.7], [-3.4, -0.4], [2.7, -1.6], [-0.7, -3.4]]) {
    const b = bag(); person(b, at(0, 0, 0), r, { up: true }); const o = add(b.mesh(paintMat())); o.position.set(ex + x, TOP, ez + z); o.scale.setScalar(1.15); dancers.push([o, Math.atan2(-x, -z), r() * 6]);
  }
  anim.push((t, w) => { const k = w.done ? 2 : 1; for (const [o, ry, a] of dancers) { o.position.y = TOP + Math.abs(Math.sin(t * 4 + a)) * 0.13 * k; o.rotation.set(0, ry + Math.sin(t * 2 + a) * 0.6, Math.sin(t * 4 + a) * 0.1, 'YXZ'); } });

  homecoming({ anim, r, land, group });

  // 隠れた遊び: 水の中の月、草の中の亀、屋根の猫
  still.put(G.ball, at(-30.5, -0.2, -13, 0.5, 0.9, 0.42, 1.1), '#5a6a30'); still.put(G.ball, at(-30, -0.1, -12.3, 0, 0.3), '#8aa040'); for (const k of [-1, 1]) still.put(G.dot, at(-30 + k * 0.1, -0.02, -12.15, 0, 0.07), '#100808');
  for (let i = 0; i < 6; i++) still.put(G.ball, at(-30.5 + Math.sin(i) * 0.25, 0.02, -13 + Math.cos(i) * 0.3, 0, 0.2, 0.08, 0.2), '#7a8a40');
  { const x = 34.6, z = 27.5, y = land.height(x, z) + 2.35; still.put(G.ball, at(x, y, z, 0, 0.3, 0.24, 0.46), '#e8883c'); still.put(G.ball, at(x, y + 0.2, z + 0.2, 0, 0.26), '#e8883c'); for (const k of [-1, 1]) still.put(G.cone, at(x + k * 0.08, y + 0.36, z + 0.2, 0, 0.1, 0.12, 0.1), '#e8883c'); }
  for (let i = 0; i < 5; i++) { const x = 17 - i * 0.45, z = 3.6 + (i & 1) * 0.2; still.put(G.ball, at(x, -0.12, z, 0, i ? 0.22 : 0.3, i ? 0.18 : 0.26, i ? 0.28 : 0.4), '#f8d040'); still.put(G.cone, at(x - 0.14, -0.06, z, 0, 0.09, 0.12, 0.09, 0, Math.PI / 2), '#e86020'); }

  // 丘の岸を石と草でふちどる
  for (let i = 0; i < 110; i++) {
    const a = i / 110 * Math.PI * 2;
    let d = 4;
    while (d < 24 && land.height(END[0] + Math.sin(a) * d, END[1] + Math.cos(a) * d) > -0.3) d += 0.25;
    const x = END[0] + Math.sin(a) * d, z = END[1] + Math.cos(a) * d;
    if (!clear(x, z, 1.8)) continue;
    afloat.put(G.ball, at(x, -0.24, z, r() * 6, 0.9 + r() * 0.8, 0.34, 0.7 + r() * 0.5), ['#a8743c', '#8a6a34', '#b88a50'][i % 3]);
    for (let j = 0; j < 3; j++) { const h = 0.4 + r() * 0.6; afloat.put(G.blade, at(x + (r() - 0.5), -0.25 + h / 2, z + (r() - 0.5), r() * 6, 0.07, h, 0.05, (r() - 0.5) * 0.4), j ? '#5a8a2a' : '#a0a838'); }
  }
  add(afloat.mesh(paintMat(), false));
  add(still.mesh(paintMat()));
  const lit = add(glow.mesh(glowMat(), false)); lit.userData.fx = true;
  // 灯のまわりの光の輪
  const halo = canvasTex(128, (q, s) => { const k = q.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); k.addColorStop(0, 'rgba(255,200,110,.9)'); k.addColorStop(1, 'rgba(255,160,60,0)'); q.fillStyle = k; q.fillRect(0, 0, s, s); });
  const hg = new THREE.BufferGeometry().setFromPoints(state.lamps.map((p) => V3(...p)));
  const halos = new THREE.Points(hg, new THREE.PointsMaterial({ map: halo, size: 2.2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.2, fog: false }));
  halos.userData.fx = true; add(halos); state.halos = halos.material;

  const trail = lv.sheets.filter((s) => !s.round).flatMap((s) => [0, 1].flatMap((v) => line(s, v, 7).map((p) => p.setY(p.y + 0.25))));
  // 舟とカバで渡った水の上
  for (const [a, b] of [[[14, 13.9], [14, 6]], [[-6.1, 1.5], [-6.1, -15]], [[-18.1, -14.6], [-18.1, -24]]]) {
    for (let i = 1; i < 12; i++) trail.push(V3(a[0], 0.2, a[1]).lerp(V3(b[0], 0.2, b[1]), i / 12));
  }
  const trailMat = new THREE.PointsMaterial({ map: halo, size: 9, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false });
  const lights = new THREE.Points(new THREE.BufferGeometry().setFromPoints(trail), trailMat); lights.userData.fx = true; add(lights); state.trail = trailMat;

  // 夕日と遠い丘の影。玉についてきて、奥に残る
  const far = new THREE.Group();
  const disc = canvasTex(256, (q, s) => { const k = q.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); k.addColorStop(0, 'rgba(255,250,200,1)'); k.addColorStop(0.34, 'rgba(255,196,80,1)'); k.addColorStop(0.38, 'rgba(255,130,50,.6)'); k.addColorStop(1, 'rgba(255,90,40,0)'); q.fillStyle = k; q.fillRect(0, 0, s, s); });
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc, fog: false, depthWrite: false, transparent: true })); sun.position.set(-56, 4.5, -56); sun.scale.set(40, 40, 1); sun.userData.fx = true; far.add(sun);
  const ridge = new THREE.Shape([V3(-90, -2, 0), ...Array.from({ length: 37 }, (_, i) => V3(-90 + i * 5, 0.8 + Math.abs(noise(i * 1.9, i * 0.7)) * 3 + (i % 4 === 0 ? 1.2 : 0), 0)), V3(90, -2, 0)].map((p) => new THREE.Vector2(p.x, p.y)));
  const hills = new THREE.Mesh(new THREE.ShapeGeometry(ridge), new THREE.MeshBasicMaterial({ color: '#5a2a48', fog: false, transparent: true })); hills.position.set(-50, -0.6, -50); hills.rotation.y = Math.PI / 4; hills.userData.fx = true; far.add(hills);
  add(far); state.far = far; state.sun = sun; state.hills = hills.material;
}

/* ---------- 動くもの ---------- */
function mover(m, { anim }) {
  const r = rng(m.hw * 100 + 3), b = bag();
  if (m.type === 'slider') {
    b.put(G.ball, at(0, 0.24, 0, 0, 0.34, 0.32, 0.44), '#f4ecd8'); b.put(G.ball, at(0, 0.44, 0.17, 0, 0.2), '#f4ecd8');
    b.put(G.cone, at(0, 0.42, 0.3, 0, 0.08, 0.13, 0.08, Math.PI / 2), '#f0a020'); b.put(G.box, at(0, 0.57, 0.16, 0, 0.04, 0.1, 0.13), '#d82818');
    b.put(G.cone, at(0, 0.36, -0.25, 0, 0.16, 0.3, 0.1, -0.7), '#a85828');
    for (const k of [-1, 1]) { b.put(G.dot, at(k * 0.085, 0.47, 0.23, 0, 0.045), '#100808'); b.put(G.cyl, at(k * 0.08, 0.06, 0, 0, 0.04, 0.14, 0.04), '#f0a020'); }
    const o = b.mesh(paintMat());
    anim.push((t) => { o.position.set(m.px, m.py, m.pz); o.rotation.set(Math.max(0, Math.sin(t * 8)) * 0.2, Math.atan2(m.vx || 0, m.vz || 0.01), 0, 'YXZ'); });
    return o;
  }
  if (m.type !== 'tray') return null;
  const o = new THREE.Group(), dir = Math.atan2(m.b[0] - m.a[0], m.b[2] - m.a[2]);
  const paddles = [];
  const paddle = (x, z, side, len) => {
    const p = bag(); oar(p, side, len);
    const q = p.mesh(paintMat()); q.position.set(x, 0.42, z); o.add(q); paddles.push(q);
  };
  if (m.skin === 'dugout') {
    hull(b, m.hd * 2 + 1.5, m.hw + 0.12, 0.42, false);
    person(b, at(0, 0, -m.hd - 0.35, 0), r, { reach: true, cloth: '#1c8a78' });
    paddle(0.3, -m.hd - 0.35, 1, 1.1);
  } else if (m.skin === 'great') {
    greatBoat(b, r, m.hw, m.hd, paddle);
  } else {
    // カバの背。玉は平らな背に乗る
    const hide = '#7a5c6a', pink = '#c89098', round = new THREE.SphereGeometry(0.5, 20, 10);
    b.put(round, at(0, -0.46, -0.1, 0, m.hw * 2.6, 0.92, m.hd * 2.6), hide);
    b.put(round, at(0, -0.4, 0, 0, m.hw * 2.6, 0.68, m.hd * 2.5), '#68485a');
    b.put(round, at(0, -0.16, 0, 0, m.hw * 2.3, 0.3, m.hd * 2.2), '#6e5262');
    b.put(round, at(0, -0.045, -0.1, 0, 0.34, 0.07, m.hd * 1.7), '#5a4252');
    b.put(G.cone, at(0, -0.1, -m.hd - 0.75, 0, 0.22, 0.6, 0.12, -Math.PI / 2), hide);
    const head = bag(), neck = new THREE.Matrix4().makeTranslation(0, 0, m.hd + 0.2).multiply(new THREE.Matrix4().makeScale(1.75, 1.5, 1.6)).multiply(new THREE.Matrix4().makeTranslation(0, 0, -m.hd - 0.2));
    head.put(round, at(0, 0.05, m.hd + 0.8, 0, 1.45, 0.95, 1.3), hide); head.put(round, at(0, -0.02, m.hd + 1.48, 0, 1.4, 0.68, 0.95), pink);
    for (const k of [-1, 1]) {
      head.put(round, at(k * 0.55, 0.68, m.hd + 0.55, 0, 0.36, 0.62, 0.2, 0, -k * 0.4), hide); head.put(round, at(k * 0.55, 0.68, m.hd + 0.46, 0, 0.19, 0.38, 0.08, 0, -k * 0.4), pink);
      head.put(G.ball, at(k * 0.34, 0.48, m.hd + 1.08, 0, 0.32), '#fff8f0'); head.put(G.dot, at(k * 0.35, 0.52, m.hd + 1.25, 0, 0.15), '#100808');
      head.put(G.ball, at(k * 0.34, 0.27, m.hd + 1.78, 0, 0.22, 0.14, 0.16), '#402830');
      head.put(G.box, at(k * 0.22, -0.2, m.hd + 1.9, 0, 0.13, 0.18, 0.06), '#fff8f0');
      b.put(round, at(k * (m.hw - 0.05), -0.04, -0.1, 0, 0.36, 0.3, m.hd * 1.9), '#7a5a6a');
    }
    for (const g of head.list) b.list.push(g.applyMatrix4(neck));
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) b.put(G.ball, at(k * (m.hw * 1.35 + (i & 1) * 0.2), -0.2, -m.hd + i * m.hd * 0.7, k * 0.3, 0.12, 0.06, 0.5), '#f4f8ff');
    b.put(G.ball, at(0.6, 0.06, -m.hd - 0.35, 0, 0.3, 0.24, 0.4), '#ffffff'); b.put(G.ball, at(0.6, 0.24, -m.hd - 0.22, 0, 0.17), '#ffffff'); b.put(G.cone, at(0.6, 0.22, -m.hd - 0.08, 0, 0.06, 0.18, 0.06, Math.PI / 2), '#f0a020');
  }
  const body = b.mesh(paintMat()); o.add(body); o.rotation.y = dir;
  let beat = 0, last = 0;
  anim.push((t) => {
    const dt = Math.max(0, Math.min(0.1, t - last)); last = t; beat += dt * (m.going ? 3.4 : 0.9);
    const bob = m.skin === 'hippo' ? Math.sin(t * 2) * 0.02 : 0;
    o.position.set(m.px, m.py + bob, m.pz);
    for (const q of paddles) { q.rotation.x = Math.sin(beat) * 0.6; q.position.y = 0.42 + Math.max(0, -Math.cos(beat)) * 0.14; }
  });
  return o;
}

/* ---------- 床の見た目 ---------- */
function floorTex(kind) {
  const t = canvasTex(512, (g, s) => {
    const r = rng(kind.length * 131 + 7);
    const fill = (c) => { g.fillStyle = c; g.fillRect(0, 0, s, s); };
    const specks = (n, cols, w) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(r() * s, r() * s, 1 + r() * w, 1 + r() * w * 0.6, r() * 3, 0, 7); g.fill(); } };
    if (kind === 'earth') { fill('#c88a50'); specks(2600, ['#b87840', '#d89c60', '#a86c38'], 5); specks(160, ['#e8c890'], 3); g.strokeStyle = 'rgba(110,60,25,.45)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += (r() - 0.5) * 40, y += (r() - 0.5) * 40); g.stroke(); } }
    else if (kind === 'mud') { fill('#8a5c34'); specks(1400, ['#70482a', '#a06c40', '#5a3a20'], 9); for (let i = 0; i < 26; i++) { const x = r() * s, y = r() * s, w = 14 + r() * 34; g.fillStyle = 'rgba(70,110,110,.35)'; g.beginPath(); g.ellipse(x, y, w, w * 0.55, r() * 3, 0, 7); g.fill(); g.strokeStyle = 'rgba(200,220,200,.2)'; g.lineWidth = 2; g.stroke(); } }
    else if (kind === 'reed' || kind === 'papyrus') { fill(kind === 'reed' ? '#9aa044' : '#c0a850'); const n = 16; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const flip = (i + j) & 1, x = i * s / n, y = j * s / n, w = s / n; for (let k = 0; k < 4; k++) { g.fillStyle = (kind === 'reed' ? ['#a8b050', '#7a8a30', '#c0c060', '#8a9838'] : ['#d8c068', '#a88c38', '#e8d480', '#b89c48'])[(k + i) % 4]; if (flip) g.fillRect(x + k * w / 4, y + 1, w / 4 - 1.5, w - 2); else g.fillRect(x + 1, y + k * w / 4, w - 2, w / 4 - 1.5); } } }
    else if (kind === 'deck') { fill('#b8763c'); for (let i = 0; i < 8; i++) { g.fillStyle = ['#c88a48', '#a86830', '#d89c58', '#b87838'][i % 4]; g.fillRect(0, i * 64 + 2, s, 60); g.strokeStyle = 'rgba(70,35,10,.4)'; g.lineWidth = 2; for (let k = 0; k < 7; k++) { const y = i * 64 + 8 + r() * 48; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + (r() - 0.5) * 16, s * 0.6, y + (r() - 0.5) * 16, s, y); g.stroke(); } g.fillStyle = '#3a200c'; for (const x of [20, 34, 270]) { g.beginPath(); g.arc(x, i * 64 + 32, 4, 0, 7); g.fill(); } } }
    else if (kind === 'cargo') { fill('#e8d8a8'); const cols = ['#d8402c', '#1c8a78', '#f0a020', '#3050a8']; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 128 + 64, y = j * 128 + 64; for (let k = 3; k >= 0; k--) { g.fillStyle = k & 1 ? '#f4e8c8' : cols[(i + j + k / 2) % 4 | 0]; g.beginPath(); const w = 16 + k * 15; g.moveTo(x, y - w); g.lineTo(x + w, y); g.lineTo(x, y + w); g.lineTo(x - w, y); g.fill(); } } g.strokeStyle = 'rgba(90,60,30,.22)'; for (let y = 0; y < s; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); } }
    else if (kind === 'sand') { fill('#ecd49c'); specks(3000, ['#dcc084', '#f8e4b4', '#c8a870'], 2.4); g.strokeStyle = 'rgba(160,120,60,.35)'; g.lineWidth = 5; for (let y = 0; y < s; y += 34) { g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / s * Math.PI * 6 + y) * 7); g.stroke(); } }
    else if (kind === 'climb') { fill('#b87448'); specks(1500, ['#a86438', '#c88858', '#8a5030'], 7); for (let y = 0; y < s; y += 64) { g.fillStyle = 'rgba(70,35,15,.4)'; g.fillRect(0, y, s, 7); g.fillStyle = 'rgba(255,220,170,.4)'; g.fillRect(0, y + 7, s, 5); } }
    else { fill('#c07c50'); specks(1800, ['#b06c40', '#d08c60'], 6); g.lineWidth = 9; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 128 + 64, y = j * 128 + 64; for (const [w, c] of [[52, '#f0dcb0'], [32, '#8a3420'], [13, '#f0dcb0']]) { g.strokeStyle = c; g.beginPath(); g.arc(x, y, w, 0, 7); g.stroke(); } } }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const MATS = {};
function mat(k) {
  const kind = k.replace('yard', ''), key = kind === 'main' ? 'earth' : kind;
  if (!MATS[key]) {
    const map = floorTex(key); if (key === 'cargo' || key === 'village') map.repeat.set(1, 1);
    MATS[key] = phys({ vertexColors: true, map, bumpMap: map, bumpScale: 1.5, roughness: key === 'deck' || key === 'mud' ? 0.42 : 0.85, side: THREE.DoubleSide });
  }
  return MATS[key];
}

// 縁に近いほど明るい線を入れて、玉の乗れる幅を見せる
function paint(s, u, v) {
  if (s.round) return v > 0.9 ? '#f8e0b0' : v > 0.82 ? '#8a5430' : '#ffffff';
  const e = Math.abs(v - 0.5) * 2;
  return e > 0.9 ? '#ffe8b8' : e > 0.7 ? '#a8805c' : '#ffffff';
}

/* ---------- 空と光 ---------- */
const PHASE = {
  // 朝の金、水の緑と青、夕焼けの赤、灯の藍
  dry: { back: '#f0d890', haze: '#ecd48c', sun: '#fff0c8', fill: '#fff4dc', floor: '#8a6a30', rim: '#ffd890', near: '#8a9a50', far: '#e8d8a0', si: 3.3, fi: 0.55, y: 11.5, x: -24 },
  wet: { back: '#9ad4e4', haze: '#a4d8dc', sun: '#f4fcff', fill: '#d8f4ff', floor: '#2a6a50', rim: '#a0f0e0', near: '#147078', far: '#a8e0e8', si: 2.4, fi: 0.85, y: 34, x: -6 },
  set: { back: '#ff8a50', haze: '#e8744c', sun: '#ffa050', fill: '#ffb8a0', floor: '#4a2840', rim: '#ff6a40', near: '#8c3a58', far: '#ffb46c', si: 2.7, fi: 0.62, y: 13, x: -30 },
  night: { back: '#3a3478', haze: '#4a3c7c', sun: '#b8a0e8', fill: '#8a90e8', floor: '#2a1c30', rim: '#ff9050', near: '#181c50', far: '#8a5a98', si: 1.35, fi: 0.75, y: 24, x: -22 },
};
const col = C('#000'), tmp = C('#000'), bg = C('#000'), BASE = V3(1, 0.98, 1).normalize(), dir = V3(0, 0, 0), aim = V3(0, 0, 0), mine = V3(0, 0, 0);
const k = { wet: 0, set: 0, night: 0, low: 0, high: 0, end: 0, dawn: 0, tier: 0, swim: 0 };
let base = 0, last = 0;

function mood(t, w, env) {
  const b = w.ball, dt = Math.min(0.1, env.dt || 0.016), cut = t < last || t - last > 0.5 || w.t < 0.2; last = t;
  const ease = (q) => (cut ? 1 : 1 - Math.exp(-q * dt));
  const boat = w.movers.find((m) => m.skin === 'great');
  const sailed = boat.s > 0.01 || w.checkIndex >= 4;
  const hip = w.movers.find((m) => m.skin === 'hippo');
  const want = {
    wet: smooth(19, 11, b.x + Math.max(0, b.z - 26) * 2),
    set: sailed ? 1 : 0,
    night: smooth(-27, -37, b.x),
    low: boat.going > 0 ? smooth(0.04, 0.2, boat.s) * smooth(0.82, 0.62, boat.s) : 0,
    high: w.checkIndex >= 4 && w.checkIndex < 6 && b.z < -12.5 && b.x > -17 ? 1 : 0,
    end: w.done ? 1 : smooth(-37, -41, b.x) * 0.1,
    dawn: smooth(22, 29.5, b.x),
    tier: w.checkIndex >= 4 && b.z < -12.5 ? 1 : 0,
    swim: hip.going > 0 ? smooth(0.03, 0.22, hip.s) * smooth(0.97, 0.8, hip.s) : 0,
  };
  for (const n in k) k[n] += (want[n] - k[n]) * ease(n === 'end' ? 0.8 : n === 'set' ? 0.5 : 1.3);
  const mix = (key) => col.set(PHASE.dry[key]).lerp(tmp.set(PHASE.wet[key]), k.wet).lerp(tmp.set(PHASE.set[key]), k.set).lerp(tmp.set(PHASE.night[key]), k.night);
  const num = (key) => { let v = PHASE.dry[key]; for (const n of ['wet', 'set', 'night']) v += (PHASE[n][key] - v) * k[n]; return v; };
  env.scene.background = bg.copy(mix('back'));
  env.haze.color.copy(mix('haze')); env.haze.near = 9 + k.low * 12 + k.high * 14 + k.dawn * 20 + k.swim * 20 + k.end * 160; env.haze.far = 52 + k.low * 40 + k.high * 30 + k.dawn * 50 + k.swim * 60 + k.end * 360;
  env.sun.color.copy(mix('sun')); env.fill.color.copy(mix('fill')); env.fill.groundColor.copy(mix('floor')); env.rim.color.copy(mix('rim'));
  env.sun.intensity = num('si'); env.fill.intensity = num('fi'); env.rim.intensity = 0.8 + k.set * 0.6;
  env.sun.position.set(num('x'), num('y'), 14 - k.set * 30);
  if (env.ball.material.emissive) { env.ball.material.emissive.set('#ffe0b0'); env.ball.material.emissiveIntensity = 0.06 + k.night * 0.2; }

  state.level = -0.72 + 0.52 * k.wet;
  const u = state.water.u; state.water.mesh.position.y = state.level; u.t.value = t; u.near.value.copy(mix('near')); u.far.value.copy(mix('far')); u.shine.value.copy(mix('sun')); u.sun.value = k.set * (1 - k.night * 0.6);
  state.far.position.set(b.x, 0, b.z); state.far.visible = k.end < 0.5;
  state.sun.material.opacity = k.set * (1 - k.night * 0.8); state.hills.opacity = k.set; state.hills.color.set('#6a2c48').lerp(tmp.set('#1c1840'), k.night);
  state.sun.position.y = 6.5 - k.night * 8;
  state.halos.opacity = 0.14 + k.set * 0.3 + k.night * 0.45;
  state.trail.opacity = k.end * k.end;
  // 広い水と締めは、地平から上へ 3 色の空。水も同じ 3 段で映す
  const open = Math.max(k.tier, k.end);
  u.tier.value = open * 0.85; u.center.value.set(0, 0, 0);
  u.c0.value.set('#ffd0a8').lerp(tmp.set('#f0a080'), k.night);
  u.mid.value.set('#f27a30').lerp(tmp.set('#7a4a90'), k.night);
  u.c2.value.set('#2c5c9c').lerp(tmp.set('#101a58'), k.night);
  const d = state.dome.u; d.a.value = open; d.c0.value.copy(u.c0.value); d.c1.value.copy(u.mid.value); d.c2.value.copy(u.c2.value);
  state.dome.mesh.position.set(b.x, 0, b.z); state.dome.mesh.visible = open > 0.01;
  env.haze.color.lerp(tmp.set('#f0a878').lerp(u.mid.value, k.night), open * 0.8);
  u.glint.value = k.end * 0.4;
  state.yawn = k.swim; state.night = k.end;
  state.sun.material.opacity *= 1 - k.end; state.hills.opacity *= 1 - open;

  // 見せ場では水面すれすれ、広い水では真上から、ゴールでは道の全部を引いて見る
  if (!env.camera.position.equals(mine)) base = env.camera.position.length();
  dir.copy(BASE).lerp(tmpV.set(1, 0.46, 1).normalize(), k.dawn).lerp(tmpV.set(1, 0.24, 1).normalize(), k.low).lerp(tmpV.set(0.55, 1.7, 0.55).normalize(), k.high * 0.85 * (1 - k.swim)).lerp(tmpV.set(1, 0.3, 1).normalize(), k.swim);
  const tall = env.camera.aspect < 1;
  // 締めは水の上の低い所から丘の村を見上げ、空と水を大きく入れる
  dir.lerp(tmpV.set(1, 0.17, 1).normalize(), k.end);
  dir.normalize();
  const far = base * (1 + k.high * 0.55 * (1 - k.swim) - k.low * 0.36 - k.swim * 0.4), len = far + ((tall ? 76 : 33) - far) * k.end;
  aim.set((END[0] + 1 - b.x) * k.end, (4.6 - b.y) * k.end, (END[1] + 1 - b.z) * k.end).addScaledVector(tmpV.set(-1, 0.7, -1), k.low * 1.3).addScaledVector(tmpV.set(-1.4, 0.45, -1.4), k.swim).addScaledVector(tmpV.set(-1, 0, 1), tall ? k.swim * 1.4 : 0);
  env.camera.position.copy(dir).multiplyScalar(len).add(aim); mine.copy(env.camera.position);
  const depth = k.end > 0.001 ? len + 130 : base + 110;
  if (Math.abs(env.camera.far - depth) > 1) { env.camera.far = depth; env.camera.near = Math.max(1, depth - 200); env.camera.updateProjectionMatrix(); }
  env.camera.lookAt(aim);
  const fov = 30 + k.low * 6;
  if (env.camera.fov !== fov) { env.camera.fov = fov; env.camera.updateProjectionMatrix(); }
}
const tmpV = V3(0, 0, 0);

export default {
  ground: -1.2,
  rail: { color: '#7a4a22', roughness: 0.75 },
  trim: null,
  thick: 0.34,
  mat,
  paint,
  side(name) { return (MATS['s' + name] ||= new THREE.MeshStandardMaterial({ color: { earth: '#8a5a30', mud: '#4a3018', reed: '#6a6a28', papyrus: '#7a6428', deck: '#5a2c12', cargo: '#6a3a1c', sand: '#c8a468', climb: '#6a3c24', village: '#7a4628' }[name.replace('yard', '')] || '#5a3a20', roughness: 0.85, side: THREE.DoubleSide })); },
  sky(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); [[0, '#8ac0d8'], [0.4, '#f4dca0'], [1, '#d8b060']].forEach(([i, c]) => q.addColorStop(i, c)); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  build,
  mover,
  mood,
  check(c, i, { anim }) {
    // 通った所には旗の柱が立つ
    const b = bag(), o = new THREE.Group();
    b.put(G.cyl, at(0, 0.55, 0, 0, 0.07, 1.1, 0.07), '#4a2c16'); b.put(G.ball, at(0, 1.12, 0, 0, 0.13), '#f0c030');
    const pole = b.mesh(paintMat()); o.add(pole);
    const f = bag(); for (let j = 0; j < 3; j++) f.put(G.box, at(0.22 - j * 0.04, -j * 0.11, 0, 0, 0.42 - j * 0.09, 0.1, 0.03), j & 1 ? '#f4eee0' : '#d8402c');
    const flag = f.mesh(paintMat()); o.add(flag);
    o.position.set(c.x + 0.12, c.h - 0.05, c.z + 0.12);
    let up = 0;
    anim.push((t, w) => { up += ((w.checkIndex >= i ? 1 : 0) - up) * 0.06; flag.position.y = 0.34 + up * 0.66; flag.rotation.y = Math.sin(t * 4 + i) * 0.35; });
    return o;
  },
  goal(g) {
    const b = bag();
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; b.put(G.dot, at(Math.sin(a) * 1.35, 0.03, Math.cos(a) * 1.35, a, 0.26, 0.06, 0.4), i & 1 ? '#f0c030' : '#f4eee0'); }
    b.put(G.ring, at(0, 0.02, 0, 0, 2.3, 2.3, 0.4, Math.PI / 2), '#8a2c18');
    const o = b.mesh(paintMat()); o.position.set(g.x + g.w / 2, g.h, g.z + g.d / 2); return o;
  },
};
