// 曲はすべて自作。主題「忘れ物」(E G A | B G) が場所ごとに楽器と調を変え、朝に長調で帰ってくる
const KEYS = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
export default {
  score: {
    room: `
key: Am
meter: 36
bpm: 92

[A.lead]
E5/12 G5/12 A5/12 | B5/24 G5/12 | A5/12 E5/12 C5/12 | D5/36 | E5/12 G5/12 A5/12 | C6/24 B5/12 | A5/12 F5/12 G5/12 | E5/36 |
[A.bass]
A2/36 | E3/36 | F3/36 | G2/36 | A2/36 | C3/36 | D3/36 | E3/36 |
[A.chords]
Am/36 | Em/36 | F/36 | G/36 | Am/36 | C/36 | Dm/36 | Em/36 |

[B.lead]
C6/24 A5/12 | B5/24 G5/12 | A5/12 G5/12 F5/12 | E5/36 | F5/24 A5/12 | G5/24 E5/12 | D5/12 E5/12 F5/12 | E5/36 |
[B.bass]
F3/36 | G3/36 | D3/36 | A2/36 | D3/36 | C3/36 | B2/36 | E3/36 |
[B.chords]
F/36 | G/36 | Dm/36 | Am/36 | Dm/36 | C/36 | Bdim/36 | E/36 |
`,
    sea: `
key: F
meter: 36
bpm: 84

[A.lead]
A5/18 G5/6 F5/12 | C6/36 | Bb5/18 A5/6 G5/12 | A5/36 | F5/18 G5/6 A5/12 | D6/24 C6/12 | Bb5/12 A5/12 G5/12 | F5/36 |
[A.bass]
F2/36 | A2/36 | G2/36 | F2/36 | D3/36 | Bb2/36 | C3/36 | F2/36 |
[A.chords]
F/36 | Am/36 | Gm7/36 | F/36 | Dm/36 | Bb/36 | C7/36 | F/36 |
`,
    clock: `
key: Dm
meter: 48
bpm: 104

[A.lead]
D5/6 r/6 A5/12 D5/6 r/6 F5/12 | E5/6 r/6 A5/12 E5/24 | F5/12 G5/12 A5/12 D6/12 | C#6/36 r/12 |
[A.counter]
r/24 A4/24 | r/24 C#5/24 | r/24 F4/24 | E4/48 |
[A.bass]
D3/12 A2/12 D3/12 A2/12 | A2/12 E3/12 A2/12 E3/12 | D3/12 A2/12 F3/12 A2/12 | A2/12 E3/12 A2/12 E3/12 |
[A.chords]
Dm/48 | A7/48 | Dm/48 | A/48 |

[B.lead]
Bb5/12 A5/12 G5/24 | A5/12 G5/12 F5/24 | G5/12 F5/12 E5/12 D5/12 | A5/48 |
[B.counter]
D5/48 | C5/48 | Bb4/48 | C#5/48 |
[B.bass]
G2/12 D3/12 G2/12 D3/12 | F2/12 C3/12 F2/12 C3/12 | E3/12 Bb2/12 E3/12 Bb2/12 | A2/12 E3/12 A2/12 E3/12 |
[B.chords]
Gm/48 | F/48 | Edim/48 | A/48 |
`,
    fly: `
key: C
meter: 48
bpm: 96

[A.lead]
E5/12 G5/12 A5/24 | B5/24 G5/24 | C6/12 D6/12 E6/24 | D6/48 | E5/12 G5/12 A5/24 | C6/24 E6/24 | F6/12 E6/12 D6/24 | E6/48 |
[A.counter]
C5/48 | D5/48 | E5/48 | G5/48 | C5/48 | E5/48 | A5/24 G5/24 | G5/48 |
[A.bass]
C3/24 G3/24 | E3/24 B2/24 | F3/24 C3/24 | G2/24 D3/24 | A2/24 E3/24 | F3/24 C3/24 | D3/24 G2/24 | C3/48 |
[A.chords]
C/48 | Em/48 | F/48 | G/48 | Am/48 | F/48 | G7/48 | C/48 |
`,
    dawn: `
key: C
meter: 36
bpm: 80

[A.lead]
E5/12 G5/12 A5/12 | B5/24 G5/12 | C6/12 G5/12 E5/12 | G5/36 | A5/12 C6/12 E6/12 | D6/24 G5/12 | F5/12 E5/12 D5/12 | C5/36 |
[A.bass]
C3/36 | G2/36 | A2/36 | E3/36 | F3/36 | G3/36 | G2/36 | C3/36 |
[A.chords]
C/36 | G/36 | Am/36 | Em/36 | F/36 | G/36 | G7/36 | C/36 |
`,
    win: `
key: C
meter: 36
bpm: 76

[A.lead]
E5/12 G5/12 A5/12 | B5/24 D6/12 | [E5 G5 C6]/36 |
[A.bass]
F3/36 | G2/36 | C3/36 |
[A.chords]
F/36 | G/36 | C/36 |
`,
  },
  plan: {
    room: { vol: 1.5, form: [
      { s: 'A', lead: [['box', 0, 0.8]], grid: [['harp', 'o.....', 0.3]] },
      { s: 'A', lead: [['box', 0, 0.75]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1.3.5.', 0.35]] },
      { s: 'B', lead: [['clarinet', -12, 0.55]], bass: [['cellos', 0, 0.45]], grid: [['celesta', '1.3.5.', 0.3, 12]] },
    ] },
    sea: { form: [
      { s: 'A', lead: [['flute', 0, 0.65]], bass: [['cellos', 0, 0.5]], grid: [['harp', '123432', 0.4]] },
      { s: 'A', lead: [['violins', 0, 0.55]], bass: [['cellos', 0, 0.5]], grid: [['harp', '135853', 0.4], ['triangle', 'x.....', 0.25]] },
    ] },
    clock: { vol: 1.5, form: [
      { s: 'A', lead: [['celesta', 0, 0.7]], counter: [['bassoon', -12, 0.45]], bass: [['pizz', 0, 0.6]], grid: [['wood', 'x.,.x.,.', 0.45]] },
      { s: 'B', lead: [['oboe', 0, 0.55]], counter: [['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['wood', 'x.,.x.,,', 0.45], ['glock', '1...3...', 0.25, 12]] },
    ] },
    fly: { fresh: true, form: [
      { s: 'A', lead: [['violins', 0, 0.8], ['flute', 0, 0.35]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.65]], grid: [['harp', '12345431', 0.45], ['glock', '1.......', 0.3, 12]] },
    ] },
    dawn: { vol: 1.2, form: [
      { s: 'A', lead: [['oboe', -12, 0.55]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.', 0.35]] },
      { s: 'A', lead: [['horn', -12, 0.55], ['box', 0, 0.4]], bass: [['cellos', 0, 0.5]], grid: [['harp', '135.3.', 0.35], ['celesta', '..1.3.', 0.2, 12]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['box', 0, 0.8], ['violins', 0, 0.45]], bass: [['cellos', 0, 0.5]], grid: [['harp', '135.8.', 0.4]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'room';
    const { x, z, vy } = ball;
    if (vy < -6) return null;
    if (x < -28 && z < -23) return 'dawn';
    if (x < -15 && z < -23) return 'fly';
    if (z < -7.5 || (x < -5 && z < 0)) return 'clock';
    if (z < 6) return 'sea';
    return 'room';
  },
  world: { air: ['wind'], space: 0.45 },
  bridge: { run: 'harp', hold: [['cellos', 0.25]], swell: 'swell' },
  sounds: {
    // 木琴の鍵盤。踏んだ順に音が上がる
    'clack:key': (s, t, v) => s.voice('glass', KEYS[v] || 523, t, 0.7, 0.8),
    'ding:shoe': (s, t) => [392, 494, 587].forEach((f, i) => s.voice('pluck', f, t + i * 0.14, 0.8, 0.9)),
    'ding:crane': (s, t) => [1319, 1568, 2093].forEach((f, i) => s.voice('glass', f, t + i * 0.09, 0.9, 0.6)),
    'ding:bell': (s, t) => { s.voice('glass', 1760, t, 2.2, 0.8); s.voice('glass', 1318, t + 0.25, 2.2, 0.6); },
    goal: (s, t) => [659, 784, 880, 988, 1319].forEach((f, i) => s.voice('box', f, t + i * 0.17, 1.6, 0.9)),
  },
};
