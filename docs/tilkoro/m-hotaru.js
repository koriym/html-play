// 星をまねる洞くつの曲。旋律は記憶で書いた(記憶・未照合)
// 丘・森・天の川: エルガー「愛の挨拶」op.12。洞くつ・温泉: ドビュッシー「アラベスク第1番」
export default {
  score: {
    aisatsu: `
key: E
meter: 24
bpm: 66

[A.lead]
G#4/12 B3/6 G#4/6 | G#4/9 F#4/3 E4/6 D#4/6 | E4/6 F#4/6 G#4/6 A4/6 | B4/18 G#4/6 | C#5/12 E4/6 C#5/6 | C#5/9 B4/3 A4/6 G#4/6 | F#4/6 G#4/6 A4/6 C#5/6 | B4/18 r/6 |
[A.bass]
E2/12 B2/12 | B1/12 B2/12 | E2/12 B2/12 | E2/12 G#2/12 | A2/12 E3/12 | A2/12 E2/12 | F#2/12 B1/12 | E2/12 B2/12 |
[A.chords]
E/24 | B7/24 | E/12 B7/12 | E/24 | A/24 | A/12 E/12 | F#m/12 B7/12 | E/24 |

[B.lead]
D#5/12 F#4/6 D#5/6 | D#5/9 C#5/3 B4/6 A#4/6 | B4/6 C#5/6 D#5/6 E5/6 | F#5/18 D#5/6 | G#5/12 B4/6 G#5/6 | F#5/9 E5/3 D#5/6 C#5/6 | B4/6 A4/6 G#4/6 F#4/6 | E4/18 r/6 |
[B.bass]
B1/12 F#2/12 | B1/12 F#2/12 | B1/12 B2/12 | B2/12 F#2/12 | E2/12 B2/12 | A2/12 F#2/12 | B1/12 B2/12 | E2/24 |
[B.chords]
B/24 | F#7/24 | B7/24 | B/24 | E/24 | A/12 F#m/12 | B7/24 | E/24 |
`,
    nami: `
key: E
meter: 48
bpm: 72

[A.lead]
C#4/4 E4/4 A4/4 C#5/4 E5/4 A5/4 B3/4 D#4/4 G#4/4 B4/4 D#5/4 G#5/4 | A3/4 C#4/4 F#4/4 A4/4 C#5/4 F#5/4 G#3/4 B3/4 E4/4 G#4/4 B4/4 E5/4 | C#4/4 E4/4 A4/4 C#5/4 E5/4 A5/4 B3/4 D#4/4 G#4/4 B4/4 D#5/4 G#5/4 | F#5/4 C#5/4 A4/4 F#4/4 C#4/4 A3/4 G#3/4 B3/4 E4/4 G#4/12 |
[A.bass]
A2/24 G#2/24 | F#2/24 E2/24 | A2/24 G#2/24 | F#2/24 E2/24 |
[A.chords]
A/24 G#m/24 | F#m/24 E/24 | A/24 G#m/24 | F#m/24 E/24 |

[B.lead]
G#5/12 F#5/4 E5/4 B4/4 C#5/12 E5/12 | F#5/12 E5/4 C#5/4 B4/4 G#4/24 | G#5/12 F#5/4 E5/4 B4/4 C#5/12 E5/12 | B5/12 G#5/4 F#5/4 E5/4 F#5/24 |
[B.bass]
E2/24 A2/24 | F#2/24 E2/24 | E2/24 A2/24 | G#2/24 B1/24 |
[B.chords]
E/24 A/24 | F#m/24 E/24 | E/24 A/24 | E/24 B7/24 |
`,
    owari: `
key: E
meter: 24
bpm: 58

[E.lead]
B4/6 C#5/6 D#5/6 F#5/6 | E5/24 | G#4/12 B4/12 | E5/24 |
[E.bass]
B1/24 | E2/24 | E2/24 | E2/24 |
[E.chords]
B7/24 | E/24 | E/24 | E/24 |
`,
  },
  plan: {
    oka: {
      score: 'aisatsu', vol: 1.2,
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.55]], grid: [['harp', '.1.3', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.65]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1353', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.6], ['flute', 12, 0.2]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1353', 0.35]] },
      ],
    },
    mori: {
      score: 'aisatsu', vol: 1.2, speed: 1.05,
      form: [
        { s: 'B', lead: [['flute', 0, 0.75]], bass: [['pizz', 0, 0.55]], grid: [['box', '..5.', 0.2]] },
        { s: 'A', lead: [['oboe', 0, 0.55]], bass: [['pizz', 0, 0.55]], grid: [['harp', '.135', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.6], ['flute', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1353', 0.35]] },
      ],
    },
    hoshi: {
      score: 'nami', speed: 0.92, vol: 1.6,
      form: [
        { s: 'A', lead: [['harp', 0, 0.55]], bass: [['cellos', 0, 0.3]] },
        { s: 'B', lead: [['celesta', 0, 0.65]], bass: [['cellos', 0, 0.35]], grid: [['harp', '.135.135', 0.2]] },
        { s: 'A', lead: [['celesta', 12, 0.45], ['glock', 24, 0.12]], bass: [['cellos', 0, 0.3]], grid: [['triangle', '....x...', 0.18]] },
        { s: 'B', lead: [['flute', 0, 0.5]], bass: [['cellos', 0, 0.35]], grid: [['harp', '135.135.', 0.22]] },
      ],
    },
    yu: {
      score: 'nami', vol: 1.4,
      form: [
        { s: 'B', lead: [['cellos', -24, 0.8]], bass: [['pizz', 0, 0.45]], grid: [['harp', '.135.135', 0.3]] },
        { s: 'A', lead: [['clarinet', 0, 0.55]], bass: [['pizz', 0, 0.45]] },
        { s: 'B', lead: [['violins', 0, 0.6], ['horn', -12, 0.25]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135.135.', 0.3]] },
      ],
    },
    sora: {
      score: 'aisatsu', speed: 0.95, vol: 1.3,
      form: [
        { s: 'A', lead: [['violins', 0, 0.85], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1353', 0.45], ['triangle', 'x...', 0.25]] },
        { s: 'B', lead: [['violins', 0, 0.8], ['flute', 12, 0.25]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1353', 0.45]] },
      ],
    },
    win: {
      score: 'owari', fresh: true, last: true,
      form: [{ s: 'E', lead: [['violins', 0, 0.85], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1356', 0.45], ['triangle', 'x...', 0.3]] }],
    },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'oka';
    if (ball.x > 53 && ball.z > 58) return 'sora';
    if (ball.vy < -6) return null;
    if (ball.y < 3 && ball.z >= 62) return 'yu';
    if (ball.y < 3 && ball.z >= 19) return 'hoshi';
    return ball.x > 14 ? 'mori' : 'oka';
  },
  world: { air: ['wind'], space: 0.35 },
};
