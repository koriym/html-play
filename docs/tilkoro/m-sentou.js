// 「川をさかのぼる大波」の曲。民謡「茉莉花」と、チャイコフスキー(1840-1893)「白鳥の湖」の情景。波を待つ所は琵琶曲「十面埋伏」ふうの打ち方。
// 旋律は記憶から書いたもの(譜面とは未照合)。
export default {
  score: {
    moli: `
key: C
meter: 48
bpm: 76

[A.lead]
E5/12 E5/6 G5/6 A5/6 C6/6 C6/6 A5/6 | G5/12 G5/6 A5/6 G5/24 | E5/12 E5/6 G5/6 A5/6 C6/6 C6/6 A5/6 | G5/12 G5/6 A5/6 G5/24 |
[A.bass]
C3/24 G3/24 | C3/24 G3/24 | A2/24 E3/24 | C3/24 G3/24 |
[A.chords]
C/48 | C/48 | Am/48 | C/48 |

[B.lead]
G5/12 G5/12 G5/12 E5/6 G5/6 | A5/12 A5/12 G5/24 | E5/12 D5/6 E5/6 G5/6 E5/6 D5/12 | C5/12 C5/6 D5/6 C5/24 |
[B.bass]
C3/24 E3/24 | F3/24 C3/24 | A2/24 G2/24 | C3/24 G2/24 |
[B.chords]
C/48 | F/24 C/24 | Am/24 G/24 | C/48 |

[C.lead]
E5/12 D5/6 C5/6 E5/18 D5/6 | E5/12 G5/6 A5/6 C6/12 G5/12 | D5/12 E5/6 G5/6 D5/6 E5/6 C5/6 A4/6 | G4/24 A4/12 C5/12 |
[C.bass]
A2/24 E3/24 | C3/24 G3/24 | G2/24 D3/24 | C3/24 F2/24 |
[C.chords]
Am/48 | C/48 | G/48 | C/24 F/24 |

[D.lead]
D5/18 E5/6 C5/6 D5/6 C5/6 A4/6 | G4/48 |
[D.bass]
G2/24 D3/24 | C3/48 |
[D.chords]
G/48 | C/48 |
`,
    ambush: `
key: Am
meter: 48
bpm: 112

[A.lead]
A4/3 A4/3 A4/3 A4/3 A4/6 E4/6 A4/3 A4/3 A4/3 A4/3 A4/12 | A4/3 A4/3 A4/3 A4/3 C5/6 A4/6 D5/3 D5/3 D5/3 D5/3 E5/12 |
[A.bass]
A2/24 A2/24 | A2/24 E2/24 |
[A.chords]
Am/48 | Am/48 |

[B.lead]
E5/6 E5/3 E5/3 D5/6 E5/6 G5/6 E5/6 D5/6 C5/6 | D5/6 D5/3 D5/3 C5/6 D5/6 E5/24 |
[B.bass]
A2/24 C3/24 | G2/24 E2/24 |
[B.chords]
Am/24 C/24 | G/24 Em/24 |
`,
    swan: `
key: Bm
meter: 48
bpm: 108

[A.lead]
F#5/24 B4/6 C#5/6 D5/6 E5/6 | F#5/18 D5/6 F#5/18 D5/6 | F#5/18 B4/6 D5/6 B4/6 G4/6 D5/6 | B4/36 r/12 |
[A.bass]
B2/48 | B2/48 | G2/48 | B2/24 F#2/24 |
[A.chords]
Bm/48 | Bm/48 | G/48 | Bm/48 |

[B.lead]
F#5/24 B4/6 C#5/6 D5/6 E5/6 | F#5/18 D5/6 F#5/18 D5/6 | G5/18 F#5/6 E5/6 D5/6 C#5/6 B4/6 | B5/48 |
[B.bass]
B2/48 | B2/48 | E2/24 F#2/24 | B2/48 |
[B.chords]
Bm/48 | Bm/48 | Em/24 F#/24 | Bm/48 |
`,
    win: `
key: C
meter: 48
bpm: 66

[A.lead]
E5/12 E5/6 G5/6 A5/6 C6/6 C6/6 A5/6 | G5/12 G5/6 A5/6 G5/24 | [E5 C6]/48 |
[A.chords]
C/48 | C/48 | Cadd9/48 |
`,
  },
  plan: {
    // 午後の町。笛と箏
    town: {
      score: 'moli', vol: 1.45,
      form: [
        { s: 'A', lead: [['dizi', 0, 0.8]], grid: [['guzheng', '1.3.5.3.', 0.4]] },
        { s: 'B', lead: [['dizi', 0, 0.75]], bass: [['pizz', 0, 0.6]], grid: [['guzheng', '13581358', 0.35]] },
        { s: 'C', lead: [['guzheng', 0, 0.9]], bass: [['cellos', 0, 0.35]] },
        { s: 'D', lead: [['dizi', 0, 0.8]], bass: [['cellos', 0, 0.4]], grid: [['guzheng', '1358....', 0.4]] },
      ],
    },
    // 夕方の絹の庭。琵琶が刻む
    silk: {
      score: 'moli', speed: 1.16, vol: 1.35,
      form: [
        { s: 'A', lead: [['pipa', 0, 0.8, 't']], bass: [['pizz', 0, 0.7]], grid: [['wood', 'x...x.x.', 0.4]] },
        { s: 'B', lead: [['dizi', 0, 0.7], ['pipa', -12, 0.5]], bass: [['pizz', 0, 0.7]], grid: [['wood', 'x...x.x.', 0.4], ['guzheng', '.3.5.3.5', 0.35]] },
        { s: 'C', lead: [['violins', 0, 0.55]], bass: [['cellos', 0, 0.5]], grid: [['guzheng', '13531353', 0.4]] },
        { s: 'D', lead: [['dizi', 0, 0.75]], bass: [['cellos', 0, 0.5]], grid: [['guzheng', '1.3.5.8.', 0.4]] },
      ],
    },
    // 堤。琵琶の連打と太鼓がだんだん迫る
    ambush: { vol: 1.5,
      form: [
        { s: 'A', lead: [['pipa', 0, 0.75]], grid: [['wadaiko', 'x.......', 0.4]] },
        { s: 'A', lead: [['pipa', 0, 0.85]], bass: [['cellos', 0, 0.55, 't']], grid: [['wadaiko', 'x...x...', 0.5]] },
        { s: 'B', lead: [['pipa', 0, 0.85], ['dizi', 12, 0.3]], bass: [['cellos', 0, 0.65, 't']], grid: [['wadaiko', 'x..xx.x.', 0.55]] },
        { s: 'B', grow: true, lead: [['pipa', 0, 0.9], ['violins', 0, 0.5, 't']], bass: [['cellos', -12, 0.6]], grid: [['wadaiko', 'x.xxx.xx', 0.6], ['timpani', 'r', 0.3]] },
      ],
    },
    // 波の背。白鳥の湖の情景
    ride: {
      score: 'swan', fresh: true,
      form: [
        { s: 'A', lead: [['oboe', 0, 0.85]], bass: [['cellos', 0, 0.7]], grid: [['harp', '13583585', 0.6]] },
        { s: 'B', lead: [['violins', 0, 0.9], ['horn', -12, 0.7]], bass: [['cellos', 0, 0.8]], grid: [['harp', '13583585', 0.5], ['timpani', 'o...o...', 0.4]] },
        { s: 'A', lead: [['horn', -12, 0.8], ['violins', 0, 0.8]], bass: [['cellos', 0, 0.8]], grid: [['harp', '13583585', 0.5], ['cymbal', 'x.......|........', 0.35]] },
        { s: 'B', loud: 0.6, lead: [['flute', 0, 0.8]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.3.5.8.', 0.5]] },
      ],
    },
    // 明け方の湖。ゆっくりの茉莉花
    lake: {
      score: 'moli', speed: 0.86, vol: 1.4,
      form: [
        { s: 'A', lead: [['flute', 0, 0.55], ['celesta', 12, 0.25]], bass: [['cellos', 0, 0.35]], grid: [['harp', '1.3.5.8.', 0.45]] },
        { s: 'B', lead: [['violins', 0, 0.6]], bass: [['cellos', 0, 0.4]], grid: [['harp', '13581358', 0.35]] },
        { s: 'C', lead: [['dizi', 0, 0.6]], grid: [['guzheng', '1..3..5.', 0.4]] },
        { s: 'D', lead: [['dizi', 0, 0.6]], bass: [['cellos', 0, 0.35]], grid: [['guzheng', '1358....', 0.4]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['dizi', 0, 0.8], ['violins', 0, 0.5], ['glock', 12, 0.3]], grid: [['guzheng', '1358....', 0.5]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'town';
    if (ball.vy < -6) return null;
    const { x, z } = ball;
    if (x < -108) return 'lake';
    if (x < -46) return 'ride';
    if (x < -8 && z < 15) return 'ambush';
    return x < 16 ? 'silk' : 'town';
  },
  band: {
    pipa: { short: { lo: 45, hi: 96, sec: 0.9, tap: 0.22, parts: [[1, 1, 0.6], [2, 0.75, 0.4], [3, 0.6, 0.3], [4, 0.4, 0.22], [5, 0.3, 0.16], [7, 0.16, 0.1]] }, seat: [-0.2, 0.55, 0.3], centre: 69 },
    guzheng: { short: { lo: 40, hi: 96, sec: 2.4, tap: 0.1, parts: [[1, 1, 1.9], [2, 0.6, 1.2], [3, 0.35, 0.8], [4, 0.22, 0.5], [6, 0.1, 0.3]] }, seat: [0.25, 0.5, 0.45], centre: 65 },
    dizi: { long: { lo: 57, hi: 96, sec: 3, voices: 1, spread: 0, vib: 14, attack: 0.05, hiss: 0.07, amp: (k) => [0, 1, 0.45, 0.28, 0.08, 0.06][k] || 0 }, seat: [0.05, 0.5, 0.5], centre: 76 },
    wadaiko: { drum: { sec: 1.2, noise: [0.25, 0.08, 0, 0.12], parts: [[0.16, 1, 1], [0.27, 0.5, 0.5], [0.39, 0.25, 0.25]] }, seat: [0, 0.6, 0.45] },
  },
  world: { air: ['birds', 'crickets'], space: 0.35 },
  bridge: { run: 'guzheng', roll: 'timpani', swell: 'swell' },
};
