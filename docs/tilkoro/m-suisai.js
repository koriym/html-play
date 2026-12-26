// スウェーデン民謡「ヴァームランドの歌」(作曲者不詳)。旋律は記憶で、譜面と未照合。踊りの変奏は自作。
export default {
  score: {
    main: `
key: C
meter: 36
bpm: 100

[I.lead]
r/36 | r/24 E4/12 |
[I.bass]
A2/36 | E2/36 |
[I.chords]
Am/36 | E7/36 |

[A.lead]
A4/12 B4/12 C5/12 | D5/12 E5/24 | F5/12 E5/12 F5/12 | E5/24 r/12 | D5/18 E5/6 D5/12 | C5/18 D5/6 C5/12 | B4/12 C5/12 G#4/12 | A4/24 E4/12 |
[A.bass]
A2/36 | G2/36 | D2/36 | A2/36 | D2/36 | A2/36 | E2/36 | A2/36 |
[A.chords]
Am/36 | G/36 | Dm/36 | Am/36 | Dm/36 | Am/36 | E7/36 | Am/36 |

[B.lead]
G5/24 G5/12 | G5/12 F5/12 E5/12 | F5/18 G5/6 F5/12 | E5/24 E5/12 | D5/18 E5/6 F5/12 | E5/12 D5/12 C5/12 | B4/18 C5/6 B4/12 | A4/36 |
[B.bass]
C2/36 | C2/36 | D2/36 | A2/36 | D2/36 | A2/36 | E2/36 | A2/36 |
[B.chords]
C/36 | C/36 | Dm/36 | Am/36 | Dm/36 | Am/36 | E7/36 | Am/36 |

[P.lead]
A4/9 B4/3 C5/12 C5/6 B4/6 | D5/9 C5/3 E5/12 E5/12 | F5/6 G5/6 F5/6 E5/6 D5/6 F5/6 | E5/12 C5/12 A4/12 | D5/9 E5/3 D5/6 C5/6 D5/12 | C5/9 D5/3 C5/6 B4/6 C5/12 | B4/6 C5/6 D5/6 C5/6 B4/6 G#4/6 | A4/12 A4/12 r/12 |
[P.bass]
A2/36 | E2/36 | D2/36 | A2/36 | D2/36 | A2/36 | E2/36 | A2/36 |
[P.chords]
Am/36 | E7/36 | Dm/36 | Am/36 | Dm/36 | Am/36 | E7/36 | Am/36 |
`,
  },
  plan: {
    street: {
      score: 'main', vol: 1.15,
      form: [
        { s: 'I', lead: [['flute', 0, 0.5]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1..2..3..', 0.4]] },
        { s: 'A', lead: [['clarinet', 0, 0.65]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1..2..3..', 0.4]] },
        { s: 'B', lead: [['oboe', 0, 0.55]], bass: [['pizz', 0, 0.45]], grid: [['harp', '123432', 0.35]] },
      ],
      loop: 1,
    },
    morning: {
      score: 'main', fresh: true, speed: 1.04,
      form: [
        { s: 'I', lead: [['flute', 0, 0.6]], bass: [['pizz', 0, 0.5]], grid: [['celesta', '..3..3', 0.25, 12]] },
        { s: 'A', lead: [['flute', 0, 0.85]], bass: [['pizz', 0, 0.55]], grid: [['harp', '123123', 0.45]] },
        { s: 'B', lead: [['oboe', 0, 0.7]], bass: [['pizz', 0, 0.55]], grid: [['harp', '123432', 0.45]] },
      ],
    },
    garden: {
      score: 'main', speed: 1.14,
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.6]], grid: [['pizz', '...x..x..', 0.3], ['triangle', 'x........', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.7]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135135', 0.4], ['flute', '.........', 0.2]] },
      ],
    },
    lake: {
      score: 'main', fresh: true, speed: 0.86,
      form: [
        { s: 'A', lead: [['cellos', -24, 0.85]], bass: [['pizz', 0, 0.45]], grid: [['harp', '123454321', 0.45]] },
        { s: 'B', lead: [['horn', -12, 0.65]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123454321', 0.45], ['violins', 'x--------', 0.18]] },
      ],
    },
    meadow: {
      score: 'main', speed: 1.06,
      form: [
        { s: 'B', lead: [['violins', 0, 0.8], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135135', 0.45], ['horn', 'x--------', 0.28]] },
        { s: 'A', lead: [['oboe', 0, 0.7]], bass: [['pizz', 0, 0.55]], grid: [['pizz', '...x..x..', 0.35]] },
      ],
    },
    dance: {
      score: 'main', fresh: true, speed: 1.2,
      form: [
        { s: 'P', lead: [['violins', 0, 0.85], ['clarinet', 0, 0.4]], bass: [['cellos', 0, 0.65]], grid: [['pizz', '...x..x..', 0.45], ['tambourine', 'x..x..x..', 0.25]] },
        { s: 'A', lead: [['violins', 0, 0.8], ['flute', 12, 0.3]], bass: [['cellos', 0, 0.65]], grid: [['pizz', '...x..x..', 0.45], ['horn', 'x-----x--', 0.3], ['drum', 'o.....,..', 0.25]] },
        { s: 'P', lead: [['flute', 12, 0.7], ['violins', 0, 0.6]], bass: [['cellos', 0, 0.65]], grid: [['pizz', '...x..x..', 0.45], ['tambourine', 'x..x.xx..', 0.25], ['triangle', 'x........', 0.3]], grow: true },
        { s: 'B', lead: [['violins', 0, 0.85], ['horn', -12, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['harp', '123456', 0.45], ['timpani', 'o........', 0.3]] },
      ],
    },
    win: { score: 'main', fresh: true, last: true, form: [{ s: 'B', lead: [['violins', 0, 0.85], ['celesta', 12, 0.35], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['harp', '123456', 0.5], ['timpani', 'o........', 0.35], ['cymbal', 'x........', 0.2]], slow: 1.15 }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'street';
    if (ball.vy < -6) return null;
    if (ball.x > 36.5 && ball.y > 5) return 'dance';
    if (ball.y > 10 && ball.x < 8) return 'morning';
    if (ball.y > 7.5) return 'garden';
    return ball.x > 25 && ball.z > 30 ? 'meadow' : 'lake';
  },
  world: { air: ['wind', 'birds'], space: 0.4 },
  bridge: { run: 'harp', hold: [['violins', 0.2]], roll: 'timpani', swell: 'swell' },
};
