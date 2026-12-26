// 曲はラフマニノフ（1873-1943）「ヴォカリーズ」嬰ハ短調をもとに、記憶で書いた（記憶・未照合）。春の草地の笛と、締めの終わりは自作。
export default {
  score: {
    main: `
key: E
meter: 48
bpm: 58

[A.lead]
E5/18 D#5/3 C#5/3 D#5/6 E5/6 C#5/12 | G#4/24 F#4/6 E4/6 F#4/6 G#4/6 | A4/18 G#4/3 F#4/3 G#4/6 A4/6 F#4/12 | G#4/36 r/12 |
E5/18 D#5/3 C#5/3 D#5/6 E5/6 G#5/12 | F#5/24 E5/6 D#5/6 C#5/6 D#5/6 | E5/12 C#5/6 B4/6 A4/6 G#4/6 F#4/6 D#4/6 | C#4/36 r/12 |
[A.bass]
C#3/24 B2/24 | A2/24 G#2/24 | F#2/24 B1/24 | E2/24 G#2/24 |
C#3/24 B2/24 | A2/24 B2/24 | F#2/24 G#2/24 | C#2/48 |
[A.chords]
C#m/48 | A/24 G#7/24 | F#m/24 B7/24 | E/24 G#7/24 | C#m/48 | A/24 B7/24 | F#m/24 G#7/24 | C#m/48 |

[B.lead]
G#4/12 C#5/12 E5/18 D#5/6 | D#5/6 C#5/6 B4/6 C#5/6 D#5/24 | A4/12 D#5/12 F#5/18 E5/6 | E5/6 D#5/6 C#5/6 D#5/6 E5/24 |
C#5/12 F#5/12 A5/18 G#5/6 | G#5/6 F#5/6 E5/6 D#5/6 E5/12 C#5/12 | B4/6 C#5/6 D#5/6 E5/6 F#5/12 D#5/12 | C#5/36 r/12 |
[B.bass]
C#3/48 | B2/48 | B1/48 | E2/48 | F#2/48 | C#3/24 A2/24 | G#2/48 | C#2/48 |
[B.chords]
C#m/48 | G#m/48 | B7/48 | E/48 | F#m/48 | C#m/24 A/24 | G#7/48 | C#m/48 |
`,
    spring: `
key: E
meter: 48
bpm: 76

[A.lead]
B4/12 E5/6 F#5/6 G#5/12 F#5/6 E5/6 | F#5/6 G#5/6 B5/12 G#5/24 | A5/12 G#5/6 F#5/6 E5/12 C#5/6 E5/6 | F#5/36 r/12 |
B4/12 E5/6 F#5/6 G#5/12 B5/6 C#6/6 | B5/6 G#5/6 E5/12 F#5/24 | G#5/12 F#5/6 E5/6 C#5/6 E5/6 F#5/6 D#5/6 | E5/36 r/12 |
[A.bass]
E2/24 B2/24 | E2/24 G#2/24 | A2/24 C#3/24 | B2/24 B1/24 | E2/24 B2/24 | G#2/24 B1/24 | C#3/24 B1/24 | E2/48 |
[A.chords]
E/48 | E/48 | A/48 | B7/48 | E/48 | G#m/24 B7/24 | C#m/24 B7/24 | E/48 |
`,
    end: `
key: E
meter: 48
bpm: 58

[A.lead]
E5/18 D#5/3 C#5/3 D#5/6 E5/6 G#5/12 | A5/12 G#5/6 F#5/6 G#5/12 B5/12 | C#6/18 B5/6 A5/6 G#5/6 F#5/12 | E5/48 |
[A.bass]
C#3/48 | A2/24 E2/24 | A2/24 B1/24 | E2/48 |
[A.chords]
C#m/48 | A/24 E/24 | A/24 B7/24 | E/48 |
`,
  },
  plan: {
    main: { fresh: true, form: [
      { s: 'A', lead: [['cellos', -24, 0.95]], bass: [['cellos', 0, 0.3]], grid: [['harp', '1.3.5.3.', 0.35]] },
      { s: 'B', lead: [['clarinet', 0, 0.75]], bass: [['cellos', 0, 0.35]], grid: [['harp', '1.3.5.3.', 0.35]] },
    ] },
    sea: { score: 'main', fresh: true, form: [
      { s: 'A', lead: [['violins', 0, 0.6]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123454321234', 0.4]] },
      { s: 'B', lead: [['oboe', 0, 0.65]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123454321234', 0.4]] },
    ] },
    cove: { score: 'main', fresh: true, form: [
      { s: 'B', lead: [['horn', -12, 0.75]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1...3...5...', 0.45], ['timpani', 'o...........', 0.2]] },
      { s: 'B', lead: [['violins', 0, 0.65], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.5]], grid: [['harp', '123456787654', 0.4]] },
    ] },
    grove: { score: 'main', fresh: true, form: [
      { s: 'A', lead: [['oboe', 0, 0.7]], bass: [['pizz', 0, 0.55]], grid: [['pizz', '..x...x.', 0.3]] },
      { s: 'A', lead: [['bassoon', -24, 0.75], ['celesta', 12, 0.2]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.3.', 0.35]] },
    ] },
    meadow: { score: 'spring', fresh: true, form: [
      { s: 'A', lead: [['flute', 0, 0.85]], bass: [['pizz', 0, 0.75]], grid: [['harp', '12341234', 0.4], ['triangle', '....x...', 0.25]] },
      { s: 'A', lead: [['flute', 0, 0.75], ['violins', 0, 0.4]], bass: [['pizz', 0, 0.75]], grid: [['harp', '12343212', 0.4], ['glock', '......x.', 0.2, 12]] },
    ] },
    summit: { score: 'main', fresh: true, form: [
      { s: 'A', lead: [['celesta', 12, 0.5], ['flute', 0, 0.4]], grid: [['harp', '1...5...', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.45]], bass: [['cellos', 0, 0.3]], grid: [['harp', '1.3.5.8.', 0.35]], slow: 1.08 },
    ] },
    win: { score: 'end', fresh: true, last: true, form: [
      { s: 'A', lead: [['violins', 0, 0.85], ['horn', -12, 0.55], ['celesta', 12, 0.3]], bass: [['cellos', 0, 0.65]], grid: [['harp', '123456787654', 0.5], ['timpani', 'o...........', 0.35], ['cymbal', '............|............|............|x...........', 0.22]], slow: 1.08 },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    const d = -(ball.x + ball.z) * Math.SQRT1_2;
    return d > 111 ? 'summit' : d > 93 ? 'meadow' : d > 71 ? 'grove' : d > 47 ? 'cove' : d > 21 ? 'sea' : 'main';
  },
  world: { air: ['sea', 'wind'], space: 0.55 },
};
