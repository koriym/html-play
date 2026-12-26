// 中世の城の曲。「夏は来たりぬ」「武装した人」「グリーンスリーヴス」は記憶で書いた旋律（記憶・未照合）。ほかは自作
// 朝霧の森。「夏は来たりぬ」ふう（記憶・未照合）
const mori = `
key: F
meter: 36
bpm: 112

[A.lead]
C5/12 A4/6 C5/12 D5/6 | C5/12 A#4/6 A4/18 | A#4/12 G4/6 A#4/12 A4/6 | A#4/6 A4/6 G4/6 F4/18 |
F5/12 C5/6 D5/12 C5/6 | A4/12 F4/6 G4/18 | A4/12 A#4/6 C5/12 D5/6 | C5/12 A4/6 F4/18 |
[A.counter]
F4/18 G4/18 | F4/36 | G4/18 F4/18 | G4/18 A4/18 |
A4/18 A#4/18 | F4/18 E4/18 | F4/18 A4/18 | G4/18 A4/18 |
[A.bass]
F2/18 C3/18 | F2/18 C3/18 | G2/18 C3/18 | C3/18 F2/18 |
F2/18 C3/18 | F2/18 C3/18 | F2/18 A#2/18 | C3/18 F2/18 |
[A.chords]
F/36 | F/36 | Gm/18 F/18 | C/18 F/18 |
F/36 | F/18 C/18 | F/36 | C/18 F/18 |
`;
// 跳ね橋。自作の行進
const hashi = `
key: Dm
meter: 48
bpm: 100

[A.lead]
D4/12 A4/24 G4/12 | F4/12 G4/12 A4/24 | C5/12 A#4/12 A4/12 G4/12 | A4/48 |
D5/12 C5/12 A4/24 | A#4/12 A4/12 G4/24 | F4/12 G4/12 E4/12 C4/12 | D4/48 |
[A.bass]
D3/24 A2/24 | D3/24 A2/24 | F2/24 G2/24 | A2/24 E3/24 |
D3/24 F3/24 | G2/24 D3/24 | A#2/24 C3/24 | D3/48 |
[A.chords]
Dm/48 | Dm/48 | F/24 Gm/24 | A/48 |
Dm/24 F/24 | Gm/48 | A#/24 C/24 | Dm/48 |
`;
// 祭りの市。「武装した人」（記憶・未照合）
const ichi = `
key: G
meter: 36
bpm: 132

[A.lead]
G4/24 C5/12 | C5/12 D5/12 E5/12 | D5/24 C5/12 | D5/36 |
G5/24 F5/12 | E5/12 D5/12 C5/12 | D5/12 C5/12 A#4/12 | C5/36 |
G4/24 G4/12 | C5/24 A#4/12 | A4/12 G4/12 A4/12 | G4/36 |
[A.counter]
C4/36 | E4/36 | G4/24 E4/12 | G4/36 |
C5/36 | G4/36 | F4/36 | E4/36 |
E4/36 | E4/36 | F4/36 | D4/36 |
[A.bass]
C3/12 r/12 G2/12 | C3/12 r/12 G2/12 | G2/12 r/12 D3/12 | G2/12 D3/12 G2/12 |
C3/12 r/12 G2/12 | C3/12 r/12 G2/12 | F2/12 r/12 G2/12 | C3/12 G2/12 C2/12 |
C3/12 r/12 G2/12 | C3/12 r/12 G2/12 | F2/12 r/12 D2/12 | G2/36 |
[A.chords]
C/36 | C/36 | G/24 C/12 | G/36 |
C/36 | C/36 | F/24 Gm/12 | C/36 |
C/36 | C/24 Gm/12 | F/36 | G/36 |
`;
// 空を飛ぶ。自作の上り
const sora = `
key: D
meter: 48
bpm: 104

[A.lead]
D4/12 A4/12 D5/24 | E5/12 F#5/12 A5/24 | B5/12 A5/12 G5/12 F#5/12 | E5/24 A5/24 |
F#5/24 D5/12 A5/12 | B5/24 D6/24 | A5/12 G5/12 F#5/12 E5/12 | D5/48 |
[A.counter]
F#4/48 | A4/48 | D5/48 | C#5/48 |
D5/48 | G5/48 | F#5/24 C#5/24 | F#4/48 |
[A.bass]
D2/48 | A2/48 | G2/48 | A2/48 |
D3/48 | G2/48 | A2/48 | D2/48 |
[A.chords]
D/48 | A/48 | G/48 | A/48 |
D/48 | G/48 | D/24 A/24 | D/48 |
`;
// 塔と城壁。「グリーンスリーヴス」（記憶・未照合）
const kabe = `
key: Am
meter: 36
bpm: 116

[A.lead]
r/24 A4/12 | C5/24 D5/12 | E5/18 F5/6 E5/12 | D5/24 B4/12 | G4/18 A4/6 B4/12 |
C5/24 A4/12 | A4/18 G#4/6 A4/12 | B4/24 G#4/12 | E4/24 A4/12 |
C5/24 D5/12 | E5/18 F5/6 E5/12 | D5/24 B4/12 | G4/18 A4/6 B4/12 |
C5/18 B4/6 A4/12 | G#4/18 F#4/6 G#4/12 | A4/36 | A4/36 |
[A.bass]
r/36 | A2/36 | C3/36 | G2/36 | G2/36 |
A2/36 | A2/36 | E2/36 | E2/36 |
A2/36 | C3/36 | G2/36 | G2/36 |
A2/36 | E2/36 | A2/36 | A2/36 |
[A.chords]
Am/36 | Am/36 | C/36 | G/36 | G/36 |
Am/36 | Am/36 | E/36 | E/36 |
Am/36 | C/36 | G/36 | G/36 |
Am/36 | E/36 | Am/36 | Am/36 |
`;
// 台所。自作の輪舞
const dai = `
key: D
meter: 48
bpm: 126

[A.lead]
D5/6 E5/6 F#5/12 D5/12 A4/12 | B4/6 C5/6 D5/12 B4/12 G4/12 | A4/6 B4/6 C5/12 E5/12 C5/12 | D5/12 F#5/12 A5/24 |
G5/6 F#5/6 E5/12 G5/12 B5/12 | A5/6 G5/6 F#5/12 D5/24 | E5/12 D5/12 C5/12 E5/12 | D5/24 D5/24 |
[A.bass]
D3/12 r/12 A2/12 r/12 | G2/12 r/12 D3/12 r/12 | A2/12 r/12 E3/12 r/12 | D3/12 r/12 A2/12 r/12 |
C3/12 r/12 G2/12 r/12 | D3/12 r/12 A2/12 r/12 | C3/12 r/12 C3/12 r/12 | D3/12 r/12 D2/24 |
[A.chords]
D/48 | G/48 | Am/48 | D/48 |
C/48 | D/48 | C/48 | D/48 |
`;
// 大広間。自作のパヴァーヌ
const hiroma = `
key: Gm
meter: 48
bpm: 84

[A.lead]
G4/24 A#4/12 C5/12 | D5/36 D5/12 | D#5/12 D5/12 C5/12 A#4/12 | C5/48 |
A#4/24 D5/12 F5/12 | D#5/24 D5/12 C5/12 | A#4/12 C5/12 A4/24 | G4/48 |
[A.counter]
D4/48 | F4/48 | G4/48 | F4/48 |
F4/48 | G4/48 | D4/24 F#4/24 | D4/48 |
[A.bass]
G2/24 D3/24 | A#2/24 F3/24 | D#3/24 A#2/24 | F2/24 C3/24 |
A#2/24 F3/24 | C3/24 G2/24 | D3/24 D2/24 | G2/48 |
[A.chords]
Gm/48 | A#/48 | D#/48 | F/48 |
A#/48 | Cm/48 | Gm/24 D/24 | G/48 |
`;
// 玉座の間。自作の賛歌
const gyokuza = `
key: C
meter: 48
bpm: 88

[A.lead]
E5/24 G5/24 | F5/12 E5/12 D5/24 | E5/12 F5/12 G5/12 C6/12 | B5/48 |
A5/24 C6/12 A5/12 | G5/24 E5/24 | F5/12 E5/12 D5/12 G5/12 | E5/48 |
[A.counter]
C5/48 | A4/24 B4/24 | C5/48 | D5/48 |
C5/48 | C5/48 | A4/24 B4/24 | C5/48 |
[A.bass]
C3/48 | D3/24 G2/24 | C3/24 A2/24 | G2/48 |
F2/48 | C3/48 | D3/24 G2/24 | C3/48 |
[A.chords]
C/48 | Dm/24 G/24 | C/24 Am/24 | G/48 |
F/48 | C/48 | Dm/24 G/24 | C/48 |
`;
const win = `
key: C
meter: 48
bpm: 120

[A.lead]
G4/6 C5/6 E5/6 G5/6 C6/18 G5/6 | A5/12 B5/12 C6/24 | [E5 G5 C6]/48 |
[A.bass]
C3/48 | F2/24 G2/24 | C2/48 |
[A.chords]
C/48 | F/24 G/24 | C/48 |
`;
const over = `
key: Am
meter: 48
bpm: 72

[A.lead]
E5/24 D5/12 C5/12 | B4/24 G#4/24 | A4/48 |
[A.bass]
C3/48 | E2/48 | A2/48 |
[A.chords]
Am/48 | E/48 | Am/48 |
`;

export default {
  score: { start: gyokuza, mori, hashi, ichi, sora, kabe, dai, hiroma, gyokuza, win, over },
  band: {
    recorder: { long: { lo: 60, hi: 98, sec: 3, voices: 1, spread: 0, vib: 8, attack: 0.03, hiss: 0.07, amp: (k) => [0, 1, 0.14, 0.2, 0.03, 0.04][k] || 0 }, seat: [-0.15, 0.45, 0.4], centre: 74 },
    crumhorn: { long: { lo: 48, hi: 86, sec: 3, voices: 2, spread: 5, vib: 3, attack: 0.03, amp: (k, f) => (k % 2 ? 1 : 0.25) / k ** 0.6 / (1 + (f / 2600) ** 2) }, seat: [0.2, 0.26, 0.3], centre: 66 },
    hurdy: { long: { lo: 36, hi: 72, sec: 5, voices: 4, spread: 10, vib: 2, attack: 0.12, hiss: 0.04, amp: (k, f) => 1 / k / (1 + (f / 1400) ** 2) }, seat: [0.05, 0.22, 0.35], centre: 50 },
    lute: { short: { lo: 40, hi: 92, sec: 1.6, tap: 0.18, parts: [[1, 1, 1.2], [2, 0.7, 0.8], [3, 0.45, 0.55], [4, 0.3, 0.4], [5, 0.18, 0.3], [6, 0.1, 0.2]] }, seat: [0.3, 0.5, 0.3], centre: 62 },
    tabor: { drum: { sec: 0.35, noise: [0.3, 0.05, 0.1, 0.4], parts: [[0.3, 1, 0.2], [0.55, 0.35, 0.1]] }, seat: [-0.2, 0.35, 0.35] },
  },
  plan: {
    start: { score: 'gyokuza', vol: 1.6, speed: 0.9, form: [
      { s: 'A', lead: [['lute', 0, 0.9]], counter: [['recorder', 0, 0.3]], bass: [['lute', 0, 0.55]] },
    ] },
    mori: { vol: 1.7, form: [
      { s: 'A', lead: [['recorder', 0, 0.8]], bass: [['pizz', 0, 0.5]], grid: [['lute', '1.3.5.', 0.3]] },
      { s: 'A', lead: [['recorder', 0, 0.75]], counter: [['flute', 0, 0.35]], bass: [['lute', 0, 0.55]], grid: [['harp', '135135', 0.22, 12], ['triangle', 'x.....', 0.2]] },
      { s: 'A', lead: [['oboe', 0, 0.55]], counter: [['recorder', 0, 0.35]], bass: [['cellos', 0, 0.35]], grid: [['lute', 'o.f.x.', 0.3], ['tabor', 'x..x.,', 0.25]] },
    ] },
    hashi: { vol: 1.7, form: [
      { s: 'A', lead: [['crumhorn', 0, 0.75]], bass: [['hurdy', 0, 0.55]], grid: [['tabor', 'x.,.x.,,', 0.45]] },
      { s: 'A', lead: [['horn', -12, 0.6], ['crumhorn', 0, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['tabor', 'x..xx.x.', 0.45], ['lute', 'x.x.x.x.', 0.22]] },
    ] },
    ichi: { vol: 1.6, form: [
      { s: 'A', lead: [['crumhorn', 0, 0.85]], bass: [['pizz', 0, 0.65]], grid: [['tabor', 'x..,x,', 0.5], ['tambourine', '..x.xx', 0.25]] },
      { s: 'A', lead: [['recorder', 12, 0.55]], counter: [['crumhorn', 0, 0.35]], bass: [['hurdy', 0, 0.45]], grid: [['lute', 'o.f.x.', 0.4], ['tabor', 'x..x.x', 0.45]] },
      { s: 'A', lead: [['trumpet', 0, 0.5], ['recorder', 12, 0.35]], counter: [['trombone', -12, 0.35]], bass: [['cellos', 0, 0.55, 's']], grid: [['tabor', 'x.xx,x', 0.5], ['tambourine', 'x.x.x.', 0.25]] },
    ] },
    sora: { vol: 1.3, fresh: true, form: [
      { s: 'A', lead: [['horn', -12, 0.65], ['violins', 0, 0.55]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['harp', '12345678', 0.35, 12], ['timpani', 'x...x.x.', 0.4], ['cymbal', 'x.......', 0.22]] },
    ] },
    kabe: { vol: 1.8, form: [
      { s: 'A', lead: [['recorder', 0, 0.75]], bass: [['lute', 0, 0.55]], grid: [['lute', '135.3.', 0.35]] },
      { s: 'A', lead: [['flute', 0, 0.55], ['lute', 0, 0.6]], bass: [['cellos', 0, 0.4]], grid: [['harp', '135135', 0.28], ['triangle', 'x.....', 0.15]] },
      { s: 'A', lead: [['oboe', 0, 0.55]], bass: [['cellos', 0, 0.45]], grid: [['lute', 'o.x.x.', 0.35], ['tabor', 'x...,.', 0.22]] },
    ] },
    dai: { vol: 1.6, form: [
      { s: 'A', lead: [['recorder', 0, 0.7]], bass: [['pizz', 0, 0.65]], grid: [['wood', 'x.xx..x.', 0.4], ['tabor', 'x...x...', 0.35]] },
      { s: 'A', lead: [['crumhorn', 0, 0.7]], bass: [['pizz', 0, 0.65]], grid: [['lute', '..x...x.', 0.35], ['wood', 'x.x.xxx.', 0.35], ['tambourine', '..x...x.', 0.25]] },
      { s: 'A', lead: [['lute', 0, 0.85], ['recorder', 12, 0.3]], bass: [['cellos', 0, 0.5, 's']], grid: [['tabor', 'x.xxx.x.', 0.4], ['triangle', '....x...', 0.25]] },
    ] },
    hiroma: { vol: 1.7, form: [
      { s: 'A', lead: [['trombone', -12, 0.55], ['crumhorn', 0, 0.3]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['tabor', 'x...,.,.', 0.4]] },
      { s: 'A', lead: [['violins', 0, 0.6]], counter: [['recorder', 12, 0.3]], bass: [['hurdy', 0, 0.45]], grid: [['lute', '1.3.5.3.', 0.35], ['tabor', 'x...x.,,', 0.35]] },
    ] },
    gyokuza: { vol: 1.6, form: [
      { s: 'A', lead: [['horn', -12, 0.65], ['recorder', 0, 0.4]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.3, 12]] },
      { s: 'A', lead: [['trumpet', 0, 0.5], ['violins', 0, 0.55]], counter: [['horn', -12, 0.45]], bass: [['trombone', 0, 0.4], ['cellos', 0, 0.45]], grid: [['timpani', 'x...x...', 0.35], ['glock', '....x...', 0.2, 12]] },
    ] },
    win: { vol: 1.4, fresh: true, last: true, form: [{ s: 'A', lead: [['trumpet', 0, 0.7], ['recorder', 12, 0.4], ['glock', 12, 0.3]], bass: [['trombone', 0, 0.45], ['cellos', 0, 0.5]], grid: [['harp', '12345678', 0.35, 12], ['timpani', 'x...x...', 0.45], ['cymbal', 'x.......', 0.22]] }] },
    over: { vol: 1.3, fresh: true, last: true, form: [{ s: 'A', lead: [['recorder', 0, 0.7]], bass: [['cellos', 0, 0.45]], grid: [['lute', 'o...', 0.5]] }] },
  },
  // 場所は面の高さと位置で分ける（森・橋・中庭の市 → 飛行 → 塔と城壁 → 台所 → 大広間 → 玉座）
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'start';
    if (b.vy < -6) return null;
    if (b.y > 6.5 && b.z > 17.5 && b.x < 23) return 'sora';
    if (b.y > 8) return 'kabe';
    if (b.x > 33 && b.z < 12) return 'gyokuza';
    if (b.x >= 29) return 'hiroma';
    if (b.x >= 23.5 && b.y > 5.5 && b.z < 22.5) return 'dai';
    if (b.x >= 18) return 'ichi';
    if (b.x >= 9) return 'hashi';
    return 'mori';
  },
  sounds: {
    goal: (s, t) => { [523, 587, 659, 784, 880, 1047, 1319, 1568].forEach((f, i) => s.voice('harp', f, t + i * 0.06, 1.6, 0.8)); [0, 0.5, 1.1].forEach((d) => { s.tone(392, t + d, 1.4, 0.12, 'sine'); s.tone(1046, t + d, 1, 0.07, 'sine'); }); },
    spring: (s, t) => { s.tone(90, t, 0.25, 0.4, 'sine', 50); s.burst(t, 0.5, 0.3, 600); s.tone(200, t + 0.1, 0.8, 0.14, 'triangle', 700); },
    hit: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(220, t, 0.1, k * 0.3, 'triangle', 190); s.burst(t, 0.03, k * 0.2, 1600); },
    check: (s, t) => { s.voice('harp', 587, t, 1.2, 0.7); s.voice('harp', 880, t + 0.14, 1.2, 0.7); s.tone(1175, t + 0.14, 0.6, 0.07, 'sine'); },
    splash: (s, t) => { s.burst(t, 0.6, 0.45, 1400); s.tone(150, t, 0.4, 0.2, 'sine', 55); },
    fall: (s, t) => { s.tone(620, t, 0.6, 0.16, 'sine', 180); s.burst(t + 0.45, 0.4, 0.3, 900); },
    timeup: (s, t) => [0, 0.35, 0.7].forEach((d) => s.tone(262, t + d, 0.3, 0.25, 'triangle', 196)),
  },
  world: { air: ['birds', 'wind'], space: 0.34 },
  bridge: { run: 'lute', hold: [['hurdy', 0.3]], roll: 'tabor', swell: 'swell' },
};
