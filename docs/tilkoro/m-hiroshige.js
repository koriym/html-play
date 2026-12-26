// 広重の面の曲。旋律も編曲もすべて自作（陽音階、雪の場面は都節ふう）。記憶の旋律は使っていない
// 出立の朝
const start = `
key: D
meter: 48
bpm: 88

[A.lead]
D5/24 E5/12 G5/12 | A5/36 G5/12 | B5/12 A5/12 G5/12 E5/12 | D5/36 r/12 |
E5/24 G5/12 A5/12 | B5/36 D6/12 | A5/12 G5/12 E5/24 | D5/36 r/12 |
[A.bass]
D3/48 | A2/48 | G2/24 A2/24 | D3/48 |
A2/48 | G2/48 | A2/48 | D3/48 |
[A.chords]
Dsus4/48 | Asus4/48 | Gadd9/24 Asus4/24 | Dsus4/48 |
Asus4/48 | G6/48 | Asus4/48 | Dsus4/48 |

[B.lead]
A5/12 B5/12 D6/24 | E6/24 D6/12 B5/12 | A5/24 G5/12 A5/12 | B5/48 |
D6/12 B5/12 A5/24 | G5/12 A5/12 B5/12 G5/12 | E5/24 G5/12 E5/12 | D5/48 |
[B.counter]
F#4/48 | G4/48 | E4/48 | D4/48 |
F#4/48 | E4/48 | A3/48 | F#4/48 |
[B.bass]
D3/48 | G2/48 | A2/48 | G2/48 |
D3/48 | E3/48 | A2/48 | D3/48 |
[B.chords]
D/48 | G/48 | Asus4/48 | G/48 |
D/48 | Em7/48 | Asus4/48 | D/48 |
`;
// 日本橋。魚河岸の朝と行列
const nihon = `
key: G
meter: 48
bpm: 108

[A.lead]
G5/6 G5/6 A5/12 B5/12 D6/12 | E6/12 D6/6 B5/6 A5/24 | B5/6 B5/6 D6/12 B5/12 A5/12 | G5/6 A5/6 E5/12 r/24 |
D5/6 E5/6 G5/12 A5/12 B5/12 | D6/12 E6/6 D6/6 B5/24 | A5/12 B5/6 A5/6 G5/12 E5/12 | G5/36 r/12 |
[A.bass]
G2/12 D3/12 G2/12 D3/12 | C3/12 G3/12 D3/12 A2/12 | G2/12 D3/12 E3/12 B2/12 | C3/12 G2/12 D3/12 D2/12 |
G2/12 D3/12 G2/12 D3/12 | G2/12 D3/12 E3/12 B2/12 | C3/12 G2/12 D3/12 A2/12 | G2/12 D3/12 G2/24 |
[A.chords]
G6/48 | Cadd9/24 Dsus4/24 | G/24 Em7/24 | Cadd9/24 Dsus4/24 |
G6/48 | G/24 Em7/24 | Am7/24 Dsus4/24 | G/48 |

[B.lead]
B5/24 A5/6 B5/6 D6/12 | E6/36 D6/12 | B5/12 D6/6 B5/6 A5/12 G5/12 | A5/36 r/12 |
E5/12 G5/12 A5/12 B5/12 | A5/6 B5/6 A5/6 G5/6 E5/24 | D5/12 E5/12 G5/12 A5/12 | G5/36 r/12 |
[B.counter]
D5/48 | C5/48 | D5/48 | E5/48 |
C5/48 | C5/48 | A4/48 | B4/48 |
[B.bass]
G2/24 D3/24 | C3/24 E3/24 | G2/24 D3/24 | D3/24 A2/24 |
C3/24 G2/24 | A2/24 E3/24 | D3/24 D2/24 | G2/48 |
[B.chords]
G/48 | C6/48 | G6/48 | Dsus4/48 |
Cadd9/48 | Am7/48 | Dsus4/48 | G/48 |
`;
// 箱根の峠。一歩ずつ登る
const hakone = `
key: Am
meter: 48
bpm: 96

[A.lead]
A4/24 C5/12 D5/12 | E5/36 D5/12 | E5/12 G5/12 A5/24 | E5/48 |
G5/24 E5/12 D5/12 | C5/12 D5/12 E5/24 | D5/12 C5/12 A4/12 G4/12 | A4/36 r/12 |
[A.bass]
A2/12 r/12 A2/12 E2/12 | A2/12 r/12 A2/12 E3/12 | F2/12 r/12 F2/12 C3/12 | E2/12 r/12 E2/12 B2/12 |
C3/12 r/12 C3/12 G2/12 | A2/12 r/12 A2/12 E2/12 | D3/12 r/12 E3/12 E2/12 | A2/24 A2/24 |
[A.chords]
Am/48 | Am7/48 | F/48 | Em7/48 |
C/48 | Am/48 | Dm7/24 Em7/24 | Am/48 |

[B.lead]
C6/24 A5/12 C6/12 | D6/36 C6/12 | A5/12 G5/12 E5/12 G5/12 | A5/48 |
E5/12 E5/6 G5/6 A5/24 | C6/12 D6/12 E6/24 | D6/12 C6/12 A5/12 G5/12 | A5/48 |
[B.counter]
E4/48 | F4/48 | E4/48 | E4/48 |
C4/48 | G4/48 | F4/24 G4/24 | E4/48 |
[B.bass]
A2/24 E3/24 | D3/24 A2/24 | C3/24 G2/24 | A2/48 |
A2/24 E3/24 | C3/24 G2/24 | D3/24 E3/24 | A2/48 |
[B.chords]
Am/48 | Dm7/48 | C6/48 | Am/48 |
Am7/48 | C/48 | Dm7/24 Em7/24 | Am/48 |
`;
// 大井川。川の流れと人足の掛け声
const ooi = `
key: C
meter: 48
bpm: 92

[A.lead]
G5/36 A5/12 | G5/12 E5/12 D5/24 | E5/36 G5/12 | A5/48 |
C6/36 D6/12 | C6/12 A5/12 G5/24 | A5/12 G5/12 E5/12 D5/12 | C5/48 |
[A.bass]
C3/24 G3/24 | G2/24 D3/24 | A2/24 E3/24 | F2/24 C3/24 |
C3/24 G3/24 | A2/24 E3/24 | F2/24 G2/24 | C3/48 |
[A.chords]
C6/48 | Gsus4/48 | Am7/48 | Fadd9/48 |
C6/48 | Am7/48 | Fadd9/24 Gsus4/24 | C/48 |

[B.lead]
E5/12 G5/12 C6/24 | D6/12 E6/12 D6/24 | C6/12 A5/12 G5/12 A5/12 | E5/48 |
D5/12 E5/12 G5/24 | A5/12 C6/12 D6/24 | E6/12 D6/12 A5/12 G5/12 | C6/48 |
[B.counter]
G4/48 | B4/48 | A4/48 | G4/48 |
B4/48 | A4/48 | G4/48 | E4/48 |
[B.bass]
C3/48 | G2/48 | F2/48 | C3/48 |
G2/48 | F2/48 | G2/48 | C3/48 |
[B.chords]
C/48 | G/48 | Fmaj7/48 | C6/48 |
G6/48 | Fadd9/48 | Gsus4/48 | C/48 |
`;
// 庄野のにわか雨。粒の速い足音
const shono = `
key: Em
meter: 48
bpm: 124

[A.lead]
E5/6 E5/6 G5/6 E5/6 A5/12 G5/12 | E5/6 D5/6 B4/12 D5/24 | E5/6 E5/6 G5/6 A5/6 B5/12 D6/12 | B5/36 r/12 |
D6/6 B5/6 A5/6 B5/6 D6/12 E6/12 | B5/6 A5/6 G5/12 E5/24 | G5/6 A5/6 B5/6 A5/6 G5/12 D5/12 | E5/36 r/12 |
[A.bass]
E2/12 E3/12 E2/12 E3/12 | D2/12 D3/12 G2/12 D3/12 | E2/12 E3/12 E2/12 E3/12 | B2/12 B1/12 B2/12 r/12 |
G2/12 G3/12 G2/12 D3/12 | E2/12 E3/12 A2/12 E3/12 | C3/12 G2/12 D3/12 D2/12 | E2/24 E2/24 |
[A.chords]
Em/48 | Dsus4/24 G/24 | Em7/48 | Bm7/48 |
G/48 | Em7/24 Am7/24 | Cadd9/24 Dsus4/24 | Em/48 |

[B.lead]
B5/24 D6/12 E6/12 | G6/36 E6/12 | D6/12 B5/12 A5/12 B5/12 | E5/48 |
A5/12 B5/6 A5/6 G5/12 A5/12 | B5/12 D6/6 B5/6 A5/24 | G5/12 A5/12 B5/12 D6/12 | E6/36 r/12 |
[B.counter]
G4/48 | B4/48 | A4/48 | G4/48 |
E4/48 | F#4/48 | G4/24 A4/24 | G4/48 |
[B.bass]
E2/24 B2/24 | E2/24 B2/24 | D2/24 A2/24 | E2/48 |
A2/24 E3/24 | B2/24 F#3/24 | C3/24 D3/24 | E2/48 |
[B.chords]
Em7/48 | Em7/48 | Dsus4/48 | Em/48 |
Am7/48 | Bm7/48 | Cadd9/24 Dsus4/24 | Em/48 |
`;
// 蒲原の夜の雪。音の消えた村
const yuki = `
key: Gm
meter: 48
bpm: 64

[A.lead]
D5/36 D#5/12 | D5/48 | G5/24 A5/12 A#5/12 | A5/48 |
D6/36 A#5/12 | A5/24 G5/24 | D#5/12 D5/12 A4/24 | D5/48 |
[A.bass]
G2/48 | D3/48 | D#3/48 | D3/48 |
G2/48 | D#3/48 | A2/48 | D3/48 |
[A.chords]
Gm/48 | Dsus4/48 | D#maj7/48 | Dsus4/48 |
Gm/48 | D#maj7/48 | Asus4/48 | Dsus4/48 |

[B.lead]
r/24 A5/24 | A#5/36 A5/12 | G5/48 | r/24 D5/24 |
D#5/36 G5/12 | A5/24 A#5/12 A5/12 | G5/24 D#5/24 | D5/48 |
[B.counter]
D4/48 | G4/48 | D#4/48 | D4/48 |
G4/48 | F4/48 | A#3/48 | A3/48 |
[B.bass]
D3/48 | D#3/48 | C3/48 | D3/48 |
C3/48 | D3/48 | D#3/48 | D3/48 |
[B.chords]
Dsus4/48 | D#maj7/48 | Cm7/48 | Dsus4/48 |
Cm7/48 | Dm7/48 | D#maj7/48 | Dsus4/48 |
`;
// 京の朝。橋を渡る
const kyo = `
key: D
meter: 48
bpm: 84

[A.lead]
A5/24 B5/12 A5/12 | G5/24 E5/24 | G5/12 A5/12 B5/12 D6/12 | E6/48 |
D6/24 E6/12 D6/12 | B5/24 A5/24 | B5/12 A5/12 G5/12 E5/12 | D5/48 |
[A.counter]
F#4/48 | E4/48 | G4/48 | A4/48 |
F#4/48 | G4/48 | E4/48 | F#4/48 |
[A.bass]
D3/48 | A2/48 | G2/48 | A2/48 |
D3/48 | G2/48 | A2/48 | D3/48 |
[A.chords]
Dsus4/48 | Asus4/48 | Gadd9/48 | Asus4/48 |
D/48 | G6/48 | Asus4/48 | D/48 |

[B.lead]
D5/12 E5/12 G5/12 A5/12 | B5/36 A5/12 | D6/12 B5/12 A5/12 B5/12 | G5/48 |
E5/12 G5/12 A5/12 B5/12 | D6/24 E6/24 | B5/12 A5/12 E5/24 | D5/48 |
[B.bass]
D3/24 A2/24 | G2/24 D3/24 | D3/24 A2/24 | E3/48 |
A2/24 E3/24 | D3/24 G2/24 | A2/48 | D3/48 |
[B.chords]
D/48 | G/48 | D/48 | Em7/48 |
Asus4/48 | D/24 Gadd9/24 | Asus4/48 | D/48 |
`;
const win = `
key: D
meter: 48
bpm: 104

[A.lead]
D5/6 E5/6 G5/6 A5/6 B5/12 D6/12 | E6/24 D6/12 B5/12 | A5/12 B5/12 D6/12 E6/12 | [A5 D6]/48 |
[A.bass]
D3/48 | G2/48 | A2/48 | D3/48 |
[A.chords]
D/48 | G/48 | Asus4/48 | D/48 |
`;
const over = `
key: Dm
meter: 48
bpm: 60

[A.lead]
A5/24 A#5/12 A5/12 | G5/24 D#5/24 | D5/48 | r/48 |
A4/24 D5/12 D#5/12 | G5/36 D#5/12 | D5/48 | r/48 |
[A.bass]
D3/48 | C3/48 | D3/48 | D2/48 |
D3/48 | D#3/48 | D3/48 | D2/48 |
[A.chords]
Dsus4/48 | Cm7/48 | Dsus4/48 | Dsus4/48 |
Dsus4/48 | D#maj7/48 | Dsus4/48 | Dsus4/48 |
`;

const koto = (g, v) => ['koto', g, v, 12];
// 4 節を回す。2 周目は楽器と伴奏を替える
const four = (a1, b1, a2, b2) => ({ vol: 1.2, form: [{ s: 'A', ...a1 }, { s: 'B', ...b1 }, { s: 'A', ...a2 }, { s: 'B', ...b2 }] });

export default {
  score: { start, nihon, hakone, ooi, shono, yuki, kyo, win, over },
  band: {
    koto: { short: { lo: 48, hi: 96, sec: 2, tap: 0.12, parts: [[1, 1, 1.6], [2, 0.7, 1], [3, 0.5, 0.7], [4, 0.35, 0.5], [5, 0.25, 0.35], [7, 0.12, 0.2]] }, seat: [-0.3, 0.55, 0.4], centre: 67 },
    shakuhachi: { long: { lo: 57, hi: 88, sec: 3, voices: 1, spread: 0, vib: 18, attack: 0.09, hiss: 0.12, amp: (k) => [0, 1, 0.25, 0.12, 0.05, 0.03][k] || 0 }, seat: [-0.15, 0.5, 0.55], centre: 72 },
    sho: { long: { lo: 55, hi: 88, sec: 4, voices: 3, spread: 6, vib: 2, attack: 0.5, amp: (k) => [0, 1, 0.5, 0.4, 0.3, 0.2, 0.1][k] || 0 }, seat: [0.1, 0.28, 0.6], centre: 74 },
    xylophone: { short: { lo: 60, hi: 108, sec: 0.6, tap: 0.15, parts: [[1, 1, 0.45], [3, 0.35, 0.15], [6.2, 0.12, 0.06]] }, seat: [0.25, 0.4, 0.3], centre: 79 },
    pad: { long: { lo: 40, hi: 84, sec: 4, voices: 6, spread: 20, vib: 3, attack: 0.5, amp: (k, f) => 1 / k / (1 + (f / 1800) ** 2) }, seat: [0, 0.4, 0.55], centre: 62 },
    hat: { drum: { sec: 0.12, noise: [0.7, 0.06, 0.85, 1], parts: [] }, seat: [0.3, 0.14, 0.2] },
    tom: { drum: { sec: 0.45, noise: [0.12, 0.05, 0, 0.3], parts: [[0.25, 1, 0.35], [0.38, 0.4, 0.18]] }, seat: [-0.25, 0.35, 0.3] },
    wadaiko: { drum: { sec: 1.2, noise: [0.25, 0.08, 0, 0.12], parts: [[0.16, 1, 1], [0.27, 0.5, 0.5], [0.39, 0.25, 0.25]] }, seat: [0, 0.6, 0.45] },
  },
  plan: {
    start: { fresh: true, ...four(
      { lead: [['shakuhachi', 0, 0.85]], bass: [['cellos', 0, 0.45]], grid: [koto('1.3.5.3.', 0.5)] },
      { lead: [['shakuhachi', 0, 0.8]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.5]], grid: [koto('o.35o.3.', 0.5), ['triangle', '....x...', 0.35]] },
      { lead: [['koto', 0, 0.85]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.4]] },
      { lead: [['flute', 0, 0.7]], counter: [['shakuhachi', 0, 0.4]], bass: [['cellos', 0, 0.5]], grid: [koto('1.5.3.5.', 0.45), ['wadaiko', 'x.......', 0.3]] }) },
    nihon: four(
      { lead: [['koto', 0, 0.9]], bass: [['pizz', 0, 0.75]], grid: [['wood', '..x...xx', 0.4], ['wadaiko', 'x.......', 0.35]] },
      { lead: [['flute', 0, 0.75]], counter: [['violins', 0, 0.3]], bass: [['pizz', 0, 0.7]], grid: [koto('.3.5.3.5', 0.4), ['wood', 'x.x.x.xx', 0.3]] },
      { lead: [['flute', 0, 0.55], ['koto', 0, 0.7]], bass: [['pizz', 0, 0.75]], grid: [['tom', 'x..x..x.', 0.35], ['wood', '..x...x.', 0.35]] },
      { lead: [['clarinet', -12, 0.7]], counter: [['flute', 0, 0.3]], bass: [['cellos', 0, 0.55, 's']], grid: [koto('1.3.5.6.', 0.45), ['wadaiko', 'x...x.x.', 0.3]] }),
    hakone: four(
      { lead: [['horn', -12, 0.7]], bass: [['cellos', 0, 0.7, 's']], grid: [['tom', 'x...x.x.', 0.35]] },
      { lead: [['shakuhachi', 0, 0.8]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.65]], grid: [koto('o.5.o.5.', 0.4), ['wadaiko', 'x.......', 0.45]] },
      { lead: [['oboe', 0, 0.65]], bass: [['bassoon', 0, 0.55, 's'], ['pizz', 0, 0.4]], grid: [koto('1.3.1.5.', 0.45), ['wood', '..x...x.', 0.3]] },
      { lead: [['horn', -12, 0.6], ['violins', 0, 0.5]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['wadaiko', 'x...x...', 0.45], ['tom', '..x...xx', 0.25]] }),
    ooi: four(
      { lead: [['flute', 0, 0.75]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13565313', 0.45]] },
      { lead: [['violins', 0, 0.65]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '15351535', 0.4], ['tom', 'x.....x.', 0.3]] },
      { lead: [['shakuhachi', 0, 0.8]], bass: [['pizz', 0, 0.6]], grid: [koto('13565313', 0.4), ['tom', 'x...x...', 0.28]] },
      { lead: [['oboe', -12, 0.6], ['glock', 0, 0.25]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13565313', 0.45], ['triangle', '....x...', 0.3]] }),
    shono: four(
      { lead: [['xylophone', 0, 0.75]], bass: [['pizz', 0, 0.75]], grid: [['hat', 'x,,,x,,,x,,,x,,,', 0.4]] },
      { lead: [['violins', 0, 0.65]], counter: [['clarinet', 0, 0.35]], bass: [['cellos', 0, 0.6, 's']], grid: [koto('1353135313531353', 0.3), ['tom', 'x..x..x.', 0.35]] },
      { lead: [['koto', 0, 0.8, 't']], bass: [['pizz', 0, 0.75]], grid: [['hat', 'x,,,x,,,x,,,x,,,', 0.4], ['wadaiko', 'x.......', 0.45]] },
      { lead: [['shakuhachi', -12, 0.8], ['xylophone', 0, 0.3]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.65, 's']], grid: [['wadaiko', 'x..x....', 0.4], ['hat', 'x,x,x,x,', 0.3]] }),
    yuki: four(
      { lead: [['shakuhachi', 0, 0.75]], bass: [['pad', 0, 0.35]], grid: [['celesta', '1...5...', 0.3]] },
      { lead: [['box', 0, 0.55]], counter: [['pad', 0, 0.3]], bass: [['cellos', 0, 0.3]], grid: [koto('o...5...', 0.25)] },
      { lead: [['celesta', 0, 0.55]], bass: [['pad', 0, 0.35]], grid: [['harp', '1.3.5...', 0.22]] },
      { lead: [['shakuhachi', 0, 0.65]], counter: [['violins', 0, 0.2]], bass: [['cellos', 0, 0.3]], grid: [['box', '..5...3.', 0.25], ['sleigh', '....,...', 0.18]] }),
    kyo: four(
      { lead: [['flute', 0, 0.7]], counter: [['sho', 12, 0.4]], bass: [['cellos', 0, 0.45]], grid: [koto('1.3.5.3.', 0.45)] },
      { lead: [['koto', 0, 0.85]], bass: [['pizz', 0, 0.55]], grid: [['sho', 'x-------', 0.25], ['triangle', 'x.......', 0.3]] },
      { lead: [['shakuhachi', 0, 0.8]], counter: [['sho', 12, 0.4]], bass: [['cellos', 0, 0.45]], grid: [koto('o.35o.35', 0.45), ['wadaiko', 'x.......', 0.3]] },
      { lead: [['violins', 0, 0.6], ['flute', 0, 0.2]], bass: [['cellos', 0, 0.5]], grid: [['harp', '13565313', 0.4], koto('o...o...', 0.3)] }),
    win: { fresh: true, last: true, vol: 1.1, form: [
      { s: 'A', lead: [['koto', 0, 0.9], ['flute', 0, 0.55]], bass: [['cellos', 0, 0.65]], grid: [['sho', 'x-------', 0.25], ['wadaiko', 'x...x...', 0.4], ['triangle', '....x...', 0.4]] },
      { s: 'A', lead: [['shakuhachi', 0, 0.75]], bass: [['cellos', 0, 0.45]], grid: [koto('1.3.5.3.', 0.45)] },
      { s: 'A', lead: [['koto', 0, 0.85]], bass: [['pizz', 0, 0.6]], grid: [['harp', '13565313', 0.4]] },
      { s: 'A', lead: [['flute', 0, 0.65]], bass: [['cellos', 0, 0.45]], grid: [['sho', 'x-------', 0.25], koto('o...5...', 0.35)] },
      { s: 'A', lead: [['violins', 0, 0.55], ['koto', 0, 0.6]], bass: [['cellos', 0, 0.55]], grid: [['wadaiko', 'x.......', 0.35], ['harp', '1.3.5.3.', 0.35]] },
    ] },
    over: { fresh: true, form: [
      { s: 'A', lead: [['shakuhachi', 0, 0.8]], bass: [['pad', 12, 0.3]], grid: [koto('o...5...', 0.3)] },
      { s: 'A', lead: [['koto', 0, 0.55]], bass: [['cellos', 0, 0.35]], grid: [['box', '....5...', 0.2]] },
    ] },
  },
  // 場所は x で分ける。境目で行き来しても替わり続けないように幅を持たせる
  scene(mode, b, want) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode !== 'play') return 'start';
    if (b.vy < -6) return null;
    const x = b.x, at = [[25, 'nihon'], [52, 'hakone'], [80, 'ooi'], [101, 'shono'], [140, 'yuki'], [1e9, 'kyo']];
    const next = at.find(([end]) => x < end)[1];
    return next !== want && at.some(([end]) => Math.abs(x - end) < 1) ? null : next;
  },
  sounds: {
    goal: (s, t) => [587, 659, 784, 880, 1175].forEach((f, i) => s.voice('koto', f, t + i * 0.12, 1.4, 1)),
    check: (s, t) => { s.burst(t, 0.03, 0.5, 3200); s.tone(1100, t, 0.07, 0.25, 'square', 900); s.burst(t + 0.18, 0.03, 0.5, 3200); s.tone(1100, t + 0.18, 0.07, 0.25, 'square', 900); },
    ding: (s, t) => s.voice('glass', 1568, t, 0.8, 0.7),
    spring: (s, t) => { s.tone(220, t, 0.25, 0.3, 'triangle', 660); s.burst(t, 0.06, 0.3, 1500); },
    'hit:wood': (s, t, v) => s.tone(190, t, 0.1, Math.min(v / 9, 1) * 0.4, 'sine', 90),
    'hit:snow': (s, t, v) => s.burst(t, 0.14, Math.min(v / 9, 1) * 0.35, 500),
    'hit:yukimichi': (s, t, v) => s.burst(t, 0.14, Math.min(v / 9, 1) * 0.35, 500),
    'hit:ice': (s, t, v) => s.voice('glass', 1760, t, 0.3, Math.min(v / 9, 1) * 0.5),
    timeup: (s, t) => [0, 0.35, 0.6, 0.78].forEach((d) => { s.tone(300, t + d, 0.22, 0.3, 'sine', 160); s.burst(t + d, 0.04, 0.25, 1800); }),
  },
  world: { air: ['wind', 'birds'], space: 0.3 },
  bridge: { run: 'koto', hold: [['pad', 0.25]], roll: 'wadaiko', swell: 'swell' },
};
