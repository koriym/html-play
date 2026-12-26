// 「深い海の探検艇」の見た目。昼の海面から闇の底へ降り、クジラの背で朝焼けに帰る。
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { phys, lin, canvasTex, rng, shade } from 'tilkoro/scene.js';

const TAU = Math.PI * 2;
const smooth = (v) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
const fx = (o) => { o.userData.fx = true; return o; };
const mats = {};
const std = (key, o) => (mats[key] ||= phys(o));
const glow = (color, k = 2.4) => (mats['g' + color + k] ||= new THREE.MeshBasicMaterial({ color: lin(color).multiplyScalar(k) }));

const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pole = (a, b, h, n = 8, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
const orb = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b);
const ring = (r, t, a = 6, b = 32, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
const put = (g, p, rot, s) => {
  const o = new THREE.Object3D(); o.position.set(...p); if (rot) o.rotation.set(...rot); if (s) o.scale.set(...s); o.updateMatrix(); return g.applyMatrix4(o.matrix);
};
const paint = (g, c) => {
  const n = g.index ? g.toNonIndexed() : g, col = lin(c), a = new Float32Array(n.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) a.set([col.r, col.g, col.b], i);
  n.setAttribute('color', new THREE.BufferAttribute(a, 3)); return n;
};
const part = (geo, color, p = [0, 0, 0], rot, s) => paint(put(geo, p, rot, s), color);
const vmat = (rough = 0.6, metal = 0) => std('v' + rough + metal, { vertexColors: true, roughness: rough, metalness: metal });
const joined = (list, m = vmat()) => { for (const q of list) q.deleteAttribute('uv'); return shade(new THREE.Mesh(mergeGeometries(list), m)); };
const inst = (geo, mat, spots, cast = false) => {
  const m = new THREE.InstancedMesh(geo, mat, spots.length), o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach((s, i) => {
    o.position.set(s[0], s[1], s[2]); const rot = s[3] || [0, 0, 0]; o.rotation.set(...rot); const k = s[4] || [1, 1, 1]; o.scale.set(...k); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    if (s[5]) m.setColorAt(i, c.set(s[5]));
  });
  m.castShadow = cast; m.receiveShadow = true; return m;
};

// 面じゅうで共有する時刻と、夕日の海の濃さ
const U = { uT: { value: 0 }, uDawn: { value: 0 } };
const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
// 水面から落ちるゆれる光の網
float caus(vec2 p,float t){vec2 q=p+vec2(n3(vec3(p*.7,t*.25)),n3(vec3(p*.7+9.,t*.25)))*1.6;
  float a=abs(n3(vec3(q*1.15,t*.35))-.5),b=abs(n3(vec3(q*1.3+4.,t*.3+3.))-.5);return pow(max(0.,1.-a*5.),3.)*.7+pow(max(0.,1.-b*5.),3.)*.7;}
`;
const BUMP = `vec3 bumpN(vec3 n,float h,float k){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-k*g);}`;

// 深い所の岩にこぼれる、光る生きものと熱水の色 [x, y, z, 色, 届く距離]
const SPOTS = [
  ...[[27, 5.4, 30.5], [34.5, 6.2, 32], [42, 5, 32], [39, 5.6, 22.5], [35, 4, 21], [29.7, 4.6, 27.6], [32.2, 4.2, 25.4]].map((p) => [...p, [0.5, 0.11, 0.01], 7]),
  [26.5, 6.5, 23.5, [0.34, 0.2, 0.02], 6], [33.5, 8.5, 19, [0.02, 0.2, 0.2], 6], [20, 8, 24, [0.01, 0.2, 0.13], 8],
  [47, 4.4, 20, [0.42, 0.03, 0.26], 7], [58.5, 3, 26, [0.02, 0.34, 0.27], 8], [44, 4, 34, [0.1, 0.12, 0.5], 8], [56.5, 6, 18, [0.03, 0.18, 0.5], 8], [40, 4, 24, [0.2, 0.34, 0.04], 6],
  [44, 0, 37, [0.25, 0.02, 0.2], 8], [61, 0, 22, [0.02, 0.28, 0.2], 8], [62, 1, 1, [0.02, 0.25, 0.3], 11], [45, 1, -5, [0.1, 0.05, 0.4], 11], [66, 1, 13, [0.3, 0.03, 0.2], 9], [31, 1, 3, [0.01, 0.2, 0.34], 10],
];
const glsl = (v) => v.map((n) => n.toFixed(2)).join(',');
const SPILL = `vec3 spot_(vec3 p,vec3 n,vec3 s,vec3 c,float R){vec3 d=s-p;float l=length(d);float k=max(0.,1.-l/R);return c*k*k*(.25+.75*max(dot(n,d/max(l,.01)),0.));}
vec3 spill(vec3 p,vec3 n){vec3 a=vec3(0.);${SPOTS.map(([x, y, z, c, r]) => `a+=spot_(p,n,vec3(${glsl([x, y, z])}),vec3(${glsl(c)}),${r.toFixed(1)});`).join('')}return a;}`;

// 材質に重ねる。bump = 高さの式、color = 色の式、glowing = 自分で光る式。caustic は浅い所の光の網、rim は深い所の輪郭の青い光
function live(m, key, { bump = '', k = 0.06, color = '', glowing = '', caustic = 0, rim = 0, move = '' } = {}) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = U.uT; s.uniforms.uDawn = U.uDawn;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;\nvarying vec3 vP;varying vec3 vN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + move)
      .replace('#include <fog_vertex>', `#include <fog_vertex>
vP=transformed;vN=objectNormal;
#ifdef USE_INSTANCING
vP=(instanceMatrix*vec4(transformed,1.)).xyz;vN=mat3(instanceMatrix)*objectNormal;
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uT,uDawn;\nvarying vec3 vP;varying vec3 vN;\n${NOISE}${rim ? SPILL : ''}`)
      .replace('#include <normal_pars_fragment>', `#include <normal_pars_fragment>\n${BUMP}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${color}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${bump ? `{float h=${bump};normal=bumpN(normal,h,${k.toFixed(3)});}` : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{float up=clamp(normalize(vN).y,0.,1.);
${caustic ? `float sh=smoothstep(7.5,10.5,vP.y)*(1.-smoothstep(16.,17.5,vP.y));if(sh>0.)totalEmissiveRadiance+=(diffuseColor.rgb+.08)*vec3(.55,1.,.95)*caus(vP.xz+vP.y*.3,uT)*sh*(.25+.75*up)*${caustic.toFixed(2)};` : ''}
${rim ? `{vec3 wn=normalize(vN);float fr=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.),bk=pow(max(dot(wn,vec3(-.72,.42,-.55)),0.),2.),night=1.-smoothstep(9.,13.,vP.y);
totalEmissiveRadiance+=night*(vec3(.022,.13,.36)*(fr*(.5+2.2*bk)+bk*.22+up*up*.05)+(diffuseColor.rgb*8.+.14)*spill(vP,wn))*${rim.toFixed(2)};}` : ''}
${glowing}}`);
  };
  m.customProgramCacheKey = () => 'umi-' + key;
  return m;
}

// 床と壁。場所（高さと位置）で、板張り、珊瑚砂、古い船板、火山岩、深海の泥、朝の板を描き分ける
function zoned(m, side) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = U.uT; s.uniforms.uDawn = U.uDawn;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvP=transformed;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uT,uDawn;
varying vec3 vP;
${NOISE}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float gH=0.,gR=.75;
vec3 planks(vec2 p,vec3 a,vec3 b){float w=p.y*2.3,row=floor(w),x=p.x+h2(vec2(row,3.))*4.;float fy=abs(fract(w)-.5),fx=abs(fract(x*.38)-.5);
  float seam=1.-smoothstep(.42,.49,fy),e=1.-smoothstep(.484,.498,fx);float id=h2(vec2(row,floor(x*.38)));
  float grain=vn(vec2(x*2.2+vn(vec2(x*.9,w*3.))*3.,w*17.+id*30.)),fine=vn(vec2(x*11.,w*41.));
  vec3 c=mix(a,b,id);c*=.74+.34*grain+.18*fine;c*=1.-.35*smoothstep(.72,.9,vn(vec2(x*3.,w*5.)));
  float nail=smoothstep(.05,.02,length(vec2((fx-.455)*2.6,(fract(w)-.5)*.43)));c=mix(c,vec3(.07,.05,.04),nail*.8);
  gH=seam*e*(1.+grain*.18);gR=.42+.4*vn(p*1.3)+(1.-seam)*.3;
  return mix(vec3(.05,.03,.025),c,min(seam,e)*.82+.18);}
vec3 zone(vec3 p,bool side){
  vec2 q=p.xz;float n=vn(q*1.3)*.6+vn(q*4.7)*.4;
  if(p.y>17.&&p.x<10.){if(side){vec3 c=planks(vec2(q.x+q.y,p.y*.7),vec3(.42,.05,.03),vec3(.56,.09,.05));float rust=smoothstep(.56,.8,vn(vec2((q.x+q.y)*3.,p.y*.8))*.7+vn(vec2((q.x-q.y)*9.,p.y*5.))*.3);return mix(c,vec3(.2,.09,.025),rust);}
    vec3 c=planks(q,vec3(.56,.33,.14),vec3(.78,.52,.26));c=mix(c,c*vec3(.55,.62,.68),smoothstep(.55,.8,vn(q*.9+5.))*.55);return c;}
  if(p.y>16.&&p.x>40.){vec3 c=planks(side?vec2(q.x+q.y,p.y*.8):vec2(q.y,q.x),vec3(.46,.25,.12),vec3(.72,.45,.23));return c*(1.-.25*smoothstep(.5,.85,vn(q*1.6)));}
  if(p.x<15.2&&p.y>9.){float rp=sin(q.x*3.1+q.y*1.7+vn(q*.9)*5.)*.5+.5;vec3 c=mix(vec3(.56,.42,.26),vec3(.86,.72,.47),n);c*=.82+.24*rp;float g=h2(floor(q*26.));c*=.88+.24*g;gH=rp*.5+vn(q*8.)*.5;gR=.85;
    if(side){float st=sin(p.y*7.+vn(q*2.)*3.)*.5+.5;c=mix(vec3(.16,.09,.1),vec3(.44,.26,.2),vn(vec2(p.y*3.,q.x+q.y))*.7+st*.3);c=mix(c,vec3(.55,.18,.24),smoothstep(.62,.8,n3(p*2.3)));c=mix(c,vec3(.1,.24,.16),smoothstep(.6,.82,n3(p*1.4+7.)));gH=n3(p*4.);}
    else{float d=vn(q*3.1);c=mix(c,vec3(.72,.3,.34),smoothstep(.7,.82,d)*.8);c=mix(c,vec3(.2,.44,.3),smoothstep(.72,.84,vn(q*2.3+7.))*.8);float peb=smoothstep(.34,.2,length(fract(q*4.+vec2(0.,h2(floor(q*4.))*.4))-.5))*step(.82,h2(floor(q*4.)+3.));c=mix(c,vec3(.92,.86,.74),peb);gH+=peb;}
    return c;}
  if(p.x<29.5&&p.y>6.5){vec3 c=side?planks(vec2(q.x+q.y,p.y),vec3(.15,.09,.05),vec3(.3,.2,.1)):planks(q,vec3(.24,.15,.08),vec3(.42,.29,.15));float moss=smoothstep(.56,.8,n3(p*1.7+3.)*.65+n3(p*6.)*.35);float shell=step(.93,h2(floor(vec2(q.x+q.y,side?p.y:q.x-q.y)*7.)))*smoothstep(.5,.62,vn(q*.9+2.));c=mix(c,vec3(.04,.2,.13)*(.6+n3(p*14.)),moss*.85);c=mix(c,vec3(.55,.55,.46),shell*.7);gH+=moss*.6+shell;gR=.55+moss*.4;return c;}
  if(p.x<46.&&p.y>1.9&&p.y<9.6){float r1=n3(p*1.5),r2=n3(p*5.);vec3 c=mix(vec3(.035,.028,.032),vec3(.17,.12,.11),r1*.6+r2*.4);c=mix(c,vec3(.22,.13,.035),smoothstep(.68,.85,n3(p*2.6+11.))*.6);
    gH=r1*1.4+r2*.5+n3(p*13.)*.2;gR=.62;float cr=abs(n3(p*.95+n3(p*3.)*.35)-.5);float hot=smoothstep(.045,.0,cr)*smoothstep(.42,.62,n3(p*.55+2.));gH-=smoothstep(.09,.0,cr)*.8;c*=1.-.6*smoothstep(.1,.02,cr);
    c+=vec3(1.7,.3,.02)*hot*(side?.75:1.)*(.8+.2*sin(uT*1.3+p.x*.9+p.z));c+=vec3(.25,.03,0.)*smoothstep(.13,.0,cr)*smoothstep(.45,.65,n3(p*.55+2.));return c;}
  float r1=n3(p*1.3),r2=n3(p*5.5);vec3 c=mix(vec3(.028,.032,.06),vec3(.11,.12,.18),r1*.65+r2*.35);gH=r1*1.2+r2*.4;gR=.55;
  if(side){float st=sin(p.y*9.+n3(p*1.5)*4.);c*=.75+.35*st;gH+=st*.3;}
  vec2 g=floor(q*3.);float d=length(fract(q*3.)-.5);c+=vec3(.1,1.1,.95)*step(.95,h2(g))*smoothstep(.13,.0,d)*(side?0.:1.);
  c+=vec3(.03,.22,.42)*smoothstep(.025,.0,abs(n3(vec3(q*.8,1.))-.5))*(side?0.:.7)*smoothstep(.4,.7,vn(q*.5));return c;}
${BUMP}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nif(uDawn>.98&&vP.x<40.)discard;${side ? 'if(vP.x>40.&&vP.y>15.&&vP.y<18.45)discard;' : ''}vec3 zc=zone(vP,${side});diffuseColor.rgb*=zc;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=gR;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=bumpN(normal,gH,.035);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance+=max(zc-vec3(.55,.95,.9),0.)*1.2*step(vP.y,9.6);totalEmissiveRadiance+=step(vP.y,9.6)*step(.9,zc.r)*vec3(1.,.22,.01)*.8;
{float sh=smoothstep(8.5,10.5,vP.y)*(1.-smoothstep(15.,16.5,vP.y))*(1.-smoothstep(30.,34.,vP.x));if(sh>0.)totalEmissiveRadiance+=(zc+.06)*vec3(.5,1.,.95)*caus(vP.xz+vP.y*.3,uT)*sh*${side ? '.25' : '.55'};}`);
  };
  m.customProgramCacheKey = () => 'umizone' + side;
  return m;
}
const floorMat = () => (mats.floor ||= zoned(phys({ color: '#ffffff', roughness: 0.72 }), false));
const sideMat = () => (mats.side ||= zoned(phys({ color: '#ffffff', roughness: 0.85, side: THREE.DoubleSide }), true));

// いつもカメラを向く柔らかい粒。motion は base・seed・uT から中心(c)・大きさ(s)・濃さ(a)を決める
function motes(spots, motion, { colors = ['#ffffff', '#ffffff'], additive = true, soft = 1.6, opacity = 1 } = {}) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2);
  g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = spots.length;
  const base = new Float32Array(spots.length * 3), seed = new Float32Array(spots.length * 4), rr = rng(spots.length * 7 + 5);
  spots.forEach((p, i) => { base.set(p, i * 3); seed.set([rr(), rr(), rr(), rr()], i * 4); });
  g.setAttribute('base', new THREE.InstancedBufferAttribute(base, 3)); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4));
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: U.uT, c0: { value: lin(colors[0]) }, c1: { value: lin(colors[1]) } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute vec3 base;attribute vec4 seed;uniform float uT;varying vec2 vUv;varying float vA,vM;
void main(){vUv=uv*2.-1.;vec3 c=base;float s=.1,a=1.,mixk=seed.w;${motion}vA=a;vM=mixk;vec4 mv=modelViewMatrix*vec4(c,1.);mv.xy+=position.xy*s;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 c0,c1;varying vec2 vUv;varying float vA,vM;void main(){float d=length(vUv);if(d>1.)discard;gl_FragColor=vec4(mix(c0,c1,clamp(vM,0.,1.)),pow(1.-d,${soft.toFixed(2)})*vA*${opacity.toFixed(2)});}`,
  });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData.fx = true; return o;
}

// 玉の近くにある物だけを描く。朝の海では水の下の物を消す
const zonesNear = [], underRails = [];
const near = (o, x, y, z, r) => { zonesNear.push([o, x, y, z, r]); return o; };
const underSea = (o, anim) => { anim.push(() => { o.visible = U.uDawn.value < 0.98; }); return o; };

// 値ゆらぎ(形をごつごつさせる)
const hsh = (x, y, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = smooth(x - i), g = smooth(y - j), h = smooth(z - k), l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hsh(i, j, k), hsh(i + 1, j, k), f), l(hsh(i, j + 1, k), hsh(i + 1, j + 1, k), f), g), l(l(hsh(i, j, k + 1), hsh(i + 1, j, k + 1), f), l(hsh(i, j + 1, k + 1), hsh(i + 1, j + 1, k + 1), f), g), h);
}

// 岩。こぶと割れ目と段を持つ。くぼみは暗く、上の面にはこけや石灰藻がのる
function rock(r, seed, cols, sx = 1, sy = 1, sz = 1, detail = 7, top = null) {
  const base = new THREE.IcosahedronGeometry(r, detail); base.deleteAttribute('normal'); base.deleteAttribute('uv');
  const g = mergeVertices(base), p = g.attributes.position, rr = rng(seed), o = [rr() * 40, rr() * 40, rr() * 40], a = new Float32Array(p.count * 3), pal = cols.map(lin), c = new THREE.Color(), moss = top && lin(top);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r;
    const big = noise3(x * 1.4 + o[0], y * 1.4 + o[1], z * 1.4 + o[2]), mid = noise3(x * 3.4 + o[1], y * 3.4 + o[2], z * 3.4 + o[0]), fine = noise3(x * 8 + o[2], y * 8 + o[0], z * 8 + o[1]);
    const crack = Math.max(0, 1 - Math.abs(noise3(x * 2.2 + o[2], y * 2.2, z * 2.2 + o[0]) - 0.5) * 11);
    const n = 0.56 + big * 0.75 + mid * 0.3 + fine * 0.1 - crack * 0.23, step = y * n * 3 + big * 1.6, ledge = 1 + 0.13 * Math.sin(step * TAU);
    p.setXYZ(i, x * n * ledge * r * sx, y * n * r * sy, z * n * ledge * r * sz);
    const t = step + 20, j = Math.floor(t);
    c.copy(pal[j % pal.length]).lerp(pal[(j + 1) % pal.length], smooth((t - j - 0.7) / 0.3)).multiplyScalar((0.5 + 0.75 * smooth((mid - 0.25) * 2)) * (1 - crack * 0.55) * (0.85 + 0.35 * fine));
    if (moss) c.lerp(moss, smooth((y + big - 0.85) * 2.2) * smooth((noise3(x * 4 + 9, y * 4, z * 4) - 0.35) * 4));
    a.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); return g.toNonIndexed();
}
const rockMat = (key, o = {}) => (mats['rk' + key] ||= live(phys({ vertexColors: true, roughness: 0.88, ...o }), 'rock' + key, { bump: 'n3(vP*5.)*.7+n3(vP*13.)*.3', k: 0.14, caustic: 0.55, rim: 1 }));

// 先が細くなる曲がった枝や触手。先端は色を変える
function limb(pts, r0, r1, color, tip = color, seg = 5, rad = 6) {
  const curve = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))), g = new THREE.TubeGeometry(curve, seg, 1, rad, false), p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3), c0 = lin(color), c1 = lin(tip), c = new THREE.Color(), at = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const k = Math.floor(i / (rad + 1)) / seg, r = (r0 + (r1 - r0) * k) * (k > 0.999 ? 0.45 : 1); curve.getPointAt(k, at);
    p.setXYZ(i, at.x + n.getX(i) * r, at.y + n.getY(i) * r, at.z + n.getZ(i) * r);
    c.copy(c0).lerp(c1, smooth((k - 0.55) / 0.45)); a.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.toNonIndexed();
}

// 枝さんご
function branch(list, x, y, z, len, th, color, rr, depth = 3, dir = [0, 1, 0]) {
  const d = new THREE.Vector3(dir[0] + (rr() - 0.5) * 1.1, dir[1] * 0.6 + 0.55, dir[2] + (rr() - 0.5) * 1.1).normalize();
  const e = [x + d.x * len, y + d.y * len, z + d.z * len], mid = [x + d.x * len * 0.5 + (rr() - 0.5) * len * 0.25, y + d.y * len * 0.45, z + d.z * len * 0.5 + (rr() - 0.5) * len * 0.25];
  list.push(limb([[x, y, z], mid, e], th, th * 0.66, color, depth > 1 ? color : '#ffe9d0', 3, 6));
  if (depth > 1) for (let i = 0; i < (depth > 2 ? 3 : 2); i++) branch(list, ...e, len * 0.76, th * 0.66, color, rr, depth - 1, [d.x + (i - 1) * 0.7, d.y, d.z + (i % 2 ? 0.7 : -0.5)]);
}

// 魚の形。頭が +x。背は濃く腹は白い。二またの尾びれと背びれと目
function fishGeo() {
  const nx = 12, na = 10, pos = [], col = [], idx = [];
  const prof = (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75) * 0.94 + 0.06), 0.9);
  for (let i = 0; i <= nx; i++) {
    const u = i / nx, x = -0.3 + u * 0.62, r = prof(1 - u) ;
    for (let j = 0; j <= na; j++) {
      const a = j / na * TAU, y = Math.sin(a) * (0.02 + r * 0.115), z = Math.cos(a) * (0.008 + r * 0.062);
      pos.push(x, y, z);
      const top = Math.sin(a), k = top > 0.45 ? 0.42 : top < -0.35 ? 1.9 : 1 + (top < 0.1 && top > -0.1 ? 0.5 : 0); col.push(k, k, k);
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) { const p = i * (na + 1) + j, q = p + na + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); body.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); body.setIndex(idx); body.computeVertexNormals();
  const flat = (v, k) => { const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); f.setAttribute('color', new THREE.Float32BufferAttribute(v.map(() => k), 3)); f.computeVertexNormals(); return f; };
  const both = (t) => t.flatMap(([a, b, c]) => [...a, ...b, ...c, ...a, ...c, ...b]);
  const fins = flat(both([[[-0.28, 0.02, 0], [-0.46, 0.14, 0], [-0.37, 0, 0]], [[-0.28, -0.02, 0], [-0.37, 0, 0], [-0.46, -0.13, 0]], [[0.08, 0.1, 0], [-0.1, 0.19, 0], [-0.14, 0.07, 0]], [[0.08, -0.04, 0.05], [-0.07, -0.13, 0.11], [-0.02, -0.04, 0.055]], [[0.08, -0.04, -0.05], [-0.02, -0.04, -0.055], [-0.07, -0.13, -0.11]]]), 0.8);
  const eyes = [-1, 1].map((s) => paint(put(new THREE.SphereGeometry(0.024, 6, 4), [0.21, 0.02, s * 0.046]), '#05070a'));
  const list = [body.toNonIndexed(), fins, ...eyes]; for (const g of list) g.deleteAttribute('uv');
  return mergeGeometries(list);
}
const fishMat = (color) => std('fish' + color, { color, vertexColors: true, roughness: 0.26, metalness: 0.55, emissive: lin(color), emissiveIntensity: 0.16 });
const fishLive = (color) => {
  const m = fishMat(color);
  if (!m.userData.live) { m.userData.live = true; live(m, 'fish', { move: 'transformed.z+=sin(uT*9.+instanceMatrix[3].x*3.+instanceMatrix[3].y*5.+position.x*9.)*max(.12-position.x,0.)*.16;', glowing: '{float tw=pow(max(sin(uT*2.1+vP.x*1.9+vP.z*2.7+vP.y),0.),30.);totalEmissiveRadiance+=vec3(.9,1.,1.)*tw*(.35+1.3*up)*smoothstep(.2,.9,n3(vP*14.));}' }); }
  return m;
};

function school(g, anim, n, color, cx, cy, cz, rx, rz, speed, seed, size = 1) {
  const fm = fishLive(color); if (color !== '#ffb45a') anim.push(() => { fm.visible = U.uDawn.value < 0.01; });
  const rr = rng(seed), m = new THREE.InstancedMesh(fishGeo(), fishLive(color), n), o = new THREE.Object3D(), e = new THREE.Euler(0, 0, 0, 'YZX');
  const off = Array.from({ length: n }, () => [rr() * 1.3, (rr() - 0.5) * 1.5, (rr() - 0.5) * 1.5, 0.7 + rr() * 0.6]);
  m.frustumCulled = false; g.add(m); near(m, cx, cy, cz, 38);
  anim.push((t) => {
    if (!m.visible) return;
    off.forEach(([a, dy, dr, k], i) => {
      const q = t * speed + a, sg = Math.sign(speed), vx = -Math.sin(q) * (rx + dr) * sg, vz = Math.cos(q) * (rz + dr) * sg, vy = Math.cos(q * 2 + dr) * 0.8 * sg;
      o.position.set(cx + Math.cos(q) * (rx + dr), cy + dy * 0.8 + Math.sin(q * 2 + dr) * 0.4 + Math.sin(t * 1.7 + i) * 0.06, cz + Math.sin(q) * (rz + dr));
      o.quaternion.setFromEuler(e.set(sg * 0.25, Math.atan2(-vz, vx), Math.atan2(vy, Math.hypot(vx, vz)))); o.scale.setScalar(k * size * 1.05); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
}

// 丸窓の潜水艇。かごの床と枠。上は細い枠だけで、玉が見える
function sub(m) {
  const o = new THREE.Group(), brass = '#e8a531', dark = '#2a3b4c', red = '#e0492f';
  const l = [part(pole(1.55, 1.35, 0.35, 32), brass, [0, -0.19, 0]), part(pole(1.35, 0.6, 0.9, 32), red, [0, -0.8, 0]), part(orb(0.6, 20, 12), dark, [0, -1.2, 0], null, [1, 0.6, 1]), part(ring(1.5, 0.08, 8, 48), '#fbd98a', [0, 0, 0], [Math.PI / 2, 0, 0])];
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; l.push(part(orb(0.055, 6, 5), '#fff0b8', [Math.cos(a) * 1.5, -0.19, Math.sin(a) * 1.5])); }
  // 丸窓
  for (const a of [0.2, 0.9, 1.6]) {
    const x = Math.cos(a) * 1.2, z = Math.sin(a) * 1.2;
    l.push(part(ring(0.24, 0.07, 8, 24), brass, [x, -0.68, z], [0, Math.PI / 2 - a, 0]));
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20), glow('#ffe9a0', 1.8)); w.position.set(x * 1.01, -0.68, z * 1.01); w.rotation.y = Math.PI / 2 - a; o.add(w);
  }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1]]) l.push(part(pole(0.05, 0.05, 1.9), brass, [x * 1.05, 0.95, z * 1.05]));
  for (const a of [Math.PI / 4, -Math.PI / 4]) l.push(part(ring(1.48, 0.05, 6, 40, Math.PI), brass, [0, 1.9, 0], [0, a, 0], [1, 0.55, 1]));
  l.push(part(pole(0.18, 0.3, 0.3, 16), dark, [0, 2.8, 0]), part(pole(0.035, 0.035, 14, 6), '#31404c', [0, 10, 0]));
  o.add(joined(l, vmat(0.35, 0.55)));
  const lamp = new THREE.Mesh(orb(0.2), glow('#fff6cf', 3)); lamp.position.set(1.05, 1.9, -1.05); o.add(lamp);
  const cone = fx(new THREE.Mesh(pole(0.25, 2.4, 5, 32, true), new THREE.MeshBasicMaterial({ color: lin('#bfefff'), transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
  cone.position.set(0, -3.7, 0); o.add(cone);
  return o;
}

// なめらかな板状の体（ひれ・尾びれ・つばさ）。line(u) = [前縁x, 前縁z, 後縁x, 後縁z]、u は付け根0〜先1
function blade(line, thick, nu, nv, color, under = color, edge = 0) {
  const pos = [], col = [], idx = [], c0 = lin(color), c1 = lin(under), c = new THREE.Color();
  for (const s of [1, -1]) {
    const from = pos.length / 3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, [ax, az, bx, bz] = line(u), th = thick * (1 - u * 0.75) * Math.sin(Math.PI * Math.pow(v, 0.6) * 0.98 + 0.02);
      pos.push(ax + (bx - ax) * v + (j === 0 ? Math.abs(Math.sin(u * 22)) * edge : 0), s * th, az + (bz - az) * v);
      c.copy(s > 0 ? c0 : c1).multiplyScalar(0.85 + 0.3 * noise3(u * 9, v * 9, s * 3)); col.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = from + i * (nv + 1) + j, q = p + nv + 1; if (s > 0) idx.push(p, p + 1, q, p + 1, q + 1, q); else idx.push(p, q, p + 1, p + 1, q, q + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g.toNonIndexed();
}
// 尾びれ。左右の先が後ろへ流れ、中央に切れこみ
const fluke = (span, chord, color, under) => [-1, 1].map((s) => {
  const g = blade((u) => [s * span * u, -chord * 0.2 + chord * 1.05 * u * u, s * span * u, chord * (0.82 - 0.42 * smooth((0.14 - u) / 0.14) + 0.28 * Math.sin(u * 2.4) * (1 - u) + 0.0) + chord * 0.45 * u * u * u + Math.sin(u * 30) * 0.02], chord * 0.17, 18, 8, color, under);
  if (s < 0) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i += 3) for (const a of [p, n, g.attributes.color]) { const t = [a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)]; a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2)); a.setXYZ(i + 2, ...t); } g.computeVertexNormals(); }
  return g;
});
// クジラの皮膚。細かいしわと、まだらと、上からの青い光
const skinMat = () => (mats.skin ||= live(phys({ vertexColors: true, roughness: 0.68, clearcoat: 0.08, clearcoatRoughness: 0.5 }), 'skin', {
  bump: 'n3(vP*vec3(5.,11.,3.2))*.55+n3(vP*vec3(17.,26.,13.))*.3+abs(n3(vP*vec3(2.,9.,1.3))-.5)*.9', k: 0.085,
  color: 'diffuseColor.rgb*=.5+.7*n3(vP*1.5)+.34*n3(vP*6.);diffuseColor.rgb*=1.-.38*smoothstep(.09,.0,abs(n3(vP*vec3(2.2,3.5,.55))-.5));diffuseColor.rgb*=.78+.22*smoothstep(-.6,1.3,vP.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.55,.66),smoothstep(.76,.9,n3(vP*4.3+5.))*.16);',
  glowing: 'float fr=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);float night=1.-uDawn;totalEmissiveRadiance+=night*(vec3(.02,.1,.3)*up*up*(.45+.9*caus(vP.xz*.8,uT*.7))+vec3(.03,.2,.42)*fr*.55)+diffuseColor.rgb*.06*night;totalEmissiveRadiance+=uDawn*pow(fr,.6)*vec3(.7,.24,.08);',
}));

// クジラ。背の平らな所が乗り台。頭は -z
function whale(m, anim) {
  const o = new THREE.Group(), body = new THREE.Group(), top = '#1d446e', belly = '#c3d6e0';
  const shell = new THREE.SphereGeometry(1, 96, 52), p = shell.attributes.position, col = new Float32Array(p.count * 3), ctop = lin(top), cbel = lin(belly), cgr = lin('#5d7d96'), c = new THREE.Color();
  // あごの線: 頭の先から目の下へ
  const jaw = (z) => -0.42 - smooth((-z - 2.2) / 3) * -0.5 - smooth((z + 2.6) / 2) * 0.35;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const tail = smooth((z - 0.2) / 0.8), k = 1 - tail * 0.8, a = Math.atan2(x, -y);
    const belo = smooth((-y - 0.25) / 0.3), pleat = belo * smooth((0.45 - z) / 0.25) * smooth((z + 0.96) / 0.1), groove = Math.pow(Math.abs(Math.sin(a * 13)), 0.5);
    x *= 2.5 * k; z *= 5.4; y = y > 0 ? Math.min(y * 2.4, 1.55) * k : y * 2.15 * k; y += tail * 0.9;
    const dent = 1 - pleat * (1 - groove) * 0.15;
    p.setXYZ(i, x * dent, y > 0 ? y : y * dent, z);
    const under = smooth((jaw(z) - y + 0.1) / 0.22);
    c.copy(ctop).lerp(cbel, under); if (pleat > 0.1) c.lerp(cgr, Math.min(1, pleat * (1 - groove) * 2.2) * under);
    const mouth = Math.abs(y - jaw(z) - 0.05) < 0.07 && z < -2.2; if (mouth) c.set('#08131f').convertSRGBToLinear?.();
    col.set([c.r, c.g, c.b], i * 3);
  }
  shell.setAttribute('color', new THREE.BufferAttribute(col, 3)); shell.computeVertexNormals();
  body.add(Object.assign(shade(new THREE.Mesh(shell, skinMat())), { castShadow: false }));
  const l = [], rr = rng(77);
  for (const s of [-1, 1]) {
    // 胸びれ。前の縁にこぶのある長いひれ
    const fin = blade((u) => [-0.55 + 1.5 * u * u, u * 3.2, 0.6 + 0.85 * u * u + 0.2 * Math.sin(u * 3) * (1 - u) - 0.1 * u, u * 3.2 + 0.1], 0.13, 24, 8, '#24507e', '#b9ccd8', -0.1);
    fin.rotateY(Math.PI / 2 * 0);
    const pf = fin.attributes.position; for (let i = 0; i < pf.count; i++) { const x = pf.getX(i), y = pf.getY(i), z = pf.getZ(i); pf.setXYZ(i, s * (2.15 + z * 0.86), -0.75 - z * 0.36 + y, -1.1 + x + z * 0.12); }
    if (s < 0) for (let i = 0; i < pf.count; i += 3) for (const a of [pf, fin.attributes.color]) { const t = [a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)]; a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2)); a.setXYZ(i + 2, ...t); }
    fin.computeVertexNormals(); l.push(fin);
    // 目。まぶたとしわの輪
    const ex = s * 2.2, ey = -0.14, ez = -2.72;
    l.push(part(orb(0.2, 20, 14), '#d9e4ea', [ex, ey, ez], null, [0.7, 0.85, 1.15]), part(orb(0.135, 18, 12), '#0a1522', [ex + s * 0.09, ey, ez - 0.03]), part(orb(0.035, 8, 6), '#ffffff', [ex + s * 0.215, ey + 0.065, ez - 0.09]), part(orb(0.016, 6, 4), '#ffffff', [ex + s * 0.22, ey - 0.04, ez + 0.02]));
    for (const [r, up, arc] of [[0.25, 0.015, 2.5], [0.33, 0.05, 2], [0.29, -0.01, 1.7]]) {
      const down = r === 0.29, g = ring(r, 0.035, 6, 24, arc); g.rotateZ((down ? -Math.PI / 2 : Math.PI / 2) - arc / 2); g.rotateY(Math.PI / 2);
      l.push(part(g, '#20476f', [ex + s * 0.07, ey + up, ez]));
    }
    // ふじつぼ。あごの先と胸びれの付け根に集まる
    for (let i = 0; i < 24; i++) {
      const z = -4.9 + rr() * 2.1, a = 0.25 + rr() * 1.5, w = Math.sqrt(Math.max(0, 1 - (z / 5.4) ** 2)), x = s * Math.sin(a) * 2.5 * w, y = Math.cos(a) > 0 ? Math.min(Math.cos(a) * w * 2.4, 1.55) : 0;
      if (Math.abs(z - ez) < 0.55 && Math.abs(y - ey) < 0.5) continue;
      const r = 0.035 + rr() * rr() * 0.11, n = new THREE.Vector3(x / 6.25, y / 3 + 0.02, z / 29).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
      for (const g of [pole(r * 0.55, r, r * 0.8, 9, true), put(ring(r * 0.55, r * 0.2, 5, 9), [0, r * 0.4, 0], [Math.PI / 2, 0, 0]), put(new THREE.CircleGeometry(r * 0.5, 8), [0, r * 0.25, 0], [-Math.PI / 2, 0, 0])]) {
        g.applyQuaternion(q); g.translate(x, y, z); l.push(paint(g, g.type === 'CircleGeometry' ? '#2a3a48' : ['#cfd8cc', '#b9c4b8', '#e6e8da'][i % 3]));
      }
    }
  }
  // 背びれ
  const dorsal = blade((u) => [-0.5 + u * u * 1.1 + u * 0.5, u * 0.55, 0.6 + u * 0.55, u * 0.55], 0.09, 8, 6, top);
  dorsal.rotateX(-Math.PI / 2); dorsal.rotateY(-Math.PI / 2); dorsal.translate(0, 1.2, 2.3); dorsal.computeVertexNormals(); l.push(dorsal);
  for (const q of l) q.deleteAttribute('uv');
  body.add(Object.assign(shade(new THREE.Mesh(mergeGeometries(l), skinMat())), { castShadow: false }));
  const tail = new THREE.Group(); tail.position.set(0, 0.9, 5.15);
  const fk = fluke(2.7, 1.5, top, '#9fb8c8'); for (const q of fk) q.deleteAttribute('uv');
  tail.add(Object.assign(shade(new THREE.Mesh(mergeGeometries(fk), skinMat())), { castShadow: false })); body.add(tail);
  body.position.set(0, -1.62, 0.6); o.add(body);
  // 鞍。乗る所の目印の、ふちに房のある敷物
  const s0 = [part(pole(1.55, 1.6, 0.1, 64), '#b7332e', [0, -0.06, 0]), part(ring(1.55, 0.07, 10, 64), '#e8b048', [0, -0.01, 0], [Math.PI / 2, 0, 0]), part(ring(0.9, 0.03, 6, 48), '#ffd060', [0, -0.008, 0], [Math.PI / 2, 0, 0]), part(ring(1.3, 0.018, 4, 48), '#f4ecd8', [0, -0.008, 0], [Math.PI / 2, 0, 0])];
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; s0.push(part(new THREE.ConeGeometry(0.075, 0.2, 4), i % 2 ? '#f4ecd8' : '#2a7a8a', [Math.cos(a) * 1.1, -0.006, Math.sin(a) * 1.1], [-Math.PI / 2, 0, -a + Math.PI / 2], [1, 1, 0.1]), part(pole(0.028, 0.05, 0.3, 5), '#e8b048', [Math.cos(a + 0.1) * 1.62, -0.2, Math.sin(a + 0.1) * 1.62])); }
  const saddle = joined(s0, std('saddle', { vertexColors: true, roughness: 0.9 })); o.add(saddle);
  // 潮吹き
  o.add(motes(Array.from({ length: 150 }, () => [0, -0.3, -3.9]), 'float k=fract(uT*.6+seed.x),an=seed.y*6.283;float r=k*1.5*(.3+seed.z);c+=vec3(cos(an)*r,k*5.*(1.-k*.6),sin(an)*r);s=.05+k*.13;a=(1.-k)*.9;', { colors: ['#d8f6ff', '#9fe0ff'] }));
  anim.push((t) => { tail.rotation.x = Math.sin(t * (m.going ? 4 : 1.2)) * (m.going ? 0.45 : 0.15); });
  return o;
}

// 宝箱のふた。乗ってドンで開き、玉を飛ばす
function chest(m, anim) {
  const o = new THREE.Group(), wood = '#6a3a1c', gold = '#ffc23a', l = [];
  l.push(part(block(2.1, 0.5, 1.7), wood, [0, -0.26, 0]));
  for (const x of [-0.75, 0.75]) l.push(part(block(0.16, 0.52, 1.74), gold, [x, -0.255, 0]));
  o.add(joined(l, vmat(0.45, 0.45)));
  const lid = new THREE.Group(); lid.position.set(0.95, 0.02, 0);
  lid.add(joined([part(block(1.9, 0.06, 1.5), '#8a5026', [-0.95, 0, 0]), part(block(0.14, 0.07, 1.54), gold, [-0.35, 0, 0]), part(block(0.14, 0.07, 1.54), gold, [-1.55, 0, 0]), part(ring(0.3, 0.05, 6, 24), gold, [-0.95, 0.04, 0], [Math.PI / 2, 0, 0]), part(block(0.2, 0.06, 0.34), gold, [-1.9, 0.02, 0])], vmat(0.35, 0.6)));
  o.add(lid);
  const coins = [], rr = rng(91);
  for (let i = 0; i < 90; i++) { const a = rr() * TAU, q = 1.2 + rr() * 0.8; coins.push([Math.cos(a) * q * 0.9, 0.03 + rr() * 0.06, Math.sin(a) * q * 0.85, [rr() * 0.5, a, rr() * 0.5]]); }
  o.add(inst(pole(0.13, 0.13, 0.04, 10), std('coin', { color: '#ffd04a', metalness: 1, roughness: 0.25, emissive: lin('#8a5a00'), emissiveIntensity: 0.6 }), coins));
  anim.push((t, w) => {
    const a = m.hit ? w.t - m.hit : 9, k = a < 1.4 ? (a < 0.15 ? a / 0.15 : Math.max(0, 1 - (a - 0.15) / 1.25)) : 0;
    lid.rotation.z = -k * 1.15;
    o.position.set(m.x, m.y, m.z);
  });
  return o;
}

function helm(m, anim) {
  const o = new THREE.Group(), l = [part(pole(m.r, m.r, 0.1, 40), '#5a3218', [0, -0.06, 0]), part(ring(m.r * 0.86, 0.07, 8, 48), '#c98a3a', [0, 0.005, 0], [Math.PI / 2, 0, 0], [1, 1, 0.35]), part(pole(0.26, 0.26, 0.06, 20), '#ffc23a', [0, 0, 0])];
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; l.push(part(block(m.r * 2.3 / 2, 0.035, 0.11), '#e0a857', [Math.cos(a) * m.r * 0.58, 0, -Math.sin(a) * m.r * 0.58], [0, a, 0])); }
  o.add(joined(l, vmat(0.4, 0.3))); o.position.set(m.x, m.y, m.z);
  anim.push(() => { o.rotation.y = m.yaw; });
  return o;
}

function mast(m) {
  const l = [part(pole(0.2, 0.34, m.tall + 2.4, 10), '#3c2414', [0, (m.tall + 2.4) / 2, 0]), part(pole(0.09, 0.09, 3.6, 8), '#3c2414', [0, m.tall + 1.4, 0], [Math.PI / 2, 0, 0]), part(ring(0.33, 0.06, 6, 20), '#8a8f70', [0, 0.7, 0], [Math.PI / 2, 0, 0])];
  const g = joined(l), sail = new THREE.PlaneGeometry(3.2, 1.9, 24, 12), p = sail.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, y - Math.max(0, -y) * Math.abs(Math.sin(x * 7)) * 0.5, Math.sin(x * 2) * 0.18 + (y * y) * 0.12); }
  sail.computeVertexNormals();
  const s = shade(new THREE.Mesh(sail, std('sail', { color: '#b8c4a8', roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }))); s.position.set(0, m.tall + 0.45, 0); s.rotation.y = Math.PI / 2; const o = new THREE.Group(); o.add(g, s); return o;
}

// 熱水の煙突。鉱物が積もってできた、こぶと棚のある筒
function stack(h, r, seed, nu = 30, nv = 30) {
  const g = new THREE.CylinderGeometry(1, 1, 1, nu, nv, true), p = g.attributes.position, col = new Float32Array(p.count * 3), rr = rng(seed), o = rr() * 30, c = new THREE.Color();
  const dark = lin('#241a1c'), rust = lin('#7a3418'), sulf = lin('#b08a2a'), pale = lin('#8a8478'), flange = [0.3 + rr() * 0.15, 0.62 + rr() * 0.15];
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), v = p.getY(i) + 0.5, cx = Math.cos(a), cz = Math.sin(a), y = v * h;
    const knob = noise3(cx * 2.2 + o, y * 2.1, cz * 2.2), fine = noise3(cx * 6 + o, y * 7, cz * 6), rib = noise3(cx * 4.5 + o, y * 0.8, cz * 4.5);
    let k = 1.35 - v * 0.75 + (knob - 0.5) * 0.95 + (fine - 0.5) * 0.3 + (rib - 0.5) * 0.5;
    for (const f of flange) k += Math.max(0, 1 - Math.abs(v - f - (knob - 0.5) * 0.1) * 16) * 0.45 * smooth(noise3(cx * 1.5 + o + f * 20, 0, cz * 1.5) * 3 - 1);
    if (v > 0.999) k = 0.45 + fine * 0.1;
    p.setXYZ(i, cx * r * k + (noise3(o, y * 0.9, 0) - 0.5) * r * 0.9, y + (v > 0.999 ? (fine - 0.5) * 0.3 : 0), cz * r * k + (noise3(0, y * 0.9, o) - 0.5) * r * 0.9);
    c.copy(dark).lerp(rust, smooth((noise3(cx * 1.7, y * 1.3 + o, cz * 1.7) - 0.4) * 3.5)).lerp(sulf, smooth((noise3(cx * 3 + 7, y * 2.6, cz * 3 + o) - 0.62) * 6)).lerp(pale, smooth((v - 0.8) * 5) * 0.5 * fine * 2).multiplyScalar(0.55 + knob * 0.9);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g.toNonIndexed();
}
const ventMat = () => (mats.vent ||= live(phys({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide }), 'vent', {
  bump: 'n3(vP*6.)*.8+n3(vP*17.)*.35', k: 0.08, rim: 0.8,
  glowing: 'float cr=abs(n3(vP*vec3(2.6,1.1,2.6)+n3(vP*5.)*.4)-.5);totalEmissiveRadiance+=vec3(1.6,.26,.01)*smoothstep(.04,.0,cr)*smoothstep(.45,.68,n3(vP*.8+4.))*(.8+.2*sin(uT*1.7+vP.y*3.));totalEmissiveRadiance+=vec3(.1,.02,.002)*(1.-up)*(1.-smoothstep(-3.,6.,vP.y));',
}));
// 黒い煙。口の近くは赤く照らされ、上で灰色に広がる
const smoke = (mouths, per, height) => motes(mouths.flatMap((q) => Array.from({ length: per }, () => q)),
  `float k=fract(uT*.13+seed.x);c+=vec3(sin(seed.y*9.+uT*.6+k*5.)*k*.8+k*k*.9,k*${height.toFixed(1)},cos(seed.z*9.+uT*.5+k*4.)*k*.8);s=.16+k*.85*(.6+seed.y*.7);a=smoothstep(0.,.06,k)*pow(1.-k,1.4);mixk=smoothstep(.02,.3,k);`,
  { colors: ['#8a2a08', '#35303a'], additive: false, soft: 1.1, opacity: 0.85 });
const embers = (mouths, per) => motes(mouths.flatMap((q) => Array.from({ length: per }, () => q)),
  'float k=fract(uT*.3*(.6+seed.y)+seed.x);c+=vec3(sin(seed.y*20.+uT+k*7.)*k*.6,k*3.4,cos(seed.z*20.+uT+k*6.)*k*.6);s=.035+.05*seed.z*(1.-k);a=1.-k;',
  { colors: ['#ff5a10', '#ffd070'], soft: 1 });

function chimney(m, anim) {
  const o = new THREE.Group(), h = m.tall + 0.8;
  o.add(shade(new THREE.Mesh(stack(h, 0.34, Math.round(m.x * 7), 22, 28), ventMat())));
  const fire = new THREE.Mesh(mouthGlow().scale(0.8, 1, 0.8), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fire.position.y = h - 0.02; o.add(fire);
  o.add(smoke([[0, h, 0]], 34, 3.6), embers([[0, h, 0]], 16));
  return underSea(o, anim);
}

function jelly(color, size, anim, phase) {
  const o = new THREE.Group(), dome = fx(new THREE.Mesh(new THREE.SphereGeometry(size, 24, 12, 0, TAU, 0, Math.PI * 0.55), new THREE.MeshBasicMaterial({ color: lin(color).multiplyScalar(1.1), transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })));
  const core = new THREE.Mesh(orb(size * 0.34), glow(color, 2.6)), l = [];
  core.position.y = size * 0.25;
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; const pts = Array.from({ length: 5 }, (_, k) => new THREE.Vector3(Math.cos(a) * size * 0.6 + Math.sin(k * 1.7 + i) * 0.08, -k * size * 0.38, Math.sin(a) * size * 0.6 + Math.cos(k * 2 + i) * 0.08)); l.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.018, 4)); }
  o.add(dome, core, new THREE.Mesh(mergeGeometries(l), glow(color, 1.3)));
  anim.push((t) => { const k = Math.sin(t * 2.2 + phase); dome.scale.set(1 + k * 0.1, 1 - k * 0.12, 1 + k * 0.1); });
  return o;
}

// あんこう。明かりは玉の少し先の道を照らし、近づくと大きな口の顔が現れる
function angler(g, anim) {
  const o = new THREE.Group(), skin = '#3a2a46';
  const l = [part(orb(1.1, 28, 18), skin, [0, 0, 0], null, [1.25, 1, 1]), part(orb(0.9, 24, 14), '#140a18', [0.72, -0.28, 0], null, [0.9, 0.55, 0.95]), part(new THREE.ConeGeometry(0.55, 1, 5), skin, [-1.8, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 0.3])];
  for (let i = 0; i < 13; i++) { const a = -1.3 + i * 0.217; for (const [y, dir, h] of [[0.02, Math.PI, 0.32], [-0.62, 0, 0.26]]) l.push(part(new THREE.ConeGeometry(0.055, h, 5), '#f4f0dc', [0.72 + Math.cos(a) * 0.78, y - (dir ? h / 2 - 0.1 : -0.04), Math.sin(a) * 0.82], [0, 0, dir])); }
  for (const s of [-1, 1]) l.push(part(orb(0.7, 12, 8), skin, [-0.3, -0.5, s * 0.95], [s * 0.5, -s * 0.5, 0], [0.9, 0.12, 0.55]));
  o.add(joined(l, live(std('angler', { vertexColors: true, roughness: 0.62, emissive: lin('#43206a'), emissiveIntensity: 0.3 }), 'angler', {
    bump: 'pow(n3(vP*6.),2.)*.9+n3(vP*17.)*.3+abs(n3(vP*vec3(2.,7.,2.))-.5)*.7', k: 0.11,
    color: 'diffuseColor.rgb*=.55+.75*n3(vP*2.4)+.25*n3(vP*11.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.3,.42),smoothstep(.68,.82,n3(vP*5.+2.))*.5);',
    glowing: 'float fr=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.5);totalEmissiveRadiance+=vec3(.05,.12,.4)*fr*.7+vec3(.02,.05,.14)*up*up;',
  })));
  for (const s of [-1, 1]) { const e = new THREE.Mesh(orb(0.19), glow('#e8ff9a', 2)); e.position.set(0.95, 0.42, s * 0.6); const p = new THREE.Mesh(orb(0.08), glow('#000000', 1)); p.position.set(1.11, 0.45, s * 0.65); o.add(e, p); }
  const curve = new THREE.CatmullRomCurve3([[0.4, 0.95, 0], [0.7, 2.1, 0], [1.7, 2.3, 0], [2.2, 1.6, 0]].map((v) => new THREE.Vector3(...v)));
  o.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.045, 6), std('stalk', { color: '#6a4a7a', roughness: 0.6 })));
  const lure = new THREE.Mesh(orb(0.24, 20, 14), glow('#aef8ff', 3.4)); lure.position.set(2.2, 1.55, 0); o.add(lure);
  o.scale.setScalar(1.45); g.add(o);
  const pool = fx(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(128, (c, n) => { const q = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, '#8adce8'); q.addColorStop(0.55, '#2a5a70'); q.addColorStop(1, '#000000'); c.fillStyle = q; c.fillRect(0, 0, n, n); }), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })));
  g.add(pool);
  // 平原の南の外に浮かび、道の先へ明かりを差し出す
  anim.push((t, w) => {
    const x = Math.max(48, Math.min(55, w.ball.x + 3.4));
    o.position.set(x, 2.7 + Math.sin(t * 1.3) * 0.2, 34.6);
    pool.position.set(x + 0.8, 2.04, 29.4); pool.visible = w.ball.x > 43 && w.ball.y < 4;
    o.rotation.y = Math.PI / 2 - 0.25 + Math.sin(t * 0.5) * 0.12;
    lure.scale.setScalar(1 + Math.sin(t * 4) * 0.12);
  });
}

// 柔らかい光の水たまり（床に落ちる光）
function pool(x, y, z, size, color, seed, opacity = 0.7) {
  const tex = canvasTex(128, (c, n) => {
    const d = c.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = i / n * 2 - 1, v = j / n * 2 - 1, r = Math.hypot(u, v), k = Math.pow(Math.max(0, 1 - r), 1.4) * (0.35 + 1.3 * Math.max(0, 1 - Math.abs(noise3(u * 3 + seed, v * 3, 0) - 0.5) * 4)) + Math.pow(Math.max(0, 1 - Math.abs(r - 0.68 - (noise3(u * 4, v * 4, seed) - 0.5) * 0.35) * 7), 2) * 0.45;
      d.data.set([255, 255, 255, Math.min(255, k * 255)], (j * n + i) * 4);
    }
    c.putImageData(d, 0, 0);
  });
  const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color: lin(color).multiplyScalar(1.5), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })));
  m.position.set(x, y, z); return m;
}

// 泡の柱
function column(f, kit) {
  const up = f.v < 0, n = up ? 90 : 90, o = new THREE.Group(), rr = rng(up ? 61 : 62);
  const bm = new THREE.MeshBasicMaterial({ color: lin(up ? '#ffb46a' : '#d8fbff').multiplyScalar(1.3), transparent: true, depthWrite: false });
  bm.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBn;varying vec3 vBv;').replace('#include <project_vertex>', '#include <project_vertex>\nvBn=normalize(normalMatrix*mat3(instanceMatrix)*normal);vBv=-mvPosition.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBn;varying vec3 vBv;').replace('#include <color_fragment>', 'vec3 bn=normalize(vBn);float rim=pow(1.-abs(dot(bn,normalize(vBv))),1.6);float gl=pow(max(dot(bn,normalize(vec3(-.4,.7,.6))),0.),30.);diffuseColor.a=rim*.85+gl+.06;diffuseColor.rgb+=gl;');
  };
  bm.customProgramCacheKey = () => 'umibubble';
  const m = fx(new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 7, 4), bm, n)), d = new THREE.Object3D(), list = Array.from({ length: n }, () => [rr(), rr() * TAU, Math.sqrt(rr()), 0.5 + rr()]);
  const bottom = f.y1, high = up ? f.y0 + 1 : f.y0 - 0.4, cx = f.x + f.w / 2, cz = f.z + f.d / 2;
  m.frustumCulled = false; o.add(m);
  const light = pool(cx, bottom + 0.05, cz, f.w * 1.15, up ? '#ff6a1a' : '#4ad8ff', up ? 3 : 8, up ? 0.5 : 0.55); o.add(light);
  o.add(motes(Array.from({ length: 60 }, () => [cx, bottom, cz]), `float k=fract(uT*${up ? '.4' : '.14'}*(.6+seed.y)+seed.x);float an=seed.z*6.283+k*5.;float r=sqrt(seed.w)*${(f.w * 0.46).toFixed(2)};c+=vec3(cos(an)*r,k*${(high - bottom).toFixed(2)},sin(an)*r);s=.04+.05*seed.y;a=sin(k*3.14159)*.8;mixk=seed.y;`, { colors: up ? ['#ff6a1a', '#ffd890'] : ['#5ad8ff', '#ffffff'] }));
  kit.anim.push((t) => {
    o.visible = U.uDawn.value < 0.98;
    light.material.opacity = (up ? 0.5 : 0.55) * (1 + 0.08 * Math.sin(t * 1.5)); light.rotation.y = t * 0.12;
    list.forEach(([p, a, q, k], i) => {
      const u = (p + t * (up ? 0.55 : 0.2) * k) % 1;
      d.position.set(cx + Math.cos(a + u * 4) * q * f.w / 2 * 0.95, bottom + u * (high - bottom), cz + Math.sin(a + u * 4) * q * f.d / 2 * 0.95); d.scale.setScalar(0.3 + u * k * 0.8); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return o;
}

// 船体。へさき(x0)はとがり、とも(x1)は四角い。喫水線の上は赤、下は濃い赤、縁は白
function hull(x0, x1, cz, half, deck, keel, water) {
  const nu = 56, nv = 36, pos = [], col = [], idx = [], c = new THREE.Color(), red = lin('#b92c1c'), white = lin('#ece6d8'), dark = lin('#4a1612'), black = lin('#1b2430'), rust = lin('#6a3010');
  const width = (u) => half * Math.min(1, Math.pow(Math.min(1, u / 0.36), 0.55)) * (1 - 0.14 * smooth((u - 0.82) / 0.18));
  const sheer = (u) => deck + 0.75 * Math.pow(smooth((0.34 - u) / 0.34), 2);
  for (let i = 0; i <= nu; i++) {
    const u = i / nu, w = width(u) + 0.02, top = sheer(u);
    for (let j = 0; j <= nv; j++) {
      const v = j / nv * 2 - 1, a = Math.abs(v), side = Math.sign(v) || 1, z = cz + side * w * Math.pow(a, 0.28) * (1 - 0.05 * (1 - a)), y = keel + (top - keel) * Math.pow(a, 2.2);
      const x = x0 + (x1 - x0) * u - (i === 0 ? 0 : 0) + (u < 0.1 ? (1 - a) * (0.1 - u) * 9 : 0);
      pos.push(x, y, z);
      if (y > top - 0.22) c.copy(white); else if (y > water + 0.22) c.copy(red); else if (y > water - 0.05) c.copy(black); else c.copy(dark);
      // はげた塗りと、縁から垂れるさび
      const chip = smooth((noise3(x * 2.6, y * 4.5, side * 3) * 0.65 + noise3(x * 8, y * 9, 2) * 0.35 - 0.6) * 9), drip = smooth((noise3(x * 5.5, y * 0.7, side) - 0.62) * 6) * smooth((top - y) / 0.2) * (1 - smooth((top - y - 0.5) / 1.3));
      c.lerp(rust, Math.max(chip, drip * 0.8)).multiplyScalar(0.86 + 0.28 * noise3(x * 1.3, y * 2, z * 1.3));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = i * (nv + 1) + j, q = p + nv + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  // ともの板
  const at = nu * (nv + 1), mid = pos.length / 3; pos.push(x1, (deck + keel) / 2, cz); col.push(red.r, red.g, red.b);
  for (let j = 0; j < nv; j++) idx.push(mid, at + j + 1, at + j);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return { geo: g.toNonIndexed(), width, sheer };
}
const paintMat = () => (mats.hull ||= live(phys({ vertexColors: true, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.2, side: THREE.DoubleSide }), 'hull', { bump: 'n3(vP*vec3(3.,9.,3.))*.4+step(.9,fract(vP.x*.9))*.5+n3(vP*14.)*.15', k: 0.03, color: 'diffuseColor.rgb*=.88+.24*n3(vP*7.);' }));
const line = (a, b, r = 0.025, n = 5) => {
  const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), g = pole(r, r, d.length(), n, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g;
};
const box2 = (w, h, d, color, p, rot, r = 0.08) => part(new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w * 0.4, h * 0.4, d * 0.4)), color, p, rot);

// 調査船の甲板まわり
function ship(g, anim, warm = false) {
  const red = '#b92c1c', white = '#ece8dc', steel = '#8fa0aa', yellow = '#e8a814', wood = '#9a6430', rope = '#d8bc84', l = [], wet = [];
  const H = hull(-6.2, 6.08, 2.5, 3.0, 19.78, 16.5, 18.12);
  wet.push(H.geo);
  // 舷のふちの丸太と、喫水の上の防舷材
  for (const s of [-1, 1]) {
    for (const [dy, r, color] of [[0, 0.11, white], [-0.62, 0.07, '#2a3038']]) {
      const pts = Array.from({ length: 20 }, (_, i) => { const u = i / 19; return [-6.2 + 12.28 * u, H.sheer(u) + dy, 2.5 + s * (H.width(u) * (dy ? 0.985 : 1) + 0.03)]; });
      wet.push(limb(pts, r, r, color, color, 60, 8));
    }
    // 舷窓
    for (let x = -1.6; x < 5.4; x += 1.35) { const u = (x + 6.2) / 12.28, z = 2.5 + s * (H.width(u) + 0.005); l.push(part(ring(0.19, 0.055, 8, 24), '#c8922a', [x, 18.9, z]), part(new THREE.CircleGeometry(0.17, 18), warm ? '#ffd98a' : '#16384e', [x, 18.9, z + s * 0.01], [0, s > 0 ? 0 : Math.PI, 0]), part(line([x - 0.1, 18.97, z + s * 0.02], [x + 0.02, 19.02, z + s * 0.02], 0.014), '#e8fbff')); }
    // 古タイヤの緩衝材と綱
    for (const x of [0.4, 4.2]) { const u = (x + 6.2) / 12.28, z = 2.5 + s * (H.width(u) + 0.16); l.push(part(ring(0.3, 0.12, 8, 20), '#1c2024', [x, 18.75, z]), part(line([x, 19.05, z], [x, 19.8, z - s * 0.12], 0.022), rope)); }
  }
  for (const y of [19.2, 18.55]) l.push(part(ring(0.2, 0.05, 8, 20), '#c8922a', [6.11, y, 2.5 + (y - 18.9) * 3], [0, Math.PI / 2, 0]), part(new THREE.CircleGeometry(0.18, 16), warm ? '#ffd98a' : '#16384e', [6.12, y, 2.5 + (y - 18.9) * 3], [0, Math.PI / 2, 0]));
  // へさきの甲板。板を1枚ずつ
  for (let x = -5.7; x < -1.05; x += 0.3) { const u = (x + 6.2) / 12.28, w = H.width(u) * 1.94; l.push(box2(0.27, 0.1, w, ['#a8743a', '#b88648', '#96642e'][Math.round((x + 6) / 0.3) % 3], [x, H.sheer(u) - 0.1, 2.5], null, 0.02)); }
  // 操舵室。窓を奥へ引き、枠と庇と扉
  l.push(box2(2.6, 2.2, 3.4, white, [-3.6, 21, 1.6], null, 0.14), box2(3.1, 0.14, 3.9, '#3a5a6a', [-3.55, 22.16, 1.6]), box2(2.9, 0.12, 3.7, steel, [-3.6, 22.27, 1.6]), box2(2.72, 0.16, 3.52, red, [-3.6, 20.12, 1.6]));
  for (const z of [0.55, 1.6, 2.65]) l.push(box2(0.1, 0.72, 0.82, '#5a6a72', [-2.28, 21.35, z]), box2(0.04, 0.6, 0.7, warm ? '#ffd27a' : '#2a6a8a', [-2.22, 21.35, z]), box2(0.05, 0.6, 0.04, white, [-2.2, 21.35, z]), box2(0.2, 0.08, 0.92, white, [-2.24, 20.96, z]), part(line([-2.19, 21.45, z - 0.25], [-2.19, 21.62, z - 0.1], 0.016), '#dff4ff'));
  for (const x of [-4.25, -3.0]) l.push(box2(0.82, 0.72, 0.1, '#5a6a72', [x, 21.35, 3.31]), box2(0.7, 0.6, 0.04, warm ? '#ffd27a' : '#2a6a8a', [x, 21.35, 3.37]), box2(0.04, 0.6, 0.05, white, [x, 21.35, 3.39]), box2(0.92, 0.08, 0.2, white, [x, 20.96, 3.35]));
  // 煙突と管
  l.push(part(pole(0.46, 0.56, 1.5, 32), yellow, [-4.2, 23, 0.6]), part(pole(0.5, 0.5, 0.28, 32), '#20242a', [-4.2, 23.85, 0.6]), part(ring(0.5, 0.05, 6, 32), red, [-4.2, 23.35, 0.6], [Math.PI / 2, 0, 0]), part(pole(0.09, 0.09, 0.9, 10), steel, [-3.5, 22.7, 0.4]), part(ring(0.14, 0.09, 8, 12, Math.PI / 2), steel, [-3.36, 23.15, 0.4], [0, 0, Math.PI / 2]));
  // 帆柱と張り綱
  l.push(part(pole(0.05, 0.08, 3.6, 10), steel, [-3, 24, 2]), part(line([-3, 25.2, 1.1], [-3, 25.2, 2.9], 0.035), steel), part(orb(0.1, 10, 8), '#ffe08a', [-3, 25.85, 2]));
  for (const to of [[-6.0, 20.55, 2.5], [-3.6, 22.3, 3.4], [-3.6, 22.3, -0.2], [-1.1, 20.05, 0.05]]) l.push(part(line([-3, 25.7, 2], to, 0.012), '#2a2e34'));
  // つり下げる腕。斜材と滑車
  for (const z of [-0.75, -0.45]) l.push(box2(0.14, 6.4, 0.1, yellow, [5.2, 23, z]));
  for (let y = 20.2; y < 25.8; y += 0.55) l.push(part(line([5.2, y, -0.75], [5.2, y + 0.45, -0.45], 0.03), '#b07a08'));
  l.push(part(line([5.2, 26.2, -0.6], [7.1, 26.15, 2.5], 0.12, 8), yellow), part(line([5.2, 24.4, -0.6], [6.4, 26.15, 1.35], 0.06, 8), yellow), part(ring(0.28, 0.07, 8, 20), steel, [7.1, 26, 2.5]), part(pole(0.09, 0.09, 0.16, 12), '#333a44', [7.1, 26, 2.5], [Math.PI / 2, 0, 0]), box2(0.5, 0.3, 0.6, red, [5.2, 26.3, -0.6]));
  // たる（板の膨らみとたが）
  for (const [x, z] of [[0.2, 0.5], [0.8, 0.45], [0.4, 4.4]]) {
    l.push(part(new THREE.LatheGeometry([[0, 0], [0.23, 0], [0.29, 0.2], [0.3, 0.36], [0.28, 0.54], [0.23, 0.72], [0, 0.72]].map((v) => new THREE.Vector2(...v)), 18), wood, [x, 20, z]));
    for (const y of [0.12, 0.36, 0.6]) l.push(part(ring(y === 0.36 ? 0.305 : 0.27, 0.022, 4, 22), '#3a4248', [x, 20 + y, z], [Math.PI / 2, 0, 0]));
  }
  // 巻いた綱、木箱、いかり、潜水服の靴
  for (const [x, z, r] of [[1.6, 4.55, 0.34], [-0.55, 0.45, 0.28]]) for (let i = 0; i < 4; i++) l.push(part(ring(r - i * 0.065, 0.035, 6, 24), i % 2 ? rope : '#c0a068', [x, 20.03 + i * 0.012, z], [Math.PI / 2, 0, 0]));
  l.push(box2(0.6, 0.45, 0.5, wood, [5.45, 20.22, 4.45], [0, 0.3, 0]), box2(0.66, 0.07, 0.56, '#6a4420', [5.45, 20.3, 4.45], [0, 0.3, 0]), box2(0.66, 0.07, 0.56, '#6a4420', [5.45, 20.08, 4.45], [0, 0.3, 0]));
  l.push(part(line([-4.9, 20.05, 4.0], [-4.9, 20.9, 4.0], 0.06, 8), '#2e343c'), part(ring(0.34, 0.06, 8, 20, Math.PI), '#2e343c', [-4.9, 20.4, 4.0], [0, 0, Math.PI]), part(ring(0.11, 0.035, 6, 14), '#2e343c', [-4.9, 21, 4.0]));
  // 救命浮き輪。白い帯つき
  for (const [p, rot] of [[[-0.85, 20.5, 3.4], [0, Math.PI / 2, 0]], [[2.5, 19.15, 5.56], [0, 0, 0]]]) {
    l.push(part(ring(0.43, 0.13, 10, 36), '#e8581c', p, rot));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6, t = ring(0.43, 0.137, 10, 6, 0.34); t.rotateZ(a); l.push(part(t, white, p, rot)); }
  }
  for (const q of l) q.deleteAttribute('uv'); for (const q of wet) q.deleteAttribute('uv');
  g.add(shade(new THREE.Mesh(mergeGeometries(l), std('deckgear', { vertexColors: true, roughness: 0.55, metalness: 0.12 }))), shade(new THREE.Mesh(mergeGeometries(wet), paintMat())));
  // 旗
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.7, 16, 4), std('flag', { color: '#1fc7d4', side: THREE.DoubleSide, roughness: 0.85 })); flag.position.set(-2.35, 25, 2); g.add(flag);
  const base = flag.geometry.attributes.position.array.slice();
  anim.push((t) => { const p = flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(base[i * 3] * 5 - t * 6) * 0.1 * (base[i * 3] + 0.65)); p.needsUpdate = true; flag.geometry.computeVertexNormals(); });
}

// 水面の波の傾き（昼の海と夕日の海で共通）
const WAVES = `
vec2 waveG(vec2 p,float t){vec2 g=vec2(0.);vec2 d=vec2(.86,.5);float f=.42,a=.11,s=1.05;
  for(int i=0;i<7;i++){float ph=dot(p,d)*f+t*s+n3(vec3(p*f*.45,float(i)))*3.5;g+=d*cos(ph)*f*a;d=mat2(.36,.93,-.93,.36)*d;f*=1.52;a*=.66;s*=1.18;}
  float e=.12;vec3 q=vec3(p*1.9+t*.3,t*.35);float h=n3(q);g+=vec2(n3(q+vec3(e*1.9,0.,0.))-h,n3(q+vec3(0.,e*1.9,0.))-h)/e*.075;return g;}`;

// 調査船が浮かぶ昼の海面。玉が潜ると消える
function surface(g, anim) {
  const uni = { uT: U.uT, uK: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true,
    vertexShader: `uniform float uT;varying vec3 vP;varying vec3 vC;
void main(){vec3 p=position;p.y+=sin(p.x*.8+uT*1.7)*.07+sin(p.z*1.1-uT*1.3+p.x*.3)*.05;vP=p+vec3(2.,0.,3.);vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz+vec3(2.,0.,3.)-vec3(0.,-18.1,0.)*0.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uT,uK;varying vec3 vP;varying vec3 vC;
${NOISE}${WAVES}
void main(){vec2 p=vP.xz;vec2 gr=waveG(p,uT)*.9;vec3 n=normalize(vec3(-gr.x,1.,-gr.y));vec3 v=normalize(vC+vec3(0.,18.1,0.)-vP);
  // 船の輪郭からの距離
  vec2 q=(p-vec2(.1,2.5))/vec2(6.25,3.05);float hd=(pow(pow(abs(q.x),3.)+pow(abs(q.y),2.4),1./2.7)-1.)*3.;
  float fr=.04+.9*pow(1.-clamp(dot(n,v),0.,1.),4.);
  float deep=smoothstep(.0,9.,hd+n3(vec3(p*.22,0.))*4.);
  vec3 c=mix(vec3(.012,.36,.43),vec3(.004,.085,.22),deep);
  c=mix(c,vec3(.0,.2,.33),smoothstep(.45,.75,n3(vec3(p*.13+3.,uT*.03)))*.7);
  c+=vec3(.05,.3,.27)*caus(p*.8+n.xz*1.5,uT)*.22*(1.-deep*.7);
  c*=.8+.55*clamp(dot(n,normalize(vec3(-.3,.75,.55))),0.,1.)*.7+n.x*.5;
  vec3 r=reflect(-v,n);vec3 sk=mix(vec3(.5,.8,.95),vec3(.06,.26,.6),clamp(r.y,0.,1.));
  
  c=mix(c,sk,clamp(fr*1.6,0.,.55));
  vec3 L=normalize(vec3(-.45,.8,-.15));float sp=pow(max(dot(r,L),0.),90.);c+=vec3(.55,.68,.68)*sp*.16+vec3(.5,.62,.66)*pow(max(dot(n,normalize(L+v)),0.),90.)*.22;
  // 船の影と、水の下へ続く赤い腹
  float near_=1.-smoothstep(-.1,1.1,hd+n.x*2.5+n.z*2.);c=mix(c,vec3(.02,.09,.13)+vec3(.12,.02,.0)*smoothstep(.6,1.,near_),near_*.75);
  // 船ぎわの泡と、ともから流れる引き波
  float ff=n3(vec3(p*vec2(1.3,6.)-vec2(uT*.45,0.),uT*.4))*.65+n3(vec3(p*vec2(3.,15.)-vec2(uT*.9,0.),uT*.8))*.35;
  float lap=smoothstep(.62,.0,hd-.12*sin(uT*2.+p.x*2.))*smoothstep(-.6,-.1,hd);
  float ring_=smoothstep(.16,.0,abs(hd-fract(uT*.22)*2.4))*(1.-fract(uT*.22))*.7;
  float x=p.x-5.8,spread=2.2+x*.3,wk=step(0.,x)*(smoothstep(.55,.0,abs(abs(p.y-2.5+sin(x*.7-uT)*.2)-spread))+.35*smoothstep(spread,0.,abs(p.y-2.5)))*exp(-x*.13);
  float foam=(smoothstep(.42,.78,ff+lap*.3-.2)*lap*.82+smoothstep(.6,.78,ff)*ring_*.55+smoothstep(.55,.8,ff)*wk*.45)*(.6+.55*n3(vec3(p*14.-vec2(uT*1.5,0.),uT*2.)));
  c=mix(c,vec3(.86,.96,.98),clamp(foam,0.,1.));
  float hole=smoothstep(1.6,4.2,length((p-vec2(7.4,5.8))*vec2(.8,1.)));
  gl_FragColor=vec4(c,uK*(.45+.52*max(hole,foam)));}`,
  });
  const geo = new THREE.PlaneGeometry(110, 110, 84, 84).rotateX(-Math.PI / 2);
  const sea = fx(new THREE.Mesh(geo, mat)); sea.position.set(2, 18.1, 3); sea.renderOrder = -1; g.add(sea);
  anim.push((t, w) => {
    const k = smooth((w.ball.y - 16.2) / 3) * smooth((14 - w.ball.z) / 4) * smooth((14 - w.ball.x) / 4);
    sea.visible = k > 0.01; uni.uK.value = k;
  });
}

// 沈んだ帆船の船体と、朽ちた肋材、大砲に代わる錨
// 沈んだ帆船の横腹。腐った板、舷窓、貝、垂れる海藻
function hulk(g, rr) {
  const planks = [], brass = [], shells = [], weeds = [], deckY = (x) => 11.4 - (x - 15) * 0.19;
  const sideZ = (x, v, z0) => z0 + Math.sin(v * Math.PI * 0.75) * 0.75 - v * v * v * 2.1 - Math.pow(smooth((x - 28) / 5), 2) * 2.2 - Math.pow(smooth((19 - x) / 4), 2) * 1.2;
  const strake = (x0, x1, v0, v1, z0, color) => {
    const nu = Math.max(2, Math.round((x1 - x0) * 3)), pos = [], idx = [];
    for (let i = 0; i <= nu; i++) {
      const x = x0 + (x1 - x0) * i / nu;
      for (const [v, out] of [[v0, 0], [v0, 0.14], [(v0 + v1) / 2, 0.17], [v1, 0.14], [v1, 0]]) { const ragged = (i === 0 || i === nu) ? (noise3(x * 9, v * 30, z0) - 0.5) * 0.5 : 0; pos.push(x + ragged, deckY(x) - 0.55 - v * 4.4 + (noise3(x * 1.4, v * 8, 1) - 0.5) * 0.12, sideZ(x, v, z0) + out); }
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < 4; j++) { const p = i * 5 + j, q = p + 5; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    for (const e of [0, nu * 5]) idx.push(e, e + 1, e + 2, e, e + 2, e + 3, e, e + 3, e + 4);
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); const f = q.toNonIndexed(); f.computeVertexNormals(); planks.push(paint(f, color));
  };
  for (let k = 0; k < 11; k++) {
    let x = 17.5 + rr() * 1.5;
    while (x < 31) {
      const len = 2.5 + rr() * 4, x1 = Math.min(31.5, x + len), hole = k > 1 && k < 9 && rr() < 0.17;
      if (!hole) strake(x, x1 - 0.07, k / 11 + 0.008, (k + 1) / 11 - 0.008, 22.3, ['#4a2c16', '#38210f', '#5a3a1c', '#2e2416'][(k + Math.round(x)) % 4]);
      x = x1;
    }
  }
  // 舷の太い縁と肋材
  for (const [v, r] of [[0, 0.17], [0.36, 0.11]]) { const pts = Array.from({ length: 16 }, (_, i) => { const x = 17.2 + i * 0.96; return [x, deckY(x) - 0.55 - v * 4.4, sideZ(x, v, 22.3) + 0.16]; }); planks.push(limb(pts, r, r, '#6a4420', '#6a4420', 48, 8)); }
  for (let x = 18; x < 31; x += 1.9) planks.push(limb([0, 0.25, 0.5, 0.75, 1].map((v) => [x, deckY(x) - 0.5 - v * 4.4, sideZ(x, v, 22.3) - 0.14]), 0.13, 0.1, '#2e1c0c', '#2e1c0c', 10, 6));
  // 舷窓。緑青の輪と暗いガラス
  for (let x = 19.4; x < 29; x += 2.6) {
    const y = deckY(x) - 1.75, z = sideZ(x, 0.27, 22.3) + 0.2, lit = Math.round(x) % 2 === 0;
    brass.push(part(ring(0.34, 0.09, 10, 28), '#4a8a72', [x, y, z], [-0.25, 0, 0]), part(new THREE.CircleGeometry(0.3, 22), lit ? '#2a7a70' : '#04100e', [x, y, z - 0.02], [-0.25, 0, 0]), part(block(0.56, 0.035, 0.03), '#4a8a72', [x, y, z + 0.02], [-0.25, 0, 0]), part(block(0.035, 0.56, 0.03), '#4a8a72', [x, y, z + 0.02], [-0.25, 0, 0]));
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; brass.push(part(orb(0.035, 6, 4), '#8ab8a0', [x + Math.cos(a) * 0.36, y + Math.sin(a) * 0.35, z + 0.07 - Math.sin(a) * 0.08])); }
  }
  // 貝のかたまりと、垂れる海藻
  for (let c = 0; c < 26; c++) {
    const x = 18 + rr() * 13, v = rr();
    for (let k = 0; k < 9; k++) { const xx = x + (rr() - 0.5) * 0.7, vv = Math.min(1, Math.max(0, v + (rr() - 0.5) * 0.1)), r = 0.03 + rr() * 0.06; shells.push(part(new THREE.ConeGeometry(r, r * 0.9, 7), ['#b8b49a', '#8a8a70', '#d0c8b0'][k % 3], [xx, deckY(xx) - 0.55 - vv * 4.4, sideZ(xx, vv, 22.3) + 0.19], [Math.PI / 2, 0, 0])); }
  }
  for (let i = 0; i < 90; i++) {
    const x = 17.5 + rr() * 14, v = rr() < 0.6 ? 0.02 : 0.38, len = 0.35 + rr() * 1.1, y = deckY(x) - 0.55 - v * 4.4, z = sideZ(x, v, 22.3) + 0.24;
    weeds.push(limb([[x, y, z], [x + (rr() - 0.5) * 0.25, y - len * 0.5, z + 0.12], [x + (rr() - 0.5) * 0.4, y - len, z + 0.05]], 0.05, 0.008, i % 3 ? '#1e5a36' : '#3a7a34', '#8ab85a', 5, 4));
  }
  for (const q of [...planks, ...brass, ...shells, ...weeds]) q.deleteAttribute('uv');
  const wm = live(phys({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), 'hulk', { bump: 'n3(vP*vec3(2.,17.,9.))*.8+n3(vP*23.)*.3', k: 0.045, color: 'diffuseColor.rgb*=.55+.6*n3(vP*vec3(1.6,11.,7.))+.3*n3(vP*19.);{float mo=smoothstep(.55,.78,n3(vP*1.6+3.)*.7+n3(vP*7.)*.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.17,.12)*(.6+n3(vP*17.)),mo);}', caustic: 0.9 });
  g.add(near(shade(new THREE.Mesh(mergeGeometries(planks), wm)), 24, 8, 21, 30), near(joined([...brass, ...shells], vmat(0.4, 0.35)), 24, 8, 21, 28), near(joined(weeds, live(phys({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), 'weed', { move: 'transformed.x+=sin(uT*1.3+position.x*3.+position.y*2.)*.05;', caustic: 0.6, glowing: 'totalEmissiveRadiance+=diffuseColor.rgb*.15;' })), 24, 8, 21, 28));
}

// 暗い深さでは影がほとんど見えないので、描く三角形を節約する
const noShadow = (g, make) => { const n = g.children.length; make(); for (const c of g.children.slice(n)) c.traverse((o) => (o.castShadow = false)); };
function wreck(g, rr, anim) {
  const wood = '#3a2414', moss = '#21503c', l = [];
  for (let i = 0; i < 11; i++) {
    const x = 15.5 + i * 1.35;
    for (const [z, s] of [[13.7, -1], [22.4, 1]]) {
      if (s > 0 && x < 24) continue;
      const pts = [[x, 10.6 - (x > 25 ? 1.4 : 0), z], [x, 8.6, z + s * 0.9], [x, 6.6, z + s * 0.5], [x, 5.4, z - s * 1]].map((v) => new THREE.Vector3(...v));
      l.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.14, 5), i % 3 ? wood : moss));
    }
  }
  for (let i = 0; i < 6; i++) l.push(part(block(10 - i, 0.26, 0.18), i % 2 ? wood : '#4a3018', [21, 9.2 - i * 0.6, 18.6 - i * 0.25], [0, 0, -0.12]));
  l.push(part(pole(0.18, 0.26, 5.5, 8), wood, [13.8, 9.5, 20.4], [0.5, 0, 1.25]), part(pole(0.11, 0.11, 2.6, 8), '#59665c', [23, 6.6, 24.2]), part(ring(0.9, 0.11, 6, 24, Math.PI), '#59665c', [23, 6.3, 24.2], [0, 0, Math.PI]), part(pole(0.08, 0.08, 1.2, 6), '#59665c', [23, 7.7, 24.2], [0, 0, Math.PI / 2]), part(ring(0.3, 0.07, 6, 18), '#59665c', [23, 8.1, 24.2]));
  { const hull_ = joined(l, vmat(0.85)); hull_.castShadow = false; g.add(near(hull_, 22, 8, 19, 34)); }
  hulk(g, rr);
  // 船首の丸窓の奥に眠る金の山と魚（かくれた楽しみ）
  const gold = []; for (let i = 0; i < 120; i++) { const a = rr() * TAU, q = Math.sqrt(rr()) * 1.3; gold.push([26.5 + Math.cos(a) * q, 5.3 + (1.3 - q) * 0.7 * rr(), 24 + Math.sin(a) * q * 0.8, [rr(), a, rr()]]); }
  g.add(inst(pole(0.14, 0.14, 0.05, 8), std('hoard', { color: '#ffd04a', metalness: 1, roughness: 0.3, emissive: lin('#a06a00'), emissiveIntensity: 0.8 }), gold));
  const sleeper = new THREE.Mesh(fishGeo(), std('sleeper', { color: '#ff7a9a', roughness: 0.4, emissive: lin('#ff4a7a'), emissiveIntensity: 0.3 })); sleeper.scale.setScalar(2); sleeper.position.set(26.5, 6.3, 24); sleeper.rotation.z = 0.15; g.add(sleeper);
}

// 道の下の崖と海底。高さで色が変わる
function depths(g, anim, rr) {
  const zones = [
    { x: [-4, 14], z: [-7, 0], y: 12, cols: ['#6e6258', '#8a765c', '#4e5458', '#9a8668'], top: '#4a7a4a', n: 12, r: 1.6, d: 4 },
    { x: [-8, 3], z: [8, 20], y: 7, cols: ['#2a5660', '#44706a', '#1d3e56', '#6a5460'], top: '#3a7048', n: 14, r: 2, d: 4 },
    { x: [6, 20], z: [20, 30], y: 3, cols: ['#163446', '#22505a', '#0f2434'], top: '#1d5044', n: 14, r: 2.2, d: 4 },
    { x: [32, 46], z: [13, 22], y: 0.5, cols: ['#231618', '#40241e', '#171014'], top: '#4a3010', n: 14, r: 1.9, d: 4 },
    { x: [18, 40], z: [34, 42], y: -3, cols: ['#0e1c32', '#182c4a'], n: 16, r: 2.6, d: 4 },
    { x: [57, 66], z: [18, 36], y: -1, cols: ['#0e1c32', '#1a3854'], n: 14, r: 2.1, d: 4 },
    { x: [42, 52], z: [13, 20], y: -1, cols: ['#0e1c32', '#1a3854'], n: 6, r: 1.7, d: 4 },
  ];
  const front = [];
  zones.forEach((q, k) => {
    const l = [];
    for (let i = 0; i < q.n; i++) {
      const x = q.x[0] + rr() * (q.x[1] - q.x[0]), z = q.z[0] + rr() * (q.z[1] - q.z[0]), r = q.r * (0.55 + rr() * 0.8), sy = 0.8 + rr() * 1.6;
      const low = rr() * 2, low2 = rr();
      if (k === 3 && x < 40 && z < 19.5) { pillar(front, x, z, r * 0.9, q.y + 0.8 - low, 300 + i * 7); continue; }
      l.push(put(rock(r, k * 100 + i, q.cols, 1, sy, 1, q.d, q.top), [x, q.y - r - low, z]));
      l.push(put(rock(r * 0.45, k * 100 + i + 50, q.cols, 1, 1.3, 1, q.d - 2, q.top), [x + r * 0.8, q.y - r * 2 - low2, z + r * 0.6]));
    }
    const cx = (q.x[0] + q.x[1]) / 2, cz = (q.z[0] + q.z[1]) / 2, wide = q.x[1] - q.x[0] > q.z[1] - q.z[0];
    for (const side of [false, true]) { const half = l.filter((b) => { b.computeBoundingSphere(); const c = b.boundingSphere.center; return (wide ? c.x > cx : c.z > cz) === side; }); if (!half.length) continue; const m = joined(half, rockMat('d')); m.castShadow = false; g.add(near(m, cx, q.y - 3, cz, 34)); }
  });
  rocky(g, front, 37, -1, 16);
  // 海の底
  const bed = shade(new THREE.Mesh(new THREE.PlaneGeometry(600, 600, 64, 64), live(phys({ color: '#0a1a2c', roughness: 1 }), 'bed', { bump: 'n3(vP*1.2)*1.5+n3(vP*4.)*.4', k: 0.2, glowing: 'totalEmissiveRadiance+=vec3(0.,.012,.038)*smoothstep(.48,.8,n3(vP*.2)*.7+n3(vP*.9)*.3)+vec3(.03,.16,.2)*smoothstep(.86,.95,n3(vP*2.3))*smoothstep(.55,.75,n3(vP*.16+7.));' })));
  const p = bed.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 0.23) * Math.cos(p.getY(i) * 0.19) * 1.4 + Math.sin(p.getX(i) * 0.71 + p.getY(i) * 0.53) * 0.4);
  bed.geometry.computeVertexNormals(); bed.rotation.x = -Math.PI / 2; bed.position.set(25, -8, 15); bed.castShadow = false; g.add(underSea(bed, anim));
  // 光の筋
  const ray = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  ray.onBeforeCompile = (s) => {
    s.uniforms.uT = U.uT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;varying vec3 vRn;varying vec3 vRv;').replace('#include <project_vertex>', '#include <project_vertex>\nvR=position;vRn=normalize(normalMatrix*normal);vRv=-mvPosition.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT;varying vec3 vR;varying vec3 vRn;varying vec3 vRv;\n' + NOISE).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=pow(abs(dot(normalize(vRn),normalize(vRv))),2.)*(.35+1.3*n3(vec3(atan(vR.z,vR.x)*4.,uT*.35,vR.y*.04)));');
  };
  ray.customProgramCacheKey = () => 'umiray';
  [[2, -6], [9, -3], [-6, 7], [14, 4], [-2, 14], [21, 8], [8, 24], [7, 13], [13, 16]].forEach(([x, z], i) => {
    const beam = new THREE.CylinderGeometry(0.15, 1.1 + (i % 3) * 0.5, 24, 18, 8, true), bp = beam.attributes.position, bc = new Float32Array(bp.count * 3), tone = lin('#9fe8ff');
    for (let k = 0; k < bp.count; k++) { const v = Math.pow(smooth((bp.getY(k) + 12) / 22), 2) * 1.6; const w = v * smooth((5.6 - bp.getY(k)) / 4); bc.set([tone.r * w, tone.g * w, tone.b * w], k * 3); }
    beam.setAttribute('color', new THREE.BufferAttribute(bc, 3));
    const m = fx(new THREE.Mesh(beam, ray)); m.position.set(x, 12, z); m.rotation.z = -0.16; g.add(m);
    anim.push((t, w) => { m.rotation.x = Math.sin(t * 0.4 + i) * 0.05; m.visible = U.uDawn.value < 0.5 && !(w.ball.y > 15 && w.ball.x > 46); });
  });
}

// クジラを降りる桟橋。脚は海の中まで届き、筋かいと綱と灯りがある
function pier(g, anim) {
  const wood = '#6a3c1e', wood2 = '#8a5428', rope = '#d8bc84', l = [];
  const post = (x, z, top) => {
    l.push(part(pole(0.15, 0.21, top - 11, 12), wood, [x, (top + 11) / 2, z]), part(pole(0.17, 0.17, 0.1, 12), '#3a2414', [x, top + 0.04, z]), part(pole(0.22, 0.22, 1.1, 10), '#2e3a26', [x, 14.3, z]));
    for (let i = 0; i < 4; i++) l.push(part(ring(0.19, 0.035, 5, 14), rope, [x, top - 0.45 - i * 0.075, z], [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 9; i++) { const a = i * 2.3; l.push(part(new THREE.ConeGeometry(0.05, 0.07, 6), '#b8bca8', [x + Math.cos(a) * 0.22, 14.55 + (i % 4) * 0.14, z + Math.sin(a) * 0.22], [Math.sin(a) * 1.57, 0, -Math.cos(a) * 1.57])); }
  };
  // 乗り場の台の脚
  for (const x of [51.2, 54.8]) for (const z of [6.2, 9.8]) post(x, z, 18.9);
  for (const z of [6.2, 9.8]) for (const s of [-1, 1]) l.push(part(line([53 - s * 1.8, 14.7, z], [53 + s * 1.8, 17.9, z], 0.08, 8), wood2));
  // 坂道の脚。道の高さに合わせる
  const way = [[53, 18.62, 4.6], [53.25, 17.95, 2.3], [54, 17.05, 0], [54.95, 16.66, -2.2]];
  way.forEach(([x, y, z], i) => {
    for (const s of [-1, 1]) post(x + s * 1.32, z, y + (i === 3 ? 0.25 : 0));
    l.push(box2(3.1, 0.2, 0.22, wood2, [x, y - 0.42, z]));
    for (const s of [-1, 1]) l.push(part(line([x - s * 1.3, 14.6, z], [x + s * 1.3, y - 0.55, z], 0.055, 6), wood));
    if (i) for (const s of [-1, 1]) { const [px, py, pz] = way[i - 1]; l.push(part(line([px + s * 1.32, py - 0.5, pz], [x + s * 1.32, y - 0.5, z], 0.09, 8), wood2)); const a = [px + s * 1.32, py - 0.3, pz], b = [x + s * 1.32, y - 0.3, z]; l.push(limb([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.45, (a[2] + b[2]) / 2], b], 0.035, 0.035, rope, rope, 12, 5)); }
  });
  for (const q of l) q.deleteAttribute('uv');
  const m = shade(new THREE.Mesh(mergeGeometries(l), live(phys({ vertexColors: true, roughness: 0.62 }), 'pier', { bump: 'n3(vP*vec3(14.,2.,14.))*.6+n3(vP*5.)*.4', k: 0.05, color: 'diffuseColor.rgb*=.65+.55*n3(vP*vec3(9.,1.4,9.))+.2*n3(vP*19.);diffuseColor.rgb*=mix(.45,1.,smoothstep(14.6,15.3,vP.y));' })));
  g.add(m);
  // 先端のランタン
  for (const s of [-1, 1]) {
    const lamp = new THREE.Group(); lamp.position.set(54.95 + s * 1.32, 16.95, -2.2);
    lamp.add(joined([part(pole(0.04, 0.04, 0.6, 8), '#2a2018', [0, 0.25, 0]), part(new THREE.ConeGeometry(0.22, 0.16, 8), '#2a2018', [0, 0.92, 0]), part(pole(0.15, 0.13, 0.05, 8), '#2a2018', [0, 0.56, 0])], vmat(0.4, 0.6)));
    const fire = new THREE.Mesh(pole(0.11, 0.1, 0.24, 8), glow('#ffb24a', 2.2)); fire.position.y = 0.71; lamp.add(fire);
    g.add(lamp);
  }
  anim.push((t, w) => { g.visible = w.ball.x > 40 && w.ball.z < 24; });
}

const noCast = (m) => { m.receiveShadow = true; return m; };

// 珊瑚の庭。枝さんご、テーブルさんご、脳さんご、筒の海綿、いそぎんちゃく、うみうちわ、海藻
function reef(g, anim, rr) {
  const hard = [], soft = [], cols = ['#f0445a', '#f08428', '#b44ac8', '#eab830', '#22ae9a', '#f0649a'];
  const spots = [[4.2, 7.5, 13.9], [9.8, 8, 13.9], [9.9, 10.6, 13.6], [4.4, 11.6, 13.4], [5, 14, 12.6], [6.6, 16.8, 12], [10.4, 12.6, 12.4], [11.8, 13.2, 11.6], [9.4, 17.5, 11.6], [12.2, 18.2, 11], [13.6, 13, 11], [3.6, 9.6, 13.4], [14.2, 18.4, 10.6]];
  const tentacles = [];
  spots.forEach(([x, z, y], i) => {
    hard.push(put(rock(0.95 + rr() * 0.45, 300 + i, ['#5a5250', '#76685a', '#44484c', '#86725e'], 1.1, 1.5, 1.1, 6, '#86705c'), [x, y - 1.9, z]));
    const top = y - 0.7;
    { const many = i % 3 === 0 ? 5 : 1; for (let k = 0; k < many; k++) branch(soft, x + (rr() - 0.5) * 1.3, top - 0.15, z + (rr() - 0.5) * 1.3, 0.55 + rr() * 0.4, 0.1, cols[(i + k) % 6], rr); }
    if (i % 3 === 1) {
      // テーブルさんご。ひらいた皿とこまかい枝先
      for (const [dx, dy, r] of [[0.55, 0.45, 1.05], [-0.35, -0.05, 0.75]]) {
        const cx = x + dx, cy = top + dy, cz = z + dx * 0.6, c = cols[(i + (dx > 0 ? 3 : 1)) % 6];
        soft.push(limb([[cx, cy - 0.7, cz], [cx, cy - 0.3, cz], [cx, cy, cz]], 0.17, 0.3, c, c, 4, 8));
        const d = new THREE.CylinderGeometry(r, r * 0.35, 0.13, 36, 1); const p = d.attributes.position;
        for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getZ(k), p.getX(k)), q = 1 + Math.sin(a * 7 + i) * 0.08 + Math.sin(a * 17) * 0.05; p.setXYZ(k, p.getX(k) * q, p.getY(k), p.getZ(k) * q); }
        d.computeVertexNormals(); soft.push(part(d.toNonIndexed(), c, [cx, cy + 0.04, cz]));
        for (let k = 0; k < 60; k++) { const a = k * 2.4, q = Math.sqrt((k + 0.5) / 60) * r * 0.96; soft.push(part(new THREE.ConeGeometry(0.035, 0.12, 4), k % 3 ? c : '#ffe4c8', [cx + Math.cos(a) * q, cy + 0.15, cz + Math.sin(a) * q])); }
      }
    }
    if (i % 3 === 2) {
      // いそぎんちゃく
      const c = cols[(i + 4) % 6], base = [x + 0.3, top - 0.1, z + 0.2];
      soft.push(part(pole(0.3, 0.4, 0.45, 20), '#7a3a5a', base));
      for (let k = 0; k < 44; k++) { const a = k * 2.4, q = Math.sqrt((k + 0.5) / 44), h = 0.5 - q * 0.12 + rr() * 0.14; tentacles.push(limb([[base[0] + Math.cos(a) * q * 0.3, base[1] + 0.2, base[2] + Math.sin(a) * q * 0.3], [base[0] + Math.cos(a) * q * 0.45, base[1] + 0.2 + h * 0.7, base[2] + Math.sin(a) * q * 0.45], [base[0] + Math.cos(a) * q * 0.68, base[1] + 0.2 + h, base[2] + Math.sin(a) * q * 0.68]], 0.045, 0.028, c, '#fff0d8', 4, 5)); }
    }
  });
  for (let i = 0; i < 13; i++) {
    const [x, z, y] = spots[i];
    // 脳さんご。うねる溝
    if (i % 2 === 0) {
      const b = new THREE.IcosahedronGeometry(0.34 + rr() * 0.16, 7), p = b.attributes.position, c = new Float32Array(p.count * 3), hi = lin(i % 4 ? '#c8b040' : '#48a878'), lo = hi.clone().multiplyScalar(0.25), q = new THREE.Color();
      for (let k = 0; k < p.count; k++) { const a = p.getX(k), bb = p.getY(k), d = p.getZ(k), w = Math.sin(noise3(a * 5 + i, bb * 5, d * 5) * 26); p.setXYZ(k, a * (1 + w * 0.045), bb * (0.75 + w * 0.035), d * (1 + w * 0.045)); q.copy(lo).lerp(hi, smooth(w * 0.8 + 0.55)); c.set([q.r, q.g, q.b], k * 3); }
      b.setAttribute('color', new THREE.BufferAttribute(c, 3)); b.computeVertexNormals(); soft.push(put(b, [x - 0.75, y - 0.75, z + 0.65]));
    } else {
      // 筒の海綿
      const c = cols[(i + 2) % 6];
      for (let k = 0; k < 4; k++) {
        const h = 0.8 + rr() * 0.9, r = 0.14 + rr() * 0.1;
        const s = new THREE.LatheGeometry([[r * 0.6, 0], [r, h * 0.3], [r * 0.85, h * 0.7], [r * 1.2, h], [r * 0.85, h * 1.02], [r * 0.65, h * 0.75], [r * 0.05, h * 0.55]].map((v) => new THREE.Vector2(...v)), 11);
        soft.push(part(s.toNonIndexed(), c, [x + 0.6 + (k % 2) * 0.28 - (k > 1 ? 0.14 : 0), y - 1.05, z + 0.5 + (k > 1 ? 0.26 : 0)], [(rr() - 0.5) * 0.35, 0, (rr() - 0.5) * 0.35]));
      }
    }
    // うみうちわ
    if (i % 4 === 1) { const c = cols[(i + 1) % 6], at0 = [x - 0.6, y - 1, z - 0.5]; const fan = (p, ang, len, th, d) => { const e = [p[0] + Math.sin(ang) * len * 0.7, p[1] + Math.cos(ang) * len, p[2] - Math.sin(ang) * len * 0.7]; soft.push(limb([p, e], th, th * 0.7, c, c, 1, 5)); if (d) for (const s of [-0.55, 0.05, 0.6]) fan(e, ang + s + (rr() - 0.5) * 0.2, len * 0.72, th * 0.7, d - 1); }; fan(at0, 0, 0.55, 0.05, 3); }
    // ひとで
    if (i % 3 === 0) { const sp = [x + 0.9, y - 0.55, z + 0.3]; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; soft.push(limb([sp, [sp[0] + Math.cos(a) * 0.18, sp[1] + 0.05, sp[2] + Math.sin(a) * 0.18], [sp[0] + Math.cos(a) * 0.38, sp[1] - 0.02, sp[2] + Math.sin(a) * 0.38]], 0.085, 0.02, '#f0642a', '#ffb060', 4, 7)); } soft.push(part(orb(0.1, 10, 8), '#f0642a', sp, null, [1, 0.7, 1])); }
  }
  for (const q of [...soft, ...tentacles]) q.deleteAttribute('uv');
  const hm = new THREE.Mesh(mergeGeometries(hard), rockMat('d')); hm.receiveShadow = true;
  const sm = noCast(new THREE.Mesh(mergeGeometries(soft), live(phys({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide, sheen: 0.6, sheenColor: lin('#ffb0c0') }), 'coral', { bump: 'n3(vP*19.)*.6+n3(vP*41.)*.4', k: 0.018, color: 'diffuseColor.rgb*=.72+.56*n3(vP*5.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.85,.7),step(.8,n3(vP*23.))*.45);', caustic: 0.8, glowing: 'totalEmissiveRadiance+=diffuseColor.rgb*.09;' })));
  const tm = new THREE.Mesh(mergeGeometries(tentacles), live(phys({ vertexColors: true, roughness: 0.35 }), 'tent', { move: '{float s=sin(uT*1.6+position.x*3.+position.z*4.+position.y*5.)*.045;transformed.x+=s;transformed.z+=s*.7;}', caustic: 0.7, glowing: 'totalEmissiveRadiance+=diffuseColor.rgb*.2;' }));
  g.add(near(hm, 9, 11, 13, 30), near(sm, 9, 12, 13, 28), near(tm, 9, 12, 13, 28));
  // 海藻。葉のうねる長いもの
  const leaf = new THREE.PlaneGeometry(0.26, 3, 2, 14); leaf.translate(0, 1.5, 0);
  const p = leaf.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); p.setXYZ(i, x * (1 - y / 3.5) * (1 + 0.45 * Math.sin(y * 7)) + Math.sin(y * 2.4) * 0.2, y, Math.cos(y * 1.8) * 0.14 + Math.abs(x) * 0.5); }
  leaf.computeVertexNormals();
  const kelp = [], clumps = [[3.4, 13.5, 11.2], [6, 18.6, 9.5], [13, 19.4, 9], [10.6, 6, 12], [-1, 9, 9], [20, 23.5, 5.6], [17, 20, 7.4], [31, 16.4, 6]];
  for (const [x, z, y] of clumps) for (let i = 0; i < 18; i++) { const k = 0.5 + rr() * 0.9; kelp.push([x + (rr() - 0.5) * 2, y, z + (rr() - 0.5) * 2, [0, rr() * TAU, 0], [k, k, k], ['#3a9a4a', '#7ab83a', '#1f7a66', '#8a7a24'][i % 4]]); }
  const km = live(phys({ color: '#fff', roughness: 0.45, side: THREE.DoubleSide, emissive: lin('#0a2a14'), emissiveIntensity: 0.6 }), 'kelp', { move: 'transformed.x+=sin(uT*1.4+position.y*1.3+instanceMatrix[3].x)*position.y*.12;', caustic: 0.8 });
  g.add(near(inst(leaf, km, kelp), 12, 9, 15, 30));
}

// 岩の岸壁。pts に沿って立ち、足もとほど手前へせり出す。縦の張り出しと横の地層
const cliffMat = () => (mats.cliff ||= live(phys({ vertexColors: true, roughness: 0.9, }), 'canyon', { bump: 'n3(vP*1.7)*.9+n3(vP*5.)*.45+n3(vP*13.)*.15', k: 0.2, color: 'diffuseColor.rgb*=.55+.6*n3(vP*.9)+.35*n3(vP*3.7);', rim: 1.1, glowing: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.1,.3,.55)*smoothstep(-7.,7.,vP.y);' }));
const CLIFF = ['#203654', '#2e4c6c', '#182a46', '#38566e'];
// 海の底から top まで立つ岩の柱。頭の脇に小さな岩を一つ
function pillar(list, x, z, r, top, seed) {
  const half = (top + 8) / 2;
  list.push(put(rock(r, seed, CLIFF, 1, half / r, 1, 4), [x, -8 + half * 0.92, z], [0, seed % 6, 0]), put(rock(r * 0.62, seed + 3, CLIFF, 1.15, 0.9, 1.15, 2), [x + r * 0.55, top - 1.8 - (seed % 3) * 0.6, z + r * 0.45], [0, seed % 5, 0]));
}
const rocky = (g, list, x, y, z) => { const m = new THREE.Mesh(mergeGeometries(list), cliffMat()); m.castShadow = false; g.add(near(m, x, y, z, 34)); };

// 船尾の箱の角。根もとから岩を積み、はがれた船板を斜めに掛ける
function sternCorner(g) {
  const l = [], wood = [], rr = rng(777);
  [[33.5, 22.3, 1.25, 5.2, 901], [34.1, 20.6, 1.0, 3.4, 905], [33.6, 19.0, 1.15, 4.4, 910], [34.3, 22.9, 0.9, 1.6, 913]].forEach((q) => pillar(l, ...q));
  l.push(put(rock(0.85, 920, CLIFF, 1.1, 1.3, 1, 4), [33.3, 5.5, 22.4], [0, 1, 0.3]), put(rock(0.6, 921, CLIFF, 1, 1.2, 1.2, 2), [33.4, 4.6, 20.7], [0.4, 2, 0]));
  for (const q of l) { const c = q.attributes.color.array; for (let i = 0; i < c.length; i += 3) { c[i] *= 0.95; c[i + 1] *= 0.74; c[i + 2] *= 0.62; } }
  rocky(g, l, 33, 4, 21);
  for (const [x, y, z, tilt, len] of [[33.1, 8.3, 20.2, 1.56, 3.4], [33.16, 7.6, 21.2, 1.82, 3.9], [33.1, 7.0, 19.7, 1.5, 2.6], [33.2, 6.4, 21.2, 1.22, 3.4], [33.35, 6.4, 22.45, 0.3, 3.2]]) {
    const q = new THREE.BoxGeometry(0.13, len, 0.44, 1, 8, 2), p = q.attributes.position;
    for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i)) > len / 2 - 0.01) p.setY(i, p.getY(i) * (1 - rr() * 0.55));
    q.computeVertexNormals(); wood.push(paint(put(q, [x, y, z], [tilt, 0, 0]), ['#5c3c22', '#44301e', '#6e4a2a'][wood.length % 3]));
  }
  const m = new THREE.Mesh(mergeGeometries(wood), live(phys({ vertexColors: true, roughness: 0.8 }), 'plank', { bump: 'n3(vP*vec3(9.,2.,14.))*.8+n3(vP*23.)*.25', k: 0.09, color: 'diffuseColor.rgb*=.75+.45*n3(vP*vec3(8.,1.5,12.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.14,.1),smoothstep(.55,.75,n3(vP*2.3))*.7);', rim: 0.8 }));
  m.castShadow = false; g.add(near(m, 33, 6, 21, 34));
  const coral = [];
  branch(coral, 33.7, 5.3, 22.6, 0.5, 0.085, '#b8506a', rr, 3); branch(coral, 34.0, 3.3, 20.7, 0.45, 0.07, '#c87a3a', rr, 3);
  g.add(near(joined(coral, vmat(0.7)), 34, 5, 22, 34));
}

function cliff(pts, height, tone, seed) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))), len = curve.getLength(), n = Math.round(len / 4.2), rr = rng(seed), at = new THREE.Vector3(), d = new THREE.Vector3(), parts = [[], [], [], []], cols = ['#203654', '#2e4c6c', '#182a46', '#38566e'];
  for (let i = 0; i <= n; i++) {
    const u = i / n; curve.getPointAt(u, at); curve.getTangentAt(u, d);
    const sign = -d.z * (48 - at.x) + d.x * (10 - at.z) > 0 ? 1 : -1, out = (rr() - 0.5) * 2.4, x = at.x - d.z * sign * out, z = at.z + d.x * sign * out;
    const top = height - 3 + rr() * 5.5 * (0.4 + 0.6 * smooth(Math.min(u, 1 - u) * 5)), r = 2.5 + rr() * 0.9, half = (top + 8) / 2;
    const add = (q, p, turn) => { const col = q.attributes.color; for (let k = 0; k < col.array.length; k++) col.array[k] *= tone; parts[Math.min(3, (u * 4) | 0)].push(put(q, p, [0, turn, 0])); };
    add(rock(r, seed + i * 7, cols, 1, half / r, 1, 4), [x, -8 + half * 0.92, z], rr() * 6);
    add(rock(r * 0.62, seed + i * 7 + 3, cols, 1.15, 0.9, 1.15, 2), [x - d.z * sign * r * 0.6, top - 2.4 - rr() * 2.5, z + d.x * sign * r * 0.6], rr() * 6);
  }
  return parts.filter((p) => p.length).map((p) => mergeGeometries(p));
}

// クジラの谷の奥。うっすら見える岩の柱と、光る生き物の群れ
function canyon(g, anim) {
  const l = [], rr = rng(404), cols = ['#14243e', '#1e3654', '#0e1a30', '#26405a'];
  // 二重の岸壁。手前の壁の奥に、もっと高く暗い壁
  l.push(...cliff([[20, 17], [27, 6], [35, -3], [45, -9], [56, -7], [66, 2], [70, 12]], 3.5, 0.9, 31), ...cliff([[8, 14], [18, -2], [30, -14], [45, -20], [62, -17], [76, -4], [80, 12]], 7, 0.45, 57));
  const cm = cliffMat();
  for (const q of l) { const m = new THREE.Mesh(q, cm); m.castShadow = false; g.add(near(m, 46, 0, 2, 40)); }
  // 光る粒の帯と、群れで泳ぐ小さな光
  const dust = [], shoal = [];
  for (let i = 0; i < 500; i++) { const c = [[43, 6, 12], [36, 2, 4], [46, 9, 3], [39, 0, 18], [50, 3, 8], [47, 12, 12]][i % 6]; dust.push([c[0] + (rr() - 0.5) * 9, c[1] + (rr() - 0.5) * 4, c[2] + (rr() - 0.5) * 9]); }
  for (let i = 0; i < 260; i++) shoal.push([i < 150 ? 44 : 40, i < 150 ? 7.5 : 13, i < 150 ? 9 : 17]);
  g.add(near(motes(dust, 'c.x+=sin(uT*.3+seed.x*30.)*.5;c.y+=sin(uT*.4+seed.y*30.)*.4;s=.02+.07*pow(seed.z,4.);a=.25+.6*pow(max(sin(uT*(.6+seed.y)+seed.x*20.),0.),4.);mixk=step(.86,seed.w);', { colors: ['#4ae0ff', '#ff7ad8'] }), 44, 5, 12, 36));
  g.add(near(motes(shoal, 'float an=uT*.22+seed.x*2.2;float rr_=3.4+seed.y*1.6;c+=vec3(cos(an)*rr_,sin(an*3.+seed.z)*.5+(seed.z-.5)*1.6,sin(an)*rr_*.75);s=.045+.035*seed.w;a=.45+.35*sin(uT*3.+seed.y*30.);', { colors: ['#6affd0', '#8ac8ff'], soft: 1 }), 44, 8, 11, 34));
}

// 熱水の谷の煙突と、管虫の群れ、光る割れ目
// 噴き出し口の奥の赤熱。まん中が明るく、ふちで消える
function mouthGlow() {
  const g = new THREE.CircleGeometry(0.3, 18).rotateX(-Math.PI / 2), n = g.attributes.position.count, c = new Float32Array(n * 3), hot = lin('#ff7a1a').multiplyScalar(1.5);
  c.set([hot.r, hot.g, hot.b], 0); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}

function vents(g, anim, rr) {
  const cols = ['#2e1e20', '#5a2c1c', '#1e161c', '#76481e'], l = [], mouths = [], rocks = [], worms = [];
  [[27, 30.5, 5.4], [30, 32.5, 3.4], [34.5, 32, 6.2], [38, 33, 3.8], [42, 32, 5], [35, 21, 4], [39, 22.5, 5.6], [42.5, 20.4, 3], [27.5, 26, 3], [44.5, 33.5, 3.6]].forEach(([x, z, h], i) => {
    const base = -5, tall = h - base;
    l.push(put(stack(tall, 0.75, 500 + i, 22, 34), [x, base, z])); mouths.push([x, h - 0.05, z]);
    for (let k = 0; k < 2; k++) { const a = rr() * TAU, hh = tall * (0.45 + rr() * 0.3), dx = Math.cos(a) * 0.85, dz = Math.sin(a) * 0.85; l.push(put(stack(hh, 0.36, 700 + i * 3 + k, 12, 16), [x + dx, base, z + dz])); if (k === 0) mouths.push([x + dx, base + hh, z + dz]); }
    rocks.push(put(rock(1.3, 520 + i, cols, 1.2, 0.5, 1.2, 3, '#8a6a1a'), [x, -0.2, z]));
    // 管虫は煙突の中ほどに張りつく
    for (let k = 0; k < 4; k++) { const a = 0.3 + rr() * 2.2 - 0.6, y = h - 2.2 - rr() * 2.4; worms.push([x + Math.cos(a) * 0.8, y, z + Math.sin(a) * 0.8, [Math.sin(a) * 0.5, rr() * TAU, -Math.cos(a) * 0.5], [1, 1, 1].map(() => 0.8 + rr() * 0.5)]); }
  });
  for (const [x, y, z] of [[33.2, 2.6, 30.6], [36.3, 4.2, 30.5], [39.6, 4.2, 25.5], [33, 2.6, 25.3], [44, 2.4, 30.5], [29, 2.6, 30.5]]) { rocks.push(put(rock(0.55, 600 + x | 0, cols, 1.3, 0.8, 1, 4, '#8a6a1a'), [x, y - 0.4, z])); for (let k = 0; k < 4; k++) worms.push([x + (rr() - 0.5) * 0.8, y - 0.2, z + (rr() - 0.5) * 0.6, [(rr() - 0.5) * 0.5, rr() * TAU, (rr() - 0.5) * 0.5], [1, 1, 1].map(() => 0.6 + rr() * 0.4)]); }
  const m = new THREE.Mesh(mergeGeometries(l), ventMat()); m.receiveShadow = true;
  const rk = joined(rocks, rockMat('d')); rk.castShadow = false;
  const tube = [], wr = rng(88);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, r = 0.05 + i * 0.028, h = 0.45 + wr() * 0.6, top = [Math.cos(a) * r * 2.3, h, Math.sin(a) * r * 2.3];
    tube.push(limb([[Math.cos(a) * r, 0, Math.sin(a) * r], [top[0] * 0.55, h * 0.55, top[2] * 0.55], top], 0.042, 0.034, '#c8bcae', '#f4ece0', 3, 5));
    for (let k = 0; k < 4; k++) { const b = k / 4 * TAU; tube.push(limb([top, [top[0] + Math.cos(b) * 0.07, h + 0.13 + (k % 2) * 0.05, top[2] + Math.sin(b) * 0.07]], 0.034, 0.008, '#d8141e', '#ff6a3a', 1, 3)); }
  }
  for (const q of tube) q.deleteAttribute('uv');
  const wm = live(phys({ vertexColors: true, roughness: 0.4 }), 'worm', { move: '{float s=sin(uT*1.1+instanceMatrix[3].x*3.+instanceMatrix[3].z)*.09*position.y*position.y;transformed.x+=s;transformed.z+=s*.6;}', glowing: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.28,.1,.08);' });
  anim.push(() => { wm.visible = U.uDawn.value < 0.01; });
  g.add(near(m, 36, 2, 28, 34), near(rk, 36, 0, 28, 34), near(inst(mergeGeometries(tube), wm, worms), 36, 2, 28, 30));
  g.add(near(inst(mouthGlow(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), mouths), 36, 4, 28, 34));
  g.add(near(smoke(mouths, 30, 4.6), 36, 4, 28, 34), near(embers(mouths, 9), 36, 4, 28, 34));
  for (const [x, y, z, s] of [[29.7, 3.03, 27.6, 1.9], [32.2, 3.03, 25.4, 1.6]]) g.add(underSea(pool(x, y, z, s, '#ff5a10', x | 0, 0.4), anim));
  // 瓶に入った手紙（かくれた楽しみ）
  const bottle = [part(pole(0.16, 0.16, 0.5, 12), '#5ae0a0', [0, 0, 0]), part(pole(0.06, 0.1, 0.2, 10), '#5ae0a0', [0, 0.33, 0]), part(pole(0.07, 0.07, 0.08, 8), '#c89a5a', [0, 0.46, 0]), part(pole(0.08, 0.08, 0.34, 8), '#fff2c8', [0, -0.02, 0])];
  const b = joined(bottle, std('bottle', { vertexColors: true, roughness: 0.1, emissive: lin('#1a5a40'), emissiveIntensity: 0.9 })); b.position.set(28.3, 3.3, 28.9); b.rotation.z = 1.2; g.add(underSea(b, anim));
  g.add(underSea(joined([put(rock(0.9, 77, cols, 1, 0.6, 1, 6), [28.2, 2.3, 28.9])], rockMat('d')), anim));
}

// 深海の平原の、光る草、ひかるくらげ、古い潜水帽に住むたこ
function abyss(g, anim, rr) {
  const stems = [], tips = [], cols = ['#2affd0', '#6a8aff', '#ff4ac8', '#c8ff4a'];
  const around = () => { for (;;) { const x = 42 + rr() * 20, z = 17 + rr() * 22; if (!(x > 45.4 && x < 56.6 && z > 18 && z < 32.6) && !(x < 47 && z > 25 && z < 31)) return [x, z]; } };
  for (let i = 0; i < 150; i++) {
    const [x, z] = around(), h = 0.4 + rr() * 1.3, y = -1.6 + rr() * 2.2, c = cols[Math.floor(rr() * 4)];
    stems.push([x, y + h / 2, z, [rr() * 0.3, 0, rr() * 0.3], [1, h, 1], c]); tips.push([x, y + h, z, null, [1, 1, 1], c]);
  }
  const lit = new THREE.MeshBasicMaterial({ color: lin('#ffffff').multiplyScalar(2.1) });
  g.add(inst(pole(0.015, 0.03, 1, 3, true), new THREE.MeshBasicMaterial({ color: '#2e3c56' }), stems), inst(orb(0.062, 6, 4), lit, tips));
  [['#ff6ad8', 0.6, 47, 4.4, 20], ['#5affe0', 0.8, 58.5, 3, 26], ['#8a9aff', 0.5, 44, 4.6, 33], ['#5ab8ff', 0.45, 56.5, 6.5, 18], ['#c8ff6a', 0.4, 40, 5.5, 24], ['#ff8a5a', 0.55, 51, 8, 14], ['#5affe0', 0.45, 45, 9.6, 17]].forEach(([c, s, x, y, z], i) => {
    const j = jelly(c, s, anim, i); g.add(j); anim.push((t) => { j.position.set(x + Math.sin(t * 0.3 + i) * 0.4, y + Math.sin(t * 0.8 + i * 2) * 0.35, z); });
  });
  const l = [part(orb(0.66, 24, 16), '#c8862a', [0, 0.55, 0]), part(pole(0.78, 0.88, 0.25, 24), '#8a5a20', [0, 0.1, 0]), part(ring(0.3, 0.09, 8, 24), '#ffd070', [0.46, 0.6, 0.46], [0, Math.PI / 4, 0]), part(new THREE.CircleGeometry(0.28, 20), '#04121c', [0.47, 0.6, 0.47], [0, Math.PI / 4, 0])];
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; l.push(part(orb(0.07), '#ffd070', [Math.cos(a) * 0.82, 0.2, Math.sin(a) * 0.82])); }
  for (let i = 0; i < 6; i++) { const a = 0.2 + i * 0.3; const pts = [[0.5, 0.45], [0.8, 0.2], [1.2, 0.05], [1.35, 0.25]].map(([r, y], k) => new THREE.Vector3(Math.cos(a + k * 0.1) * r, y, Math.sin(a + k * 0.1) * r)); l.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.07, 6), '#e86a8a')); }
  const helmet = joined(l, vmat(0.35, 0.4)); helmet.position.set(56.9, 1.5, 31.4); g.add(helmet);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(orb(0.06), glow('#fff0a0', 2)); e.position.set(57.33 + s * 0.08, 2.14, 31.87 - s * 0.08); g.add(e); }
  g.add(joined([put(rock(1.1, 88, ['#14263c', '#1d3650'], 1, 0.7, 1), [56.9, 0.6, 31.4])], vmat(0.95)));
  angler(g, anim);
}

// 夕日の空の色（空の丸屋根と海の映りで共通）。d は面の座標の向き
const SUNDIR = new THREE.Vector3(-0.5, 0.062, -0.86).normalize();
const SKY = `
const vec3 SUN=vec3(${SUNDIR.x.toFixed(4)},${SUNDIR.y.toFixed(4)},${SUNDIR.z.toFixed(4)});
float CL=1.; // 海の映りでは雲と太陽の輪郭を弱める（波で折れて等高線になる）
vec3 skyC(vec3 d){
  float y=max(d.y,0.);float s=max(dot(d,SUN),0.);float az=max(dot(normalize(d.xz),normalize(SUN.xz)),0.);
  vec3 c=mix(vec3(.93,.34,.19),vec3(.72,.2,.27),smoothstep(.0,.075,y));
  c=mix(c,vec3(.26,.13,.36),smoothstep(.06,.19,y));c=mix(c,vec3(.035,.06,.22),smoothstep(.16,.55,y));
  c=mix(c,vec3(1.25,.55,.12),pow(az,6.)*(1.-smoothstep(.0,.14,y))*.85);
  // 横に長い雲。下の面が夕日に焼ける
  float a=atan(d.z,d.x);vec2 q=normalize(d.xz+vec2(1e-5));
  float n=n3(vec3(q.x*5.,y*60.,q.y*5.))*.55+n3(vec3(q.x*13.,y*150.,q.y*13.+4.))*.3+n3(vec3(q.x*37.,y*300.,q.y*37.+7.))*.15;
  float band=smoothstep(.022,.05,y)*(1.-smoothstep(.16,.3,y));
  float cl=smoothstep(.5,.66,n)*band;
  float lit=clamp((n-(n3(vec3(q.x*5.,(y+.012)*60.,q.y*5.))*.55+n3(vec3(q.x*13.,(y+.012)*150.,q.y*13.+4.))*.3+n3(vec3(q.x*37.,(y+.012)*300.,q.y*37.+7.))*.15))*5.,0.,1.);
  vec3 cc=mix(mix(vec3(.2,.08,.22),vec3(.42,.12,.2),az),mix(vec3(.95,.38,.34),vec3(1.6,.75,.22),pow(az,3.)),lit);
  c=mix(c,cc,cl*.92*CL);
  c+=vec3(1.3,.55,.14)*pow(s,90.)*.75+vec3(1.,.4,.14)*pow(s,14.)*.22;
  c=mix(c,vec3(3.2,2.2,.95),smoothstep(.99945,.99968,s)*(1.-cl*.55)*CL*CL);
  // 水平線の遠い島
  float isle=.011*smoothstep(.22,.0,abs(a+2.62))*(0.5+n3(vec3(a*30.,0.,0.)))+.007*smoothstep(.12,.0,abs(a+1.3))*(.4+n3(vec3(a*44.,2.,0.)));
  c=mix(c,vec3(.14,.06,.17),step(d.y,isle)*step(0.,d.y)*step(.9,CL));
  return c;}`;

// 朝の海。太陽、帰りを待つ船、遠くのくじら
function dawn(g, anim, rr) {
  const uni = { uT: U.uT, uK: U.uDawn };
  const VERT = 'varying vec3 vP;varying vec3 vC;uniform float uT;\nvoid main(){vP=position;vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const dome = fx(new THREE.Mesh(new THREE.SphereGeometry(420, 48, 24), new THREE.ShaderMaterial({
    uniforms: uni, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, vertexShader: VERT,
    fragmentShader: `uniform float uK;varying vec3 vP;varying vec3 vC;\n${NOISE}${SKY}\nvoid main(){vec3 d=normalize(vP);gl_FragColor=vec4(skyC(d),uK);}`,
  })));
  dome.renderOrder = -3; dome.frustumCulled = false; g.add(dome);
  const SY = 14.4;
  // 泡の立つ所: x, z, 半径
  const froth = [[61, 1, 0.9], [51.7, 6.2, 0.3], [54.3, 6.2, 0.3], [51.7, 9.8, 0.3], [54.3, 9.8, 0.3], [51.68, 4.6, 0.3], [54.32, 4.6, 0.3], [52.68, 0, 0.3], [55.32, 0, 0.3], [53.63, -2.2, 0.3], [56.27, -2.2, 0.3], [51.2, -8.8, 0.45], [61.6, -3, 0.45], [61, -10, 0.45], [51, -1.5, 0.45]];
  const sea = new THREE.Mesh(new THREE.CircleGeometry(410, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, fog: false,
    vertexShader: VERT.replace('vP=position;vC=', `vP=position+vec3(56.,${SY.toFixed(1)},-6.);vC=vec3(56.,${SY.toFixed(1)},-6.)+`),
    fragmentShader: `uniform float uT,uK;varying vec3 vP;varying vec3 vC;
${NOISE}${WAVES}${SKY}
float smear(vec2 p,vec2 o,float w,float len){vec2 d=p-o;float al=dot(d,vec2(.707,.707)),ac=dot(d,vec2(.707,-.707));return smoothstep(w,w*.35,abs(ac+sin(al*5.+uT*2.)*.18*smoothstep(0.,2.,al)))*smoothstep(-.6,.2,al)*smoothstep(len,len*.15,al)*(.7+.3*sin(al*9.-uT*3.+ac*2.));}
void main(){vec2 p=vP.xz;vec3 toC=vC-vP;float dist=length(toC);vec3 v=toC/dist;
  float fade=exp(-dist*.011);
  vec2 gr=waveG(p,uT)*(.28+.72*smoothstep(130.,18.,dist));
  float sw=n3(vec3(p*.06,uT*.05));gr*=.65+.7*sw;
  {vec3 q=vec3(p*3.6+vec2(uT*.45,-uT*.3),uT*.6);float h=n3(q);vec3 q2=vec3(p*9.+vec2(-uT*.6,uT*.4),uT*.9);float h2=n3(q2);
    gr+=(vec2(n3(q+vec3(.25,0.,0.))-h,n3(q+vec3(0.,.25,0.))-h)*.22+vec2(n3(q2+vec3(.3,0.,0.))-h2,n3(q2+vec3(0.,.3,0.))-h2)*.11)*smoothstep(70.,10.,dist);}
  vec3 n=normalize(vec3(-gr.x,1.,-gr.y));
  vec3 r=reflect(-v,n);r.y=max(r.y,0.)+.004;r=normalize(r);
  float fr=.025+.975*pow(1.-clamp(dot(n,v),0.,1.),5.);
  vec3 water=mix(vec3(.012,.018,.085),vec3(.09,.035,.13),smoothstep(.3,.7,sw));
  water+=vec3(.0,.06,.09)*clamp(dot(n,v)-v.y+.25,0.,1.);
  CL=0.;vec3 c=mix(water,skyC(r),clamp(fr*1.35+.16,0.,1.));CL=1.;
  // 夕日の光の道
  vec3 h=normalize(v+SUN);float nh=max(dot(n,h),0.);
  float az=max(dot(normalize(-toC.xz),normalize(SUN.xz)),0.);
  float tw=smoothstep(.42,.75,n3(vec3(p*3.4,uT*1.6)));
  c+=vec3(2.6,1.05,.22)*pow(nh,260.)*(.6+1.8*tw)+vec3(1.15,.4,.09)*pow(nh,40.)*.3;
  c+=vec3(1.9,.8,.2)*pow(az,60.)*smoothstep(.6,.8,n3(vec3(p.x*.9+uT*.2,p.y*2.6,uT*.7)))*smoothstep(8.,45.,dist)*.9;
  c+=vec3(3.,2.,.8)*smoothstep(.76,.86,n3(vec3(p*6.5,uT*2.4)))*pow(az,30.)*.8*smoothstep(8.,26.,dist)*smoothstep(.0,.25,gr.x+gr.y+.12);
  // 船と尾と桟橋の映り
  float refl=max(max(smear(p,vec2(62.5,-12.),3.2,9.),smear(p,vec2(61.,1.),.9,3.5)),max(smear(p,vec2(53.,7.5),2.1,6.),smear(p,vec2(54.2,.2),1.5,4.5)*.7));
  c=mix(c,vec3(.035,.012,.05),refl*.62);
  c+=vec3(1.4,.6,.12)*(smear(p,vec2(53.63,-2.2),.16,4.)+smear(p,vec2(56.27,-2.2),.16,4.))*.8+vec3(1.2,.7,.2)*(smear(p,vec2(61.2,-11.),.22,8.)+smear(p,vec2(63.4,-13.2),.22,8.))*.55;
  // 泡
  float ff=n3(vec3(p*5.,uT*.8))*.65+n3(vec3(p*13.,uT*1.4))*.35,foam=0.;
  ${froth.map(([x, z, q]) => `{float d=length(p-vec2(${x.toFixed(2)},${z.toFixed(2)}))-${q.toFixed(2)};foam+=smoothstep(.45,.0,abs(d-.05))*.9+smoothstep(.12,.0,abs(d-fract(uT*.3+${(q * x % 1).toFixed(2)})*1.6))*(1.-fract(uT*.3+${(q * x % 1).toFixed(2)}))*.6;}`).join('')}
  {vec2 d=p-vec2(62.5,-12.);vec2 q=vec2(dot(d,vec2(.707,-.707)),dot(d,vec2(.707,.707)));float e=(length(q/vec2(4.9,2.5))-1.)*2.6;foam+=smoothstep(.55,.0,abs(e))*.9+smoothstep(.1,.0,abs(e-fract(uT*.25)*2.))*(1.-fract(uT*.25))*.5;}
  foam+=smoothstep(.3,.0,abs(length(p-vec2(56.,-6.))-3.2))*.35;
  c=mix(c,vec3(1.05,.66,.52),clamp(smoothstep(.42,.66,ff)*foam,0.,1.)*.85);
  c=mix(skyC(normalize(vec3(-v.x,.021,-v.z))),c,clamp(fade*1.25,0.,1.));
  gl_FragColor=vec4(c,uK);}`,
  }));
  sea.position.set(56, SY, -6); sea.renderOrder = -2; sea.frustumCulled = false; g.add(sea);
  anim.push((t, w) => { dome.visible = sea.visible = U.uDawn.value > 0.01; dome.position.set(w.ball.x, SY, w.ball.z); });
  // 迎えに来た調査船と、かもめ
  const all = new THREE.Group(); g.add(all);
  const home = new THREE.Group(), K = 0.75; ship(home, anim, true); home.scale.setScalar(K); home.rotation.y = Math.PI * 0.25;
  home.position.set(2, 17.2, 2.5).multiplyScalar(-K).applyAxisAngle(new THREE.Vector3(0, 1, 0), home.rotation.y).add(new THREE.Vector3(62.5, 15.1, -12)); all.add(home);
  const birdMat = std('gull', { vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, emissive: lin('#4a2418'), emissiveIntensity: 0.5 });
  const gulls = [0, 1, 2, 3, 4].map((i) => {
    const bird = new THREE.Group(), wings = [-1, 1].map((s) => {
      const geo = blade((u) => [-0.16 + 0.42 * u * u - 0.08 * Math.sin(u * 3.1), u * 0.95, 0.14 + 0.28 * u * u, u * 0.95 + 0.01], 0.022, 10, 3, '#f4ece4', '#e8ddd4');
      const p = geo.attributes.position, c = geo.attributes.color, dk = lin('#2a2830');
      for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); if (z > 0.72) c.setXYZ(k, dk.r, dk.g, dk.b); p.setXYZ(k, -x, y + Math.sin(z * 2.6) * 0.09, s * z); }
      geo.deleteAttribute('uv'); geo.computeVertexNormals(); const w = new THREE.Mesh(geo, birdMat); bird.add(w); return w;
    });
    bird.add(joined([part(orb(0.11, 14, 10), '#f4ece4', [0, 0, 0], null, [2.3, 0.9, 0.85]), part(orb(0.07, 12, 8), '#f8f2ea', [0.26, 0.04, 0]), part(new THREE.ConeGeometry(0.025, 0.11, 8), '#e8a018', [0.37, 0.025, 0], [0, 0, -Math.PI / 2]), part(new THREE.ConeGeometry(0.08, 0.24, 8), '#f4ece4', [-0.3, 0, 0], [0, 0, Math.PI / 2], [1, 1, 0.3]), part(orb(0.012, 5, 4), '#101018', [0.29, 0.065, 0.055]), part(orb(0.012, 5, 4), '#101018', [0.29, 0.065, -0.055])], birdMat));
    all.add(bird); return { bird, wings, i };
  });
  anim.push((t) => {
    all.visible = sea.visible; home.position.y = 15.1 - 17.2 * K + Math.sin(t * 0.9) * 0.08; home.rotation.z = Math.sin(t * 0.7) * 0.008;
    for (const { bird, wings, i } of gulls) {
      const a = t * 0.3 + i * 1.3, r = 3 + i * 0.7; bird.position.set(58 + Math.cos(a) * r, 17.3 + i * 0.38 + Math.sin(a * 2) * 0.3, -7 + Math.sin(a) * (r - 0.2)); bird.rotation.set(0.18, -a - Math.PI / 2, 0); bird.scale.setScalar(0.85);
      const flap = Math.sin(t * 5 + i * 2) * 0.5 * smooth(Math.sin(t * 0.7 + i) * 2 + 0.6); wings[0].rotation.x = -flap + 0.08; wings[1].rotation.x = flap - 0.08;
    }
  });
  // 岩と灯台の代わりの浮き
  for (const [x, z] of [[51.2, -8.8], [61.6, -3], [61, -10], [51, -1.5]]) {
    const b = joined([part(new THREE.LatheGeometry([[0, -0.35], [0.36, -0.2], [0.44, 0.02], [0.38, 0.14], [0.24, 0.34], [0.14, 0.4], [0, 0.4]].map((v) => new THREE.Vector2(...v)), 24), '#d83a22'), part(ring(0.41, 0.045, 8, 28), '#efe8dc', [0, 0.09, 0], [Math.PI / 2, 0, 0]), part(pole(0.035, 0.05, 0.9), '#e8e2d6', [0, 0.82, 0]), part(ring(0.15, 0.02, 4, 12), '#2a2a30', [0, 1.28, 0], [Math.PI / 2, 0, 0]), part(new THREE.ConeGeometry(0.17, 0.12, 12), '#2a2a30', [0, 1.54, 0])], vmat(0.35));
    const lamp = new THREE.Mesh(orb(0.11), glow('#ffd070', 2.6)); lamp.position.y = 1.38; b.add(lamp);
    all.add(b); anim.push((t) => { b.position.set(x, 14.5 + Math.sin(t * 1.6 + x + z) * 0.08, z); b.rotation.z = Math.sin(t + z) * 0.08; });
  }
  // 遠くの潮吹き（かくれた楽しみ）。水をしたたらせて立つ尾びれ
  const tail = new THREE.Group(), fk = fluke(1.55, 0.95, '#1a2840', '#5c6480');
  for (const q of fk) { q.rotateX(-Math.PI / 2); q.translate(0, 1.25, 0); q.computeVertexNormals(); }
  const stem = stalk([[0.02, -0.9, -0.12], [0, 0, 0], [0, 0.7, 0.06], [0, 1.3, 0]], [0.55, 0.4, 0.23, 0.14], [0.34, 0.26, 0.15, 0.08], '#24344e');
  for (const q of [...fk, stem]) q.deleteAttribute('uv');
  tail.add(Object.assign(shade(new THREE.Mesh(mergeGeometries([...fk, stem]), skinMat())), { castShadow: false }));
  tail.add(motes(Array.from({ length: 90 }, () => [0, 0, 0]), 'float sd=seed.y*2.-1.;float k=fract(uT*.8+seed.x);c=vec3(sd*1.5,1.2+abs(sd)*abs(sd)*.65-.55*(1.-abs(sd))-k*k*1.9,(seed.z-.5)*.16);s=.022+.03*seed.w;a=(1.-k)*.9;', { colors: ['#ffd8a0', '#ffffff'] }));
  tail.position.set(61, 14, 1); tail.scale.setScalar(1.45); tail.rotation.y = Math.PI / 4; all.add(tail);
  anim.push((t) => { const k = (t * 0.13) % 1; tail.position.y = 13.75 + Math.sin(Math.min(1, k * 1.3) * Math.PI) * 0.75; tail.rotation.x = Math.sin(t * 0.8) * 0.12; });
  school(all, anim, 14, '#ffb45a', 58, 16.4, -2, 3, 3, 0.7, 7, 0.7);
}
// 太さの変わる楕円の筒（尾の付け根）
function stalk(pts, rx, rz, color) {
  const nv = 24, na = 24, curve = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))), pos = [], idx = [], at = new THREE.Vector3();
  const val = (arr, u) => { const s = u * (arr.length - 1), i = Math.min(arr.length - 2, Math.floor(s)); return arr[i] + (arr[i + 1] - arr[i]) * (s - i); };
  for (let i = 0; i <= nv; i++) { const u = i / nv; curve.getPoint(u, at); for (let j = 0; j <= na; j++) { const a = j / na * TAU; pos.push(at.x + Math.cos(a) * val(rx, u), at.y, at.z + Math.sin(a) * val(rz, u)); } }
  for (let i = 0; i < nv; i++) for (let j = 0; j < na; j++) { const p = i * (na + 1) + j, q = p + na + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return paint(g, color);
}

// 窓の外の眺め。場所ごとに向きと近さを変える
const BASE = new THREE.Vector3(1, 0.98, 1).normalize();
const eye = new THREE.Vector3(), dir = new THREE.Vector3(), at = new THREE.Vector3(), rel = new THREE.Vector3(), tmp = new THREE.Vector3(), mine = new THREE.Vector3(1e9, 0, 0);
let farLen = 25, nearFar = 140, nearNear = 1;
function view(w, camera) {
  if (!camera.position.equals(mine)) farLen = camera.position.length();
  const b = w.ball, whaleM = w.movers.find((m) => m.skin === 'whale'), s = whaleM ? whaleM.s : 0;
  const shots = [
    // 降下の潜水艇。深みを見下ろす
    { k: smooth((b.x - 5.6) / 1.2) * smooth((9 - b.z) / 2) * smooth((19.9 - b.y) / 2) * smooth((b.y - 13.9) / 2) * smooth((12 - b.x) / 2), dir: [1, 1.7, 1], at: [1, -3, 1.5], len: 1.15, fov: 40 },
    // 珊瑚の棚の縁から、下の闇をのぞき込む
    { k: smooth((b.z - 11) / 3) * smooth((14.5 - b.x) / 2.5) * smooth((b.y - 10) / 1), dir: [1, 1.55, 1], at: [2, -3, 1], len: 1.22, fov: 42 },
    // クジラの背。大きさと深さが分かるように引く
    { k: smooth(s / 0.12) * smooth((1 - s) / 0.12) * smooth((b.x - 50) / 1.5), dir: [1.5, 0.75, 0.7], at: [0, -1.2, -0.6], len: 1.35, fov: 42 },
    // 朝の海へ
    { k: smooth((9 - b.z) / 4) * smooth((b.x - 48) / 2) * smooth((b.y - 12) / 2), dir: [1, 0.36 + 0.14 * smooth((b.y - 15) / 3), 1], at: [-0.3, 0.5, -2.4 - 0.0], len: b.wet ? 0.8 : 0.96, fov: 42 },
  ];
  dir.copy(BASE); at.set(0, 0, 0); let len = 1, fov = 30;
  for (const q of shots) {
    if (!q.k) continue;
    dir.addScaledVector(tmp.set(...q.dir).normalize().sub(BASE), q.k); at.addScaledVector(rel.set(...q.at), q.k); len += (q.len - 1) * q.k; fov += (q.fov - 30) * q.k;
  }
  camera.position.copy(eye.copy(dir).normalize()).multiplyScalar(farLen * len).add(at); mine.copy(camera.position);
  // 夕日の空と水平線まで描けるよう、遠くの切り取りを伸ばす
  if (U.uDawn.value > 0.01) { if (camera.far < 900) { nearFar = camera.far; nearNear = camera.near; } camera.far = 1000; camera.near = 1; } else if (camera.far === 1000) { camera.far = nearFar; camera.near = nearNear; }
  // 遠くの切り取りが手前すぎると、画面の上に空の帯が出る
  if (camera.far < 400) camera.far = 400;
  camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(at);
}

// 深さの色。下へ行くほど赤い光が消え、底では玉の明かりの輪の中だけ色が残る。光る物は輪の外でも光る
const POST = {
  uniforms: { deep: { value: 0 }, heat: { value: 0 }, dawn: { value: 0 }, aspect: { value: 1.5 } },
  fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform float deep,heat,dawn,aspect;
  void main(){vec3 c=texture2D(tDiffuse,v).rgb;float l=dot(c,vec3(.3,.59,.11));
    vec3 tint=mix(vec3(1.),vec3(.72,.98,1.12),smoothstep(.08,.4,deep));tint=mix(tint,vec3(.62,.82,1.22),smoothstep(.4,.7,deep));tint=mix(tint,vec3(1.18,.82,.78),heat);
    c*=tint;
    float d=length((v-vec2(.5,.5))*vec2(max(aspect,.8),1.));float out_=smoothstep(.2,.5,d);
    float lit=smoothstep(.45,.85,max(c.r,max(c.g,c.b)));
    float night=smoothstep(.55,.95,deep);
    c=mix(c,vec3(l)*vec3(.3,.55,1.15),night*out_*(1.-lit)*.6);
    float lamp=night*(1.-smoothstep(.07,.3,d));c=c*mix(vec3(1.),vec3(2.3,1.95,1.35),lamp)+vec3(.035,.03,.015)*lamp;
    c*=1.-night*out_*(1.-lit)*.06;
    c*=1.-smoothstep(.15,.7,deep)*.1*smoothstep(.55,0.,v.y);
    c+=vec3(.02,.09,.13)*(1.-deep)*(1.-dawn)*smoothstep(.5,1.,v.y);
    c+=vec3(.004,.022,.055)*night*smoothstep(.25,.85,v.y)*(1.-.7*smoothstep(.85,.96,v.y))*(1.-lit);
    c*=1.-dawn*smoothstep(.45,.95,d)*.22;
    gl_FragColor=vec4(c,1.);}`,
};

export default {
  ground: -8, dust: [0.06, 0.05, '#d8f4ff'],
  floor: { main: ['#ffffff', '#ffffff'], floor: ['#ffffff', '#ffffff'] },
  rail: { color: '#c89a50', roughness: 0.5 }, trim: null, skirt: 3, thick: 0.35,
  mat() { return floorMat(); },
  side() { return sideMat(); },
  rails(list) { // 場所ごとの手すり。甲板は白い柵、珊瑚は枝、船は朽ちた木、谷は黒い岩、底は光る点
    const solid = [], lamps = [], g = new THREE.Group(), dawnSide = [], dawnLamps = [], edge = [];
    for (const q of list) {
      if (q.e[1] > 1.2) continue;
      const X = new THREE.Matrix4().makeBasis(new THREE.Vector3(...q.u), new THREE.Vector3(...q.v), new THREE.Vector3(...q.w)).setPosition(...q.c), L = q.e[0] * 2, h = q.e[1], n = Math.max(1, Math.round(L / 1.1)), [cx, cy] = q.c;
      const z = cy > 17 ? (cx < 10 ? 0 : 5) : cx < 15.2 ? 1 : cy > 6.5 && cx < 33.5 ? 2 : cy > 2.3 ? 3 : 4;
      const color = ['#f4f1e6', '#ff7a6a', '#4a3420', '#3a2422', '#1c3a5a', '#f4d8a0'][z];
      const bank = cx > 45 && cy > 16 ? dawnSide : solid, lights = bank === solid ? lamps : dawnLamps;
      bank.push(paint(put(block(L, 0.1, 0.14), [0, h, 0]), color).applyMatrix4(X));
      if (z >= 2 && z <= 4) edge.push(put(block(L, 0.05, 0.05), [0, -h + 0.03, 0]).applyMatrix4(X));
      for (let i = 0; i <= n; i++) {
        const x = -L / 2 + i * L / n;
        bank.push(paint(put(pole(0.06, 0.09, h * 2, 8), [x, 0, 0]), color).applyMatrix4(X));
        lights.push([new THREE.Vector3(x, h + 0.14, 0).applyMatrix4(X), ['#ff5a3a', '#ffd04a', '#8affc8', '#ff8a2a', '#4af0ff', '#ffe08a'][z]]);
      }
    }
    g.add(joined(solid, vmat(0.55, 0.1)));
    g.add(inst(orb(0.075, 6, 4), new THREE.MeshBasicMaterial({ color: lin('#ffffff').multiplyScalar(1.8) }), lamps.map(([p, c]) => [p.x, p.y, p.z, null, [1, 1, 1], c])));
    if (edge.length) g.add(new THREE.Mesh(mergeGeometries(edge), new THREE.MeshBasicMaterial({ color: lin('#2f86e8').multiplyScalar(0.9) })));
    underRails.push(g);
    const out = new THREE.Group(); out.add(g);
    if (dawnSide.length) out.add(joined(dawnSide, vmat(0.55, 0.1)), inst(orb(0.075, 6, 4), new THREE.MeshBasicMaterial({ color: lin('#ffffff').multiplyScalar(1.8) }), dawnLamps.map(([p, c]) => [p.x, p.y, p.z, null, [1, 1, 1], c])));
    return out;
  },
  mover(m, kit) {
    if (m.type === 'tray') {
      const o = m.skin === 'whale' ? whale(m, kit.anim) : sub(m);
      o.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z);
      kit.anim.push(() => o.position.set(m.px, m.py, m.pz));
      return m.skin === 'whale' ? o : underSea(o, kit.anim);
    }
    if (m.skin === 'chest') return underSea(chest(m, kit.anim), kit.anim);
    if (m.skin === 'helm') return underSea(helm(m, kit.anim), kit.anim);
    let o = null;
    if (m.skin === 'mast') o = mast(m);
    else if (m.skin === 'chimney') o = chimney(m, kit.anim);
    else if (m.skin === 'jelly') { o = new THREE.Group(); const j = jelly(m.x < 50 ? '#ff6ad8' : '#5affe0', m.r, kit.anim, m.x); j.position.y = m.tall - 0.3; o.add(j); }
    else if (m.skin === 'coralBump') { const l = [], rr = rng(Math.round(m.x * 10)); l.push(part(orb(m.r, 16, 10), '#c85ad8', [0, 0.2, 0], null, [1, 0.8, 1])); for (let i = 0; i < 4; i++) branch(l, 0, 0.25, 0, 0.26, 0.07, ['#ff5a6a', '#ffd04a'][i % 2], rr, 2); o = joined(l, std('reef2', { vertexColors: true, roughness: 0.5, emissive: lin('#501028'), emissiveIntensity: 0.4 })); }
    if (!o) return null;
    o.position.set(m.px ?? m.x, m.py ?? m.y, m.pz ?? m.z);
    return underSea(o, kit.anim);
  },
  float(f, kit) { return column(f, kit); },
  check(c, i, kit) { // 航路の灯。通ると色がつく
    const g = new THREE.Group(), x = c.at[0], z = c.at[1];
    if (i === 0 || i === 6) return g;
    const t = new THREE.Mesh(ring(0.62, 0.045, 8, 48), new THREE.MeshStandardMaterial({ color: '#111', emissive: lin('#ffffff'), emissiveIntensity: 0.3 })); t.rotation.x = Math.PI / 2; t.position.set(x, c.h + 0.03, z); g.add(t);
    kit.anim.push((q, w) => { const on = w.checkIndex >= i; t.material.emissive.copy(lin(on ? '#ffd04a' : '#6ab8c8')); t.material.emissiveIntensity = on ? 2.4 : 0.5 + 0.2 * Math.sin(q * 3); });
    return g;
  },
  goal() { // 浮きを輪に並べた、帰りの海
    const g = new THREE.Group(), list = [];
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; list.push([56 + Math.cos(a) * 3.2, 14.47, -6 + Math.sin(a) * 3.2, null, [1, 0.75, 1], i % 2 ? '#efe4d4' : '#e04a20']); }
    const cord = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.035, 5, 96), std('cord', { color: '#c8a870', roughness: 0.9 })); cord.rotation.x = Math.PI / 2; cord.position.set(56, 14.48, -6); g.add(cord);
    g.add(inst(orb(0.19, 18, 12), std('buoy', { color: '#fff', roughness: 0.35, emissive: lin('#402010'), emissiveIntensity: 0.6 }), list));
    return g;
  },
  sky(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#1a6c96'); q.addColorStop(0.3, '#10527c'); q.addColorStop(0.65, '#082c4e'); q.addColorStop(1, '#020a18'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  },
  build(kit) {
    zonesNear.length = 0;
    const g = new THREE.Group(), r = rng(1907);
    kit.base.add(g);
    kit.anim.push(() => { for (const o of g.parent?.children ?? []) if (o.userData.plain && o.renderOrder === 1) o.visible = false; });
    const top = new THREE.Group(), jetty = new THREE.Group(), lower = new THREE.Group();
    g.add(top, jetty, lower);
    ship(top, kit.anim); near(top, 0, 19, 2.5, 34); surface(g, kit.anim); pier(jetty, kit.anim); noShadow(lower, () => wreck(lower, r, kit.anim)); depths(lower, kit.anim, r); reef(lower, kit.anim, r); noShadow(lower, () => { vents(lower, kit.anim, r); abyss(lower, kit.anim, r); }); canyon(lower, kit.anim); sternCorner(lower); dawn(g, kit.anim, r);
    for (const o of lower.children.slice(0)) if (o.userData.noShadow) o.traverse((q) => (q.castShadow = false));
    underSea(lower, kit.anim);
    school(g, kit.anim, 36, '#ffd23a', 3, 15.5, 14, 4.5, 3.5, 0.5, 2);
    school(g, kit.anim, 28, '#5ad8ff', 14, 14.5, 9, 3.5, 4.5, -0.4, 3);
    school(g, kit.anim, 14, '#ff7a3a', 2, 19, 9, 3, 3, 0.6, 4, 0.8);
    school(g, kit.anim, 30, '#b8d8e8', 22, 13, 22, 4, 3, -0.45, 5, 0.9);
    school(g, kit.anim, 3, '#3a5a78', 12, 6, 27, 8, 5, 0.18, 6, 3.2);
    // 水面の近くの泡
    const bubbles = [], rr = rng(12);
    for (let i = 0; i < 160; i++) { const x = -6 + rr() * 62, z = -4 + rr() * 38, y = 20 - (x + z) * 0.24 - rr() * 5, k = 0.3 + rr(); bubbles.push([x, y, z, null, [k, k, k]]); }
    lower.add(motes(bubbles.map((q) => q.slice(0, 3)), 'c.y+=fract(uT*.08+seed.x)*2.-1.;c.x+=sin(uT+seed.y*9.)*.12;s=.025+.05*seed.z*seed.z;a=.7;', { colors: ['#c8f4ff', '#ffffff'], soft: 0.5, opacity: 0.6 }));
  },
  mood(t, w, env) {
    const b = w.ball, whaleM = w.movers.find((m) => m.skin === 'whale'), s = whaleM ? whaleM.s : 0;
    const depth = smooth((20 - b.y) / 18);
    const top = b.x > 48 && b.z < 13 && b.y > 10 ? 1 : 0, dawnK = Math.max(top, smooth((s - 0.55) / 0.45) * (b.x > 48 ? 1 : 0));
    const heat = smooth((b.x - 29) / 4) * smooth((46 - b.x) / 4) * smooth((8 - b.y) / 3);
    const deep = depth * (1 - dawnK);
    POST.uniforms.deep.value = deep; POST.uniforms.heat.value = heat * 0.7; POST.uniforms.dawn.value = dawnK; POST.uniforms.aspect.value = env.camera.aspect;
    U.uT.value = t; U.uDawn.value = dawnK;
    for (const [o, x, y, z, r] of zonesNear) o.visible = Math.hypot(b.x - x, (b.y - y) * 0.8, b.z - z) < r;
    for (const o of underRails) o.visible = dawnK < 0.98;
    env.sun.color.set('#f4fbff').lerp(new THREE.Color('#5aa0ff'), deep).lerp(new THREE.Color('#ff9a4a'), dawnK);
    env.sun.intensity = 2.7 - deep * 2 - dawnK * 0.1;
    env.sun.position.set(12, 40, 16).lerp(tmp.set(-8, 11, -26), dawnK);
    env.fill.color.set('#bfeaff').lerp(new THREE.Color('#2a5ad8'), deep).lerp(new THREE.Color('#a888e0'), dawnK);
    env.fill.groundColor.set('#3a6a70').lerp(new THREE.Color('#10183a'), deep).lerp(new THREE.Color('#ff7a3a'), heat * 0.5);
    env.fill.intensity = 0.8 - deep * 0.3;
    env.rim.color.set('#6ae0ff').lerp(new THREE.Color('#ff6a2a'), heat).lerp(new THREE.Color('#ffc060'), dawnK); env.rim.intensity = 0.9 + deep * 0.5;
    env.haze.color.set(b.y > 18.5 && b.z < 9 ? '#8fdcf4' : '#3aa8d0').lerp(new THREE.Color('#12648c'), smooth(depth / 0.35)).lerp(new THREE.Color('#0a2a58'), smooth((depth - 0.35) / 0.3)).lerp(new THREE.Color('#0a2450'), smooth((depth - 0.65) / 0.3))
      .lerp(new THREE.Color('#2a0c10'), heat * 0.8).lerp(new THREE.Color('#e8a0b8'), dawnK);
    env.haze.near = 20 + dawnK * 20; env.haze.far = 62 - deep * 7 + dawnK * 140;
    if (dawnK > 0.5) env.haze.color.set('#c0586a');
    view(w, env.camera);
  },
  post: POST,
};
