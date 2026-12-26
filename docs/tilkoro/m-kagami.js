// 鏡の谷の曲。グリーグ「ソルヴェイグの歌」。旋律は記憶から書き起こしたもので、楽譜との照合はしていない
export default {
  score: {
    // 冬の歌(イ短調の節)
    winter: `
key: Am
meter: 48
bpm: 66

[A.lead]
A4/18 B4/6 C5/12 D5/12 | E5/36 D5/6 C5/6 | B4/12 C5/12 D5/12 B4/12 | C5/24 A4/12 r/12 |
A4/18 B4/6 C5/12 D5/12 | E5/24 A5/24 | G#5/12 E5/12 B4/12 G#4/12 | A4/36 r/12 |
[A.counter]
C4/48 | C4/24 E4/24 | D4/48 | E4/48 | C4/48 | C4/24 E4/24 | B3/48 | C4/48 |
[A.bass]
A2/24 E3/24 | A2/24 C3/24 | G2/24 D3/24 | A2/48 | A2/24 E3/24 | A2/24 F3/24 | E2/24 E3/24 | A2/48 |
[A.chords]
Am/48 | Am/48 | G/48 | Am/48 | Am/48 | Am/24 F/24 | E7/48 | Am/48 |

[B.lead]
C5/18 D5/6 E5/12 C5/12 | G5/36 E5/12 | F5/18 E5/6 D5/12 F5/12 | E5/36 r/12 |
A5/18 G5/6 F5/12 E5/12 | D5/12 F5/12 E5/12 C5/12 | B4/12 C5/12 B4/12 G#4/12 | A4/36 r/12 |
[B.counter]
E4/48 | E4/48 | F4/48 | G#4/48 | C5/48 | A4/24 G4/24 | E4/48 | E4/48 |
[B.bass]
C3/24 G2/24 | C3/24 E3/24 | D3/24 F3/24 | E3/48 | F3/24 C3/24 | D3/24 A2/24 | E3/24 E2/24 | A2/48 |
[B.chords]
C/48 | C/48 | Dm/48 | E/48 | F/48 | Dm/24 Am/24 | E7/48 | Am/48 |
`,
    // 春の踊り(イ長調のくり返し句)
    spring: `
key: A
meter: 36
bpm: 112

[A.lead]
E5/12 C#5/12 E5/12 | A5/24 G#5/12 | F#5/12 D5/12 F#5/12 | E5/36 | D5/12 B4/12 D5/12 | F#5/24 E5/12 | C#5/12 D5/12 B4/12 | A4/36 |
E5/12 C#5/12 E5/12 | A5/24 B5/12 | C#6/12 B5/12 A5/12 | G#5/24 E5/12 | F#5/12 A5/12 F#5/12 | E5/24 C#5/12 | D5/12 C#5/12 B4/12 | A4/24 r/12 |
[A.counter]
C#5/36 | E5/36 | D5/36 | C#5/36 | B4/36 | D5/36 | A4/24 G#4/12 | C#4/36 |
C#5/36 | E5/36 | E5/36 | E5/36 | D5/36 | C#5/36 | B4/24 G#4/12 | E4/24 r/12 |
[A.bass]
A2/36 | C#3/36 | D3/36 | A2/36 | E3/36 | D3/36 | E3/36 | A2/36 |
A2/36 | C#3/36 | A2/36 | E3/36 | D3/36 | A2/36 | E3/36 | A2/36 |
[A.chords]
A/36 | A/36 | D/36 | A/36 | E7/36 | D/36 | A/24 E7/12 | A/36 |
A/36 | A/36 | A/36 | E/36 | D/36 | A/36 | E7/36 | A/36 |
`,
    win: `
key: A
meter: 36
bpm: 104

[A.lead]
E5/12 C#5/12 E5/12 | A5/24 G#5/12 | F#5/12 G#5/12 B5/12 | A5/36 |
[A.bass]
A2/36 | C#3/36 | E3/36 | A2/36 |
[A.chords]
A/36 | A/36 | E7/36 | A/36 |
`,
  },
  plan: {
    main: {
      score: 'winter',
      form: [
        { s: 'A', lead: [['clarinet', -12, 0.75]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.28]] },
        { s: 'A', lead: [['oboe', 0, 0.65]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '13525321', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.7], ['flute', 0, 0.25]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['pizz', '.3.5', 0.3]], grow: true },
        { s: 'A', lead: [['cellos', -24, 0.8]], counter: [['celesta', 12, 0.3]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1...5...', 0.3]] },
      ],
    },
    night: {
      score: 'winter',
      speed: 0.9,
      form: [
        { s: 'A', lead: [['celesta', 12, 0.5], ['flute', 0, 0.3]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1353135313531353', 0.22, 12]] },
        { s: 'B', lead: [['flute', 0, 0.55]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['box', '1.5.3.5.', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.6]], counter: [['horn', 0, 0.25]], bass: [['cellos', 0, 0.45]], grid: [['celesta', '....5...', 0.25, 12]] },
      ],
    },
    dance: {
      score: 'spring',
      form: [
        { s: 'A', lead: [['violins', 0, 0.75], ['flute', 0, 0.35]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['harp', '135', 0.4], ['triangle', 'x..', 0.3]], grow: true },
        { s: 'A', lead: [['oboe', 0, 0.6], ['violins', -12, 0.5]], counter: [['celesta', 12, 0.3]], bass: [['pizz', 0, 0.7]], grid: [['harp', '.,,', 0.4], ['tambourine', 'x,,', 0.3], ['glock', 'x..|...', 0.25, 12]] },
      ],
    },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['glock', 0, 0.5], ['violins', -12, 0.7], ['celesta', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135', 0.45], ['triangle', 'x..', 0.3]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.y > 12 && ball.x < 1.2 || ball.y > 12.8) return 'dance';
    if (ball.y < 3 && ball.z > 15.5 && ball.x < 15) return 'dance';
    return ball.z < -4.5 ? 'night' : 'main';
  },
  world: { air: ['wind', 'birds'], space: 0.45 },
};
