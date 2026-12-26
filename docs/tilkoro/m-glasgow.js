// メンデルスゾーン 交響曲第3番の第2楽章の主題と、第1楽章の序奏の主題。旋律は記憶で書いた(記憶・未照合)
export default {
  score: {
    main: `
key: F
meter: 24
bpm: 88

[P.lead]
r/12 C4/6 D4/6 |
[P.chords]
F/24 |

[A.lead]
F5/6 F5/6 F5/9 G5/3 | A5/6 G5/6 F5/6 D5/6 | C5/6 D5/6 F5/6 A5/6 | G5/18 C5/3 D5/3 |
F5/6 F5/6 F5/9 G5/3 | A5/6 C6/6 D6/6 C6/6 | A5/6 F5/6 G5/9 A5/3 | F5/18 r/6 |
[A.counter]
A4/24 | C5/12 A#4/12 | A4/24 | E4/12 G4/12 |
A4/24 | C5/12 F5/12 | C5/12 A#4/12 | A4/18 r/6 |
[A.bass]
F3/12 C3/12 | F3/12 A#2/12 | F3/12 D3/12 | C3/12 G2/12 |
F3/12 C3/12 | F3/12 A#2/12 | C3/12 C3/12 | F2/24 |
[A.chords]
F/24 | F/12 A#/12 | F/12 Dm/12 | C/24 | F/24 | F/12 A#/12 | F/12 C7/12 | F/24 |

[B.lead]
A5/9 A#5/3 C6/6 A5/6 | D6/6 C6/6 A5/12 | G5/6 A5/6 C6/6 G5/6 | A5/12 F5/12 |
D5/6 F5/6 G5/6 A5/6 | C6/9 D6/3 C6/6 A5/6 | G5/6 F5/6 D5/6 G5/6 | F5/18 r/6 |
[B.bass]
F3/12 A2/12 | A#2/12 F3/12 | C3/12 E3/12 | F3/12 D3/12 |
A#2/12 D3/12 | F3/12 A2/12 | C3/12 C3/12 | F2/24 |
[B.chords]
F/24 | A#/12 F/12 | C/24 | F/12 Dm/12 | A#/24 | F/24 | C7/24 | F/24 |
`,
    intro: `
key: Am
meter: 36
bpm: 66

[A.lead]
r/24 E4/12 | A4/18 B4/6 C5/12 | C5/24 B4/12 | A4/12 G#4/12 A4/12 | E5/24 E4/12 |
A4/18 B4/6 C5/12 | E5/18 D5/6 C5/12 | B4/24 G#4/12 | A4/24 r/12 |
[A.counter]
r/36 | E4/36 | D4/36 | C4/12 D4/12 C4/12 | B3/36 |
C4/36 | G4/36 | E4/36 | C4/24 r/12 |
[A.bass]
r/36 | A2/36 | E3/36 | F3/12 E3/12 A2/12 | E3/36 |
A2/36 | C3/36 | E3/36 | A2/24 r/12 |
[A.chords]
Am/36 | Am/36 | E/36 | F/12 E/12 Am/12 | E/36 | Am/36 | C/36 | E7/36 | Am/36 |
`,
    win: `
key: A
meter: 36
bpm: 72

[A.lead]
r/24 E4/12 | A4/18 B4/6 C#5/12 | E5/24 D5/6 C#5/6 | F#5/24 E5/12 | C#5/18 B4/6 E5/12 | A5/36 |
[A.counter]
r/36 | E4/36 | A4/36 | A4/36 | G#4/36 | [C#5 E5]/36 |
[A.bass]
r/36 | A2/36 | C#3/36 | D3/36 | E3/36 | A2/36 |
[A.chords]
A/36 | A/36 | C#m/36 | D/36 | E7/36 | A/36 |
`,
  },
  plan: {
    // 雨の坂。軽い足どり
    main: {
      score: 'main', loop: 1,
      form: [
        { s: 'P', lead: [['clarinet', 0, 0.8]], grid: [['pizz', ',.', 0.35]] },
        { s: 'A', lead: [['clarinet', 0, 0.85]], bass: [['pizz', 0, 0.75]], grid: [['pizz', '.x.x', 0.35]] },
        { s: 'A', lead: [['flute', 0, 0.55], ['oboe', 0, 0.45]], counter: [['violins', 0, 0.25]], bass: [['pizz', 0, 0.75]], grid: [['harp', '1.3.5.3.', 0.35]] },
        { s: 'B', lead: [['violins', 0, 0.6]], bass: [['cellos', 0, 0.6]], grid: [['pizz', '.x.x', 0.35], ['triangle', 'x...', 0.3]] },
      ],
    },
    // 黒い背の間。低く、息を長く
    hall: {
      score: 'intro',
      form: [
        { s: 'A', lead: [['cellos', -12, 0.85]], counter: [['clarinet', 0, 0.3]], bass: [['cellos', -12, 0.5]], grid: [['harp', '1..3..', 0.3]] },
        { s: 'A', lead: [['oboe', 0, 0.6]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135...', 0.3]] },
      ],
    },
    // 白い部屋。鈴のように
    white: {
      score: 'intro', speed: 1.05, vol: 0.95,
      form: [{ s: 'A', lead: [['celesta', 12, 0.7], ['flute', 12, 0.35]], counter: [['violins', 0, 0.25]], grid: [['harp', '135853', 0.35]] }],
    },
    // 木の書庫。あたたかく
    library: {
      score: 'intro',
      form: [{ s: 'A', lead: [['horn', 0, 0.7]], counter: [['clarinet', 0, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['pizz', '.x.x.x', 0.3]] }],
    },
    // 紙の上。花がひらく
    paper: {
      score: 'main', speed: 0.92, loop: 0,
      form: [
        { s: 'B', lead: [['flute', 0, 0.75]], bass: [['pizz', 0, 0.6]], grid: [['harp', '13531353', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.55], ['flute', 12, 0.3]], counter: [['clarinet', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345432', 0.35]] },
      ],
    },
    // 窓の前
    window: {
      score: 'intro', speed: 0.95,
      form: [{ s: 'A', lead: [['violins', 0, 0.7], ['clarinet', 0, 0.35]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.75]], grid: [['harp', '123458', 0.4]] }],
    },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.85], ['flute', 12, 0.35]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.85]], grid: [['harp', '123458', 0.5], ['timpani', 'o.....', 0.4], ['glock', '8.....', 0.3]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.x < -22.3) return 'window';
    if (ball.z <= -7 && ball.x <= -4) return 'paper';
    if (ball.x <= -4.2 && ball.y > 6) return 'library';
    if (ball.z < 14 && ball.x < 8) return 'white';
    if (ball.x < 14) return 'hall';
    return 'main';
  },
  world: { air: ['rain'], space: 0.5 },
  bridge: { run: 'harp', hold: [['cellos', 0.25]], swell: 'swell' },
};
