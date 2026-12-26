// ねぼすけロボットの見た目。塗りのはげたブリキと電球、体に生えた草花、朝から星まで。
import * as THREE from 'three';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { kiji } from 'tilkoro/kiji.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), TAU = Math.PI * 2;
const ease = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
// 主役は赤と目の光。面積の大きい色は少しくすませる
const RED = '#ad4436', CREAM = '#dccba4', SKY = '#4f7f8c', YELLOW = '#cc9634', DARK = '#3e3436', BRASS = '#c99c4c';

// 4 段の細かさの、端がつながるむら (R 大 G 中 B 細 A 粒)
let noiseTex;
const noise = () => {
  if (noiseTex) return noiseTex;
  const S = 256, data = new Uint8Array(S * S * 4), r = rng(911);
  const layer = (p) => { const g = Float32Array.from({ length: p * p }, () => r()), at = (i, j) => g[(j % p) * p + (i % p)]; return (x, y) => { const u = x / S * p, v = y / S * p, i = Math.floor(u), j = Math.floor(v), a = (u - i) ** 2 * (3 - 2 * (u - i)), b = (v - j) ** 2 * (3 - 2 * (v - j)); return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  const fbm = (p) => { const a = layer(p), b = layer(p * 2), c = layer(p * 4); return (x, y) => a(x, y) * 0.55 + b(x, y) * 0.3 + c(x, y) * 0.15; };
  const ch = [fbm(4), fbm(11), fbm(48), layer(128)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (let k = 0; k < 4; k++) data[(y * S + x) * 4 + k] = ch[k](x, y) * 255;
  noiseTex = new THREE.DataTexture(data, S, S);
  Object.assign(noiseTex, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  return noiseTex;
};

// 年月の跡を材質に重ねる。座標は物に固定(UV を使わない)。
// 'iron' はげ・さび・雨だれ・こけ、 'ground' 草むらと土、 'rock' 斑点とこけ
const aged = (mat, kind, amt = [1, 1, 1]) => {
  const own = { aTex: { value: noise() }, aAmt: { value: new THREE.Vector3(...amt) } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    const vary = 'varying vec3 aP; varying vec3 aN;';
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${vary}`).replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4(transformed, 1.); vec3 n = objectNormal;
        #ifdef USE_INSTANCING
          q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
        #endif
        aP = q.xyz; aN = n; }`);
    const color = {
      iron: `
        float up = smoothstep(.45, .85, an.y), side = 1. - smoothstep(.3, .7, abs(an.y));
        float l = dot(diffuseColor.rgb, vec3(.3, .6, .1));
        diffuseColor.rgb *= .8 + n1.r * .4 + (n2.b - .5) * .22;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l) * 1.35, clamp((n1.g - .46) * 1.2, 0., .26));
        float c = n1.g * .55 + n2.g * .45, th = .69 - (aAmt.x - 1.) * .05;
        float chip = smoothstep(th, th + .006, c) * step(.01, aAmt.x), halo = smoothstep(th - .06, th, c) * (1. - chip) * min(1., aAmt.x);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .13, .03), halo * .65 * (.4 + n2.b));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.07, .025, .012), vec3(.27, .11, .035), smoothstep(.35, .65, n2.b)), chip);
        float st = texture2D(aTex, vec2((aP.x + aP.z * .83) * .19, aP.y * .028)).g;
        float streak = smoothstep(.52, .72, st) * side * aAmt.z;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.6, .4, .26) + vec3(.02, .006, 0.), streak * .75);
        float dirt = smoothstep(.45, .7, n1.b) * (1. - up);
        diffuseColor.rgb *= 1. - dirt * .14 * aAmt.z;
        vec4 n3 = texture2D(aTex, vec2(aP.x + aP.y * .6, aP.z - aP.y * .7) * .75);
        float mv = n1.r + (n2.g - .5) * .42 + up * .1 - (1. - up) * .1 - (1. - aAmt.y) * .14 + (n3.g - .5) * .16;
        float patchy = smoothstep(.6, .76, mv) * step(.01, aAmt.y);
        // こけの染み。株の形は別に置く
        float mo = smoothstep(.55, .9, mv + (n3.a - .5) * .18) * patchy * .55, thick = mo;
        vec3 green = mix(vec3(.09, .12, .018), vec3(.2, .25, .05), n3.b) * (.75 + n3.a * .55);
        diffuseColor.rgb = mix(diffuseColor.rgb, green, mo);
        aRough = mix(mix(.3 + n2.g * .35 + streak * .25, .82, chip), .95, mo);
        aMetal = mix(.18, .45, chip) * (1. - mo);
        aH = -chip * .9 + mo * (n3.g * 2.4) + n2.b * .12;`,
      ground: `
        vec4 g3 = texture2D(aTex, aP.xz * .21);
        diffuseColor.rgb *= .76 + n1.r * .54;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.14, 1.08, .78), smoothstep(.5, .66, n1.g));
        float soil = smoothstep(.6, .69, n1.g * .5 + n2.g * .5) * aAmt.x;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .09, .035) * (.7 + g3.a * .8), soil * .85);
        float bl = g3.b - .5;
        diffuseColor.rgb *= 1. + bl * 1.1 + (n2.b - .5) * .55;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6, .56, .3), step(.86, g3.a) * step(.54, n2.r) * .7 * aAmt.y);
        float row = sin((aP.x * .8 - aP.z * .6) * 3.2 + n1.g * 9.);
        diffuseColor.rgb *= 1. + row * .16 * aAmt.z * smoothstep(.4, .6, n1.b);
        vec4 g4 = texture2D(aTex, aP.xz * .016 + vec2(.31, .17));
        float lit = smoothstep(.44, .58, g4.g + (n1.r - .5) * .5);
        diffuseColor.rgb *= mix(vec3(.56, .66, .74), vec3(1.22, 1.08, .86), lit);
        float wob = (n2.g - .5) * 1.6;
        float d1 = abs(aP.z + 22. - 9. * sin(aP.x * .085) + wob), d2 = abs(aP.x + 27. - 7. * sin(aP.z * .11 + 1.) + wob), d3 = abs(aP.x + aP.z + 34. - 8. * sin((aP.x - aP.z) * .07) + wob);
        float path = 1. - smoothstep(.5, 1.7, min(min(d1, d2), d3 * .7));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .24, .11) * (.75 + g3.a * .55) * mix(.7, 1.15, lit), path * .85);
        aRough = .96; aMetal = 0.; aH = g3.b * 1.6 * (1. - path) + n2.b;`,
      rock: `
        diffuseColor.rgb *= .62 + n1.g * .55 + (n2.a - .5) * .45;
        float mo = smoothstep(.5, .6, n1.r * .6 + n2.g * .4 + an.y * .12 - .06) * aAmt.y;
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.05, .09, .015), vec3(.17, .22, .04), n2.b), mo);
        aRough = .9; aMetal = 0.; aH = n2.g * 1.4 + n2.a * .5 + mo;`,
    }[kind === 'face' ? 'iron' : kind];
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${vary}\nuniform sampler2D aTex; uniform vec3 aAmt; float aRough, aMetal, aH;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 an = normalize(aN), w = pow(abs(an), vec3(4.)); w /= w.x + w.y + w.z;
        vec4 n1 = texture2D(aTex, aP.zy * .055) * w.x + texture2D(aTex, aP.xz * .055) * w.y + texture2D(aTex, aP.xy * .055) * w.z;
        vec4 n2 = texture2D(aTex, aP.zy * .23) * w.x + texture2D(aTex, aP.xz * .23) * w.y + texture2D(aTex, aP.xy * .23) * w.z;
        ${kind === 'face' ? color
          .replace('* step(.01, aAmt.x), halo', '* smoothstep(4., 5.4, length(vec2(aP.x, aP.y + .3))), halo')
          .replace('* min(1., aAmt.x);', '* smoothstep(3.6, 5.4, length(vec2(aP.x, aP.y + .3)));')
          .replace('.8 + n1.r * .4 + (n2.b - .5) * .22', '.93 + n1.r * .14 + (n2.b - .5) * .06') : color}
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(aRough, .06, 1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = aMetal;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);
        float det = dot(px, r1) * faceDirection; vec3 gr = sign(det) * (dFdx(aH) * r1 + dFdy(aH) * r2);
        normal = normalize(abs(det) * normal - gr * .06); }`);
  };
  mat.customProgramCacheKey = () => 'robo-' + kind;
  return mat;
};

// 塗り板の継ぎ目とびょう(床と道の UV 用。明暗だけ)
let plateTex;
const plates = () => plateTex || (plateTex = canvasTex(512, (g, s) => {
  const r = rng(77); g.fillStyle = '#eeece6'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 160; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.45)' : 'rgba(110,90,70,.22)'; g.lineWidth = 1 + r() * 2; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 50, y + (r() - 0.5) * 16); g.stroke(); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * 128, y = j * 128; g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '120,96,76'},${r() * 0.14})`; g.fillRect(x, y, 128, 128);
    g.strokeStyle = 'rgba(70,45,30,.65)'; g.lineWidth = 4; g.strokeRect(x, y, 128, 128); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.strokeRect(x + 3, y + 3, 122, 122);
    for (const [dx, dy] of [[16, 16], [112, 16], [16, 112], [112, 112]]) { const h = g.createRadialGradient(x + dx, y + dy + 5, 2, x + dx, y + dy + 5, 17); h.addColorStop(0, 'rgba(150,70,20,.55)'); h.addColorStop(1, 'rgba(150,70,20,0)'); g.fillStyle = h; g.fillRect(x + dx - 18, y + dy - 14, 36, 40); g.fillStyle = '#5c4c40'; g.beginPath(); g.arc(x + dx + 2, y + dy + 3, 8, 0, TAU); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(x + dx - 1, y + dy - 1, 6, 0, TAU); g.fill(); }
  }
}));
// 木の板: 4 単位の絵に幅 0.5 の板 8 枚
let plankTex;
const planks = () => plankTex || (plankTex = canvasTex(512, (g, s) => {
  const r = rng(31);
  for (let j = 0; j < 8; j++) {
    const y = j * 64, base = 190 + r() * 55; g.fillStyle = `rgb(${base},${base - 10},${base - 24})`; g.fillRect(0, y, s, 64);
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(90,52,24,${0.1 + r() * 0.28})`; g.lineWidth = 1 + r() * 2.4; const yy = y + 4 + r() * 56; g.beginPath(); g.moveTo(0, yy); for (let x = 64; x <= s; x += 64) g.lineTo(x, yy + Math.sin(x * 0.02 + i) * 3); g.stroke(); }
    g.fillStyle = 'rgba(40,20,8,.8)'; g.fillRect(0, y, s, 4); g.fillStyle = 'rgba(255,240,215,.5)'; g.fillRect(0, y + 4, s, 2);
    const cut = (r() * 8 | 0) * 64 + 20; g.fillStyle = 'rgba(40,20,8,.75)'; g.fillRect(cut, y, 4, 64);
    for (const dx of [-12, 16]) for (const dy of [16, 48]) { g.fillStyle = 'rgba(50,30,20,.85)'; g.beginPath(); g.arc(cut + dx, y + dy, 4.5, 0, TAU); g.fill(); }
  }
}));

// 顔の塗り。はがれとこけを少なくして表情を読ませる
const faceMat = () => aged(phys({ vertexColors: true, roughness: 0.45, metalness: 0.15, clearcoat: 0.4, clearcoatRoughness: 0.2 }), 'face', [0.8, 0.45, 0.08]);

// 材質は 6 つ。色は頂点に持たせて、材質ごとにまとめる
let mats;
const M = () => mats || (mats = {
  iron: aged(phys({ vertexColors: true, roughness: 0.45, metalness: 0.2, clearcoat: 0.3, clearcoatRoughness: 0.25 }), 'iron'),
  brass: kiji.brass('#ffffff', { vertexColors: true, metalness: 0.95, roughness: 0.34, scale: 0.55, tone: 0.9, rough: 1, dirt: '#2f4a30' }),
  wood: kiji.wood('#ffffff', { vertexColors: true, scale: 0.5, roughness: 0.6, clearcoat: 0.15 }),
  rock: aged(new THREE.MeshStandardMaterial({ vertexColors: true }), 'rock'),
  cloth: kiji.cloth('#ffffff', { vertexColors: true, scale: 0.9, tone: 0.6 }),
  leaf: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }),
});
const kind = (k) => (color) => ({ k, c: color });
const iron = kind('iron'), brassy = kind('brass'), wood = kind('wood'), rock = kind('rock'), cloth = kind('cloth'), leaf = kind('leaf');
const cache = new Map();
const flat = (color, o) => { const k = 'f' + color + JSON.stringify(o || ''); if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o })); return cache.get(k); };
const glow = (color, k) => new THREE.MeshStandardMaterial({ color, emissive: lin(color), emissiveIntensity: k, roughness: 0.2 });
const tc = new THREE.Color();
const tint = (g, color, edge = true) => {
  if (edge) kiji.edge(g);
  const n = g.attributes.position.count, a = new Float32Array(n * 3); tc.set(color);
  for (let i = 0; i < n; i++) a.set([tc.r, tc.g, tc.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
};
// m は Material か、{ k: 材質, c: 色 }
const mesh = (g, m, x = 0, y = 0, z = 0) => { if (!m.isMaterial) { tint(g, m.c); m = M()[m.k]; } const o = shade(new THREE.Mesh(g, m)); g.computeBoundingSphere(); if (g.boundingSphere.radius < 2.3 || m === M().brass) o.castShadow = false; o.position.set(x, y, z); return o; };
const ball = (r, m, x, y, z, n = r > 2 ? 28 : r > 0.5 ? 14 : 8) => mesh(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.5)), m, x, y, z);
const can = (r0, r1, h, m, x, y, z, n = Math.max(r0, r1) > 2 ? 32 : Math.max(r0, r1) > 0.4 ? 16 : 8) => mesh(new THREE.CylinderGeometry(r0, r1, h, n), m, x, y, z);
const torus = (r, t, m, x, y, z) => mesh(new THREE.TorusGeometry(r, t, t > 0.15 ? 6 : 5, r > 2 ? 36 : r > 0.7 ? 20 : 12), m, x, y, z);
const slab = (w, h, d, m, x, y, z, k = 0.3) => { // 角の丸い箱
  const e = Math.min(k, w / 2.2, h / 2.2, d / 2.2), big = Math.max(w, h, d), n = big < 1.2 || Math.min(w, h, d) < 0.15 ? 1 : big < 5 ? 3 : 5, g = new THREE.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position, v = V(0, 0, 0), c = V(0, 0, 0);
  if (n > 1) { for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(Math.max(e - w / 2, Math.min(w / 2 - e, v.x)), Math.max(e - h / 2, Math.min(h / 2 - e, v.y)), Math.max(e - d / 2, Math.min(d / 2 - e, v.z))); v.sub(c); if (v.lengthSq() > 1e-8) v.setLength(e); v.add(c); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); }
  return mesh(g, m, x, y, z);
};
const aim = (o, a, b) => { const d = V(...b).sub(V(...a)), n = d.length(); o.position.set(...a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(UP, d.normalize()); o.scale.y = n; };
// びょうは位置と向きを集めて、まとめて 1 つにする
const rivetsOn = (list, color = '#b9955a') => {
  const geo = tint(new THREE.ConeGeometry(1, 0.9, 5, 1, true).translate(0, 0.45, 0), '#ffffff', false);
  const im = new THREE.InstancedMesh(geo, M().brass, list.length), o = new THREE.Object3D(), c = new THREE.Color(color);
  list.forEach(([p, n, s = 0.13], i) => { o.position.copy(p); o.quaternion.setFromUnitVectors(UP, n); o.scale.set(s, s * 0.8, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c); });
  im.receiveShadow = true; im.computeBoundingSphere(); return im;
};
// y 軸のまわりの輪に並ぶびょう
const ringAt = (list, cx, y, cz, r, n, s) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, d = V(Math.cos(a), 0, Math.sin(a)); list.push([V(cx + d.x * r, y, cz + d.z * r), d, s]); } };
const tube = (a, b, r, m, rings, ringM) => { // 帯とびょうと継ぎ目のある胴
  const g = new THREE.Group(), len = V(...b).sub(V(...a)).length(), rv = []; aim(g, a, b); g.scale.y = 1;
  g.add(can(r, r, len, m, 0, 0, 0, r > 0.6 ? 24 : 8));
  for (let i = 0; rings && i <= rings; i++) { const y = -len / 2 + i * len / rings, t = torus(r, r * 0.07, ringM, 0, y, 0); t.rotation.x = Math.PI / 2; g.add(t); if (i < rings) ringAt(rv, 0, y + r * 0.22, 0, r, 14, r * 0.065); if (i) ringAt(rv, 0, y - r * 0.22, 0, r, 14, r * 0.065); }
  if (rings) { for (let k = 0; k < 3; k++) { const q = k * TAU / 3 + 0.5, s = slab(0.07, len, 0.1, iron(DARK), Math.cos(q) * r, 0, Math.sin(q) * r, 0.01); s.rotation.y = -q; g.add(s); } g.add(rivetsOn(rv)); }
  return g;
};
const many = (geo, mat, list, shadow = false) => {
  if (!mat.isMaterial) { geo = tint(geo, mat.c, false); mat = M()[mat.k]; }
  const im = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((q, i) => { o.position.set(...q.p); o.rotation.set(...(q.r || [0, 0, 0])); o.scale.setScalar(q.s || 1); if (q.sc) o.scale.set(...q.sc); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (q.c) im.setColorAt(i, c.set(q.c)); });
  im.receiveShadow = true; im.castShadow = shadow; im.computeBoundingSphere(); return im;
};

// 動かない部品を材質ごとに 1 つにまとめる。keep の中は触らない
const fuse = (root, ...keep) => {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), by = new Map(), gone = [];
  const walk = (o) => {
    if (keep.includes(o) || o.userData.fx) return;
    if (o.isMesh && !o.isInstancedMesh && !o.children.length) {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'kEdge' && !(k === 'color' && o.material.vertexColors)) g.deleteAttribute(k);
      g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
      const key = o.material.uuid + (o.castShadow ? '' : '-') + Object.keys(g.attributes).sort();
      (by.get(key) || by.set(key, { m: o.material, cast: o.castShadow, list: [] }).get(key)).list.push(g); gone.push(o);
    } else o.children.slice().forEach(walk);
  };
  root.children.slice().forEach(walk);
  gone.forEach((o) => o.removeFromParent());
  for (const { m, cast, list } of by.values()) { const o = shade(new THREE.Mesh(mergeGeometries(list), m)); o.castShadow = cast; root.add(o); }
  return root;
};

// 床と道。部位ごとに色と模様を変える
// 床の側面は、上の面が影を落とすので影の計算から外す
const noCast = (m) => { m.userData.noCast = true; return m; };
const FLOOR = { floor: ['#e3c795', '#d6b47e'], table: [RED, '#9c3c30'], station: ['#6d98a0', '#5f8a94'], petal: [CREAM, '#cbb88e'], nest: ['#b98f50', '#a87d42'] };
const SKIN = {
  boot: (u, v) => (Math.abs(v - 0.5) < 0.16 ? (Math.floor(u * 9) % 2 ? CREAM : DARK) : v < 0.12 || v > 0.88 ? CREAM : RED),
  shin: (u, v) => (Math.floor(u * 18) % 3 === 0 && v > 0.16 && v < 0.84 ? '#7a4a26' : v < 0.12 || v > 0.88 ? '#96402f' : '#e3c795'),
  piston: (u, v) => (v < 0.14 || v > 0.86 ? DARK : Math.floor(u * 10 + Math.abs(v - 0.5) * 4) % 2 ? YELLOW : '#e6c372'),
  thigh: (u, v) => (v > 0.82 ? CREAM : v < 0.2 ? RED : Math.floor(v * 10) % 2 ? SKY : '#79a6b0'),
  coil: (u, v) => (v < 0.15 || v > 0.85 ? '#7a5422' : Math.floor(u * 40) % 2 ? '#c99442' : '#e0b25c'),
  lamp: (u, v) => (v < 0.1 || v > 0.9 ? CREAM : (Math.floor(u * 8) + Math.floor(v * 4)) % 2 ? '#2f6b66' : '#3d8078'),
  collar: (u, v) => (v < 0.18 || v > 0.82 ? CREAM : Math.floor(u * 7) % 2 ? RED : '#bd5a48'),
  window: (u, v) => (v > 0.84 ? '#c4963c' : v > 0.6 ? CREAM : Math.floor(u * 16) % 2 ? '#8cc6d4' : '#b0dade'),
};
const floorMat = (k) => {
  if (k === 'floor' || k === 'shin' || k === 'main') return kiji.on(phys({ vertexColors: true, map: planks(), roughness: 0.55, clearcoat: 0.25 }), 'wood', { scale: 0.45, tone: 0.45, wear: 0 });
  if (k === 'nest') return kiji.cloth('#ffffff', { vertexColors: true, map: planks(), scale: 1.1, tone: 0.9 });
  if (k === 'coil') return kiji.on(phys({ vertexColors: true, map: plates(), metalness: 0.85, roughness: 0.34 }), 'brass', { scale: 0.5, tone: 0.5, wear: 0, dirt: '#3a4a2c' });
  if (k === 'window') return phys({ vertexColors: true, roughness: 0.08, metalness: 0.1, clearcoat: 1, emissive: lin('#2a6c80'), emissiveIntensity: 0.3 });
  return aged(phys({ vertexColors: true, map: plates(), roughness: 0.4, metalness: 0.2, clearcoat: 0.4 }), 'iron', [0.75, 0, 0]);
};
const tmpC = new THREE.Color();

// 目が覚めるまでの状態。mood が進め、build の anim が読む
const state = { wake: 0, dusk: 0, t: 0, hour: 0, haze: new THREE.Color('#a8d4d0') };
const creek = (x) => 31 + 2.6 * Math.sin(x * 0.19) + (x - 22) * -0.12; // ひざの下の小川の z

function sheetUv(s) { return SKIN[s.skin]; }

// 草の一株: 細い三角の葉 6 枚。根もとは暗い
const tuftGeo = () => {
  const pos = [], col = [];
  for (let i = 0; i < 6; i++) { const a = i * 2.4, h = 0.45 + (i % 3) * 0.22, out = 0.16 + (i % 2) * 0.2, bx = Math.cos(a) * 0.12, bz = Math.sin(a) * 0.12, tx = -Math.sin(a) * 0.065, tz = Math.cos(a) * 0.065; pos.push(bx - tx, 0, bz - tz, bx + tx, 0, bz + tz, bx + Math.cos(a) * out, h, bz + Math.sin(a) * out); col.push(0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1.25, 1.25, 1.1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g;
};
// 葉のしげり: でこぼこの芯のまわりに葉を散らす(半径 1)
const crownGeo = (leaves, detail = 1, seed = 5) => {
  const r = rng(seed), core = new THREE.IcosahedronGeometry(leaves > 30 ? 0.7 : 0.8, detail), p = core.attributes.position, v = V(0, 0, 0), col = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + 0.24 * Math.sin(v.x * 7 + 1) * Math.sin(v.y * 6 + 2) * Math.sin(v.z * 8)); p.setXYZ(i, v.x, v.y, v.z); const k = 0.55 + 0.45 * (v.y + 1) / 2; col.push(k, k, k); }
  core.computeVertexNormals(); core.deleteAttribute('uv'); core.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const lp = [], ln = [], lc = [];
  for (let i = 0; i < leaves; i++) {
    const d = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), at = d.clone().multiplyScalar(0.86 + r() * 0.28), a = V(r() - 0.5, r() - 0.5, r() - 0.5).cross(d).normalize().multiplyScalar(leaves > 300 ? 0.12 : leaves > 30 && leaves < 150 ? 0.16 : 0.2), b = d.clone().cross(a).normalize().multiplyScalar(leaves > 300 ? 0.07 : leaves > 30 && leaves < 150 ? 0.09 : 0.11), k = 0.7 + (d.y + 1) * 0.3 + r() * 0.25, n = d.clone().add(V(0, 0.6, 0)).normalize();
    for (const q of [at.clone().add(a), at.clone().add(b), at.clone().sub(a), at.clone().sub(a), at.clone().sub(b), at.clone().add(a)]) { lp.push(q.x, q.y, q.z); ln.push(n.x, n.y, n.z); lc.push(k, k, k * 0.85); }
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(ln, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3));
  return mergeGeometries([core, lg]);
};
// 切妻の家を部品ごとに(床の中心が原点、幅 w 壁の高さ h 奥行 d)
const houseParts = (w, h, d) => {
  const box = (bw, bh, bd, x, y, z, rz = 0) => { const g = new THREE.BoxGeometry(bw, bh, bd).toNonIndexed(); g.rotateZ(rz); g.translate(x, y, z); return g; };
  const rise = w * 0.42, sh = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rise)]), gable = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); gable.translate(0, h, -d / 2);
  const slope = Math.atan2(rise, w / 2), len = Math.hypot(w / 2, rise) + 0.22;
  const roof = [-1, 1].map((s) => box(len, 0.13, d + 0.36, s * (w / 4 + 0.06), h + rise / 2 + 0.05, 0, -s * slope));
  roof.push(box(0.16, 0.14, d + 0.42, 0, h + rise + 0.09, 0));
  const trim = [box(0.26, 0.75, 0.26, w * 0.24, h + rise * 0.8, -d * 0.22), box(0.34, 0.1, 0.34, w * 0.24, h + rise * 0.8 + 0.4, -d * 0.22), box(w * 0.2, h * 0.56, 0.08, -w * 0.2, h * 0.28, d / 2 + 0.03), box(w + 0.04, 0.09, d + 0.04, 0, h, 0), box(w + 0.1, 0.18, d + 0.1, 0, 0.09, 0)];
  for (const [fx, fz, turn] of [[w * 0.2, d / 2 + 0.03, 0], [w / 2 + 0.03, 0, 1]]) for (const [bw, bh, dx, dy] of [[w * 0.3, 0.07, 0, 0.23], [w * 0.34, 0.1, 0, -0.23], [0.07, 0.46, -w * 0.14, 0], [0.07, 0.46, w * 0.14, 0], [0.045, 0.46, 0, 0]]) trim.push(box(turn ? 0.08 : bw, bh, turn ? bw : 0.08, fx + (turn ? 0 : dx), h * 0.6 + dy, fz + (turn ? dx : 0)));
  const m = (list) => mergeGeometries(list);
  return { walls: m([box(w, h, d, 0, h / 2, 0), gable]), roof: m(roof), trim: m(trim), panes: [[w * 0.2, h * 0.6, d / 2 + 0.015, 0], [w / 2 + 0.015, h * 0.6, 0, Math.PI / 2]], pane: [w * 0.28, 0.44] };
};

// 人や玉に擦られて光る銅。さびた鉄の隣に置く
let cu;
const copper = () => cu || (cu = kiji.brass('#ffb08a', { metalness: 1, roughness: 0.12, scale: 0.7, tone: 0.3, emissive: '#5a1e08', emissiveIntensity: 0.55 }));

// こけの株。真ん中が盛り上がり、縁は薄く、光が透ける
const cushionGeo = () => {
  const g = new THREE.SphereGeometry(1, 9, 4, 0, TAU, 0, Math.PI / 2), p = g.attributes.position, col = [], q = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i); const a = Math.atan2(q.z, q.x), h = q.y, rim = 1 - h;
    const k = 1 + rim * (0.22 * Math.sin(a * 3 + 1) + 0.14 * Math.sin(a * 5 + 4)), bump = 1 + 0.16 * Math.sin(a * 4 + h * 9) * Math.sin(h * 6 + a * 2);
    p.setXYZ(i, q.x * k * (1 + rim * 0.08), h * 0.46 * bump - 0.03, q.z * k * (1 + rim * 0.08));
    const l = Math.min(1, h * 1.25); col.push(0.075 + 0.19 * l, 0.11 + 0.23 * l, 0.014 + 0.035 * l, h < 0.02 ? 0 : h < 0.35 ? 0.82 : 1);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.computeVertexNormals(); return g;
};
const mossMat = (glowU) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uBack = glowU;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 mP;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nmP = q.xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 mP; uniform float uBack;\nfloat mh(vec3 p){ return fract(sin(dot(floor(p), vec3(12.99, 78.23, 37.72))) * 43758.55); }')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat g1 = mh(mP * 11.), g2 = mh(mP * 4.5);\ndiffuseColor.rgb *= .62 + g1 * .45 + g2 * .35;\nif (diffuseColor.a < .97) diffuseColor.a *= smoothstep(.0, .5, diffuseColor.a + (g1 - .5) * .9);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float f = pow(1. - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.), 1.6); totalEmissiveRadiance += vec3(.42, .5, .05) * f * (.55 + g1 * .7) * uBack; }');
  };
  return m;
};
// 床の上を上から探って、道から離れた鉄板にだけ株を置く
const growMoss = (kit, r) => {
  let root = kit.group; while (root.parent) root = root.parent; root.updateMatrixWorld(true);
  const targets = []; kit.group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.userData.fx) targets.push(o); });
  const ray = new THREE.Raycaster(), down = V(0, -1, 0).transformDirection(kit.group.matrixWorld), nm = new THREE.Matrix3();
  const hit = (x, z, top = 30) => { ray.set(kit.group.localToWorld(V(x, top, z)), down); const h = ray.intersectObjects(targets, false)[0]; if (!h) return null; const p = kit.group.worldToLocal(h.point.clone()); const n = h.face.normal.clone().applyNormalMatrix(nm.getNormalMatrix(h.object.matrixWorld)).transformDirection(kit.group.matrixWorld.clone().invert()); return { p, n, m: h.object.material }; };
  const path = (globalThis.KatamukiStages?.find((q) => q.id === 'robo')?.path || []).filter((q) => typeof q[1] === 'number'), movers = kit.world.movers;
  const road = [];
  path.forEach((a, i) => { const b = path[i + 1] || a, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8) || 1; for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, h = hit(x, z); if (h) road.push([x, z, h.p.y]); } });
  const far = (x, y, z, d) => road.every(([rx, rz, ry]) => Math.hypot(x - rx, z - rz) > d || Math.abs(y - ry) > 1.4) && movers.every((m) => Math.hypot(x - (m.px ?? m.x), z - (m.pz ?? m.z)) > d + 1);
  const list = []; let seeds = 0;
  const clump = (x, z, h, gap) => {
    for (let j = 0, n = 3 + Math.floor(r() * 4); j < n; j++) {
      const a = r() * TAU, d = j ? 0.35 + r() * 0.75 : 0, cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d, s = j ? 0.24 + r() * 0.34 : 0.55 + r() * 0.35;
      const c = hit(cx, cz, h.p.y + 1); if (!c || Math.abs(c.p.y - h.p.y) > 0.4 || !far(cx, c.p.y, cz, gap - 0.7 + s)) continue;
      if (![[s, 0], [-s, 0], [0, s], [0, -s]].every(([dx, dz]) => { const e = hit(cx + dx * 0.8, cz + dz * 0.8, h.p.y + 1); return e && Math.abs(e.p.y - c.p.y) < 0.35; })) continue;
      list.push({ c, s, a: r() * TAU, t: ['#ffffff', '#e8f0c8', '#c8dcc0', '#fff0b8'][Math.floor(r() * 4)] });
    }
  };
  const try1 = (x, z, gap) => { const h = hit(x, z); if (!h || h.n.y < 0.75 || h.p.y < 1 || h.m !== M().iron || !far(x, h.p.y, z, gap)) return false; clump(x, z, h, gap); return true; };
  for (let i = 0; i < 3200 && seeds < 84; i++) if (try1(-34 + r() * 76, -30 + r() * 78, 2.4)) seeds++;
  // 肩の丸天井は道のすぐ横まで株を寄せる
  for (let i = 0, n = 0; i < 600 && n < 14; i++) { const a = r() * TAU, d = 2 + r() * 6.5; if (try1(2 + Math.cos(a) * d, 7 + Math.sin(a) * d, 1.6)) n++; }
  return list;
};

export default {
  ground: 0, skirt: () => 0.9, trim: null, thick: 0.22,
  floor: FLOOR,
  mat: floorMat,
  side: (k) => noCast(aged(phys({ color: k === 'station' || k === 'thigh' ? '#3b6470' : k === 'coil' ? '#8a6428' : k === 'nest' ? '#7a5030' : '#82342a', map: plates(), side: THREE.DoubleSide }), 'iron', [1.25, 0, 1])),
  paint(s, u, v) { const f = sheetUv(s); return f ? tmpC.set(f(u, v)).clone() : tmpC.set(CREAM).clone(); },

  rails(list) {
    const g = new THREE.Group(), geo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), m = kiji.brass('#caa254', { metalness: 1, roughness: 0.3, scale: 0.8 });
    const top = new THREE.InstancedMesh(geo, m, list.length), post = new THREE.InstancedMesh(geo, m, list.length), knob = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 5), m, list.length), o = new THREE.Object3D();
    list.forEach((q, i) => {
      const u = V(...q.u), w = V(...q.v), c = V(...q.c);
      o.position.copy(c).addScaledVector(w, q.e[1]); o.quaternion.setFromUnitVectors(UP, u); o.scale.set(0.07, q.e[0] * 2, 0.07); o.updateMatrix(); top.setMatrixAt(i, o.matrix);
      o.position.copy(c).addScaledVector(u, -q.e[0]); o.quaternion.setFromUnitVectors(UP, w); o.scale.set(0.06, q.e[1] * 2, 0.06); o.updateMatrix(); post.setMatrixAt(i, o.matrix);
      o.position.copy(c).addScaledVector(u, -q.e[0]).addScaledVector(w, q.e[1] + 0.02); o.scale.setScalar(0.11); o.updateMatrix(); knob.setMatrixAt(i, o.matrix);
    });
    g.add(top, post, knob); return g;
  },

  mover(m, kit) {
    const g = new THREE.Group();
    if (m.type === 'disc') {
      const col = m.skin === 'knee' ? YELLOW : m.skin === 'gearA' ? SKY : RED, teeth = Math.round(m.r * 7), rv = [];
      g.add(can(m.r * 0.9, m.r * 0.9, 0.3, iron(col), 0, -0.151, 0, 56), can(m.r * 0.28, m.r * 0.28, 0.06, brassy(BRASS), 0, -0.02, 0), can(0.16, 0.16, 0.1, iron(DARK), 0, 0, 0));
      for (let i = 0; i < teeth; i++) { const a = i / teeth * TAU, t = slab(m.r * 0.2, 0.3, m.r * 0.17, iron(col), Math.cos(a) * m.r * 0.92, -0.16, Math.sin(a) * m.r * 0.92, 0.06); t.rotation.y = -a; g.add(t); rv.push([V(Math.cos(a) * m.r * 0.8, 0, Math.sin(a) * m.r * 0.8), UP, 0.07]); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = Math.cos(a) * m.r * 0.56, z = Math.sin(a) * m.r * 0.56; g.add(can(m.r * 0.14, m.r * 0.14, 0.02, iron('#3a2a22'), x, -0.004, z, 20)); const t = torus(m.r * 0.15, 0.04, brassy(BRASS), x, -0.005, z); t.rotation.x = Math.PI / 2; g.add(t); }
      g.add(can(0.5, 0.7, 2.4, iron(DARK), 0, -1.5, 0), rivetsOn(rv));
      for (let i = 0; i < teeth; i++) { const a = i / teeth * TAU, c = slab(m.r * 0.12, 0.04, m.r * 0.16, copper(), Math.cos(a) * m.r * 0.985, -0.012, Math.sin(a) * m.r * 0.985, 0.015); c.rotation.y = -a; g.add(c); }
      const hub = ball(m.r * 0.25, copper(), 0, -0.015, 0, 24); hub.scale.y = 0.14; const band = torus(m.r * 0.74, 0.085, copper(), 0, -0.012, 0); band.rotation.x = Math.PI / 2; g.add(hub, band);
      fuse(g); g.position.set(m.x, m.y, m.z); kit.anim.push(() => { g.rotation.y = m.yaw; }); return g;
    }
    if (m.type === 'bump' && m.skin === 'bulb') {
      const col = m.z > 5 ? '#ff6a4a' : m.z > 2 ? '#ffd23a' : '#4ad0ff', gm = glow(col, 0.15);
      g.add(can(m.r * 0.72, m.r * 0.85, 0.28, brassy(BRASS), 0, 0.14, 0), ball(m.r, gm, 0, 0.55, 0), torus(m.r * 0.5, 0.035, brassy(BRASS), 0, 0.3, 0));
      g.children[2].rotation.x = Math.PI / 2; g.position.set(m.px, m.py, m.pz);
      kit.anim.push((t, w) => { const on = w.ball.z < m.z + 0.8; gm.emissiveIntensity += ((on ? 2.2 : 0.15) - gm.emissiveIntensity) * 0.1; });
      return g;
    }
    if (m.type === 'bump') {
      const e = ball(m.r, cloth('#e4e6d4'), 0, m.tall * 0.55, 0, 24); e.scale.set(0.9, 1.2, 0.9); g.add(e);
      for (let i = 0; i < 5; i++) g.add(ball(0.06, cloth('#7a6440'), Math.cos(i * 2.2) * m.r * 0.75, m.tall * (0.4 + 0.1 * i), Math.sin(i * 2.2) * m.r * 0.75, 8));
      g.position.set(m.px, m.py, m.pz); return g;
    }
    if (m.type === 'tray') { // 大きな手のひら。指は丸まって玉を包み、上に着くと開く
      const skin = iron(CREAM), joint = iron(RED), pin = brassy('#8a6a34');
      g.add(slab(2.3, 0.5, 2.36, skin, 0, -0.27, 0, 0.24), torus(0.62, 0.05, joint, 0, 0.0, 0));
      g.children[1].rotation.x = Math.PI / 2;
      g.add(rivetsOn([[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]].map(([x, z]) => [V(x, -0.02, z), UP, 0.09])));
      const fingers = [];
      const finger = (x, z, yaw, w, len) => {
        const a = new THREE.Group(); a.position.set(x, -0.22, z); a.rotation.y = yaw; let at = a;
        for (let k = 0; k < 2; k++) {
          const j = new THREE.Group(); if (k) j.position.z = len; at.add(j);
          const axle = can(0.17, 0.17, w + 0.02, pin, 0, 0, 0, 10); axle.rotation.z = Math.PI / 2;
          j.add(slab(w, 0.4, len * 0.9, skin, 0, 0, len / 2 + 0.04, 0.19), axle); if (k) j.add(slab(w * 0.6, 0.06, len * 0.38, joint, 0, -0.2, len * 0.7, 0.03)); fuse(j); fingers.push({ j, k }); at = j;
        }
        g.add(a);
      };
      for (const [x, len] of [[-0.84, 0.92], [-0.28, 1.12], [0.28, 1.16], [0.84, 0.98]]) finger(x, 1.14, 0, 0.5, len);
      finger(0.4, -1.14, Math.PI, 0.86, 0.9);
      kit.anim.push(() => { g.position.set(m.px, m.py, m.pz); const curl = 1 - ease(0.55, 1, m.s); for (const f of fingers) f.j.rotation.x = -0.64 * curl - 0.06; });
      return g;
    }
    return null;
  },

  float(f, kit) { // ひざのピストン。蒸気の輪が昇る
    const g = new THREE.Group(), x = 18, z = 17.4, m = flat('#ffffff', { transparent: true, opacity: 0.72, depthWrite: false, emissive: lin('#dfeaf2'), emissiveIntensity: 0.35 });
    const rv = []; ringAt(rv, x, 4.6, z, 1.5, 18, 0.11); ringAt(rv, x, 2, z, 1.5, 18, 0.11);
    g.add(can(1.5, 1.5, 3.4, iron(SKY), x, 3.2, z), can(1.75, 1.75, 0.3, iron(RED), x, 4.95, z), can(0.6, 0.6, 1.2, brassy('#d8d2c4'), x, 5.3, z), rivetsOn(rv));
    for (const y of [1.7, 4.3]) { const t = torus(1.52, 0.09, brassy(BRASS), x, y, z); t.rotation.x = Math.PI / 2; g.add(t); }
    const mist = canvasTex(64, (c2, n) => { const h = c2.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); h.addColorStop(0, 'rgba(255,255,255,1)'); h.addColorStop(0.5, 'rgba(255,255,255,.65)'); h.addColorStop(1, 'rgba(255,255,255,0)'); c2.clearRect(0, 0, n, n); c2.fillStyle = h; c2.fillRect(0, 0, n, n); });
    const puffs = Array.from({ length: 12 }, () => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mist, color: '#f2f4f4', transparent: true, depthWrite: false })); sp.userData.fx = true; g.add(sp); return sp; });
    kit.anim.push((t) => { puffs.forEach((o, i) => { const k = (t * 0.42 + i / 12) % 1, a = i * 2.4; o.position.set(x + Math.cos(a) * (0.3 + k * 1.3), 5.6 + k * 7.2, z - k * 2.2 + Math.sin(a) * (0.3 + k * 1.3)); o.scale.setScalar(1.2 + k * 3.4); o.material.opacity = Math.min(1, k * 6) * (1 - ease(0.45, 1, k)) * 0.62; o.material.rotation = a + k; }); });
    return g;
  },

  goal(G, kit) { // 胸の丸い窓わく
    const g = new THREE.Group(), x = G.x + G.w / 2, z = G.z + G.d / 2;
    const rim = torus(2.62, 0.2, brassy(BRASS), x, G.h + 0.46, z); rim.rotation.x = Math.PI / 2; g.add(rim);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.add(ball(0.11, brassy('#e0b860'), x + Math.cos(a) * 2.62, G.h + 0.67, z + Math.sin(a) * 2.62, 8)); }
    fuse(g);
    const hm = glow('#ff7a4a', 1.2), heart = mesh(new THREE.TorusGeometry(0.75, 0.07, 8, 40), hm, x, G.h + 0.1, z); heart.rotation.x = Math.PI / 2; g.add(heart);
    const lamp = new THREE.PointLight('#ff8a50', 0, 15, 1.5); lamp.position.set(x, G.h + 2.2, z); g.add(lamp);
    // 胸の灯りは 5 秒で一息
    kit.anim.push((t) => { const b = Math.sin(t * TAU / 5); heart.scale.setScalar(1 + 0.05 * b); hm.emissiveIntensity = (1.2 + state.wake * 3) * (1 + 0.08 * b); lamp.intensity = (5 + state.wake * 11) * (1 + 0.08 * b); });
    return g;
  },

  check(c, i, kit) { // 中間点は色電球。通るとともる
    const g = new THREE.Group(), col = ['#ff6a4a', '#ffd23a', '#5ad06a', '#4ac0ff', '#d080ff'][i % 5], gm = glow(col, 0.1);
    for (const [a, b] of [[0.2, 0.2], [c.w - 0.2, 0.2]]) g.add(can(0.05, 0.07, 0.7, brassy(BRASS), c.x + a, c.h + 0.35, c.z + b, 8), can(0.15, 0.1, 0.14, brassy(BRASS), c.x + a, c.h + 0.7, c.z + b, 10), ball(0.2, gm, c.x + a, c.h + 0.88, c.z + b, 14));
    fuse(g);
    kit.anim.push((t, w) => { gm.emissiveIntensity = w.checkIndex >= i ? 2.4 + 0.3 * Math.sin(t * 5 + i) : 0.1; });
    return g;
  },

  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); [[0, '#7fb4e6'], [0.5, '#cfe4ee'], [0.75, '#ffe2bd'], [1, '#8fae6a']].forEach(([k, c]) => q.addColorStop(k, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },

  build(kit) {
    let thinned = false;
    kit.anim.push(() => { if (thinned) return; thinned = true; let root = kit.group; while (root.parent) root = root.parent; root.traverse((o) => { if (!o.isMesh || !o.castShadow) return; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const d = g.boundingBox.getSize(new THREE.Vector3()), tris = (g.index || g.attributes.position).count / 3;
      // 影の三角形を節約: 床の平たい物と、面の細かい小物は影を落とさない
      if ([o.material].flat().every((m) => m.userData.noCast) || (!o.isInstancedMesh && (d.y < 0.6 || (Math.max(d.x, d.y, d.z) <= 14 && tris > 3000))) || (o.isInstancedMesh && tris > 900 && d.x <= 3)) o.castShadow = false; }); });
    const { group, anim } = kit, r = rng(333), add = (...o) => group.add(...o);
    const back = { value: 0.5 }; let grown = false;
    anim.push(() => {
      back.value = 0.42 + state.dusk * 0.4;
      if (grown) return; grown = true;
      const list = growMoss(kit, rng(91)), im = new THREE.InstancedMesh(cushionGeo(), mossMat(back), list.length), o = new THREE.Object3D(), tint = new THREE.Color(), up = V(0, 1, 0);
      list.forEach((q, i) => { o.position.copy(q.c.p); o.quaternion.setFromUnitVectors(up, q.c.n); o.rotateY(q.a); o.scale.set(q.s, q.s * (0.8 + (i % 5) * 0.1), q.s * 0.85); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, tint.set(q.t)); });
      im.receiveShadow = true; im.userData.fx = true; group.add(im); 
    });
    const brass = brassy(BRASS), dark = iron(DARK);

    // 空。夕焼けと星は state.dusk と state.wake で変わる
    const dome = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { d: { value: 0 } },
      vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 p;uniform float d;void main(){float h=clamp(p.y/150.,0.,1.);vec3 day=mix(vec3(.78,.86,.9),vec3(.2,.45,.75),sqrt(h));vec3 eve=mix(mix(vec3(1.,.36,.1),vec3(.55,.16,.3),smoothstep(0.,.3,h)),vec3(.035,.045,.17),smoothstep(.2,.75,h));gl_FragColor=vec4(mix(day,eve,d),1.);\n#include <colorspace_fragment>\n}' }));
    dome.userData.fx = true; dome.frustumCulled = false; add(dome); anim.push(() => { dome.material.uniforms.d.value = state.dusk; });
    const stars = []; for (let i = 0; i < 260; i++) { const a = r() * TAU, e = 0.12 + r() * 1.1; stars.push({ p: [Math.cos(a) * Math.cos(e) * 340, Math.sin(e) * 340, Math.sin(a) * Math.cos(e) * 340], s: 0.35 + r() * r() * 1.1 }); }
    const sm = new THREE.MeshBasicMaterial({ color: '#fff4d0', transparent: true, opacity: 0 }), sky = many(new THREE.OctahedronGeometry(1), sm, stars); sky.userData.fx = true; add(sky);
    anim.push(() => { sm.opacity = ease(0.75, 1, state.dusk); sky.visible = sm.opacity > 0.01; });

    const soft = canvasTex(128, (g, s) => { const h = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); h.addColorStop(0, 'rgba(255,255,255,1)'); h.addColorStop(0.55, 'rgba(255,255,255,.7)'); h.addColorStop(1, 'rgba(255,255,255,0)'); g.clearRect(0, 0, s, s); g.fillStyle = h; g.fillRect(0, 0, s, s); });
    // 足もとの影: [x, z, 幅, 奥行, 向き, 高さ]
    const blobs = [], blob = (x, z, w, d, yaw = 0, y = 0.2) => blobs.push({ p: [x, y, z], r: [0, yaw, 0], sc: [w, 1, d] });
    const tuft = tuftGeo();

    // 野原
    // 場所は x+z で分かれる: 靴(朝)、ひざ(昼)、おなか(花)、胸(午後)、肩(夕方)
    const zone = [[-90, '#566a30', '#8c8440'], [-62, '#4e6434', '#86783a'], [-44, '#3e5c38', '#5a6e3a'], [-6, '#466832', '#66783a'], [8, '#66702c', '#988630'], [44, '#587438', '#848c42'], [70, '#38604e', '#5a7a64']].map(([k, a, b]) => [k, new THREE.Color(a), new THREE.Color(b)]);
    const c = new THREE.Color(), c2 = new THREE.Color();
    const groundAt = (x, z) => {
      const n = Math.sin(x * 0.21 + Math.sin(z * 0.13) * 2) * Math.sin(z * 0.17 + x * 0.05), at = x + z;
      let k = 0; while (k < zone.length - 2 && at > zone[k + 1][0]) k++;
      const f = ease(zone[k][0] + 3, zone[k + 1][0] - 3, at), q = Math.min(1, Math.abs(n) * 1.3 + r() * 0.2);
      c.copy(zone[k][1]).lerp(zone[k][2], q); c2.copy(zone[k + 1][1]).lerp(zone[k + 1][2], q); c.lerp(c2, f);
      return n;
    };
    const land = new THREE.PlaneGeometry(520, 520, 60, 60).rotateX(-Math.PI / 2), p = land.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), n = groundAt(x, z); col.push(c.r, c.g, c.b);
      p.setY(i, -0.05 + n * 0.25 * ease(3, 6, Math.abs(z - creek(x))));
    }
    land.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); land.computeVertexNormals();
    const soilMat = aged(new THREE.MeshStandardMaterial({ vertexColors: true }), 'ground', [0.3, 1, 0.45]);
    const terrain = new THREE.Mesh(land, soilMat); terrain.receiveShadow = true; add(terrain);
    const grass = [], heads = [], stems = [];
    for (let i = 0; i < 1350; i++) { const clump = i % 3, x = clump ? grass[grass.length - 1].p[0] + (r() - 0.5) * 1.3 : -34 + r() * 88, z = clump ? grass[grass.length - 1].p[2] + (r() - 0.5) * 1.3 : -30 + r() * 90; groundAt(x, z); if (Math.abs(z - creek(x)) < 2.6 && x > -13 && x < 59) { c.set('#6a6440'); } grass.push({ p: [x, -0.02, z], r: [0, r() * 6, 0], s: 0.55 + r() * 0.85, c: c.multiplyScalar(1.05 + r() * 0.8).getHex() }); }
    for (let k = 0; k < 38; k++) { const x = -28 + r() * 76, z = -20 + r() * 74, tone = ['#ece6d2', '#dcb23c', '#d8849a', '#9484c8', '#cc6248'][k % 5]; for (let i = 0; i < 9; i++) { const px = x + (r() - 0.5) * 4, pz = z + (r() - 0.5) * 4, h = 0.45 + r() * 0.55; heads.push({ p: [px, h, pz], s: 0.65 + r() * 0.5, c: tone }); stems.push({ p: [px, h / 2, pz], sc: [1, h, 1] }); } }
    const bladeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
    grass.forEach((q, i) => { if (i % 3 === 0 && q.p[0] + q.p[2] < 12) blob(q.p[0] + 0.9 * q.s, q.p[2] + 0.5 * q.s, 3.4 * q.s, 1.3 * q.s, -0.5); });
    add(many(tuft, bladeMat, grass), many(new THREE.ConeGeometry(0.2, 0.14, 6, 1, true).rotateX(Math.PI), flat('#ffffff', { side: THREE.DoubleSide }), heads), many(new THREE.CylinderGeometry(0.02, 0.03, 1, 3, 1, true), flat('#4c6c30'), stems));
    // 石
    const stones = [], stone = (x, z, s, y = 0) => stones.push({ p: [x, y + s * 0.25, z], r: [r() * 3, r() * 3, r() * 3], sc: [s, s * 0.62, s * (0.7 + r() * 0.5)], c: ['#9a938a', '#8a8070', '#a59a84'][stones.length % 3] });
    for (let i = 0; i < 90; i++) { const x = -11 + r() * 68, side = i % 2 ? 1 : -1; stone(x, creek(x) + side * (1.9 + r() * 0.9), 0.2 + r() * r() * 0.6); }
    for (const [cx, cz, n, w, d] of [[28, 44, 16, 9, 13], [39, 37, 10, 8, 8], [23, 27, 12, 8, 8], [2, 9, 26, 18, 18], [-10, -4, 16, 28, 14], [14, -2, 10, 14, 10], [-26, 7, 8, 8, 8]]) for (let i = 0; i < n; i++) { const a = r() * TAU; stone(cx + Math.cos(a) * w * (0.4 + r() * 0.25), cz + Math.sin(a) * d * (0.4 + r() * 0.25), 0.2 + r() * r() * 0.9); }
    add(many(new THREE.DodecahedronGeometry(1, 0), rock('#ffffff'), stones.filter((q) => q.sc[0] > 0.5), true), many(new THREE.DodecahedronGeometry(1, 0), rock('#ffffff'), stones.filter((q) => q.sc[0] <= 0.5)));

    // 木
    const trunks = [], crowns = [];
    for (let i = 0; i < 66; i++) { const q = r() * TAU, d = 48 + r() * 70, x = 8 + Math.cos(q) * d, z = 10 + Math.sin(q) * d, s = 1 + r() * 1.5; if (x + z < -35 || x + z > 60) continue; trunks.push({ p: [x, s, z], s, c: '#6a4c34' }); crowns.push({ p: [x, s * 2.75, z], r: [0, r() * 6, 0], s: s * 1.55, c: ['#4a6c36', '#64803a', '#3c6446', '#7a8438'][i % 4] }); if (i % 2) crowns.push({ p: [x + s * 1.1, s * 2.1, z + s * 0.5], r: [0, r() * 6, 0], s: s * 0.95, c: ['#56783a', '#4a6c40'][i % 4 >> 1] }); blob(x, z, s * 4.4, s * 4.4); }
    add(many(new THREE.CylinderGeometry(0.2, 0.42, 2, 7), wood('#ffffff'), trunks), many(crownGeo(80), leaf('#ffffff'), crowns));

    // 町。胸の向こうの丘にあり、夕方に窓がともる
    const walls = [], roofs = [], panes = [], woods = [], HILLS = [[-74, -40, 20, 15], [-44, -72, 22, 17], [-70, -70, 26, 12], [-96, -18, 24, 11], [-20, -98, 24, 12]];
    const home = houseParts(1.9, 1.45, 1.7);
    // 畑のつぎはぎ: 境目は生け垣、区画ごとに向きの違ううね
    const fieldMat = new THREE.MeshStandardMaterial({ roughness: 0.95, map: canvasTex(1024, (g, s) => {
      const q = rng(91), tones = ['#5f7c3a', '#86923f', '#b29a48', '#4c6e38', '#9a7440', '#6e8a4a'], cols = 14, rows = 4, pt = [];
      for (let j = 0; j <= rows; j++) { pt.push([]); for (let i = 0; i <= cols; i++) pt[j].push([(i + (i % cols ? (q() - 0.5) * 0.6 : 0)) * s / cols, (j + (j && j < rows ? (q() - 0.5) * 0.6 : 0)) * s / rows]); }
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const c4 = [pt[j][i], pt[j][i + 1], pt[j + 1][i + 1], pt[j + 1][i]], path = () => { g.beginPath(); c4.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
        g.save(); path(); g.fillStyle = tones[q() * 6 | 0]; g.fill(); g.clip(); g.translate(c4[0][0], c4[0][1]); g.rotate(q() * 3.1);
        for (let k = -400; k < 400; k += 13) { g.fillStyle = k % 2 ? 'rgba(40,30,10,.13)' : 'rgba(255,240,180,.09)'; g.fillRect(-500, k, 1000, 5); }
        g.restore(); path(); g.lineWidth = 8; g.strokeStyle = '#2e4a26'; g.stroke();
      }
      for (let i = 0; i < 5000; i++) { g.fillStyle = q() < 0.5 ? 'rgba(20,40,10,.22)' : 'rgba(240,235,170,.16)'; g.fillRect(q() * s, q() * s, 4, 4); }
    }) });
    HILLS.forEach(([hx, hz, hr, hh], n) => {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, TAU, 0, Math.PI / 2), fieldMat); hill.position.set(hx, 0, hz); hill.scale.set(hr, hh, hr); hill.rotation.y = n * 1.3; hill.receiveShadow = true; add(hill);
      for (let i = 0; i < 18; i++) {
        const q = 0.78 + (r() - 0.5) * 2.6, d = r() * 0.7, x = hx + Math.cos(q) * d * hr, z = hz + Math.sin(q) * d * hr, y = hh * Math.sqrt(1 - d * d) - 0.3, yaw = (r() - 0.5) * 1.6 + 0.4, s = 0.85 + r() * 0.4;
        walls.push({ p: [x, y, z], r: [0, yaw, 0], s, c: ['#d9c9a6', '#cfa78a', '#adc0c2', '#d8b86c', '#c8beb0'][i % 5] }); roofs.push({ p: [x, y, z], r: [0, yaw, 0], s, c: i % 3 ? ['#9c4436', '#8a5038'][i % 2] : '#46606e' });
        for (const [px, py, pz, turn] of home.panes) if ((i + n + (turn ? 1 : 0)) % 5) { const o = V(px, py, pz).multiplyScalar(s).applyAxisAngle(UP, yaw); panes.push({ p: [x + o.x, y + o.y, z + o.z], r: [0, turn + yaw, 0], s }); }
      }
      for (let i = 0; i < 34; i++) { const q = -0.7 + r() * 2.9, d = 0.35 + r() * 0.62, k = 0.6 + r() * 0.7; woods.push({ p: [hx + Math.cos(q) * d * hr, hh * Math.sqrt(1 - d * d) + k * 0.6, hz + Math.sin(q) * d * hr], r: [0, r() * 6, 0], s: k, c: ['#345832', '#44643a', '#5a7038'][i % 3] }); }
    });
    add(many(crownGeo(12, 0), leaf('#ffffff'), woods));
    const lit = glow('#ffc24a', 0); lit.color.set('#46606a');
    const ridges = [[150, 15, '#4a7050', 0.3], [215, 30, '#54788a', 0.55]].map(([d, h, tone, mix], n) => {
      const q = rng(31 + n), N = 600, R = 3, pos = [], col = [], idx = [], haze = { value: new THREE.Color() };
      for (let i = 0; i <= N; i++) {
        const a = i / N * TAU, top = h * (0.62 + 0.26 * Math.sin(a * 11 + n * 2) + 0.14 * Math.sin(a * 23 + 1) + 0.07 * Math.sin(a * 53)) + (i % 2 ? 0 : (1.1 - n * 0.5) * (0.4 + q()));
        for (let j = 0; j <= R; j++) { const v = j / R, rr = d + v * 14; pos.push(8 + Math.cos(a) * rr, top * v, 10 + Math.sin(a) * rr); const k = 0.78 + 0.34 * v + 0.16 * Math.sin(a * 37 + v * 7) * Math.sin(a * 17 - v * 11) + (q() - 0.5) * 0.14; col.push(k, k, k); }
        if (i < N) for (let j = 0; j < R; j++) { const b = i * (R + 1) + j, c2 = b + R + 1; idx.push(b, c2, b + 1, c2, c2 + 1, b + 1); }
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const m = new THREE.MeshBasicMaterial({ fog: false, vertexColors: true, side: THREE.DoubleSide });
      m.onBeforeCompile = (sh) => { sh.uniforms.uHaze = haze; sh.vertexShader = 'varying float vH;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;'); sh.fragmentShader = 'varying float vH;\nuniform vec3 uHaze;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uHaze, .85 * (1. - smoothstep(0., ${(h * 0.75).toFixed(1)}, vH)));`); };
      m.customProgramCacheKey = () => 'ridge' + n;
      add(new THREE.Mesh(geo, m));
      return { m, tone: new THREE.Color(tone), mix, haze };
    });
    anim.push(() => { for (const q of ridges) { q.m.color.copy(q.tone).multiplyScalar(1 - 0.6 * state.dusk).lerp(state.haze, q.mix); q.haze.value.copy(state.haze); } });
    for (const [geo, m, list] of [[home.walls, rock('#ffffff'), walls], [home.roof, wood('#ffffff'), roofs]]) add(many(geo.clone(), m, list));
    add(many(new THREE.PlaneGeometry(...home.pane), lit, panes));
    anim.push(() => { lit.emissiveIntensity = ease(0.45, 1, state.dusk) * 3.2; });

    // ロボットの体。足先(手前)から胸(奥)へ
    const body = [], rivet = (x, y, z, nx, ny, nz, s = 0.16) => body.push([V(x, y, z), V(nx, ny, nz).normalize(), s]);
    const boot = (x, y, z, sx, sy, sz, yaw, m) => {
      const g = new THREE.Group(), up = ball(1, m, 0, 0, 0, 32), sole = can(1.06, 1.1, 0.35, dark, 0, -0.55, 0, 40); up.scale.set(1, 0.92, 1); g.add(up, sole); g.position.set(x, y, z); g.scale.set(sx, sy, sz); g.rotation.y = yaw; add(g); g.updateMatrixWorld();
      // 靴の帯・びょう・底の刻み(ゆがまないように、拡大した先の座標で置く)
      const at = (a, h, out = 1) => V(Math.cos(a) * out, h, Math.sin(a) * out).applyMatrix4(g.matrixWorld), nrm = (a, h) => V(Math.cos(a) / sx, h / sy, Math.sin(a) / sz).normalize().applyAxisAngle(UP, yaw);
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; body.push([at(a, -0.37, 1.1), nrm(a, 0), 0.15]); const q = at(a, -0.62, 1.09), t = slab(0.3, sy * 0.2, 0.5, iron('#2e2628'), q.x, q.y, q.z, 0.05); t.rotation.y = -a + yaw; add(t); }
      for (const [h, col] of [[-0.3, brass], [0.45, iron(CREAM)]]) { const rr = Math.sqrt(1 - (h / 0.92) ** 2) * 1.005, curve = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => at(i / 40 * TAU, h, rr)), true); add(mesh(new THREE.TubeGeometry(curve, 80, 0.16, 6, true), col)); if (h > 0) for (let i = 0; i < 20; i++) body.push([at(i / 20 * TAU, h + 0.09, Math.sqrt(1 - ((h + 0.09) / 0.92) ** 2) * 1.02), nrm(i / 20 * TAU, h), 0.12]); }
      return g;
    };
    boot(28, 1.3, 43.4, 3.5, 2, 5.4, 0, iron(RED)); boot(28, 2.2, 39, 2.3, 2, 2.6, 0, iron(CREAM));
    const other = boot(38.5, 3.2, 38, 3.4, 4.6, 3.4, -0.4, iron(RED)); add(tube([37.5, 2.4, 35], [31, 2, 22], 2, iron(SKY), 5, brass));
    blob(28, 43.4, 11, 15); blob(38.5, 38, 10, 10); blob(27, 33, 8, 14); blob(24, 27, 10, 9); blob(34, 28, 8, 17, -0.45); blob(16, 17, 7, 12); blob(12, 10, 14, 8, 0.6); blob(2, 9, 21, 21); blob(-10, -3.5, 33, 19); blob(-24, -12, 17, 17); blob(-26, -20, 27, 25);
    add(tube([28, 2.6, 37], [28, 4.2, 28.6], 1.9, iron(SKY), 5, brass), tube([28, 4, 28], [21, 3.4, 27], 1.7, iron(RED), 3, brass));
    add(ball(2.8, iron(CREAM), 23, 2.6, 27, 36), tube([18, 3.6, 26], [18, 4.2, 19], 1.9, iron(RED), 3, brass), tube([19, 4, 18], [11, 7, 10], 2.6, iron(RED), 4, brass));
    add(can(2.2, 2.6, 6.4, iron(SKY), 18, 8.1, 11.6), can(2.7, 2.4, 0.5, iron(CREAM), 18, 11.4, 11.6));
    // おなか。丸い胴に継ぎ当てと点検窓と大きなゼンマイ
    add(can(6.2, 7.4, 11, iron(CREAM), 1.5, 8.8, 8.4, 48));
    const bellyR = (y) => 7.4 - (y - 3.3) / 11 * 1.2;
    for (const y of [4, 9, 14.2]) { const t = torus(bellyR(y) + 0.1, 0.28, brass, 1.5, y, 8.4); t.rotation.x = Math.PI / 2; add(t); for (const dy of [-0.62, 0.62]) if (y + dy < 14.3 && y + dy > 3.4) ringAt(body, 1.5, y + dy, 8.4, bellyR(y + dy), 36, 0.17); }
    for (const [a, y0, h, da, tone] of [[0.15, 4.8, 3.4, 0.5, RED], [1.25, 9.8, 3.4, 0.42, SKY], [-0.8, 10, 3, 0.55, '#8a8478'], [2.3, 5, 3, 0.4, SKY]]) {
      add(mesh(new THREE.CylinderGeometry(bellyR(y0 + h / 2) + 0.14, bellyR(y0 - h / 2) + 0.14, h, 8, 1, true, a, da), iron(tone), 1.5, y0, 8.4));
      for (const q of [a + 0.04, a + da - 0.04]) for (let y = y0 - h / 2 + 0.3; y < y0 + h / 2; y += 0.7) { const rr = bellyR(y) + 0.16; rivet(1.5 + Math.sin(q) * rr, y, 8.4 + Math.cos(q) * rr, Math.sin(q), 0, Math.cos(q), 0.13); }
    }
    const coil = new THREE.CatmullRomCurve3(Array.from({ length: 90 }, (_, i) => { const q = i / 89 * TAU * 3.2, d = 0.4 + i / 89 * 3; return V(Math.cos(q) * d, Math.sin(q) * d, 0); }));
    const spring = new THREE.Group(), face = Math.PI / 4; spring.add(mesh(new THREE.TubeGeometry(coil, 130, 0.2, 6), brass), can(3.9, 3.9, 0.3, iron('#2c2426'), 0, 0, -0.35, 40)); spring.children[1].rotation.x = Math.PI / 2;
    const port = new THREE.Group(); port.position.set(1.5 + Math.sin(face) * 6.9, 9, 8.4 + Math.cos(face) * 6.9); port.rotation.y = face; port.add(spring, torus(3.95, 0.3, iron(RED), 0, 0, 0)); add(port); port.updateMatrixWorld();
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, q = V(Math.cos(a) * 3.95, Math.sin(a) * 3.95, 0.3).applyMatrix4(port.matrixWorld); rivet(q.x, q.y, q.z, Math.sin(face), 0, Math.cos(face), 0.15); }
    anim.push((t, w) => { spring.rotation.z = w.checkIndex >= 4 ? -t * 0.9 : -0.02 * Math.sin(t); });
    // 胸と肩
    add(slab(24, 12, 11.6, iron(RED), -10, 10.6, -4.6, 2.4), slab(20, 2, 9.4, iron(CREAM), -10, 16.4, -4.2, 0.8), slab(12, 5, 8, iron(SKY), -5, 5, 2, 1.4));
    for (let i = 0; i < 9; i++) { const x = -20 + i * 2.5; add(ball(0.34, brass, x, 15, 1.35, 12), ball(0.34, brass, x, 6.4, 1.35, 12)); }
    // 胸の板。正面(z=1.2)と右の脇(x=2)
    const plate = (x, y, w, h, tone, side) => {
      const g = side ? slab(0.3, h, w, iron(tone), 2.02, y, x, 0.12) : slab(w, h, 0.3, iron(tone), x, y, 1.22, 0.12); add(g);
      for (let i = 0; i <= Math.round(w / 0.9); i++) for (const dy of [-h / 2 + 0.28, h / 2 - 0.28]) { const u = x - w / 2 + 0.28 + i * (w - 0.56) / Math.round(w / 0.9); if (side) rivet(2.18, y + dy, u, 1, 0, 0, 0.13); else rivet(u, y + dy, 1.37, 0, 0, 1, 0.13); }
    };
    plate(-19.6, 9.2, 3, 7, '#8e382e'); plate(-2.6, 10, 5, 7.6, CREAM); plate(-12, 14, 12, 1.2, '#8e382e'); plate(-6.6, 10.5, 9, 9, '#426672', true); plate(1, 7, 4, 3, CREAM, true);
    add(slab(3.4, 5.6, 0.25, iron('#c2ac84'), -2.6, 10, 1.42, 0.1));
    for (const y of [8.2, 11.8]) { add(slab(1.1, 0.5, 0.2, brass, -4.3, y, 1.58, 0.06), can(0.2, 0.2, 0.7, brass, -4.75, y, 1.6, 10)); }
    const grip = torus(0.55, 0.13, brass, -1.6, 10, 1.66); add(grip, can(0.16, 0.16, 0.5, brass, -1.6, 10.55, 1.6, 8).rotateX(Math.PI / 2));
    add(slab(5.4, 2.6, 0.2, brass, -12, 7.9, 1.25, 0.08), slab(4.8, 2.1, 0.2, iron('#241e20'), -12, 7.9, 1.32, 0.08));
    for (let i = 0; i < 6; i++) { const s = slab(4.6, 0.2, 0.34, iron('#6c6660'), -12, 7.05 + i * 0.34, 1.45, 0.05); s.rotation.x = 0.5; add(s); }
    for (let x = -21; x <= 1; x += 1.1) { rivet(x, 5.5, 1.22, 0, 0, 1); rivet(x, 15.9, 1.22, 0, 0, 1); }
    for (let y = 6.4; y < 15.5; y += 1.1) { rivet(-21.1, y, 1.22, 0, 0, 1); rivet(1.1, y, 1.22, 0, 0, 1); }
    // 胸の天板の継ぎ目、ふた、管
    for (const x of [-15.6, -10, -4.4]) add(slab(0.14, 0.06, 8.8, iron('#4a3a34'), x, 17.41, -4.2, 0.02));
    add(slab(19.2, 0.06, 0.14, iron('#4a3a34'), -10, 17.41, -4.2, 0.02));
    for (let x = -19.2; x <= -0.6; x += 1.15) { rivet(x, 17.4, -0.1, 0, 1, 0); rivet(x, 17.4, -8.3, 0, 1, 0); }
    for (let z = -7.2; z < -0.5; z += 1.15) { rivet(-19.3, 17.4, z, 0, 1, 0); rivet(-0.7, 17.4, z, 0, 1, 0); }
    for (const [x, z] of [[-17.6, -6.2], [-2.4, -6.4]]) { add(can(1.05, 1.15, 0.35, brass, x, 17.55, z, 28), can(0.55, 0.55, 0.3, iron(RED), x, 17.8, z, 18)); ringAt(body, x, 17.74, z, 0.8, 8, 0.1); }
    for (const pts of [[[2.2, 13, -8], [3.4, 13, -5], [3.4, 6, -2], [2.4, 4.6, 0]], [[-21, 4.4, 1.8], [-15, 3.4, 2.6], [-9, 4.2, 2], [-4, 3, 6]]]) { const curve = new THREE.CatmullRomCurve3(pts.map((q) => V(...q))); add(mesh(new THREE.TubeGeometry(curve, 40, 0.42, 10), brass)); for (const t of [0.06, 0.5, 0.94]) { const q = curve.getPoint(t), f = torus(0.48, 0.14, iron(DARK), q.x, q.y, q.z); f.quaternion.setFromUnitVectors(V(0, 0, 1), curve.getTangent(t)); add(f); } }
    const dial = []; [-17, -12, -7].forEach((x, i) => { const gm = glow(['#e0b030', '#48a858', '#3a98d0'][i], 0.1); dial.push(gm); add(ball(1.15, gm, x, 11, 1.2, 24), torus(1.3, 0.22, brass, x, 11, 1.35), torus(1.68, 0.12, iron('#5a4a40'), x, 11, 1.24)); for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + 0.5; rivet(x + Math.cos(a) * 1.68, 11 + Math.sin(a) * 1.68, 1.36, 0, 0, 1, 0.14); } });
    anim.push((t, w) => { dial.forEach((m, i) => { m.emissiveIntensity = w.checkIndex >= 5 + i ? 1.8 + 0.3 * Math.sin(t * 3 + i) : 0.1; }); });
    for (const [x, y, z, k] of [[2.5, 13.4, -5, 3.4], [-28, 13.4, -12, 2.8]]) {
      add(ball(k, iron(SKY), x, y, z, 32));
      const band = torus(k * 1.01, 0.2, brass, x, y, z), cap = can(k * 0.34, k * 0.42, 0.5, iron(RED), x, y + k * 0.96, z, 20), hoop = torus(k * 0.62, 0.14, iron(CREAM), x + k * 0.8 * 0.707, y, z + k * 0.8 * 0.707);
      band.rotation.x = Math.PI / 2; hoop.rotation.y = Math.PI / 4; add(band, cap, hoop, ball(0.5, brass, x + k * 0.707, y, z + k * 0.707, 12));
      for (const dy of [-0.45, 0.45]) ringAt(body, x, y + dy, z, Math.sqrt(k * k - dy * dy), 24, 0.13);
    }
    // 胸の丸い窓の胴と、頭を受ける肩の丸み
    add(can(3, 3.6, 9, iron(CREAM), -19, 14.4, -12.8, 40));
    for (const [rr, y] of [[3.05, 18.6], [3.35, 15]]) { const t = torus(rr, 0.26, brass, -19, y, -12.8); t.rotation.x = Math.PI / 2; add(t); ringAt(body, -19, y - 0.6, -12.8, rr + 0.02, 22, 0.14); }
    const yoke = ball(1, iron(RED), -26, 9, -20, 48); yoke.scale.set(10, 8.6, 10); const ruff = torus(5.2, 0.8, iron(CREAM), -27, 16.8, -22); ruff.rotation.x = Math.PI / 2; add(yoke, ruff);
    for (const h of [-0.15, 0.35, 0.68]) ringAt(body, -26, 9 + h * 8.6, -20, Math.sqrt(1 - h * h) * 10, 44, 0.2);
    ringAt(body, -27, 17.55, -22, 5.2, 26, 0.2);
    add(rivetsOn(body));

    // 左腕。手のひらを下から支えて持ち上げる
    const fore = can(0.85, 1.15, 1, iron(SKY), 0, 0, 0), upper = tube([3, 13, 13], [10.5, 3.4, 17.5], 1.4, iron(RED), 4, brass), elbow = ball(1.6, iron(CREAM), 10.5, 3.4, 17.5), wrist = ball(0.9, iron(RED), 0, 0, 0);
    add(fore, upper, elbow, wrist);
    anim.push((t, w) => { const m = w.movers.find((q) => q.skin === 'palm'); wrist.position.set(m.px, m.py - 0.95, m.pz + 0.4); aim(fore, [10.5, 3.4, 17.5], [wrist.position.x, wrist.position.y, wrist.position.z]); });

    // 右腕。目が覚めると持ち上がって町へ手をふる
    const arm = new THREE.Group(), lower = new THREE.Group(), hand = new THREE.Group();
    arm.position.set(-28, 13.4, -12); arm.rotation.order = 'YXZ'; arm.add(tube([0, 0, 0], [0, 8, 0], 1.5, iron(RED), 3, brass), lower);
    lower.position.y = 8; lower.add(ball(1.8, iron(CREAM), 0, 0, 0), tube([0, 0, 0], [0, 7, 0], 1.3, iron(SKY), 3, brass), hand);
    hand.position.y = 7; hand.add(slab(3, 2.6, 1, iron(CREAM), 0, 1.2, 0, 0.4)); for (let i = 0; i < 4; i++) hand.add(slab(0.55, 1.7, 0.7, iron(CREAM), -1.05 + i * 0.7, 3.2, 0, 0.26));
    add(arm); fuse(hand); fuse(lower, hand); fuse(arm, lower);
    anim.push((t) => { const k = ease(0.25, 1, state.wake); arm.rotation.set(0, Math.PI / 4, 2.5 - 2.05 * k); lower.rotation.z = -0.4 - 0.3 * k + Math.sin(t * 3.4) * 0.42 * k; hand.rotation.z = Math.sin(t * 3.4 - 0.6) * 0.3 * k; });

    // 頭。やかん頭に、あごとほおのふくらみ、まぶた、継ぎ目の板
    const head = new THREE.Group(), AX = V(6.6, 5.64, 5.88);
    const bumps = [[0.62, -0.36, 0.7, 0.085, 0.27], [-0.62, -0.36, 0.7, 0.085, 0.27], [0, -0.78, 0.62, 0.1, 0.3], [0.4, 0.46, 0.8, 0.05, 0.19], [-0.4, 0.46, 0.8, 0.06, 0.2], [0, -0.32, 0.95, -0.02, 0.16]].map(([x, y, z, k, s]) => [V(x, y, z).normalize(), k, s]);
    const swell = (d) => bumps.reduce((a, [q, k, s]) => a + k * Math.exp(-d.distanceToSquared(q) / (s * s)), 1);
    // 顔の正面の (x, y) にある表面の点と向き。off は表面から浮かせる量
    const surf = (x, y, off = 0) => {
      let k = 1; const d = V(0, 0, 0);
      for (let i = 0; i < 6; i++) { const a = x / (AX.x * k), b = y / (AX.y * k); d.set(a, b, Math.sqrt(Math.max(0.02, 1 - a * a - b * b))).normalize(); k = swell(d); }
      const n = V(d.x / AX.x, d.y / AX.y, d.z / AX.z).normalize();
      return { p: d.multiply(AX).multiplyScalar(k).addScaledVector(n, off), n };
    };
    const skullGeo = new THREE.SphereGeometry(1, 56, 40), sp = skullGeo.attributes.position, sv = V(0, 0, 0);
    for (let i = 0; i < sp.count; i++) { sv.fromBufferAttribute(sp, i); const k = swell(sv); sp.setXYZ(i, sv.x * AX.x * k, sv.y * AX.y * k, sv.z * AX.z * k); }
    skullGeo.computeVertexNormals(); head.add(mesh(skullGeo, iron(CREAM)));
    const face$ = [], stud = (x, y, s = 0.15, off = 0.02) => { const q = surf(x, y, off); face$.push([q.p, q.n, s]); };
    // 表面をなぞる管
    const line = (pts, r0, m, off = 0, sides = 8) => { const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => surf(x, y, off).p)); head.add(mesh(new THREE.TubeGeometry(curve, Math.max(24, pts.length * 8), r0, sides), m)); return curve; };
    const seam = (pts, studs = 0) => { line(pts, 0.07, iron('#3c2e28'), 0.01, 5); if (studs) { const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0))); for (let i = 0; i <= studs; i++) { const q = curve.getPoint(i / studs), t = curve.getTangent(i / studs); stud(q.x - t.y * 0.34, q.y + t.x * 0.34, 0.13); } } };
    const mouthY = (x) => -3.55 + x * x * 0.15, span = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, f(x)]; });
    // あごの板、ひたいの合わせ目、こめかみ
    seam(span(-5.4, 5.4, 16, (x) => -5 + x * x * 0.14), 18);
    seam([[0.1, 2.2], [0.15, 3.3], [0.2, 4.2]]); seam(span(-4.6, 4.6, 14, (x) => 3.35 - x * x * 0.055), 14);
    for (const s of [-1, 1]) seam([[s * 4.3, 2.3], [s * 5.2, 0.8], [s * 5.5, -1.2]], 5);
    // 鼻は小さなびょう 1 つ
    { const q = surf(0.15, -1.55, 0.05), tip = ball(0.3, brass, q.p.x, q.p.y, q.p.z, 18); head.add(tip); }
    // 口は鉄板に入った細い溝の、小さく閉じたほほえみ
    const smile = (x) => -3.55 + x * x * 0.25;
    // 起きると少し広く浅い弧になり、端は細く丸く消える(寝顔の形からモーフする)
    const happy = (x) => -3.6 + x * x * 0.17;
    const mouth = [[1.7, smile, 2.05, happy, 0.15, flat('#4a2e24'), 0.02, 10], [1.6, (x) => smile(x) - 0.2, 1.9, (x) => happy(x) - 0.2, 0.055, iron('#f4ead2'), 0.03, 6]].map(([w0, f0, w1, f1, rad, m, off, sides]) => {
      line(span(-w0, w0, 18, f0), rad, m, off, sides);
      const o = head.children[head.children.length - 1], g = o.geometry, curve = new THREE.CatmullRomCurve3(span(-w1, w1, 18, f1).map(([x, y]) => surf(x, y, off).p)), N = g.parameters.tubularSegments;
      const to = new THREE.TubeGeometry(curve, N, rad * 1.15, sides), q = to.attributes.position, v = V(0, 0, 0);
      for (let i = 0; i <= N; i++) { const c = curve.getPointAt(i / N), k = Math.max(0.15, Math.sqrt(1 - Math.abs(2 * i / N - 1) ** 6)); for (let j = 0; j <= sides; j++) { const n = i * (sides + 1) + j; v.fromBufferAttribute(q, n).sub(c).multiplyScalar(k).add(c); q.setXYZ(n, v.x, v.y, v.z); } }
      g.morphAttributes.position = [q]; g.morphAttributes.normal = [to.attributes.normal]; o.updateMorphTargets();
      return o;
    });

    const lid = mesh(new THREE.SphereGeometry(4.45, 48, 16, 0, TAU, 0, Math.PI / 2.3), iron(RED), 0, 2.9, 0); head.add(lid);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, rib = mesh(new THREE.TorusGeometry(4.47, 0.07, 5, 20, Math.PI / 2.5), iron('#6c2a22'), 0, 2.9, 0); rib.rotation.set(0, a, Math.PI / 2 - Math.PI / 2.5); head.add(rib); }
    const brim = torus(4.37, 0.2, brass, 0, 4.83, 0); brim.scale.set(0.72, 0.72, 1); brim.rotation.x = Math.PI / 2; brim.position.y = 6.45; const hem = torus(4.3, 0.34, brass, 0, 4.15, 0); hem.rotation.x = Math.PI / 2; head.add(brim, hem);
    ringAt(face$, 0, 4.62, 0, 4.32, 30, 0.17);
    head.add(ball(0.9, brass, 0, 7.55, 0, 28), can(0.55, 0.8, 0.35, brass, 0, 7.2, 0, 20));
    const spout = can(0.5, 1.1, 3.4, iron(RED), -6.8, -0.6, 1); spout.rotation.z = 0.9; head.add(spout, torus(0.55, 0.16, brass, -8.08, 0.45, 1).rotateY(Math.PI / 2).rotateX(0.9));
    for (const s of [-1, 1]) { const ear = can(1.75, 1.95, 0.7, iron(s < 0 ? RED : SKY), s * 6.55, -0.4, -0.4, 32); ear.rotation.z = -s * Math.PI / 2; const hoop = torus(1.3, 0.18, brass, s * 6.95, -0.4, -0.4); hoop.rotation.y = Math.PI / 2; head.add(ear, hoop); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; face$.push([V(s * 6.9, -0.4 + Math.cos(a) * 1.63, -0.4 + Math.sin(a) * 1.63), V(s, 0, 0), 0.14]); } }
    const key = new THREE.Group(); key.position.set(7.4, -0.4, -0.4); const bow = torus(1.3, 0.34, brass, 2, 0, 0); key.add(can(0.3, 0.3, 2.2, brass, 0.5, 0, 0, 12), bow); key.children[0].rotation.z = Math.PI / 2; head.add(key);
    for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; if (Math.cos(a - Math.PI / 2) < 0.55) face$.push([V(Math.cos(a) * 6.45, -1.6, Math.sin(a) * 5.75), V(Math.cos(a) / 6.6, -0.05, Math.sin(a) / 5.9).normalize(), 0.17]); }

    // 目のこはくの玉: 中心に縁のぼけた茶の瞳
    const iris = canvasTex(256, (g, s) => { const h = g.createLinearGradient(0, 0, 0, s); for (const [k, v] of [[0, '#6a3410'], [0.17, '#864818'], [0.23, '#f0bc68'], [0.3, '#ffdc94'], [0.38, '#f6b450'], [0.5, '#c07828'], [1, '#c07828']]) h.addColorStop(k, v); g.fillStyle = h; g.fillRect(0, 0, s, s); });
    const halo = [], eyeLights = [];
    const eyes = [[-2.3, 0.7, 1.65], [2.5, 0.3, 1.1]].map(([x, y, s]) => {
      const gm = new THREE.MeshStandardMaterial({ map: iris, emissiveMap: iris, emissive: lin('#ffffff'), emissiveIntensity: 0, roughness: 0.08, color: '#c8a880' });
      const e = new THREE.Group(); e.position.copy(surf(x, y, 0).p); e.position.z += 0.05;
      const amber = new THREE.SphereGeometry(s * 0.86, 32, 20, 0, TAU, 0, Math.PI / 2); amber.rotateX(Math.PI / 2);
      // 瞳は手前の玉のほう(正面のやや下、両目を少し内へ)
      const gaze = V(x < 0 ? 0.06 : -0.06, -0.24, 0.97).normalize(), ap = amber.attributes.position, au = amber.attributes.uv, av = V(0, 0, 0);
      for (let i = 0; i < ap.count; i++) au.setY(i, Math.max(0, 1 - av.fromBufferAttribute(ap, i).normalize().angleTo(gaze) / (Math.PI / 2)));
      amber.scale(1, 1, 0.75);
      e.add(mesh(amber, gm, 0, 0, 0));
      // 起きると目は少し大きくなって前へ出る。小さいほうを多く
      const grow = s < 1.3 ? 1.2 : 1.05, z0 = e.position.z;
      // 輪は頭の丸みに乗せて、鼻の側もうもれないようにする
      const rim = new THREE.TorusGeometry(s * 1.08, s * 0.13, 6, 36), rp = rim.attributes.position;
      for (let i = 0; i < rp.count; i++) rp.setZ(i, rp.getZ(i) + Math.max(0, (surf(x + rp.getX(i) * grow, y + rp.getY(i) * grow, 0).p.z - z0) / grow + 0.08));
      rim.computeVertexNormals();
      // 目のわく: 真ちゅうの二重の輪とねじ
      e.add(mesh(rim, brass, 0, 0, 0.02), can(s * 1.24, s * 1.36, 0.5, iron('#8ea6a8'), 0, 0, -0.55, 40).rotateX(Math.PI / 2));
      const spark = new THREE.Group(), gx = gaze.x * s * 0.86 - s * 0.2, gy = gaze.y * s * 0.86 + s * 0.22, shineDot = ball(s * 0.17, glow('#ffffff', 1.8), gx, gy, 0.75 * Math.sqrt((s * 0.86) ** 2 - gx * gx - gy * gy) + 0.02); shineDot.scale.z = 0.4; spark.add(shineDot); e.add(spark);
      // まぶた: 目の丸みに沿う覆い。開くと上は少し下がった弧、下は笑う弧で止まる
      const R = s * 0.95, COLS = 28, lidGeo = (rows) => { const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((COLS + 1) * (rows + 1) * 3), 3)); for (let j = 0; j < rows; j++) for (let i = 0; i < COLS; i++) { const a = j * (COLS + 1) + i, b = a + COLS + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } g.setIndex(ix); return g; };
      const skin = flat('#e4d8bc', { roughness: 0.45, metalness: 0.12 }), upGeo = lidGeo(10), lowGeo = lidGeo(10), lashGeo = lidGeo(1), creaseGeo = lidGeo(1);
      const dome = (x, y, out) => 0.86 * Math.sqrt(Math.max(0, R * R - x * x - y * y)) + out;
      const fill = (g, rows, from, to, out) => { const q = g.attributes.position; for (let i = 0; i <= COLS; i++) { const x = -Math.cos(i / COLS * Math.PI) * R * 0.999, half = Math.sqrt(R * R - x * x), clamp = (v) => Math.max(-half, Math.min(half, v)), a = clamp(from(x / R, half)), b = clamp(to(x / R, half)); for (let j = 0; j <= rows; j++) { const y = a + (b - a) * j / rows; q.setXYZ(j * (COLS + 1) + i, x, y, dome(x, y, out)); } } q.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); };
      let was = -1;
      const lids = (o) => {
        if (Math.abs(o - was) < 0.002) return; was = o;
        const mix = (a, b) => a + (b - a) * o, up = (u) => R * (mix(-0.42, 0.62) + mix(0.34, -0.22) * u * u), low = (u) => R * (mix(-0.42, -0.64) + mix(0.34, -0.26) * u * u);
        e.scale.setScalar(mix(1, grow)); e.position.z = z0 + 0.3 * o;
        fill(upGeo, 10, up, (u, h) => h, 0.07);
        fill(lowGeo, 10, (u, h) => -h, (u) => Math.min(low(u), up(u)), 0.06);
        fill(lashGeo, 1, (u) => up(u) - s * 0.035, (u) => up(u) + s * mix(0.075, 0.035) * (1 - u * u * 0.6), 0.11);
        fill(creaseGeo, 1, (u) => low(u) - s * 0.035, (u) => low(u) + s * 0.015, 0.1);
      };
      lids(0);
      const lash = flat('#4a2e22', { roughness: 0.6 });
      for (const [g, m] of [[upGeo, skin], [lowGeo, skin], [lashGeo, lash], [creaseGeo, flat('#a8886a')]]) { const q = new THREE.Mesh(g, m); q.frustumCulled = false; e.add(q); }
      const lidParts = e.children.slice(-4); e.traverse((o) => { o.castShadow = false; }); head.add(e);
      const h = new THREE.Mesh(new THREE.PlaneGeometry(s * 6, s * 6), new THREE.MeshBasicMaterial({ map: soft, color: '#ff9a20', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      h.position.set(e.position.x, e.position.y, e.position.z + s * 1.15); h.userData.fx = true; head.add(h); halo.push(h);
      const L = new THREE.PointLight('#ffc478', 0, 17, 1.4); L.position.set(e.position.x * 1.15, e.position.y - 2.6, e.position.z + 4.2); head.add(L); eyeLights.push(L);
      return { gm, lids, lidParts, spark, s, e };
    });
    // 首はじゃばら。長さは aim が伸び縮みさせる
    const neck = new THREE.Group(), fold = []; for (let i = 0; i <= 18; i++) fold.push(new THREE.Vector2((i % 2 ? 3.35 : 2.55) + (1 - i / 18) * 0.4, i / 18 - 0.5));
    const bellows = mesh(new THREE.LatheGeometry(fold, 36), cloth('#7e5844')); bellows.material.side = THREE.DoubleSide; neck.add(bellows); for (let i = 0; i < 2; i++) { const y = fold[0].y + (fold[fold.length - 1].y - fold[0].y) * (0.1 + i * 0.8), rad = Math.max(...fold.map((q) => q.x)) * 0.97, o = torus(rad, 0.07, brass, 0, y, 0); o.rotation.x = Math.PI / 2; neck.add(o); } add(head, neck);
    // 頭に生えた草と花と鳥の巣
    for (let i = 0; i < 44; i++) { const q = r() * TAU, d = r() * 3.3, y = 2.9 + Math.sqrt(19.8 - d * d) - 0.05; const g = mesh(tuft.clone(), M().leaf, Math.cos(q) * d, y, Math.sin(q) * d); const k = ['#7c9440', '#90a448', '#587838'][i % 3]; c.set(k); const ca = g.geometry.attributes.color; const base = tuft.attributes.color; for (let j = 0; j < ca.count; j++) ca.setXYZ(j, c.r * base.getX(j), c.g * base.getY(j), c.b * base.getZ(j)); g.scale.setScalar(0.9 + r() * 0.9); head.add(g); if (i % 4 === 0) head.add(ball(0.22, flat(['#ece6d2', '#dcb23c', '#d8849a'][i % 12 / 4]), Math.cos(q) * d, y + 0.8, Math.sin(q) * d, 10)); }
    const straw = (x, y, z, rr, n, m) => { const out = []; for (let i = 0; i < n; i++) { const a = r() * TAU, t = mesh(new THREE.TorusGeometry(rr * (0.8 + r() * 0.35), 0.07 + r() * 0.05, 4, 14, 2 + r() * 3), wood(['#a88448', '#8a6834', '#c0a060'][i % 3]), x, y + (r() - 0.5) * 0.5, z); t.rotation.set(Math.PI / 2 + (r() - 0.5) * 0.4, (r() - 0.5) * 0.4, a); m.add(t); } };
    straw(2.6, 6.95, -0.4, 1, 14, head); head.add(ball(0.45, flat('#7a94b8', { roughness: 0.35 }), 2.6, 7.3, -0.4, 14), ball(0.18, flat('#d89030'), 2.8, 7.4, 0.05, 8));
    // こけと垂れるつる
    for (const [x, y, z, k] of [[-3.6, 4.5, 2.4, 0.8], [-4.6, 4.3, 0.4, 1], [3.9, 4.4, 2, 0.6], [-6.2, 2, -1, 0.9]]) for (let i = 0; i < 6; i++) { const b = ball(k * (0.25 + r() * 0.3), rock('#5c7430'), x + (r() - 0.5) * k * 1.6, y + (r() - 0.5) * 0.4, z + (r() - 0.5) * k * 1.6, 10); b.scale.y = 0.6; head.add(b); }
    const hang = []; for (const [x0, y0, len] of [[-5.1, 2.9, 3.6], [-4.6, 3.2, 1.8], [5.0, 2.7, 2.6]]) { const pts = [0, 0.33, 0.66, 1].map((k) => [x0 - Math.sign(x0) * Math.sin(k * 5) * 0.2, y0 - len * k]); line(pts, 0.07, leaf('#4c6a2c'), 0.2, 4); for (let i = 0; i < len * 6; i++) { const k = r(), q = surf(x0 + (r() - 0.5) * 0.55, y0 - len * k, 0.3); hang.push({ p: [q.p.x, q.p.y, q.p.z], r: [r() * 3, r() * 3, r() * 3], s: 0.4 + r() * 0.4, c: ['#56803a', '#6c943e', '#44662e'][i % 3] }); } }
    head.add(many(new THREE.OctahedronGeometry(0.42).scale(1, 0.75, 0.2), leaf('#ffffff'), hang), rivetsOn(face$, '#c8a462'));
    fuse(head, key, ...mouth, ...eyes.map((q) => q.e));
    const faceIron = faceMat(); head.traverse((o) => { if (o.material === M().iron) o.material = faceIron; });
    const blush = new THREE.MeshStandardMaterial({ map: soft, color: '#e0705c', roughness: 0.5, transparent: true, opacity: 0.8, depthWrite: false });
    for (const cx of [-4.05, 4.15]) { const g = new THREE.PlaneGeometry(2.7, 2.2, 14, 12), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const v = surf(cx + q.getX(i), -2.05 + q.getY(i), 0.06).p; q.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); const o = new THREE.Mesh(g, blush); o.userData.fx = true; head.add(o); }
    // 目の光が胸と野原に落ちる(加算の板)
    const pool = new THREE.MeshBasicMaterial({ map: soft, color: '#ff9c2c', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    for (const [x, y, z, w, d] of [[-13, 17.52, -6.6, 13, 8], [-8, 17.54, -2.6, 16, 9], [-19, 19.2, -12.8, 7, 7]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), pool); q.position.set(x, y, z); q.rotation.y = -Math.PI / 4; q.userData.fx = true; add(q); }
    const zs = [0, 1, 2].map(() => { const zm = flat('#ffffff', { emissive: lin('#ffffff'), emissiveIntensity: 0.6 }), z = new THREE.Group(); z.add(slab(1.1, 0.22, 0.2, zm, 0, 0.5, 0, 0.08), slab(1.1, 0.22, 0.2, zm, 0, -0.5, 0, 0.08), slab(1.35, 0.22, 0.2, zm, 0, 0, 0, 0.08)); z.children[2].rotation.z = 0.75; z.rotation.y = Math.PI / 4; add(z); return z; });
    anim.push((t) => {
      const k = state.wake, up = ease(0.05, 0.75, k), open = ease(0.35, 0.8, k), breath = Math.sin(t * 1.3) * 0.35 * (1 - up);
      head.position.set(-28.5, 23.4 + up * 2.6 + breath, -24); head.rotation.set((1 - up) * 0.16, Math.PI / 4, (1 - up) * -0.22, 'YXZ');
      aim(neck, [-27, 15, -22], [head.position.x, head.position.y - 4.6, head.position.z]);
      const shine = ease(0.55, 1, k);
      for (const m of mouth) m.morphTargetInfluences[0] = open;
      for (const e of eyes) { e.lids(open); e.spark.visible = open > 0.4; e.gm.emissiveIntensity = shine * 0.72; }
      halo.forEach((h) => { h.material.opacity = shine * (0.12 + 0.015 * Math.sin(t * 2)); h.visible = shine > 0.01; });
      eyeLights.forEach((L) => { L.intensity = shine * 4.5; }); pool.opacity = shine * 0.34;
      key.rotation.x = k > 0 ? t * 3 : Math.sin(t * 0.7) * 0.1;
      zs.forEach((z, i) => { const q = (t * 0.22 + i / 3) % 1; z.visible = k < 0.05; z.position.set(-24 + q * 3, 26 + q * 6, -18 - q); z.scale.setScalar(0.5 + q * 0.9); });
    });

    // 体に生えた草花
    const moss = [], bloom = [];
    for (const [x0, x1, y, z0, z1, n] of [[-20, 0, 17.4, -9, -7.4, 80], [-22, 0, 16.55, 0, 1.1, 46], [30, 31.6, 2.6, 41, 46, 30], [20, 25, 5, 29, 30, 18], [-4, 6, 14.3, 13.4, 14.4, 24], [36, 41, 7.4, 36, 40, 36]]) for (let i = 0; i < n; i++) { const q = [x0 + r() * (x1 - x0), y, z0 + r() * (z1 - z0)]; moss.push({ p: q, r: [0, r() * 6, 0], s: 0.5 + r() * 0.8, c: ['#8ca648', '#a4b852', '#66883c'][i % 3] }); if (i % 4 === 0) bloom.push({ p: [q[0], q[1] + 0.55, q[2]], c: ['#ece6d2', '#dcb23c', '#d8849a'][i % 12 / 4] }); }
    add(many(tuft, bladeMat, moss), many(new THREE.SphereGeometry(0.18, 7, 5), flat('#ffffff'), bloom));

    // 眠っていた年月の跡。場所ごとに 1 つ: 村と洗濯物、小川と橋、羊、つた、枕の大木
    const low = (o) => { o.traverse((m) => { m.castShadow = false; }); add(o); return o; };
    const cot = houseParts(2.5, 1.6, 2.1);
    const cabin = (x, z, yaw, wall, roof) => { const g = new THREE.Group(); g.add(mesh(cot.walls.clone(), rock(wall)), mesh(cot.roof.clone(), wood(roof)), mesh(cot.trim.clone(), wood('#4a3428'))); for (const [px, py, pz, turn] of cot.panes) { const q = new THREE.Mesh(new THREE.PlaneGeometry(...cot.pane), lit); q.position.set(px, py, pz); q.rotation.y = turn; g.add(q); } g.position.set(x, 0, z); g.rotation.y = yaw; add(g); blob(x, z, 4.6, 4.2, yaw); };
    cabin(19.5, 37.5, 0.5, '#d9c9a6', '#9c4436'); cabin(16.5, 42, 0.9, '#cfa78a', '#46606e'); cabin(21.5, 33.5, 0.3, '#adc0c2', '#8a5a38');
    // 柵
    const fence = (pts) => { for (let k = 0; k + 1 < pts.length; k++) { const [x0, z0] = pts[k], [x1, z1] = pts[k + 1], len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 1.5), yaw = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i <= n; i++) { const post = slab(0.2, 1 + (i % 3) * 0.08, 0.2, wood('#8a6c4c'), x0 + (x1 - x0) * i / n, 0.5, z0 + (z1 - z0) * i / n, 0.05); post.rotation.set((r() - 0.5) * 0.14, yaw, (r() - 0.5) * 0.14); add(post); } for (const y of [0.45, 0.8]) { const rail = slab(len + 0.2, 0.11, 0.08, wood('#9a7c58'), (x0 + x1) / 2, y + (r() - 0.5) * 0.08, (z0 + z1) / 2, 0.02); rail.rotation.y = yaw; add(rail); } } };
    fence([[13.5, 45], [14, 38], [17.5, 31.5], [23, 31]]); fence([[9, 9], [10, -4], [18, -6], [20, 4]]); fence([[-4, 25], [-13, 20], [-13, 13]]);
    for (const [x, z] of [[18.5, 45.5], [23.5, 42.8]]) low(new THREE.Group().add(can(0.09, 0.11, 2.6, wood('#7a5a3c'), x, 1.3, z, 8)));
    low(new THREE.Group().add(tube([18.5, 2.5, 45.5], [23.5, 2.5, 42.8], 0.025, iron(DARK), 0, iron(DARK))));
    const wash = ['#e8e2d4', '#b85450', '#d8ac3c', '#5c8aa8'].map((tone, i) => { const k = 0.18 + i * 0.21, h = i % 2 ? 1.15 : 0.8, g = new THREE.Group(), sheet = new THREE.PlaneGeometry(0.85, h, 8, 3), q = sheet.attributes.position; for (let j = 0; j < q.count; j++) q.setZ(j, Math.sin(q.getX(j) * 13) * 0.09 * (0.5 - q.getY(j) / h)); sheet.computeVertexNormals(); const o = new THREE.Mesh(sheet, new THREE.MeshStandardMaterial({ color: tone, emissive: lin(tone), emissiveIntensity: 0.32, roughness: 0.9, side: THREE.DoubleSide })); o.position.y = -h / 2; g.add(o, slab(0.1, 0.18, 0.1, wood('#c0a070'), -0.3, -0.02, 0, 0.02), slab(0.1, 0.18, 0.1, wood('#c0a070'), 0.3, -0.02, 0, 0.02)); g.position.set(18.5 + 5 * k, 2.48, 45.5 - 2.7 * k); g.rotation.y = 0.5; low(g); return g; });
    anim.push((t) => { wash.forEach((g, i) => { g.rotation.x = Math.sin(t * 2 + i * 1.7) * 0.22; }); });
    // 体の脇に立つ古い骨組み。夕方の野原に影を落とす
    const ribs = new THREE.Group(), rust = iron('#a0603c');
    for (let i = 0; i < 6; i++) { const rad = 3.6 - Math.abs(i - 2) * 0.35, z = 3 + i * 2.7, x = -17 + Math.sin(i * 0.5) * 1.2; const arc = mesh(new THREE.TorusGeometry(rad, 0.24, 6, 22, Math.PI), rust, x, 0, z); arc.rotation.y = 0.12 * (i - 2); arc.castShadow = true; ribs.add(arc); for (const d of [-1, 1]) ribs.add(ball(0.36, copper(), x + Math.cos(arc.rotation.y) * rad * d, 0.2, z - Math.sin(arc.rotation.y) * rad * d, 10)); ribs.add(ball(0.3, copper(), x, rad, z, 10)); }
    const spine = can(0.2, 0.2, 14, rust, -16.3, 3.5, 9.8, 8); spine.rotation.x = Math.PI / 2; spine.castShadow = true; ribs.add(spine); add(ribs);
    // 小川と橋
    const bank = (half, y, m) => { const pos = [], idx = [], cl = []; for (let i = 0; i <= 70; i++) { const x = -12 + i, w = half * (1 + 0.14 * Math.sin(x * 0.9)); for (let j = 0; j <= 4; j++) { const u = j / 2 - 1, k = 1.15 - 0.45 * (1 - u * u); pos.push(x, y, creek(x) + u * w); cl.push(k, k, k); if (i && j) { const n = i * 5 + j; idx.push(n - 6, n - 5, n, n - 6, n, n - 1); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.userData.fx = true; add(o); };
    const water = kiji.glaze('#2c6c82', { vertexColors: true, roughness: 0.06, metalness: 0.35, scale: 0.35, bump: 3, side: THREE.DoubleSide });
    bank(2.5, 0.07, new THREE.MeshStandardMaterial({ color: '#8a7650', vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })); bank(1.75, 0.12, water);
    for (const bx of [33, 12]) { const g = new THREE.Group(), w0 = wood('#94663a'), w1 = wood('#a87a48'); for (let i = -4; i <= 4; i++) g.add(slab(1.9, 0.18, 0.6, i % 2 ? w0 : w1, (r() - 0.5) * 0.1, 0.98 - i * i * 0.048, i * 0.62, 0.05)); for (const dx of [-0.9, 0.9]) { g.add(tube([dx, 1.3, -2.5], [dx, 1.92, 0], 0.08, w0, 0, w0), tube([dx, 1.92, 0], [dx, 1.3, 2.5], 0.08, w0, 0, w0)); for (const dz of [-2.5, 0, 2.5]) g.add(slab(0.2, 1.1, 0.2, w0, dx, dz ? 0.78 : 1.4, dz, 0.05), ball(0.15, w1, dx, dz ? 1.37 : 1.99, dz, 10)); } g.position.set(bx, 0, creek(bx)); add(g); blob(bx, creek(bx), 3, 6); }
    // 羊と黄色い花の盛り
    const flock = [[13.5, 2, 0.4], [11, -2.5, 2.2], [16, -1, 1.2], [-6, 18.5, 0.2], [-10, 16, 2.8], [-3, 22, 1.9]].map(([x, z, yaw], n) => {
      const g = new THREE.Group(), wool = cloth(n % 2 ? '#e4ddcc' : '#d8d0c0'), dk = cloth('#3e3230');
      const tufts$ = [[0, 0.98, 0, 0.68]]; for (let i = 0; i < 13; i++) { const a = i * 2.4, h = -0.55 + (i + 0.5) / 13 * 1.3, k = Math.sqrt(1 - Math.min(0.8, h * h)); tufts$.push([Math.cos(a) * k * 0.58, 1 + h * 0.5, Math.sin(a) * k * 0.82, 0.3 + (i % 3) * 0.04]); }
      for (const [dx, dy, dz, rr] of tufts$) g.add(mesh(new THREE.IcosahedronGeometry(rr, 1), wool, dx, dy, dz));
      const face = ball(0.33, dk, 0, 1.22, 1.14, 16); face.scale.set(0.85, 1, 1.15); g.add(face, mesh(new THREE.IcosahedronGeometry(0.27, 1), wool, 0, 1.57, 0.98));
      for (const s of [-1, 1]) { const ear = ball(0.16, dk, s * 0.38, 1.36, 1.02, 10); ear.scale.set(1.3, 0.45, 0.7); ear.rotation.z = -s * 0.35; g.add(ear, ball(0.065, flat('#f0ece0'), s * 0.15, 1.32, 1.45, 8), ball(0.035, flat('#181210'), s * 0.15, 1.32, 1.51, 8)); }
      for (const [lx, lz] of [[-0.34, -0.5], [0.34, -0.5], [-0.34, 0.5], [0.34, 0.5]]) g.add(can(0.11, 0.09, 0.62, dk, lx, 0.31, lz, 8), can(0.11, 0.13, 0.12, flat('#1c1614'), lx, 0.06, lz, 8));
      g.position.set(x, 0, z); g.rotation.y = yaw; low(g); blob(x, z, 2.2, 3, yaw); return g; });
    anim.push((t) => { flock.forEach((g, i) => { g.position.y = Math.max(0, Math.sin(t * 1.7 + i * 2.1) - 0.8) * 1.5; }); });
    const rape = [], rapeAt = [[13, 5], [15, -4], [9, -3], [-7, 15], [-11, 21], [-1, 19], [-14, 14], [12, -8], [19, 2], [-3, 25], [7, 23]];
    for (const [x, z] of rapeAt) for (let i = 0; i < 34; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 3.2; rape.push({ p: [x + Math.cos(a) * d, 0.4 + r() * 0.4, z + Math.sin(a) * d], r: [(r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6], s: 0.55 + r() * 0.6, c: i % 3 ? '#d8ac18' : '#e8cc50' }); }
    add(many(new THREE.CircleGeometry(0.25, 6).rotateX(-Math.PI / 2), flat('#ffffff', { emissive: lin('#281c00'), emissiveIntensity: 0.5, side: THREE.DoubleSide }), rape));
    // 胸と腹をおおうつた
    const leaves = [], vine = leaf('#43602a');
    const creeper = (pts, n) => { const curve = new THREE.CatmullRomCurve3(pts.map((q) => V(...q))); add(mesh(new THREE.TubeGeometry(curve, n, 0.13, 4), vine)); for (let i = 0; i < n * 2.8; i++) { const q = curve.getPoint(r()); leaves.push({ p: [q.x + (r() - 0.5) * 1.1, q.y + (r() - 0.5) * 1.1, q.z + r() * 0.35], r: [(r() - 0.5) * 1.2, (r() - 0.5) * 1.2, r() * 6], s: 0.45 + r() * 0.65, c: ['#4c7430', '#66903a', '#3a5c2a', '#8a8c34'][i % 7 ? i % 3 : 3] }); } };
    for (const [x, top] of [[-21, 15], [-15.5, 10], [1, 13]]) creeper([[x, 4.6, 1.35], [x + 1.4, 7, 1.5], [x - 0.4, 9.6, 1.45], [x + 1.1, top - 1.5, 1.5], [x + 0.2, top, 1.3]], 26);
    creeper([[-21.5, 14.5, 1.4], [-16, 16.2, 1.5], [-10, 15.4, 1.6], [-3, 15.8, 1.4]], 30);
    for (const a0 of [-0.45, 1.6]) creeper(Array.from({ length: 6 }, (_, i) => { const a = a0 + i * 0.16, y = 3.6 + i * 1.6, d = 7.55 - i * 0.2; return [1.5 + Math.sin(a) * d, y, 8.4 + Math.cos(a) * d]; }), 26);
    creeper([[29.8, 1.5, 42], [30, 3.6, 39], [29.6, 4.9, 35], [29.4, 5.2, 31], [29.2, 5.9, 29]], 26);
    add(many(new THREE.OctahedronGeometry(0.42).scale(0.75, 1, 0.16), leaf('#ffffff'), leaves));
    // 腕を枕に根を張った大木
    const oak = new THREE.Group(), bark = wood('#6a4c34');
    const branch = (a, b, r0, r1) => { const d = V(...b).sub(V(...a)), o = can(r1, r0, d.length(), bark, 0, 0, 0, 12); o.position.set(...a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(UP, d.normalize()); oak.add(o); };
    branch([0, 0, 0], [0.6, 7, 0], 1.35, 0.85); branch([0.4, 5, 0], [-3.4, 10, 1], 0.6, 0.3); branch([0.5, 6, 0], [3.8, 10.5, -1], 0.6, 0.3); branch([0.6, 7, 0], [0.8, 12, 0.6], 0.8, 0.3);
    for (let i = 0; i < 6; i++) { const a = i * 1.1; branch([0, 1.2, 0], [Math.cos(a) * 2.6, -0.2, Math.sin(a) * 2.6], 0.55, 0.12); }
    oak.add(many(crownGeo(420, 2, 9), leaf('#ffffff'), [[0.6, 12, 0, 4], [-3.6, 10.4, 1, 2.9], [4, 10.8, -1, 3], [0, 10, 3, 2.5], [1, 14.5, -1, 2.5], [-2, 13, -1.6, 2.2], [3, 13, 1.8, 2]].map(([x, y, z, k], i) => ({ p: [x, y, z], r: [0, i * 2, 0], s: k, c: ['#4e7434', '#66883a', '#5a7e36'][i % 3] })), true));
    oak.position.set(-25, 0, 7); add(oak); blob(-25, 7, 14, 14);
    const dark$ = new THREE.MeshBasicMaterial({ color: '#141808', map: soft, transparent: true, opacity: 0.62, depthWrite: false });
    // 肩に生えた若木の鳥の巣
    const perch = new THREE.Group(), limb = wood('#6a4c34'), bird = cloth('#46688e');
    perch.add(tube([-28, 15.6, -12], [-28.4, 21.4, -12.4], 0.45, limb, 0, limb), tube([-28.2, 19, -12.2], [-30.4, 21.2, -11], 0.22, limb, 0, limb));
    straw(-28.4, 21.75, -12.4, 1.8, 26, perch);
    perch.add(can(1.7, 1.2, 0.5, wood('#8a6834'), -28.4, 21.5, -12.4, 20));
    for (const [dx, dz] of [[-0.8, 0.4], [0.7, 0.5], [0.1, -0.7]]) perch.add(ball(0.72, bird, -28.4 + dx, 22.7, -12.4 + dz, 10), ball(0.46, bird, -28.4 + dx * 1.15, 23.4, -12.4 + dz * 1.3, 10), can(0, 0.16, 0.45, flat('#d8962c'), -28.4 + dx * 1.3, 23.35, -12.4 + dz * 1.3 + 0.5, 6).rotateX(Math.PI / 2));
    for (const [x, y, z] of [[-30.6, 21.6, -10.9], [-30, 22, -11.6], [-28.6, 18.6, -10.8]]) { const o = mesh(crownGeo(70, 1, 4), M().leaf, x, y, z); o.geometry = o.geometry.clone(); const n = o.geometry.attributes.position.count, base = o.geometry.attributes.color; c.set('#68903a'); for (let i = 0; i < n; i++) base.setXYZ(i, c.r * base.getX(i), c.g * base.getY(i), c.b * base.getZ(i)); o.scale.setScalar(0.9); perch.add(o); }
    add(perch); fuse(perch); anim.push(() => { perch.visible = state.dusk < 0.6; }); // 締めは顔だけを見せる

    // 朝の露と霧、午後の雲の影
    const dew = [];
    for (let i = 0; i < 220; i++) { const x = 10 + r() * 36, z = 30 + r() * 26; dew.push({ p: [x, 0.5 + r() * 0.7, z], s: 0.6 + r() }); }
    const dm = new THREE.MeshBasicMaterial({ color: '#f4ffff', transparent: true }), drops = many(new THREE.OctahedronGeometry(0.055), dm, dew); drops.userData.fx = true; add(drops);
    const patch = (color, y, spots) => { const m = new THREE.MeshBasicMaterial({ color, map: soft, transparent: true, depthWrite: false }), list = spots.map(([x, z, w, d]) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); q.position.set(x, y, z); q.userData.fx = true; add(q); return { q, x }; }); return { m, list }; };
    const mist = patch('#eef8f8', 0.9, [[20, 48, 18, 9], [38, 46, 16, 8], [16, 34, 14, 10], [40, 30, 18, 10], [27, 55, 20, 8]]);
    const shadows = patch('#0c2030', 0.4, [[-16, 12, 20, 11], [-2, 22, 16, 10], [14, -8, 22, 13], [-32, 2, 26, 15], [-30, -20, 30, 18], [-6, -34, 30, 16], [-44, 14, 28, 16], [16, -28, 26, 14]]);
    anim.push((t) => {
      const morning = Math.max(0, 1 - state.hour), noonOn = Math.max(0, 1 - Math.abs(state.hour - 3));
      dm.opacity = morning * (0.6 + 0.4 * Math.sin(t * 3)); drops.visible = morning > 0.02; mist.m.opacity = 0.6 * morning; shadows.m.opacity = 0.65 * noonOn;
      for (const q of mist.list) q.q.position.x = q.x + Math.sin(t * 0.25 + q.x) * 2;
      for (const q of shadows.list) q.q.position.x = q.x + ((t * 2.2 + q.x * 3) % 30) - 15;
    });

    const shade$ = many(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), dark$, blobs); shade$.receiveShadow = false; shade$.userData.fx = true; add(shade$);
    // 豆電球の部屋の灯り
    const bulbLamp = new THREE.PointLight('#ffc468', 0, 11, 1.5); bulbLamp.position.set(-5, 21.4, 3); add(bulbLamp);
    anim.push((t, w) => { bulbLamp.intensity = w.done ? 0 : 16 * (1 - ease(9, 15, Math.hypot(w.ball.x + 5, w.ball.z - 3))); });

    // 隠れた遊び: 靴のかたつむり、ひざの猫、手首のこねずみ、肩の鳥の親子、ひまわりの電球
    const snail = new THREE.Group(); snail.add(torus(0.3, 0.17, flat('#c8783a'), 0, 0.45, 0), ball(0.2, flat('#c8783a'), 0, 0.45, 0, 10), slab(0.28, 0.2, 1.1, flat('#e8d0a0'), 0, 0.1, 0.25, 0.09)); for (const x of [-0.1, 0.1]) snail.add(can(0.025, 0.025, 0.35, flat('#e8d0a0'), x, 0.35, 0.72, 5)); snail.children[0].rotation.y = Math.PI / 2; add(snail);
    anim.push((t) => { snail.position.set(29.55, 3.4, 45.6 - (t * 0.02) % 1.5); });
    const cat = new THREE.Group(), fur = flat('#e89a4a'); const bodyC = ball(0.7, fur, 0, 0.4, 0); bodyC.scale.set(1.2, 0.7, 1); cat.add(bodyC, ball(0.42, fur, 0.75, 0.55, 0.3)); for (const z of [0.1, 0.5]) cat.add(mesh(new THREE.ConeGeometry(0.14, 0.28, 4), fur, 0.8, 0.98, z)); const tail = torus(0.62, 0.13, fur, -0.3, 0.2, 0.25); tail.rotation.x = Math.PI / 2; cat.add(tail); cat.position.set(29.3, 6.15, 24.6); add(cat);
    anim.push((t) => { bodyC.scale.y = 0.7 + Math.sin(t * 2) * 0.04; });
    const mouse = new THREE.Group(), mm = flat('#b8b0b0'); const mb = ball(0.34, mm, 0, 0.3, 0, 12); mb.scale.z = 1.4; mouse.add(mb, ball(0.2, mm, 0, 0.45, 0.45, 10), ball(0.14, flat('#f0a0a0'), -0.16, 0.66, 0.4, 8), ball(0.14, flat('#f0a0a0'), 0.16, 0.66, 0.4, 8)); const wind = torus(0.22, 0.06, brass, 0, 0.82, -0.1); mouse.add(wind); add(mouse);
    anim.push((t) => { const q = t * 0.7; mouse.position.set(8 + Math.sin(q) * 1.5, 16, 13.6); mouse.rotation.y = Math.cos(q) > 0 ? Math.PI / 2 : -Math.PI / 2; wind.rotation.y = t * 7; });
    const nestAt = [-22.3, 19, -0.2], twig = torus(0.85, 0.3, flat('#8a5f30'), ...nestAt); twig.rotation.x = Math.PI / 2; add(twig, can(0.9, 0.7, 0.3, flat('#a97c42'), nestAt[0], 18.75, nestAt[2]), tube([-21, 17, -1.5], [-22.3, 18.6, -0.2], 0.2, flat('#7a5a34'), 1, flat('#7a5a34')));
    const chicks = [0, 1, 2].map((i) => { const g = new THREE.Group(); g.add(ball(0.3, flat('#ffd84a'), 0, 0, 0, 12), ball(0.2, flat('#ffd84a'), 0, 0.32, 0.08, 10), mesh(new THREE.ConeGeometry(0.08, 0.22, 5).rotateX(Math.PI / 2), flat('#f08030'), 0, 0.32, 0.34)); g.rotation.y = 0.4 + i; add(g); return g; });
    anim.push((t) => { chicks.forEach((g, i) => g.position.set(nestAt[0] - 0.4 + i * 0.4, 19.15 + Math.max(0, Math.sin(t * 6 + i * 2)) * 0.18, nestAt[2] + (i % 2) * 0.3 - 0.15)); });
    const sun = new THREE.Group(); sun.add(can(0.1, 0.12, 1.4, flat('#4f8a34'), 0, 0.7, 0, 8), can(0.34, 0.34, 0.12, flat('#6a4020'), 0, 1.5, 0, 16)); for (let i = 0; i < 12; i++) { const q = i / 12 * TAU, pet = ball(0.22, glow('#ffc820', 0.4), Math.cos(q) * 0.5, 1.5, Math.sin(q) * 0.5, 8); pet.scale.y = 0.4; sun.add(pet); } sun.position.set(-4.4, 17.98, 4); sun.rotation.set(0.5, 0, -0.5); add(sun);
    [...wash, ...flock].forEach((o) => fuse(o));
    [snail, cat, mouse, ...chicks, ...zs].forEach((o) => fuse(o, ...(o === cat ? [bodyC] : o === mouse ? [wind] : [])));
    fuse(group, head, neck, arm, fore, wrist, spring, snail, cat, mouse, ...chicks, ...zs, dome, ...wash, ...flock, perch);
  },

  mood: (() => {
    // 朝霧、昼、花の盛り、曇りの午後、金色の夕方、締めの夕焼け: [もや, 日の色, 日の強さ, もやの始まり, 終わり, 夕, 縁光, にじみ, 環境光]
    const DAY = [['#a8d4d0', '#dcecff', 2.1, 16, 82, 0, 1.0, 0.3, 0.78], ['#e4eef2', '#ffffff', 3.3, 34, 150, 0, 1.2, 0.22, 0.72], ['#eee2a0', '#ffeeb8', 3.0, 28, 130, 0.04, 1.4, 0.3, 0.7],
      ['#b4c8dc', '#eef0f4', 2.4, 28, 125, 0.1, 1.6, 0.3, 0.7], ['#f4b458', '#ffb850', 2.9, 26, 125, 0.42, 2.0, 0.48, 0.62], ['#4c3a66', '#b888c8', 1.0, 70, 420, 1, 2.4, 0.5, 0.36]].map(([h, s, ...n]) => [lin(h), lin(s), ...n]);
    let p = 0, last = 0, done = 0, from = null, fov = 30, lift = 0, base = null, wide = 0;
    return (t, w, { sun, rim, haze, bloom, scene, camera, dt }) => {
      if (t < last - 0.5 || !w.done) { done = 0; from = null; } last = t; state.t = t;
      const m = w.movers.find((q) => q.skin === 'palm'), on = !w.done && m.s > 0.02 && Math.abs(w.ball.x - m.px) < 1.6 && Math.abs(w.ball.z - m.pz) < 1.6 && w.ball.y > m.py - 0.5 && m.s < 0.98;
      lift += ((on ? 1 : 0) - lift) * Math.min(1, (dt || 0.016) * 2);
      // ひざから吹き上げられる間は引いて、寝ている体の形を見せる
      const fly = !w.done && Math.hypot(w.ball.x - 14.5, w.ball.z - 14.1) < 4 && w.ball.y > 8.2 && w.ball.y < 15 && lift < 0.01;
      wide += ((fly ? 1 : 0) - wide) * Math.min(1, (dt || 0.016) * 2.6);
      if (wide > 0.005) {
        if (!base) base = { p: camera.position.clone(), far: camera.far };
        camera.position.copy(base.p).lerp(V(0.6, 0.29, 0.8).setLength(base.p.length() * 1.75), wide); camera.lookAt(-8 * wide, 4.5 * wide, -8 * wide); camera.far = 600; camera.updateProjectionMatrix();
      } else if (lift > 0.005) {
        if (!base) base = { p: camera.position.clone(), far: camera.far };
        const d = base.p.length(), low = V(0.72, 0.1, 0.68).setLength(d * 0.66);
        camera.position.copy(base.p).lerp(low, lift); camera.lookAt(0, 1.7 * lift, 0); camera.far = 600; camera.updateProjectionMatrix();
      } else if (base) { camera.position.copy(base.p); camera.lookAt(0, 0, 0); camera.far = base.far; camera.updateProjectionMatrix(); base = null; }
      const to = w.done ? 5 : w.checkIndex < 0 ? 0 : w.checkIndex < 3 ? 1 : w.checkIndex < 4 ? 2 : w.checkIndex < 5 ? 3 : 4;
      p += (to - p) * Math.min(1, (dt || 0.016) * 1.4);
      const i = Math.min(4, Math.floor(p)), f = p - i, A = DAY[i], B = DAY[i + 1], mix = (n) => A[n] + (B[n] - A[n]) * f;
      haze.color.copy(A[0]).lerp(B[0], f); sun.color.copy(A[1]).lerp(B[1], f); sun.intensity = mix(2); if (rim) rim.intensity = mix(6);
      haze.near = mix(3); haze.far = mix(4);
      if (scene) scene.environmentIntensity = mix(8);
      if (bloom) bloom.strength = mix(7);
      state.dusk = mix(5); state.haze.copy(haze.color); state.hour = p;
      if (w.done) done += dt || 0.016;
      state.wake = w.done ? Math.min(1, done / 2.4) : 0;
      if (!w.done) return;
      // 締め: 胸の上から、起き上がる顔を見上げる。game が装置を回しても構図は動かさない
      if (!from) { from = camera.position.clone(); fov = camera.fov; }
      const k = ease(0, 2.2, done), b = w.ball, tall = camera.aspect < 1, rel = (x, y, z) => V(x - b.x, y - b.y, z - b.z).applyAxisAngle(UP, w.yaw);
      const eye = tall ? rel(4, 20, 8.5) : rel(-4.5, 20.5, 0), look = rel(-27.5, 25.2, -23);
      camera.position.copy(from).lerp(eye, k); camera.lookAt(V(0, 0, 0).lerp(look, k)); camera.fov = fov + (36 - fov) * k; camera.near = 1; camera.far = 1200; camera.updateProjectionMatrix();
      haze.near = 70; haze.far = 420;
    };
  })(),
};
