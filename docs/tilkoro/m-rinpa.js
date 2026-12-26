// 屏風の旅の曲。ドヴォルザーク「アメリカ」、雅楽から出た「越天楽今様」、パーセル「ディドの嘆き」。
// 旋律は記憶で書き、楽譜と照合していない。編曲は自作
// ドヴォルザーク「アメリカ」第1楽章の主題。5音の節なので箏と尺八に合う
const america = `
key: F
meter: 48
bpm: 84

[I.bass]
F2/48 | F2/48 |
[I.chords]
F/48 | F/48 |

[A.lead]
F4/12 G4/6 A4/6 C5/12 A4/12 | G4/9 F4/3 D4/12 C4/24 | F4/12 G4/6 A4/6 C5/9 D5/3 C5/12 | A4/12 C5/9 D5/3 C5/24 |
D5/12 C5/6 A4/6 G4/12 A4/6 G4/6 | F4/12 D4/12 C4/24 | F4/12 G4/6 A4/6 C5/12 A4/12 | G4/9 F4/3 D4/12 F4/24 |
[A.counter]
C4/48 | A#3/24 A3/24 | C4/48 | F4/24 E4/24 |
F4/24 E4/24 | A3/48 | C4/24 F4/24 | D4/24 C4/24 |
[A.bass]
F2/24 C3/24 | G2/24 C3/24 | F2/24 C3/24 | F2/24 C3/24 |
A#2/24 C3/24 | D3/24 A2/24 | F2/24 C3/24 | C2/24 F2/24 |
[A.chords]
F/48 | Gm7/24 F/24 | F/48 | F/48 |
A#/24 C/24 | Dm/48 | F/48 | C7/24 F/24 |

[B.lead]
A4/12 C5/6 D5/6 F5/12 D5/12 | C5/9 A4/3 G4/12 F4/24 | A4/12 C5/6 D5/6 F5/9 G5/3 F5/12 | D5/12 C5/12 A4/24 |
F5/12 D5/6 C5/6 D5/12 C5/6 A4/6 | G4/12 F4/12 D4/24 | C4/12 F4/6 G4/6 A4/12 C5/12 | A4/9 G4/3 F4/36 |
[B.counter]
F4/48 | E4/24 D4/24 | F4/48 | F4/24 E4/24 |
A4/24 F4/24 | D4/24 A#3/24 | A3/24 C4/24 | A#3/24 A3/24 |
[B.bass]
D3/24 A#2/24 | C3/24 F2/24 | D3/24 A#2/24 | A#2/24 F2/24 |
D3/24 A#2/24 | G2/24 A#2/24 | F2/24 A2/24 | C3/24 F2/24 |
[B.chords]
Dm/24 A#/24 | C7/24 F/24 | Dm/24 A#/24 | A#/24 F/24 |
Dm/24 A#/24 | Gm7/48 | F/48 | C7/24 F/24 |
`;
const etenraku = `
key: C
meter: 48
bpm: 92

[A.lead]
D4/24 D4/12 E4/12 | G4/24 E4/24 | D4/24 E4/12 D4/12 | B3/48 |
D4/24 E4/12 G4/12 | A4/24 B4/24 | A4/12 G4/12 E4/24 | D4/48 |
G4/24 G4/12 A4/12 | B4/24 D5/24 | B4/24 A4/12 G4/12 | E4/48 |
D4/24 E4/12 G4/12 | A4/24 G4/12 E4/12 | D4/12 E4/12 D4/12 B3/12 | D4/48 |
[A.bass]
D2/48 | G2/48 | D2/48 | E2/48 | D2/48 | A2/48 | A2/48 | D2/48 |
G2/48 | G2/48 | G2/48 | E2/48 | D2/48 | A2/48 | B1/48 | D2/48 |
[A.chords]
Dm7/48 | G/48 | Dm7/48 | Em/48 | Dm7/48 | Am7/48 | Am7/48 | Dm7/48 |
G/48 | G/48 | G/48 | Em/48 | Dm7/48 | Am7/48 | Em7/48 | Dm7/48 |
`;
// パーセル「ディドの嘆き」。半音で下る低音の上を尺八が歌う
const lament = `
key: Gm
meter: 36
bpm: 63

[A.lead]
D4/12 G4/24 | A4/12 A#4/24 | C5/18 A#4/6 A4/12 | A#4/12 A4/12 G4/6 F#4/6 | G4/36 |
D4/12 G4/24 | A4/12 A#4/24 | C5/18 A#4/6 A4/12 | A#4/12 A4/12 G4/6 F#4/6 | G4/36 |
[A.counter]
A#3/12 A3/24 | D4/36 | G3/12 A3/24 | D4/12 D#4/12 D4/12 | A#3/36 |
A#3/12 A3/24 | D4/36 | G3/12 A3/24 | D4/12 D#4/12 D4/12 | A#3/36 |
[A.bass]
G3/12 F#3/24 | F3/12 E3/24 | D#3/12 D3/24 | A#2/12 C3/12 D3/12 | G2/24 G3/12 |
G3/12 F#3/24 | F3/12 E3/24 | D#3/12 D3/24 | A#2/12 C3/12 D3/12 | G2/36 |
[A.chords]
Gm/12 D/24 | Dm/12 C/24 | Cm/12 D/24 | Gm/12 Cm/12 D/12 | Gm/36 |
Gm/12 D/24 | Dm/12 C/24 | Cm/12 D/24 | Gm/12 Cm/12 D/12 | Gm/36 |

[B.lead]
D5/12 D5/12 D5/12 | D5/24 r/12 | D5/12 D5/12 D5/12 | G5/24 D5/12 | D#5/12 D5/12 C5/12 |
A#4/12 A4/12 D5/12 | G5/24 F5/12 | D#5/12 D5/12 C5/12 | A#4/12 A4/12 G4/6 F#4/6 | G4/36 |
[B.counter]
A#3/12 A3/24 | A3/12 G3/24 | G3/12 F#3/24 | A#3/24 A3/12 | G3/36 |
D4/12 F#4/24 | A#4/36 | G4/12 F#4/24 | D4/12 D#4/12 D4/12 | A#3/36 |
[B.bass]
G3/12 F#3/24 | F3/12 E3/24 | D#3/12 D3/24 | A#2/12 C3/12 D3/12 | G2/24 G3/12 |
G3/12 F#3/24 | F3/12 E3/24 | D#3/12 D3/24 | A#2/12 C3/12 D3/12 | G2/36 |
[B.chords]
Gm/12 D/24 | Dm/12 C/24 | Cm/12 D/24 | Gm/12 Cm/12 D/12 | Gm/36 |
Gm/12 D/24 | Dm/12 C/24 | Cm/12 D/24 | Gm/12 Cm/12 D/12 | Gm/36 |
`;
const end = `
key: C
meter: 48
bpm: 80

[W.lead]
E4/12 F4/12 B4/6 A4/6 F4/12 | E4/12 A4/12 B4/12 E5/12 | [A4 C#5 E5]/48 |
[W.bass]
D3/48 | E2/48 | A2/48 |
[W.chords]
Dm/48 | E7/48 | A/48 |
`;

export default {
  score: { main: america, wind: etenraku, moon: lament, morning: america, win: end, over: lament },
  band: {
    koto: { short: { lo: 36, hi: 96, sec: 2.2, tap: 0.12, parts: [[1, 1, 1.7], [2, 0.7, 1.1], [3, 0.5, 0.75], [4, 0.35, 0.5], [5, 0.25, 0.35], [7, 0.12, 0.2]] }, seat: [-0.3, 0.5, 0.45], centre: 67 },
    shakuhachi: { long: { lo: 55, hi: 91, sec: 4, voices: 1, spread: 0, vib: 18, attack: 0.1, hiss: 0.12, amp: (k) => [0, 1, 0.25, 0.12, 0.05, 0.03][k] || 0 }, seat: [0.15, 0.5, 0.6], centre: 72 },
    sho: { long: { lo: 55, hi: 96, sec: 4, voices: 3, spread: 6, vib: 1, attack: 0.8, amp: (k) => [0, 1, 0.5, 0.45, 0.25, 0.2, 0.12, 0.08][k] || 0 }, seat: [0, 0.25, 0.6], centre: 74 },
    pad: { long: { lo: 40, hi: 84, sec: 4, voices: 6, spread: 18, vib: 3, attack: 0.6, amp: (k, f) => 1 / k / (1 + (f / 1500) ** 2) }, seat: [0, 0.3, 0.6], centre: 62 },
    wadaiko: { drum: { sec: 1.2, noise: [0.25, 0.08, 0, 0.12], parts: [[0.16, 1, 1], [0.27, 0.5, 0.5], [0.39, 0.25, 0.25]] }, seat: [0, 0.6, 0.45] },
  },
  plan: {
    // 座敷と春: 箏ひとり → 尺八が歌う → 合わせて高く
    main: { vol: 1.8, form: [
      { s: 'I', grid: [['koto', '1.3.5.8.', 0.3]], bass: [['koto', 0, 0.4]] },
      { s: 'A', lead: [['koto', 0, 0.95]], bass: [['koto', 0, 0.4]] },
      { s: 'A', lead: [['shakuhachi', 0, 0.7]], counter: [['koto', 0, 0.3]], bass: [['cellos', 0, 0.35]], grid: [['koto', '1.3.5.3.', 0.25]] },
      { s: 'B', loud: 1.15, lead: [['koto', 0, 0.7], ['flute', 12, 0.25]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '13535353', 0.25], ['pad', 'x---', 0.2]] },
    ] },
    // 風と雷: 笙の上で笛、太鼓が拍を打つ
    wind: { vol: 1.7, form: [
      { s: 'A', lead: [['flute', 12, 0.55]], bass: [['cellos', 0, 0.4]], grid: [['sho', 'x---', 0.2, 12], ['wadaiko', 'x.......', 0.6]] },
      { s: 'A', loud: 1.15, lead: [['oboe', 0, 0.55], ['flute', 12, 0.4]], bass: [['cellos', 0, 0.5]], grid: [['sho', 'x---', 0.22, 12], ['wadaiko', 'x...x.xx', 0.75], ['koto', '1.5.8.5.', 0.3]] },
    ] },
    // 銀の月と雪: ゆっくり。尺八 → 弦が受ける
    moon: { vol: 1.9, form: [
      { s: 'A', lead: [['shakuhachi', 0, 0.8]], counter: [['clarinet', 0, 0.2]], bass: [['cellos', 0, 0.35]], grid: [['koto', '1.3.5.', 0.25]] },
      { s: 'B', grow: true, lead: [['violins', 0, 0.55], ['koto', 0, 0.4]], counter: [['clarinet', 0, 0.25]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1.3.5.', 0.25], ['celesta', '....5.', 0.2, 12]] },
    ] },
    // 朝: 同じ節を明るく
    morning: { vol: 1.5, form: [
      { s: 'A', lead: [['flute', 12, 0.5], ['koto', 0, 0.6]], counter: [['violins', 0, 0.25]], bass: [['cellos', 0, 0.45]], grid: [['harp', '13585313', 0.3], ['glock', 'x.......', 0.16, 12]] },
      { s: 'B', lead: [['koto', 0, 0.75]], counter: [['flute', 12, 0.25]], bass: [['cellos', 0, 0.45]], grid: [['harp', '13585313', 0.25]] },
    ] },
    win: { vol: 1.5, fresh: true, last: true, form: [{ s: 'W', lead: [['flute', 12, 0.55], ['koto', 0, 0.7]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123456', 0.35, 12], ['glock', 'x.....', 0.2, 12]] }] },
    over: { vol: 1.5, fresh: true, last: true, form: [{ s: 'A', bars: 5, lead: [['shakuhachi', 0, 0.75]], counter: [['clarinet', 0, 0.25]], bass: [['cellos', 0, 0.4]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'main';
    if (b.vy < -6) return null;
    if (b.x < 62) return 'main';
    if (b.x < 132) return 'wind';
    if (b.x < 172) return 'moon';
    return 'morning';
  },
  sounds: {
    goal: (s, t) => [57, 64, 69, 71, 72, 76, 81].forEach((n, i) => s.voice('koto', 440 * 2 ** ((n - 69) / 12), t + i * 0.09, 1.8, 0.7)),
    check: (s, t) => { s.voice('koto', 659, t, 1.4, 0.6); s.voice('koto', 988, t + 0.16, 1.4, 0.6); s.tone(1976, t + 0.3, 1, 0.05, 'sine'); },
    hit: (s, t, v) => s.tone(330, t, 0.09, Math.min(v / 9, 1) * 0.25, 'triangle', 300),
    spring: (s, t) => { s.tone(82, t, 0.6, 0.5, 'sine', 55); s.burst(t, 0.25, 0.2, 900); },
    gust: (s, t) => { s.burst(t, 1.2, 0.3, 700); s.tone(300, t, 1, 0.05, 'sine', 620); },
    fall: (s, t) => s.tone(560, t, 0.7, 0.14, 'sine', 180),
    splash: (s, t) => { s.burst(t, 0.5, 0.4, 1300); s.tone(150, t, 0.35, 0.18, 'sine', 60); },
  },
  world: { air: ['wind', 'birds'], space: 0.4 },
  bridge: { run: 'koto', hold: [['pad', 0.25]], roll: 'wadaiko', swell: 'swell' },
};
