// 影の劇場の曲。5 曲とも自作（影絵の宵、影の橋、月の舟と竜、明け方の道、色の部屋）
const yoi = `
key: Am
meter: 48
bpm: 84

[A.lead]
E5/24 A5/12 G5/12 | E5/36 D5/12 | C5/12 D5/12 E5/12 G5/12 | E5/48 |
A5/24 C6/12 A5/12 | G5/36 E5/12 | D5/12 E5/12 G5/12 D5/12 | E5/36 r/12 |
[A.counter]
C5/48 | B4/48 | A4/48 | B4/48 |
E5/48 | D5/48 | B4/48 | C5/48 |
[A.bass]
A2/24 E3/24 | E2/24 B2/24 | F2/24 C3/24 | E2/24 B2/24 |
A2/24 E3/24 | C3/24 G2/24 | G2/24 D3/24 | A2/48 |
[A.chords]
Am/48 | Em/48 | Fmaj7/48 | Em/48 |
Am/48 | C/48 | G/48 | Am/48 |

[B.lead]
C6/12 B5/12 A5/24 | B5/12 A5/12 E5/24 | F5/12 G5/12 A5/12 C6/12 | B5/48 |
C6/12 D6/12 E6/24 | D6/12 C6/12 A5/24 | G5/12 A5/12 B5/12 G5/12 | A5/48 |
[B.counter]
A4/48 | G4/48 | A4/48 | G4/24 G#4/24 |
A4/48 | A4/48 | B4/48 | C5/48 |
[B.bass]
F2/24 C3/24 | C3/24 E3/24 | D3/24 A2/24 | E2/48 |
A2/24 E3/24 | F2/24 C3/24 | G2/24 D3/24 | A2/48 |
[B.chords]
F/48 | C/48 | Dm7/48 | E7/48 |
Am/48 | F/48 | G/48 | Am/48 |
`;
const hashi = `
key: Dm
meter: 48
bpm: 96

[A.lead]
D5/6 F5/6 A5/12 r/12 A5/12 | G5/6 F5/6 E5/12 r/24 | C5/6 E5/6 G5/12 r/12 G5/12 | F5/6 E5/6 D5/12 r/24 |
D5/6 F5/6 A5/12 D6/12 C6/12 | A#5/6 A5/6 G5/12 r/24 | A5/12 G5/12 E5/12 C#5/12 | D5/24 r/24 |
[A.counter]
F4/48 | E4/48 | E4/48 | F4/48 |
F4/48 | G4/48 | E4/48 | F4/48 |
[A.bass]
D3/12 r/12 A2/12 r/12 | C3/12 r/12 G2/12 r/12 | C3/12 r/12 G2/12 r/12 | D3/12 r/12 A2/12 r/12 |
D3/12 r/12 A2/12 r/12 | G2/12 r/12 D3/12 r/12 | A2/12 r/12 E3/12 r/12 | D3/12 r/12 D2/24 |
[A.chords]
Dm/48 | C/48 | C/48 | Dm/48 |
Dm/48 | Gm/48 | A7/48 | Dm/48 |
`;
const tsuki = `
key: G
meter: 36
bpm: 90

[A.lead]
B4/24 D5/12 | G5/36 | F#5/24 E5/12 | D5/36 |
E5/24 G5/12 | B5/24 A5/12 | G5/12 E5/12 F#5/12 | D5/36 |
[A.counter]
G4/36 | B4/36 | A4/36 | F#4/36 |
G4/36 | D5/36 | C5/36 | A4/36 |
[A.bass]
G2/36 | E3/36 | C3/36 | D3/36 |
C3/36 | G2/36 | A2/36 | D3/36 |
[A.chords]
G/36 | Em/36 | C/36 | D/36 |
C/36 | G/36 | Am7/36 | D7/36 |

[B.lead]
E5/36 | B4/12 E5/12 G5/12 | F#5/36 | A5/36 |
G5/24 F#5/12 | E5/24 D5/12 | C5/12 E5/12 A5/12 | F#5/36 |
[B.counter]
G4/36 | G4/36 | A4/36 | D5/36 |
B4/36 | G4/36 | E4/36 | A4/36 |
[B.bass]
E2/36 | E3/36 | D3/36 | F#2/36 |
G2/36 | C3/36 | A2/36 | D3/36 |
[B.chords]
Em/36 | Em/36 | D/36 | D/36 |
G/36 | C/36 | Am/36 | D7/36 |
`;
const ake = `
key: F
meter: 48
bpm: 100

[A.lead]
C5/12 F5/12 A5/24 | G5/12 F5/12 C5/24 | D5/12 F5/12 A#5/12 A5/12 | G5/48 |
A5/12 C6/12 D6/24 | C6/12 A5/12 F5/24 | G5/12 A5/12 A#5/12 E5/12 | F5/48 |
[A.counter]
A4/48 | A4/48 | A#4/48 | C5/48 |
C5/48 | C5/48 | A#4/48 | A4/48 |
[A.bass]
F2/24 C3/24 | F2/24 A2/24 | A#2/24 F3/24 | C3/24 G2/24 |
F2/24 C3/24 | D3/24 A2/24 | G2/24 C3/24 | F2/48 |
[A.chords]
F/48 | F/48 | Bb/48 | C/48 |
F/48 | Dm/48 | Gm7/24 C7/24 | F/48 |
`;
const iro = `
key: C
meter: 48
bpm: 112

[A.lead]
G5/6 C6/6 E6/12 G6/24 | F6/6 E6/6 D6/12 A5/24 | B5/6 D6/6 G6/12 F6/12 D6/12 | E6/48 |
G5/6 C6/6 E6/12 G6/24 | A6/6 G6/6 F6/12 A6/24 | G6/12 E6/12 D6/12 B5/12 | C6/48 |
[A.counter]
E5/48 | F5/48 | D5/48 | G5/48 |
E5/48 | A5/48 | G5/24 F5/24 | E5/48 |
[A.bass]
C3/24 G3/24 | F2/24 C3/24 | G2/24 D3/24 | C3/24 G2/24 |
C3/24 G3/24 | F2/24 C3/24 | G2/24 G3/24 | C3/48 |
[A.chords]
C/48 | F/48 | G/48 | C/48 |
C/48 | F/48 | G7/48 | C/48 |
`;

export default {
  score: { main: yoi, hashi, tsuki, ake, win: iro },
  band: {
    koto: { short: { lo: 48, hi: 96, sec: 2, tap: 0.12, parts: [[1, 1, 1.6], [2, 0.7, 1], [3, 0.5, 0.7], [4, 0.35, 0.5], [5, 0.25, 0.35], [7, 0.12, 0.2]] }, seat: [-0.3, 0.55, 0.4], centre: 67 },
    xylophone: { short: { lo: 60, hi: 108, sec: 0.6, tap: 0.15, parts: [[1, 1, 0.45], [3, 0.35, 0.15], [6.2, 0.12, 0.06]] }, seat: [0.25, 0.4, 0.3], centre: 79 },
    accordion: { long: { lo: 43, hi: 88, sec: 3, voices: 3, spread: 14, vib: 2, attack: 0.04, amp: (k) => (k % 2 ? 1 : 0.6) / k ** 0.9 }, seat: [0.2, 0.3, 0.3], centre: 64 },
    pad: { long: { lo: 40, hi: 84, sec: 4, voices: 6, spread: 20, vib: 3, attack: 0.5, amp: (k, f) => 1 / k / (1 + (f / 1800) ** 2) }, seat: [0, 0.4, 0.55], centre: 62 },
  },
  plan: {
    main: {
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.45]] },
        { s: 'B', lead: [['flute', 0, 0.8]], counter: [['violins', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345432', 0.4]] },
        { s: 'A', lead: [['oboe', 0, 0.7], ['celesta', 12, 0.3]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['pizz', '.x.x', 0.35]] },
        { s: 'B', lead: [['violins', 0, 0.75]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.45], ['triangle', 'x.......', 0.4]] },
      ],
    },
    hashi: {
      score: 'hashi', vol: 1.7,
      form: [
        { s: 'A', lead: [['xylophone', 0, 0.7]], bass: [['pizz', 0, 0.8]], grid: [['wood', 'x...,.,.', 0.45]] },
        { s: 'A', lead: [['bassoon', -24, 0.75], ['box', 12, 0.3]], counter: [['violins', 0, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['wood', 'x.,.x.,.', 0.45], ['triangle', '......x.', 0.5]] },
        { s: 'A', lead: [['clarinet', 0, 0.7]], counter: [['accordion', 0, 0.35]], bass: [['cellos', 0, 0.6, 's']], grid: [['harp', '1.5.3.5.', 0.4]] },
      ],
    },
    tsuki: {
      score: 'tsuki',
      form: [
        { s: 'A', lead: [['flute', 0, 0.75]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135531', 0.45]] },
        { s: 'B', lead: [['cellos', -24, 0.8]], counter: [['pad', 0, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['celesta', '.xx', 0.25]] },
        { s: 'A', lead: [['violins', 0, 0.75]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['harp', '135531', 0.45], ['glock', 'x..', 0.2]] },
        { s: 'B', lead: [['oboe', 0, 0.7]], counter: [['violins', 0, 0.4]], bass: [['cellos', 0, 0.65]], grid: [['harp', '135531', 0.4]], lift: true },
      ],
    },
    ake: {
      score: 'ake',
      form: [
        { s: 'A', lead: [['horn', -12, 0.7]], counter: [['violins', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.4]] },
        { s: 'A', lead: [['violins', 0, 0.8], ['flute', 0, 0.35]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345678', 0.4], ['triangle', 'x...x...', 0.4]], grow: true },
      ],
    },
    win: { score: 'win', fresh: true, last: true, form: [
      { s: 'A', lead: [['violins', -12, 0.75], ['glock', 0, 0.4]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.45], ['sleigh', 'x.,.x.,.', 0.35], ['timpani', 'o...f...', 0.4]] },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.x > 31.5 && ball.y > 7.5 && ball.z < 24) return 'ake';
    if (ball.z > 24.6) return 'tsuki';
    return ball.z > 14 ? 'hashi' : 'main';
  },
  world: { air: ['wind', 'crickets'], space: 0.45 },
  bridge: { run: 'harp', hold: [['pad', 0.2]], roll: 'timpani', swell: 'swell' },
  sounds: {
    ding: (s, t) => { for (let i = 0; i < 3; i++) s.voice('glass', 1568 + i * 196, t + i * 0.09, 1.1, 0.5); },
    tick: (s, t) => { for (let i = 0; i < 5; i++) s.voice('glass', i % 2 ? 2349 : 2093, t + i * 0.11, 0.4, 0.3); },
    'hit:fox': (s, t, v) => s.voice('koto', 330, t, 0.5, Math.min(v / 8, 1) * 0.6),
    check: (s, t) => [784, 988, 1175].forEach((f, i) => s.voice('koto', f, t + i * 0.08, 0.9, 0.7)),
  },
};
