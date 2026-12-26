// ショパン「夜想曲 変ホ長調 作品9-2」(1849没)。旋律は記憶で、譜面と未照合。B は受けの自作句。
export default {
  score: {
    main: `
key: D#
meter: 72
bpm8: 138

[I.lead]
r/66 A#4/6 |
[I.bass]
D#2/36 A#2/36 |
[I.chords]
D#/72 |

[A.lead]
G5/24 F5/6 G5/6 F5/18 D#5/12 A#4/6 | G5/12 C5/6 C6/12 G5/6 A#5/18 G#5/12 G5/6 | F5/18 G5/12 D5/6 D#5/18 C5/18 | A#4/6 D6/6 C6/6 A#5/6 G#5/6 G5/6 G#5/6 C5/6 D5/6 D#5/18 |
[A.bass]
D#2/36 D#2/36 | D#2/18 C2/18 F2/36 | A#1/36 C2/36 | A#1/54 D#2/18 |
[A.chords]
D#/18 A#7/18 D#/36 | D#/18 C7/18 Fm/36 | A#7/36 Cm/36 | A#7/54 D#/18 |

[B.lead]
F5/18 G5/6 F5/6 D#5/6 F5/18 A#5/18 | G5/36 D#5/18 A#4/18 | G#5/18 G5/6 F5/6 D#5/6 D5/18 F5/18 | D#5/54 r/12 A#4/6 |
[B.bass]
A#1/36 D2/36 | D#2/36 G2/36 | F2/36 A#1/36 | D#2/72 |
[B.chords]
A#7/72 | D#/72 | Fm/36 A#7/36 | D#/72 |
`,
  },
  plan: {
    street: {
      score: 'main',
      vol: 1.2,
      form: [
        { s: 'I', lead: [['clarinet', 0, 0.5]], bass: [['cellos', 0, 0.4]], grid: [['harp', '123123123123', 0.4]] },
        { s: 'A', lead: [['clarinet', 0, 0.65]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123123123123', 0.4]] },
        { s: 'B', lead: [['oboe', 0, 0.55]], bass: [['pizz', 0, 0.45]], grid: [['celesta', '..x..x..x..x', 0.2, 12]] },
      ],
      loop: 1,
    },
    morning: {
      score: 'main', fresh: true, speed: 1.04,
      form: [
        { s: 'A', lead: [['flute', 0, 0.8]], bass: [['pizz', 0, 0.55]], grid: [['harp', '135135135135', 0.45]] },
        { s: 'B', lead: [['oboe', 0, 0.7]], bass: [['pizz', 0, 0.55]], grid: [['harp', '135135135135', 0.45]] },
        { s: 'A', lead: [['violins', 0, 0.7], ['clarinet', -12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123456123456', 0.45]] },
      ],
    },
    noon: {
      score: 'main', speed: 1.2,
      form: [
        { s: 'A', lead: [['violins', 0, 0.75]], bass: [['cellos', 0, 0.6]], grid: [['pizz', '.xx.xx.xx.xx', 0.35], ['triangle', 'x.....x.....', 0.35]] },
        { s: 'B', lead: [['violins', 0, 0.75], ['flute', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['pizz', '.xx.xx.xx.xx', 0.35], ['horn', 'x-----x-----', 0.3]], grow: true },
      ],
    },
    evening: {
      score: 'main', fresh: true, speed: 0.92,
      form: [
        { s: 'A', lead: [['cellos', -24, 0.85]], bass: [['pizz', 0, 0.5]], grid: [['harp', '123432123432', 0.45]] },
        { s: 'B', lead: [['horn', -12, 0.65]], bass: [['cellos', 0, 0.5]], grid: [['harp', '123432123432', 0.45], ['violins', 'x-----x-----', 0.18]] },
      ],
    },
    court: {
      score: 'main', speed: 0.96,
      form: [
        { s: 'A', lead: [['celesta', 0, 0.75]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1..3..2..3..', 0.35], ['violins', 'x-----------', 0.2]] },
        { s: 'B', lead: [['box', 0, 0.7]], bass: [['cellos', 0, 0.4]], grid: [['celesta', '..3..5..3..5', 0.25, 12]] },
        { s: 'A', lead: [['violins', 0, 0.8], ['flute', 0, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123456123456', 0.45], ['horn', 'x-----x-----', 0.3], ['timpani', 'o.....,.....', 0.3]], grow: true },
      ],
    },
    win: { score: 'main', fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.85], ['celesta', 12, 0.35], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['harp', '123456123456', 0.5], ['timpani', 'o.....o.....', 0.35], ['cymbal', 'x...........', 0.3]], slow: 1.12 }] },
  },
  scene(mode, ball, want) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'street';
    if (ball.vy < -6) return null;
    if (ball.y > 14.6 && (ball.y > 20 || ball.z < 12)) return ball.y > 20 ? 'court' : 'evening';
    if (ball.x < 1.5 && ball.y < 16.8 && ball.z > 3) return ball.y > 11.5 ? 'evening' : 'noon';
    if (ball.y < 6 && ball.x > 7) return 'street';
    return ball.x > 0 || ball.z > 13 ? 'morning' : 'noon';
  },
  world: { air: ['wind'], space: 0.45 },
  bridge: { run: 'harp', hold: [['violins', 0.2]], roll: 'timpani', swell: 'swell' },
};
