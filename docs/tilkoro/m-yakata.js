// 「真夜中の古い館」の曲。ベートーヴェン「エリーゼのために」と
// ショパン「ワルツ 嬰ハ短調 作品64-2」の速い部分。旋律は記憶で書き、譜面とは照合していない。
const elise = `
key: Am
meter: 36
bpm: 132

[I.bass]
r/36 | A2/6 E3/6 A3/6 r/18 | E2/6 E3/6 G#3/6 r/18 | A2/6 E3/6 A3/6 r/18 |
[I.chords]
Am/36 | Am/36 | E7/36 | Am/36 |

[A.lead]
E5/6 D#5/6 E5/6 B4/6 D5/6 C5/6 | A4/12 r/6 C4/6 E4/6 A4/6 | B4/12 r/6 E4/6 G#4/6 B4/6 | C5/12 r/6 E4/6 E5/6 D#5/6 |
E5/6 D#5/6 E5/6 B4/6 D5/6 C5/6 | A4/12 r/6 C4/6 E4/6 A4/6 | B4/12 r/6 E4/6 C5/6 B4/6 | A4/12 r/6 B4/6 C5/6 D5/6 |
E5/18 G4/6 F5/6 E5/6 | D5/18 F4/6 E5/6 D5/6 | C5/18 E4/6 D5/6 C5/6 | B4/12 r/6 E4/6 E5/6 D#5/6 |
E5/6 D#5/6 E5/6 B4/6 D5/6 C5/6 | A4/12 r/6 C4/6 E4/6 A4/6 | B4/12 r/6 E4/6 C5/6 B4/6 | A4/24 E5/6 D#5/6 |
[A.counter]
r/36 | E3/36 | E3/36 | E3/36 | r/36 | E3/36 | E3/36 | E3/36 |
G3/36 | G3/36 | E3/36 | E3/36 | r/36 | E3/36 | E3/36 | E3/36 |
[A.bass]
r/36 | A2/6 E3/6 A3/6 r/18 | E2/6 E3/6 G#3/6 r/18 | A2/6 E3/6 A3/6 r/18 |
r/36 | A2/6 E3/6 A3/6 r/18 | E2/6 E3/6 G#3/6 r/18 | A2/6 E3/6 A3/6 r/18 |
C3/6 G3/6 C4/6 r/18 | G2/6 G3/6 B3/6 r/18 | A2/6 E3/6 A3/6 r/18 | E2/6 E3/6 G#3/6 r/18 |
r/36 | A2/6 E3/6 A3/6 r/18 | E2/6 E3/6 G#3/6 r/18 | A2/6 E3/6 A3/6 r/18 |
[A.chords]
Am/36 | Am/36 | E7/36 | Am/36 | Am/36 | Am/36 | E7/36 | Am/36 |
C/36 | G7/36 | Am/36 | E7/36 | Am/36 | Am/36 | E7/36 | Am/36 |
`;
const waltz = `
key: C#m
meter: 36
bpm: 184

[I.bass]
C#3/36 | G#2/36 |
[I.chords]
C#m/36 | G#7/36 |

[A.lead]
E5/6 D#5/6 C#5/6 E5/6 D#5/6 C#5/6 | B#4/6 C#5/6 D#5/6 G#5/6 F#5/6 E5/6 | D#5/6 C#5/6 B4/6 D#5/6 C#5/6 B4/6 | A4/6 B4/6 C#5/6 F#5/6 E5/6 D#5/6 |
C#5/6 B4/6 A4/6 C#5/6 B4/6 A4/6 | G#4/6 A4/6 B#4/6 D#5/6 F#5/6 A5/6 | G#5/6 E5/6 C#5/6 B#4/6 D#5/6 F#5/6 | E5/12 C#5/12 r/12 |
[A.bass]
C#3/36 | G#2/36 | B2/36 | F#2/36 | A2/36 | G#2/36 | G#2/36 | C#3/36 |
[A.chords]
C#m/36 | G#7/36 | B7/36 | F#m/36 | A/36 | G#7/36 | G#7/36 | C#m/36 |
`;
const win = `
key: C#
meter: 36
bpm: 150

[A.lead]
G#4/12 C#5/12 F5/12 | G#5/24 F5/12 | D#5/12 F5/12 C5/12 | [F4 G#4 C#5]/36 |
[A.bass]
C#3/36 | C#3/36 | G#2/36 | C#3/36 |
[A.chords]
C#/36 | C#/36 | G#7/36 | C#/36 |
`;
const tick = ['wood', 'x.,.', 0.35];
const oom = ['pizz', '.-xx-.', 0.35];
const three = [['pizz', '.xx', 0.45], ['triangle', 'x..', 0.3]];
export default {
  score: { main: elise, ball: waltz, win },
  plan: {
    main: {
      loop: 1,
      form: [
        { s: 'I', bass: [['pizz', 0, 0.8]], grid: [tick, ['pizz', '.x.x', 0.4]] },
        { s: 'A', lead: [['celesta', 12, 1]], bass: [['pizz', 0, 0.75]], counter: [['bassoon', 0, 0.8, 's']], grid: [['pizz', '.x.x', 0.3]] },
        { s: 'A', lead: [['celesta', 12, 0.9], ['clarinet', 0, 0.3, 's']], bass: [['pizz', 0, 0.75]], counter: [['clarinet', 0, 0.7, 's']], grid: [['violins', '---.', 0.18], tick] },
        { s: 'I', bass: [['cellos', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.45]] },
        { s: 'A', lead: [['flute', 0, 0.75], ['glock', 12, 0.35]], bass: [['cellos', 0, 0.55]], counter: [['oboe', 12, 0.4]], grid: [['harp', '1.5.3.5.', 0.35]], loud: 0.9 },
      ],
    },
    attic: {
      score: 'main', speed: 1.18,
      form: [
        { s: 'A', lead: [['glock', 12, 0.6], ['oboe', 0, 0.65, 's']], bass: [['cellos', 0, 0.7, 's']], counter: [['horn', 0, 0.5]], grid: [['wood', 'x.x.', 0.5], ['pizz', '.x.x', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.75, 's'], ['celesta', 12, 0.6]], bass: [['cellos', 0, 0.75]], counter: [['trombone', 0, 0.4]], grid: [['timpani', 'o...', 0.35], ['wood', 'x.x.', 0.4]], grow: true },
      ],
    },
    ball: {
      fresh: true,
      form: [
        { s: 'I', bass: [['cellos', 0, 0.7]], grid: [['harp', '123456', 0.5]] },
        { s: 'A', lead: [['violins', 0, 0.85]], bass: [['cellos', 0, 0.6, 's']], grid: three },
        { s: 'A', lead: [['flute', 12, 0.6], ['violins', 0, 0.75]], bass: [['cellos', 0, 0.65, 's']], grid: [...three, ['harp', '1.3.5.', 0.3]] },
      ],
    },
    dawn: {
      score: 'ball', speed: 0.62, fresh: true,
      form: [
        { s: 'A', lead: [['celesta', 12, 0.8]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.', 0.4]] },
        { s: 'A', lead: [['flute', 0, 0.75]], bass: [['cellos', 0, 0.55]], grid: [['violins', '---', 0.22], ['harp', '.3.5.3', 0.35]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['celesta', 12, 0.8], ['violins', 0, 0.75]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1.3.5.', 0.5], ['glock', '..x', 0.3]] }] },
  },
  scene(mode, ball, was) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.x < -55) return 'dawn';
    if (ball.x < -37 && ball.y > 5) return 'attic';
    if (ball.x < -22 && ball.z < -5 && ball.x > -37) return 'ball';
    return 'main';
  },
  world: { air: ['rain', 'wind'], space: 0.4 },
  sounds: {
    ding: (s, t) => [988, 1319, 1976].forEach((f, i) => s.voice('glass', f, t + i * 0.07, 1.2, 0.7)),
    goal: (s, t) => [554, 698, 831, 1109].forEach((f, i) => s.voice('box', f, t + i * 0.14, 1.6, 0.9)),
    gust: (s, t) => { s.burst(t, 0.9, 0.25, 900); s.tone(330, t, 0.8, 0.08, 'sine', 700); },
  },
};
