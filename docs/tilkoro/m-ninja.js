// 忍者の里の曲。すべて自作（ニ音を主音にした都節ふうの音の並び）。引用なし
// 里の夕暮れ。尺八の長い節と琴
const sato = `
key: Gm
meter: 48
bpm: 76

[A.lead]
D5/36 Eb5/12 | D5/24 A4/24 | Bb4/12 A4/12 G4/24 | A4/48 |
D5/24 G5/24 | A5/36 G5/12 | Eb5/12 D5/12 Bb4/24 | D5/48 |
[A.counter]
A4/48 | F4/48 | G4/48 | E4/48 |
Bb4/48 | C5/48 | G4/48 | A4/48 |
[A.bass]
D3/48 | D3/24 A2/24 | G2/48 | A2/48 |
G2/48 | C3/48 | Eb3/48 | D3/48 |
[A.chords]
Dsus4/48 | Dm/48 | Gm/48 | Asus4/48 |
Gm/48 | Cm7/48 | Ebmaj7/48 | Dsus4/48 |

[B.lead]
A4/12 Bb4/12 D5/24 | Eb5/24 D5/12 Bb4/12 | A4/12 G4/12 A4/12 Bb4/12 | A4/36 r/12 |
G5/24 Eb5/24 | D5/12 Eb5/12 D5/12 A4/12 | Bb4/24 A4/12 G4/12 | D4/48 |
[B.counter]
F4/48 | G4/48 | D4/48 | E4/48 |
Bb4/48 | A4/48 | D4/48 | A3/48 |
[B.bass]
D3/48 | Eb3/48 | G2/48 | A2/48 |
Eb3/48 | D3/48 | G2/48 | D3/48 |
[B.chords]
Dm/48 | Eb/48 | Gm/48 | Asus4/48 |
Eb/48 | Dm/48 | Gm/48 | Dsus4/48 |
`;
// からくり屋敷。忍び足の低い節と拍子木
const yashiki = `
key: Gm
meter: 48
bpm: 98

[A.lead]
D4/6 r/6 D4/6 r/6 Eb4/12 D4/12 | r/12 A3/6 Bb3/6 A3/12 r/12 | G4/6 r/6 G4/6 r/6 A4/12 Bb4/12 | A4/24 r/24 |
D5/6 r/6 Bb4/6 r/6 A4/12 G4/12 | Eb4/12 G4/6 A4/6 G4/12 r/12 | A4/6 Bb4/6 A4/6 G4/6 Eb4/12 D4/12 | D4/24 r/24 |
[A.bass]
D2/12 r/12 A2/12 r/12 | D2/12 r/12 A2/12 A2/12 | G2/12 r/12 D3/12 r/12 | A2/12 r/12 E2/12 r/12 |
Bb2/12 r/12 F2/12 r/12 | Eb2/12 r/12 Bb2/12 r/12 | A2/12 r/12 A2/12 G2/12 | D2/12 r/12 D2/12 r/12 |
[A.chords]
Dm/48 | Dm/48 | Gm/48 | Asus4/48 |
Bb/48 | Eb/48 | Asus4/48 | Dm/48 |

[B.lead]
A4/24 Bb4/12 A4/12 | G4/12 Eb4/12 D4/24 | Bb4/24 D5/12 Bb4/12 | A4/48 |
Eb5/24 D5/12 Bb4/12 | A4/12 Bb4/12 A4/12 G4/12 | Eb4/12 D4/12 Eb4/12 G4/12 | D4/48 |
[B.bass]
D2/24 A2/24 | Eb2/24 Bb2/24 | G2/24 D3/24 | A2/24 E2/24 |
Eb2/24 Bb2/24 | D2/24 A2/24 | C2/24 G2/24 | D2/48 |
[B.chords]
Dm/48 | Eb/48 | Gm/48 | Asus4/48 |
Eb/48 | Dm/48 | Cm/48 | Dm/48 |
`;
// 大凧。月に向かって伸びる節
const takoS = `
key: Gm
meter: 48
bpm: 104

[A.lead]
D5/12 A5/36 | Bb5/24 A5/12 G5/12 | A5/12 D6/36 | Bb5/48 |
G5/12 Bb5/12 D6/24 | Eb6/24 D6/12 Bb5/12 | A5/12 G5/12 A5/12 Bb5/12 | A5/48 |
[A.counter]
F4/48 | G4/48 | A4/48 | G4/48 |
Bb4/48 | C5/48 | C5/24 D5/24 | E5/48 |
[A.bass]
D3/48 | G2/48 | F2/48 | G2/48 |
Eb3/48 | C3/48 | D3/48 | A2/48 |
[A.chords]
Dm/48 | Gm/48 | Fadd9/48 | Gm7/48 |
Ebmaj7/48 | Cm7/48 | Dsus4/48 | Asus4/48 |

[B.lead]
D6/36 Eb6/12 | D6/24 Bb5/24 | A5/12 Bb5/12 A5/12 G5/12 | D5/48 |
Eb5/12 G5/12 Bb5/24 | A5/36 G5/12 | Bb5/12 A5/12 Eb5/24 | D5/48 |
[B.counter]
Bb4/48 | D5/48 | C5/48 | A4/48 |
G4/48 | C5/48 | G4/48 | A4/48 |
[B.bass]
Bb2/48 | G2/48 | C3/48 | D3/48 |
Eb3/48 | F2/48 | Eb2/48 | D3/48 |
[B.chords]
Bb/48 | Gm/48 | Cm7/48 | Dsus4/48 |
Ebmaj7/48 | Fsus4/48 | Eb/48 | Dsus4/48 |
`;
// 屋根を走る。速い琴と締太鼓
const yane = `
key: Gm
meter: 48
bpm: 126

[A.lead]
D5/6 D5/6 A4/6 D5/6 Eb5/12 D5/12 | Bb4/6 A4/6 G4/6 A4/6 D4/24 | G4/6 A4/6 Bb4/6 D5/6 Eb5/6 D5/6 Bb4/12 | A4/36 r/12 |
D5/6 Eb5/6 G5/12 A5/6 G5/6 Eb5/12 | D5/6 Bb4/6 A4/6 Bb4/6 D5/24 | Eb5/12 D5/6 Bb4/6 A4/6 G4/6 Eb4/12 | D4/36 r/12 |
[A.bass]
D3/12 D3/12 A2/12 A2/12 | G2/12 G2/12 D3/24 | G2/12 G2/12 Eb3/12 Eb3/12 | A2/12 E3/12 A2/24 |
Bb2/12 Bb2/12 Eb3/12 Eb3/12 | D3/12 D3/12 A2/24 | C3/12 C3/12 Eb3/12 Eb3/12 | D3/12 A2/12 D3/24 |
[A.chords]
Dm/48 | Gm/48 | Gm/24 Eb/24 | Asus4/48 |
Bb/24 Eb/24 | Dm/48 | Cm/24 Eb/24 | Dsus4/48 |
`;
// 天守の上。夜明け前の静かな節
const tenshu = `
key: Gm
meter: 48
bpm: 72

[A.lead]
A5/48 | Bb5/24 A5/24 | G5/24 Eb5/24 | D5/48 |
Eb5/24 G5/24 | A5/36 Bb5/12 | A5/24 Eb5/24 | D5/48 |
[A.bass]
D3/48 | G2/48 | C3/48 | D3/48 |
Eb3/48 | F2/48 | A2/48 | D3/48 |
[A.chords]
Dm7/48 | Gm7/48 | Cm7/48 | Dsus4/48 |
Ebmaj7/48 | Fadd9/48 | Asus4/48 | Dsus4/48 |
`;
// 密書が届いた朝
const win = `
key: G
meter: 48
bpm: 100

[A.lead]
D5/6 E5/6 G5/12 A5/12 B5/12 | D6/24 B5/12 A5/12 | G5/6 A5/6 B5/12 A5/12 E5/12 | G5/48 |
[A.bass]
G2/48 | E3/48 | C3/24 D3/24 | G2/48 |
[A.chords]
G/48 | Em7/48 | C/24 Dsus4/24 | Gadd9/48 |
`;
const over = `
key: Gm
meter: 48
bpm: 66

[A.lead]
A4/24 G4/24 | Eb4/24 D4/24 | G4/12 Eb4/12 D4/24 | D4/48 |
[A.bass]
D3/48 | Eb3/48 | A2/48 | D3/48 |
[A.chords]
Dm/48 | Eb/48 | Asus4/48 | Dsus4/48 |
`;

export default {
  score: { start: sato, sato, yashiki, nuke: yashiki, tako: takoS, yane, tenshu, win, over },
  band: {
    koto: { short: { lo: 36, hi: 96, sec: 2.2, tap: 0.12, parts: [[1, 1, 1.7], [2, 0.7, 1.1], [3, 0.5, 0.75], [4, 0.35, 0.5], [5, 0.25, 0.35], [7, 0.12, 0.2]] }, seat: [-0.3, 0.55, 0.4], centre: 67 },
    shamisen: { short: { lo: 36, hi: 88, sec: 0.7, tap: 0.35, parts: [[1, 0.8, 0.45], [2, 0.9, 0.35], [3, 0.8, 0.28], [4, 0.55, 0.2], [5.1, 0.45, 0.15], [7.2, 0.3, 0.1], [9.4, 0.2, 0.07]] }, seat: [0.3, 0.42, 0.25], centre: 62 },
    shakuhachi: { long: { lo: 55, hi: 91, sec: 3.5, voices: 1, spread: 0, vib: 20, attack: 0.09, hiss: 0.12, amp: (k) => [0, 1, 0.25, 0.12, 0.05, 0.03][k] || 0 }, seat: [-0.12, 0.5, 0.55], centre: 72 },
    ryuteki: { long: { lo: 62, hi: 100, sec: 3.5, voices: 1, spread: 0, vib: 14, attack: 0.07, hiss: 0.07, amp: (k) => [0, 1, 0.4, 0.15, 0.07][k] || 0 }, seat: [0.15, 0.36, 0.6], centre: 79 },
    sho: { long: { lo: 55, hi: 100, sec: 5, voices: 3, spread: 6, vib: 2, attack: 0.7, amp: (k) => [0, 1, 0.55, 0.4, 0.2, 0.14, 0.08][k] || 0 }, seat: [0.1, 0.2, 0.65], centre: 79 },
    suzu: { short: { lo: 72, hi: 108, sec: 1.2, tap: 0.2, parts: [[1, 0.8, 0.9], [1.51, 0.6, 0.6], [2.37, 0.4, 0.4]] }, seat: [0.4, 0.22, 0.5], centre: 91 },
    hyoshigi: { drum: { sec: 0.25, noise: [0.2, 0.012, 0.2, 0.7], parts: [[2.6, 1, 0.09], [4.1, 0.6, 0.05]] }, seat: [0.35, 0.35, 0.45] },
    taiko: { drum: { sec: 1.2, noise: [0.25, 0.08, 0, 0.12], parts: [[0.16, 1, 1], [0.27, 0.5, 0.5], [0.39, 0.25, 0.25]] }, seat: [0, 0.6, 0.45] },
    shimedaiko: { drum: { sec: 0.3, noise: [0.3, 0.02, 0.15, 0.55], parts: [[0.6, 0.8, 0.12], [0.95, 0.4, 0.07]] }, seat: [-0.3, 0.3, 0.3] },
  },
  plan: {
    start: { vol: 1.8, speed: 0.9, form: [
      { s: 'A', lead: [['koto', 0, 0.85]], counter: [['shakuhachi', 0, 0.25]], bass: [['koto', 0, 0.55]], grid: [['sho', 'x---', 0.4, 12]] },
      { s: 'B', lead: [['shakuhachi', 0, 0.75]], counter: [['koto', 0, 0.35]], bass: [['cellos', 0, 0.35]], grid: [['sho', 'x---', 0.35, 12]] },
    ] },
    // 里：尺八ひとり → 琴の分散和音と鼓 → 琴が節を受け取る
    sato: { vol: 1.8, form: [
      { s: 'A', lead: [['shakuhachi', 0, 0.85]], bass: [['koto', 0, 0.55]], grid: [['suzu', 'x.......', 0.2]] },
      { s: 'B', lead: [['shakuhachi', 0, 0.8]], counter: [['koto', 0, 0.3]], bass: [['cellos', 0, 0.4]], grid: [['koto', '1.3.5.3.', 0.32, 12], ['hyoshigi', '....x...', 0.25]] },
      { s: 'A', lead: [['koto', 0, 0.85]], counter: [['shakuhachi', 0, 0.3]], bass: [['pizz', 0, 0.5]], grid: [['sho', 'x---', 0.3, 12], ['shimedaiko', 'x.....x.', 0.25]] },
      { s: 'B', lead: [['ryuteki', 12, 0.5], ['koto', 0, 0.55]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.6.', 0.35, 12], ['suzu', '....x...', 0.22]] },
    ] },
    // 屋敷：拍子木と忍び足 → 笛が加わる
    yashiki: { vol: 1.9, form: [
      { s: 'A', lead: [['shamisen', 0, 0.7]], bass: [['pizz', 0, 0.6]], grid: [['hyoshigi', 'x...x.x.', 0.35]] },
      { s: 'B', lead: [['shakuhachi', 0, 0.75]], bass: [['pizz', 0, 0.55]], grid: [['shamisen', 'o.f.o.f.', 0.25, 12], ['hyoshigi', '......x.', 0.3], ['shimedaiko', '..x.....', 0.25]] },
      { s: 'A', lead: [['clarinet', 0, 0.55], ['koto', 12, 0.45]], bass: [['bassoon', 0, 0.45]], grid: [['shimedaiko', 'x.,,x.,,', 0.3], ['suzu', '....x...', 0.2]] },
      { s: 'B', lead: [['koto', 0, 0.8]], bass: [['cellos', 0, 0.45]], grid: [['sho', 'x---', 0.3, 12], ['hyoshigi', 'x.......', 0.3]] },
    ] },
    // 床下：同じ節を低く、まばらに
    nuke: { vol: 1.9, speed: 0.86, form: [
      { s: 'B', lead: [['bassoon', -12, 0.6]], bass: [['cellos', 0, 0.5]], grid: [['suzu', 'x.......', 0.2], ['taiko', 'x.......', 0.25]] },
      { s: 'A', lead: [['shakuhachi', 0, 0.6]], bass: [['pizz', 0, 0.5]], grid: [['harp', '1...5...', 0.35, 12], ['hyoshigi', '....x...', 0.25]] },
    ] },
    // 大凧：太鼓が入って一気に広がる
    tako: { vol: 1.25, form: [
      { s: 'A', lead: [['violins', 0, 0.8], ['shakuhachi', 0, 0.45]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345678', 0.35, 12], ['taiko', 'x...x.x.', 0.45], ['cymbal', 'x.......', 0.2]] },
      { s: 'B', lead: [['ryuteki', 0, 0.55], ['violins', 0, 0.6]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['koto', '1.3.5.6.', 0.4, 12], ['taiko', 'x.......', 0.4], ['suzu', 'x...x...', 0.22]] },
      { s: 'A', lead: [['horn', -12, 0.6], ['koto', 0, 0.6]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['sho', 'x---', 0.4, 12], ['taiko', 'x..x..x.', 0.4]] },
    ] },
    // 屋根
    yane: { vol: 1.9, form: [
      { s: 'A', lead: [['koto', 0, 0.9]], bass: [['pizz', 0, 0.6]], grid: [['shimedaiko', 'x.x.xxx.', 0.35], ['hyoshigi', '....x...', 0.25]] },
      { s: 'A', lead: [['shamisen', 0, 0.8, 's'], ['koto', 12, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['shimedaiko', 'x.x.x.xx', 0.35], ['taiko', 'x...x...', 0.3]] },
      { s: 'A', lead: [['ryuteki', 12, 0.55]], bass: [['cellos', 0, 0.45, 's']], grid: [['koto', 'o.f.o.f.', 0.4, 12], ['taiko', 'x.x.x...', 0.35], ['suzu', '....x...', 0.2]] },
    ] },
    // 天守の上
    tenshu: { vol: 2.0, form: [
      { s: 'A', lead: [['celesta', 0, 0.7]], bass: [['cellos', 0, 0.4]], grid: [['sho', 'x---', 0.45, 12]] },
      { s: 'A', lead: [['shakuhachi', 0, 0.75]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.6.', 0.35, 12], ['sho', 'x---', 0.3, 12]] },
      { s: 'A', lead: [['violins', 0, 0.65], ['koto', 0, 0.45]], bass: [['cellos', 0, 0.5]], grid: [['celesta', '1.3.5.3.', 0.3, 12], ['suzu', '....x...', 0.2]] },
    ] },
    win: { vol: 1.4, fresh: true, last: true, form: [{ s: 'A', lead: [['koto', 0, 0.9], ['ryuteki', 0, 0.5]], bass: [['cellos', 0, 0.6]], grid: [['sho', 'x---', 0.5, 12], ['suzu', 'x.x.x.x.', 0.25], ['taiko', 'x.......', 0.45]] }] },
    over: { vol: 1.2, fresh: true, last: true, form: [{ s: 'A', lead: [['shakuhachi', 0, 0.85]], bass: [['cellos', 0, 0.45]], grid: [['koto', 'o...', 0.5]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'start';
    if (b.vy < -6) return null;
    if (b.z < -30) return 'tenshu';
    if (b.z < -16 && b.y > 8) return 'yane';
    if (b.z < -2.6 && b.x < 2) return 'tako';
    if (b.x < 13 && b.z < 6 && b.y < 0.3) return 'nuke';
    if (b.z < 23 && b.x < 25) return 'yashiki';
    return 'sato';
  },
  sounds: {
    goal: (s, t) => { [55, 62, 67, 69, 71, 74, 79, 81, 83, 86, 91].forEach((n, i) => s.voice('koto', 440 * 2 ** ((n - 69) / 12), t + i * 0.055, 1.6, 0.8)); [1568, 2349, 3136].forEach((f, i) => s.tone(f, t + 0.6 + i * 0.09, 1.1, 0.07, 'sine')); },
    // 仕掛けの合図と動き。からくりは木の「カタッ」、床は擦れる音、天井は地鳴りと落ちる音
    'clack:karakuri': (s, t) => [0, 0.09].forEach((d) => { s.tone(820, t + d, 0.05, 0.16, 'triangle', 560); s.burst(t + d, 0.03, 0.2, 3000); }),
    'swing:tatami': (s, t) => { s.burst(t, 0.45, 0.22, 900); s.tone(1175, t, 0.12, 0.1, 'sine'); s.tone(1175, t + 0.18, 0.12, 0.1, 'sine'); },
    'tip:gogo': (s, t) => { s.tone(58, t, 0.9, 0.35, 'sawtooth', 44); s.burst(t, 0.9, 0.2, 220); [0, 0.3, 0.6].forEach((d) => s.tone(1568, t + d, 0.1, 0.08, 'sine')); },
    'strike:dosun': (s, t) => { s.tone(96, t, 0.4, 0.45, 'sine', 40); s.burst(t, 0.18, 0.4, 500); },
    'ding:kakejiku': (s, t) => { s.burst(t, 0.7, 0.25, 2600); [62, 63, 67, 69, 70, 74].forEach((n, i) => s.voice('koto', 440 * 2 ** ((n - 69) / 12), t + i * 0.08, 1.4, 0.6)); },
    'gust:takeoff': (s, t) => { s.burst(t, 1.4, 0.35, 1100); s.tone(220, t, 1.2, 0.14, 'sine', 880); [0, 0.22, 0.44].forEach((d) => s.voice('deep', 73, t + d, 0.8, 0.7)); },
    crumble: (s, t) => { [2300, 1800, 2700].forEach((f, i) => s.tone(f, t + i * 0.05, 0.09, 0.09, 'triangle', f * 0.7)); s.burst(t, 0.1, 0.2, 4000); },
    splash: (s, t) => { s.burst(t, 0.5, 0.45, 1400); s.tone(160, t, 0.35, 0.2, 'sine', 60); },
    hit: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(392, t, 0.1, k * 0.3, 'triangle', 370); s.burst(t, 0.03, k * 0.2, 2400); },
    bump: (s, t) => [1319, 1976, 2637].forEach((f, i) => s.tone(f, t + i * 0.03, 0.5, 0.16 - i * 0.04, 'sine')),
    check: (s, t) => { [1568, 2349, 2794].forEach((f, i) => s.tone(f, t + i * 0.07, 0.7, 0.09, 'sine')); s.voice('koto', 587, t, 1.2, 0.7); s.voice('koto', 880, t + 0.14, 1.2, 0.7); },
    fall: (s, t) => { s.tone(620, t, 0.6, 0.16, 'sine', 180); s.voice('koto', 147, t + 0.1, 1, 0.6); },
    timeup: (s, t) => [0, 0.35, 0.6, 0.78].forEach((d) => { s.tone(330, t + d, 0.22, 0.3, 'sine', 180); s.burst(t + d, 0.04, 0.25, 1800); }),
  },
  world: { air: ['wind', 'crickets'], space: 0.38 },
  bridge: { run: 'koto', hold: [['sho', 0.25]], roll: 'taiko', swell: 'swell' },
};
