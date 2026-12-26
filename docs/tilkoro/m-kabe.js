// ダウランド「流れよ、わが涙」(冬)、パーセル『アブデラザール』のロンドー(春から秋)、
// イングランド古謡「Early One Morning」(朝)。旋律は記憶で書いた(記憶・未照合)。編曲は自作
export default {
  score: {
    main: `
key: Am
meter: 48
bpm: 76

[A.lead]
A5/24 G5/6 F5/6 E5/12 | r/6 E5/6 G#5/12 A5/6 B5/6 C6/12 | C6/18 B5/6 A5/12 G#5/12 | A5/36 r/12 |
[A.bass]
A2/24 D3/24 | E3/24 A2/24 | F2/24 E2/24 | A2/48 |
[A.chords]
Am/24 Dm/24 | E/24 Am/24 | F/24 E/24 | Am/48 |

[B.lead]
C6/18 C6/6 B5/12 G5/12 | C6/18 D6/6 E6/24 | E6/12 D6/12 C6/12 B5/12 | C6/12 B5/6 A5/6 G#5/24 |
[B.bass]
C3/24 G2/24 | C3/48 | A2/24 G2/24 | F2/24 E2/24 |
[B.chords]
C/24 G/24 | C/48 | Am/24 G/24 | F/24 E/24 |
`,
    rondo: `
key: Dm
meter: 36
bpm: 112

[A.lead]
D5/12 F5/12 A5/12 | D6/18 C#6/6 D6/12 | Bb5/12 G5/12 E6/12 | C#6/12 D6/6 E6/6 A5/12 |
F5/12 D5/12 D6/12 | E5/12 C#5/12 C#6/12 | D5/6 F5/6 E5/6 D5/6 C#5/6 E5/6 | D5/36 |
[A.counter]
F4/36 | A4/36 | G4/24 Bb4/12 | A4/36 | A4/24 F4/12 | G4/24 E4/12 | F4/24 E4/12 | F4/36 |
[A.bass]
D3/12 F3/12 D3/12 | F#3/36 | G3/12 E3/12 G3/12 | A3/24 A2/12 | D3/36 | A2/36 | Bb2/12 G2/12 A2/12 | D3/36 |
[A.chords]
Dm/36 | Dm/36 | Gm/36 | A/36 | Dm/36 | A/36 | Gm/24 A7/12 | Dm/36 |

[B.lead]
A5/12 F5/12 C6/12 | A5/18 G5/6 F5/12 | G5/12 E5/12 Bb5/12 | G5/18 F5/6 E5/12 |
F5/12 G5/12 A5/12 | Bb5/12 A5/12 G5/12 | F5/12 E5/18 D5/6 | E5/36 |
[B.bass]
F3/36 | F3/24 A2/12 | C3/36 | C3/24 E3/12 | D3/36 | G2/36 | A2/36 | A2/36 |
[B.chords]
F/36 | F/36 | C/36 | C7/36 | Dm/36 | Gm/36 | A7/36 | A/36 |
`,
    dawn: `
key: D
meter: 48
bpm: 104

[A.lead]
D5/12 D5/12 D5/12 F#5/12 | A5/12 A5/12 F#5/24 | G5/12 E5/6 G5/6 F#5/12 D5/12 | E5/36 r/12 |
D5/12 D5/12 D5/12 F#5/12 | A5/12 A5/12 F#5/24 | G5/6 F#5/6 E5/6 D5/6 C#5/12 E5/12 | D5/36 r/12 |
[A.bass]
D3/24 A2/24 | D3/24 D3/24 | A2/24 D3/24 | A2/48 | D3/24 A2/24 | D3/24 B2/24 | G2/24 A2/24 | D3/48 |
[A.chords]
D/48 | D/48 | A7/24 D/24 | A/48 | D/48 | D/24 Bm/24 | Em/24 A7/24 | D/48 |

[B.lead]
A5/18 B5/6 A5/12 F#5/12 | G5/18 A5/6 G5/24 | F#5/12 G5/12 A5/12 F#5/12 | E5/36 r/12 |
B5/12 A5/12 G5/12 F#5/12 | E5/12 F#5/12 A5/24 | G5/6 F#5/6 E5/6 D5/6 C#5/12 E5/12 | D5/36 r/12 |
[B.bass]
D3/24 D3/24 | G2/24 G2/24 | D3/24 D3/24 | A2/48 | G2/24 B2/24 | A2/24 F#2/24 | G2/24 A2/24 | D3/48 |
[B.chords]
D/48 | G/48 | D/48 | A/48 | G/24 Bm/24 | A/24 D/24 | Em/24 A7/24 | D/48 |
`,
  },
  band: {
    lute: { short: { lo: 36, hi: 96, sec: 2.2, tap: 0.06, parts: [[1, 1, 1.6], [2, 0.55, 1], [3, 0.3, 0.6], [4, 0.18, 0.4], [5, 0.08, 0.25]] }, seat: [-0.25, 0.5, 0.4], centre: 62 },
  },
  plan: {
    winter: {
      score: 'main', vol: 1.5,
      form: [
        { s: 'A', lead: [['lute', -12, 0.8]], bass: [['lute', 0, 0.6]], grid: [['lute', '..2.3.4...3.2.3.', 0.35]] },
        { s: 'B', lead: [['oboe', -12, 0.45]], bass: [['cellos', 0, 0.4]], grid: [['lute', '1.2.3.4.5.4.3.2.', 0.35]] },
        { s: 'A', lead: [['flute', 0, 0.5]], bass: [['cellos', 0, 0.45]], grid: [['lute', '1.2.3.4.5.4.3.2.', 0.4], ['box', '........x.......', 0.2, 12]] },
      ],
      loop: 1,
    },
    spring: {
      score: 'rondo', fresh: true,
      form: [
        { s: 'A', lead: [['flute', 0, 0.75]], bass: [['pizz', 0, 0.55]], grid: [['harp', '123432', 0.4]] },
        { s: 'B', lead: [['oboe', 0, 0.65]], bass: [['pizz', 0, 0.55]], grid: [['harp', '135135', 0.4]] },
      ],
    },
    summer: {
      score: 'rondo',
      form: [
        { s: 'A', lead: [['violins', 0, 0.75]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123456', 0.4], ['triangle', 'x.....', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.7], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['pizz', '.x.x.x', 0.35], ['timpani', 'o....,', 0.25]], grow: true },
      ],
    },
    autumn: {
      score: 'rondo', fresh: true, speed: 0.92,
      form: [
        { s: 'A', lead: [['horn', -12, 0.7]], counter: [['cellos', -12, 0.5]], bass: [['cellos', -12, 0.45]], grid: [['lute', '1.2.3.', 0.45], ['wood', 'x.x,x,', 0.3]] },
        { s: 'B', lead: [['horn', -12, 0.65]], bass: [['cellos', 0, 0.55]], grid: [['lute', '123456', 0.45], ['wood', 'x.x,x,', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.75], ['clarinet', -12, 0.35]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['harp', '123456', 0.45], ['timpani', 'o.....', 0.3]], grow: true },
      ],
    },
    morning: {
      score: 'dawn', fresh: true,
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.7]], bass: [['pizz', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.45]] },
        { s: 'B', lead: [['flute', 0, 0.7], ['violins', -12, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '12345432', 0.45], ['celesta', '....x...', 0.2, 12]] },
      ],
    },
    win: {
      score: 'dawn', fresh: true, last: true,
      form: [{ s: 'B', lead: [['violins', 0, 0.85], ['flute', 12, 0.3], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['harp', '12345654', 0.5], ['timpani', 'o...o...', 0.3], ['glock', 'x.......', 0.25, 12]] }],
    },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'winter';
    if (ball.vy < -6) return null;
    if (ball.x >= 70) return 'morning';
    if (ball.x >= 44) return 'autumn';
    if (ball.x >= 31) return 'summer';
    return ball.x >= 17 ? 'spring' : 'winter';
  },
  sounds: {
    goal: (s, t) => [587, 740, 880, 1175].forEach((f, i) => s.voice('harp', f, t + i * 0.13, 1.6, 1)),
    ding: (s, t) => s.voice('box', 1175, t, 1.2, 0.8),
    strike: (s, t) => { s.burst(t, 0.09, 0.45, 500); s.tone(150, t, 0.16, 0.35, 'sine', 70); },
  },
  world: { air: ['wind', 'birds'], space: 0.4 },
  bridge: { run: 'harp', hold: [['violins', 0.18]], roll: 'timpani', swell: 'swell' },
};
