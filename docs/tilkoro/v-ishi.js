// 歩く石の湖の見た目。地面も床も 1 枚のシェーダで、x の区間ごとに砂・地層・塩・水鏡・氷・泥へ変わる
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';
import { sheetMesh } from 'tilkoro/worlds.js';

const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (a, b, x) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; return o; };
const solid = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

// シェーダと共有する値
const U = {
  uT: { value: 0 }, uNight: { value: 0 }, uFrost: { value: 96 }, uBall: { value: new THREE.Vector3() }, uDawn: { value: 0 },
  uWalk: { value: 137 }, uRock: { value: 26 },
  uWake: { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, -99)) },
};

const GLSL = `
uniform float uT, uNight, uFrost, uDawn, uWalk, uRock; uniform vec3 uBall;
uniform vec3 uWake[8];
varying vec3 vP;
float sq(float a){ return a*a; }
vec3 gN = vec3(0.);
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
// 多角形の割れ目。x は境目までの距離、y は区画の乱数
vec2 cells(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 8., b = 8., id = 0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g = vec2(x,y), o = vec2(h21(i+g), h21(i+g+17.3))*.8+.1; float d = length(g+o-f); if(d<a){ b=a; a=d; id=h21(i+g+3.1);} else if(d<b) b=d; }
  return vec2(b-a, id); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 d = b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d), 0., 1.)); }
// 石の跡。中はくぼんで暗く、両わきは盛り上がって明るい
vec3 furrow(vec3 c, float d, float w){ float in_ = 1.-smoothstep(w*.7, w, d), lip = smoothstep(w, w*1.25, d)*(1.-smoothstep(w*1.25, w*1.9, d));
  c = mix(c, c*vec3(.52,.44,.44), in_); c = mix(c, c*.75, in_*smoothstep(.55,.0,abs(d/w-.55))); return c + lip*.12; }

// 朝日は奥から。t は溝の中心からの符号つき距離
vec3 groove(vec3 c, float t, float w){
  float in_ = 1.-smoothstep(w*.85, w, abs(t));
  c *= 1. - in_*mix(.66, .12, smoothstep(-w*.2, w*.75, t));
  c += .2*exp(-sq((t-w*.95)/(w*.16))) + .24*exp(-sq((t+w*1.18)/(w*.2)));
  float sh = smoothstep(w*1.0, w*1.2, t) * (1.-smoothstep(w*1.4, w*1.4+1.5, t));
  return c * (1. - .5*sh);
}
vec3 sand(vec2 p){
  float n = vn(p*.35), r = sin(p.x*7.5 + p.y*3.2 + vn(p*.9)*5.);
  vec3 c = mix(vec3(.66,.34,.17), vec3(.86,.55,.27), n);
  c += smoothstep(.5,1.,r)*.11 - smoothstep(.2,-.8,r)*.08 + (h21(floor(p*28.))-.5)*.07;
  // 横ばいの蛇の跡と、キツネの足跡
  vec2 q = p - vec2(5., 12.6);
  if(q.x>0.&&q.x<6.) c *= 1. - .3*step(abs(fract(q.x*1.6 - q.y*1.1)-.5), .09)*step(abs(q.y - sin(q.x)*.3), .45);
  vec2 f = p - vec2(9., 6.4); float k = floor(f.x*2.2);
  if(f.x>0.&&f.x<7.) c *= 1. - .35*(1.-smoothstep(.05,.09, length(vec2(fract(f.x*2.2)/2.2-.18, f.y - f.x*.12 - (mod(k,2.)-.5)*.22))));
  return c;
}
vec3 strata(vec3 P){
  float n = vn(P.xz*.45), h = P.y*1.7 + vn(P.xz*.1)*3.6 + n*.35 + P.x*.05;
  vec3 red = vec3(.62,.2,.17), cream = vec3(.93,.8,.56), green = vec3(.26,.5,.43), ochre = vec3(.86,.53,.14);
  float k = mod(floor(h), 4.), f = fract(h);
  vec3 c = k<1.?red:k<2.?cream:k<3.?green:ochre;
  c *= .9 + .2*vn(P.xz*3.) - .1*smoothstep(.07,0.,abs(f-.5))*vn(P.xz*1.4);
  // 層の段差。下の縁は影、上の縁は日
  c *= 1. - .42*smoothstep(.84, 1., f);
  c += .13*(1.-smoothstep(.0,.1,f));
  // 尾根の陰影
  vec3 nr = normalize(gN + vec3(0.,1e-4,0.));
  c *= clamp(.34 + .84*dot(nr, normalize(vec3(.75,.62,-.1))) + .1*nr.y, .45, 1.28);
  return c;
}
vec3 salt(vec2 p){
  vec2 q = cells(p*.8 + vn(p*.7)*.25);
  vec3 c = mix(vec3(.66,.56,.5), vec3(.82,.73,.64), q.y) * (.93 + .14*vn(p*5.));
  c *= 1. - .25*(1.-smoothstep(.04,.2,q.x));
  return mix(c, vec3(1.,.95,.88), 1.-smoothstep(.02,.075,q.x));
}
vec3 mud(vec2 p){
  vec2 q = cells(p*1.25 + vec2(vn(p*1.3), vn(p*1.3+7.))*.35), s = cells(p*3.6);
  vec3 c = mix(vec3(.5,.31,.2), vec3(.68,.47,.31), q.y) * (.92 + .16*vn(p*4.));
  c += .1*(1.-smoothstep(.06,.2,q.x));
  c *= 1. - .6*(1.-smoothstep(.015,.06,q.x)) - .12*(1.-smoothstep(.01,.06,s.x));
  return c;
}
// 夜の水面。空の星と天の川と月がそのまま映る
vec3 mirror(vec2 p, out vec3 glow){
  vec2 s = vec2(p.x - p.y, p.x + p.y)*.7071, ball = vec2(uBall.x - uBall.z, uBall.x + uBall.z)*.7071;
  float hz = ball.y - 3.7, up = step(s.y, hz);
  vec2 m = vec2(s.x, abs(s.y - hz));
  float wake = 0.;
  for(int i=0;i<8;i++){ float age = uT - uWake[i].z; if(age>0. && age<2.8){ float d = length(p - uWake[i].xy), R = .25 + age*.95; wake += (exp(-sq((d-R)*13.)) + .5*exp(-sq((d-R*.62)*13.))) * (1.-age/2.8); } }
  m += (vec2(sin(s.y*3.+uT*.7), sin(s.x*2.3+uT*.9))*.012 + wake*.05) * (1.-up);
  vec3 c = mix(vec3(.014,.022,.075), vec3(.04,.045,.135), vn(m*.14));
  float way = (fract((m.x*.5 + m.y*.86)*.085 + .1) - .5)*4.6 + (vn(m*.42)-.5)*1.5;
  float band = exp(-way*way);
  c += band*(vec3(.1,.085,.2) + vec3(.16,.13,.19)*vn(m*1.6)*vn(m*.7)) - exp(-sq(way*4.))*vn(m*1.1)*.06;
  glow = vec3(0);
  for(int i=0;i<3;i++){ float sc = i==0?1.3:i==1?3.1:7.; vec2 g = floor(m*sc), f = fract(m*sc)-.5 - (vec2(h21(g+1.7), h21(g+9.2))-.5)*.7;
    float k = h21(g + float(i)*31.), on = step(i==0?.82:i==1?.8:.9-.34*band, k), r = (i==0?.11:i==1?.085:.1)*(.6+fract(k*13.)*.8);
    glow += on * (1.-smoothstep(r*.3, r, length(f))) * mix(vec3(.6,.72,1.), vec3(1.,.85,.62), step(.6,fract(k*7.))) * (i==0?1.5:i==1?.8:.5) * (.8+.2*sin(uT*2.+k*60.)); }
  // 三日月と、水の上の光の道
  vec2 mo = vec2(s.x - ball.x - 3.1, m.y - 1.75); mo.x += sin(s.y*13. + uT*1.6)*.035*(1.-up);
  float md = length(mo), moon = (1.-smoothstep(.36,.46,md)) * smoothstep(.34,.46, length(mo - vec2(-.2,-.13)));
  glow += vec3(1.,.9,.66)*(moon*(up > .5 ? 1.25 : .8) + exp(-md*3.2)*.11);
  float px = s.x - ball.x - 3.1, path = exp(-sq(px/(.14 + m.y*.11))) * (1.-up) * exp(-max(m.y-1.75,0.)*.17);
  glow += vec3(1.,.82,.55)*path*smoothstep(.45,.78, vn(vec2(px*2.2, s.y*7.5 + uT*1.4)))*.8;
  // 山と逆さの山。1本の帯
  float ht = .22 + vn(vec2(s.x*.42, 3.))*.95 + vn(vec2(s.x*1.7, 9.))*.3;
  float hill = 1. - smoothstep(ht-.025, ht+.025, abs(s.y - hz) + sin(s.y*14. + uT*1.3)*.03*(1.-up));
  c = mix(c, vec3(.004,.006,.022), hill); glow *= 1. - hill;
  c += vec3(.1,.08,.17)*exp(-abs(s.y - hz)*14.);
  glow += vec3(.45,.62,1.)*wake*.34;
  float ph = fract(uT/9.); if(ph<.12){ vec2 a = vec2(ball.x, 0.) + vec2(-5.,3.6) + vec2(ph*55., -ph*14.); glow += vec3(1.)*(1.-smoothstep(.0,.05,seg(m, a, a-vec2(1.6,-.42))))*(1.-ph*8.); }
  return c;
}
void land(out vec3 col, out vec3 emi, out float rough){
  vec2 p = vP.xz; float x = vP.x + (vn(p*.3)-.5)*4. + (vn(p*1.7)-.5)*.8;
  emi = vec3(0); rough = .9;
  if(x < 20.) col = sand(p);
  else if(x < 24.) col = mix(sand(p), strata(vP), smoothstep(20.,24.,x));
  else if(x < 63.) col = strata(vP);
  else if(x < 69.) col = mix(strata(vP), salt(p), smoothstep(63.,69.,x));
  else if(x < 84.) col = salt(p);
  else if(x < 137.) col = salt(p);
  else col = mud(p);
  // 水が張る湖。塩の平原の先は水鏡
  float lake = smoothstep(79.5, 82.5, x) * (1. - smoothstep(133., 137., x));
  if(lake > 0.){
    vec3 glow, w = mirror(p, glow);
    float shallow = smoothstep(.75, .95, vCol);
    w = mix(w, w*1.06, shallow);
    // 凍り：霜の前線より手前が氷
    float fz = smoothstep(.4, -.4, p.x + (vn(p*1.1)-.5)*3. - uFrost) * smoothstep(96.,98.,p.x);
    vec2 q = cells(p*.55 + vn(p*2.)*.12); vec2 q2 = cells(p*1.9);
    vec3 ice = mix(vec3(.28,.46,.62), vec3(.55,.72,.84), vn(p*.8)) * (.7+.55*shallow);
    ice += (1.-smoothstep(.0,.045,q.x))*.5 + (1.-smoothstep(.0,.04,q2.x))*.12*vn(p*.6) + smoothstep(.6,.9,vn(p*2.6))*.12;
    float front = exp(-abs(p.x - uFrost)*1.6) * step(97., p.x) * (1.-uDawn);
    vec3 wc = mix(w, ice + glow*.3, fz);
    emi = glow*(1.-fz*.7) + vec3(.35,.6,.9)*front*.5;
    // 夜明け：氷が割れて、割れ目に朝の色がさす
    float brk = uDawn * smoothstep(111.,116.,p.x);
    if(brk > 0.){
      vec2 b = cells(p*.42 + vn(p*.9)*.4);
      vec3 water = mix(vec3(.03,.08,.2), vec3(.36,.3,.5), smoothstep(.45,.85, vn(vec2(p.x*.5 - p.y*.5, uT*.3 + (p.x+p.y)*1.3))));
      vec3 floe = ice*vec3(1.06,1.,1.) + .22*(1.-smoothstep(.1,.2,b.x));
      float gap = 1. - smoothstep(.05, .09, b.x - .025*sin(uT*.8 + b.y*30.));
      gap = max(gap, step(b.y, .2));
      wc = mix(wc, mix(floe, water, gap), brk);
      emi = mix(emi, vec3(1.,.72,.5)*(1.-smoothstep(.0,.02,abs(b.x-.1)))*.35, brk);
    }
    col = mix(col, wc, lake);
    emi *= lake;
    rough = mix(.9, mix(.3, .65, uNight), lake);
  }
  // 石の跡：背に乗る石、前を歩く石、朝の湖底の何本もの線
  if(p.x > 124. && p.x < 133. && p.y > uRock + 1.) col = furrow(col, abs(p.x - 128.5), 1.1) ;
  if(p.x > 131. && p.x < uWalk){ float d = abs(p.y - (11. + sin(p.x*.21)*.8)), a = smoothstep(131., 133.5, p.x); vec3 c = furrow(col, d, 1.15);
    c *= 1. - .45*(1.-smoothstep(.75,.95,d))*(.7+.3*smoothstep(.1,.3, abs(fract(d*2.4)-.5))); c = mix(c, mix(vec3(.12,.12,.28), vec3(.95,.5,.34), smoothstep(.45,.8, vn(p*vec2(.7,1.6)))), .75*(1.-smoothstep(.45,.6,d))); c *= 1. - .35*(1.-smoothstep(.8,1.,d)); col = mix(col, c, a); emi += vec3(1.,.55,.3)*a*.22*smoothstep(1.1,1.3,d)*(1.-smoothstep(1.3,1.5,d)); }
  if(p.x > 135.){
    float bx = uWalk + 1., bz = 9.7 + sin(bx*.21)*.8;
    vec2 d = p - vec2(bx, bz), dir = vec2(.26, .966);
    float t = dot(d, dir), w = abs(d.x*dir.y - d.y*dir.x), half_ = 3.2 - t*.09;
    col = mix(col, col*vec3(.3,.2,.3), (1.-smoothstep(half_-.5, half_+.2, w)) * smoothstep(-1., 1., t) * (1.-smoothstep(8., 17., t)));
  }
  if(p.x > 142.){
    float a = smoothstep(142., 147., p.x);
    vec3 c = col * mix(vec3(1.), vec3(1.3,1.16,1.12), smoothstep(148.,156.,p.x));
    c = groove(c, p.y - (6. + sin(p.x*.17)*2.2 + (p.x-150.)*.12), .55);
    c = groove(c, p.y - (-.5 + sin(p.x*.23+2.)*1.3 - (p.x-150.)*.18), .75);
    c = groove(c, p.y - (19.5 + sin(p.x*.14+4.)*2.4 - (p.x-150.)*.2), .65);
    c = groove(c, p.y - (25. + sin(p.x*.19+1.)*1.6 + (p.x-150.)*.1), .85);
    c = groove(c, p.y - (1.9 + sin(p.x*.4)*.5 + (p.x-160.)*.05), .28);
    // 急に曲がる線
    c = furrow(c, min(seg(p, vec2(143.,29.), vec2(159.,23.)), seg(p, vec2(159.,23.), vec2(162.5,31.))), .55);
    // 小石が引いた小さな線
    c = furrow(c, seg(p, vec2(159.4,9.3), vec2(160.9,9.9)), .07);
    col = mix(col, c, a);
  }
}
`;

// 影と照り返しは標準の材質にまかせ、色だけを差し替える
function landMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, envMapIntensity: 0.35 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 vP, vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vN = normal;');
    s.fragmentShader = 'varying vec3 vN;\n' + GLSL.replace('void land(', 'float vCol;\nvoid land(') + s.fragmentShader
      .replace('#include <color_fragment>', 'vec3 landC, landE; float landR; vCol = vColor.r; gN = vN; land(landC, landE, landR); diffuseColor.rgb *= landC * vColor.rgb;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = landR;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += landE;');
  };
  m.customProgramCacheKey = () => 'ishi-land';
  return m;
}
let LAND, CUT;
const land = () => (LAND ||= landMaterial());
// 床の切り口。同じ地層を暗くして見せる
const cut = () => (CUT ||= Object.assign(landMaterial(), { side: THREE.DoubleSide, color: new THREE.Color('#8f7f7c') }));

// ───── 地形
const BASE = [[-30, 4.3], [15, 4.2], [25, 2.0], [44, 1.7], [56, 1.6], [68, 1.0], [84, 0.95], [100, 0.85], [113, 0.6], [124, 0.15], [134, 0.4], [142, 0.6], [200, 0.55]];
const baseY = (x) => { let i = 1; while (i < BASE.length - 1 && BASE[i][0] < x) i++; const [a, p] = BASE[i - 1], [b, q] = BASE[i]; return p + (q - p) * clamp((x - a) / (b - a)); };
const wave = (x, z) => Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.cos(z * 0.27 - x * 0.11);

function floorSamples(lv) {
  const grid = new Map(), add = (x, y, z) => { const k = `${Math.floor(x / 4)},${Math.floor(z / 4)}`; (grid.get(k) || grid.set(k, []).get(k)).push([x, y, z]); };
  for (const c of lv.cells.values()) if (c.mat !== 'crumble') for (const [a, b, i] of [[0, 0, 0], [1, 0, 1], [1, 1, 2], [0, 1, 3], [0.5, 0.5, 0]]) add(c.x + a, c.h[i], c.z + b);
  for (const s of lv.sheets) for (const p of s.pts) add(p[0], p[1], p[2]);
  return grid;
}

function terrain(lv, kit) {
  const S = floorSamples(lv), step = 0.55, x0 = -18, x1 = 186, z0 = -20, z1 = 48, nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const P = new Float32Array((nx + 1) * (nz + 1) * 3), C = new Float32Array(P.length), idx = [];
  for (let j = 0, n = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, n += 3) {
    const x = x0 + i * step, z = z0 + j * step;
    let d = 12, y = 0, front = false, cap = 1e9;
    const gx = Math.floor(x / 4), gz = Math.floor(z / 4);
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (const [px, py, pz] of S.get(`${gx + a},${gz + b}`) || []) {
      const q = Math.hypot(px - x, pz - z);
      if (q < d) { d = q; y = py; front = x + z > px + pz; }
      if (q < 2.2) cap = Math.min(cap, py - 0.07 + Math.max(0, q - 0.8) * 1.4);
    }
    const lake = ease(80, 85, x) * (1 - ease(132, 138, x)), B = baseY(x), far = ease(1.6, 7, d);
    // 手前（カメラ側）は低く、奥だけ盛り上げる
    const amp = x < 22 ? 2.0 : x < 66 ? 3.7 : x < 84 ? 0.3 : x < 137 ? 0 : 0.12;
    const hill = x < 22 ? Math.max(0, wave(x * 1.3, z * 1.7)) : x < 66 ? (0.5 + 0.5 * wave(x * 1.15, z * 1.45)) ** 1.6 : Math.abs(wave(x, z));
    let h = B + hill * amp * far * (front ? 0.2 : 1) - (front ? far * 0.5 : 0) + wave(x * 3, z * 3) * 0.05;
    h = y + (h - y) * ease(0.6, 4, d) - 0.06 - (d < 0.9 ? 0.14 : 0);
    if (d >= 12) h = B + hill * amp * (x + z > 15 + x ? 0.2 : 1);
    if (lake > 0) h = h + (baseY(x) - 0.05 - h) * lake * ease(0.2, 1.4, d);
    h = Math.min(h, cap);
    // 氷の板と石が渡る淵は一段低い
    h -= 0.7 * ease(117.6, 118.4, x) * (1 - ease(121.6, 122.2, x)) + 0.6 * ease(126.6, 127.2, x) * (1 - ease(129.8, 130.4, x)) * ease(19, 21, z);
    P[n] = x; P[n + 1] = h; P[n + 2] = z;
    const k = 0.66 + 0.1 * ease(0, 6, d);
    C[n] = C[n + 1] = C[n + 2] = lake > 0.5 ? 0.62 : k;
  }
  const W = nx + 1;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, land()); m.receiveShadow = true;
  const height = (x, z) => P[(Math.min(nz, Math.max(0, Math.round((z - z0) / step))) * W + Math.min(nx, Math.max(0, Math.round((x - x0) / step)))) * 3 + 1];
  return { mesh: m, height, clear: (x, z) => { const gx = Math.floor(x / 4), gz = Math.floor(z / 4); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [px, , pz] of S.get(`${gx + a},${gz + b}`) || []) if (Math.hypot(px - x, pz - z) < 1.3) return false; return true; } };
}

// ───── 石や植物
function rockGeo(seed, r, flat = 0.6, detail = 1, rough = 0.55) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, q = rng(seed), k = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`, s = k.get(key) ?? k.set(key, 0.975 - rough / 2 + q() * rough).get(key);
    p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * flat, p.getZ(i) * s);
  }
  g.computeVertexNormals(); return g;
}
// 朝日を背に縁が光る黒い石
function stoneMat() {
  const m = phys({ color: '#4a3c3c', roughness: 0.85, flatShading: true });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1.,.42,.18)*pow(1.-abs(dot(normal, normalize(vViewPosition))), 3.5)*.55 + vec3(.012,.008,.02);');
  };
  return m;
}
// 歩く石。上は平らで、わきはごつごつ
function walker(seed, hw, hd, tall) {
  const g = new THREE.CylinderGeometry(1, 0.86, tall, 16, 4).toNonIndexed(), p = g.attributes.position, q = rng(seed), k = new Map(), c = new Float32Array(p.count * 3), col = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const key = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`, s = k.get(key) ?? k.set(key, q()).get(key), top = y > tall / 2 - 0.01;
    const a = Math.atan2(z, x), R = Math.hypot(x, z), out = 1 / Math.max(Math.abs(Math.cos(a)) ** 3 + Math.abs(Math.sin(a)) ** 3, 0.3) ** (1 / 3);
    x *= out * hw * (top ? 1.02 : 1.0 + s * 0.3); z *= out * hd * (top ? 1.02 : 1.0 + s * 0.3);
    y = top ? (R < 0.1 ? 0 : -s * 0.04) : y - tall / 2 + (s - 0.5) * 0.14;
    p.setXYZ(i, x, y, z);
    col.set('#3a302e').lerp(lin('#6a5650'), top ? 0.5 + s * 0.3 : s * 0.5).toArray(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  const m = phys({ vertexColors: true, roughness: 0.75, flatShading: true });
  m.onBeforeCompile = stoneMat().onBeforeCompile; m.customProgramCacheKey = () => 'ishi-stone';
  return solid(g, m);
}

function scatter(group, geo, mat, list) {
  const im = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D();
  list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(0, q[4] || 0, 0); o.scale.setScalar(q[3]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.castShadow = im.receiveShadow = true; group.add(im); return im;
}

// 奥の山並み。空に向かって薄くなる
function range(group, z, y, h, color, seed, x0, x1, lean = 0) {
  const q = rng(seed), pos = [], col = [], N = 130;
  let prev = null;
  for (let i = 0; i <= N; i++) {
    const x = x0 + (x1 - x0) * i / N, t = y + h * (lean ? 0.08 + 0.7 * Math.abs(Math.sin(i * 0.085 + seed * 1.7)) ** 3 + 0.3 * Math.abs(Math.sin(i * 0.27 + seed)) + q() * 0.16
      : 0.35 + 0.4 * Math.abs(Math.sin(i * 0.19 + seed)) + 0.25 * Math.abs(Math.sin(i * 0.53 + seed * 2)) + q() * 0.14);
    if (prev) { const k = t > prev[1] ? 1.12 : 0.88; for (const c of [1.45, 1.45, k, 1.45, k, k]) col.push(c, c, c); }
    if (prev) pos.push(prev[0] + lean, y - 3, z, x + lean, y - 3, z, x, t, z - 1.5, prev[0] + lean, y - 3, z, x, t, z - 1.5, prev[0], prev[1], z - 1.5);
    prev = [x, t];
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: lin(color), vertexColors: true, fog: false, side: THREE.DoubleSide }));
  group.add(m); return m;
}

// ───── 空の絵。夕暮れ、夜、夜明け、朝
function paintSky(g, W, H, stops, sunAt, stars) {
  const q = g.createLinearGradient(0, 0, 0, H * 0.75); stops.forEach((c, i) => q.addColorStop(i / (stops.length - 1), c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const r = rng(91);
  if (sunAt) { const [x, y, col] = sunAt, k = g.createRadialGradient(x * W, y * H, 0, x * W, y * H, H * 0.45); k.addColorStop(0, `rgba(${col},1)`); k.addColorStop(0.1, `rgba(${col},.55)`); k.addColorStop(1, `rgba(${col},0)`); g.fillStyle = k; g.fillRect(0, 0, W, H); }
  for (let i = 0; i < stars; i++) { g.fillStyle = `rgba(235,240,255,${0.2 + r() * 0.8})`; g.beginPath(); g.arc(r() * W, r() * H, r() ** 3 * 2.2 + 0.4, 0, 7); g.fill(); }
  for (let i = 0; i < 34; i++) { g.fillStyle = `rgba(255,${150 + r() * 70 | 0},${130 + r() * 60 | 0},${stars ? 0.05 : 0.16})`; g.beginPath(); g.ellipse(r() * W, H * (0.05 + r() * 0.4), 60 + r() * 220, 3 + r() * 9, 0, 0, 7); g.fill(); }
}
const skyTex = (stops, sunAt, stars) => { const c = document.createElement('canvas'); c.width = 768; c.height = 512; paintSky(c.getContext('2d'), 768, 512, stops, sunAt, stars); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

// 時間の移り変わり。x が進むと空と光が変わる
const HOURS = [
  { x: 0, sun: '#ffc496', si: 2.7, haze: '#d9a0a0', near: 12, far: 48, bloom: 0.3 },
  { x: 40, sun: '#ffc9a6', si: 2.6, haze: '#c795b0', near: 12, far: 46, bloom: 0.32 },
  { x: 68, sun: '#ffae98', si: 2.0, haze: '#9a6890', near: 9, far: 34, bloom: 0.36 },
  { x: 85, sun: '#8ea6ff', si: 0.9, haze: '#111638', near: 11, far: 34, bloom: 0.55 },
  { x: 108, sun: '#9fb8ff', si: 1.1, haze: '#1d2450', near: 11, far: 36, bloom: 0.5 },
  { x: 122, sun: '#ffc0a8', si: 1.9, haze: '#7a689a', near: 10, far: 38, bloom: 0.45 },
  { x: 142, sun: '#ffc690', si: 2.8, haze: '#e8a284', near: 10, far: 42, bloom: 0.36 },
  { x: 160, sun: '#ffe0b0', si: 2.9, haze: '#f2cfae', near: 14, far: 60, bloom: 0.26 },
];
const tmpA = new THREE.Color(), tmpB = new THREE.Color();

export default {
  ground: -1.6, thick: 0.35, skirt: 0.8, trim: null,
  dust: [0.06, 0.18, '#ffd9b0'],
  floor: { main: ['#ffffff', '#fbf8f4'] },
  mat: () => land(),
  side: () => cut(),

  sky(g, W, H) { paintSky(g, W, H, ['#241d4a', '#70406e', '#d2685c', '#f6ad68', '#ffd493'], [0.72, 0.3, '255,214,150'], 40); },

  sheet(s, kit) {
    // 水鏡と氷の床は、縁を薄い塩の帯にする
    const side = s.skin === 'mirror' || s.skin === 'frost' ? phys({ color: '#8b93ad', roughness: 0.8, side: THREE.DoubleSide }) : s.skin === 'groove' ? cut() : land();
    const thick = s.skin === 'groove' ? 0.2 : 0.1;
    // 床の端は大地の色へなじませて、板の四角を消す
    const gap = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
    const flat = s.skin !== 'mirror' && s.skin !== 'frost' && gap(s.at(0, 0.5), s.at(1, 0.5)) < 2.2 * gap(s.at(0.5, 0), s.at(0.5, 1));
    const paint = s.skin === 'mirror' || s.skin === 'frost' ? undefined : (u, v) => {
      const e = Math.min(v, 1 - v, flat ? Math.min(u, 1 - u) : 1), t = Math.min(1, e / (flat ? 0.22 : 0.3));
      return new THREE.Color().setScalar(0.76 + 0.24 * t * t * (3 - 2 * t));
    };
    const o = sheetMesh(s, land(), side, kit.anim, thick, paint);
    // 低い日の影が縁に黒い線を引くので、床は影を落とさない
    o.traverse((c) => { c.castShadow = false; });
    return o;
  },

  crumble(c) {
    const g = new THREE.CylinderGeometry(0.62, 0.55, 0.2, 6); g.rotateY((c.x * 7 + c.z * 3) % 6); g.scale(0.88, 1, 0.88);
    return solid(g, phys({ color: '#f4e6d4', roughness: 0.55, clearcoat: 0.6 }));
  },

  mover(m, { anim }) {
    const o = new THREE.Group();
    if (m.skin === 'rock') {
      o.add(walker(5, m.hw, m.hd, 0.95));
      // 石の背の縁のこぶと割れ目。まん中は玉のために平らに残す
      const q = rng(23), knobs = [], cracks = [];
      for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + q() * 0.2; knobs.push([Math.cos(a) * m.hw * (0.82 + q() * 0.12), -0.02, Math.sin(a) * m.hd * (0.82 + q() * 0.12), 0.5 + q(), q() * 6]); }
      scatter(o, rockGeo(31, 0.2, 0.7, 0), stoneMat(), knobs);
      for (let i = 0; i < 7; i++) { let a = i * 0.9 + q(), r = 0.25; for (let j = 0; j < 4; j++) { const na = a + (q() - 0.5) * 0.5, nr = r + 0.22 + q() * 0.1; cracks.push(Math.cos(a) * r * m.hw, 0.012, Math.sin(a) * r * m.hd, Math.cos(na) * nr * m.hw, 0.012, Math.sin(na) * nr * m.hd); a = na; r = nr; } }
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cracks, 3));
      o.add(fx(new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: '#2a1612' }))));
    } else {
      const s = new THREE.Shape(), q = rng(17), N = 11;
      for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), t = Math.sin(a), k = (i === N ? 1.08 : 0.98 + q() * 0.2) / Math.max(Math.abs(c), Math.abs(t)) ** 0.8; s[i ? 'lineTo' : 'moveTo'](c * k * m.hw, t * k * m.hd); }
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 1 });
      g.rotateX(Math.PI / 2); g.translate(0, -0.04, 0);
      o.add(solid(g, phys({ color: '#bfe2f4', roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.86, emissive: lin('#4a86c0'), emissiveIntensity: 0.28 })));
      // 板の中のひび
      const lines = [];
      for (let i = 0; i < 9; i++) { let x = (q() - 0.5) * m.hw * 1.6, z = (q() - 0.5) * m.hd * 1.6; for (let j = 0; j < 4; j++) { const nx = x + (q() - 0.5) * 0.8, nz = z + (q() - 0.5) * 0.8; lines.push(x, 0.005, z, nx, 0.005, nz); x = nx; z = nz; } }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
      const rim = new THREE.BufferGeometry().setFromPoints(s.getPoints().map((v) => new THREE.Vector3(v.x * 1.02, 0.012, v.y * 1.02)));
      o.add(fx(new THREE.LineLoop(rim, new THREE.LineBasicMaterial({ color: '#ffe0c8' }))));
      o.add(fx(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 }))));
    }
    anim.push((t, w) => { o.position.set(m.px, m.py, m.pz); if (m.skin === 'rock') U.uRock.value = m.pz; });
    return o;
  },

  // 手すりは岩の並びにする
  rails(rails) {
    if (!rails.length) return null;
    const o = new THREE.Group(), list = [];
    for (const k of rails) for (let u = -1; u <= 1; u += 0.22) list.push([k.c[0] + k.u[0] * k.e[0] * u, k.c[1] - 0.1, k.c[2] + k.u[2] * k.e[0] * u, 0.7 + Math.abs(Math.sin(u * 9)) * 0.6, u * 20]);
    scatter(o, rockGeo(13, 0.28, 0.9), phys({ color: '#b98a54', roughness: 0.9, flatShading: true }), list);
    return o;
  },

  // つむじ風：砂の粒がらせんを描いて昇る
  float(f, { anim }) {
    const N = 900, pos = new Float32Array(N * 3), seed = new Float32Array(N * 3), q = rng(3);
    for (let i = 0; i < N * 3; i++) seed[i] = q();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const o = fx(new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffe6bc', size: 0.15, transparent: true, opacity: 0.85, depthWrite: false })));
    o.frustumCulled = false;
    anim.push((t) => {
      for (let i = 0; i < N; i++) {
        const u = (seed[i * 3] + t * (0.18 + seed[i * 3 + 1] * 0.12)) % 1, a = seed[i * 3 + 2] * 6.283 + t * (3.4 - u * 1.6), R = 0.35 + u * u * 2.4 + seed[i * 3 + 1] * 0.45;
        pos[i * 3] = 46.3 + Math.sin(u * 3 + t) * 0.35 + Math.cos(a) * R; pos[i * 3 + 1] = 2.2 + u * 7; pos[i * 3 + 2] = 10.5 + Math.sin(a) * R * 0.8;
      }
      g.attributes.position.needsUpdate = true;
    });
    return o;
  },

  // 中継点：石積み。通ると上の石に灯がともる
  check(c, i, { anim }) {
    const o = new THREE.Group(), m = phys({ color: '#7d6458', roughness: 0.85, flatShading: true }), lamp = phys({ color: '#d8c0a0', roughness: 0.5, emissive: lin('#ffb45a'), emissiveIntensity: 0 });
    [[0.3, 0.14], [0.22, 0.38], [0.14, 0.56]].forEach(([r, y], k) => { const s = solid(rockGeo(40 + k + i, r, 0.6), k === 2 ? lamp : m); s.position.y = y; o.add(s); });
    const x = c.x + 0.45, z = c.z + 0.45;
    o.position.set(x, c.h ?? 0, z); o.scale.setScalar(0.8);
    anim.push((t, w) => { lamp.emissiveIntensity = w.checkIndex >= i ? 2.2 + Math.sin(t * 3) * 0.3 : 0.15; });
    return o;
  },

  goal(G, { anim }) {
    const o = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    const ring = fx(new THREE.Mesh(new THREE.RingGeometry(0.95, 1.12, 64), new THREE.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: 0.8, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })));
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, G.h + 0.02, z); o.add(ring);
    const s = walker(11, 0.95, 0.8, 1.0); s.position.set(x + 0.4, G.h + 0.95, z - 2.6); s.rotation.y = 0.4; o.add(s);
    anim.push((t) => { ring.material.opacity = 0.55 + Math.sin(t * 2.4) * 0.3; });
    return o;
  },

  build({ lv, group, fixed, anim }) {
    const T = terrain(lv), q = rng(77);
    group.add(T.mesh);
    // 床の縁は、砂の石ころ・塩の結晶・泥のかけらで崩す
    const rim = [[], [], []];
    for (const s of lv.sheets) {
      if (s.skin === 'mirror' || s.skin === 'slip') continue;
      for (let i = 0; i <= s.nu; i++) for (const j of [0, s.nv]) {
        const a = s.pts[j * (s.nu + 1) + i], c = s.pts[(s.nv >> 1) * (s.nu + 1) + i];
        for (let k = 0; k < 2; k++) {
          const ox = a[0] - c[0], oz = a[2] - c[2], n = Math.hypot(ox, oz) || 1, out = 0.04 + q() * 0.22, x = a[0] + ox / n * out + (q() - 0.5) * 0.5, z = a[2] + oz / n * out + (q() - 0.5) * 0.5;
          if (q() < 0.75) rim[x < 66 ? 0 : x < 134 ? 1 : 2].push([x, a[1] - 0.07, z, 0.3 + q() * q() * 0.75, q() * 6]);
        }
      }
    }
    ['#a96e4e', '#e4ecf4', '#8a5c46'].forEach((color, i) => scatter(group, rockGeo(8 + i, 0.2, 0.55), phys({ color, roughness: 0.8, flatShading: true }), rim[i]));
    for (const sh of lv.sheets) {
      const water = sh.skin === 'mirror' || sh.skin === 'frost', hill = sh.skin === 'hills' || sh.skin === 'yellow';
      if (!water && !hill) continue;
      // [外への幅, 高さ, 色] を順に結ぶ
      const prof = water ? [[[-0.07, 0.012, '#eef2ff'], [0.05, 0.012, '#c4cce8']]]
        : [[[-0.14, 0.012, '#e8c88a'], [0.05, 0.012, '#e8c88a']], [[0.05, 0.012, '#6e241e'], [0.1, -0.13, '#6e241e']], [[0.1, -0.13, '#b06c14'], [0.15, -0.24, '#b06c14']], [[0.15, -0.24, '#22493f'], [0.22, -0.42, '#22493f']]];
      for (const j of [0, sh.nv]) for (const strip of prof) {
        const pos = [], col = [], idx = [], k = new THREE.Color();
        for (let i = 0; i <= sh.nu; i++) {
          const a = sh.pts[j * (sh.nu + 1) + i], c = sh.pts[(sh.nv >> 1) * (sh.nu + 1) + i], ox = a[0] - c[0], oz = a[2] - c[2], len = Math.hypot(ox, oz) || 1;
          const wob = water ? 1 + 0.5 * Math.sin(i * 2.7) * Math.sin(i * 1.1 + j) : 1;
          for (const [out, y, hex] of strip) { pos.push(a[0] + ox / len * out * wob, a[1] + y, a[2] + oz / len * out * wob); k.set(hex).toArray(col, col.length); }
          if (i < sh.nu) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
        group.add(fx(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))));
      }
    }
    // 四角い床の縁には、不ぞろいな砂や塩の吹きだまりをかぶせる
    const pos = [], col = [], idx = [];
    const onSheet = (x, z) => lv.sheets.some((sh) => sh.pts.some((p) => Math.abs(p[0] - x) < 0.55 && Math.abs(p[2] - z) < 0.55));
    for (const c of lv.cells.values()) {
      if (c.mat === 'crumble' || c.hole) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (lv.cells.has(`${c.x + dx},${c.z + dz}`)) continue;
        const mx = c.x + 0.5 + dx * 0.5, mz = c.z + 0.5 + dz * 0.5;
        if (onSheet(mx + dx * 0.2, mz + dz * 0.2)) continue;
        const tx = -dz, tz = dx, h = c.h[0] + 0.006, base = pos.length / 3, N = 6;
        for (let i = 0; i <= N; i++) {
          const u = i / N - 0.5, x = mx + tx * u, z = mz + tz * u, n = Math.sin(x * 5.3 + z * 3.1) * 0.5 + Math.sin(x * 2.1 - z * 7.7) * 0.5;
          const inn = 0.3 + n * 0.2, out = 0.16 + n * 0.1;
          pos.push(x - dx * inn, h, z - dz * inn, x + dx * 0.02, h, z + dz * 0.02, x + dx * out, h - 0.09, z + dz * out);
          col.push(0.86, 0.86, 0.86, 0.72, 0.72, 0.72, 0.68, 0.68, 0.68);
          if (i < N) for (let k = 0; k < 2; k++) { const a = base + i * 3 + k; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
        }
      }
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    fg.setIndex(idx); fg.computeVertexNormals();
    { const n = fg.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
    const drift = fx(new THREE.Mesh(fg, cut().clone())); drift.material.color.set('#ffffff'); drift.material.onBeforeCompile = land().onBeforeCompile; drift.material.customProgramCacheKey = land().customProgramCacheKey; drift.receiveShadow = true; group.add(drift);
    // 塩の泉と小魚
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), phys({ color: '#1f6f7a', roughness: 0.06, clearcoat: 1, emissive: lin('#0c4650'), emissiveIntensity: 0.5 }));
    pool.rotation.x = -Math.PI / 2; const py = T.height(73, 8.4) + 0.07; pool.position.set(73, py, 8.4); group.add(pool);
    for (let i = 0; i < 4; i++) {
      const f = solid(new THREE.SphereGeometry(0.09, 10, 8), phys({ color: '#8fd8ff', metalness: 0.5, roughness: 0.2 })); f.scale.set(1.9, 0.8, 0.6); group.add(f);
      anim.push((t) => { const u = (t * 0.45 + i * 0.37) % 1.6, a = i * 1.7, j = u < 0.6 ? u / 0.6 : 0; f.visible = u < 0.6; f.position.set(73 + Math.cos(a) * (0.9 - j), py + Math.sin(j * Math.PI) * 0.7, 8.4 + Math.sin(a) * 0.6); f.rotation.set(0, 0, (0.5 - j) * 2); });
    }
    // 砂ネズミ
    const rat = new THREE.Group(), fur = phys({ color: '#c98e5a', roughness: 0.9 });
    const body = solid(new THREE.SphereGeometry(0.17, 12, 10), fur); body.scale.set(1.3, 1, 0.9); body.position.y = 0.17; rat.add(body);
    for (const s of [-1, 1]) { const e = solid(new THREE.SphereGeometry(0.05, 8, 6), fur); e.position.set(0.17, 0.34, s * 0.07); rat.add(e); }
    const tail = solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.18, 0.15, 0], [-0.45, 0.08, 0.05], [-0.62, 0.24, 0]].map((p) => new THREE.Vector3(...p))), 12, 0.022, 5), fur); rat.add(tail);
    group.add(rat);
    anim.push((t) => { const u = (t * 0.5) % 4, k = u < 2 ? u : 4 - u, x = 31 + k * 2.2, z = 9.6 - k * 0.5; rat.position.set(x, T.height(x, z) + Math.abs(Math.sin(t * 8)) * 0.22, z); rat.rotation.y = u < 2 ? 0.2 : Math.PI + 0.2; });
    // 石ころ、乾いた灌木、塩の塔
    const pick = (xa, xb, n, size, spread = 16) => { const out = []; for (let i = 0; i < n * 4 && out.length < n; i++) { const x = xa + q() * (xb - xa), z = 12 + (q() - 0.55) * spread * 2; if (T.clear(x, z)) out.push([x, T.height(x, z), z, size * (0.4 + q() * q() * 1.4), q() * 6]); } return out; };
    scatter(group, rockGeo(1, 0.3), phys({ color: '#8a5642', roughness: 0.95, flatShading: true }), pick(-6, 66, 220, 1));
    scatter(group, rockGeo(2, 0.22), phys({ color: '#5c4440', roughness: 0.9, flatShading: true }), pick(134, 176, 110, 0.8));
    scatter(group, rockGeo(3, 0.18, 0.5), phys({ color: '#e8d8c8', roughness: 0.6, flatShading: true }), pick(64, 82, 130, 1));
    const twig = [];
    for (let i = 0; i < 26; i++) { const g = new THREE.ConeGeometry(0.03, 0.4 + q() * 0.25, 3); g.translate(0, 0.25, 0); g.rotateZ((q() - 0.5) * 2.2); g.rotateY(q() * 6); twig.push(g); }
    scatter(group, mergeGeometries(twig), phys({ color: '#cdbfa6', roughness: 0.9 }), pick(-6, 64, 90, 1.1));
    // 奥の山
    this.far = new THREE.Group(); group.add(this.far);
    this.ridges = [range(this.far, -15, 1.4, 3.6, '#5a2f52', 2, -30, 200), range(this.far, -19, 2, 5.5, '#8a4a68', 5, -30, 200)];
    // 朝だけ見える大きな山並み
    this.peaks = [range(this.far, -19, -0.2, 9.5, '#806488', 11, 60, 230, 7), range(this.far, -13, -0.8, 5.4, '#4a2634', 8, 60, 230, 4.5)];
    // 朝の引きで湖底に現れる、玉の通った跡
    const MAX = 700, tp = new Float32Array(MAX * 6), tg = new THREE.BufferGeometry(), ti = [];
    for (let i = 0; i < MAX - 1; i++) { const a = i * 2; ti.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setIndex(ti); tg.setDrawRange(0, 0);
    const trail = fx(new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: lin('#3a1a14'), transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })));
    trail.frustumCulled = false; group.add(trail);
    let n = 0;
    anim.push((t, w) => {
      const P = w.trail || [];
      if (P.length < n) n = 0;
      if (P.length === n) return;
      for (let i = Math.max(1, n); i < P.length; i++) {
        const [x, y, z] = P[i], [px, , pz] = P[i - 1], d = Math.hypot(x - px, z - pz) || 1, w2 = d < 2 ? 0.24 : 0, ox = -(z - pz) / d * w2, oz = (x - px) / d * w2;
        tp.set([x + ox, y, z + oz, x - ox, y, z - oz], i * 6);
        if (i === 1) tp.set([px + ox, y, pz + oz, px - ox, y, pz - oz], 0);
      }
      n = P.length; tg.attributes.position.needsUpdate = true; tg.setDrawRange(0, Math.max(0, n - 1) * 6);
    });
    // 前を行く石
    // 石の跡の両わきに盛り上がった泥。石が通った所まで現れる
    const rp = [], rc = [], ri = [], RN = 90;
    const rx = (i) => 132 + i * (19 / RN);
    for (let i = 0; i <= RN; i++) for (const side of [-1, 1]) {
      const x = rx(i), z = 11 + Math.sin(x * 0.21) * 0.8 + side * 1.22, h = T.height(x, z), j = (Math.sin(x * 4.3 + side) * 0.03), up = Math.min(1, i / 20);
      rp.push(x, h - 0.02, z - side * 0.24, x, h + (0.17 + j) * up, z, x, h - 0.02, z + side * 0.3);
      rc.push(0.06, 0.03, 0.025, 0.42, 0.22, 0.13, 0.2, 0.1, 0.07);
      if (i < RN) { const a = i * 6 + (side < 0 ? 0 : 3); for (let k = 0; k < 2; k++) { const u = a + k, v = u + 6; if (side < 0) ri.push(u, v, u + 1, u + 1, v, v + 1); else ri.push(u, u + 1, v, u + 1, v + 1, v); } }
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); rg.setIndex(ri); rg.computeVertexNormals();
    const ridge = fx(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }))); ridge.castShadow = ridge.receiveShadow = true; group.add(ridge);
    anim.push(() => ridge.geometry.setDrawRange(0, Math.max(0, Math.min(RN, Math.floor((U.uWalk.value - 132) / 19 * RN))) * 24));
    // 歩く大石。丸い肩は風で磨かれ、欠けた面は明るくざらつく。層の筋が走る
    let bg = new THREE.IcosahedronGeometry(1.6, 14); bg.deleteAttribute('normal'); bg.deleteAttribute('uv'); bg = mergeVertices(bg);
    const bp = bg.attributes.position, v = new THREE.Vector3(), chip = new Float32Array(bp.count), nv = new THREE.Vector3();
    const planes = [[0.75, 0.45, 0.5, 1.3], [-0.2, 0.9, 0.35, 1.05], [0.05, 0.1, 1, 1.27], [-0.8, 0.3, 0.45, 1.36]].map(([a, b, c, d]) => [new THREE.Vector3(a, b, c).normalize(), d]);
    for (let i = 0; i < bp.count; i++) {
      v.fromBufferAttribute(bp, i);
      v.multiplyScalar(1 + 0.15 * Math.sin(v.x * 1.9 + 1) * Math.sin(v.y * 2.2 + 2) * Math.sin(v.z * 2.1) + 0.07 * Math.sin(v.x * 3.3 + v.z * 2.2) * Math.sin(v.y * 3 + v.x));
      planes.forEach(([n, d], j) => {
        const over = v.dot(n) - d;
        if (over > 0) { v.addScaledVector(nv.copy(n), -over * 0.94 + 0.035 * Math.sin(v.x * 13 + v.y * 7) * Math.sin(v.z * 11 + v.y * 5)); if (j < 2) chip[i] = Math.min(1, over * 9); }
      });
      v.multiplyScalar(1 + 0.016 * Math.sin((v.y + v.x * 0.16) * 12));
      v.y = Math.max(-0.75, v.y * 0.92);
      bp.setXYZ(i, v.x * 1.12, v.y, v.z * 0.92);
    }
    bg.setAttribute('aChip', new THREE.BufferAttribute(chip, 1)); bg.computeVertexNormals();
    const bm = phys({ color: '#ffffff', roughness: 0.5 });
    bm.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute float aChip; varying float vChip; varying vec3 vO;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vChip = aChip;');
      sh.fragmentShader = 'varying float vChip; varying vec3 vO;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', 'float lay = vO.y + vO.x*.16 + .05*sin(vO.x*5.+vO.z*4.), band = sin(lay*12.), grain = .5 + .25*(sin(vO.x*23.+sin(vO.z*17.)*2.)*sin(vO.y*29.+vO.x*11.) + sin(vO.z*31.+vO.y*13.)*sin(vO.x*19.+vO.y*7.));\nvec3 face = mix(vec3(.082,.052,.06), vec3(.3,.17,.12), vChip);\nface *= 1. + .5*smoothstep(.55,.95,sin(lay*5.+1.)) - .5*smoothstep(.8,.99,band) + (grain-.5)*(.08+.3*vChip);\ndiffuseColor.rgb = face;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.34, .95, vChip);')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1.,.46,.2)*pow(1.-abs(dot(normal, normalize(vViewPosition))), 3.)*.5*(1.-vChip*.6) + vec3(.008,.006,.016);');
    };
    bm.customProgramCacheKey = () => 'ishi-boulder';
    const big = new THREE.Group(), rock = solid(bg, bm); rock.scale.setScalar(2.12); rock.position.y = 1.5; big.add(rock); group.add(big);
    // 下の縁にめくれた泥と、濡れた跡
    const mudMat = phys({ color: '#66351f', roughness: 0.5, flatShading: true }), curl = [];
    for (let i = 0; i < 46; i++) { const a = -1.9 + i / 45 * 3.8, k = Math.cos(a * 0.75) ** 2; curl.push([Math.cos(a) * (3.6 + q() * 0.35), 0.05 + 0.14 * k * q(), Math.sin(a) * (2.95 + q() * 0.3), 0.55 + k * 0.9 + q() * 0.3, q() * 6]); }
    scatter(big, rockGeo(51, 0.27, 0.55), mudMat, curl);
    const wet = fx(new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ color: lin('#24140f'), roughness: 0.12, transparent: true, opacity: 0.72, depthWrite: false })));
    wet.rotation.x = -Math.PI / 2; wet.scale.set(4.5, 3.4, 1); wet.position.set(-0.5, 0.07, 0); big.add(wet);
    anim.push((t, w) => {
      const x = Math.min(149.5, Math.max(137, w.ball.x + 2.4)), z = 9.7 + Math.sin(x * 0.21) * 0.8;
      U.uWalk.value = x - 1.0; big.position.set(x, T.height(x, z), z); rock.rotation.y = 0.35 + Math.sin(x * 2) * 0.04;
    });
    this.bg = {
      night: skyTex(['#05071a', '#0d1238', '#1c2458', '#34346a'], null, 900),
      dawn: skyTex(['#1b2050', '#4a3a6e', '#b85a6a', '#ff9a58', '#ffe2a0'], [0.3, 0.33, '255,190,110'], 120),
      morning: skyTex(['#3f5f9e', '#8a90c0', '#f0a890', '#ffd9a0'], [0.3, 0.34, '255,240,200'], 0),
    };
    this.cam = null; this.dusk = null; this.low = 0;
  },

  mood(t, w, env) {
    const b = w.ball, x = b.x;
    let i = 1; while (i < HOURS.length - 1 && HOURS[i].x < x) i++;
    const A = HOURS[i - 1], B = HOURS[i], k = clamp((x - A.x) / (B.x - A.x)), mix = (a, c) => a + (c - a) * k;
    env.sun.color.copy(tmpA.set(A.sun).lerp(tmpB.set(B.sun), k)); env.sun.intensity = mix(A.si, B.si);
    env.haze.color.copy(tmpA.set(A.haze).lerp(tmpB.set(B.haze), k)); env.haze.near = mix(A.near, B.near); env.haze.far = mix(A.far, B.far);
    env.bloom.strength = mix(A.bloom, B.bloom);
    U.uT.value = t; U.uBall.value.set(b.x, b.y, b.z);
    U.uNight.value = ease(72, 85, x) * (1 - ease(108, 122, x));
    U.uDawn.value = ease(106, 115, x);
    // 霜は玉を追い越して進む
    U.uFrost.value = x < 93 ? 96 : Math.min(140, 96 + (x - 93) * 1.7);
    for (const m of this.peaks) m.visible = x > 138;
    for (const m of this.ridges) m.visible = x <= 138;
    for (let i = U.uWake.value.length - 1, last = U.uWake.value[0]; i >= 0; i = -1) {
      if (x > 80 && x < 113 && t - last.z > 0.34 && Math.hypot(b.x - last.x, b.z - last.y) > 0.25) { U.uWake.value.pop(); U.uWake.value.unshift(new THREE.Vector3(b.x, b.z, t)); }
      if (t < last.z) last.z = -99;
    }
    this.ridges[0].material.color.copy(env.haze.color).multiplyScalar(0.45);
    this.ridges[1].material.color.copy(env.haze.color).multiplyScalar(0.75);
    env.dust.material.opacity = x > 80 && x < 120 ? 0.35 : 0.7;
    // 空の絵を時刻に合わせて替える
    this.dusk ||= env.scene.background;
    if (env.scene.background?.isTexture) env.scene.background = x < 74 ? this.dusk : x < 113 ? this.bg.night : x < 141 ? this.bg.dawn : this.bg.morning;
    // 石の溝では低く構えて、前を行く石と長い跡を見上げる
    const want = Math.max(0.6 * ease(121, 128, x), ease(133, 138, x)) * (1 - ease(149, 153, x)), high = ease(154, 161, x);
    this.low += (want - this.low) * (1 - Math.exp(-(env.dt || 0.016) * 2.5));
    this.high = (this.high || 0) + (high - (this.high || 0)) * (1 - Math.exp(-(env.dt || 0.016) * 1.2));
    const cam = env.camera;
    if (this.low > 0.004 || this.high > 0.004 || this.cam) {
      this.cam ||= { d: cam.position.length(), fov: cam.fov };
      const d = this.cam.d * (1 - 0.2 * this.low + 0.7 * this.high);
      cam.position.set(1, 0.98 - 0.72 * this.low - 0.7 * this.high, 1).setLength(d);
      cam.lookAt(0, 1.45 * this.low + 5.2 * this.high, 0);
      cam.far = d + 160; cam.updateProjectionMatrix();
      if (this.low <= 0.004 && this.high <= 0.004) this.cam = null;
    }
  },
};
