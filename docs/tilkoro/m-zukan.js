// 「かたちの図鑑」の曲。バッハ(無伴奏チェロ組曲第1番の前奏曲)とドビュッシー(亜麻色の髪の乙女)。
// どちらも記憶から書いた譜面で、原譜との照合はしていない
const bars = (list) => list.map((b) => b.join(' ')).join(' | ') + ' |';
// 前奏曲は8つの16分音符を半小節ごとにくり返す
const half = (s) => { const n = s.split(' ').map((x) => `${x}/3`); return [...n, ...n]; };
const prel = [
  ['G2 D3 B3 A3 B3 D3 B3 D3', 'G'], ['G2 E3 C4 B3 C4 E3 C4 E3', 'C'], ['G2 F#3 C4 B3 C4 F#3 C4 F#3', 'D7'], ['G2 G3 B3 A3 B3 G3 B3 F#3', 'G'],
  ['G2 E3 B3 A3 B3 G3 B3 G3', 'Em'], ['G2 C#3 G3 F#3 G3 C#3 G3 C#3', 'A7'], ['F#2 D3 A3 G3 A3 D3 A3 D3', 'D'], ['G2 D3 B3 A3 B3 D3 B3 D3', 'G'],
];
const cello = `
key: G
meter: 48
bpm: 72

[A.lead]
${bars(prel.map(([s]) => half(s)))}
[A.bass]
G2/48 | G2/48 | G2/48 | G2/48 | G2/48 | G2/48 | F#2/48 | G2/48 |
[A.chords]
${prel.map(([, c]) => `${c}/48`).join(' | ')} |
`;
const flaxen = `
key: F#
meter: 36
bpm: 66

[F.lead]
C#5/12 A#4/6 F#4/6 A#4/12 | C#5/12 A#4/6 F#4/6 A#4/12 | C#5/6 D#5/6 C#5/6 A#4/6 B4/12 | D#5/12 C#5/24 |
C#5/12 A#4/6 F#4/6 A#4/12 | C#5/12 A#4/6 F#4/6 A#4/12 | D#5/6 F#5/6 D#5/6 C#5/6 A#4/12 | G#4/12 F#4/24 |
[F.bass]
F#3/36 | D#3/36 | B2/36 | C#3/24 G#3/12 | F#3/36 | D#3/36 | B2/24 C#3/12 | F#2/36 |
[F.chords]
F#/36 | D#m7/36 | B/36 | C#7/36 | F#/36 | D#m7/36 | B/24 C#7/12 | F#/36 |
`;
const win = `
key: G
meter: 48
bpm: 72

[W.lead]
G2/3 D3/3 B3/3 A3/3 B3/3 D4/3 G4/3 B4/3 D5/12 G5/12 | [G4 B4 D5 G5]/48 |
[W.bass]
G2/48 | G2/48 |
[W.chords]
G/48 | G/48 |
`;

export default {
  score: { main: cello, glass: flaxen, gear: cello, coral: cello, page: flaxen, win },
  plan: {
    // 紙の頁: チェロ1本から、ハープが重なる
    main: { form: [
      { s: 'A', lead: [['cellos', 0, 0.85]] },
      { s: 'A', lead: [['cellos', 0, 0.75], ['harp', 12, 0.35]], grid: [['triangle', 'x.......', 0.15]] },
      { s: 'A', lead: [['harp', 12, 0.7]], bass: [['cellos', 0, 0.5]], grid: [['glock', 'x...', 0.14, 12]] },
    ], vol: 1.15 },
    // 黒い一滴と骨組みの球: 亜麻色の髪の乙女をチェレスタと笛で
    glass: { score: 'glass', fresh: true, vol: 1, form: [
      { s: 'F', lead: [['flute', 0, 0.75]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.', 0.35]] },
      { s: 'F', lead: [['celesta', 0, 0.8], ['violins', 0, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '135135', 0.28], ['glock', 'x.....', 0.15, 12]] },
    ] },
    // 珪藻の歯車: 前奏曲をオルゴールとピッツィカートで、少し速く
    gear: { score: 'gear', speed: 1.18, fresh: true, vol: 1.35, form: [
      { s: 'A', lead: [['box', 24, 0.7]], bass: [['pizz', 0, 0.6]], grid: [['wood', 'x...x...', 0.22]] },
      { s: 'A', lead: [['celesta', 24, 0.55], ['pizz', 0, 0.45]], bass: [['bassoon', 0, 0.35]], grid: [['wood', 'x.x.x.x.', 0.18], ['glock', '....x...', 0.16, 12]] },
    ] },
    // クラゲと珊瑚の広間: 弦の合奏
    coral: { score: 'coral', speed: 1.1, loop: 0, form: [
      { s: 'A', lead: [['violins', 24, 0.55], ['cellos', 0, 0.5]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.3]] },
      { s: 'A', lead: [['violins', 24, 0.5], ['clarinet', 12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['horn', 'x---x---', 0.2], ['triangle', '..x...x.', 0.18]] },
    ], vol: 1.1 },
    // 締めの図版へ: 亜麻色をゆっくり弦で
    page: { score: 'page', speed: 0.92, vol: 0.95, form: [
      { s: 'F', lead: [['violins', 0, 0.7], ['flute', 0, 0.25]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.', 0.35]] },
    ] },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'W', lead: [['harp', 12, 0.65], ['violins', 12, 0.4]], bass: [['cellos', 0, 0.45]], grid: [['glock', '....|o...', 0.3, 36]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.y > 3.6 || ball.z < 5) return 'coral';
    if (ball.x < 6) return ball.z < 12 ? 'gear' : 'glass';
    if (ball.z < 14) return 'page';
    return 'main';
  },
  sounds: {
    'ding:bear': (s, t) => [392, 494, 587].forEach((f, i) => s.voice('box', f * 2, t + i * 0.12, 0.9, 0.5)),
    'ding:shell': (s, t) => [880, 740, 622, 523, 440, 370].forEach((f, i) => s.voice('harp', f, t + i * 0.08, 1.1, 0.5)),
    'ding:lens': (s, t) => { s.voice('glass', 1568, t, 1.4, 0.45); s.voice('glass', 2349, t + 0.18, 1.2, 0.3); },
    goal: (s, t) => [392, 494, 587, 784].forEach((f, i) => s.voice('glass', f, t + i * 0.14, 1.6, 0.6)),
  },
  world: { space: 0.45 },
};
