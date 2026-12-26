// 「終わらない階段」の絵。世界の座標に平行線と交差線を貼る銅版画。天窓の外だけ色がある。
import * as THREE from 'three';
import { lin, canvasTex, rng } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const GROUND = -16, WHEEL_HANG = 1.7;
const TORCH = [[-0.7, 3.4, 9], [4.7, 2.8, 2], [-0.4, 4.6, -1.2], [4.6, 5.2, -9.4], [-6.6, 12.6, -9.2], [0.4, 12.6, -13.6], [-8.4, 20.6, -15.4], [-7.6, 20.4, -21.4], [-12.4, 20.8, -21.6], [-16.6, 20.6, -15.2], [-23.6, 20.8, -23.4], [-23.6, 20.8, -14.8]];

const U = {
  inv: { value: new THREE.Matrix4() }, haze: { value: lin('#d8ccae') }, dist: { value: 25 }, time: { value: 0 }, warm: { value: 0 }, dusk: { value: 0 }, fire: { value: 0 },
  torch: { value: TORCH.map(([x, y, z]) => new THREE.Vector3(x, y, z)) },
};
const HEAD = `uniform mat4 uInv;varying vec3 vS;varying vec3 vSN;varying float vDepth;`;
const VERT = `#include <fog_vertex>
  vec4 sp=vec4(transformed,1.);vec3 sn=objectNormal;
  #ifdef USE_INSTANCING
    sp=instanceMatrix*sp;sn=mat3(instanceMatrix)*sn;
  #endif
  vS=(uInv*(modelMatrix*sp)).xyz;vSN=mat3(uInv)*(mat3(modelMatrix)*sn);vDepth=-mvPosition.z;`;
const FRAG = `
  float hl(float s,float w){float f=abs(fract(s)-.5)*2.,d=fwidth(s)*1.6;float k=1.-smoothstep(w-d,w+d,f);return mix(k,w,clamp((d-.45)*2.,0.,1.));}
  float hn(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hn(i),hn(i+vec2(1,0)),f.x),mix(hn(i+vec2(0,1)),hn(i+vec2(1,1)),f.x),f.y);}`;

// paper は紙の色、lift は明るさの下駄、freq は線の細かさ、stone は石の継ぎ目
const mats = new Map();
function ink(o = {}) {
  const { paper = '#d9c7a0', lift = 0, freq = 6, stone = 0, side = THREE.FrontSide, vc = false, road = 0 } = o;
  const key = [paper, lift, freq, stone, side, vc, road].join();
  if (mats.has(key)) return mats.get(key);
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0, side, vertexColors: vc });
  m.fog = false;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uInv: U.inv, uHaze: U.haze, uDist: U.dist, uTime: U.time, uWarm: U.warm, uDusk: U.dusk, uFire: U.fire, uTorch: U.torch, uPaper: { value: lin(paper) }, uLift: { value: lift }, uFreq: { value: freq }, uStone: { value: stone }, uRoad: { value: road } });
    s.vertexShader = HEAD + '\n' + s.vertexShader.replace('#include <fog_vertex>', VERT);
    s.fragmentShader = `uniform vec3 uHaze,uPaper,uTorch[${TORCH.length}];uniform float uDist,uTime,uWarm,uDusk,uFire,uLift,uFreq,uStone,uRoad;varying vec3 vS;varying vec3 vSN;varying float vDepth;${FRAG}
` + s.fragmentShader.replace('#include <opaque_fragment>', `
    {
      vec3 n=normalize(vSN),an=abs(n);
      vec2 q=an.y>.6?vS.xz:an.x>an.z?vec2(vS.z,vS.y):vec2(vS.x,vS.y);
      float lum=dot(outgoingLight,vec3(.3,.59,.11));
      float torch=0.;
      for(int i=0;i<${TORCH.length};i++){vec3 d=vS-uTorch[i];torch+=(.9+.1*sin(uTime*9.+float(i)*2.3))/(1.+dot(d,d)*.11);}
      torch=clamp(torch-.08,0.,1.);
      float dusk=uDusk*(uRoad>0.?.25:1.);
      float far=smoothstep(uDist+1.,uDist+38.,vDepth);
      float tone=clamp(lum*1.12+uLift+torch*.35+(vn(q*.45)-.5)*.16+far*.22-dusk*(.3-torch*.45),0.,1.);
      float dark=1.-tone;
      vec2 w=q+vec2(vn(q*1.3),vn(q*1.3+7.))*.09;
      float a=hl(dot(w,vec2(.62,.78))*uFreq,clamp(dark*1.2-.1,0.,.78));
      float b=hl(dot(w,vec2(.86,-.5))*uFreq*1.1,clamp(dark*1.5-.55,0.,.7));
      float c=hl(w.y*uFreq*1.6,clamp(dark*1.8-1.05,0.,.6));
      float k=max(a,max(b,c));
      if(uStone>0.&&an.y<.6){
        float row=floor(vS.y/uStone),x=q.x/(uStone*2.1)+hn(vec2(row,3.))+.5*mod(row,2.);
        vec2 f=vec2(abs(fract(x)-.5)*uStone*2.1,abs(fract(vS.y/uStone)-.5)*uStone);
        float j=max(1.-smoothstep(0.,.05+fwidth(q.x),uStone*1.05-f.x),1.-smoothstep(0.,.045+fwidth(vS.y),uStone*.5-f.y));
        k=max(k,j*.8);
        tone*=.9+.2*hn(vec2(floor(x),row));
      }
      if(uRoad>0.&&an.y>.6){
        k*=.55;
        k=max(k,step(.93,hn(floor(vS.xz*14.)))*.45);
        vec2 g=abs(fract(vS.xz*.8+vec2(vn(vS.xz)*.12))-.5);
        k=max(k,(1.-smoothstep(0.,.03+fwidth(vS.x),.5-max(g.x,g.y)))*.4);
      }
      float warm=clamp(torch*1.3*uFire+uWarm*.35,0.,1.);
      vec3 paper=uPaper*(.62+.42*tone)*(.94+.1*vn(q*9.))*diffuseColor.rgb;
      paper*=mix(vec3(1.),vec3(1.22,.86,.5),warm);
      vec3 inkc=mix(vec3(.022,.012,.006),vec3(.12,.035,.004),warm);
      vec3 col=mix(paper,inkc,k*(.95-far*.45));
      col=mix(col,uHaze*mix(vec3(1.),vec3(.62,.5,.42),dusk),far*.78);
      outgoingLight=col;
    }
    #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'rouya-ink' + side + vc;
  mats.set(key, m);
  return m;
}
const STONE = () => ink({ paper: '#bba780', stone: 0.62, freq: 5.5 });
const WOOD = () => ink({ paper: '#a88a5c', lift: -0.04, freq: 9 });
const DARK = () => ink({ paper: '#8a7658', lift: -0.14, freq: 8 });
const ROAD = (o) => ink({ paper: '#fff2d4', lift: 0.3, freq: 7, road: 1, vc: true, ...o });

// 輪郭線。遠いほど紙に溶ける
const LINE = new THREE.ShaderMaterial({
  uniforms: { uHaze: U.haze, uDist: U.dist }, transparent: true, depthWrite: false,
  vertexShader: 'varying float d;void main(){vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'uniform vec3 uHaze;uniform float uDist;varying float d;void main(){float f=smoothstep(uDist+1.,uDist+38.,d);gl_FragColor=vec4(mix(vec3(.03,.016,.008),uHaze,f*.6),.85-f*.35);}',
});
const lines = (pts) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const l = new THREE.LineSegments(g, LINE); l.frustumCulled = false; return l; };
const edgesOf = (g, m, out, deg = 30) => { const e = new THREE.EdgesGeometry(g, deg).applyMatrix4(m); const p = e.attributes.position.array; for (let i = 0; i < p.length; i++) out.push(p[i]); e.dispose(); };

const Q = new THREE.Quaternion(), E = new THREE.Euler();
const at = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (r0, r1, h, x, y, z, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z);
const stick = (a, b, r, n = 6) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return g; };
const mesh = (geos, mat, shadow = true) => { const m = new THREE.Mesh(mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g))), mat); m.castShadow = m.receiveShadow = shadow; return m; };
const inst = (g, mat, list, shadow = false) => { const m = new THREE.InstancedMesh(g, mat, list.length); list.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; return m; };
const outline = (geos, deg = 30) => { const out = [], I = new THREE.Matrix4(); for (const g of geos) edgesOf(g, I, out, deg); return lines(out); };
// 形と輪郭線をまとめて 1 つにする
const drawn = (geos, mat, shadow = true) => { const g = new THREE.Group(); g.add(mesh(geos, mat, shadow), outline(geos)); return g; };

// アーチ 1 スパン。幅 6、高さ 8、厚み 1.4
function archGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(1.1, 0); s.lineTo(1.1, 4.6); s.absarc(3, 4.6, 1.9, Math.PI, 0, true); s.lineTo(4.9, 0); s.lineTo(6, 0); s.lineTo(6, 8); s.lineTo(0, 8); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: false, curveSegments: 9 }).translate(-3, 0, -0.7);
}
// アーチの輪郭と、放射状に並ぶ要石の目地
function archLines() {
  const out = [], v = (x, y) => [x - 3, y, 0.71];
  for (const r of [1.9, 2.55]) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI, b = (i + 1) / 12 * Math.PI; out.push(...v(3 - Math.cos(a) * r, 4.6 + Math.sin(a) * r), ...v(3 - Math.cos(b) * r, 4.6 + Math.sin(b) * r)); }
  for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; out.push(...v(3 - Math.cos(a) * 1.9, 4.6 + Math.sin(a) * 1.9), ...v(3 - Math.cos(a) * 2.55, 4.6 + Math.sin(a) * 2.55)); }
  for (const [a, b] of [[[0, 0], [1.1, 0]], [[1.1, 0], [1.1, 4.6]], [[4.9, 4.6], [4.9, 0]], [[0, 4.6], [1.1, 4.6]], [[4.9, 4.6], [6, 4.6]], [[0, 7.4], [6, 7.4]], [[0, 8], [6, 8]], [[0, 0], [0, 8]]]) out.push(...v(...a), ...v(...b));
  return out;
}
// アーチを並べた大壁。ms は各スパンの置き方
function arcade(ms) {
  const g = new THREE.Group(), base = archLines(), pts = [], v = new THREE.Vector3();
  for (const m of ms) for (let i = 0; i < base.length; i += 3) { v.set(base[i], base[i + 1], base[i + 2]).applyMatrix4(m); pts.push(v.x, v.y, v.z); }
  g.add(inst(archGeo(), STONE(), ms), lines(pts));
  return g;
}

// 段。from から dir へ上る n 段。下は斜めの石で支える
function flight(from, dir, n, width, rise = 0.32, run = 0.55) {
  const geos = [], [x, y, z] = from, along = Math.abs(dir[0]) > 0;
  for (let i = 0; i < n; i++) geos.push(box(along ? run : width, rise + 0.3, along ? width : run, x + dir[0] * run * i, y + rise * i - 0.15, z + dir[1] * run * i));
  const L = n * run, H = n * rise, len = Math.hypot(L, H), slab = new THREE.BoxGeometry(len, 0.45, width * 0.96);
  slab.rotateZ(Math.atan2(H, L)); slab.rotateY(Math.atan2(-dir[1], dir[0]));
  slab.translate(x + dir[0] * L / 2, y + H / 2 - 0.55, z + dir[1] * L / 2);
  geos.push(slab);
  for (const e of [-width / 2, width / 2]) {
    const off = (k, h) => [x + dir[0] * k + (along ? 0 : e), y + h, z + dir[1] * k + (along ? e : 0)];
    geos.push(stick(off(0, 0.95), off(L - run, H - rise + 0.95), 0.045, 4));
    for (let i = 0; i < n; i += 3) geos.push(stick(off(run * i, rise * i), off(run * i, rise * i + 0.95), 0.035, 4));
  }
  return geos;
}

const FLAME = new THREE.MeshBasicMaterial({ color: lin('#ffae38').multiplyScalar(2.2) });
let GLOW = null;
const glowTex = () => (GLOW ||= canvasTex(128, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(255,190,90,.75)'); q.addColorStop(0.35, 'rgba(255,140,40,.25)'); q.addColorStop(1, 'rgba(255,110,20,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }));
const glow = (size, x, y, z, o = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(x, y, z); m.userData.fx = true; m.lookAt(x + 1, y + 0.98, z + 1); return m; };

let BEAM = null;
const beamTex = () => (BEAM ||= canvasTex(64, (g, s) => { const q = g.createLinearGradient(0, 0, s, 0); q.addColorStop(0, 'rgba(255,220,160,0)'); q.addColorStop(0.5, 'rgba(255,226,170,.55)'); q.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, 0, 0, s); v.addColorStop(0, 'rgba(0,0,0,.9)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, s, s); }));
// 上から差す光。帯をカメラへ向けて立てる
function beam(from, to, w0, w1, o) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), side = b.clone().sub(a).cross(new THREE.Vector3(1, 0.98, 1)).normalize();
  const q = [[a, -w0, 0, 1], [a, w0, 1, 1], [b, w1, 1, 0], [b, -w1, 0, 0]].map(([p, k, u, v]) => [p.clone().addScaledVector(side, k / 2), u, v]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => q[i][0].toArray()), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => [q[i][1], q[i][2]]), 2));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: beamTex(), transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  m.userData.fx = true; return m;
}

function torches(kit) {
  const g = new THREE.Group(), iron = [], flames = [], halos = [];
  TORCH.forEach(([x, y, z]) => {
    iron.push(stick([x, y - 1.5, z], [x, y - 0.25, z], 0.06), cyl(0.24, 0.1, 0.3, x, y - 0.2, z, 8));
    const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 1), FLAME); f.position.set(x, y + 0.12, z); flames.push(f); const halo = glow(3, x, y + 0.1, z, 0.8); g.add(f, halo); halos.push(halo);
  });
  g.add(mesh(iron, DARK()));
  kit.anim.push((t) => {
    halos.forEach((h) => { h.material.opacity = U.fire.value * 0.85; });
    flames.forEach((f, i) => f.scale.set(1 + Math.sin(t * 13 + i) * 0.12, 1.7 + Math.sin(t * 9 + i * 2) * 0.35, 1));
  });
  return g;
}

// 古い本の見開き。線が走って道と柱になる
function page(kit) {
  const g = new THREE.Group();
  const sheet = new THREE.PlaneGeometry(22, 18, 44, 2).rotateX(-Math.PI / 2), p = sheet.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, x < -8 ? -((-8 - x) ** 2) * 0.12 : x > 9 ? (x - 9) * 0.12 : 0); }
  sheet.computeVertexNormals(); sheet.translate(17, -0.24, 15.5);
  const top = new THREE.Mesh(sheet, ink({ paper: '#f3e4c2', lift: 0.34, freq: 9 })); top.receiveShadow = true; g.add(top);
  const under = [box(18, 0.7, 18, 19, -0.66, 15.5)];
  g.add(drawn(under, ink({ paper: '#cbb58a', freq: 14 })));
  // 図面の線。始まりの場所から外へ順に引かれる
  const segs = [], r = rng(7), seg = (x0, z0, x1, z1) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.5)); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; segs.push([x0 + (x1 - x0) * a, z0 + (z1 - z0) * a, x0 + (x1 - x0) * b, z0 + (z1 - z0) * b]); } };
  for (const x of [8, 11, 14, 17, 20, 23]) seg(x, 23, x, 8);
  for (const z of [9, 12, 19, 22]) seg(26, z, 7, z);
  for (const [cx, cz, rr] of [[10, 20.5, 1.5], [21, 11, 2.2], [10.5, 10.5, 1.4], [21.5, 21, 1.6]]) for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, b = (i + 1) / 28 * TAU; segs.push([cx + Math.cos(a) * rr, cz + Math.sin(a) * rr, cx + Math.cos(b) * rr, cz + Math.sin(b) * rr]); if (i % 4 === 0) seg(cx, cz, cx + Math.cos(a) * rr * 1.35, cz + Math.sin(a) * rr * 1.35); }
  for (let i = 0; i < 26; i++) { const x = 7 + r() * 19, z = 8 + r() * 15; seg(x, z, x + 0.5 + r(), z - 0.5 - r()); }
  // 紙の手前に下描きのアーチ。これから立ち上がる広間の図面
  const arch = (cx, cz, wd, ht) => { for (const d of [0, 0.22]) { const rr = wd / 2 - d, top = cz - ht; seg(cx - rr, cz, cx - rr, top); seg(cx + rr, cz, cx + rr, top); for (let i = 0; i < 12; i++) { const a = Math.PI + i / 12 * Math.PI, b = Math.PI + (i + 1) / 12 * Math.PI; segs.push([cx + Math.cos(a) * rr, top + Math.sin(a) * rr, cx + Math.cos(b) * rr, top + Math.sin(b) * rr]); } } };
  for (const [cx, cz] of [[19.6, 22.4], [22.2, 19.8], [24.8, 17.2]]) { arch(cx, cz, 2.2, 1.6); arch(cx - 0.55, cz, 0.8, 0.7); arch(cx + 0.55, cz, 0.8, 0.7); seg(cx - 1.5, cz, cx + 1.5, cz); }
  for (let i = 0; i < 7; i++) seg(8.5 + i * 0.5, 23 - i * 0.25, 11.5 + i * 0.5, 23 - i * 0.25);
  segs.sort((a, b) => Math.hypot(a[0] - 16, a[1] - 15) - Math.hypot(b[0] - 16, b[1] - 15));
  const pts = []; for (const [x0, z0, x1, z1] of segs) pts.push(x0, -0.215, z0, x1, -0.215, z1);
  const draw = lines(pts); g.add(draw);
  // 引いた羽根ペンと定規は置き忘れ
  const quill = new THREE.Group(), feather = new THREE.Shape();
  feather.moveTo(0, 0); feather.quadraticCurveTo(0.6, 0.9, 0.16, 2.5); feather.quadraticCurveTo(-0.45, 1.5, 0, 0);
  const f = new THREE.Mesh(new THREE.ShapeGeometry(feather, 12), ink({ paper: '#f2ead8', lift: 0.25, freq: 16, side: THREE.DoubleSide })); f.position.y = 0.5; f.castShadow = true;
  const barbs = []; for (let i = 1; i < 11; i++) { const y = i * 0.2; barbs.push(0.012 * i, y + 0.5, 0.01, 0.3, y + 0.75, 0.01, 0.012 * i, y + 0.5, 0.01, -0.24, y + 0.72, 0.01); }
  quill.add(lines(barbs), f, drawn([stick([0, 0, 0], [0.14, 2.4, 0], 0.035)], DARK())); quill.rotation.z = -0.5; g.add(quill);
  const ruler = drawn([box(6, 0.12, 0.6), ...Array.from({ length: 13 }, (_, i) => box(0.04, 0.02, i % 4 ? 0.18 : 0.32, -2.8 + i * 0.46, 0.07, -0.12))], WOOD()); ruler.position.set(16, -0.14, 20.4); ruler.rotation.y = 0.18; g.add(ruler);
  const pot = drawn([cyl(0.34, 0.5, 0.45, 20.5, 0, 17.5, 8), cyl(0.18, 0.18, 0.2, 20.5, 0.3, 17.5, 8)], DARK()); g.add(pot);
  kit.anim.push((t, w) => {
    const k = clamp(w.t / 3.2, 0, 1), n = Math.floor(segs.length * k);
    draw.geometry.setDrawRange(0, n * 2);
    const s = segs[Math.min(segs.length - 1, n)];
    if (k < 1) quill.position.set(s[0], -0.2, s[1]); else quill.position.set(19.6, -0.2, 18.6);
    quill.rotation.z = k < 1 ? -0.45 + Math.sin(t * 17) * 0.12 : -0.95;
  });
  return g;
}

// 場面の重み。絵の作りを場面ごとに替えるために、玉の位置から求める
const zones = (b) => {
  const out = b.y > 25.6 && b.x < -18;
  const pull = smooth(-5, -8.5, b.z) * smooth(-0.8, 0.8, b.x) * (1 - smooth(10.2, 11.6, b.y));
  const wheel = smooth(1.5, -3, b.x) * smooth(9.6, 10.8, b.y) * (1 - smooth(-6, -8.5, b.x)) * (1 - smooth(19.5, 21, b.y));
  const cross = smooth(-6, -9.5, b.x) * (1 - smooth(-19, -23, b.x)) * smooth(15, 18, b.y) * (out ? 0 : 1);
  const arches = smooth(13.5, 10, b.z) * smooth(-0.3, 2.6, b.z) * smooth(-0.5, 0.8, b.x) * (1 - smooth(3.6, 4.6, b.x)) * (1 - smooth(1.5, 2.5, b.y));
  const down = smooth(1.9, 3.6, b.y) * (1 - smooth(8.4, 10.4, b.y)) * smooth(-8.5, -10.5, b.z) * smooth(-0.8, 0.8, b.x);
  return { out, pull, wheel, cross, arches, down };
};
const CAM = { ey: 0.98, ly: 0, d: 30 };

// 画面の手前の黒いアーチと鎖、斜めの光の帯、場面ごとの明暗。uniforms は mood が書き換える
const POST = {
  uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2(1, 1) }, B: { value: new THREE.Vector2(0.5, 0.43) }, uArch: { value: 0 }, uSide: { value: 0 }, uChain: { value: 0 }, uBeam: { value: 0 }, uPit: { value: 0 }, uBack: { value: 0 }, uMist: { value: 0 }, uTime: { value: 0 }, uShift: { value: new THREE.Vector2() } },
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 px,B,uShift;uniform float uArch,uSide,uChain,uBeam,uPit,uBack,uMist,uTime;varying vec2 v;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float chain(vec2 q,float x,float low,float asp,float z){
    float sway=sin(uTime*.7+x*9.)*.006*(1.-q.y);
    vec2 p=vec2((q.x-x-sway)*asp,q.y)/z;
    float cell=.046,i=floor(p.y/cell),y=fract(p.y/cell)-.5;
    float ring=abs(length(vec2(p.x/.0125,y/.66))-1.)*.0125;
    float side=abs(p.x)-.0035;
    float d=mod(i,2.)<1.?ring-.0042:max(side,abs(y)*cell-.031);
    return (1.-smoothstep(0.,.0022/z,d))*step(low,q.y);
  }
  void main(){
    float asp=px.y/px.x;
    vec3 c=texture2D(tDiffuse,v).rgb;
    float r=length((v-B)*vec2(asp,1.));
    // 滑車。玉のまわりだけ明るく、下は底なし
    float pit=max(smoothstep(.2,.8,r)*.7,(1.-smoothstep(0.,B.y-.1,v.y))*.72);
    c=mix(c,vec3(.035,.02,.012)+c*.08,pit*uPit);
    // 大車輪。逆光なので周りが沈む
    c=mix(c,c*c*vec3(.9,.66,.42),smoothstep(.2,.75,r)*.85*uBack);
    // 煙の間。白く霞む
    float m=n(v*vec2(asp,1.)*3.2+vec2(uTime*.13,-uTime*.05))*.6+n(v*vec2(asp,1.)*8.+vec2(-uTime*.2,0.))*.4;
    float mist=clamp(smoothstep(.07,.5,r)*(.45+m*.62)+.1*m,0.,.9);
    c=mix(c,vec3(.95,.925,.86),mist*uMist);
    // 天窓からの光の帯
    vec2 q=(v-.5)*vec2(asp,1.)+uShift;
    float across=dot(q,vec2(.8,.6))-.12;
    float band=exp(-across*across/.0085)+.45*exp(-pow(across+.17,2.)/.0007);
    float dust=.75+.25*n(vec2(dot(q,vec2(-.6,.8))*3.-uTime*.25,across*40.));
    c+=vec3(1.,.83,.55)*band*dust*uBeam*smoothstep(-.1,.75,v.y)*.55*(1.-c*.55);
    // 手前の黒いアーチ
    float spring=.56,rx=.44+uShift.x*.1,cx=.5-uShift.x*.6;
    vec2 e=vec2((v.x-cx)/rx,(v.y-spring-uShift.y*.3)/.39);
    float open=v.y>spring?length(e):abs(e.x);
    float left=1.-smoothstep(.3,.7,v.x);
    float k=smoothstep(1.,1.012,open)*uArch*mix(uSide,1.,left);
    if(k>0.){
      float ang=atan(e.y,e.x),stone=v.y>spring?abs(fract(ang*5.1)-.5):abs(fract(v.y*13.)-.5);
      float joint=smoothstep(.46,.49,stone)*(1.-smoothstep(1.11,1.13,open))+1.-smoothstep(0.,.006,abs(open-1.12));
      joint=min(1.,joint+(1.-smoothstep(0.,.005,abs(open-1.012))));
      vec3 black=vec3(.022,.012,.006)+vec3(.16,.1,.05)*clamp(joint,0.,1.)*.7;
      c=mix(c,black,k);
    }
    float ch=max(chain(v,.115,.38,asp,1.5),max(chain(v,.19,.72,asp,.7),chain(v,.875,.55,asp,1.)));
    c=mix(c,vec3(.03,.017,.008),ch*uChain);
    gl_FragColor=vec4(c,1.);
  }`,
};

// 奥へ 3 段に薄れる階段の影。玉より後ろに、画面と平行に置いて、少し遅れて流れる
function layers(kit) {
  const g = new THREE.Group(), r = rng(31);
  const stair = (x, y, dir, n, sw, sh, th) => { const s = new THREE.Shape(); s.moveTo(x, y); for (let i = 0; i < n; i++) { s.lineTo(x + dir * i * sw, y + (i + 1) * sh); s.lineTo(x + dir * (i + 1) * sw, y + (i + 1) * sh); } s.lineTo(x + dir * n * sw, y + n * sh - th); s.lineTo(x + dir * th * sw / sh, y); return new THREE.ShapeGeometry(s); };
  const rail = (x, y, dir, n, sw, sh, t) => { const out = []; for (let i = 1; i < n; i += 2) out.push(new THREE.PlaneGeometry(t, 1.3).translate(x + dir * (i + 0.5) * sw, y + (i + 1) * sh + 0.65, 0)); const L = Math.hypot(n * sw, n * sh); out.push(new THREE.PlaneGeometry(L, t * 1.6).rotateZ(Math.atan2(n * sh, dir * n * sw)).translate(x + dir * n * sw / 2, y + n * sh / 2 + 1.75, 0)); return out; };
  const arch = (x, y, w, ht) => { const s = new THREE.Shape(); s.moveTo(x - w / 2 - 0.5, y); s.lineTo(x - w / 2 - 0.5, y + ht + w / 2 + 0.5); s.lineTo(x + w / 2 + 0.5, y + ht + w / 2 + 0.5); s.lineTo(x + w / 2 + 0.5, y); s.lineTo(x + w / 2, y); s.lineTo(x + w / 2, y + ht); s.absarc(x, y + ht, w / 2, 0, Math.PI, false); s.lineTo(x - w / 2, y); return new THREE.ShapeGeometry(s, 10); };
  const plan = [
    { D: 12, lag: 0.55, list: [[-12.5, -9.5, 1, 13, 0.62, 0.45], [13, -10.5, -1, 11, 0.7, 0.5]], arches: [] },
    { D: 19, lag: 0.35, list: [[-13, -3, 1, 16, 0.46, 0.3], [12.5, 0, -1, 15, 0.5, 0.36], [-3, -10, 1, 14, 0.55, 0.3]], arches: [[11.5, -9, 3, 4]] },
    { D: 27, lag: 0.18, list: [[-12, 2, 1, 22, 0.3, 0.22], [10, 4, -1, 20, 0.3, 0.2], [-7, -7, 1, 26, 0.3, 0.19], [9, -5, -1, 22, 0.32, 0.22]], arches: [[-9, 3, 2.4, 2.6], [-5.6, 3, 2.4, 2.6], [8, -11, 3.2, 4]] },
  ];
  const tiers = plan.map((q) => {
    const geos = [];
    for (const [x, y, dir, n, sw, sh] of q.list) geos.push(stair(x, y, dir, n, sw, sh, sh * 2.4), ...rail(x, y, dir, n, sw, sh, 0.11));
    for (const a of q.arches) geos.push(arch(...a));
    const m = new THREE.Mesh(mergeGeometries(geos.map((o) => (o.index ? o.toNonIndexed() : o))), new THREE.MeshBasicMaterial({ fog: false, side: THREE.DoubleSide }));
    m.frustumCulled = false; m.userData.fx = true; g.add(m); return { m, ...q };
  });
  const colors = { pull: ['#0c0704', '#24160b', '#4a321c'], wheel: ['#140a04', '#4a2a10', '#9a6a30'], cross: ['#a89474', '#cbbb9c', '#e2d8c0'] };
  const col = Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, v.map((c) => lin(c))]));
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), face = new THREE.Matrix4(), back = new THREE.Vector3(), zero = new THREE.Vector3();
  kit.anim.push((t, w) => {
    const z = zones(w.ball), sum = z.pull + z.wheel + z.cross, on = sum > 0.35 && !z.out;
    g.visible = on; if (!on) return;
    fwd.set(-1, -CAM.ey, -1).normalize(); right.crossVectors(fwd, Y).normalize(); up.crossVectors(right, fwd);
    // 玉の画面上の動き。区間の真ん中からの差だけ、層をずらす
    const cx = z.cross > 0.5 ? -13 : z.wheel > z.pull ? -4 : 2, cy = z.cross > 0.5 ? 18.5 : z.wheel > z.pull ? 14.5 : 5, cz = z.cross > 0.5 ? -19 : z.wheel > z.pull ? -15 : -10;
    const mx = (w.ball.x - cx) * right.x + (w.ball.z - cz) * right.z, my = (w.ball.x - cx) * up.x + (w.ball.y - cy) * up.y + (w.ball.z - cz) * up.z;
    tiers.forEach((q, i) => {
      const k = (CAM.d + q.D) / CAM.d;
      q.m.position.set(w.ball.x, w.ball.y, w.ball.z).addScaledVector(fwd, q.D).addScaledVector(right, -mx * q.lag * k).addScaledVector(up, -my * q.lag * k);
      q.m.quaternion.setFromRotationMatrix(face.lookAt(back.copy(fwd).negate(), zero, Y)); q.m.scale.setScalar(k);
      q.m.material.color.setRGB(0, 0, 0);
      for (const n of ['pull', 'wheel', 'cross']) { const c = col[n][i], f = z[n] / sum; q.m.material.color.r += c.r * f; q.m.material.color.g += c.g * f; q.m.material.color.b += c.b * f; }
    });
  });
  return g;
}

// 滑車の下の縦穴。深いほど黒い回り階段
function shaft(kit) {
  const g = new THREE.Group(), cx = 2, cz = -10;
  [[-1.5, 6.5, '#8a6034'], [-6.5, 5.6, '#4e341a'], [-11.5, 4.6, '#241608']].forEach(([y, a, c], k) => {
    const geos = [];
    for (let side = 0; side < 4; side++) {
      const q = side * Math.PI / 2, turn = (o) => o.rotateY(q).translate(cx, y - side * 1.2, cz);
      for (let i = 0; i < 10; i++) geos.push(turn(box(a * 0.2, 0.28, 1.7, -a + a * 0.2 * (i + 0.5), -i * 0.12, a)));
      for (let i = 0; i <= 10; i += 2) geos.push(turn(box(0.1, 0.9, 0.1, -a + a * 0.2 * i, 0.5 - i * 0.12, a - 0.8)));
      geos.push(turn(stick([-a, 0.95, a - 0.8], [a, -0.25, a - 0.8], 0.07, 4)));
    }
    const m = mesh(geos, new THREE.MeshBasicMaterial({ color: lin(c), fog: false }), false); g.add(m, outline(geos.filter((o, i) => i % 2 === 0)));
  });
  const hole = new THREE.Mesh(new THREE.CircleGeometry(9, 32).rotateX(-Math.PI / 2).translate(cx, GROUND + 0.12, cz), new THREE.MeshBasicMaterial({ map: canvasTex(128, (q, s) => { const h = q.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); h.addColorStop(0, 'rgba(5,2,0,1)'); h.addColorStop(0.55, 'rgba(8,4,1,.95)'); h.addColorStop(1, 'rgba(10,5,2,0)'); q.fillStyle = h; q.fillRect(0, 0, s, s); }), transparent: true, depthWrite: false, fog: false }));
  hole.userData.fx = true; g.add(hole);
  kit.anim.push((t, w) => { g.visible = w.ball.z < -6 && w.ball.y < 11.5 && w.ball.x > -3; });
  return g;
}

// 大車輪の後ろの大きな丸窓。逆光の光源
function rose(kit) {
  const tex = canvasTex(512, (c, s) => {
    const m = s / 2, q = c.createRadialGradient(m, m, 0, m, m, m); q.addColorStop(0, 'rgba(255,252,232,1)'); q.addColorStop(0.55, 'rgba(255,226,160,1)'); q.addColorStop(0.72, 'rgba(240,170,80,.9)'); q.addColorStop(0.74, 'rgba(200,120,50,.45)'); q.addColorStop(1, 'rgba(160,90,30,0)'); c.fillStyle = q; c.fillRect(0, 0, s, s);
    c.strokeStyle = '#2a1608'; c.lineWidth = 9;
    for (const rr of [0.72, 0.42, 0.14]) { c.beginPath(); c.arc(m, m, m * rr, 0, TAU); c.stroke(); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(m + Math.cos(a) * m * 0.14, m + Math.sin(a) * m * 0.14); c.lineTo(m + Math.cos(a) * m * 0.72, m + Math.sin(a) * m * 0.72); c.stroke(); c.beginPath(); c.arc(m + Math.cos(a + TAU / 24) * m * 0.58, m + Math.sin(a + TAU / 24) * m * 0.58, m * 0.11, 0, TAU); c.stroke(); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(19, 19), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  m.userData.fx = true;
  const p = new THREE.Vector3(-4.5, 15.4, -15.5).addScaledVector(new THREE.Vector3(-1, -0.98, -1).normalize(), 9);
  m.position.copy(p); m.lookAt(p.x + 1, p.y + 0.98, p.z + 1);
  kit.anim.push((t, w) => { const k = zones(w.ball).wheel; m.visible = k > 0.02; m.material.opacity = k; });
  return m;
}

// 道の下を支える橋脚と、奥へ続く大広間
function hall(kit) {
  const g = new THREE.Group(), outer = new THREE.Group();
  // 底の床
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2).translate(-20, GROUND, -20), ink({ paper: '#c4b08a', lift: -0.04, freq: 2.2, stone: 2 })); floor.receiveShadow = true; outer.add(floor);
  const grid = []; for (let i = -84; i <= 44; i += 4) grid.push(i, GROUND + 0.03, -84, i, GROUND + 0.03, 44, -84, GROUND + 0.03, i, 44, GROUND + 0.03, i);
  outer.add(lines(grid));
  // 大アーケード。奥の 2 面を、高さをずらして重ねる
  const walls = [];
  const wall = (axis, pos, a0, a1, rows, s, y0) => { for (let row = 0; row < rows; row++) for (let a = a0; a < a1; a += 6 * s) walls.push(axis === 'x' ? at(pos, y0 + row * 8 * s, a + 3 * s, Math.PI / 2, s, s, s) : at(a + 3 * s, y0 + row * 8 * s, pos, 0, s, s, s)); };
  wall('x', -36, -44, 20, 5, 1, GROUND); wall('z', -34, -36, 24, 5, 1, GROUND);
  wall('x', -56, -60, 36, 4, 1.7, GROUND); wall('z', -54, -56, 40, 4, 1.7, GROUND);
  outer.add(arcade(walls));
  // 橋脚。道の下から底まで
  const piers = [];
  for (const [x, y, z, w, d] of [[2, -0.6, 8, 2.6, 2.6], [2, 0.6, 1, 2.8, 2], [2, 1.4, -8.5, 3, 2], [-1.5, 10.2, -11, 2, 2.4], [-5, 10.2, -11, 2, 2.4], [-4.5, 18.2, -19.5, 3, 2], [-18.5, 18.2, -19, 2.4, 6], [-22.5, 18.2, -16.5, 2, 2]]) {
    piers.push(box(w, y - GROUND, d, x, (y + GROUND) / 2, z), box(w + 0.5, 0.35, d + 0.5, x, y - 0.5, z), box(w + 0.7, 0.8, d + 0.7, x, GROUND + 0.4, z));
    for (let h = y - 5; h > GROUND + 3; h -= 5) piers.push(box(w + 0.24, 0.22, d + 0.24, x, h, z));
  }
  outer.add(drawn(piers, STONE()));
  // 大階段をまたぐアーチ
  // 玉は斜め手前から見るので、右へずらして柱が玉を隠さないようにする
  const near = [at(4.6, 0.3 - 3.2, 9.5, 0, 2.2, 1.25, 0.7), at(4.6, 1.4 - 3.0, 4.6, 0, 2.2, 1.25, 0.7), at(4.6, 2.5 - 3.0, 0.2, 0, 2.2, 1.25, 0.7)];
  g.add(drawn([[0.3 - 3.2, 9.5], [1.4 - 3.0, 4.6], [2.5 - 3.0, 0.2]].flatMap(([y, z]) => [-0.8, 10].map((x) => box(1.1, y - GROUND, 0.9, x, (y + GROUND) / 2, z))), STONE()));
  const overs = arcade(near); overs.children[0].castShadow = true; g.add(overs);
  // 果てしない階段。どれも奥の闇へ上っていく
  const st = [], run = (...a) => st.push(...flight(...a));
  run([-4, -6, 14], [0, -1], 22, 2.6); run([-4, 1.4, 0], [-1, 0], 18, 2.4); run([-14.5, 7.4, -2], [0, -1], 20, 2.2);
  run([-9, -10, 6], [-1, 0], 26, 3); run([-24, -2, 4], [0, -1], 24, 3); run([-24, 6, -10], [1, 0], 14, 2);
  run([12, -12, -2], [0, -1], 30, 2.4); run([12, -2, -20], [-1, 0], 24, 2.4); run([0, 4.2, -26], [-1, 0], 30, 2.6);
  run([-28, 10, -8], [0, -1], 26, 2.4); run([6, -8, -28], [-1, 0], 36, 3); run([-30, -10, 14], [0, -1], 36, 3.4);
  outer.add(drawn(st, STONE(), false));
  // 宙に渡る細い橋
  const br = [];
  for (const [x, y, z, lx, lz] of [[-9, -1, -18, 22, 1.4], [-20, 8, -26, 1.4, 20], [6, 5, -20, 16, 1.4], [-27, 15, -8, 1.4, 22]]) { br.push(box(lx, 0.6, lz, x, y, z)); const n = Math.floor(Math.max(lx, lz) / 1.4); for (let i = 0; i <= n; i++) { const k = i / n - 0.5; br.push(box(0.1, 0.9, 0.1, x + (lx > lz ? k * lx : 0), y + 0.75, z + (lx > lz ? 0 : k * lz))); } br.push(box(lx > lz ? lx : 0.12, 0.12, lx > lz ? 0.12 : lz, x, y + 1.2, z)); }
  outer.add(drawn(br, STONE(), false));
  // 垂れる綱と鎖
  const rope = [], r = rng(11);
  for (let i = 0; i < 40; i++) { const x = -30 + r() * 40, z = -34 + r() * 24; if (x > -12 && z > -14) continue; const top = 34, bot = -6 + r() * 18; rope.push(x, top, z, x + r() - 0.5, bot, z + r() - 0.5); rope.push(x + r() - 0.5, bot, z + r() - 0.5, x + 0.4, bot - 0.6, z); }
  outer.add(lines(rope));
  g.add(outer);
  const shafts = [beam([-13, 29, -25], [-9, 15, -15], 1.2, 3.2, 0.55), beam([-18, 30, -24], [-14.5, 14, -16], 0.8, 2.4, 0.45), beam([-7, 27, -23], [-4, 13, -17], 0.7, 1.8, 0.35)];
  g.add(...shafts);
  // 渡りは煙が立ちこめ、光の筋が強く差す
  const haze = smoke(34, [11, 4], 5, 3.4, 0.34, 17); g.add(haze);
  const across = [beam([-9.5, 30, -23], [-11, 16, -17], 0.7, 2.2, 0.8), beam([-13, 30, -22], [-14.5, 16, -16], 0.6, 1.8, 0.8)]; g.add(...across);
  // 天窓を抜けたら、石の広間は下に閉じる
  kit.anim.push((t, w) => { const k = clamp(w.t / 4, 0, 1), rise = smooth(0, 1, k); overs.scale.y = Math.max(0.001, rise); overs.position.y = -0.2 * (1 - rise); const out = w.ball.y > 25.6 && w.ball.x < -18; outer.visible = !out; shafts.forEach((m) => { m.visible = w.ball.y > 14 && !out; });
    const near = w.ball.y > 15 && !out; haze.visible = near; across.forEach((m) => { m.visible = near; }); if (near) haze.tick(t, -12.5, 14.5, -18.5); });
  return g;
}

// 寝ている猫。石像のふりをしているが、尾だけ動く
function cat(kit) {
  const g = new THREE.Group(), ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z);
  // 玉の金色と見まちがえないよう、毛はくすんだ灰茶にする
  const fur = ink({ paper: '#9a8060', lift: 0.05, freq: 12 }), dark = ink({ paper: '#3a2412', freq: 12 }), white = ink({ paper: '#fbf2dc', lift: 0.35, freq: 14 });
  const ear = (x, z, r = 0.17, h = 0.42, y = 1.37) => new THREE.ConeGeometry(r, h, 4).translate(x, y, z);
  g.add(drawn([box(1.2, 0.5, 1.2, 0, 0.25, 0)], STONE()));
  g.add(mesh([ball(0.4, -0.12, 0.8, -0.08, 1.2, 0.75, 1), ball(0.33, 0.33, 0.95, 0.22), ear(0.2, 0.42), ear(0.52, 0.1), ball(0.11, 0.3, 0.57, 0.52, 1.6, 0.7, 1), ball(0.11, 0.6, 0.57, 0.2, 1, 0.7, 1.6)], fur));
  g.add(mesh([-0.3, -0.08, 0.12].map((q) => new THREE.TorusGeometry(0.31 * Math.sqrt(1 - (q / 0.5) ** 2), 0.035, 5, 14).rotateY(Math.PI / 2).translate(q - 0.12, 0.8, -0.08)), dark));
  g.add(mesh([ball(0.11, 0.54, 0.84, 0.43, 1, 0.7, 1)], white), mesh([ball(0.04, 0.63, 0.88, 0.52), ear(0.17, 0.45, 0.07, 0.16, 1.53), ear(0.55, 0.07, 0.07, 0.16, 1.53)], dark));
  g.add(lines([0.07, 1.16, 0.55, 0.2, 1.58, 0.42, 0.2, 1.58, 0.42, 0.33, 1.2, 0.33, 0.42, 1.2, 0.2, 0.52, 1.58, 0.1, 0.52, 1.58, 0.1, 0.65, 1.16, -0.03]));
  // 閉じた目とひげ
  g.add(lines([0.4, 1.02, 0.54, 0.47, 0.98, 0.52, 0.47, 0.98, 0.52, 0.53, 1.02, 0.49, 0.64, 1.02, 0.3, 0.66, 0.98, 0.23, 0.66, 0.98, 0.23, 0.64, 1.02, 0.16, 0.62, 0.86, 0.5, 0.95, 0.9, 0.45, 0.62, 0.84, 0.52, 0.9, 0.78, 0.6, 0.6, 0.86, 0.52, 0.45, 0.9, 0.85, 0.6, 0.84, 0.52, 0.45, 0.78, 0.82]));
  const tail = mesh([new THREE.TorusGeometry(0.36, 0.085, 6, 14, Math.PI).rotateX(Math.PI / 2).translate(0.36, 0, 0)], dark); tail.position.set(-0.6, 0.6, 0.12); g.add(tail);
  kit.anim.push((t) => { tail.rotation.y = 0.6 + Math.sin(t * 1.6) * 0.5; });
  return g;
}

function bridge(s, kit) {
  const g = new THREE.Group(), cx = 2, h = 1.7, z0 = -1, len = 5;
  const planks = [];
  for (let i = 0; i < 12; i++) planks.push(box(3.3, 0.2, len / 12 - 0.04, 0, -0.11, -(i + 0.5) * len / 12));
  const deck = new THREE.Group();
  deck.add(drawn(planks, ink({ paper: '#f0d9ac', lift: 0.22, freq: 9 })), drawn([box(0.14, 0.3, len, -1.68, -0.04, -len / 2), box(0.14, 0.3, len, 1.68, -0.04, -len / 2), ...[0.8, 2.5, 4.2].map((d) => box(3.4, 0.14, 0.16, 0, -0.27, -d))], DARK()));
  deck.position.set(cx, h, z0); g.add(deck);
  const posts = [];
  for (const e of [-2.05, 2.05]) posts.push(box(0.45, 8, 0.45, cx + e, h + 1.2, z0 + 0.1), box(0.7, 0.3, 0.7, cx + e, h + 5.3, z0 + 0.1), stick([cx + e, h + 3, z0 + 0.1], [cx + e, h + 5, z0 - 0.9], 0.09));
  g.add(drawn(posts, WOOD()));
  const link = new THREE.TorusGeometry(0.14, 0.038, 5, 8).scale(1, 1.5, 1), N = 26, chain = new THREE.InstancedMesh(link, DARK(), N * 2); chain.castShadow = true; chain.frustumCulled = false; g.add(chain);
  const gear = [];
  for (const e of [-2.4, 2.4]) { const w = new THREE.Group(); w.add(drawn([new THREE.TorusGeometry(0.6, 0.1, 6, 20), ...[0, 1, 2, 3].map((i) => box(1.2, 0.1, 0.1).rotateZ(i * Math.PI / 4))], WOOD())); w.rotation.y = Math.PI / 2; w.position.set(cx + e, h + 5.3, z0 + 0.1); g.add(w); gear.push(w); }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), o = new THREE.Object3D();
  kit.anim.push((t) => {
    const ang = Math.atan2(s.pts[s.nu][1] - h, len), stretch = 1 / Math.cos(ang);
    deck.rotation.x = ang; deck.scale.z = stretch;
    const tipY = h + Math.tan(ang) * len * 0.94, tipZ = z0 - len * 0.94;
    for (let side = 0; side < 2; side++) {
      const e = side ? 1.75 : -1.75; a.set(cx + e * 1.17, h + 5.2, z0 - 0.1); b.set(cx + e, tipY + 0.1, tipZ);
      for (let i = 0; i < N; i++) { o.position.lerpVectors(a, b, i / (N - 1)); o.position.y -= Math.sin(i / (N - 1) * Math.PI) * 0.15; o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); o.rotateY((i % 2) * Math.PI / 2); o.updateMatrix(); chain.setMatrixAt(side * N + i, o.matrix); }
    }
    chain.instanceMatrix.needsUpdate = true;
    gear.forEach((w) => { w.rotation.x = ang * 5; });
  });
  return g;
}

const bread = () => ink({ paper: '#a8682a', lift: 0, freq: 11 });
// 大滑車のかご。反対側の重りは大きなパン
function pulley(m, kit) {
  const g = new THREE.Group(), car = new THREE.Group(), top = 15.6, x = m.a[0], z = m.a[2];
  car.add(drawn([box(1.9, 0.18, 1.9, 0, -0.1, 0), box(2.05, 0.1, 0.12, 0, -0.2, 0.95), box(2.05, 0.1, 0.12, 0, -0.2, -0.95)], ink({ paper: '#e8cc98', lift: 0.18, freq: 10 })));
  const walls = {};
  for (const [k, ax, s] of [['n', 'z', -1], ['s', 'z', 1], ['w', 'x', -1], ['e', 'x', 1]]) {
    const geos = [];
    for (let i = 0; i <= 6; i++) { const q = -0.9 + i * 0.3; geos.push(cyl(0.045, 0.045, 0.5, ax === 'x' ? s * 0.93 : q, 0.25, ax === 'z' ? s * 0.93 : q, 5)); }
    geos.push(box(ax === 'x' ? 0.1 : 1.96, 0.1, ax === 'z' ? 0.1 : 1.96, ax === 'x' ? s * 0.93 : 0, 0.52, ax === 'z' ? s * 0.93 : 0));
    walls[k] = drawn(geos, WOOD()); car.add(walls[k]);
  }
  const ropes = []; for (const [a, b] of [[-0.93, -0.93], [0.93, -0.93], [0.93, 0.93], [-0.93, 0.93]]) ropes.push(stick([a, 0.5, b], [0, 3.1, 0], 0.035, 5));
  ropes.push(new THREE.TorusGeometry(0.16, 0.05, 5, 10).translate(0, 3.2, 0));
  car.add(mesh(ropes, DARK())); g.add(car);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), DARK()), rope2 = rope.clone(); g.add(rope, rope2);
  const wheel = new THREE.Group();
  wheel.add(drawn([new THREE.TorusGeometry(1.5, 0.2, 6, 28), new THREE.TorusGeometry(1.05, 0.09, 5, 24), ...[0, 1, 2, 3].map((i) => box(3, 0.18, 0.18).rotateZ(i * Math.PI / 4)), cyl(0.35, 0.35, 0.7, 0, 0, 0).rotateX(Math.PI / 2)], WOOD()));
  wheel.position.set(x + 1.5, top, z); g.add(wheel);
  g.add(drawn([box(0.5, top - 1, 0.5, x - 1.6, (top + 1) / 2 + 0.5, z - 1.5), box(0.5, top - 1, 0.5, x + 3.6, (top + 1) / 2 + 0.5, z - 1.5), box(5.8, 0.5, 0.5, x + 1, top + 0.4, z - 1.5), box(0.3, 0.3, 1.6, x + 1.5, top, z - 0.8), stick([x - 1.6, top - 2.4, z - 1.5], [x + 0.2, top + 0.3, z - 1.5], 0.13), stick([x + 3.6, top - 2.4, z - 1.5], [x + 1.8, top + 0.3, z - 1.5], 0.13)], WOOD()));
  const weight = new THREE.Group(), loaf = new THREE.SphereGeometry(0.85, 14, 10).scale(1.3, 0.62, 0.8);
  weight.add(new THREE.Mesh(loaf, bread()), mesh([-0.55, 0, 0.55].map((q) => box(0.12, 0.08, 0.55, 0, 0, 0).rotateY(0.6).translate(q, 0.527 * Math.sqrt(1 - (q / 1.1) ** 2) - 0.02, 0)), ink({ paper: '#f6e2b0', lift: 0.25, freq: 12 })));
  weight.add(mesh([new THREE.TorusGeometry(0.24, 0.05, 5, 10).translate(0, 0.72, 0)], DARK())); g.add(weight);
  const span = (mm, x1, y0, y1, z1) => { mm.scale.y = Math.max(0.01, y1 - y0); mm.position.set(x1, (y0 + y1) / 2, z1); };
  kit.anim.push(() => {
    car.position.set(m.px, m.py, m.pz); for (const k of 'nswe') walls[k].visible = !m.open.includes(k);
    const wy = 13 - (m.py - m.a[1]);
    span(rope, x, m.py + 3.2, top, z); span(rope2, x + 3, wy + 0.8, top, z); weight.position.set(x + 3, wy, z); wheel.rotation.z = -(m.py - m.a[1]) / 1.5;
  });
  return g;
}

// 大車輪。内側を亀が歩いて回している
function treadwheel(m, kit) {
  const g = new THREE.Group(), rot = new THREE.Group(), r = m.r;
  const geos = [];
  for (const z of [-1.3, 1.3]) {
    geos.push(new THREE.TorusGeometry(r + 0.15, 0.17, 6, 48).translate(0, 0, z), new THREE.TorusGeometry(r - 0.55, 0.11, 5, 48).translate(0, 0, z));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; geos.push(stick([0, 0, z], [Math.sin(a) * r, -Math.cos(a) * r, z], 0.1, 5)); }
  }
  for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; geos.push(box(0.34, 0.09, 2.6).rotateZ(a).translate(Math.sin(a) * (r + 0.28), -Math.cos(a) * (r + 0.28), 0)); }
  geos.push(cyl(0.55, 0.55, 3.2, 0, 0, 0, 14).rotateX(Math.PI / 2));
  rot.add(drawn(geos, WOOD())); rot.position.set(m.x, m.y, m.z); g.add(rot);
  g.add(drawn([stick([m.x - 3, m.y - r - 6, m.z - 1.9], [m.x, m.y, m.z - 1.9], 0.3), stick([m.x + 3, m.y - r - 6, m.z - 1.9], [m.x, m.y, m.z - 1.9], 0.3), stick([m.x, m.y, m.z - 1.9], [m.x, m.y, m.z - 1.5], 0.25)], DARK()));
  const turtle = new THREE.Group(), legs = [];
  turtle.add(drawn([new THREE.SphereGeometry(0.55, 12, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.75, 0.85)], ink({ paper: '#c9b47c', freq: 10 })), drawn([new THREE.SphereGeometry(0.2, 10, 8).translate(0.7, 0.14, 0), cyl(0.6, 0.6, 0.08, 0, 0, 0, 12).scale(1, 1, 0.85)], ink({ paper: '#e0cc9c', lift: 0.1, freq: 14 })));
  for (const [a, b] of [[0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]]) { const l = mesh([cyl(0.09, 0.11, 0.3, 0, -0.12, 0, 6)], DARK(), false); l.position.set(a, 0, b); turtle.add(l); legs.push(l); }
  g.add(turtle);
  kit.anim.push((t, w) => {
    rot.rotation.z = m.yaw;
    turtle.position.set(m.x + 1.4, m.y - Math.sqrt((r - 0.55) ** 2 - 1.96) + 0.32, m.z); turtle.rotation.z = 0.36;
    const step = m.yaw * 24; legs.forEach((l, i) => { l.rotation.z = Math.sin(step + (i === 1 || i === 2 ? Math.PI : 0)) * 0.5; });
  });
  return g;
}
function gondola(m, kit) {
  const g = new THREE.Group();
  g.add(drawn([box(1.9, 0.16, 1.9, 0, -0.09, 0)], ink({ paper: '#e8cc98', lift: 0.18, freq: 10 })));
  const walls = {};
  for (const [k, ax, s] of [['n', 'z', -1], ['s', 'z', 1], ['w', 'x', -1], ['e', 'x', 1]]) {
    const geos = [box(ax === 'x' ? 0.09 : 1.9, 0.09, ax === 'z' ? 0.09 : 1.9, ax === 'x' ? s * 0.92 : 0, 0.48, ax === 'z' ? s * 0.92 : 0)];
    for (let i = 0; i <= 3; i++) { const q = -0.9 + i * 0.6; geos.push(cyl(0.045, 0.045, 0.46, ax === 'x' ? s * 0.92 : q, 0.23, ax === 'z' ? s * 0.92 : q, 5)); }
    walls[k] = drawn(geos, DARK()); g.add(walls[k]);
  }
  g.add(mesh([stick([-0.92, 0.45, 0], [0, WHEEL_HANG, 0], 0.04), stick([0.92, 0.45, 0], [0, WHEEL_HANG, 0], 0.04), cyl(0.07, 0.07, 2.6, 0, WHEEL_HANG, 0, 6).rotateX(Math.PI / 2).translate(0, WHEEL_HANG, -WHEEL_HANG)], DARK()));
  kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); for (const k of 'nswe') walls[k].visible = !m.open.includes(k); });
  return g;
}

let PUFF = null;
const puffTex = () => (PUFF ||= canvasTex(128, (g, s) => { const r = rng(3); for (let i = 0; i < 26; i++) { const x = s / 2 + (r() - 0.5) * s * 0.45, y = s / 2 + (r() - 0.5) * s * 0.45, q = g.createRadialGradient(x, y, 0, x, y, s * 0.2); q.addColorStop(0, 'rgba(244,232,206,.3)'); q.addColorStop(1, 'rgba(244,232,206,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); } }));
// 立ちのぼる煙。板をカメラへ向けて並べる
function smoke(n, spread, rise, size, o, seed) {
  const r = rng(seed), mat = new THREE.MeshBasicMaterial({ map: puffTex(), color: '#efe7d4', transparent: true, opacity: o, depthWrite: false });
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, n), list = Array.from({ length: n }, () => [(r() - 0.5) * spread[0], r(), (r() - 0.5) * spread[1], 0.6 + r() * 0.8]);
  im.userData.fx = true; im.frustumCulled = false;
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(1, 0.98, 1), new THREE.Vector3(), new THREE.Vector3(0, 1, 0))), m = new THREE.Matrix4(), p = new THREE.Vector3(), s = new THREE.Vector3();
  im.tick = (t, x, y, z) => { list.forEach(([a, ph, b, k], i) => { const f = (ph + t * 0.09 * k) % 1, sz = size * k * (0.4 + f) * Math.sin(Math.min(1, f * 4) * Math.PI / 2) * (1 - f * f); m.compose(p.set(x + a + Math.sin(t * 0.5 + i) * 0.4, y + f * rise, z + b), q, s.set(sz, sz, sz)); im.setMatrixAt(i, m); }); im.instanceMatrix.needsUpdate = true; };
  return im;
}

// 鎖で吊った香炉
function censer(m, kit) {
  const g = new THREE.Group(), body = new THREE.Group();
  const prof = [[0, 0], [0.2, 0.02], [0.14, 0.12], [0.34, 0.3], [0.3, 0.5], [0.1, 0.68], [0.16, 0.74], [0, 0.86]].map(([a, b]) => new THREE.Vector2(a, b));
  const lathe = new THREE.LatheGeometry(prof, 16);
  body.add(drawn([lathe], ink({ paper: '#c89848', lift: 0.02, freq: 14 })), mesh([new THREE.TorusGeometry(0.32, 0.035, 5, 16).rotateX(Math.PI / 2).translate(0, 0.4, 0)], FLAME, false), glow(1.3, 0, 0.45, 0, 0.55));
  body.scale.setScalar(1.35); g.add(body);
  const chain = lines([0, 0, 0, 0, 1, 0, 0.3, 0, 0, 0, 0.35, 0, -0.3, 0, 0, 0, 0.35, 0]); g.add(chain);
  const fume = smoke(14, [0.3, 0.3], 3, 1.6, 0.55, m.a[0] | 0); g.add(fume);
  kit.anim.push((t) => { body.position.set(m.px, m.py, m.pz); chain.position.set(m.px, m.py + 0.85, m.pz); chain.scale.y = 7; fume.tick(t, m.px, m.py + 0.9, m.pz); });
  return g;
}
function inkpot(m, kit) {
  const g = new THREE.Group();
  g.add(drawn([cyl(0.22, m.r + 0.03, 0.34, 0, 0.17, 0, 10), cyl(0.12, 0.12, 0.12, 0, 0.4, 0, 8)], DARK()), drawn([stick([0, 0.4, 0], [0.35, 1.2, -0.1], 0.03, 4), new THREE.SphereGeometry(0.16, 6, 8).scale(0.45, 2.2, 1).rotateZ(-0.42).translate(0.35, 1.2, -0.1)], ink({ paper: '#f2ead8', lift: 0.2, freq: 18 })));
  kit.anim.push(() => g.position.set(m.px, m.py, m.pz));
  return g;
}

// 熱い風の柱と天窓。玉が抜けるとガラスが散って、外の色が見える
function heat(f, kit) {
  const g = new THREE.Group(), cx = f.x + f.w / 2, cz = f.z + f.d / 2, wy = 25.4, R = 2.5;
  g.add(drawn([cyl(1.75, 1.95, 0.16, cx, 18.42, cz, 24)], DARK()));
  const coals = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.6, 32, 2).rotateX(-Math.PI / 2), FLAME); coals.position.set(cx, 18.512, cz); coals.scale.setScalar(1); g.add(coals);
  g.add(lines(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU; return [cx + Math.cos(a) * 0.7, 18.525, cz + Math.sin(a) * 0.7, cx + Math.cos(a) * 1.6, 18.525, cz + Math.sin(a) * 1.6]; }).flat()));
  const stone = [new THREE.TorusGeometry(R, 0.26, 6, 40).rotateX(Math.PI / 2).translate(cx, wy, cz), new THREE.TorusGeometry(R + 0.75, 0.12, 5, 48).rotateX(Math.PI / 2).translate(cx, wy - 0.15, cz)];
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; stone.push(stick([cx + Math.cos(a) * R, wy, cz + Math.sin(a) * R], [cx + Math.cos(a) * (R + 0.75), wy - 0.15, cz + Math.sin(a) * (R + 0.75)], 0.09, 4)); }
  // 天井の肋。窓へ向かって四方から集まる
  for (const a of [2.4, 3.3, 4.2, 5.1]) { let p = [cx + Math.cos(a) * (R + 0.7), wy - 0.15, cz + Math.sin(a) * (R + 0.7)]; for (let i = 1; i <= 7; i++) { const d = R + 0.7 + i * 1.3, q = [cx + Math.cos(a) * d, wy - 0.15 - i * i * 0.17, cz + Math.sin(a) * d]; stone.push(stick(p, q, 0.22, 6)); p = q; } }
  g.add(drawn(stone, STONE(), false));
  const glass = new THREE.MeshBasicMaterial({ color: lin('#bfe4ff'), transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide });
  const shards = [], cols = ['#8fd0ff', '#ffd27a', '#ff9a8a', '#b8f0c0'], r = rng(9);
  for (let i = 0; i < 24; i++) {
    const a0 = i % 12 / 12 * TAU, a1 = a0 + TAU / 12, ri = i < 12 ? 0 : R * 0.52, ro = i < 12 ? R * 0.52 : R;
    const am = (a0 + a1) / 2, rm = (ri + ro) / 2 + (ri ? 0 : 0.1), mx = Math.cos(am) * rm, mz = Math.sin(am) * rm;
    const pts = [[ri, a0], [ro, a0], [ro, a1], [ri, a1]].map(([q, a]) => [Math.cos(a) * q - mx, 0, Math.sin(a) * q - mz]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((k) => pts[k]), 3));
    const mat = glass.clone(); mat.color = lin(cols[(i * 5) % 4]);
    const m = new THREE.Mesh(geo, mat); m.userData = { fx: true, home: [cx + mx, wy, cz + mz], v: [mx * (1.5 + r() * 2), 3 + r() * 5, mz * (1.5 + r() * 2)], s: [r() * 8, r() * 8] };
    m.add(lines([0, 1, 1, 2, 2, 3, 3, 0].flatMap((k) => pts[k]))); g.add(m); shards.push(m);
  }
  g.add(beam([cx, wy, cz], [cx, 18.5, cz], 4.4, 3.4, 0.8), beam([cx, 33, cz], [cx, wy, cz], 2, 4.4, 0.7));
  const wind = smoke(30, [2.4, 2.4], 9, 1.5, 0.32, 5); g.add(wind);
  const ember = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.085), FLAME, 70), em = Array.from({ length: 70 }, () => [r() * TAU, 0.2 + r() * 1.3, r()]), M = new THREE.Matrix4(); ember.frustumCulled = false; g.add(ember);
  let broke = null;
  kit.anim.push((t, w) => {
    const through = w.ball.y > wy - 0.5 && Math.hypot(w.ball.x - cx, w.ball.z - cz) < R;
    if (through && broke === null) broke = w.t;
    if (broke !== null && (w.t < broke || (w.ball.y < wy - 3 && w.checkIndex < 6))) broke = null;
    const a = broke === null ? 0 : w.t - broke;
    for (const m of shards) { const { home, v, s } = m.userData; m.visible = a < 2.4; m.position.set(home[0] + v[0] * a, home[1] + v[1] * a - 5 * a * a, home[2] + v[2] * a); m.rotation.set(s[0] * a, 0, s[1] * a); }
    wind.tick(t * 4, cx, 18.6, cz);
    em.forEach(([an, q, p], i) => { const k = (p + t * 0.3) % 1; M.makeTranslation(cx + Math.cos(an + k * 5) * q, 18.6 + k * 8.5, cz + Math.sin(an + k * 5) * q); ember.setMatrixAt(i, M); });
    ember.instanceMatrix.needsUpdate = true;
  });
  return g;
}

const paint = (color, o = {}) => new THREE.MeshStandardMaterial({ color: lin(color), roughness: 0.75, fog: false, ...o });
// 天窓の外。色のある朝の町
const RIVER = [[-30, -12], [-19, -5], [-13, 4], [-12, 13], [-17, 24], [-26, 34]];
function town(kit) {
  const g = new THREE.Group(), r = rng(21);
  const G0 = 11, unit = new THREE.BoxGeometry(1, 1, 1);
  const walls = [[], [], [], []], roofs = [[], [], [], [], []], gables = [[], [], [], [], []], wins = [], chim = [], domes = [[], []], shafts2 = [], cones = [[], []];
  const roofGeo = new THREE.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4);
  const gableGeo = new THREE.CylinderGeometry(1 / Math.sqrt(3), 1 / Math.sqrt(3), 1, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 0.2887, 0).scale(1, 1 / 0.866, 1);
  // 画面の右と奥を軸にした座標
  const world = (a, b) => [-28.5 + (a - b) * Math.SQRT1_2, -19 - (a + b) * Math.SQRT1_2];
  const curve = new THREE.CatmullRomCurve3(RIVER.map(([a, b]) => { const [x, z] = world(a, b); return new THREE.Vector3(x, G0 + 0.1, z); }));
  const banks = curve.getPoints(60);
  const wet = (x, z) => banks.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 17);
  const plaza = world(12.5, -1);
  for (let x = -80; x < 8; x += 3.6) for (let z = -70; z < 16; z += 3.6) {
    const px = x + (r() - 0.5) * 1.2, pz = z + (r() - 0.5) * 1.2;
    if (px > -35 && px < -19 && pz > -27 && pz < -11) continue;
    if (px + pz < -68 - r() * 5 || px + pz > -4 || wet(px, pz) || (px - plaza[0]) ** 2 + (pz - plaza[1]) ** 2 < 42) continue;
    // 手前は足場を隠さない低い町並みにする
    const low = px + pz > -30 ? 7 : 0;
    const w = 1.8 + r() * 1.5, d = 1.8 + r() * 1.5, top = Math.max(12.2, 18 + r() * r() * 7 - low - Math.max(0, -(px + pz) - 90) * 0.1), ry = (r() - 0.5) * 0.35;
    walls[Math.floor(r() * 4)].push(at(px, (top + G0) / 2, pz, ry, w, top - G0, d));
    const h = 0.8 + r() * 1.7, ci = Math.floor(r() * 5);
    if (r() < 0.55) roofs[ci].push(at(px, top + h / 2, pz, ry, w + 0.3, h, d + 0.3));
    else { const turn = r() < 0.5; gables[ci].push(at(px, top, pz, ry + (turn ? Math.PI / 2 : 0), (turn ? d : w) + 0.3, h * 0.85, (turn ? w : d) + 0.2)); }
    if (r() < 0.6) chim.push(at(px + w * 0.25, top + h * 0.6, pz - d * 0.2, ry, 0.34, h * 0.9 + 0.4, 0.34));
    for (let fl = 0; fl < 2; fl++) { const y = top - 0.9 - fl * 1.9; if (y < G0 + 0.6) break; for (let i = 0; i < 3; i++) { if (r() < 0.2) continue; wins.push(at(px + w / 2 + 0.03, y, pz - d / 3 + i * d / 3, ry, 0.05, 0.62, 0.3)); wins.push(at(px - w / 3 + i * w / 3, y, pz + d / 2 + 0.03, ry, 0.3, 0.62, 0.05)); } }
  }
  // 高い塔と丸屋根を散らす
  for (const [a, b, h, rr, kind] of [[-15, -2, 24.5, 1.0, 0], [14, 3, 27, 1.2, 1], [-21, 12, 26, 1.5, 2], [9, 17, 30, 1.1, 0], [-7, 27, 25, 2.2, 3], [18, -6, 20, 1.6, 2], [3, 33, 29, 1.0, 1], [20, 16, 24, 2.0, 3], [-9, 9, 22.5, 0.9, 1], [10.5, 1, 23, 0.8, 0]]) {
    const [x, z] = world(a, b);
    shafts2.push(at(x, (h + G0) / 2, z, 0, rr * 2, h - G0, rr * 2));
    for (let i = 0; i < 3; i++) { wins.push(at(x + rr + 0.03, h - 1 - i * 1.7, z, 0, 0.05, 0.8, 0.34)); wins.push(at(x, h - 1 - i * 1.7, z + rr + 0.03, 0, 0.34, 0.8, 0.05)); }
    if (kind < 2) cones[kind].push(at(x, h + rr * 1.7, z, 0, rr * 1.35, rr * 3.4, rr * 1.35));
    else { domes[kind - 2].push(at(x, h, z, 0, rr * 1.25, rr * 1.35, rr * 1.25)); cones[kind - 2].push(at(x, h + rr * 1.35 + 0.5, z, 0, 0.18, 1.1, 0.18)); }
  }
  // ゴールの塔。壁が一枚の板にならないよう、窓と帯を付ける
  const bands = [];
  for (const y of [24.2, 21.4, 18.6, 15.8]) bands.push(box(9.4, 0.22, 8.4, -28.5, y, -19));
  for (const y of [22.8, 20, 17.2, 14.4]) { for (let i = 0; i < 4; i++) wins.push(at(-31.6 + i * 2.1, y, -14.98, 0, 0.7, 1.3, 0.06)); for (let i = 0; i < 3; i++) wins.push(at(-23.98, y, -21.4 + i * 2.4, 0, 0.06, 1.3, 0.7)); }
  g.add(mesh([box(9, 13.2, 8, -28.5, 17.6, -19)], paint('#ecd2a4')), mesh(bands, paint('#b8663e'), false));
  const many = (geo, color, list, o) => { if (list.length) g.add(inst(geo, paint(color, o), list, true)); };
  ['#f2e2c4', '#f4c99a', '#e89c86', '#c9dccf'].forEach((c, i) => many(unit, c, walls[i]));
  ['#c4452a', '#3f6a9c', '#e09a30', '#7a2f3a', '#4a8a6a'].forEach((c, i) => { many(roofGeo, c, roofs[i], { flatShading: true }); many(gableGeo, c, gables[i], { flatShading: true }); });
  g.add(inst(unit, paint('#3c4a66'), wins));
  many(unit, '#a85a3c', chim);
  many(new THREE.CylinderGeometry(0.5, 0.56, 1, 10), '#f0dcb4', shafts2);
  const dg = new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2), cg = new THREE.ConeGeometry(1, 1, 10);
  many(dg, '#3f9a8a', domes[0]); many(dg, '#e8b440', domes[1], { metalness: 0.4, roughness: 0.4 });
  many(cg, '#c4452a', cones[0]); many(cg, '#35587e', cones[1]);
  // 川。岸の石と橋と舟
  const ribbon = (half, y, mat) => { const pos = [], n = 60; let prev = null; for (let i = 0; i <= n; i++) { const p = curve.getPoint(i / n), d = curve.getTangent(i / n), sx = -d.z * half, sz = d.x * half, cur = [[p.x + sx, y, p.z + sz], [p.x - sx, y, p.z - sz]]; if (prev) pos.push(...prev[0], ...cur[0], ...prev[1], ...prev[1], ...cur[0], ...cur[1]); prev = cur; } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; return m; };
  g.add(ribbon(3.7, G0 + 0.05, paint('#d8c29a', { side: THREE.DoubleSide })), ribbon(2.9, G0 + 0.12, paint('#2f8ec4', { side: THREE.DoubleSide, roughness: 0.25, metalness: 0.15, emissive: lin('#0c3050') })));
  const glint = [], bridge2 = [], boats = [], sails = [];
  for (let i = 0; i < 90; i++) { const u = r(), p = curve.getPoint(u), x = p.x + (r() - 0.5) * 4, z = p.z + (r() - 0.5) * 4, l = 0.3 + r() * 0.6; glint.push(new THREE.PlaneGeometry(l, 0.09).rotateX(-Math.PI / 2).rotateY(Math.PI / 4).translate(x, G0 + 0.16, z)); }
  for (const u of [0.3, 0.66]) { const p = curve.getPoint(u), d = curve.getTangent(u), a = Math.atan2(d.x, d.z); bridge2.push(box(7.6, 0.45, 1.5, 0, 1.1, 0).rotateY(a).translate(p.x, G0, p.z)); for (const k of [-2.2, 0, 2.2]) bridge2.push(box(0.55, 1.1, 1.5, k, 0.55, 0).rotateY(a).translate(p.x, G0, p.z)); for (const e of [-0.68, 0.68]) bridge2.push(box(7.6, 0.45, 0.14, 0, 1.5, e).rotateY(a).translate(p.x, G0, p.z)); }
  for (const u of [0.16, 0.45, 0.55, 0.82]) { const p = curve.getPoint(u), d = curve.getTangent(u), a = Math.atan2(d.x, d.z); boats.push(new THREE.CylinderGeometry(0.5, 0.3, 0.45, 8).scale(0.9, 1, 2.2).rotateY(a).translate(p.x, G0 + 0.4, p.z)); sails.push(new THREE.ConeGeometry(0.8, 1.9, 3).scale(1, 1, 0.12).rotateY(Math.PI / 4).translate(p.x, G0 + 1.7, p.z)); }
  g.add(mesh(glint, paint('#e8f6ff', { emissive: lin('#8ab0c8') }), false), mesh(bridge2, paint('#e6cfa2')), mesh(boats, paint('#8a4a2a')), mesh(sails, paint('#fff6e6')));
  g.add(mesh([new THREE.PlaneGeometry(96, 66).rotateX(-Math.PI / 2).rotateY(Math.PI / 4).translate(world(0, -4)[0], G0, world(0, -4)[1])], paint('#c2a882'), false));
  // 広場の石畳と噴水。朝日の影が長く伸びる
  g.add(mesh([cyl(6.2, 6.2, 0.2, plaza[0], G0 + 0.1, plaza[1], 24)], paint('#e8d2a8'), false), mesh([cyl(1.7, 1.9, 0.7, plaza[0], G0 + 0.55, plaza[1] + 1, 14), cyl(0.25, 0.35, 2.4, plaza[0], G0 + 1.4, plaza[1] + 1, 8)], paint('#f4e8cc')), mesh([cyl(1.45, 1.45, 0.1, plaza[0], G0 + 0.92, plaza[1] + 1, 14)], paint('#4aa8d0', { roughness: 0.2 }), false));
  const trees = [];
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = plaza[0] + Math.cos(a) * 5, z = plaza[1] + Math.sin(a) * 5; trees.push(new THREE.ConeGeometry(0.55, 2.4 + (i % 3) * 0.6, 7).translate(x, G0 + 1.5 + (i % 3) * 0.3, z)); }
  g.add(mesh(trees, paint('#3f7a42', { flatShading: true })));
  // 洗濯物。屋根の間に渡した綱に色とりどりの布
  const cords = [], cloth = [[], [], [], []], poles = [];
  for (const [a, b, da, db, y] of [[-10.5, -5, 6, 2.5, 17.2], [-12, 6, 5.5, -2, 17.8], [8, -7, 6, 3, 17], [10, 6, 6.5, -1.5, 20.5], [-9, 17, 7, 1, 21], [3, 22, 7, -2, 22]]) {
    const [x0, z0] = world(a, b), [x1, z1] = world(a + da, b + db), q = (u) => [x0 + (x1 - x0) * u, y - Math.sin(u * Math.PI) * 0.45, z0 + (z1 - z0) * u], ang = Math.atan2(-(z1 - z0), x1 - x0);
    for (const [x, z] of [[x0, z0], [x1, z1]]) poles.push(cyl(0.09, 0.09, y - G0, x, (y + G0) / 2, z, 5));
    for (let i = 0; i < 12; i++) cords.push(stick(q(i / 12), q((i + 1) / 12), 0.03, 3));
    for (let i = 1; i < 7; i++) { const p = q(i / 7), w2 = 0.5 + r() * 0.4, h2 = 0.6 + r() * 0.5; cloth[Math.floor(r() * 4)].push(new THREE.PlaneGeometry(w2, h2).translate(0, -h2 / 2, 0).rotateY(ang).translate(...p)); }
  }
  g.add(mesh([...cords, ...poles], paint('#4a3426'), false));
  ['#ffffff', '#e8485a', '#3f8ad8', '#ffc83a'].forEach((c, i) => { if (cloth[i].length) g.add(mesh(cloth[i], paint(c, { side: THREE.DoubleSide, emissive: lin(c).multiplyScalar(0.15) }))); });
  // 鳩の群れ。塔のまわりを大きく回る
  const bird = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.62, 0.22, 0.05, 0, 0, -0.16, 0, 0, 0.16, 0.62, 0.22, 0.05, 0, 0, -0.16, 0, 0, 0.16, -0.08, 0, -0.42, 0, 0.06, 0.34, 0.08, 0, -0.42], 3));
  const flock = new THREE.InstancedMesh(bird, new THREE.MeshBasicMaterial({ color: lin('#5a6076'), side: THREE.DoubleSide, fog: false }), 36); flock.frustumCulled = false; flock.userData.fx = true; g.add(flock);
  const clouds = [];
  for (let i = 0; i < 60; i++) { const x = -75 + r() * 60, z = -20 - r() * 50; if (x + z > -82 || x + z < -106) continue; for (let k = 0; k < 4; k++) clouds.push(new THREE.SphereGeometry(1.2 + r(), 10, 7).scale(1.3, 0.42, 1).translate(x + k * 1.6, 17 + r() * 5, z - k * 0.8)); }
  if (clouds.length) g.add(mesh(clouds, paint('#fff4e8', { emissive: lin('#5a4a48') }), false));
  g.visible = false;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){vec3 d=normalize(p);float h=d.y;vec3 c=mix(vec3(1.,.62,.36),vec3(.95,.55,.5),smoothstep(-.9,-.62,h));c=mix(c,vec3(.14,.4,.78),smoothstep(-.66,-.35,h));float s=max(0.,dot(d,normalize(vec3(-1.,-.52,-.55))));c+=vec3(1.,.75,.4)*(pow(s,90.)*1.6+pow(s,8.)*.35);gl_FragColor=vec4(c,1.);}',
  }));
  dome.userData.fx = true; dome.visible = false; dome.frustumCulled = false;
  const all = new THREE.Group(); all.add(g, dome);
  const o = new THREE.Object3D();
  kit.anim.push((t, w) => {
    const out = w.ball.y > 25.6 && w.ball.x < -18; g.visible = dome.visible = out; dome.position.set(w.ball.x, w.ball.y, w.ball.z);
    if (!out) return;
    for (let i = 0; i < 36; i++) {
      const lead = i < 18 ? 0 : 1, a = t * (lead ? -0.28 : 0.33) + lead * 2.4 + (i % 18) * 0.085, R = (lead ? 14 : 10) + (i * 7 % 5) * 0.7;
      o.position.set(-28.5 + Math.cos(a) * R, (lead ? 24 : 27.5) + Math.sin(t * 1.3 + i) * 0.4 + (i * 3 % 7) * 0.33, -19 + Math.sin(a) * R);
      o.rotation.set(0, -a + (lead ? Math.PI : 0), 0); o.scale.set(1, Math.sin(t * 9 + i * 1.7) * 1.8, 1); o.updateMatrix(); flock.setMatrixAt(i, o.matrix);
    }
    flock.instanceMatrix.needsUpdate = true;
  });
  return all;
}

function goal(G, kit) {
  const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2, h = G.h;
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.35, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: canvasTex(512, (c, s) => {
    const m = s / 2; for (const [r, col] of [[1, '#2a6e9a'], [0.86, '#ffd25a'], [0.74, '#d8442e'], [0.5, '#fff2d0'], [0.28, '#3f9a6a']]) { c.fillStyle = col; c.beginPath(); c.arc(m, m, m * r, 0, TAU); c.fill(); }
    c.fillStyle = '#ffffff'; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? m * 0.12 : m * 0.45; c[i ? 'lineTo' : 'moveTo'](m + Math.cos(a) * r, m + Math.sin(a) * r); } c.fill();
  }), roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
  rug.position.set(x, h + 0.02, z); rug.receiveShadow = true; g.add(rug);
  // 風見鶏と植木鉢。色はここから先だけ
  g.add(mesh([stick([G.x - 0.3, h, G.z - 0.6], [G.x - 0.3, h + 2.8, G.z - 0.6], 0.07), box(1.2, 0.07, 0.07, G.x - 0.3, h + 2.3, G.z - 0.6), box(0.07, 0.07, 1.2, G.x - 0.3, h + 2.3, G.z - 0.6)], paint('#4a3a2a')), mesh([new THREE.SphereGeometry(0.3, 10, 8).scale(1.4, 0.9, 0.3).translate(G.x - 0.3, h + 3, G.z - 0.6), new THREE.ConeGeometry(0.28, 0.5, 5).scale(1, 1, 0.3).rotateZ(0.8).translate(G.x - 0.72, h + 3.25, G.z - 0.6)], paint('#d8442e', { emissive: lin('#3a0c04') })));
  const pots = [], leaf = [], bloom = [[], []], r = rng(4);
  for (const [px, pz] of [[-32.3, -16], [-32.3, -22.3], [-29, -22.3], [-26, -22.3], [-32.3, -19]]) {
    pots.push(cyl(0.36, 0.26, 0.5, px, h + 0.25, pz, 8));
    for (let i = 0; i < 6; i++) { const q = [px + (r() - 0.5) * 0.5, h + 0.65 + r() * 0.35, pz + (r() - 0.5) * 0.5]; leaf.push(new THREE.IcosahedronGeometry(0.17, 0).translate(...q)); bloom[i % 2].push(new THREE.IcosahedronGeometry(0.09, 0).translate(q[0] + 0.08, q[1] + 0.15, q[2] + 0.08)); }
  }
  g.add(mesh(pots, paint('#c4623a')), mesh(leaf, paint('#4e9a48', { flatShading: true })), mesh(bloom[0], paint('#ff6a7a', { flatShading: true })), mesh(bloom[1], paint('#ffd23a', { flatShading: true })));
  const birds = Array.from({ length: 9 }, (_, i) => { const b = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.55, 0.2, 0, 0, 0, -0.1, 0, 0, 0.1, 0.55, 0.2, 0, 0, 0, -0.1, 0, 0, 0.1], 3)), new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide })); b.visible = false; g.add(b); return b; });
  kit.anim.push((t, w) => { const on = w.ball.y > 25.6 && w.ball.x < -18; birds.forEach((b, i) => { b.visible = on; const a = t * 0.35 + i * 0.7; b.position.set(x - 3 + Math.cos(a) * (4 + i % 3), h + 3 + Math.sin(t + i) * 0.5 + (i % 4) * 0.5, z - 3 + Math.sin(a) * (4 + i % 3)); b.rotation.y = -a; b.scale.y = Math.sin(t * 8 + i) * 1.6; }); });
  return g;
}

const ROOFTOP = () => paint('#d8744a', { vertexColors: true, map: canvasTex(512, (c, s) => {
  c.fillStyle = '#fff'; c.fillRect(0, 0, s, s); const n = 8, w = s / n, r = rng(8);
  for (let j = 0; j <= n; j++) for (let i = -1; i <= n; i++) { const x = i * w + (j % 2) * w / 2, y = j * w, v = 205 + Math.floor(r() * 50); c.fillStyle = `rgb(${v},${v},${v})`; c.strokeStyle = 'rgba(90,30,10,.7)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.arc(x + w / 2, y + w * 0.55, w / 2, 0, Math.PI); c.closePath(); c.fill(); c.stroke(); }
}) });

let rooftop = null;
export default {
  ground: GROUND, dust: [0.04, 0.035, '#fff0d0'],
  skirt: (w) => (w.cell.mat === 'parlor' ? 0.22 : w.cell.mat === 'tower' ? 2.2 : w.cell.mat === 'court' ? 0.9 : 1.6),
  floor: { main: ['#ffffff', '#ffffff'], floor: ['#ffffff', '#ffffff'], parlor: ['#ffffff', '#ffffff'], court: ['#ffffff', '#f2ece0'], tower: ['#ffffff', '#f4e4d8'] },
  trim: { color: '#1c1208', roughness: 0.8 },
  mat: (n) => (n === 'tower' ? (rooftop ||= ROOFTOP()) : n === 'court' ? ROAD({ paper: '#efdcb4', lift: 0.22 }) : n === 'line' || n === 'span' ? ROAD({ side: THREE.DoubleSide }) : ROAD()),
  side: (n) => (n === 'tower' ? paint('#f0dcb8', { side: THREE.DoubleSide }) : n === 'parlor' ? ink({ paper: '#e8d6ac', lift: 0.1, freq: 12, side: THREE.DoubleSide }) : ink({ paper: '#9c865e', lift: -0.08, stone: 0.5, freq: 6, side: THREE.DoubleSide })),
  sheet: (s, kit) => (s.skin === 'draw' ? bridge(s, kit) : null),
  float: heat,
  mover: (m, kit) => (m.type === 'wheel' ? treadwheel(m, kit) : m.wheel ? gondola(m, kit) : m.skin === 'pulley' ? pulley(m, kit) : m.skin === 'censer' ? censer(m, kit) : m.skin === 'inkpot' ? inkpot(m, kit) : null),
  rails(list) {
    const geos = [];
    for (const q of list) {
      const X = new THREE.Matrix4().makeBasis(new THREE.Vector3(...q.u), new THREE.Vector3(...q.v), new THREE.Vector3(...q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], n = Math.max(1, Math.round(L / 0.8));
      geos.push(box(L, 0.1, 0.14, 0, h - 0.02, 0).applyMatrix4(X));
      for (let i = 0; i <= n; i++) geos.push(cyl(0.05, 0.075, h * 2, -L / 2 + i * L / n, 0, 0, 6).applyMatrix4(X));
    }
    return geos.length ? drawn(geos, ink({ paper: '#b49c70', lift: -0.1, freq: 9 })) : new THREE.Group();
  },
  check(c, i, kit) {
    const g = new THREE.Group(), x = c.x + 0.35, z = c.z + 0.35;
    g.add(drawn([cyl(0.16, 0.24, 0.1, 0, 0.05, 0, 10), cyl(0.07, 0.07, 0.6, 0, 0.4, 0, 8)], ink({ paper: '#f2e4c0', lift: 0.2, freq: 14 })));
    const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 1), FLAME); f.position.y = 0.86; const gl = glow(1.8, 0, 0.86, 0, 0.9); g.add(f, gl);
    g.position.set(x, c.h, z);
    kit.anim.push((t, w) => { const on = w.checkIndex >= i; f.visible = gl.visible = on; f.scale.set(1, 1.7 + Math.sin(t * 11 + i) * 0.3, 1); });
    return g;
  },
  goal,
  // 背景の紙。薄い線で遠いアーチを重ねる
  sky(g, W, H, r) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#cdbb94'); q.addColorStop(0.55, '#e2d5b4'); q.addColorStop(1, '#b9a57e'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let layer = 0; layer < 3; layer++) {
      const w = W / (9 - layer * 2.2), a = 0.12 + layer * 0.07; g.strokeStyle = `rgba(70,48,24,${a})`; g.lineWidth = Math.max(1, W / 1400);
      for (let y = H * (0.2 + layer * 0.1); y < H * 1.2; y += w * 1.5) for (let x = -r() * w; x < W; x += w) {
        g.beginPath(); g.moveTo(x + w * 0.18, y + w * 1.2); g.lineTo(x + w * 0.18, y + w * 0.6); g.arc(x + w / 2, y + w * 0.6, w * 0.32, Math.PI, 0); g.lineTo(x + w * 0.82, y + w * 1.2); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke();
        g.beginPath(); for (let i = 0; i < 9; i++) { const px = x + i * w * 0.02; g.moveTo(px, y + w * 0.55); g.lineTo(px + w * 0.05, y + w * 1.2); } g.stroke();
      }
    }
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(90,60,30,${r() * 0.12})`; g.fillRect(r() * W, r() * H, 2, 2); }
  },
  post: POST,
  mood: (() => {
    const flameLow = lin('#f4e2bc').multiplyScalar(1.4), flameHigh = lin('#ffae38').multiplyScalar(2.2);
    const low = lin('#d8ccae'), mid = lin('#a4845a'), high = lin('#e8c490'), sunLow = lin('#fff2da'), sunHigh = lin('#ffc078'), morning = lin('#ffe6c0'), white = lin('#f4ecd8'), black = lin('#1c1008'), amber = lin('#7a4a1c');
    const ball2 = new THREE.Vector3();
    return (t, w, { sun, rim, bloom, scene, ball, camera }) => {
      const y = w.ball.y, z = zones(w.ball), { out, pull, wheel, cross } = z;
      // 大アーチの下では見上げ、滑車のかごでは底をのぞき込む。向きは変えないので操作は同じ
      const d = camera.position.length();
      CAM.d = d; CAM.ey = 0.98 - 0.8 * z.arches + 1.75 * z.down; CAM.ly = 3.3 * z.arches - 2.2 * z.down;
      camera.position.set(1, CAM.ey, 1).setLength(d); camera.lookAt(0, CAM.ly, 0); camera.updateMatrixWorld();
      U.time.value = t; U.dist.value = d;
      U.warm.value = smooth(8, 24, y) * 0.9 * (1 - cross);
      U.fire.value = 0.15 + 0.85 * smooth(1, 11, y);
      U.dusk.value = Math.max(smooth(11, 18.5, y) * (1 - 0.6 * smooth(20, 25, y)) * (1 - cross), pull, wheel);
      FLAME.color.copy(flameLow).lerp(flameHigh, U.fire.value);
      U.haze.value.copy(low).lerp(mid, smooth(2, 11, y)).lerp(high, smooth(17, 25, y)).lerp(black, pull).lerp(amber, wheel).lerp(white, cross);
      sun.color.copy(sunLow).lerp(sunHigh, smooth(6, 22, y) * (1 - cross)); if (out) sun.color.copy(morning);
      sun.intensity = out ? 5.2 : 2.5 - 1.3 * wheel - 0.7 * pull + 0.3 * cross;
      // 町では朝日を低くして、影を長く引く
      if (out) sun.position.set(-36, 14, 12); else sun.position.set(-18, 44, 10);
      if (rim) rim.intensity = 0.3 + 1.6 * wheel;
      if (scene) scene.environmentIntensity = out ? 0.95 : 0.5 - 0.22 * Math.max(pull, wheel) + 0.2 * cross;
      if (bloom) bloom.strength = out ? 0.2 : 0.3 + 0.12 * wheel;
      ball2.set(0, 0, 0).project(camera);
      const u = POST.uniforms;
      u.B.value.set(ball2.x * 0.5 + 0.5, ball2.y * 0.5 + 0.5); u.uTime.value = t;
      u.uArch.value = out ? 0 : Math.max(pull, wheel, cross * 0.85);
      u.uSide.value = out ? 0 : 1 - 0.85 * wheel - 0.6 * cross;
      u.uChain.value = out ? 0 : Math.max(pull, wheel * 0.7, cross * 0.5);
      u.uBeam.value = out ? 0 : Math.max(pull * 0.9, wheel * 0.6, cross * 0.7, z.arches * 0.5);
      u.uPit.value = pull; u.uBack.value = wheel; u.uMist.value = cross;
      u.uShift.value.set(Math.sin(w.ball.x * 0.35 + w.ball.z * 0.2) * 0.05, Math.sin(w.ball.y * 0.3) * 0.03);
    };
  })(),
  build(kit) {
    const g = new THREE.Group();
    // 世界の座標を作るための逆行列を、描く直前に取り直す
    const probe = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    probe.frustumCulled = false; probe.renderOrder = -1000; probe.onBeforeRender = () => { U.inv.value.copy(kit.group.matrixWorld).invert(); }; g.add(probe);
    g.add(page(kit), hall(kit), torches(kit), town(kit), layers(kit), shaft(kit), rose(kit));
    const nap = cat(kit); nap.position.set(-3.4, 0.9, 4.8); nap.scale.setScalar(1.9); g.add(nap);
    g.add(drawn([box(1.6, 17, 1.6, -3.4, -7.8, 4.8)], STONE()));
    kit.group.add(g);
  },
};
