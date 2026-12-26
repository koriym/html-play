// 青いタイルの町の曲。D. スカルラッティ(1757 没)の K.380 と K.159。旋律は記憶からの書き起こしで、楽譜とは照合していない
export default {
  score: {
    // K.380 ホ長調。角笛の合図を思わせる行進
    tile: `
key: E
meter: 36
bpm: 80

[A.lead]
B4/12 E5/9 F#5/3 E5/12 | E5/9 D#5/3 E5/12 r/12 | B4/12 F#5/9 G#5/3 F#5/12 | F#5/9 E5/3 F#5/12 r/12 |
G#5/6 A5/6 B5/12 G#5/12 | A5/6 G#5/6 F#5/12 E5/12 | D#5/6 E5/6 F#5/6 G#5/6 A5/6 F#5/6 | E5/24 r/12 |
[A.counter]
G#4/36 | G#4/24 r/12 | A4/36 | A4/24 r/12 | E5/24 E5/12 | C#5/24 C#5/12 | B4/24 D#5/12 | G#4/24 r/12 |
[A.bass]
E3/12 B2/12 E3/12 | E3/12 B2/12 E2/12 | B2/12 F#3/12 B2/12 | B2/12 F#3/12 B2/12 | E3/12 G#3/12 E3/12 | A2/12 B2/12 C#3/12 | B2/12 A2/12 B2/12 | E3/12 B2/12 E2/12 |
[A.chords]
E/36 | E/36 | B7/36 | B7/36 | E/36 | A/12 B/12 C#m/12 | B7/36 | E/36 |

[B.lead]
B4/9 B4/3 B4/12 E5/12 | B4/9 B4/3 B4/12 G#5/12 | F#5/6 G#5/6 A5/6 G#5/6 F#5/6 E5/6 | D#5/12 B4/12 r/12 |
C#5/9 C#5/3 C#5/12 F#5/12 | C#5/9 C#5/3 C#5/12 A5/12 | G#5/6 A5/6 B5/6 A5/6 G#5/6 F#5/6 | E5/24 r/12 |
[B.counter]
G#4/24 G#4/12 | G#4/24 E5/12 | D#5/24 A4/12 | F#4/24 r/12 | A4/24 A4/12 | A4/24 C#5/12 | E5/24 D#5/12 | G#4/24 r/12 |
[B.bass]
E3/36 | E3/36 | B2/36 | B2/12 F#3/12 B2/12 | F#3/36 | F#3/36 | B2/36 | E3/12 B2/12 E2/12 |
[B.chords]
E/36 | E/36 | B7/36 | B/36 | F#m/36 | F#m/36 | B7/36 | E/36 |
`,
    // K.159 ハ長調。狩りの角笛のように駆ける 6/8
    town: `
key: C
meter: 36
bpm8: 288

[A.lead]
C5/6 E5/6 G5/6 C6/12 G5/6 | E5/12 G5/6 E5/12 C5/6 | D5/6 D5/6 D5/6 F5/6 E5/6 D5/6 | E5/18 G4/18 |
C5/6 E5/6 G5/6 C6/12 G5/6 | A5/12 F5/6 G5/12 E5/6 | F5/6 E5/6 D5/6 G5/6 D5/6 B4/6 | C5/24 r/12 |
[A.counter]
E4/18 G4/18 | G4/36 | B4/36 | C5/36 | E4/18 G4/18 | C5/18 C5/18 | A4/18 G4/18 | E4/24 r/12 |
[A.bass]
C3/18 G3/18 | C3/18 G3/18 | G2/18 D3/18 | C3/18 G2/18 | C3/18 E3/18 | F3/18 C3/18 | F3/18 G3/18 | C3/18 C2/18 |
[A.chords]
C/36 | C/36 | G7/36 | C/36 | C/36 | F/18 C/18 | Dm/18 G7/18 | C/36 |

[B.lead]
G5/12 G5/6 G5/6 A5/6 B5/6 | C6/12 G5/6 E5/18 | F5/12 F5/6 F5/6 G5/6 A5/6 | G5/12 E5/6 C5/18 |
D5/6 E5/6 F#5/6 G5/12 D5/6 | E5/6 F#5/6 G5/6 A5/12 F#5/6 | G5/6 D5/6 B4/6 G4/6 B4/6 D5/6 | G5/18 r/18 |
[B.counter]
D5/36 | E5/18 C5/18 | A4/36 | C5/18 G4/18 | B4/36 | C5/36 | B4/36 | B4/18 r/18 |
[B.bass]
G2/18 D3/18 | C3/18 G3/18 | F3/18 C3/18 | C3/18 E3/18 | G2/18 B2/18 | C3/18 D3/18 | G2/18 D3/18 | G3/18 G2/18 |
[B.chords]
G/36 | C/36 | F/36 | C/36 | G/36 | C/18 D7/18 | G/36 | G7/36 |
`,
  },
  band: {
    harpsichord: { short: { lo: 36, hi: 96, sec: 1.4, tap: 0.08, parts: [[1, 1, 1.2], [2, 0.8, 1], [3, 0.6, 0.8], [4, 0.5, 0.6], [5, 0.4, 0.45], [6, 0.3, 0.35], [8, 0.2, 0.25]] }, seat: [0.1, 0.4, 0.3], centre: 62 },
    guitar: { short: { lo: 40, hi: 88, sec: 1.8, tap: 0.1, parts: [[1, 1, 1.5], [2, 0.55, 0.9], [3, 0.35, 0.6], [4, 0.2, 0.4], [5, 0.1, 0.25]] }, seat: [-0.25, 0.5, 0.3], centre: 60 },
  },
  plan: {
    // 朝の工房と、絵の中の海
    main: {
      score: 'tile', speed: 1, vol: 0.9,
      form: [
        { s: 'A', lead: [['harpsichord', 0, 0.85]], bass: [['harpsichord', 0, 0.5]] },
        { s: 'B', lead: [['harpsichord', 0, 0.85]], counter: [['harp', 0, 0.3]], bass: [['pizz', 0, 0.55]] },
        { s: 'A', lead: [['flute', 0, 0.7], ['harpsichord', 0, 0.35]], counter: [['violins', 0, 0.25]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135', 0.3]] },
        { s: 'B', lead: [['horn', -12, 0.6], ['harpsichord', 0, 0.4]], bass: [['cellos', 0, 0.5]], grid: [['triangle', 'x..', 0.3]] },
      ],
    },
    // 昼の路地と電車
    town: {
      score: 'town', speed: 1, vol: 0.9,
      form: [
        { s: 'A', lead: [['guitar', 0, 0.9]], bass: [['pizz', 0, 0.6]], grid: [['guitar', '.,,x,,', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.55, 's'], ['guitar', 0, 0.5]], counter: [['clarinet', 0, 0.2]], bass: [['cellos', 0, 0.45, 's']], grid: [['tambourine', 'x.,x.,', 0.35]] },
        { s: 'B', lead: [['clarinet', 0, 0.65]], counter: [['guitar', 0, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['guitar', 'o,,f,,', 0.35]] },
        { s: 'B', lead: [['horn', -12, 0.65], ['violins', 0, 0.35]], bass: [['cellos', 0, 0.5]], grid: [['tambourine', 'x,,x,,', 0.3]] },
      ],
    },
    // 庭の噴水: 絵の中の曲を、水の粒のような音で
    garden: {
      score: 'tile', speed: 1.08, vol: 0.85,
      form: [
        { s: 'B', lead: [['celesta', 0, 0.55], ['guitar', 0, 0.45]], bass: [['pizz', 0, 0.45]], grid: [['harp', '1.2.3.', 0.35]] },
        { s: 'A', lead: [['oboe', 0, 0.55]], counter: [['flute', 0, 0.25]], bass: [['cellos', 0, 0.4]], grid: [['harp', '135', 0.4]] },
      ],
    },
    // 夕方の丘: ゆっくり、弦と角笛
    dusk: {
      score: 'tile', speed: 0.82, vol: 1,
      form: [
        { s: 'A', lead: [['violins', 0, 0.7], ['harpsichord', 0, 0.35]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135', 0.4]] },
        { s: 'B', lead: [['horn', -12, 0.7], ['violins', 0, 0.4]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135', 0.4]], grow: true },
      ],
    },
    win: { score: 'tile', fresh: true, last: true, speed: 0.9, form: [{ s: 'B', from: 4, bars: 4, lead: [['horn', -12, 0.75], ['violins', 0, 0.6], ['glock', 12, 0.25]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135', 0.5]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.x > 104) return 'dusk';
    if (ball.x > 72) return 'garden';
    return ball.x > 34 ? 'town' : 'main';
  },
  sounds: {
    clack: (s, t) => { s.tone(1250, t, 0.09, 0.22, 'triangle', 900); s.burst(t, 0.05, 0.25, 3000); },
    ding: (s, t) => [1568, 1568].forEach((f, i) => s.voice('glass', f, t + i * 0.18, 0.9, 0.7)),
    goal: (s, t) => [659, 831, 988, 1319].forEach((f, i) => s.voice('harp', f, t + i * 0.14, 1.6, 0.9)),
  },
  world: { air: ['wind', 'birds'], space: 0.3 },
};
