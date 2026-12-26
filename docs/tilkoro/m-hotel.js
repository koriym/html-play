// ガブリエル=マリー「金婚式」(La Cinquantaine)。旋律は記憶で書いた(記憶・未照合)
export default {
  score: {
    main: `
key: C
meter: 48
bpm: 96

[P.lead]
r/24 r/12 E4/12 |
[P.chords]
Am/48 |
[A.lead]
A4/12 E4/12 A4/12 B4/12 | C5/12 B4/6 A4/6 G#4/12 E4/12 | A4/12 B4/6 C5/6 D5/12 C5/6 B4/6 | C5/12 B4/12 r/12 E4/12 |
A4/12 E4/12 A4/12 B4/12 | C5/12 B4/6 C5/6 D5/12 F5/12 | E5/12 C5/6 A4/6 B4/12 G#4/12 | A4/24 r/12 E4/12 |
[A.counter]
C4/48 | E4/24 D4/24 | C4/24 F4/24 | E4/24 D4/24 |
C4/48 | E4/24 F4/24 | E4/24 D4/24 | C4/48 |
[A.bass]
A2/12 r/12 E3/12 r/12 | A2/12 r/12 E2/12 r/12 | A2/12 r/12 D3/12 r/12 | A2/12 r/12 E2/12 r/12 |
A2/12 r/12 E3/12 r/12 | A2/12 r/12 D3/12 r/12 | E3/12 r/12 E2/12 r/12 | A2/12 E3/12 A2/24 |
[A.chords]
Am/48 | Am/24 E7/24 | Am/24 Dm/24 | Am/24 E7/24 | Am/48 | Am/24 Dm/24 | Am/24 E7/24 | Am/48 |

[B.lead]
C#5/24 E5/24 | A5/36 G#5/12 | F#5/24 D5/12 B4/12 | E5/36 r/12 |
B4/24 D5/24 | G#5/36 F#5/12 | E5/12 F#5/12 G#4/12 B4/12 | A4/36 r/12 |
[B.counter]
A4/48 | C#4/48 | D4/48 | C#4/48 |
D4/48 | E4/48 | D4/24 B3/24 | C#4/48 |
[B.bass]
A2/12 r/12 E3/12 r/12 | A2/12 r/12 C#3/12 r/12 | D3/12 r/12 A2/12 r/12 | A2/12 r/12 E3/12 r/12 |
E2/12 r/12 B2/12 r/12 | E2/12 r/12 E3/12 r/12 | E3/12 r/12 E2/12 r/12 | A2/12 E3/12 A2/24 |
[B.chords]
A/48 | A/48 | D/48 | A/48 | E7/48 | E7/48 | E7/48 | A/48 |
`,
    win: `
key: C
meter: 48
bpm: 92

[A.lead]
E5/12 F#5/12 G#5/12 B5/12 | [C#5 E5 A5]/48 |
[A.bass]
E3/24 E2/24 | A2/48 |
[A.chords]
E7/48 | A/48 |
`,
  },
  plan: {
    // 朝の大広間。ハープとピチカート
    main: {
      score: 'main', loop: 1,
      form: [
        { s: 'P', lead: [['flute', 12, 0.7]] },
        { s: 'A', lead: [['violins', 12, 0.65]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.3.5.3.', 0.4]] },
        { s: 'B', lead: [['flute', 0, 0.7]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '13531353', 0.35]] },
        { s: 'A', lead: [['oboe', 0, 0.65]], counter: [['violins', 0, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['pizz', '.x.x', 0.4]] },
      ],
    },
    // 洗濯場。クラリネットと、しぼり機の拍子
    laundry: {
      score: 'main', speed: 1.08,
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.7]], counter: [['bassoon', -12, 0.35]], bass: [['bassoon', 0, 0.6]], grid: [['wood', 'x.,.x.,,', 0.35], ['triangle', '..x.', 0.25]] },
        { s: 'B', lead: [['flute', 0, 0.65]], bass: [['pizz', 0, 0.8]], grid: [['wood', 'x.,.x.,,', 0.35], ['harp', '1.5.3.5.', 0.3]] },
      ],
    },
    // 吹き抜けを上がる。弦が歌う
    lift: {
      score: 'main', speed: 0.94,
      form: [
        { s: 'B', lead: [['violins', 0, 0.75]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.8]], grid: [['harp', '12345678', 0.5], ['timpani', 'o...', 0.3]] },
        { s: 'B', loud: 1.1, lead: [['violins', 0, 0.75], ['flute', 12, 0.4]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.8]], grid: [['harp', '12345678', 0.5], ['triangle', 'x...', 0.3]] },
      ],
    },
    // 客室の廊下。オルゴールと足音のようなピチカート
    hall: {
      score: 'main', speed: 0.96,
      form: [
        { s: 'A', lead: [['box', 12, 0.65]], bass: [['pizz', 0, 0.6]], grid: [['pizz', '.x.x', 0.3]] },
        { s: 'B', lead: [['cellos', -24, 0.65]], counter: [['flute', 12, 0.3]], bass: [['pizz', 0, 0.6]], grid: [['celesta', '....,...', 0.3, 12]] },
      ],
    },
    // 夕立。弦の刻みと太鼓
    rain: {
      score: 'main', speed: 1.14,
      form: [
        { s: 'A', lead: [['violins', 12, 0.7, 't']], counter: [['clarinet', 0, 0.3]], bass: [['cellos', 0, 0.8]], grid: [['pizz', 'xxxxxxxx', 0.3], ['timpani', 'o.,.', 0.45]] },
        { s: 'A', lead: [['trumpet', 0, 0.45], ['violins', 12, 0.5]], bass: [['cellos', 0, 0.8]], grid: [['pizz', 'xxxxxxxx', 0.3], ['cymbal', 'x.......', 0.25]] },
      ],
    },
    // 夜の屋上。静かに、ゆっくり
    night: {
      score: 'main', speed: 0.84,
      form: [
        { s: 'B', lead: [['celesta', 12, 0.65]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.4]] },
        { s: 'A', lead: [['flute', 12, 0.55]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '13531353', 0.3]] },
      ],
    },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.85], ['horn', -12, 0.45], ['glock', 12, 0.35]], bass: [['cellos', 0, 0.8]], grid: [['harp', '12345678', 0.5], ['timpani', 'o.......', 0.45]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.y > 20 || (ball.y > 14 && ball.x < 0.2)) return 'night';
    if (ball.y > 9 && ball.z < 3.5 && ball.x < 6) return 'rain';
    if (ball.y > 13 && ball.x < 15.2) return 'hall';
    if (ball.x > 14.5 && ball.x < 17.5 && ball.z < 21.2) return 'lift';
    if (ball.y < -0.6) return 'laundry';
    return 'main';
  },
  world: { air: ['sea', 'birds'], space: 0.45 },
  bridge: { run: 'harp', hold: [['cellos', 0.25]], swell: 'swell' },
};
