// 光の庭の曲。ドイツ民謡「ちょうちょう」→ 岡野貞一「春の小川」→「蛍の光」(記憶から書いた譜)
const butterfly = `
key: D
meter: 48
bpm: 84

[A.lead]
A5/12 F#5/12 F#5/24 | G5/12 E5/12 E5/24 | D5/12 E5/12 F#5/12 G5/12 | A5/12 A5/12 A5/24 | A5/12 F#5/12 F#5/24 | G5/12 E5/12 E5/24 | D5/12 F#5/12 A5/12 A5/12 | F#5/12 F#5/12 F#5/24 |
[A.bass]
D2/24 A2/24 | A2/24 E2/24 | D2/24 A2/24 | D2/24 A2/24 | D2/24 A2/24 | A2/24 E2/24 | D2/24 A2/24 | D2/24 A2/24 |
[A.chords]
D/48 | A7/48 | D/48 | D/48 | D/48 | A7/48 | D/48 | D/48 |

[B.lead]
E5/12 E5/12 E5/12 E5/12 | E5/12 F#5/12 G5/24 | F#5/12 F#5/12 F#5/12 F#5/12 | F#5/12 G5/12 A5/24 | A5/12 F#5/12 F#5/24 | G5/12 E5/12 E5/24 | D5/12 F#5/12 A5/12 A5/12 | D5/12 D5/12 D5/24 |
[B.bass]
A2/24 E2/24 | A2/24 E2/24 | D2/24 A2/24 | D2/24 A2/24 | D2/24 A2/24 | A2/24 E2/24 | D2/24 A2/24 | D2/24 A2/24 |
[B.chords]
A7/48 | A7/48 | D/48 | D/48 | D/48 | A7/48 | D/48 | D/48 |
`;
const swan = `
key: C
meter: 48
bpm: 92

[A.lead]
E5/12 G5/12 A5/12 G5/12 | E5/12 G5/12 C6/12 C6/12 | A5/12 G5/12 E5/12 C5/12 | E5/12 D5/36 | E5/12 G5/12 A5/12 G5/12 | E5/12 G5/12 C6/12 C6/12 | A5/12 G5/12 E5/12 C5/12 | E5/12 D5/12 C5/24 |
[A.counter]
C4/48 | E4/48 | F4/24 E4/24 | D4/48 | C4/48 | E4/48 | F4/24 E4/24 | F4/24 E4/24 |
[A.bass]
C3/24 G2/24 | C3/48 | F2/24 C3/24 | G2/48 | C3/24 G2/24 | C3/48 | F2/24 C3/24 | G2/24 C3/24 |
[A.chords]
C/48 | C/48 | F/24 C/24 | G/48 | C/48 | C/48 | F/24 C/24 | G7/24 C/24 |
`;
const moon = `
key: F
meter: 48
bpm: 72

[A.lead]
r/36 C4/12 | F4/18 F4/6 F4/12 A4/12 | G4/18 F4/6 G4/12 A4/12 | F4/18 F4/6 A4/12 C5/12 | D5/36 D5/12 | C5/18 A4/6 A4/12 F4/12 | G4/18 F4/6 G4/12 A4/12 | F4/18 D4/6 D4/12 C4/12 | F4/36 D5/12 |
[A.bass]
C2/48 | F2/48 | C2/48 | F2/48 | A#1/48 | F2/48 | C2/48 | A#1/24 C2/24 | F2/48 |
[A.chords]
C7/48 | F/48 | C7/48 | F/48 | A#/48 | F/48 | C7/48 | A#/24 C7/24 | F/48 |

[B.lead]
C5/18 A4/6 A4/12 F4/12 | G4/18 F4/6 G4/12 D5/12 | C5/18 A4/6 A4/12 C5/12 | D5/36 D5/12 | C5/18 A4/6 A4/12 F4/12 | G4/18 F4/6 G4/12 A4/12 | F4/18 D4/6 D4/12 C4/12 | F4/48 |
[B.bass]
F2/48 | C2/48 | F2/48 | A#1/48 | F2/48 | C2/48 | A#1/24 C2/24 | F2/48 |
[B.chords]
F/48 | C7/48 | F/48 | A#/48 | F/48 | C7/48 | A#/24 C7/24 | F/48 |
`;
const win = `
key: Db
meter: 54
bpm: 72

[A.lead]
Db4/6 F4/6 Ab4/6 Db5/6 F5/6 Ab5/6 Db6/18 | [F5 Ab5 Db6]/54 |
[A.bass]
Db3/54 | Db2/54 |
[A.chords]
Dbmaj7/54 | Db/54 |
`;

export default {
  score: { main: butterfly, swan, moon, win },
  plan: {
    main: {
      vol: 1.7,
      form: [
        { s: 'A', lead: [['oboe', 0, 0.6]], bass: [['cellos', 0, 0.45]], grid: [['harp', '.x.x', 0.4]] },
        { s: 'B', lead: [['flute', 0, 0.65]], bass: [['cellos', 0, 0.5]], grid: [['harp', '.x.x', 0.45], ['celesta', '...,', 0.25, 12]] },
        { s: 'A', lead: [['clarinet', 0, 0.6]], bass: [['pizz', 12, 0.5]], grid: [['harp', '.x.x', 0.4], ['violins', 'x---', 0.16]] },
      ], loop: 1,
    },
    swan: {
      score: 'swan',
      form: [
        { s: 'A', lead: [['cellos', -24, 0.95]], bass: [['pizz', 12, 0.3]], grid: [['harp', '13531353', 0.36]] },
        { s: 'A', lead: [['violins', 0, 0.7]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13585358', 0.34], ['flute', '...,...,', 0.2, 12]], grow: true },
      ],
    },
    moon: {
      score: 'moon', fresh: true,
      form: [
        { s: 'A', lead: [['celesta', 12, 0.55], ['violins', 0, 0.22]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.3.', 0.25]] },
        { s: 'B', lead: [['violins', 0, 0.65], ['celesta', 12, 0.2]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12343432', 0.34]] },
      ],
    },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['harp', 0, 0.8], ['celesta', 12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['violins', 'x--------', 0.25]] }] },
  },
  // 港と駅はドイツ民謡「ちょうちょう」、畑から丘は春の小川、橋から池は蛍の光
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.z < 30) return 'moon';
    return ball.x < 28 || ball.z < 56 && ball.x < 36 ? 'swan' : 'main';
  },
  world: { air: ['birds', 'wind'], space: 0.45 },
  bridge: { run: 'harp', hold: [['violins', 0.15]] },
  sounds: {
    goal: (s, t) => [554, 698, 831, 1109, 1397].forEach((f, i) => s.voice('harp', f, t + i * 0.13, 1.6, 0.8)),
  },
};
