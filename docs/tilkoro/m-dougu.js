// ドヴォルザーク「ユーモレスク」op.101-7 と ブラームス「子守歌」op.49-4。旋律は記憶から書いた(楽譜との照合なし)
const HUMO = 'G4/9 A4/3 G4/9 A4/3 | B4/9 D5/3 E5/9 D5/3 | G5/9 F#5/3 A5/9 G5/3 | F#5/9 A5/3 G5/9 E5/3 | D5/9 E5/3 D5/9 B4/3';
const HBASS = 'G2/12 D3/12 | G2/12 D3/12 | G2/12 D3/12 | E2/12 B2/12 | G2/12 D3/12';
const HCH = 'G/24 | G/24 | G/24 | Em/24 | G/24';
const arp = (notes) => notes.map((n) => `${n}/24`).join(' | ');
export default {
  score: {
    humo: `
key: G
meter: 24
bpm: 66

[A.lead]
${HUMO} | A4/9 B4/3 A4/9 G4/3 | B4/12 A4/12 | A4/18 r/6 |
[A.bass]
${HBASS} | D3/12 A2/12 | D3/12 A2/12 | D3/12 r/12 |
[A.counter]
${arp(['B3', 'D4', 'D4', 'E4', 'D4', 'C4', 'C4'])} | C4/18 r/6 |
[A.chords]
${HCH} | D7/24 | D7/24 | D7/24 |

[B.lead]
${HUMO} | A4/9 B4/3 A4/9 E4/3 | G4/24 | _/12 r/12 |
[B.bass]
${HBASS} | D3/12 A2/12 | G2/12 D3/12 | G2/12 r/12 |
[B.counter]
${arp(['D4', 'G4', 'B4', 'B4', 'B4', 'F#4', 'D4'])} | B3/12 r/12 |
[B.chords]
${HCH} | D7/24 | G/24 | G/24 |
`,
    lull: `
key: F
meter: 36
bpm: 70

[A.lead]
r/24 A4/6 A4/6 | C5/18 A4/6 A4/12 | C5/24 A4/6 C5/6 | F5/12 E5/18 D5/6 | D5/12 C5/12 G4/6 A4/6 | A#4/12 G4/12 G4/6 A4/6 | A#4/24 G4/6 A#4/6 | E5/6 D5/6 C5/12 E5/12 | F5/24 F4/6 F4/6 |
[A.bass]
r/36 | F2/36 | F2/36 | F2/36 | F2/36 | C3/36 | C3/36 | C3/36 | F2/36 |
[A.chords]
r/36 | F/36 | F/36 | F/36 | F/36 | C7/36 | C7/36 | C7/36 | F/36 |

[B.lead]
F5/24 D5/6 A#4/6 | C5/24 A4/6 F4/6 | A#4/12 C5/12 D5/12 | C5/24 F4/6 F4/6 | F5/24 D5/6 A#4/6 | C5/24 A4/6 F4/6 | A#4/12 A4/12 G4/12 | F4/36 |
[B.bass]
A#2/36 | F2/36 | C3/36 | F2/36 | A#2/36 | F2/36 | C3/36 | F2/36 |
[B.chords]
Bb/36 | F/36 | C7/36 | F/36 | Bb/36 | F/36 | C7/36 | F/36 |
`,
  },
  band: {
    // 針の雑音
    needle: { drum: { sec: 0.08, noise: [0.9, 0.012, 0.7, 1], parts: [] }, seat: [-0.3, 0.16, 0.1] },
    // 古いラジオの鼻にかかった声
    wireless: { long: { lo: 52, hi: 93, sec: 3, voices: 2, spread: 9, vib: 16, attack: 0.05, hiss: 0.05, amp: (k, f) => Math.exp(-((Math.log2(f / 1300) / 0.7) ** 2)) + (k === 1 ? 0.25 : 0) }, seat: [0.1, 0.4, 0.25], centre: 74 },
  },
  plan: {
    desk: { score: 'humo', speed: 1.12, vol: 1.7, form: [
      { s: 'A', lead: [['box', 0, 0.55]], grid: [['needle', '.,..x.,.', 0.7]] },
      { s: 'B', lead: [['box', 0, 0.6]], bass: [['pizz', 0, 0.35]], grid: [['needle', ',...,.x.', 0.6], ['harp', 'o...', 0.3]] },
    ] },
    record: { score: 'humo', vol: 1.25, form: [
      { s: 'A', lead: [['clarinet', 0, 0.65]], bass: [['pizz', 0, 0.65]], grid: [['harp', '.3.5', 0.4], ['needle', ',..,.x..', 0.5]] },
      { s: 'B', lead: [['violins', 0, 0.55]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1353', 0.35], ['needle', '.,..,...', 0.5]] },
    ] },
    horn: { score: 'humo', speed: 0.94, form: [
      { s: 'A', lead: [['trumpet', 0, 0.65]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123456', 0.4]] },
      { s: 'B', lead: [['horn', -12, 0.7], ['violins', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135853', 0.4], ['triangle', 'x...', 0.3]] },
    ] },
    type: { score: 'humo', speed: 0.9, vol: 1.9, form: [
      { s: 'A', lead: [['pizz', 0, 0.9], ['glock', 12, 0.35]], bass: [['bassoon', 0, 0.45]], grid: [['wood', 'x,x.xx,.', 0.45]] },
      { s: 'B', lead: [['oboe', 0, 0.55]], bass: [['bassoon', 0, 0.45]], grid: [['wood', 'x.,xx,x.', 0.4], ['triangle', '.......x', 0.5]] },
    ] },
    radio: { score: 'humo', speed: 1.04, vol: 1.4, form: [
      { s: 'A', lead: [['wireless', 0, 0.65]], bass: [['pizz', 0, 0.55]], grid: [['snare', '..,.', 0.3], ['needle', ',...,...', 0.4]] },
      { s: 'B', lead: [['wireless', 0, 0.55]], counter: [['clarinet', 0, 0.45]], bass: [['cellos', 0, 0.45]], grid: [['harp', '.3.5', 0.3]] },
    ] },
    lantern: { score: 'lull', vol: 1.45, form: [
      { s: 'A', lead: [['flute', 0, 0.55]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.', 0.35]] },
      { s: 'B', lead: [['celesta', 0, 0.65]], bass: [['cellos', 0, 0.4]], grid: [['harp', '135.3.', 0.3]] },
    ] },
    box: { score: 'lull', speed: 1.1, vol: 1.5, form: [
      { s: 'A', lead: [['box', 12, 0.7]], grid: [['box', '1.3.5.', 0.25]] },
      { s: 'B', lead: [['box', 12, 0.7], ['violins', 0, 0.3]], bass: [['cellos', 0, 0.4]], grid: [['harp', '135.8.', 0.3]] },
    ] },
    win: { score: 'humo', fresh: true, last: true, form: [
      { s: 'B', lead: [['violins', 0, 0.75], ['box', 12, 0.45], ['flute', 12, 0.3]], counter: [['horn', 0, 0.5], ['clarinet', 0, 0.35]], bass: [['cellos', 0, 0.65], ['pizz', 0, 0.4]], grid: [['harp', '123456', 0.45], ['glock', 'x...', 0.3, 12], ['triangle', 'x...', 0.3], ['timpani', 'o...', 0.3]] },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'desk';
    const { x, z, vy } = ball;
    if (vy < -6) return null;
    if (x < -42 && z < -52) return 'box';
    if (z < -44) return 'lantern';
    if (z < -34) return 'radio';
    if (z < -23) return 'type';
    if (z < -9 && x < -4.5) return 'horn';
    if (z < -7.5) return 'record';
    return 'desk';
  },
  world: { air: ['rain'], space: 0.4 },
  bridge: { run: 'harp', hold: [['cellos', 0.22]], swell: 'swell' },
  sounds: {
    // 道具が目を覚ます音
    'ding:record': (s, t) => { s.burst(t, 0.25, 0.25, 3000); s.tone(90, t, 0.2, 0.3, 'sine', 50); s.tone(196, t + 0.2, 0.7, 0.18, 'triangle', 392); },
    'strike:horn': (s, t) => [196, 294, 392, 587].forEach((f, i) => s.voice('deep', f, t + i * 0.07, 1.4, 0.7)),
    'ding:horn': (s, t) => [392, 494, 587].forEach((f) => s.voice('synth', f, t, 0.8, 0.35)),
    'clack:key': (s, t) => { s.burst(t, 0.04, 0.35, 5000); s.tone(1500, t, 0.05, 0.12, 'square', 700); },
    'ding:type': (s, t) => s.voice('glass', 2093, t, 1.2, 0.8),
    'ding:radio': (s, t) => { s.tone(300, t, 0.5, 0.16, 'sine', 1600); s.tone(1600, t + 0.45, 0.4, 0.12, 'sine', 880); s.burst(t, 0.8, 0.12, 2000); },
    'ding:lantern': (s, t) => [784, 1047, 1319].forEach((f, i) => s.voice('glass', f, t + i * 0.16, 1.4, 0.5)),
    'ding:box': (s, t) => { for (let i = 0; i < 6; i++) s.burst(t + i * 0.09, 0.03, 0.25, 2500); s.voice('box', 1047, t + 0.6, 1.6, 0.8); },
    'ding:mouse': (s, t) => { s.tone(1800, t, 0.09, 0.18, 'sine', 2600); s.tone(2000, t + 0.13, 0.09, 0.15, 'sine', 2900); },
    'ding:marble': (s, t) => [1568, 2349].forEach((f, i) => s.voice('glass', f, t + i * 0.1, 0.9, 0.8)),
    'ding:moon': (s, t) => [523, 784, 1047].forEach((f, i) => s.voice('flute', f, t + i * 0.2, 0.9, 0.6)),
    goal: (s, t) => [587, 784, 988, 1175, 1568].forEach((f, i) => s.voice('box', f, t + i * 0.15, 1.6, 0.8)),
  },
};
