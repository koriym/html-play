// 曲は記憶から書いた旋律。楽譜とは照らしていない
export default {
  score: {
    // シューベルト「セレナーデ」D957-4（月の出の海辺と白い崖）
    sea: `
key: Dm
meter: 36
bpm: 58

[A.lead]
A4/4 A#4/4 A4/4 D5/12 A4/12 | F4/24 r/12 | G4/4 A4/4 G4/4 D5/12 G4/12 | A4/24 r/12 |
A4/4 A#4/4 A4/4 F5/12 E5/12 | D5/4 E5/4 D5/4 A4/24 | D5/4 E5/4 D5/4 C5/9 A#4/3 A4/12 | D4/24 r/12 |
[A.bass]
D3/36 | D3/36 | G2/36 | A2/36 | D3/36 | D3/36 | G2/12 G2/12 A2/12 | D3/36 |
[A.chords]
Dm/36 | Dm/36 | Gm/36 | A7/36 | Dm/36 | Dm/36 | Gm/24 A7/12 | Dm/36 |

[B.lead]
F#4/4 G4/4 F#4/4 B4/12 A4/12 | D5/24 r/12 | E5/4 F#5/4 E5/4 A5/12 E5/12 | F#5/24 r/12 |
F#5/12 E5/12 D5/12 | B4/24 D5/12 | C#5/12 E5/12 A4/12 | D5/36 |
[B.counter]
D4/36 | F#4/36 | C#5/36 | D5/36 | A4/36 | G4/36 | G4/36 | F#4/36 |
[B.bass]
D3/36 | D3/36 | A2/36 | D3/36 | D3/36 | G2/36 | A2/36 | D3/36 |
[B.chords]
D/36 | D/36 | A7/36 | D/36 | D/36 | G/36 | A7/36 | D/36 |
`,
    // シューベルト「冬の旅」より「おやすみ」（雪の森と氷の海）
    winter: `
key: Dm
meter: 24
bpm: 66

[A.lead]
r/12 F5/12 | E5/12 D5/12 | A4/18 A4/6 | A#4/12 D5/12 | C5/12 A#4/12 | A4/24 | A#4/6 A4/6 G4/6 E4/6 | F4/12 D4/12 |
[A.counter]
A4/24 | G4/24 | F4/24 | F4/24 | G4/24 | F4/24 | E4/24 | D4/12 r/12 |
[A.bass]
D3/12 A2/12 | C#3/12 A2/12 | D3/12 A2/12 | A#2/12 D3/12 | G2/12 A#2/12 | D3/12 A2/12 | A2/12 C#3/12 | D3/12 D2/12 |
[A.chords]
Dm/24 | A7/24 | Dm/24 | A#/24 | Gm/24 | Dm/24 | A7/24 | Dm/24 |

[B.lead]
r/12 A5/12 | G5/12 F5/12 | C5/18 C5/6 | D5/12 F5/12 | E5/12 D5/12 | C5/24 | D5/6 C5/6 A#4/6 G4/6 | A4/12 F4/12 |
[B.bass]
F2/12 C3/12 | E2/12 C3/12 | F2/12 C3/12 | A#2/12 D3/12 | C3/12 G2/12 | F2/12 C3/12 | C3/12 E2/12 | F2/12 F3/12 |
[B.chords]
F/24 | C7/24 | F/24 | A#/24 | C7/24 | F/24 | C7/24 | F/24 |
`,
    // ブラームス 交響曲第1番 終楽章のアルペンホルンの旋律（霧の海と頂）
    peak: `
key: C
meter: 48
bpm: 66

[A.lead]
E5/36 D5/12 | C5/12 G4/36 | C5/24 D5/24 | E5/48 | E5/18 D5/6 C5/12 D5/12 | D5/24 C5/24 | G4/24 C5/24 | C5/48 |
[A.counter]
G4/48 | E4/48 | E4/24 F4/24 | G4/48 | G4/48 | F4/24 E4/24 | D4/48 | E4/48 |
[A.bass]
C3/48 | C3/48 | A2/24 G2/24 | C3/48 | C3/48 | F2/24 C3/24 | G2/48 | C3/48 |
[A.chords]
C/48 | C/48 | Am/24 G/24 | C/48 | C/48 | F/24 C/24 | G7/48 | C/48 |
`,
  },
  plan: {
    sea: {
      score: 'sea', loop: 0, vol: 1.3,
      form: [
        { s: 'A', loud: 0.8, lead: [['clarinet', 0, 0.75]], bass: [['cellos', 0, 0.35]], grid: [['harp', '.13.13', 0.45]] },
        { s: 'B', lead: [['violins', 0, 0.7]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '135853', 0.45]] },
        { s: 'A', lead: [['oboe', 0, 0.55], ['celesta', 12, 0.3]], bass: [['pizz', 0, 0.55]], grid: [['pizz', '.x.x.x', 0.3], ['harp', '1.....', 0.4]] },
      ],
    },
    winter: {
      score: 'winter', loop: 0, vol: 1.3,
      form: [
        { s: 'A', loud: 0.8, lead: [['oboe', 0, 0.65]], bass: [['pizz', 0, 0.6]], grid: [['cellos', ',,,,', 0.28]] },
        { s: 'B', lead: [['violins', 0, 0.65]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1358', 0.4], ['sleigh', ',.,.', 0.14]] },
        { s: 'A', lead: [['bassoon', -12, 0.7]], counter: [['flute', 12, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['celesta', '.5.3', 0.3, 12]] },
        { s: 'B', lead: [['flute', 0, 0.55], ['glock', 12, 0.25]], bass: [['pizz', 0, 0.55]], grid: [['cellos', '----', 0.25], ['triangle', 'x...', 0.3]] },
      ],
    },
    peak: {
      score: 'peak', loop: 0, vol: 1.25,
      form: [
        { s: 'A', loud: 0.85, lead: [['horn', -12, 0.85]], bass: [['cellos', 0, 0.3]], grid: [['violins', '~~~~', 0.2]] },
        { s: 'A', lead: [['flute', 0, 0.65]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13585313', 0.4]] },
        { s: 'A', grow: true, lead: [['violins', 0, 0.75], ['horn', -12, 0.45]], counter: [['clarinet', 0, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o---....', 0.25], ['harp', '1.3.5.8.', 0.45]] },
      ],
    },
    dawn: {
      score: 'peak', loop: 0, vol: 1.25,
      form: [{ s: 'A', lead: [['violins', 0, 0.8], ['trumpet', 0, 0.4]], counter: [['horn', 0, 0.5]], bass: [['cellos', 0, 0.75], ['trombone', 0, 0.3]], grid: [['harp', '13585313', 0.5], ['timpani', 'o---o---', 0.3], ['cymbal', 'x.......', 0.18]] }],
    },
    win: {
      score: 'peak', fresh: true, last: true,
      form: [{ s: 'A', from: 4, bars: 4, lead: [['violins', 0, 0.85], ['glock', 12, 0.4], ['horn', -12, 0.6]], counter: [['flute', 12, 0.3]], bass: [['cellos', 0, 0.8]], grid: [['harp', '13583585', 0.5], ['timpani', 'o-------', 0.3]] }],
    },
  },
  scene(mode, ball, want) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'sea';
    if (ball.vy < -6) return null;
    if (ball.x > 14 && ball.z > 18) return 'sea';
    if (ball.x > -8) return 'winter';
    return want === 'dawn' || ball.z < -27 ? 'dawn' : 'peak';
  },
  world: { air: ['wind', 'sea'], space: 0.45 },
};
