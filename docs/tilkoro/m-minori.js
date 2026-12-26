// ヴィヴァルディ「四季」。旋律は記憶から書いた(未照合)
export default {
  score: {
    // 春 第1楽章
    spring: `
key: E
meter: 48
bpm: 100

[A.lead]
r/42 E5/6 |
G#5/6 G#5/6 G#5/6 F#5/3 E5/3 B5/18 B5/3 A5/3 | G#5/6 G#5/6 G#5/6 F#5/3 E5/3 B5/18 B5/3 A5/3 |
G#5/6 A5/3 B5/3 A5/6 G#5/6 F#5/6 D#5/6 B4/6 E5/6 |
G#5/6 G#5/6 G#5/6 F#5/3 E5/3 B5/18 B5/3 A5/3 | G#5/6 A5/3 B5/3 A5/6 G#5/6 F#5/12 r/12 |
[A.bass]
r/48 |
E3/12 B3/12 E3/12 B3/12 | E3/12 B3/12 E3/12 B3/12 |
E3/12 A3/12 B3/12 B2/12 |
E3/12 B3/12 E3/12 B3/12 | E3/12 A3/12 B3/12 B2/12 |
[A.chords]
E/48 |
E/48 | E/48 |
E/24 B/24 |
E/48 | E/24 B/24 |

[B.lead]
B5/3 C#6/3 B5/3 C#6/3 B5/6 r/6 G#5/3 A5/3 G#5/3 A5/3 G#5/6 r/6 |
E6/3 F#6/3 E6/3 F#6/3 E6/6 r/6 B5/3 B5/3 B5/6 r/12 |
C#6/6 B5/6 A5/6 G#5/6 F#5/12 G#5/12 |
A5/6 G#5/6 F#5/6 E5/6 D#5/12 E5/12 |
[B.counter]
G#5/6 r/6 E5/6 r/6 E5/6 r/6 B4/6 r/6 |
B5/6 r/6 G#5/6 r/6 G#5/6 r/6 E5/6 r/6 |
E5/24 D#5/24 |
C#5/24 B4/24 |
[B.bass]
E3/24 E3/24 | E3/24 E3/24 | A3/24 B3/24 | A3/24 B3/12 E3/12 |
[B.chords]
E/48 | E/48 | A/24 B/24 | A/24 B/12 E/12 |
`,
    // 夏 第3楽章の嵐
    summer: `
key: Gm
meter: 36
bpm: 132

[A.lead]
G5/3 G5/3 G5/3 G5/3 G5/3 G5/3 G5/3 G5/3 G5/3 G5/3 G5/3 G5/3 |
G5/3 F5/3 D#5/3 D5/3 C5/3 A#4/3 A4/3 G4/3 F#4/3 G4/3 A4/3 F#4/3 |
D5/3 D5/3 D5/3 D5/3 D5/3 D5/3 D5/3 D5/3 D5/3 D5/3 D5/3 D5/3 |
D6/3 C6/3 A#5/3 A5/3 G5/3 F5/3 D#5/3 D5/3 C5/3 A#4/3 A4/3 G4/3 |
G4/3 A4/3 A#4/3 C5/3 D5/3 D#5/3 F#5/3 G5/3 A5/3 A#5/3 C6/3 D6/3 |
G5/12 r/6 G5/6 D5/12 |
[A.bass]
G2/6 G2/6 G2/6 G2/6 G2/6 G2/6 | G2/12 G2/12 D3/12 |
D3/6 D3/6 D3/6 D3/6 D3/6 D3/6 | D3/12 D3/12 A2/12 |
G2/12 A#2/12 D3/12 | G2/12 D3/12 G2/12 |
[A.chords]
Gm/36 | Gm/24 D/12 | D/36 | Dm/36 | Gm/24 D7/12 | Gm/36 |
`,
    // 秋 第1楽章
    autumn: `
key: F
meter: 48
bpm: 96

[A.lead]
A5/12 A5/6 A5/6 A5/9 A#5/3 A5/6 G5/6 | F5/12 F5/12 C5/12 r/12 |
A5/12 A5/6 A5/6 A5/9 A#5/3 A5/6 G5/6 | F5/12 F5/12 C5/12 r/12 |
F5/6 G5/6 A5/6 A#5/6 C6/12 F5/12 | A#5/6 A5/6 G5/6 F5/6 G5/24 |
A5/6 G5/3 F5/3 G5/6 E5/6 F5/24 |
[A.bass]
F3/12 C3/12 F3/12 C3/12 | F3/12 A2/12 C3/24 |
F3/12 C3/12 F3/12 C3/12 | F3/12 A2/12 C3/24 |
D3/12 C3/12 A2/12 D3/12 | G2/24 C3/24 | C3/24 F2/24 |
[A.chords]
F/48 | F/24 C/24 | F/48 | F/24 C/24 | Dm/24 F/24 | Gm/24 C/24 | C7/24 F/24 |
`,
    // 冬 第2楽章ラルゴ
    winter: `
key: Eb
meter: 48
bpm: 46

[A.lead]
G5/18 Ab5/6 G5/12 F5/6 Eb5/6 | Bb5/36 Eb5/12 |
C6/12 Bb5/6 Ab5/6 G5/12 F5/6 G5/6 | F5/36 r/12 |
G5/18 Ab5/6 Bb5/12 C6/6 D6/6 | Eb6/24 Bb5/24 |
Ab5/6 G5/6 F5/6 Eb5/6 F5/18 Eb5/6 | Eb5/36 r/12 |
[A.bass]
Eb3/24 Bb2/24 | G2/24 Eb3/24 | Ab2/24 Eb3/24 | Bb2/24 F3/24 |
Eb3/24 G3/24 | C3/24 G2/24 | Ab2/24 Bb2/24 | Eb3/24 Eb2/24 |
[A.chords]
Eb/48 | Eb/48 | Ab/24 Eb/24 | Bb/48 | Eb/48 | Cm/24 Gm/24 | Ab/24 Bb7/24 | Eb/48 |
`,
    win: `
key: E
meter: 48
bpm: 104

[A.lead]
E5/6 G#5/6 G#5/6 G#5/6 F#5/3 E5/3 B5/18 | B5/3 A5/3 G#5/6 A5/3 B5/3 A5/6 [G#5 B5 E6]/24 |
[A.bass]
E3/24 B3/24 | B2/24 E3/24 |
[A.chords]
E/48 | B/24 E/24 |
`,
  },
  plan: {
    spring: {
      loop: 1,
      form: [
        { s: 'A', lead: [['violins', 0, 0.8]], bass: [['cellos', 0, 0.55]], grid: [['harpsichord', 'o.x.5.x.', 0.35]] },
        { s: 'B', lead: [['flute', 0, 0.7], ['violins', 0, 0.35]], counter: [['pizz', 0, 0.6]], bass: [['cellos', 0, 0.5]], grid: [['triangle', 'x.......', 0.3], ['harpsichord', '13531353', 0.3]] },
        { s: 'A', loud: 0.85, lead: [['oboe', 0, 0.7], ['glock', 12, 0.2]], bass: [['pizz', 0, 0.75]], grid: [['harp', '1.3.5.3.', 0.45]] },
      ],
    },
    summer: {
      form: [
        { s: 'A', lead: [['violins', 0, 0.75, 's']], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o.....o.....', 0.5], ['harpsichord', 'x..x..x..', 0.25]] },
        { s: 'A', lead: [['violins', 0, 0.8, 's'], ['oboe', 0, 0.3]], bass: [['cellos', 0, 0.75]], grid: [['timpani', 'r.....|o.o...', 0.55], ['cymbal', 'x.....|......', 0.3], ['horn', 'x--x--', 0.3]] },
        { s: 'A', bars: 3, loud: 0.6, lead: [['cellos', -24, 0.8, 's']], grid: [['drum', 'r.....', 0.35]] },
      ],
    },
    autumn: {
      form: [
        { s: 'A', lead: [['horn', -12, 0.65], ['violins', 0, 0.5]], bass: [['cellos', 0, 0.6]], grid: [['harpsichord', 'o.x.5.x.', 0.35], ['tambourine', '..x...x.', 0.3]] },
        { s: 'A', lead: [['oboe', 0, 0.7], ['bassoon', -24, 0.5]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1352.351', 0.4]] },
      ],
    },
    winter: {
      vol: 1.15,
      form: [
        { s: 'A', lead: [['violins', 0, 0.75]], bass: [['cellos', 0, 0.4]], grid: [['pizz', '1353135313531353', 0.45]] },
        { s: 'A', lead: [['flute', 0, 0.55], ['celesta', 0, 0.35]], bass: [['cellos', 0, 0.35]], grid: [['pizz', '.3.5.3.5.3.5.3.5', 0.45]] },
      ],
    },
    feast: {
      score: 'spring', fresh: true, speed: 1.05,
      form: [{ s: 'A', lead: [['violins', 0, 0.8], ['trumpet', 0, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o...o...', 0.4], ['harpsichord', 'o.x.5.x.', 0.35], ['triangle', 'x...x...', 0.25]] }],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.8], ['trumpet', -12, 0.5], ['glock', 0, 0.25]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o...o...', 0.45]] }] },
  },
  // 肖像の並びに沿って季節が替わる
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'spring';
    if (ball.vy < -6) return null;
    if (ball.z > 52) return 'feast';
    if (ball.x > 50) return 'winter';
    if (ball.z > 22) return 'autumn';
    return ball.x > 16 ? 'summer' : 'spring';
  },
  band: {
    harpsichord: { short: { lo: 36, hi: 96, sec: 1.4, tap: 0.08, parts: [[1, 1, 1.2], [2, 0.8, 1], [3, 0.6, 0.8], [4, 0.5, 0.6], [5, 0.4, 0.45], [6, 0.3, 0.35], [8, 0.2, 0.25]] }, seat: [0.1, 0.4, 0.3], centre: 62 },
  },
  world: { air: ['crickets'], space: 0.45 },
};
