// メンデルスゾーン 序曲「静かな海と楽しい航海」作品27。旋律は記憶で書いた(記憶・未照合。原曲の形を借りた簡約)
export default {
  score: {
    calm: `
key: D
meter: 48
bpm: 62

[A.lead]
r/12 F#4/36 | A4/48 | G4/24 B4/24 | A4/48 | F#4/24 D5/24 | C#5/24 B4/24 | A4/36 G4/12 | F#4/48 |
[A.counter]
D4/48 | F#4/48 | E4/24 G4/24 | F#4/48 | D4/24 F#4/24 | E4/24 D4/24 | C#4/48 | D4/48 |
[A.bass]
D2/12 A2/12 D3/12 F#3/12 | D3/48 | E2/24 G2/24 | D2/48 | B1/24 D2/24 | A1/24 B1/24 | A1/48 | D2/48 |
[A.chords]
D/48 | D/48 | Em/48 | D/48 | Bm/48 | A/24 G/24 | A7/48 | D/48 |
`,
    voyage: `
key: D
meter: 48
bpm: 132

[I.lead]
A4/12 A4/12 r/24 | A4/6 B4/6 C#5/6 D5/6 E5/12 r/12 |
[I.chords]
A7/48 | A7/48 |
[A.lead]
D5/18 A4/6 D5/12 F#5/12 | A5/24 F#5/12 D5/12 | E5/18 F#5/6 G5/12 E5/12 | F#5/36 A4/12 |
D5/18 A4/6 D5/12 F#5/12 | B5/24 G5/12 E5/12 | A5/12 F#5/12 E5/12 C#5/12 | D5/36 r/12 |
[A.counter]
F#4/48 | F#4/24 A4/24 | G4/48 | A4/48 | F#4/48 | G4/24 B4/24 | A4/24 G4/24 | F#4/36 r/12 |
[A.bass]
D3/12 A2/12 D3/12 A2/12 | D3/12 A2/12 F#3/12 D3/12 | E3/12 A2/12 E3/12 A2/12 | D3/12 A2/12 D3/12 A2/12 |
D3/12 A2/12 D3/12 A2/12 | G2/12 D3/12 G2/12 E3/12 | A2/12 D3/12 A2/12 E3/12 | D3/12 A2/12 D2/24 |
[A.chords]
D/48 | D/48 | A7/48 | D/48 | D/48 | G/48 | D/24 A7/24 | D/48 |
[B.lead]
F#5/24 E5/12 D5/12 | C#5/18 D5/6 E5/24 | D5/24 C#5/12 B4/12 | A4/36 r/12 |
B4/12 C#5/12 D5/12 E5/12 | F#5/24 A5/24 | G5/12 F#5/12 E5/12 C#5/12 | D5/36 r/12 |
[B.counter]
A4/48 | A4/48 | G4/48 | F#4/48 | G4/48 | A4/48 | B4/24 G4/24 | F#4/36 r/12 |
[B.bass]
D3/24 F#3/24 | A2/24 E3/24 | G2/24 D3/24 | D3/24 A2/24 | G2/24 B2/24 | A2/24 D3/24 | E3/24 A2/24 | D2/48 |
[B.chords]
D/48 | A/48 | G/48 | D/48 | G/48 | D/48 | Em/24 A7/24 | D/48 |
`,
    win: `
key: D
meter: 48
bpm: 76

[A.lead]
A4/6 A4/6 A4/12 D5/24 | D5/6 D5/6 D5/12 F#5/24 | F#5/6 F#5/6 F#5/12 A5/24 | [D5 F#5 A5]/48 |
[A.counter]
F#4/48 | A4/48 | D5/48 | [F#4 A4]/48 |
[A.bass]
D2/48 | D2/48 | G2/24 A2/24 | D2/48 |
[A.chords]
D/48 | D/48 | G/24 A7/24 | D/48 |
`,
  },
  plan: {
    // 夜明け前: 静かな海。低い弦の長い息
    main: { score: 'calm', loop: 0, form: [
      { s: 'A', lead: [['clarinet', 0, 0.6]], counter: [['violins', 0, 0.28]], bass: [['cellos', 0, 0.75]], grid: [['harp', '1...3...', 0.3]] },
      { s: 'A', lead: [['flute', 12, 0.55]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.3], ['celesta', '....,...', 0.25, 12]] },
    ] },
    // 吊られて上がる: 風が出て、笛が呼ぶ
    lift: { score: 'voyage', speed: 0.82, form: [
      { s: 'I', lead: [['flute', 0, 0.6]], grid: [['pizz', '.x.x', 0.3]] },
      { s: 'A', lead: [['flute', 0, 0.6], ['oboe', 0, 0.35]], counter: [['violins', 0, 0.3]], bass: [['pizz', 0, 0.75]], grid: [['harp', '1.3.5.3.', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.6]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.3]] },
    ] },
    // 甲板: 楽しい航海
    deck: { score: 'voyage', loop: 1, form: [
      { s: 'I', lead: [['trumpet', 0, 0.5], ['horn', -12, 0.4]], grid: [['timpani', 'o.o.', 0.35]] },
      { s: 'A', lead: [['violins', 0, 0.65], ['flute', 0, 0.35]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.65]], grid: [['pizz', '.x.x', 0.35]] },
      { s: 'B', lead: [['oboe', 0, 0.65]], counter: [['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.3.5.3.', 0.3]] },
    ] },
    // 機関室: 低く、刻みを打つ
    engine: { score: 'voyage', speed: 0.9, form: [
      { s: 'A', lead: [['bassoon', -24, 0.7]], counter: [['clarinet', -12, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o.,.o.,.', 0.3], ['wood', 'x.x.x.x.', 0.3]] },
      { s: 'B', lead: [['horn', -12, 0.6]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o.,.o.,.', 0.3], ['wood', 'x.x.x.x.', 0.3], ['triangle', '..x...x.', 0.2]] },
    ] },
    // 外海: 全員で
    sea: { score: 'voyage', form: [
      { s: 'A', lead: [['violins', 0, 0.7], ['trumpet', -12, 0.3]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.75]], grid: [['timpani', 'o.o.', 0.35], ['swell', 'o...', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.7], ['flute', 0, 0.4]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.75]], grid: [['pizz', '.x.x', 0.35], ['triangle', 'x...', 0.2]] },
    ] },
    // 小舟と島: また静かな海
    night: { score: 'calm', form: [
      { s: 'A', lead: [['oboe', 0, 0.55]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.32]] },
      { s: 'A', lead: [['violins', 0, 0.55], ['flute', 12, 0.3]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.32], ['glock', '....x...', 0.2, 12]] },
    ] },
    win: { score: 'win', fresh: true, last: true, form: [
      { s: 'A', lead: [['trumpet', 0, 0.6], ['violins', 0, 0.55]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.75]], grid: [['timpani', 'ooo.', 0.35], ['harp', '1.3.5.8.', 0.3]] },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.z < -15) return 'night';
    if (ball.z < 8 && ball.x < -22.5 && ball.y > 6) return 'sea';
    if (ball.y < 5 && ball.x < -14 && ball.z > 3 && ball.z < 16) return 'engine';
    if (ball.x < -3 && ball.z < 6 && ball.y < 11) return 'deck';
    if (ball.y > 3 && ball.z > 9) return 'lift';
    return 'main';
  },
  band: {},
  // 船の汽笛
  sounds: {
    goal: (s, t) => {
      for (const [at, len] of [[1.6, 1.0], [3.0, 1.8]]) for (const [f, v] of [[98, 0.12], [123.5, 0.09], [147, 0.06]]) s.tone(f, t + at, len, v, 'sawtooth', f * 0.99);
    },
  },
  world: { air: ['sea', 'wind'], space: 0.45 },
  bridge: {},
};
