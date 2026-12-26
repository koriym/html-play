// 「金の羽根をひろったら」の曲。グリンカ(1804-1857)「ルスランとリュドミラ」序曲の2つの主題と、
// ムソルグスキー(1839-1881)「展覧会の絵」の「鶏の足の上の小屋」。旋律は記憶で書いたもの(記憶・未照合)。編曲は自作
const run = `
key: D
meter: 48
bpm: 116

[A.lead]
D5/6 E5/6 F#5/6 G5/6 A5/24 | F#5/12 D5/12 A5/24 | B5/6 A5/6 G5/6 F#5/6 E5/12 G5/12 | F#5/12 E5/12 D5/12 r/12 |
D5/6 E5/6 F#5/6 G5/6 A5/24 | B5/12 C#6/12 D6/24 | C#6/6 B5/6 A5/6 G#5/6 A5/12 E5/12 | A5/36 r/12 |
[A.bass]
D3/24 A2/24 | D3/24 F#3/24 | G3/24 A3/24 | D3/24 A2/24 |
D3/24 F#3/24 | G3/24 D3/24 | E3/24 E2/24 | A2/24 A3/24 |
[A.chords]
D/48 | D/48 | G/24 A/24 | D/48 |
D/48 | G/24 D/24 | E7/48 | A7/48 |

[B.lead]
F#5/24 E5/12 D5/12 | A4/36 B4/12 | C#5/12 D5/12 E5/12 F#5/12 | E5/36 r/12 |
G5/24 F#5/12 E5/12 | D5/36 E5/12 | F#5/12 E5/12 D5/12 C#5/12 | D5/36 r/12 |
[B.bass]
D3/24 A3/24 | F#3/24 D3/24 | A2/24 E3/24 | A2/24 A3/24 |
G2/24 D3/24 | B2/24 F#3/24 | A2/24 A3/24 | D3/24 D2/24 |
[B.chords]
D/48 | D/48 | A/48 | A7/48 |
G/48 | Bm/48 | A7/48 | D/48 |
`;
const night = `
key: D
meter: 48
bpm: 76

[N.lead]
F#4/24 E4/12 D4/12 | A3/36 B3/12 | C#4/12 D4/12 E4/12 F#4/12 | E4/48 |
G4/24 F#4/12 E4/12 | D4/36 E4/12 | F#4/12 E4/12 D4/12 C#4/12 | D4/48 |
[N.bass]
D2/48 | B1/48 | A1/48 | A2/48 |
G2/48 | B1/48 | A1/48 | D2/48 |
[N.chords]
D/48 | Bm/48 | A/48 | A7/48 |
G/48 | Bm/48 | A7/48 | D/48 |
`;
const hut = `
key: Cm
meter: 48
bpm: 104

[H.lead]
C4/12 r/12 C4/12 r/12 | C4/6 D4/6 Eb4/6 F4/6 G4/12 r/12 | Ab4/12 G4/12 F4/12 Eb4/12 | D4/12 G3/12 r/24 |
C5/12 C5/12 Bb4/12 C5/12 | Eb5/12 D5/12 C5/12 Bb4/12 | C5/12 G4/12 Ab4/12 F4/12 | G4/24 C4/12 r/12 |
[H.bass]
C2/12 G2/12 C2/12 G2/12 | C2/12 G2/12 Eb2/12 G2/12 | F2/12 C3/12 F2/12 C3/12 | G2/12 D3/12 G2/24 |
C2/12 G2/12 C2/12 G2/12 | Eb2/12 Bb2/12 Eb2/12 Bb2/12 | F2/12 C3/12 F2/12 C3/12 | G2/12 D3/12 C2/24 |
[H.chords]
Cm/48 | Cm/48 | Fm/48 | G7/48 |
Cm/48 | Eb/48 | Fm/48 | G7/24 Cm/24 |
`;
export default {
  score: {
    main: run, night, hut,
    wolf: run.replace('bpm: 116', 'bpm: 132'),
    sea: night.replace('bpm: 76', 'bpm: 88'),
    town: run.replace('bpm: 116', 'bpm: 104'),
    win: `
key: D
meter: 48
bpm: 108

[A.lead]
D5/6 E5/6 F#5/6 G5/6 A5/24 | B5/12 C#6/12 D6/24 | F#6/24 E6/12 C#6/12 | D6/48 | [D5 F#5 A5 D6]/48 |
[A.bass]
D3/24 A2/24 | G2/24 D3/24 | A2/24 A3/24 | D3/48 | D2/48 |
[A.chords]
D/48 | G/24 D/24 | A7/48 | D/48 | D/48 |
`,
  },
  plan: {
    main: {
      loop: 1,
      form: [
        { s: 'A', bars: 4, lead: [['clarinet', 0, 0.8]], grid: [['harp', '1.3.5.3.', 0.45]] },
        { s: 'A', lead: [['flute', 0, 0.75], ['clarinet', -12, 0.4]], bass: [['pizz', 0, 0.75]], grid: [['harp', '1.3.5.3.', 0.4], ['triangle', '......x.', 0.4]] },
        { s: 'B', lead: [['violins', 0, 0.75]], bass: [['cellos', 0, 0.6]], grid: [['pizz', '.x.x.x.x', 0.35], ['horn', 'x---,---', 0.3]] },
      ],
    },
    night: {
      form: [
        { s: 'N', lead: [['cellos', -12, 0.8]], grid: [['celesta', '..3...5.', 0.45, 12], ['harp', '1.......', 0.4]] },
        { s: 'N', lead: [['clarinet', 0, 0.7]], bass: [['cellos', 0, 0.5]], grid: [['celesta', '1.5.3.5.', 0.35, 12]], loud: 0.9 },
      ],
    },
    hut: {
      form: [
        { s: 'H', lead: [['bassoon', -12, 0.9]], bass: [['pizz', 0, 0.8]], grid: [['wood', 'x...,.,.', 0.45]] },
        { s: 'H', lead: [['clarinet', 0, 0.7], ['bassoon', -12, 0.6]], bass: [['pizz', 0, 0.8]], grid: [['pizz', '.x.x.x.x', 0.4], ['tambourine', '....x...', 0.35], ['timpani', 'o.......', 0.45]] },
      ],
    },
    wolf: {
      form: [
        { s: 'A', lead: [['violins', 0, 0.85]], bass: [['cellos', 0, 0.75]], grid: [['horn', '.x.x.x.x', 0.3], ['timpani', 'o...f...', 0.55]] },
        { s: 'B', lead: [['violins', 0, 0.8], ['flute', 12, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['horn', 'x-------', 0.35], ['triangle', 'x...x...', 0.4]], lift: true },
      ],
    },
    sea: {
      form: [
        { s: 'N', lead: [['violins', 12, 0.65], ['oboe', 12, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345432', 0.5]] },
        { s: 'N', lead: [['horn', 0, 0.6], ['flute', 12, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '13535353', 0.45]] },
      ],
    },
    town: {
      form: [
        { s: 'B', lead: [['oboe', 0, 0.75]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.45], ['glock', '....5...', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.75], ['glock', 12, 0.25]], bass: [['cellos', 0, 0.7]], grid: [['horn', ',---,---', 0.35], ['triangle', 'x.......', 0.4]] },
      ],
    },
    win: {
      fresh: true, last: true,
      form: [{ s: 'A', lead: [['violins', 0, 0.85], ['trumpet', -12, 0.5], ['glock', 0, 0.35]], bass: [['cellos', 0, 0.75]], grid: [['harp', '12345678', 0.45], ['horn', 'x-------', 0.4], ['timpani', 'o.......', 0.6], ['cymbal', 'x.......|........|........|x.......|........', 0.35]] }],
    },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    const x = ball.x;
    return x < 12 ? 'main' : x < 28 ? 'night' : x < 56 ? 'hut' : x < 104 ? 'wolf' : x < 130 ? 'sea' : 'town';
  },
  world: { air: ['birds', 'wind'], space: 0.35 },
};
