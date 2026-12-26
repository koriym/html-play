// 北斎の面の曲。旋律はすべて自作（陽音階・都節ふう）、編曲も自作
// 摺り場。版木を叩く拍に琴
const suri = `
key: D
meter: 48
bpm: 92

[A.lead]
D5/12 D5/6 E5/6 G5/12 E5/12 | D5/12 B4/12 A4/24 | B4/12 D5/6 E5/6 D5/12 B4/12 | A4/36 r/12 |
D5/12 E5/6 G5/6 A5/12 G5/12 | B5/12 A5/6 G5/6 E5/24 | G5/12 E5/12 D5/12 B4/12 | D5/36 r/12 |
[A.bass]
D3/24 A2/24 | G2/24 A2/24 | G2/24 D3/24 | A2/24 E3/24 |
D3/24 A2/24 | E2/24 A2/24 | G2/24 A2/24 | D3/48 |
[A.chords]
Dsus4/48 | G6/24 Asus4/24 | Gadd9/48 | Asus4/48 |
Dsus4/48 | Em7/48 | Gadd9/24 Asus4/24 | Dsus4/48 |

[B.lead]
A5/24 B5/12 A5/12 | G5/12 E5/12 G5/24 | E5/12 G5/6 A5/6 G5/12 E5/12 | D5/36 r/12 |
B4/12 D5/12 E5/12 G5/12 | A5/12 G5/6 E5/6 D5/24 | E5/12 D5/12 B4/12 A4/12 | D5/48 |
[B.counter]
F#4/48 | G4/48 | E4/48 | F#4/48 |
G4/48 | A4/24 F#4/24 | G4/24 E4/24 | F#4/48 |
[B.bass]
D3/48 | E2/48 | A2/48 | D3/48 |
G2/48 | A2/24 D3/24 | G2/24 A2/24 | D3/48 |
[B.chords]
D/48 | Em7/48 | Asus4/48 | D/48 |
G/48 | Asus4/24 D/24 | Gadd9/24 Asus4/24 | D/48 |
`;
// 太鼓橋。行き交う人の足どり
const hashi = `
key: G
meter: 48
bpm: 108

[A.lead]
G5/6 A5/6 B5/12 D6/12 B5/12 | A5/6 G5/6 E5/12 G5/24 | E5/6 G5/6 A5/12 B5/12 A5/12 | G5/6 E5/6 D5/12 r/24 |
G5/6 A5/6 B5/12 D6/12 E6/12 | D6/12 B5/6 A5/6 B5/24 | A5/12 G5/6 E5/6 D5/12 E5/12 | G5/36 r/12 |
[A.bass]
G2/12 r/12 D3/12 r/12 | C3/12 r/12 G2/12 r/12 | A2/12 r/12 E3/12 r/12 | D3/12 r/12 D2/12 r/12 |
G2/12 r/12 D3/12 r/12 | G2/12 r/12 E3/12 r/12 | C3/12 r/12 D3/12 r/12 | G2/24 G2/24 |
[A.chords]
G6/48 | Cadd9/48 | Am7/48 | Dsus4/48 |
G6/48 | Em7/48 | Cadd9/24 Dsus4/24 | G/48 |

[B.lead]
D5/12 E5/12 G5/24 | A5/6 B5/6 A5/6 G5/6 E5/24 | G5/12 A5/12 B5/12 D6/12 | E6/36 D6/12 |
B5/6 D6/6 B5/6 A5/6 G5/24 | A5/6 B5/6 A5/6 G5/6 E5/24 | D5/12 E5/12 A5/12 G5/6 E5/6 | G5/48 |
[B.bass]
G2/24 D3/24 | E2/24 B2/24 | G2/24 D3/24 | C3/48 |
G2/24 E3/24 | A2/24 E3/24 | D3/24 D2/24 | G2/48 |
[B.chords]
G/48 | Em7/48 | G/48 | C6/48 |
Em7/48 | Am7/48 | Dsus4/48 | G/48 |
`;
// 大波。低い太鼓の上で節がせり上がる
const nami = `
key: Dm
meter: 48
bpm: 104

[A.lead]
D4/24 A4/24 | A#4/36 A4/12 | D5/24 E5/12 F5/12 | E5/48 |
F5/24 A5/24 | A#5/36 A5/12 | F5/12 E5/12 D5/12 E5/12 | A4/48 |
[A.counter]
A3/48 | D4/48 | F4/48 | C#4/48 |
A4/48 | D5/48 | A4/48 | E4/48 |
[A.bass]
D2/12 r/6 D2/6 D2/12 A2/12 | A#2/12 r/6 A#2/6 A#2/12 F2/12 | D2/12 r/6 D2/6 D2/12 A2/12 | A2/12 r/6 A2/6 A2/12 E2/12 |
D2/12 r/6 D2/6 D2/12 A2/12 | G2/12 r/6 G2/6 G2/12 D3/12 | A#2/12 r/6 A#2/6 A2/12 A2/12 | A2/48 |
[A.chords]
Dm/48 | A#/48 | Dm/48 | A/48 |
Dm/48 | Gm/48 | A#/24 A/24 | Asus4/48 |

[B.lead]
A5/12 A#5/12 D6/24 | E6/36 D6/12 | A#5/12 A5/12 A#5/12 D6/12 | A5/48 |
F5/12 G5/12 A5/24 | A#5/24 A5/12 F5/12 | E5/24 A#4/12 E5/12 | D5/48 |
[B.counter]
F5/48 | G5/48 | D5/48 | E5/48 |
C#5/48 | D5/48 | A4/48 | A4/48 |
[B.bass]
D2/24 A2/24 | G2/24 D2/24 | A#2/24 G2/24 | A2/24 E2/24 |
A2/24 A2/24 | A#2/24 D3/24 | A2/24 A2/24 | D2/48 |
[B.chords]
Dm/48 | Gm/48 | A#/24 Gm/24 | A/48 |
A/48 | A#/48 | Am/48 | Dm/48 |
`;
// 千鳥と舟。空に浮き、櫓の拍で進む
const fune = `
key: Am
meter: 48
bpm: 76

[A.lead]
E5/36 F5/12 | E5/24 B4/24 | C5/12 E5/12 F5/12 E5/12 | B4/48 |
A5/36 F5/12 | E5/24 C5/24 | B4/12 C5/12 F5/12 E5/12 | E5/48 |
[A.bass]
A2/36 E3/12 | E2/36 B2/12 | A2/36 E3/12 | E2/48 |
F2/36 C3/12 | A2/36 E3/12 | E2/36 B2/12 | A2/48 |
[A.chords]
Am/48 | E/48 | Am/24 F/24 | Esus4/48 |
F/48 | Am/48 | Em/48 | Am/48 |

[B.lead]
A4/12 B4/12 E5/24 | F5/12 E5/12 C5/24 | E5/12 F5/12 A5/24 | B5/36 A5/12 |
F5/12 A5/12 B5/12 C6/12 | B5/12 A5/12 E5/24 | F5/12 E5/12 C5/12 B4/12 | A4/48 |
[B.counter]
E4/48 | A4/48 | C5/48 | B4/48 |
A4/48 | E4/48 | A4/24 G#4/24 | E4/48 |
[B.bass]
A2/48 | F2/48 | A2/48 | E2/48 |
D3/48 | A2/48 | D3/24 E2/24 | A2/48 |
[B.chords]
Am/48 | F/48 | Am/48 | E/48 |
Dm/48 | Am/48 | Dm/24 E/24 | Am/48 |
`;
// 荒海。三味線の速い刻み
const are = `
key: Em
meter: 48
bpm: 132

[A.lead]
E5/6 E5/6 B5/6 B5/6 C6/6 B5/6 F#5/12 | E5/6 F#5/6 G5/6 F#5/6 E5/6 C5/6 B4/12 | E5/6 E5/6 B5/6 B5/6 E6/6 C6/6 B5/12 | C6/6 B5/6 G5/6 F#5/6 B5/24 |
B5/6 C6/6 E6/12 E6/6 F#6/6 E6/6 C6/6 | B5/6 C6/6 B5/6 G5/6 F#5/24 | E5/6 F#5/6 B5/6 F#5/6 G5/6 F#5/6 E5/6 C5/6 | B4/12 B4/6 B4/6 B4/24 |
[A.bass]
E2/12 E2/12 B2/12 B2/12 | C3/12 C3/12 B2/12 B2/12 | E2/12 E2/12 A2/12 A2/12 | C3/12 C3/12 B2/24 |
A2/12 A2/12 C3/12 C3/12 | E2/12 E2/12 B2/24 | E2/12 B2/12 C3/12 C3/12 | B2/12 B2/12 B2/24 |
[A.chords]
Em/24 B/24 | C/24 B/24 | Em/24 Am/24 | C/24 B/24 |
Am/24 C/24 | Em/24 B/24 | Em/24 C/24 | B/48 |

[B.lead]
B4/24 E5/24 | F#5/36 E5/12 | G5/24 A5/12 G5/12 | F#5/48 |
A5/24 C6/24 | B5/36 G5/12 | F#5/12 G5/12 F#5/12 C5/12 | B4/48 |
[B.counter]
G4/48 | A4/48 | B4/48 | D#5/48 |
E5/48 | E5/48 | C5/48 | F#4/48 |
[B.bass]
E2/24 E2/24 | A2/24 A2/24 | G2/24 G2/24 | B2/24 B2/24 |
A2/24 A2/24 | E2/24 E2/24 | F#2/24 A2/24 | B2/48 |
[B.chords]
Em/48 | Am/48 | G/48 | B/48 |
Am/48 | Em/48 | F#dim/48 | Bsus4/48 |
`;
// 赤富士。凱風。のびやかな陽の節
const fuji = `
key: D
meter: 48
bpm: 72

[A.lead]
A4/24 D5/24 | E5/12 F#5/12 A5/24 | B5/36 A5/12 | E5/48 |
F#5/24 A5/24 | B5/12 D6/12 E6/24 | D6/12 B5/12 A5/12 B5/12 | D6/48 |
[A.counter]
F#4/48 | A4/48 | D5/48 | C#5/48 |
D5/48 | G5/48 | F#5/24 E5/24 | F#5/48 |
[A.bass]
D3/48 | A2/48 | G2/48 | A2/48 |
B2/48 | G2/48 | G2/24 A2/24 | D3/48 |
[A.chords]
D/48 | Dadd9/48 | Gadd9/48 | Asus4/48 |
Bm7/48 | Gmaj7/48 | G/24 Asus4/24 | D/48 |

[B.lead]
F#5/36 E5/12 | D5/24 B4/24 | D5/12 E5/12 F#5/12 A5/12 | B5/48 |
D6/36 B5/12 | A5/24 F#5/24 | E5/12 F#5/12 A5/12 E5/12 | D5/48 |
[B.counter]
A4/48 | G4/48 | A4/48 | D5/48 |
F#5/48 | D5/48 | C#5/48 | A4/48 |
[B.bass]
D3/48 | G2/48 | D3/48 | G2/48 |
B2/48 | D3/48 | A2/48 | D3/48 |
[B.chords]
D/48 | G/48 | Dadd9/48 | Gadd9/48 |
Bm7/48 | D/48 | Asus4/48 | D/48 |
`;
const win = `
key: D
meter: 48
bpm: 96

[A.lead]
D5/6 E5/6 G5/6 A5/6 B5/6 D6/6 E6/6 F#6/6 | A6/48 | E6/12 D6/12 B5/24 | A5/12 B5/12 D6/24 | [D5 A5 D6]/48 |
[A.bass]
D3/48 | D3/48 | G2/48 | A2/48 | D3/48 |
[A.chords]
Dsus4/48 | D/48 | Gadd9/48 | Asus4/48 | D/48 |
`;
const over = `
key: Am
meter: 48
bpm: 63

[A.lead]
E5/12 E5/12 C5/12 B4/12 | F5/36 E5/12 | C5/12 B4/12 F4/24 | [A3 E4]/48 |
[A.bass]
A2/48 | D3/48 | E2/48 | A2/48 |
[A.chords]
Am/48 | Dm/48 | E/48 | Am/48 |
`;

export default {
  score: { start: fuji, suri, hashi, nami, fune, are, fuji, win, over },
  band: {
    koto: { short: { lo: 36, hi: 96, sec: 2.2, tap: 0.12, parts: [[1, 1, 1.7], [2, 0.7, 1.1], [3, 0.5, 0.75], [4, 0.35, 0.5], [5, 0.25, 0.35], [7, 0.12, 0.2]] }, seat: [-0.3, 0.55, 0.4], centre: 67 },
    shamisen: { short: { lo: 45, hi: 90, sec: 0.7, tap: 0.35, parts: [[1, 0.8, 0.45], [2, 0.9, 0.35], [3, 0.8, 0.28], [4, 0.55, 0.2], [5.1, 0.45, 0.15], [7.2, 0.3, 0.1], [9.4, 0.2, 0.07]] }, seat: [0.3, 0.42, 0.25], centre: 66 },
    shakuhachi: { long: { lo: 55, hi: 91, sec: 3.5, voices: 1, spread: 0, vib: 20, attack: 0.09, hiss: 0.12, amp: (k) => [0, 1, 0.25, 0.12, 0.05, 0.03][k] || 0 }, seat: [-0.12, 0.5, 0.55], centre: 72 },
    shinobue: { long: { lo: 62, hi: 102, sec: 3.5, voices: 1, spread: 0, vib: 12, attack: 0.04, hiss: 0.08, amp: (k) => [0, 1, 0.4, 0.15, 0.07][k] || 0 }, seat: [0.15, 0.36, 0.5], centre: 81 },
    sho: { long: { lo: 55, hi: 100, sec: 5, voices: 3, spread: 6, vib: 2, attack: 0.7, amp: (k) => [0, 1, 0.55, 0.4, 0.2, 0.14, 0.08][k] || 0 }, seat: [0.1, 0.2, 0.65], centre: 79 },
    hangi: { drum: { sec: 0.18, noise: [0.3, 0.015, 0.2, 0.5], parts: [[1.3, 1, 0.09], [2.9, 0.4, 0.05]] }, seat: [0.25, 0.4, 0.3] },
    tsuzumi: { drum: { sec: 0.45, noise: [0.18, 0.025, 0.1, 0.45], parts: [[0.75, 1, 0.24], [1.22, 0.35, 0.12]] }, seat: [0.25, 0.4, 0.45] },
    taiko: { drum: { sec: 1.2, noise: [0.25, 0.08, 0, 0.12], parts: [[0.16, 1, 1], [0.27, 0.5, 0.5], [0.39, 0.25, 0.25]] }, seat: [0, 0.6, 0.45] },
    shimedaiko: { drum: { sec: 0.3, noise: [0.3, 0.02, 0.15, 0.55], parts: [[0.6, 0.8, 0.12], [0.95, 0.4, 0.07]] }, seat: [-0.3, 0.3, 0.3] },
  },
  plan: {
    // 題の面。富士の節を尺八と琴だけで静かに
    start: { vol: 1.8, form: [
      { s: 'A', lead: [['shakuhachi', 0, 0.8]], counter: [['koto', 0, 0.3]], bass: [['koto', 0, 0.55]], grid: [['sho', 'x---', 0.4, 12]] },
      { s: 'B', lead: [['koto', 0, 0.85]], counter: [['shakuhachi', 0, 0.35]], bass: [['cellos', 0, 0.35]], grid: [['sho', 'x---', 0.35, 12]] },
    ] },
    suri: { vol: 1.8, form: [
      { s: 'A', lead: [['koto', 0, 0.9]], bass: [['koto', 0, 0.55]], grid: [['hangi', 'x...x.x.', 0.45]] },
      { s: 'B', lead: [['shakuhachi', 0, 0.75]], counter: [['koto', 0, 0.3]], bass: [['pizz', 0, 0.55]], grid: [['koto', '1.3.5.3.', 0.3, 12], ['hangi', 'x.x...x.', 0.4], ['tsuzumi', '......x.', 0.3]] },
    ] },
    hashi: { vol: 1.8, form: [
      { s: 'A', lead: [['shamisen', 0, 0.9]], bass: [['pizz', 0, 0.65]], grid: [['shimedaiko', 'x..xx.x.', 0.3], ['hangi', '..x...x.', 0.3]] },
      { s: 'B', lead: [['shinobue', 0, 0.6]], bass: [['pizz', 0, 0.65]], grid: [['koto', 'o.f.o.f.', 0.35], ['shimedaiko', 'x.x.x.xx', 0.3], ['triangle', '....x...', 0.3]] },
      { s: 'A', lead: [['shinobue', 0, 0.55], ['koto', -12, 0.6]], bass: [['cellos', 0, 0.4, 's']], grid: [['shamisen', '1.3.5.3.', 0.3], ['tsuzumi', 'x...x.x.', 0.35]] },
    ] },
    nami: { vol: 1.7, form: [
      { s: 'A', lead: [['horn', -12, 0.75], ['shakuhachi', 0, 0.5]], counter: [['cellos', -12, 0.45]], bass: [['cellos', 0, 0.6, 's']], grid: [['taiko', 'x..xx.x.', 0.55], ['harp', '12345678', 0.3, 12]], grow: true },
      { s: 'B', lead: [['violins', 0, 0.65], ['shinobue', 0, 0.45]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.65]], grid: [['taiko', 'x.x.xrx.', 0.55], ['koto', '1.2.3.4.', 0.35, 12], ['cymbal', 'x.......', 0.22]] },
      { s: 'A', lead: [['trumpet', 0, 0.5], ['violins', 0, 0.5]], counter: [['horn', -12, 0.4]], bass: [['trombone', 0, 0.4], ['cellos', 0, 0.45, 's']], grid: [['taiko', 'x.xxx.x.', 0.55], ['shimedaiko', 'x.x.xxx.', 0.3], ['timpani', 'x...x...', 0.3]] },
    ] },
    fune: { vol: 2.0, form: [
      { s: 'A', lead: [['shakuhachi', 0, 0.85]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.6.', 0.35, 12], ['tsuzumi', '......x.', 0.3]] },
      { s: 'B', lead: [['koto', 0, 0.85]], counter: [['shakuhachi', 0, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['celesta', '....x...', 0.25, 12], ['taiko', 'x.....,.', 0.3], ['hangi', '....x...', 0.25]] },
    ] },
    are: { vol: 1.7, form: [
      { s: 'A', lead: [['shamisen', 0, 0.95, 's']], bass: [['cellos', 0, 0.55, 's']], grid: [['taiko', 'x...x.x.', 0.45], ['shimedaiko', 'x.x.xxx.', 0.35]] },
      { s: 'B', lead: [['shinobue', 0, 0.55], ['horn', -12, 0.55]], counter: [['violins', 0, 0.35, 't']], bass: [['cellos', 0, 0.6]], grid: [['shamisen', 'o,f,o,f,', 0.4, 12], ['taiko', 'x.x.xrx.', 0.55], ['cymbal', 'x.......', 0.2]] },
      { s: 'A', lead: [['shamisen', 0, 0.85, 's'], ['koto', 0, 0.45]], bass: [['cellos', 0, 0.5, 's']], grid: [['taiko', 'x..xx..x', 0.5], ['shimedaiko', 'xxxxx.x.', 0.35]] },
    ] },
    fuji: { vol: 1.7, fresh: true, form: [
      { s: 'A', lead: [['violins', 0, 0.7], ['shakuhachi', 0, 0.55]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.35, 12], ['sho', 'x---', 0.45, 12], ['taiko', 'x.......', 0.35]] },
      { s: 'B', lead: [['koto', 0, 0.85], ['shinobue', 0, 0.35]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['celesta', '1.3.5.3.', 0.3, 12], ['sho', 'x---', 0.4, 12], ['triangle', 'x.......', 0.25]] },
    ] },
    win: { vol: 1.4, fresh: true, last: true, form: [{ s: 'A', lead: [['koto', 0, 0.9], ['shinobue', -12, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['sho', 'x---', 0.5, 12], ['taiko', 'x.......', 0.45], ['cymbal', 'x.......', 0.18]] }] },
    over: { vol: 1.2, fresh: true, last: true, form: [{ s: 'A', lead: [['shakuhachi', 0, 0.85]], bass: [['cellos', 0, 0.45]], grid: [['koto', 'o...', 0.5], ['tsuzumi', 'x.......', 0.4]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'start';
    if (b.vy < -6) return null;
    if (b.x > 70 && b.z < 10) return 'fuji';
    if (b.x > 74.5) return 'are';
    if (b.x > 55.5) return 'fune';
    if (b.x > 30) return 'nami';
    if (b.x > 13) return 'hashi';
    return 'suri';
  },
  sounds: {
    swing: (s, t) => { s.burst(t, 2.2, 0.35, 500); s.tone(55, t, 1.6, 0.4, 'sine', 40); [0, 0.14, 0.26, 0.36].forEach((d) => s.tone(90, t + d, 0.3, 0.35, 'sine', 50)); },
    goal: (s, t) => { [62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86].forEach((n, i) => s.voice('koto', 440 * 2 ** ((n - 69) / 12), t + i * 0.055, 1.6, 0.8)); [2349, 2960, 3520].forEach((f, i) => s.tone(f, t + 0.6 + i * 0.09, 1.1, 0.06, 'sine')); },
    'hit:washi': (s, t, v) => s.burst(t, 0.07, Math.min(v / 9, 1) * 0.35, 700),
    hit: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(330, t, 0.1, k * 0.3, 'triangle', 300); s.burst(t, 0.03, k * 0.2, 2200); },
    bump: (s, t) => { s.tone(523, t, 0.12, 0.3, 'triangle', 480); s.burst(t, 0.04, 0.3, 3000); },
    check: (s, t) => { s.voice('koto', 587, t, 1.2, 0.7); s.voice('koto', 880, t + 0.14, 1.2, 0.7); s.tone(1760, t + 0.14, 0.6, 0.07, 'sine'); },
    splash: (s, t) => { s.burst(t, 0.6, 0.45, 1400); s.tone(150, t, 0.4, 0.2, 'sine', 55); },
    float: (s, t) => [880, 1175, 1319, 1760].forEach((f, i) => s.tone(f, t + i * 0.05, 0.9, 0.05, 'sine')),
    fall: (s, t) => { s.tone(620, t, 0.6, 0.16, 'sine', 180); s.burst(t + 0.45, 0.4, 0.3, 900); },
    timeup: (s, t) => [0, 0.35, 0.6, 0.78].forEach((d) => { s.tone(330, t + d, 0.22, 0.3, 'sine', 180); s.burst(t + d, 0.04, 0.25, 1800); }),
  },
  world: { air: ['sea', 'wind'], space: 0.34 },
  bridge: { run: 'koto', hold: [['sho', 0.25]], roll: 'taiko', swell: 'swell' },
};
