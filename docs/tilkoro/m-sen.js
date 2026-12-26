// 「線のさんぽ」の曲。バッハ(パルティータ第3番の前奏曲)、ブルクミュラー「アラベスク」、
// モーツァルト(ピアノソナタ K.545、夜の小曲)。どれも記憶から書いた譜面で、原譜との照合はしていない
const bars = (list) => list.map((b) => b.join(' ')).join(' | ') + ' |';
const run = (notes) => notes.split(' ').map((n) => `${n}/3`);
const score = `
key: C
meter: 48
bpm: 76

[K.lead]
C5/24 E5/12 G5/12 | B4/18 C5/3 D5/3 C5/12 r/12 | A5/24 G5/12 C6/12 | G5/12 F5/3 G5/3 F5/3 E5/3 E5/12 r/12 |
C5/24 E5/12 G5/12 | B4/18 C5/3 D5/3 C5/12 r/12 | A5/24 G5/12 C6/12 | G5/12 F5/6 E5/30 |
[K.counter]
r/48 | r/48 | r/48 | r/48 | G4/3 A4/3 B4/3 C5/3 D5/12 r/24 | r/48 | r/24 G4/3 A4/3 B4/3 C5/3 D5/12 | r/48 |
[K.bass]
C3/12 G3/12 E3/12 G3/12 | D3/12 G3/12 C3/12 G3/12 | C3/12 A3/12 C3/12 G3/12 | B2/12 G3/12 C3/12 G3/12 |
C3/12 G3/12 E3/12 G3/12 | D3/12 G3/12 C3/12 G3/12 | C3/12 A3/12 C3/12 G3/12 | G2/12 G3/12 C3/24 |
[K.chords]
C/48 | G7/24 C/24 | F/24 C/24 | G7/24 C/24 | C/48 | G7/24 C/24 | F/24 C/24 | G7/24 C/24 |
`;
// ブルクミュラー「アラベスク」(25の練習曲 op.100-2)。主題は記憶で起こし、中ほどと締めは自作
const arab = `
key: Am
meter: 24
bpm: 72

[N.lead]
r/24 | r/24 | A4/3 B4/3 C5/3 B4/3 A4/6 r/6 | A4/3 B4/3 C5/3 D5/3 E5/6 r/6 | D5/3 E5/3 F5/3 G5/3 A5/6 r/6 | A5/3 B5/3 C6/3 D6/3 E6/6 r/6 | E5/3 D5/3 C5/3 E5/3 G5/6 r/6 | D5/3 C5/3 B4/3 D5/3 F5/6 r/6 | C5/3 B4/3 A4/3 C5/3 D5/6 F5/6 | B4/3 A4/3 G#4/3 B4/3 E5/6 r/6 | A4/3 B4/3 C5/3 B4/3 A4/6 r/6 | A4/3 B4/3 C5/3 D5/3 E5/6 r/6 | D5/3 E5/3 F5/3 G5/3 A5/6 r/6 | A5/3 B5/3 C6/3 D6/3 E6/6 r/6 | D5/3 C5/3 B4/3 A4/3 G#4/6 B4/6 | A4/6 r/18 |
[N.counter]
[A3 C4 E4]/6 r/6 [A3 C4 E4]/6 r/6 | [A3 C4 E4]/6 r/6 [A3 C4 E4]/6 r/6 | [A3 C4 E4]/6 r/6 [A3 C4 E4]/6 r/6 | [A3 C4 E4]/6 r/6 [A3 C4 E4]/6 r/6 | [A3 D4 F4]/6 r/6 [A3 D4 F4]/6 r/6 | [A3 C4 E4]/6 r/6 [A3 C4 E4]/6 r/6 | [G3 C4 E4]/6 r/6 [G3 C4 E4]/6 r/6 | [G3 B3 F4]/6 r/6 [G3 B3 F4]/6 r/6 | [A3 D4 F4]/6 r/6 [A3 D4 F4]/6 r/6 | [G#3 B3 E4]/6 r/6 [G#3 B3 E4]/6 r/6 | [A3 C4 E4]/6 r/6 [A3 C4 E4]/6 r/6 | [A3 C4 E4]/6 r/6 [A3 C4 E4]/6 r/6 | [A3 D4 F4]/6 r/6 [A3 D4 F4]/6 r/6 | [A3 C4 E4]/6 r/6 [A3 C4 E4]/6 r/6 | [G#3 B3 E4]/6 r/6 [G#3 B3 E4]/6 r/6 | [A3 C4 E4]/6 r/6 [A3 C4 E4]/6 r/6 |
[N.bass]
A2/6 r/18 | A2/6 r/18 | A2/6 r/18 | A2/6 r/18 | D3/6 r/18 | A2/6 r/18 | C3/6 r/18 | G2/6 r/18 | D3/6 r/18 | E3/6 r/18 | A2/6 r/18 | A2/6 r/18 | D3/6 r/18 | A2/6 r/18 | E2/12 E3/12 | A2/6 r/18 |
[N.chords]
Am/24 | Am/24 | Am/24 | Am/24 | Dm/24 | Am/24 | C/24 | G7/24 | Dm/24 | E/24 | Am/24 | Am/24 | Dm/24 | Am/24 | E/24 | Am/24 |
`;
const violin = `
key: E
meter: 36
bpm: 100

[P.lead]
${bars([
  run('E5 D#5 E5 B4 G#4 B4 E4 F#4 G#4 A4 B4 C#5'),
  run('D#5 E5 F#5 D#5 B4 F#5 G#5 F#5 E5 D#5 E5 F#5'),
  run('G#5 E5 B4 E5 G#5 E5 A5 E5 B4 E5 A5 E5'),
  run('B5 G#5 E5 G#5 B5 G#5 A5 F#5 D#5 F#5 A5 F#5'),
  run('G#5 E5 B4 E5 G#5 E5 C#6 A5 E5 A5 C#6 A5'),
  run('B5 G#5 E5 G#5 B5 G#5 A5 F#5 D#5 F#5 A5 F#5'),
  run('G#5 F#5 E5 F#5 G#5 A5 B5 G#5 E5 G#5 B5 D#6'),
  run('E6 B5 G#5 B5 E6 B5 E6 B5 G#5 E5 B4 G#4'),
])}
[P.bass]
E3/36 | B2/36 | E3/36 | E3/24 B2/12 | E3/24 A2/12 | E3/24 B2/12 | E3/36 | E3/36 |
[P.chords]
E/36 | B7/36 | E/36 | E/24 B7/12 | E/24 A/12 | E/24 B7/12 | E/36 | E/36 |
`;
const night = `
key: G
meter: 48
bpm: 126

[E.lead]
G5/12 r/6 D5/6 G5/12 r/6 D5/6 | G5/6 D5/6 G5/6 B5/6 D6/12 r/12 | C6/12 r/6 A5/6 C6/12 r/6 A5/6 | C6/6 A5/6 F#5/6 A5/6 D5/12 r/12 |
G5/12 G5/18 B5/6 A5/6 G5/6 | G5/6 F#5/6 F#5/18 A5/6 C6/6 F#5/6 | A5/6 G5/6 G5/18 B5/6 A5/6 G5/6 | G5/6 F#5/6 F#5/18 A5/6 C6/6 F#5/6 |
G5/6 G5/3 F#5/3 E5/3 D5/3 E5/3 F#5/3 G5/6 G5/3 A5/3 B5/3 A5/3 B5/3 C6/3 | D6/12 G5/12 D6/24 |
[E.bass]
G3/12 r/6 D3/6 G3/12 r/6 D3/6 | G3/6 D3/6 G3/6 B3/6 D4/12 r/12 | C4/12 r/6 A3/6 C4/12 r/6 A3/6 | C4/6 A3/6 F#3/6 A3/6 D3/12 r/12 |
G2/12 G3/12 G3/12 G3/12 | A2/12 A3/12 D3/12 D3/12 | G2/12 G3/12 G3/12 G3/12 | A2/12 A3/12 D3/12 D3/12 |
G2/12 G3/12 G2/12 G3/12 | G2/12 D3/12 G2/24 |
[E.chords]
G/48 | G/48 | D7/48 | D7/48 | G/48 | D7/48 | G/48 | D7/48 | G/48 | G/48 |
`;
const win = `
key: G
meter: 48
bpm: 126

[W.lead]
G5/6 A5/6 B5/6 C6/6 D6/12 B5/12 | [G5 B5 D6 G6]/48 |
[W.bass]
G2/12 D3/12 G3/12 D3/12 | G2/48 |
[W.chords]
G/48 | G/48 |
`;

export default {
  score: { main: violin, bird: score, night: arab, town: night, win },
  plan: {
    // 歩き出す線と山と魚: ヴァイオリン1本から、だんだん伴奏がつく
    main: { form: [
      { s: 'P', lead: [['violins', 0, 0.62]] , bass: [['pizz', 0, 0.5]] },
      { s: 'P', lead: [['violins', 0, 0.6], ['flute', 0, 0.2]], bass: [['cellos', 0, 0.45]], grid: [['pizz', '..x.x.', 0.3], ['triangle', 'x.....', 0.25]], loud: 1.08 },
      { s: 'P', lead: [['clarinet', -12, 0.55]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1.3.5.', 0.35]] },
    ], vol: 1.25 },
    // さえずる機械: オルゴールと笛
    bird: { score: 'bird', speed: 1.55, fresh: true, vol: 1.5, form: [
      { s: 'K', lead: [['celesta', 0, 0.75]], counter: [['flute', 12, 0.55]], bass: [['pizz', 0, 0.45]], grid: [['wood', 'x...x...', 0.3]] },
      { s: 'K', lead: [['clarinet', 0, 0.6], ['box', 12, 0.35]], counter: [['flute', 12, 0.55]], bass: [['bassoon', 0, 0.45]], grid: [['box', '....x...', 0.3]] },
    ] },
    // 紙の裏の夜: 唐草模様のように巡る線
    night: { score: 'night', fresh: true, vol: 0.9, form: [
      { s: 'N', lead: [['celesta', 0, 0.7]], counter: [['harp', 0, 0.3]], bass: [['pizz', 0, 0.5]] },
      { s: 'N', lead: [['clarinet', -12, 0.6], ['celesta', 0, 0.3]], counter: [['harp', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['glock', 'x...', 0.15, 12]] },
    ] },
    // 夕方の町: 弦の合奏
    town: { score: 'town', fresh: true, loop: 1, form: [
      { s: 'E', bars: 4, lead: [['violins', 0, 0.75], ['cellos', -24, 0.45]], bass: [['cellos', 0, 0.6]] },
      { s: 'E', from: 4, lead: [['violins', 0, 0.7]], bass: [['cellos', 0, 0.55]], grid: [['pizz', '.x.x.x.x', 0.3]] },
      { s: 'E', lead: [['violins', 0, 0.6], ['flute', 0, 0.35], ['oboe', -12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['horn', 'x---x---', 0.22], ['triangle', '..x...x.', 0.25]] },
    ] },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'W', lead: [['violins', 0, 0.55], ['glock', 0, 0.25], ['flute', 0, 0.25]], bass: [['cellos', 0, 0.45]], grid: [['timpani', '....|o...', 0.25]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.x < -6 && ball.z > 27 && ball.y > 11) return 'town';
    if (ball.y < 11.5) return 'night';
    if (ball.x < 27 && ball.x > 14 && ball.z < 11) return 'bird';
    return 'main';
  },
  // 色の四角は1つずつ違う高さ。弦の曲(ト長調)に合う音
  sounds: {
    ...Object.fromEntries([392, 440, 494, 587, 659, 784, 880, 988].map((f, i) => [`ding:sq${i}`, (s, t) => { s.voice('glass', f, t, 0.9, 0.45); s.voice('harp', f / 2, t, 0.7, 0.35); }])),
    'ding:fish': (s, t) => { [220, 277, 330, 440].forEach((f, i) => s.tone(f, t + i * 0.09, 0.14, 0.12, 'sine', f * 1.5)); },
    'ding:bird': (s, t) => { [2100, 2500, 1900, 2700, 2300].forEach((f, i) => s.tone(f, t + i * 0.11, 0.07, 0.07, 'sine', f * 1.3)); },
    'ding:tear': (s, t) => { s.burst(t, 0.35, 0.35, 3200); s.burst(t + 0.18, 0.25, 0.25, 1500); },
    'ding:moon': (s, t) => { s.voice('box', 1319, t, 1.2, 0.5); s.voice('box', 1047, t + 0.25, 1.4, 0.4); },
    'ding:dawn': (s, t) => [523, 659, 784, 1047].forEach((f, i) => s.voice('harp', f, t + i * 0.1, 1.4, 0.6)),
    goal: (s, t) => [392, 494, 587, 784].forEach((f, i) => s.voice('glass', f, t + i * 0.11, 1.4, 0.6)),
  },
  world: { space: 0.3 },
};
