// 砂の下の川の曲。旋律は記憶で書いた(記憶・未照合)
// 雪どけ・風・氷: バッハ 管弦楽組曲第2番「バディネリ」(B の後半は受けの自作句)。地下水路: ショパン 前奏曲ホ短調 op.28-4。庭: ボロディン 弦楽四重奏曲第2番「夜想曲」
export default {
  score: {
    kaze: `
key: Bm
meter: 24
bpm: 92

[A.lead]
B5/6 D6/3 B5/3 F#5/6 B5/3 F#5/3 | D5/6 F#5/3 D5/3 B4/12 | B4/3 D5/3 C#5/3 B4/3 C#5/3 B4/3 C#5/3 B4/3 | A#4/3 C#5/3 E5/3 C#5/3 D5/6 B4/6 |
[A.bass]
B2/6 B3/6 F#3/6 B3/6 | B2/6 F#3/6 B2/6 D3/6 | G2/6 G3/6 E3/6 E3/6 | F#2/6 F#3/6 B2/12 |
[A.chords]
Bm/24 | Bm/24 | Em/24 | F#7/12 Bm/12 |

[B.lead]
F#5/6 A5/3 F#5/3 C#5/6 F#5/3 C#5/3 | A4/6 C#5/3 A4/3 F#4/12 | D6/6 B5/3 D6/3 C#6/6 A#5/3 C#6/3 | B5/6 F#5/3 D5/3 B4/12 |
[B.bass]
F#2/6 F#3/6 C#3/6 F#3/6 | F#2/6 C#3/6 F#2/12 | B2/12 F#2/12 | B2/6 F#3/6 B2/12 |
[B.chords]
F#m/24 | F#m/24 | Bm/12 F#7/12 | Bm/24 |
`,
    mizu: `
key: Em
meter: 48
bpm: 66

[A.lead]
B4/36 C5/12 | B4/36 C5/12 | B4/36 C5/12 | B4/36 A#4/12 |
[A.bass]
G2/48 | F#2/48 | F2/48 | E2/48 |
[A.chords]
Em/48 | B7/48 | B7/48 | E7/48 |

[B.lead]
A4/36 B4/12 | A4/36 B4/12 | A4/36 G4/12 | F#4/36 r/12 |
[B.bass]
E2/48 | D#2/48 | D2/48 | B1/24 E2/24 |
[B.chords]
Am/48 | B7/48 | Am6/48 | B7/24 Em/24 |
`,
    yoru: `
key: A
meter: 36
bpm: 72

[A.lead]
E4/12 C#5/24 | B4/9 C#5/3 B4/12 A4/12 | G#4/12 A4/12 B4/12 | F#4/24 E4/12 |
[A.bass]
A2/12 E3/12 E3/12 | A2/12 E3/12 E3/12 | E2/12 E3/12 E3/12 | B2/12 F#3/12 E3/12 |
[A.chords]
A/36 | A/36 | E7/36 | Bm7/24 E7/12 |

[B.lead]
E5/12 A5/24 | G#5/9 A5/3 G#5/12 F#5/12 | E5/12 D5/12 C#5/12 | B4/24 r/12 |
[B.bass]
A2/12 E3/12 E3/12 | F#2/12 C#3/12 C#3/12 | D3/12 A3/12 A3/12 | E3/12 B3/12 B3/12 |
[B.chords]
A/36 | F#m/36 | D/36 | E7/36 |

[E.lead]
C#5/24 B4/12 | A4/36 |
[E.bass]
D3/12 E3/12 E2/12 | A2/36 |
[E.chords]
Bm/24 E7/12 | A/36 |
`,
  },
  plan: {
    yuki: {
      score: 'kaze', speed: 0.9, vol: 1.3,
      form: [
        { s: 'A', lead: [['celesta', 0, 0.8]], grid: [['harp', '1.3.', 0.35]] },
        { s: 'B', lead: [['flute', 0, 0.75]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1353', 0.3]] },
        { s: 'A', lead: [['flute', 0, 0.7], ['glock', 12, 0.25]], bass: [['pizz', 0, 0.6]], grid: [['triangle', 'x...', 0.3]] },
      ],
    },
    mizu: {
      score: 'mizu', vol: 1.6,
      form: [
        { s: 'A', lead: [['cellos', -12, 0.8]], grid: [['harp', '.xxxxxxx', 0.16]] },
        { s: 'B', lead: [['oboe', 0, 0.6]], bass: [['cellos', 0, 0.45]], grid: [['harp', '.xxxxxxx', 0.16]] },
        { s: 'A', lead: [['clarinet', 0, 0.6]], bass: [['pizz', 0, 0.6]], grid: [['box', '....x...', 0.25]] },
      ],
    },
    kaze: {
      score: 'kaze', speed: 1.08,
      form: [
        { s: 'A', lead: [['flute', 0, 0.85], ['violins', -12, 0.35]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1353', 0.4]] },
        { s: 'B', lead: [['violins', 0, 0.75], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['tambourine', '..x.', 0.25]] },
      ],
    },
    kori: {
      score: 'kaze', speed: 0.65, vol: 1.8,
      form: [
        { s: 'B', lead: [['glock', 12, 0.4], ['celesta', 0, 0.6]], grid: [['box', '1.5.', 0.3]] },
        { s: 'A', lead: [['celesta', 0, 0.7]], bass: [['pizz', 0, 0.35]], grid: [['triangle', '..x.', 0.25]] },
      ],
    },
    niwa: {
      score: 'yoru',
      form: [
        { s: 'A', lead: [['cellos', -12, 0.85]], bass: [['pizz', 0, 0.55]], grid: [['harp', '...123', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.65]], bass: [['pizz', 0, 0.55]], grid: [['clarinet', '.-x-x-', 0.2]] },
        { s: 'A', lead: [['violins', 0, 0.6], ['flute', 12, 0.25]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135135', 0.3]] },
      ],
    },
    win: {
      score: 'yoru', fresh: true, last: true,
      form: [{ s: 'B', bars: 2, lead: [['violins', 0, 0.85], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135135', 0.45]] }, { s: 'E', lead: [['violins', 0, 0.8], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123456', 0.45], ['triangle', 'x.....', 0.35]] }],
    },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'yuki';
    if (ball.vy < -6) return null;
    if (ball.z > 29.2 && ball.y > 5) return 'yuki';
    if (ball.x > 16 && ball.y < 2.6) return 'mizu';
    if (ball.z < -1.5 && ball.x < 17) return 'kori';
    return ball.z > 14.5 && ball.y < 4 ? 'niwa' : 'kaze';
  },
  world: { air: ['wind'], space: 0.35 },
};
