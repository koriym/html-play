// 「雷鳴の煙」の見た目。川の上流、象の岸、丸木舟、滝の水の壁、濡れた森、白い月の虹
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { phys, lin, canvasTex, rng } from 'tilkoro/scene.js';

const TAU = Math.PI * 2, S = Math.SQRT1_2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, t) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
// u は奥行き（大きいほど手前）、v は画面の右。l-taki.js と同じ
const P = (u, v, y = 0) => [(u + v) * S, y, (u - v) * S];
const uOf = (x, z) => (x + z) * S, vOf = (x, z) => (x - z) * S;
const WATER = 19.6, FLOOR = -3, FOREST = 2.2;
const HIPPO = [[-35.2, .6], [-32.8, -.9], [-30.6, .2]];

const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g);
  return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b);
};

// ───── 形の小道具
const O = new THREE.Object3D();
const place = (p = [0, 0, 0], r = null, s = 1) => { r ||= [0, 0, 0]; O.position.set(...p); O.rotation.set(...r); if (Array.isArray(s)) O.scale.set(...s); else O.scale.setScalar(s); O.updateMatrix(); return O.matrix; };
const col = new THREE.Color();
const tint = (g, c) => {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3);
  col.set(c); for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.clearGroups(); return q;
};
const at = (g, c, p, r, s) => tint(g, c).applyMatrix4(place(p, r, s));
const ball = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
const pole = (r0, r1, h, k = 7) => new THREE.CylinderGeometry(r0, r1, h, k);
const cone = (r, h, k = 7) => new THREE.ConeGeometry(r, h, k, 1, true);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const UP = new THREE.Vector3(0, 1, 0);
const bar = (a, b, r0, c, r1 = r0, k = 6) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = d.length(), g = tint(pole(r1, r0, n, k), c);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g;
};
// ごつごつした岩。面を立てて濡れた光を拾う
const rock = (r, seed, k = 1) => {
  const g = new THREE.IcosahedronGeometry(r, k), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), m = .72 + .56 * noise(x * 1.7 + seed, z * 1.7 + y * 2.3); p.setXYZ(i, x * m, y * m, z * m); }
  g.computeVertexNormals(); return g;
};
const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = cast; return o; };
const joined = (list, m, cast = true) => mesh(mergeGeometries(list), m, cast);
const fx = (o) => { o.userData.fx = true; o.castShadow = o.receiveShadow = false; o.frustumCulled = false; return o; };
// 静物は区画ごとに結合して、見えない区画は描かない
const bag = () => {
  const cells = {};
  return {
    add(kind, ...gs) { for (const g of gs) { g.computeBoundingSphere(); const c = g.boundingSphere.center, k = kind + '|' + Math.round(c.x / 18) + ',' + Math.round(c.z / 18) + ',' + Math.round(c.y / 16); (cells[k] ||= []).push(g); } },
    flush(group, mats, noShadow = []) { for (const [k, l] of Object.entries(cells)) { const kind = k.split('|')[0]; group.add(joined(l, mats[kind], !noShadow.includes(kind))); } },
  };
};

// 縦に削れた岩の柱。top から bot まで
const buttress = (u, v, rTop, rBot, top, bot, seed, a = '#1c272c', b = '#47504a') => {
  const h = top - bot, g = new THREE.CylinderGeometry(rTop, rBot, h, 16, Math.ceil(h * 1.1)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), an = Math.atan2(z, x), edge = y > h / 2 - .01 ? .35 : 1;
    const m = 1 + edge * ((noise(an * 3 + seed, y * .55) - .5) * .75 + (noise(an * 7 + seed, y * 1.9) - .5) * .35);
    p.setXYZ(i, x * m, y, z * m);
  }
  const q = g.toNonIndexed(), qp = q.attributes.position, c = new Float32Array(qp.count * 3);
  for (let i = 0; i < qp.count; i += 3) {
    const y = qp.getY(i), n = noise(y * 1.3 + seed, qp.getX(i) * .8 + qp.getZ(i));
    C.set(a).lerp(D.set(b), n); if (noise(qp.getX(i) * 1.4 + 5, y * .9 + qp.getZ(i)) > .7) C.lerp(D.set('#35602c'), .8);
    for (let k = 0; k < 3; k++) C.toArray(c, (i + k) * 3);
  }
  q.setAttribute('color', new THREE.BufferAttribute(c, 3)); q.computeVertexNormals(); q.clearGroups();
  const [px, , pz] = P(u, v); return q.translate(px, (top + bot) / 2, pz);
};

// ───── 絵
const made = {};
const once = (k, f) => (made[k] ||= f());
const grain = (seed, dots, lines) => canvasTex(512, (g, s) => {
  const r = rng(seed); g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < dots; i++) { const x = r() * s, y = r() * s, q = 2 + r() * 9; g.fillStyle = r() < .5 ? '#ffffff' : '#8e8e8e'; g.globalAlpha = .12 + r() * .35; for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { g.beginPath(); g.ellipse(x + dx, y + dy, q, q * (.45 + r() * .2), r() * 3, 0, TAU); g.fill(); } }
  g.globalAlpha = .45; g.lineWidth = 3;
  for (let i = 0; i < lines; i++) { const y = (i + .5) * s / lines; g.strokeStyle = i % 2 ? '#ffffff' : '#7a7a7a'; g.beginPath(); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / s * TAU * 2 + i * 1.7) * 9 + Math.sin(x / s * TAU * 5 + i) * 3); g.stroke(); }
  g.globalAlpha = 1;
});
const planks = () => canvasTex(512, (g, s) => {
  const r = rng(31);
  for (let i = 0; i < 16; i++) {
    const x = i * s / 16; g.fillStyle = ['#d6cfc4', '#b9b0a2', '#e6dfd2', '#a89e90'][i % 4]; g.fillRect(x, 0, s / 16, s);
    g.fillStyle = '#3c332a'; g.fillRect(x, 0, 4, s);
    for (let k = 0; k < 40; k++) { g.globalAlpha = .25; g.fillStyle = r() < .5 ? '#5a5044' : '#fff6e8'; g.fillRect(x + 5 + r() * (s / 16 - 8), r() * s, 2, 8 + r() * 40); g.globalAlpha = 1; }
  }
});
const soft = () => canvasTex(128, (g, s) => {
  const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.45, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s);
});

const T = {
  sand: () => once('tSand', () => grain(3, 1600, 14)),
  stone: () => once('tStone', () => grain(9, 900, 0)),
  leaf: () => once('tLeaf', () => grain(21, 2600, 0)),
  wood: () => once('tWood', planks),
  puff: () => once('tPuff', soft),
};
const surf = (key, o) => once(key, () => phys({ vertexColors: true, ...o }));
const M = {
  paint: () => once('paint', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 })),
  wet: () => surf('wet', { roughness: .42, clearcoat: .8, clearcoatRoughness: .18, map: T.stone(), bumpMap: T.stone(), bumpScale: 3 }),
  leafy: () => once('leafy', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: THREE.DoubleSide })),
  skin: () => surf('skin', { roughness: .5, clearcoat: .45, map: T.stone(), bumpMap: T.stone(), bumpScale: 2 }),
  glow: () => once('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })),
};

// 路面の材質。名前ごとに 1 つ持ち、月の虹と橋は下から見るときに薄くする
const LOOK = {
  sand: ['sand', { roughness: .9 }], shallow: ['sand', { roughness: .45, clearcoat: .4 }], bank: ['sand', { roughness: .85 }],
  hippo: ['stone', { roughness: .85 }], rapid: ['sand', { roughness: .1, clearcoat: 1, transparent: true, opacity: .82 }], pool: ['stone', { roughness: .2, clearcoat: 1 }],
  glade: ['leaf', { roughness: .65, clearcoat: .25 }], trail: ['leaf', { roughness: .6, clearcoat: .35 }], ledge: ['stone', { roughness: .25, clearcoat: 1 }],
  bridge: ['wood', { roughness: .55, clearcoat: .4, transparent: true }], moonbow: ['sand', { roughness: .5, transparent: true, emissive: '#8fb0e0', emissiveIntensity: .4 }],
  goalrock: ['stone', { roughness: .3, clearcoat: .9 }],
};
const skinMat = (name) => once('skin-' + name, () => {
  const [tx, o] = LOOK[name.replace(/\d$/, '')] || LOOK.sand, map = T[tx]();
  return phys({ vertexColors: true, map, bumpMap: map, bumpScale: 2.2, ...o, ...(o.emissive ? { emissive: lin(o.emissive) } : {}) });
});
const SIDE = { sand: '#a98556', shallow: '#1d5058', bank: '#8a6a46', hippo: '#5f565a', rapid: '#3d6e66', pool: '#2e3236', glade: '#2f2a1c', trail: '#33261a', ledge: '#1f2328', bridge: '#4a3420', moonbow: '#9db8e8', goalrock: '#23262e' };
const sideMat = (name) => once('side-' + name, () => new THREE.MeshStandardMaterial({ color: lin(SIDE[name.replace(/\d$/, '')] || '#554433'), roughness: .7, side: THREE.DoubleSide, transparent: /bridge|moonbow|rapid/.test(name), opacity: name === 'rapid' ? .5 : 1 }));

const C = new THREE.Color(), D = new THREE.Color();
const blend = (a, b, t) => '#' + C.set(a).lerp(D.set(b), clamp(t, 0, 1)).getHexString();
function paint(s, u, v, p) {
  const [x, y, z] = p, e = Math.abs(v - .5) * 2, n = noise(x * 1.3, z * 1.3), n2 = noise(x * 3.7 + 9, z * 3.7);
  const k = (s.skin || '').replace(/\d$/, '');
  switch (k) {
    case 'sand': return blend(blend('#f0d29a', '#d2a86c', n), '#8c6c48', ease(.62, .95, e + (n2 - .5) * .3));
    case 'bank': return blend(blend(blend('#c99a62', '#a87a4a', n), '#7d8f45', ease(.55, .8, e + (n - .5) * .7)), '#6d5138', ease(.85, 1, e));
    case 'shallow': {
      const d = Math.min(...HIPPO.map(([hu, hv]) => Math.hypot(uOf(x, z) - hu, vOf(x, z) - hv)));
      const sea = blend('#3d948c', '#1f6670', ease(.35, .75, n));
      return uOf(x, z) < -36.6 ? '#c9a468' : blend(sea, '#e8f8f2', (1 - ease(.04, .2, Math.abs(d - 1.4 + (n2 - .5) * .35))) * .85);
    }
    case 'rapid': return blend(blend('#2f8f7e', '#1a5c60', n), '#f4fbf4', ease(.5, .68, noise(uOf(x, z) * .8, vOf(x, z) * 4.5) * .8 + e * e * .4));
    case 'hippo': {
      // 灰と桃色のまだら。濡れているのは背筋だけ
      const h = HIPPO[+s.skin.slice(-1)], du = uOf(x, z) - h[0], dv = vOf(x, z) - h[1], side = +s.skin.slice(-1) % 2 ? -1 : 1;
      const grey = blend('#747b84', '#4a4f58', ease(.35, .75, noise(du * 5 + 3, dv * 5))), skin = blend(grey, '#dca097', ease(.5, .8, noise(du * 2.2 + h[0], dv * 2.2)) * .75);
      const spine = (1 - ease(.02, .14, Math.abs(du - dv * side * .4 + (n2 - .5) * .12))) * (1 - ease(.5, 1.1, Math.abs(dv)));
      return blend(skin, '#f2eef0', spine * .7);
    }
    case 'pool': return blend(blend('#1d5a60', '#2f8a84', n), blend('#70726c', '#4a5a34', n2), ease(.55, .8, v + (n - .5) * .2));
    case 'glade': return blend(blend('#57802f', '#2e5a2a', n), '#a08a3c', ease(.68, .9, n2));
    case 'trail': return blend(blend('#7a5634', '#56402a', n2), '#3f6b2c', ease(.45, .85, e + (n - .5) * .6));
    case 'ledge': return blend(blend('#4d525a', '#666a70', n2), '#3d5a30', ease(.6, .9, e * .7 + n * .4));
    case 'bridge': return blend(blend('#b48a58', '#82603c', n), '#4e3a26', ease(.8, 1, e));
    case 'moonbow': { const band = ['#c98aa8', '#d8b98c', '#9fcfae', '#7fb0dc', '#8d86cc']; return blend(blend(band[Math.min(4, Math.floor(v * 5))], '#f4f8ff', ease(.55, .85, noise(uOf(x, z) * 2.2, vOf(x, z) * 2.2))), '#5a6ea8', ease(.75, 1, e) * .6); }
    case 'goalrock': return blend(blend('#5a606c', '#3c424e', n), '#d8e2f0', v > .86 && v < .94 ? .7 : ease(.3, 0, v) * .35);
    default: return '#ffffff';
  }
}

// 路面の縁から下へ、岩や土の肌を垂らす
function skirt(s, bottom, top, low, flare, seed) {
  const n = 40, rows = 5, pos = [], colr = [], idx = [];
  const loops = s.round ? [[1, false]] : [[0, true], [1, false]];
  for (const [side, flip] of loops) {
    const base = pos.length / 3, center = s.at(.5, s.round ? 0 : .5);
    for (let i = 0; i <= n; i++) {
      const e = s.at(i / n, side), mid = s.round ? center : s.at(i / n, .5), dx = e[0] - mid[0], dz = e[2] - mid[2], d = Math.hypot(dx, dz) || 1;
      for (let j = 0; j <= rows; j++) {
        const q = j / rows, y = mix(e[1] - .06, bottom, q), out = -.12 + flare * q * (.5 + noise(i * .45 + seed, j * 1.3)) + (noise(i * .8, j * 2.1 + seed) - .5) * .5 * Math.min(1, j);
        pos.push(e[0] + dx / d * out, y, e[2] + dz / d * out);
        C.set(top).lerp(D.set(low), clamp(q * 1.2 + (noise(i * .5, y * 1.5) - .5) * .7, 0, 1)); colr.push(C.r, C.g, C.b);
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const a = base + i * (rows + 1) + j, b = a + rows + 1; idx.push(...(flip ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, a + 1, b + 1, b])); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.filter((_, i) => i % 3 !== 2).map((a) => a / 4), 2));
  g.setIndex(idx); g.computeVertexNormals();
  return mesh(g, once('skirt', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: THREE.DoubleSide, map: T.stone(), flatShading: true })));
}

// ───── 水
const NOISE = `
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;
const water = (key, vertex, fragment, extra = {}) => once(key, () => {
  const m = new THREE.ShaderMaterial({
    fog: true, ...extra,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: { value: 0 }, night: { value: 0 }, warm: { value: 0 } },
    vertexShader: `#include <fog_pars_vertex>
uniform float t;attribute vec2 a;varying vec2 q;varying vec2 e;
void main(){q=uv;e=a;${vertex}vec4 mvPosition=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `#include <fog_pars_fragment>
uniform float t;uniform float night;uniform float warm;varying vec2 q;varying vec2 e;${NOISE}
void main(){${fragment}
c=mix(c,c*vec3(.3,.45,.8),night*.75*(1.-foam*.5));c=mix(c,c*vec3(1.25,.95,.7),warm*.6);gl_FragColor=vec4(c,alpha);
#include <fog_fragment>
#include <colorspace_fragment>
}`,
  });
  return m;
});
const lin3 = (h) => { const c = lin(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
const grid = (nu, nv, f) => {
  const pos = [], uv = [], a = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const o = f(i / nu, j / nv); pos.push(...o.p); uv.push(...o.uv); a.push(...(o.a || [0, 0])); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i, l = k + nu + 1; idx.push(k, k + 1, l, k + 1, l + 1, l); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('a', new THREE.Float32BufferAttribute(a, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
};
// 上流。q は (u, v)、e.x は道や島までの距離
const riverMat = () => water('river', 'vec3 p=position;p.y+=sin(uv.x*1.7-t*3.)*.025+sin(uv.y*2.3+t*1.3)*.02;', `
float lip=smoothstep(-9.,-.6,q.x);
float flow=t*(1.1+lip*1.6);
float broad=n(vec2(q.x*.09-flow*.12,q.y*.17))+n(vec2(q.x*.2-flow*.3,q.y*.42))*.5;
float thread=n(vec2(q.x*.3-flow*.7,q.y*2.9+n(q*.35)*2.2));
float thin=n(vec2(q.x*.55-flow*1.3,q.y*6.5+n(q*.6)*3.));
float ripple=n(vec2(q.x*2.2-flow*2.,q.y*4.));
vec3 c=mix(${lin3('#0d3f52')},${lin3('#3f9a92')},smoothstep(.45,1.05,broad));
c=mix(c,${lin3('#e7b9a0')},smoothstep(.55,.85,n(vec2(q.x*.5-flow*.3,q.y*2.1)))*.1*(1.-lip));
c+=smoothstep(.62,.9,thin)*.085;c-=smoothstep(.62,.9,n(vec2(q.x*.4-flow,q.y*4.+7.)))*.03;
float shore=1.-smoothstep(.1,1.6,e.x);
c=mix(c,${lin3('#b9a66e')},shore*.55);
float foam=smoothstep(.55,.0,e.x+(ripple-.5)*.5)*.8+smoothstep(.72,.9,thread)*(.18+lip*.75)+smoothstep(.93,.99,ripple)*.3+smoothstep(.8,.95,thin)*smoothstep(.4,.7,thread)*.4;
float swell=smoothstep(-3.2,-.8,q.x+(n(vec2(q.y*1.3,t*.7))-.5)*1.4);
c=mix(c,${lin3('#6fd6bc')},swell*.8);foam+=smoothstep(-1.5,-.4,q.x+(thread-.5)*1.5)*.85;
foam=clamp(foam,0.,1.);c=mix(c,${lin3('#f6fbf8')},foam);float alpha=1.;`);
// 落ちる幕。q は (v, 落差)、e.x は厚み。上は筋、下へ行くほど霧に溶ける
const curtainMat = () => water('curtain', 'vec3 p=position;p.x+=sin(uv.y*.7-t*4.+uv.x*2.)*.04*min(1.,uv.y*.3);p.z+=sin(uv.y*.7-t*4.+uv.x*2.)*.04*min(1.,uv.y*.3);', `
float fall=sqrt(q.y+1.)*3.2-t*3.;
float x=q.x+(n(vec2(q.x*.6,q.y*.16))-.5)*.7;
float wide=n(vec2(x*.7,fall*.09));
float s1=n(vec2(x*2.6,fall*.3));
float s2=n(vec2(x*7.,fall*.55+x));
float s3=n(vec2(x*15.,fall*.9));
float strand=s1*.5+s2*.32+s3*.18;
float depth=smoothstep(2.,14.,q.y);
float line=smoothstep(.4+depth*.08,.74,strand);
vec3 c=mix(${lin3('#1f5662')},${lin3('#7fb4bc')},smoothstep(.3,.62,s1*.7+wide*.3));
c=mix(c,${lin3('#f6fbfa')},line);
c=mix(c,${lin3('#3f8f80')},smoothstep(1.8,0.,q.y)*.75);
c=mix(c,${lin3('#eefbf6')},smoothstep(.2,.6,q.y)*smoothstep(2.6,.9,q.y)*smoothstep(.45,.7,s2)*.8);
float mist=smoothstep(8.,19.,q.y+(n(vec2(q.x*.55,q.y*.22+t*.7))-.5)*7.);
c=mix(c,mix(${lin3('#b9d2d8')},${lin3('#f2f8f8')},n(vec2(q.x*.8+t*.2,q.y*.5+t*.9))),mist);
float body=e.x*(.5+wide*.9);
float alpha=clamp(body*(.42+.8*line)+(s3-.5)*.18+smoothstep(2.5,0.,q.y)*.5,0.,1.);
alpha=mix(alpha,clamp(e.x*.6+n(vec2(q.x*.45,q.y*.3+t*.8))*.75-.1,0.,1.),mist*.8);
alpha=clamp(alpha+smoothstep(17.,22.,q.y)*.45,0.,1.);
float foam=line*.6+mist*.4;`, { transparent: true, side: THREE.DoubleSide, depthWrite: false });
// 谷底の急流。q は (u, v)
const gorgeMat = () => water('gorge', 'vec3 p=position;p.y+=sin(uv.x*2.+t*4.+uv.y)*.12*(1.-smoothstep(2.,9.,uv.x));', `
float base=1.-smoothstep(2.,8.5,q.x+(n(vec2(q.y*.7,t*.8))-.5)*3.);
vec2 sw=vec2(q.x*.35+n(q*.3+t*.1)*1.8,q.y*.28+t*.35+n(q*.22)*2.);
float a=n(sw*2.),b=n(sw*5.3-t*.4);
vec3 c=mix(${lin3('#04262c')},${lin3('#1d7a6c')},smoothstep(.3,.8,a));
float foam=clamp(base*(.55+b*.8)+smoothstep(.74,.9,b*.7+a*.35)*.55+smoothstep(.8,0.,e.x)*b,0.,1.);
c=mix(c,${lin3('#e9f4f0')},foam);float alpha=1.;`);
// 静かな岩の池の水面。q は中心からの位置
const poolMat = () => water('pool', 'vec3 p=position;', `
float r=length(q);
float ring=smoothstep(.85,1.,sin(r*9.-t*1.6+n(q*1.5)*2.))*.35;
float glint=smoothstep(.72,.92,n(q*2.2+vec2(t*.15,0.)))*.5;
vec3 c=mix(${lin3('#0b3a48')},${lin3('#8fd8d0')},ring+glint);
float foam=smoothstep(.82,.98,n(q*5.+t))*smoothstep(.6,1.,r/2.4);c=mix(c,vec3(1.),foam);
float alpha=smoothstep(2.6,2.,r)*(.34+ring+glint*.5);`, { transparent: true, depthWrite: false });

// 縁の岩の島と、道の近くの距離（水の泡と浅瀬に使う）
const ISLES = [[-44, 12, 4.5], [-33, -11, 3.6], [-24, 9.5, 3], [-14, -10, 4], [-9, 11, 3.2], [-4, -9.5, 1.6], [-1.4, 9.5, 1.8], [-1.2, -18, 2.2], [-47, -13, 5], [-28, 19, 6], [-12, 21, 5], [-38, -23, 7], [-20, -21, 4.5]];

// ───── 生き物と舟
const elephant = (B, p, s, yaw, trunk) => {
  const g = [], c = '#77706e', d = '#625c5c';
  g.push(at(ball(1.25, 12, 9), c, [0, 2.05, -.2], null, [1, .98, 1.35]), at(ball(.95, 10, 7), c, [0, 2.3, -1.05]), at(ball(.82, 11, 8), c, [0, 2.6, 1.45], null, [1, 1.1, .95]));
  for (const x of [-.66, .66]) for (const z of [-1.1, .75]) g.push(bar([x, 1.7, z], [x, 0, z], .34, d, .42, 10), at(ball(.36, 8, 4), '#55504f', [x, .08, z], null, [1.05, .5, 1.05]));
  for (const x of [-1, 1]) g.push(at(ball(.82, 10, 6), c, [x * .93, 2.6, 1.15], [0, x * .5, x * .12], [1, 1.2, .14]), at(ball(.6, 12, 8), '#8d7a7a', [x * .96, 2.55, 1.25], [0, x * .5, x * .12], [.9, 1.1, .12]),
    bar([x * .36, 2.2, 2.05], [x * .48, 1.75, 2.75], .1, '#efe6d0', .03), at(ball(.09, 8, 6), '#161210', [x * .55, 2.82, 2.05]));
  g.push(bar([0, 2.6, -1.9], [0, 1.2, -2.35], .09, d, .05), at(ball(.14), '#33302e', [0, 1.14, -2.37], null, [1, 2, 1]));
  if (trunk) trunk.forEach((q, i) => { if (i) g.push(bar(trunk[i - 1], q, .34 - i * .035, c, .31 - i * .035, 10), at(ball(.31 - i * .035, 10, 6), c, q)); });
  for (const q of g) q.applyMatrix4(place(p, [0, yaw, 0], s));
  B.add('skin', ...g);
};
// 乗り物の台。閉じた側の縁は立ち、開くと沈む
function platform(m, kit, floorColor, rimColor, rimR) {
  const g = new THREE.Group(), floor = [at(pole(1.3, 1.1, .24, 24), floorColor, [0, -.13, 0], null, [1, 1, 1])];
  g.add(joined(floor, M.wet()));
  const k = {};
  for (const [s, x, z] of [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]]) {
    const parts = [];
    for (const y of [.14, .4]) parts.push(bar([x * .93 - z * .95, y, z * .93 - x * .95], [x * .93 + z * .95, y, z * .93 + x * .95], rimR, rimColor));
    for (const t of [-.9, -.3, .3, .9]) parts.push(at(ball(rimR * 1.35, 8, 6), rimColor, [x * .93 + z * t, .43, z * .93 + x * t]), bar([x * .93 + z * t, 0, z * .93 + x * t], [x * .93 + z * t, .42, z * .93 + x * t], rimR * .8, rimColor));
    const leaf = joined(parts, M.wet()); g.add(leaf); k[s] = 1;
    kit.anim.push(() => { k[s] += ((m.open.includes(s) ? .02 : 1) - k[s]) * .25; leaf.scale.y = k[s]; });
  }
  return g;
}

const STATE = { boards: [], mats: {} };
export default {
  ground: -4, thick: .24, trim: null, dust: [.35, .3, '#e8f6ff'],
  floor: { main: ['#ffffff', '#ffffff'] },
  mat: (name) => skinMat(name),
  side: (name) => sideMat(name),
  paint,

  sky(g, W, H, r, glow) {
    const q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, '#101c44'); q.addColorStop(.5, '#2c4a70'); q.addColorStop(1, '#1d3f48'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) glow(r() * W, r() * H, 30 + r() * 130, i % 2 ? '190,220,225' : '10,30,45', .05 + r() * .08, .45);
  },

  float(f, kit) {
    const up = f.v < 0, r = rng(up ? 5 : 8), group = new THREE.Group();
    const { x: x0, z: z0, w, d, y0: hi, y1: lo } = f, m = new THREE.Matrix4(), s3 = new THREE.Vector3(), pos = new THREE.Vector3(), face = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 4);
    for (const [n, sw, sh, color, opacity, speed] of [[up ? 90 : 120, .1, .17, '#eefcff', .7, up ? .5 : .5], [up ? 34 : 26, 1.3, 1.6, '#dff2f6', up ? .2 : .15, up ? .28 : .24]]) {
      const im = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color, map: T.puff(), transparent: true, opacity, depthWrite: false }), n));
      const list = Array.from({ length: n }, () => { const a = r() * TAU, q = Math.sqrt(r()) * .55; return [x0 + w * (.5 + Math.cos(a) * q), z0 + d * (.5 + Math.sin(a) * q), r(), .6 + r() * .8, .5 + r()]; });
      kit.anim.push((t) => {
        list.forEach(([x, z, o, v, size], i) => {
          const k = ((t * v * speed + o) % 1 + 1) % 1, fade = Math.min(1, Math.sin(k * Math.PI) * 2);
          pos.set(x + Math.sin(t * 1.7 + o * 40) * .12, up ? mix(lo, hi, k) : mix(hi, lo, k), z + Math.cos(t * 1.3 + o * 30) * .12);
          im.setMatrixAt(i, m.compose(pos, face, s3.set(sw * size * fade, sh * size * fade, 1)));
        });
        im.instanceMatrix.needsUpdate = true;
      });
      group.add(im);
    }
    group.userData.fx = true;
    return group;
  },

  mover(m, kit) {
    const o = new THREE.Group();
    if (m.skin === 'trunk') {
      o.add(platform(m, kit, '#8b8280', '#6b6462', .085));
      // 象の鼻が台の下を支える
      const n = 26, im = new THREE.InstancedMesh(ball(1, 12, 9), once('trunkMat', () => new THREE.MeshStandardMaterial({ color: lin('#77706e'), roughness: .6, map: T.stone() })), n);
      im.castShadow = true; im.frustumCulled = false;
      const root = new THREE.Vector3(...P(-21.2, -3.9, 22.1)), mtx = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3();
      const whole = new THREE.Group(); whole.add(o, im);
      kit.anim.push(() => {
        o.position.set(m.px, m.py, m.pz);
        b.set((root.x + m.px) / 2, 19.3, (root.z + m.pz) / 2); a.set(m.px, m.py - .42, m.pz);
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1), s = 1 - t; q.set(0, 0, 0).addScaledVector(root, s * s).addScaledVector(b, 2 * s * t).addScaledVector(a, t * t);
          const r = mix(.56, .27, t) * (1 + .06 * (i % 2)); mtx.makeScale(r, r, r).setPosition(q); im.setMatrixAt(i, mtx);
        }
        im.instanceMatrix.needsUpdate = true;
      });
      return whole;
    }
    if (m.skin === 'mokoro') {
      o.add(platform(m, kit, '#a0713f', '#6e4424', .07));
      const hull = [];
      // 丸太をくりぬいた細長い舟。進む向きは +u
      for (const side of [-1, 1]) {
        hull.push(bar(P(-2, side * 1.25, -.08), P(2, side * 1.25, -.08), .2, '#7a4a26'), bar(P(-2, side * 1.05, -.34), P(2, side * 1.05, -.34), .24, '#5c3519'));
        for (const end of [-1, 1]) hull.push(bar(P(end * 2, side * 1.25, -.08), P(end * 3.5, 0, .22), .2, '#7a4a26', .06), bar(P(end * 2, side * 1.05, -.34), P(end * 3.3, 0, .02), .24, '#5c3519', .06));
      }
      hull.push(at(pole(1.1, .8, .3, 20), '#8a5a30', [0, -.32, 0]), bar(P(-2.6, 1.6, .02), P(1.6, 1.75, .02), .045, '#d0a868'), at(ball(.22), '#d0a868', P(-2.7, 1.6, .02), [0, Math.PI / 4, 0], [2, .25, 1]));
      o.add(joined(hull, M.wet()));
      // 舟の引き波
      const wake = fx(mesh(new THREE.RingGeometry(1.7, 2.1, 40), new THREE.MeshBasicMaterial({ color: '#dff5ee', transparent: true, opacity: .25, depthWrite: false }), false));
      wake.rotation.x = -Math.PI / 2; wake.position.y = WATER - 20 + .03; o.add(wake);
      kit.anim.push((t) => { o.position.set(m.px, m.py + Math.sin(t * 1.9) * .015, m.pz); wake.scale.setScalar(1 + .12 * Math.sin(t * 2.6)); });
      return o;
    }
    if (m.skin === 'rock' || m.skin === 'root') {
      const parts = m.skin === 'rock' ? [at(rock(.56, m.px), '#4a4e4c', [0, .34, 0], null, [1, 1.05, 1]), at(rock(.3, m.pz), '#5c6650', [.3, .12, .2])]
        : [at(ball(.42), '#5a3c22', [0, .12, 0], null, [1, .7, 1]), bar([0, 0, 0], [.1, .72, 0], .22, '#6b4a2a', .12), bar([0, .2, 0], [.55, -.1, .35], .13, '#5a3c22', .05), bar([0, .2, 0], [-.5, -.1, -.4], .13, '#5a3c22', .05), at(ball(.2), '#6a9a3a', [.1, .74, 0], null, [1.2, .6, 1.2])];
      o.add(joined(parts, M.wet()));
      const ringM = fx(mesh(new THREE.RingGeometry(.6, .82, 24), new THREE.MeshBasicMaterial({ color: '#eafaf4', transparent: true, opacity: .55, depthWrite: false }), false));
      ringM.rotation.x = -Math.PI / 2; ringM.position.y = m.skin === 'rock' ? .12 : .32; o.add(ringM);
      kit.anim.push((t, w) => { const a = w.t - m.hit, k = m.hit && a < .5 ? Math.sin(a * 30) * Math.exp(-a * 8) * .2 : 0; o.position.set(m.px, m.py, m.pz); o.scale.set(1 + k, 1 - k, 1 + k); ringM.scale.setScalar(1 + .1 * Math.sin(t * 4 + m.px)); });
      return o;
    }
    return null;
  },

  check(c, i, kit) {
    const g = new THREE.Group(), cx = c.x + c.w / 2, cz = c.z + c.d / 2;
    const mat = new THREE.MeshStandardMaterial({ color: lin('#d8d2c4'), roughness: .5, emissive: lin('#8fe0e6'), emissiveIntensity: .15 });
    const stones = [];
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + i; stones.push(rock(.11 + .04 * hash(i, k), k, 0).applyMatrix4(place([Math.cos(a) * 1.05, .06, Math.sin(a) * 1.05], null, [1, .55, 1]))); }
    const o = joined(stones.map((s) => tint(s, '#ffffff')), mat, false); o.position.set(cx, c.h, cz); g.add(o);
    kit.anim.push((t, w) => { mat.emissiveIntensity = w.checkIndex >= i ? 1.3 + .3 * Math.sin(t * 3 + i) : .1; });
    return g;
  },

  goal(G, kit) {
    const g = new THREE.Group(), cx = G.x + G.w / 2, cz = G.z + G.d / 2;
    const ring = fx(mesh(new THREE.RingGeometry(1.05, 1.22, 48), new THREE.MeshBasicMaterial({ color: '#dceaff', transparent: true, opacity: .85, depthWrite: false }), false));
    ring.rotation.x = -Math.PI / 2; ring.position.set(cx, G.h + .03, cz); g.add(ring);
    const lamps = [];
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; lamps.push(tint(rock(.13, k, 0), '#eaf4ff').applyMatrix4(place([cx + Math.cos(a) * 1.45, G.h + .09, cz + Math.sin(a) * 1.45]))); }
    g.add(joined(lamps, M.glow(), false));
    kit.anim.push((t) => { ring.scale.setScalar(1 + .06 * Math.sin(t * 2.4)); });
    return g;
  },

  build(kit) {
    const { world, group, anim } = kit, lv = world.level, B = bag(), r = rng(77), boards = STATE.boards = [];
    const sheet = (name) => lv.sheets.find((s) => s.skin === name);
    // 道の下の岩と土
    for (const name of ['sand', 'shallow', 'bank', 'rapid']) for (const s of lv.sheets.filter((q) => q.skin === name)) group.add(skirt(s, WATER - .5, name === 'rapid' ? '#2f6a60' : '#a47c50', '#4a3a2a', .5, name.length));
    group.add(skirt(sheet('glade'), FOREST - .6, '#4a5a30', '#1a2420', 1.3, 6), skirt(sheet('trail'), FOREST - .6, '#4a5030', '#1a2420', 1.1, 9));
    group.add(skirt(sheet('ledge'), 10.4, '#50565a', '#161e24', -.4, 2), skirt(sheet('goalrock'), 10.6, '#4c5462', '#10181f', -.5, 4), skirt(sheet('pool'), 18.8, '#575c5e', '#1c2426', -.5, 3));

    // 上流の川面
    const near = [];
    for (const s of lv.sheets) if (s.pts[0][1] > 19) for (let i = 0; i < s.pts.length; i += 4) near.push(s.pts[i]);
    const shore = (u, v) => {
      let d = 9; const [x, , z] = P(u, v);
      for (const q of near) d = Math.min(d, Math.hypot(q[0] - x, q[2] - z) - .2);
      for (const [a, b, rad] of ISLES) d = Math.min(d, Math.hypot(u - a, v - b) - rad);
      return d;
    };
    group.add(mesh(grid(56, 56, (i, j) => { const v = mix(-34, 34, i), u = mix(-.55, -62, j); return { p: P(u, v, WATER), uv: [u, v], a: [shore(u, v), 0] }; }), riverMat(), false));
    STATE.mats.water = [riverMat()];

    // 川の中の島と向こう岸
    const tree = (p, s, green, palm) => {
      const [x, y, z] = p, h = s * (palm ? 2.4 : 1.5), lean = (r() - .5) * .5 * s;
      B.add('paint', bar([x, y - .2, z], [x + lean, y + h, z], .13 * s, '#5a4330', .08 * s));
      if (palm) for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + r(); B.add('leaf', at(ball(.5 * s, 8, 4), k % 2 ? green : '#6f9a3c', [x + lean + Math.cos(a) * .55 * s, y + h - .1 * s, z + Math.sin(a) * .55 * s], [0, -a, -.45], [1.8, .12, .42])); }
      else for (let k = 0; k < 3; k++) B.add('leaf', at(rock(s * (.7 + r() * .3), k + x, k ? 0 : 1), [green, '#3f6b34', '#6b8f3a'][k % 3], [x + lean + (r() - .5) * 1.3 * s, y + h + (r() - .4) * .5 * s, z + (r() - .5) * 1.3 * s], null, [1.15, .62, 1.15]));
    };
    const reeds = (p, n) => { for (let k = 0; k < n; k++) { const x = p[0] + (r() - .5) * 1.4, z = p[2] + (r() - .5) * 1.4, h = .4 + r() * .6, q = [x + (r() - .5) * .3, p[1] + h, z + (r() - .5) * .3]; B.add('leaf', bar([x, p[1] - .2, z], q, .025, '#8a9a3e', .01, 4), at(ball(.07, 4, 3), '#c8a860', q, null, [1, 1.8, 1])); } };
    ISLES.forEach(([u, v, rad], n) => {
      B.add('wet', at(rock(rad, n * 3.1, 1), n % 3 ? '#b99a68' : '#8a7a62', P(u, v, WATER - .25), null, [1, .17 + (rad < 2.5 ? .2 : 0), 1]));
      const top = WATER - .3 + rad * .12;
      for (let k = 0; k < rad * 1.6; k++) { const a = r() * TAU, d = Math.sqrt(r()) * rad * .7, p = P(u + Math.cos(a) * d, v + Math.sin(a) * d, top); if (Math.abs(v) > 8.5 && rad > 2 && u < -6) tree(p, .65 + r() * .45, '#557f34', r() < .35); else reeds(p, 7); }
      for (let k = 0; k < 4; k++) { const a = r() * TAU; reeds(P(u + Math.cos(a) * rad * .95, v + Math.sin(a) * rad * .95, WATER), 5); }
    });
    // 流れの中の石と水草
    for (let k = 0; k < 64; k++) {
      const u = -52 + r() * 50, v = (r() - .5) * 30;
      if (shore(u, v) < 1.1) continue;
      if (k % 3) B.add('wet', at(rock(.2 + r() * .45, k), k % 2 ? '#3f4442' : '#6a5a48', P(u, v, WATER - .06), null, [1.2, .6, 1]));
      else for (let q = 0; q < 6; q++) B.add('leaf', at(ball(.24, 6, 3), q % 2 ? '#4f8a48' : '#78a850', P(u + (r() - .5) * 1.4, v + (r() - .5) * 1.4, WATER + .03), [0, r() * TAU, 0], [1, .08, .8]));
    }
    // 遠い向こう岸の森
    for (let k = 0; k < 90; k++) { const v = -36 + k * .81 + r(), u = -56 - r() * 7; B.add('far', at(rock(1.2 + r() * 1.3, k, 0), ['#24473a', '#2f5a3c', '#1d3a36'][k % 3], P(u, v, WATER + .5 + r() * .8), null, [1.1, .8 + r() * .6, 1])); }

    // 象の岸。大きな象と、水を吹く子象
    elephant(B, P(-21.2, -5.3, WATER - .35), 1.12, Math.PI * .75, null);
    elephant(B, P(-16.2, -6.2, WATER - .35), .5, .3, [[0, 2.6, 2.1], [0, 1.8, 2.7], [0, 1.6, 3.4], [0, 2.3, 3.9], [0, 2.9, 4.1]]);
    elephant(B, P(-27, -8.5, WATER - .4), .9, 1.6, [[0, 2.6, 2.1], [0, 1.6, 2.6], [0, .7, 2.7], [0, .1, 2.8], [0, -.3, 3]]);
    const spray = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.07), new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: .85 }), 60), mtx = new THREE.Matrix4();
    const tip = new THREE.Vector3(0, 2.95, 4.15).applyMatrix4(place(P(-16.2, -6.2, WATER - .35), [0, .3, 0], .5));
    anim.push((t) => {
      const on = (t % 6) < 2.6;
      for (let k = 0; k < 60; k++) { const q = (t * 1.3 + k / 60) % 1, a = k * 2.4; mtx.makeScale(on ? 1 : 0, on ? 1 : 0, on ? 1 : 0).setPosition(tip.x + Math.sin(.3) * q * 1.6 + Math.cos(a) * q * .35, tip.y + q * 1.1 - q * q * 2.2, tip.z + Math.cos(.3) * q * 1.6 + Math.sin(a) * q * .35); spray.setMatrixAt(k, mtx); }
      spray.instanceMatrix.needsUpdate = true;
    });
    group.add(fx(spray));

    // カバ。体は水に沈め、背と頭だけを出す。顔は玉の通る方へ
    const noses = [];
    const hide = (x, y, z, pink = 0) => {
      const n = noise(x * 3.1 + z, z * 3.1 - y * 2), n2 = noise(x * 7 - z * 2 + 9, z * 6 + y * 5);
      const grey = blend('#747b84', '#4a4f58', ease(.35, .75, n2));
      return blend(grey, '#dca097', clamp(ease(.54, .8, n) * .65 + pink * .65, 0, 1));
    };
    // 断面 [z, 半幅, 上, 下] をつないだ胴。paint(x, y, z) が色
    const loft = (sec, paint) => {
      const N = 14, pos = [], color = [], idx = [], c = new THREE.Color();
      sec.forEach(([z, w, top, bottom]) => {
        for (let j = 0; j <= N; j++) {
          const a = j / N * TAU, cs = Math.cos(a), sn = Math.sin(a), x = w * Math.sign(cs) * Math.abs(cs) ** .8, y = sn > 0 ? top * sn ** .8 : bottom * -sn;
          pos.push(x, y, z); c.set(paint(x, y, z)); color.push(c.r, c.g, c.b);
        }
      });
      for (let i = 0; i < sec.length - 1; i++) for (let j = 0; j < N; j++) { const k = i * (N + 1) + j, l = k + N + 1; idx.push(k, k + 1, l, k + 1, l + 1, l); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
      return g.toNonIndexed();
    };
    const fine = (sec) => sec.flatMap((s, i) => (i < sec.length - 1 ? [s, s.map((v, k) => (v + sec[i + 1][k]) / 2)] : [s]));
    const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, envMapIntensity: .5 });
    const wetMat = new THREE.MeshBasicMaterial({ color: '#e4eef6', map: T.puff(), transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending });
    const foamMat = new THREE.MeshBasicMaterial({ color: '#f4fffc', map: T.puff(), transparent: true, opacity: .65, depthWrite: false });
    const lie = (w, l, x, y, z) => new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2).translate(x, y, z);
    const hippoHead = (at3, yaw, scale, phase, { yawns = false, body = true } = {}) => {
      const head = new THREE.Group(), skull = [], snout = [], jaw = [], PIVOT = .3;
      skull.push(loft(fine([[-.8, .02, .02, -.02], [-.72, .34, .18, -.2], [-.45, .66, .32, -.3], [-.1, .68, .33, -.32], [.18, .56, .29, -.3], [.36, .4, .2, -.24], [.4, .02, .02, -.02]]), (x, y, z) => hide(x, y, z, y < .05 ? .25 : 0)));
      for (const x of [-1, 1]) skull.push(
        // 耳
        at(ball(.15, 10, 8), '#8a7a80', [x * .52, .4, -.52], [-.3, 0, -x * .6], [.75, 1.35, .5]), at(ball(.085, 8, 6), '#e29d98', [x * .535, .43, -.46], [-.3, 0, -x * .6], [.75, 1.3, .45]),
        // 張り出した目
        at(ball(.21, 12, 9), '#c48e8a', [x * .43, .27, .04], null, [1, .95, 1.1]), at(ball(.095, 10, 8), '#140c08', [x * .5, .41, .11]), at(ball(.027, 6, 4), '#fffaf0', [x * .515, .49, .14]),
        at(ball(.13, 10, 6), '#7a6c72', [x * .47, .45, .03], [0, 0, -x * .35], [1.2, .34, 1.2]));
      // 上あご。くびれの先でふくらむ鼻づら
      snout.push(loft(fine([[.2, .02, .02, -.02], [.28, .42, .2, -.07], [.62, .4, .2, -.06], [.92, .5, .24, -.06], [1.22, .74, .32, -.08], [1.52, .76, .31, -.08], [1.74, .6, .22, -.07], [1.86, .02, .02, -.02]]),
        (x, y, z) => (y < -.015 && Math.abs(x) < (z > 1 ? .6 : .33) ? blend('#b9636e', '#7a2f3c', ease(1.2, .4, z)) : hide(x, y, z, ease(.45, .72, Math.abs(x)) * .6 + ease(1.6, 1.8, z) * .5))));
      for (const x of [-1, 1]) snout.push(
        at(ball(.19, 12, 8), '#b9888a', [x * .36, .27, 1.52], null, [1, .75, 1.1]), at(ball(.085, 10, 6), '#1c0f10', [x * .38, .39, 1.55], [0, x * .6, 0], [.75, .45, 1.45]),
        at(ball(.03, 5, 4), '#3a2a2c', [x * .2, .29, 1.15]));
      jaw.push(loft(fine([[.2, .02, -.1, -.14], [.3, .44, -.07, -.3], [.8, .44, -.07, -.32], [1.3, .66, -.07, -.36], [1.62, .62, -.07, -.32], [1.8, .02, -.1, -.14]]),
        (x, y, z) => (y > -.09 && Math.abs(x) < (z > 1 ? .52 : .36) ? blend(blend('#c9767c', '#a4505c', ease(.14, .4, Math.abs(x))), '#4a1822', ease(1.0, .4, z)) : hide(x, y, z, .3))));
      if (yawns) for (const x of [-1, 1]) {
        jaw.push(bar([x * .42, -.1, 1.52], [x * .5, .3, 1.58], .085, '#fff4d8', .025), bar([x * .14, -.1, 1.66], [x * .15, .08, 1.86], .055, '#fff4d8', .02));
        snout.push(bar([x * .44, -.04, 1.5], [x * .46, -.3, 1.52], .055, '#fff4d8', .02));
      }
      jaw.push(at(ball(.3, 12, 8), '#d9848a', [0, -.08, .98], null, [1.05, .22, 1.7]));
      const upper = joined(snout.map((g) => g.translate(0, 0, -PIVOT)), matte), lower = joined(jaw.map((g) => g.translate(0, 0, -PIVOT)), matte);
      upper.position.z = lower.position.z = PIVOT;
      const wet = [lie(.13, .95, 0, .355, -.28)], foam = [];
      if (body) {
        skull.push(loft(fine([[-3.0, .02, .02, -.02], [-2.8, .6, .2, -.2], [-2.3, 1.0, .44, -.4], [-1.6, 1.02, .5, -.4], [-1.0, .8, .38, -.35], [-.6, .44, .2, -.2], [-.5, .02, .02, -.02]]), (x, y, z) => hide(x * .8 + 2, y, z)));
        wet.push(lie(.17, 1.7, 0, .53, -1.85));
        // 水ぎわの泡
        const line = (WATER + .07 - at3[1]) / scale;
        for (let k = 0; k < 46; k++) { const a = (k + hash(k, 3) * 1.6) / 46 * TAU, q = .92 + hash(k, phase) * .4, s = .2 + hash(phase, k) ** 2 * .75; foam.push(lie(s, s * 2, Math.sin(a) * .98 * q, line, -.6 + Math.cos(a) * 2.45 * q)); }
      }
      const shine = fx(mesh(mergeGeometries(wet), wetMat, false)); shine.frustumCulled = true;
      head.add(mesh(mergeGeometries(skull), matte), upper, lower, shine);
      if (foam.length) { const f = fx(mesh(mergeGeometries(foam), foamMat, false)); f.frustumCulled = true; head.add(f); }
      head.position.set(...at3); head.scale.setScalar(scale); head.rotation.y = yaw; group.add(head);
      noses.push({ head, phase, yawns });
      anim.push((t) => {
        const k = (t + phase) % 9, open = yawns ? ease(3, 4, k) * (1 - ease(8, 8.6, k)) : 0;
        if (body) head.position.y = at3[1] + Math.sin(t * 1.3 + phase * 2.1) * .06 + open * .34;
        upper.rotation.x = -open * 1.15; lower.rotation.x = open * .06;
      });
      return head;
    };
    // (du, dv) の向きを向く首の角度
    const facing = (du, dv) => Math.atan2((du + dv) * S, (du - dv) * S);
    // 道の上の丸い背。耳と目と鼻の穴を載せ、鼻づらを脇へのばして頭の形にする
    HIPPO.forEach(([u, v], i) => {
      const side = i % 2 ? -1 : 1, parts = [], top = (r) => .34 * (1 - (r / 1.7) ** 2) - .02;
      for (const x of [-1, 1]) {
        const ear = [x * .6, top(1.0), -.82], eye = [x * .68, top(.7), .12], nose = [x * .3, top(1.1) + .02, 1.14];
        parts.push(
          at(ball(.19, 10, 8), '#8a7a80', [ear[0], ear[1] + .2, ear[2]], [-.3, 0, -x * .6], [.75, 1.35, .5]), at(ball(.11, 8, 6), '#e29d98', [ear[0] + x * .02, ear[1] + .23, ear[2] + .07], [-.3, 0, -x * .6], [.75, 1.3, .45]),
          at(ball(.24, 12, 9), '#b98e8c', [eye[0], eye[1] + .06, eye[2]], null, [1, .9, 1.1]), at(ball(.11, 10, 8), '#140c08', [eye[0] + x * .07, eye[1] + .22, eye[2] + .08]), at(ball(.032, 6, 4), '#fffaf0', [eye[0] + x * .09, eye[1] + .33, eye[2] + .12]),
          at(ball(.19, 12, 8), '#a8868a', nose, null, [1, .7, 1.1]), at(ball(.09, 10, 6), '#1c0f10', [nose[0] + x * .02, nose[1] + .13, nose[2] + .03], [0, x * .6, 0], [.75, .45, 1.45]));
      }
      const face = joined(parts, matte); face.position.set(...P(u, v, 19.62)); face.rotation.y = facing(.45, side); group.add(face);
      anim.push((t) => { face.position.y = 19.62 + .14 * Math.sin(t * 1.3 + i * 2.1); });
    });
    // 道の脇の群れ。手前を向いた 1 頭が大あくび
    for (const [u, v, du, dv, s, ph] of [[-33.0, -6.5, 1, .25, 2.0, 0], [-35.8, 6.6, .3, -1, 1.7, 1], [-31.4, 6.4, .55, -1, 1.85, 2], [-37.2, -6.6, .4, 1, 1.45, 4]]) {
      const head = hippoHead(P(u, v, WATER - .06), facing(du, dv), s, ph, { yawns: ph === 0 });
      if (ph === 2) { const bird = joined([at(ball(.13), '#f8f4e8', [0, 0, 0], null, [1, .9, 1.4]), at(ball(.08), '#f8f4e8', [0, .13, .14]), bar([0, .13, .2], [0, .11, .34], .025, '#f0a020', .008), bar([0, -.08, 0], [0, -.2, 0], .012, '#402818')], M.paint()); head.add(bird); bird.position.set(0, .68, -1.5); }
    }
    // 浅瀬の板の縁を、流れと泡でほどく。川と同じ水を板の上にかぶせ、脇は水面へ下ろす
    const BED = [[-37.6, 1.4, 19.96, 2.4, .12], [-34, -.2, 19.7, 3.1, .1], [-31, -.3, 19.7, 3.1, .1], [-28.4, .1, 19.96, 2.6, .12]];
    group.add(mesh(grid(34, 40, (i, j) => {
      const u = mix(-37.5, -28.6, i), s = mix(-5, 5, j);
      let n = 0; while (n < BED.length - 2 && u > BED[n + 1][0]) n++;
      const f = clamp((u - BED[n][0]) / (BED[n + 1][0] - BED[n][0]), 0, 1), [, vc, y, hw, curl] = BED[n].map((a, k) => mix(a, BED[n + 1][k], f));
      const v = vc + s, out = Math.abs(s) - hw, wob = noise(u * 2.6, v * 2.6) - .5;
      let h = y + curl * Math.min(Math.abs(s), hw) ** 2 + .08;
      h = mix(h, WATER + .03, ease(0, 1.5, out));
      let e = mix(2 + wob * .7, 1.35 + wob * 2.6, ease(-.9, 0, out));
      e = mix(e, 3, ease(.3, 1.3, out + wob));
      for (const [hu, hv] of HIPPO) {
        const d = Math.hypot(u - hu, v - hv);
        e = Math.min(e, Math.abs(d - 1.45 - wob * .3) * 1.4 + .2);
        h = mix(19.55, h, ease(1.05, 1.4, d));
      }
      return { p: P(u, v, h), uv: [u, v], a: [e, 0] };
    }), riverMat(), false));
    // 鼻の穴から上がる息のしぶき
    const PUFF = 26, breath = fx(new THREE.InstancedMesh(new THREE.OctahedronGeometry(.075), new THREE.MeshBasicMaterial({ color: '#f4fdff', transparent: true, opacity: .9, depthWrite: false }), noses.length * PUFF)), bm2 = new THREE.Matrix4(), tipv = new THREE.Vector3();
    anim.push((t) => {
      noses.forEach(({ head, phase, yawns }, i) => {
        const k = ((t + phase * 1.9) % 4.6) / 1.2;
        head.updateMatrix();
        for (let n = 0; n < PUFF; n++) {
          const x = n % 2 ? 1 : -1, a = n * 2.4, q = clamp(k * (1.5 - (n % 5) * .14), 0, 1), size = k < 1 && !yawns ? Math.sin(q * Math.PI) * (.6 + (n % 3) * .4) : 0;
          tipv.set(x * (.38 + q * .5) + Math.cos(a) * q * .22, .45 + q * 1.5 - q * q * .8, 1.55 + Math.sin(a) * q * .22).applyMatrix4(head.matrix);
          breath.setMatrixAt(i * PUFF + n, bm2.makeScale(size, size * 1.5, size).setPosition(tipv));
        }
      });
      breath.instanceMatrix.needsUpdate = true;
    });
    group.add(breath);

    // 舟のそばで跳ねる魚
    const fish = joined([at(ball(.2, 10, 6), '#c8d8e0', [0, 0, 0], null, [.6, .8, 2]), at(cone(.16, .3, 4), '#e0a060', [0, 0, -.46], [Math.PI / 2, 0, 0], [.4, 1, 1])], M.wet()); group.add(fish);
    anim.push((t) => { const k = (t % 4.3) / .9, on = k < 1; fish.visible = on; if (!on) return; const n = Math.floor(t / 4.3) % 3; fish.position.set(...P(-11.5 + n * 1.4 + k * 1.2, n === 1 ? -3.4 : 3.2, WATER + Math.sin(k * Math.PI) * 1.3)); fish.rotation.set(mix(-1.1, 1.1, k), Math.PI / 4, 0); });

    // 川の上を渡る鳥
    const birds = new THREE.InstancedMesh(mergeGeometries([at(box(.42, .03, .14), '#2a2e38', [.2, 0, 0], [0, -.25, 0]), at(box(.42, .03, .14), '#2a2e38', [-.2, 0, 0], [0, .25, 0])]), M.paint(), 24), bm = new THREE.Matrix4(), bq = new THREE.Quaternion(), bs = new THREE.Vector3(1, 1, 1), bp = new THREE.Vector3();
    anim.push((t) => {
      for (let k = 0; k < 24; k++) { const g = k % 3, v = ((t * (1.1 + g * .2) + g * 17 + (k >> 2) * .7) % 40) - 20, u = [-40, -20, 9][g] - Math.abs((k % 8) - 3.5) * .6; bp.set(...P(u, v + (k % 8) * .5, [23.6, 23.2, 17][g] + Math.sin(t + k) * .2)); bs.set(1, 1, 1); bq.setFromAxisAngle(UP, Math.PI / 4 + Math.PI / 2); bm.compose(bp, bq, bs.set(1 + .15 * Math.sin(t * 7 + k), 1, 1)); birds.setMatrixAt(k, bm); }
      birds.instanceMatrix.needsUpdate = true;
    });
    birds.frustumCulled = false; group.add(birds);

    // ───── 滝
    // 幕の裏の黒い岩壁
    const cliff = grid(72, 20, (i, j) => {
      const v = mix(-36, 36, i), y = mix(WATER - .12, FLOOR - .6, j), bulge = (noise(v * .5, y * .35) - .5) * 1.6 + (noise(v * 1.7, y * 1.3) - .5) * .5;
      return { p: P(-.75 + (j ? bulge * Math.min(1, j * 6) : 0) - (j ? j * .2 : .2), v, y), uv: [v / 4, y / 4] };
    });
    const cc = new Float32Array(cliff.attributes.position.count * 3);
    for (let n = 0; n < cliff.attributes.position.count; n++) { const x = cliff.attributes.position.getX(n), y = cliff.attributes.position.getY(n), z = cliff.attributes.position.getZ(n); C.set(blend('#1b262a', '#3b4440', noise(vOf(x, z) * .4, y * 1.1))).toArray(cc, n * 3); }
    cliff.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    const cw = mesh(cliff, once('cliff', () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .35, side: THREE.DoubleSide, map: T.stone() })), false); group.add(cw);
    // 幕。縁の岩の島と、手前に張り出す池の岩で分かれる
    const SEG = [[-36, -20, 1], [-17, -10.4, 1], [-8.6, -2.9, 1], [-2.7, 2.7, .55], [2.9, 8.6, 1], [10.6, 36, 1]];
    for (const [a, b, thick] of SEG) for (const layer of [0, 1]) {
      const nv = Math.ceil((b - a) * 1.4);
      const g = grid(nv, 16, (i, j) => {
        const v = mix(a, b, i), drop = j * j * (WATER - FLOOR), y = WATER - drop + (j ? 0 : .01), out = -.55 + Math.min(.9, Math.sqrt(drop) * .75) + Math.sqrt(drop) * (.1 + layer * .14) + (noise(v * .9, layer * 7) - .5) * .7 * Math.min(1, drop) + layer * .25 * Math.min(1, drop);
        const edge = Math.min(1, (i * (b - a)) / 1.2, ((1 - i) * (b - a)) / 1.2);
        return { p: P(out - (thick < 1 ? .5 : 0), v, y), uv: [v, drop], a: [thick * (.42 + noise(v * .45, 3 + layer * 5) * .75) * (.25 + .75 * edge) - layer * .22, 0] };
      });
      const o = fx(mesh(g, curtainMat(), false)); o.renderOrder = layer; o.frustumCulled = true; group.add(o);
    }
    STATE.mats.water.push(curtainMat(), gorgeMat(), poolMat());
    // 縁の岩の島と、壁から出る岩
    for (const [v, s] of [[-18.5, 2], [-9.5, 1.2], [9.6, 1.4], [23, 2.4], [-28, 2]]) {
      B.add('wet', buttress(-.9, v, s * .75, s * 1.5, WATER + .15, FLOOR - .5, v));
      for (let k = 0; k < 6; k++) tree(P(-.9 + (r() - .6) * s * .6, v + (r() - .5) * s, WATER + .2), .3 + r() * .2, '#3f7a38');
      for (let k = 0; k < 16; k++) B.add('leaf', at(rock(.25 + r() * .4, k, 0), k % 2 ? '#3f6a2c' : '#2c5434', P(-.9 + s * (.8 + r() * .7), v + (r() - .5) * s * 2, WATER - 4 - r() * 14), null, [1, .5, 1]));
    }
    // 縁で割れる小さな岩と白い盛り上がり
    for (let k = 0; k < 40; k++) { const v = -30 + r() * 60; if (Math.abs(v) < 3.6) continue; B.add('wet', at(rock(.22 + r() * .34, k), '#39443e', P(-.7 - r() * .7, v, WATER), null, [1, .8, 1.3])); }
    // 谷底
    group.add(mesh(grid(30, 56, (i, j) => { const u = mix(-.9, 30, i), v = mix(-38, 38, j), wall = Math.min(Math.abs(u - 19 - noise(v * .3, 1) * 3), 9); return { p: P(u, v, FLOOR), uv: [u, v], a: [wall, 0] }; }), gorgeMat(), false));
    // 向かいの崖。低くして滝をふさがない
    for (let k = 0; k < 60; k++) {
      const v = -36 + k * 1.23, u = 20.5 + noise(v * .3, 1) * 3 + r() * 1.5;
      B.add('far', at(rock(2.3 + r(), k, 0), ['#2f3a36', '#465048', '#384238'][k % 3], P(u, v, FLOOR + 1 + r() * 1.5), null, [1, 1.4, 1]));
      B.add('leaf', at(rock(1.3 + r(), k + 4, 0), ['#21452e', '#2f5c34', '#1a3830'][k % 3], P(u + 1.5, v, FLOOR + 4.6 + r()), null, [1.2, .7, 1.2]));
    }

    // ───── 濡れた森
    const onPath = [];
    for (const s of lv.sheets) if (s.pts[0][1] < 14) for (let i = 0; i < s.pts.length; i += 3) onPath.push(s.pts[i]);
    const clearOf = (x, z, d) => !onPath.some((q) => q[1] < 9 && Math.hypot(q[0] - x, q[2] - z) < d);
    // 森の段の土台
    for (let k = 0; k < 150; k++) {
      const u = 1.2 + r() * 11, v = -13 + r() * 36, p = P(u, v, FOREST - 1.6 - ease(8, 12, u) * 2);
      B.add('far', at(rock(1.3 + r() * 1.5, k, 0), k % 3 ? '#1f2c28' : '#2c3a2c', p, null, [1.2, .9, 1.2]));
    }
    const fern = (p, s, c) => { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + r(); B.add('leaf', at(ball(.55 * s, 6, 3), k % 2 ? c : '#2f6a38', [p[0] + Math.cos(a) * .5 * s, p[1] + .25 * s, p[2] + Math.sin(a) * .5 * s], [0, -a, .35], [1.5, .07, .34])); } };
    for (let k = 0; k < 200; k++) {
      const u = 1.4 + r() * 10.6, v = -14 + r() * 36, [x, , z] = P(u, v), y = FOREST - .5 + r() * .8 - ease(9, 12, u) * 2;
      if (!clearOf(x, z, 1.6)) continue;
      if (k % 3 === 0) tree([x, y + .2, z], .7 + r() * .75, ['#2f6a3a', '#3d7a30', '#1f5240'][k % 9 / 3 | 0], k % 8 === 0);
      else if (k % 3 === 1) fern([x, y + .5, z], .8 + r() * .8, '#4e8a38');
      else B.add('wet', at(rock(.4 + r() * .7, k), k % 2 ? '#2a3434' : '#46503c', [x, y + .2, z]));
    }
    // 道の縁のしだと花
    for (const name of ['glade', 'trail']) {
      const s = sheet(name);
      for (let k = 0; k < 44; k++) {
        const e = s.at(r(), s.round ? 1 : r() < .5 ? 0 : 1), mid = s.round ? s.at(0, 0) : null, dx = mid ? e[0] - mid[0] : (r() - .5), dz = mid ? e[2] - mid[2] : (r() - .5), d = Math.hypot(dx, dz) || 1;
        const p = [e[0] + dx / d * .35, e[1] - .55, e[2] + dz / d * .35];
        if (!onPath.some((q) => Math.hypot(q[0] - p[0], q[2] - p[2]) < .25 && Math.abs(q[1] - e[1]) < 1)) fern(p, .45 + r() * .35, '#5c9a3c');
        if (k % 5 === 0) B.add('paint', at(ball(.09, 6, 4), ['#f2e6ff', '#ffd060', '#ff8a70'][k % 3], [p[0], p[1] + .55, p[2]]));
      }
    }
    // 倒れ木のかえる
    const frog = joined([at(ball(.24), '#6fbf40', [0, .16, 0], null, [1, .7, 1.2]), ...[-1, 1].flatMap((x) => [at(ball(.09), '#8fd850', [x * .12, .32, .14]), at(ball(.045), '#101808', [x * .12, .36, .2]), at(ball(.11), '#5aa834', [x * .24, .08, -.1], null, [1, .5, 1.5])]), at(ball(.14), '#e8e070', [0, .1, .18])], M.wet());
    frog.position.set(...P(2.7, -3.4, 8.55)); frog.rotation.y = .9; group.add(frog);
    B.add('wet', bar(P(2.4, -5.4, 8), P(3, -2.2, 8.45), .34, '#4a3422', .26, 9));
    anim.push((t) => { const k = t % 3.4; frog.position.y = 8.55 + (k < .5 ? Math.sin(k / .5 * Math.PI) * .5 : 0); });

    // 池・岩棚・ゴールを支える岩の柱
    for (const [u, v, rt, rb, top, bot] of [[.3, 0, 2.2, 1.3, 19.55, 7.5], [12.3, 13.4, 1.5, 2.1, 11.45, FOREST - 1], [11, -5.8, 2.5, 2, 11.6, FLOOR - .5]]) B.add('wet', buttress(u, v, rt, rb, top, bot, u));
    // 橋の綱と支え
    const br = sheet('bridge');
    for (const side of [0, 1]) for (let i = 0; i <= 14; i++) {
      const a = br.at(i / 14, side), hi = [a[0], a[1] + .72 - Math.sin(i / 14 * Math.PI) * .22, a[2]];
      if (i % 2 === 0) B.add('paint', bar([a[0], a[1] - .1, a[2]], hi, .035, '#8a6a42'));
      if (i) { const b = br.at((i - 1) / 14, side), lo = [b[0], b[1] + .72 - Math.sin((i - 1) / 14 * Math.PI) * .22, b[2]]; B.add('rope', bar(lo, hi, .03, '#c8a870')); }
    }
    // 手すりの上の小さな猿
    const monkey = joined([at(ball(.2), '#7a6a50', [0, .22, 0], null, [1, 1.2, 1]), at(ball(.15), '#7a6a50', [0, .52, .04]), at(ball(.11), '#3a2e26', [0, .5, .12], null, [1, 1, .7]), ...[-1, 1].flatMap((x) => [at(ball(.06), '#7a6a50', [x * .15, .6, 0]), at(ball(.03), '#fff4d0', [x * .05, .53, .2]), bar([x * .12, .3, .06], [x * .2, .02, .14], .045, '#6a5a42')]), bar([0, .1, -.14], [.05, -.25, -.4], .035, '#6a5a42'), bar([.05, -.25, -.4], [.12, -.6, -.3], .03, '#6a5a42')], M.paint());
    const mp = br.at(.45, 0); monkey.position.set(mp[0], mp[1] + .5, mp[2]); group.add(monkey);
    anim.push((t) => { monkey.rotation.y = .9 + Math.sin(t * .8) * .7; });
    // 橋と月の虹の下の細い岩の柱
    B.add('wet', buttress(12.2, 6.2, .45, .9, 11.3, FOREST - 1, 8));

    // 池の水面
    const pool = fx(mesh(grid(24, 24, (i, j) => { const du = mix(-2.6, 2.6, i), dv = mix(2.6, -2.6, j); return { p: P(.3 + du, dv, 19.99), uv: [du, dv] }; }), poolMat(), false)); group.add(pool);
    // 池の縁の石
    for (let k = 0; k < 22; k++) { const a = k / 22 * TAU, du = Math.cos(a), dv = Math.sin(a); if (Math.abs(du) > .66) continue; B.add('wet', at(rock(.34 + r() * .25, k), k % 2 ? '#555c5c' : '#3d4844', P(.3 + du * 2.75, dv * 2.75, 20.15), null, [1, .8, 1])); }

    B.flush(group, { paint: M.paint(), wet: M.wet(), leaf: M.leafy(), skin: M.skin(), far: M.paint(), rope: once('rope', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 })) }, ['far', 'leaf', 'rope', 'paint']);

    // ───── しぶきの霧。板をカメラへ向ける
    const puffs = (n, make, color, opacity) => {
      const mat = new THREE.MeshBasicMaterial({ color, map: T.puff(), transparent: true, opacity, depthWrite: false });
      const im = fx(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, n)); im.renderOrder = 3; group.add(im);
      const list = Array.from({ length: n }, (_, i) => make(i)); boards.push({ im, list, mat, opacity }); return mat;
    };
    STATE.mist = puffs(170, () => { const v = (r() - .5) * 60, u = .8 + r() * r() * 5; return { u, v, y: FLOOR + .5, rise: 4 + r() * 9, s: 2.6 + r() * 4, sp: .05 + r() * .08, o: r(), far: u }; }, '#dcefee', .3);
    // 根元からもうもうと上がる水煙
    STATE.boil = puffs(70, () => ({ u: .6 + r() * 2.2, v: (r() - .5) * 52, y: FLOOR + 1, rise: 5 + r() * 5, s: 3.5 + r() * 4, sp: .07 + r() * .08, o: r() }), '#eef7f8', .3);
    STATE.smoke = puffs(60, () => ({ u: .5 + r() * 2, v: (r() - .5) * 56, y: 13, rise: 12, s: 2 + r() * 3.4, sp: .035 + r() * .05, o: r() }), '#f4f8ff', .15);
    STATE.lipMist = puffs(34, (i) => ({ u: -.2 + r() * 1.3, v: i < 8 ? (i % 2 ? 1 : -1) * (3 + r()) : (r() - .5) * 56, y: 18.6, rise: 2.4, s: 1 + r() * 1.8, sp: .14 + r() * .14, o: r() }), '#ffffff', .3);

    // ───── 虹と月の虹
    const arc = (R, width, colors, key) => {
      const g = new THREE.RingGeometry(R - width / 2, R + width / 2, 90, 6, .12, Math.PI - .24), p = g.attributes.position, c = new Float32Array(p.count * 3);
      for (let n = 0; n < p.count; n++) {
        const x = p.getX(n), y = p.getY(n), q = clamp((Math.hypot(x, y) - R) / width + .5, 0, 1), a = Math.atan2(y, x), k = Math.sin(q * Math.PI) ** 1.5 * ease(.12, .7, a) * (1 - ease(Math.PI - .7, Math.PI - .12, a));
        const f = q * (colors.length - 1), i = Math.min(colors.length - 2, f | 0); C.set(colors[i]).lerp(D.set(colors[i + 1]), f - i).multiplyScalar(k); C.toArray(c, n * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      const mat = once(key, () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      const o = fx(mesh(g, mat, false)); o.rotation.y = Math.PI / 4; o.renderOrder = 4; group.add(o); return { o, mat };
    };
    STATE.rainbow = arc(7.5, 1.3, ['#6a40c0', '#3060e0', '#30c060', '#e8d040', '#f08030', '#e03040'], 'rainbow'); STATE.rainbow.o.position.set(...P(4, 3, 7.5));
    STATE.moonbow = arc(7.4, .8, ['#7a50d8', '#3c78e8', '#48c0b0', '#70c860', '#d8d060', '#e89848', '#d85060'], 'moonbow'); STATE.moonbow.o.position.set(...P(3.5, 0, 9));
    STATE.moonbow2 = arc(9.1, .6, ['#c86870', '#c0b870', '#6888d0'], 'moonbow2'); STATE.moonbow2.o.position.set(...P(3.3, 0, 9));

    anim.push((t) => { for (const m of STATE.mats.water) m.uniforms.t.value = t; });
  },

  mood(t, w, { sun, fill, rim, haze, bloom, ball, camera, dt }) {
    const b = ball.position, u = uOf(b.x, b.z), v = vOf(b.x, b.z);
    // 時刻は玉の居場所で決まる。夜明け 0、昼 1、金の霧 2、満月 3
    let goal = b.y > 16.5 ? ease(-40, -20, u) : b.y < 10.6 ? 2 - ease(12, 18, b.y) : 2.25 + .75 * ease(13.5, 6, v);
    if (w.done) goal = 3;
    const fresh = STATE.world !== w || w.t < STATE.wt - .5 || w.t > STATE.wt + 1.5;
    const k = fresh ? 1 : 1 - Math.exp(-(dt || .016) * 1.6);
    STATE.world = w; STATE.wt = w.t;
    STATE.p = fresh ? goal : mix(STATE.p, goal, k);
    const p = STATE.p, i = Math.min(2, p | 0), f = clamp(p - i, 0, 1);
    const col3 = (a, to) => to.set(a[i]).lerp(D.set(a[i + 1]), f), num = (a) => mix(a[i], a[i + 1], f);
    col3(['#ffb48a', '#fff4dc', '#ffb050', '#a8c4ff'], sun.color); sun.intensity = num([2.3, 3, 2.7, 1.9]);
    col3(['#8c9ce0', '#bfe4ff', '#ffcf8a', '#4a68b8'], fill.color); col3(['#c08a70', '#8a7a58', '#5a6a48', '#14304a'], fill.groundColor); fill.intensity = num([.9, .8, .8, 1.1]);
    col3(['#ff9ab0', '#cfeaff', '#ffc070', '#8fb0ff'], rim.color);
    col3(['#c99aa8', '#a9cfd8', '#b59a74', '#101f48'], haze.color); haze.near = num([13, 16, 13, 17]) + 9 * (STATE.low || 0); haze.far = num([46, 54, 46, 52]) + 14 * (STATE.low || 0);
    bloom.strength = num([.3, .22, .42, .4]);
    const night = ease(2.2, 2.85, p), warm = ease(1.2, 1.9, p) * (1 - night);
    for (const m of STATE.mats.water) { m.uniforms.night.value = night; m.uniforms.warm.value = warm; }
    STATE.rainbow.mat.opacity = warm * .5 * (b.y < 11 ? 1 : .3);
    STATE.moonbow.mat.opacity = night * .5; STATE.moonbow2.mat.opacity = night * .1;
    STATE.boil.color.set('#eef7f8').lerp(D.set('#ffe4b4'), warm).lerp(D.set('#8fa8da'), night);
    STATE.mist.color.set('#dcefee').lerp(D.set('#ffe0a8'), warm).lerp(D.set('#7c96d0'), night);
    STATE.smoke.color.set('#f4f8ff').lerp(D.set('#ffd8a0'), warm).lerp(D.set('#8aa4e0'), night);
    // 下から見上げる間は、頭の上の橋と虹を薄くする
    const see = fresh ? (b.y < 11 ? .25 : 1) : mix(STATE.see, b.y < 11 ? .25 : 1, k * 2 > 1 ? 1 : k * 2);
    STATE.see = see;
    for (const n of ['bridge', 'moonbow']) { for (const m of [skinMat(n), sideMat(n)]) { m.opacity = see; m.depthWrite = see > .9; } }
    skinMat('moonbow').emissiveIntensity = .06 + night * .22;
    if (ball.material.emissive) { ball.material.emissive.set('#ff5a40'); ball.material.emissiveIntensity = night * .28; }
    this.post.uniforms.night.value = night; this.post.uniforms.warm.value = warm; this.post.uniforms.time.value = t;
    // 夜に下から見上げる間は、画面の上が月と星の空になる
    this.post.uniforms.heaven.value = night * ease(.3, .7, STATE.low || 0);

    // カメラ。縁では谷をのぞき、下からは水の壁を見上げる
    const lip = b.y > 16 ? ease(-5, -.6, u) : ease(11, 17, b.y);
    const low = b.y < 16 ? ease(16, 10, b.y) * (b.y < 11 ? .8 : .5 + .35 * ease(6, -3, v)) : 0;
    const done = w.done ? 1 : 0;
    const step = fresh ? 1 : 1 - Math.exp(-(dt || .016) * 2);
    STATE.lip = fresh ? lip : mix(STATE.lip, lip, step);
    STATE.low = fresh ? low : mix(STATE.low, Math.min(1, low + done * .3), step);
    const L = STATE.lip, H = STATE.low, tall = camera.aspect < 1 ? 1 : 0;
    // 画面の大きさが変わると game.js が距離を置き直すので、そのときだけ基準を取り直す
    if (!STATE.set || !camera.position.equals(STATE.set)) STATE.base = camera.position.length();
    const d = STATE.base * (1 + .42 * H + .08 * L);
    camera.position.set(1, .98 + .85 * L - .62 * H, 1).setLength(d);
    const tu = 1.2 * L - 2.2 * H, ty = -1.1 * L + (4.2 + tall * .8) * H;
    camera.lookAt(...P(tu, 0, ty)); camera.position.add(new THREE.Vector3(...P(tu, 0, ty))); camera.updateMatrixWorld(); (STATE.set ||= new THREE.Vector3()).copy(camera.position);

    // 霧の板
    const m = new THREE.Matrix4(), q = camera.quaternion, s = new THREE.Vector3(), pos = new THREE.Vector3();
    for (const { im, list } of STATE.boards) {
      list.forEach((o, n) => {
        const a = ((t * o.sp + o.o) % 1 + 1) % 1, size = o.s * (.5 + a) * Math.sin(Math.min(1, a * 1.15) * Math.PI) ** .5;
        pos.set(...P(o.u + a * 1.2, o.v + Math.sin(t * .2 + n) * .8, o.y + o.rise * a)); m.compose(pos, q, s.set(size, size * .8, size)); im.setMatrixAt(n, m);
      });
      im.instanceMatrix.needsUpdate = true;
    }
  },

  post: {
    uniforms: { night: { value: 0 }, warm: { value: 0 }, heaven: { value: 0 }, time: { value: 0 } },
    fragmentShader: `uniform sampler2D tDiffuse;uniform float night;uniform float warm;uniform float heaven;uniform float time;varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec4 c=texture2D(tDiffuse,v);float l=dot(c.rgb,vec3(.3,.59,.11));
c.rgb=mix(c.rgb,vec3(l)*vec3(.7,.9,1.35),night*.22);c.rgb*=mix(vec3(1.),vec3(1.07,.99,.9),warm);
c.rgb=mix(vec3(l),c.rgb,1.1);vec2 d=v-.5;c.rgb*=1.-dot(d,d)*(.35+night*.3);
if(heaven>.001){
float asp=abs(dFdy(v.y)/dFdx(v.x));vec2 p=vec2(v.x*asp,v.y);
float edge=.79+(vn(vec2(p.x*9.,1.))-.5)*.025+(vn(vec2(p.x*31.,4.))-.5)*.012;
float skyA=smoothstep(edge-.008,edge+.014,v.y)*heaven;
vec3 sk=mix(vec3(.10,.17,.34),vec3(.012,.022,.075),smoothstep(edge,1.,v.y));
vec2 g=floor(p*75.),f=fract(p*75.)-.5;float st=step(.93,h(g));
sk+=st*smoothstep(.3,.05,length(f-(vec2(h(g+3.),h(g+7.))-.5)*.4))*(.35+.65*h(g+1.))*(.8+.2*sin(time*2.+h(g)*30.))*vec3(.9,.95,1.);
vec2 mp=p-vec2(.17*asp,.9);float md=length(mp);
sk+=vec3(.45,.55,.8)*exp(-md*14.)*.55;
float disc=smoothstep(.062,.059,md);
vec3 face=vec3(1.,.97,.86)*(1.-.22*smoothstep(.42,.68,vn(mp*48.+9.))-.1*vn(mp*120.));
c.rgb=mix(c.rgb,mix(sk,face,disc),skyA);
c.rgb+=vec3(.35,.45,.7)*exp(-abs(v.y-edge)*38.)*heaven*.22*vn(vec2(p.x*7.-time*.2,v.y*30.));
}
gl_FragColor=c;}`,
  },
};
