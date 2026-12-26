// 白雪姫の組曲。場所ごとに 1 曲
const score = {};
// はじまり: シューマン「トロイメライ」
score.title = `
key: F
meter: 48
bpm: 66

[A.lead]
F4/30 E4/6 F4/6 A4/6 | C5/6 F5/6 F5/24 E5/6 D5/6 | C5/6 F5/6 G4/6 A4/6 Bb4/6 D5/6 F4/6 G4/6 | A4/6 C5/6 G4/24 C4/12 |
F4/30 E4/6 F4/6 A4/6 | C5/6 A5/6 A5/18 G5/6 F5/6 E5/6 | F5/6 A5/6 D5/6 F5/6 E5/18 Eb5/6 | D5/12 E5/12 C5/12 r/6 C4/6 |
[A.bass]
F2/48 | Bb2/48 | F2/12 C3/12 G2/12 C3/12 | F2/12 C3/36 |
F2/48 | F2/12 A2/36 | D3/24 A2/24 | G2/12 C3/12 F2/24 |
[A.chords]
F/48 | Bb/48 | F/12 C/12 Gm7/12 C7/12 | F/12 C7/36 |
F/48 | F/12 A7/36 | Dm/24 A7/24 | Gm7/12 C7/12 F/24 |
`;
// 鏡の間: 冷たいメヌエット(自作)
score.hall = `
key: Dm
meter: 36
bpm: 84

[A.lead]
D5/12 A5/12 F5/12 | E5/24 C#5/12 | D5/12 F5/12 A5/12 | Bb5/24 A5/12 | G5/12 E5/12 Bb4/12 | A4/12 D5/12 F5/12 | E5/18 D5/6 C#5/12 | D5/36 |
[A.bass]
D3/36 | A2/36 | D3/36 | G2/36 | E3/36 | F3/36 | A2/36 | D3/36 |
[A.chords]
Dm/36 | A/36 | Dm/36 | Gm/36 | Em7/36 | Dm/36 | A7/36 | Dm/36 |

[B.lead]
F5/12 E5/12 D5/12 | C5/24 A4/12 | Bb4/12 D5/12 G5/12 | F5/24 E5/12 | D5/12 F5/12 Bb5/12 | A5/24 D5/12 | E5/12 F5/12 G5/12 | A5/36 |
[B.bass]
Bb2/36 | F3/36 | G2/36 | C3/36 | Bb2/36 | D3/36 | A2/36 | A2/36 |
[B.chords]
Bb/36 | F/36 | Gm/36 | C7/36 | Bb/36 | Dm/36 | A7/36 | A/36 |
`;
// 黒い森: シューマン「狩人の歌」を短調にして、遠い狩りの角笛に
score.forest = `
key: Fm
meter: 36
bpm8: 196

[A.lead]
F4/12 C4/6 F4/12 C4/6 | F4/30 C4/6 | F4/6 Ab4/6 C5/6 F5/6 C5/6 Db5/6 | C5/6 Ab4/6 F4/6 G4/12 C4/6 |
F4/12 C4/6 F4/12 C4/6 | F4/30 F4/6 | Ab4/6 C5/6 F5/6 Ab5/6 F5/6 G5/6 | F5/6 Db5/6 E5/6 C5/12 C4/6 |
[A.bass]
F2/18 C3/18 | F2/18 C3/18 | F2/18 Ab2/18 | F2/18 C3/18 | F2/18 C3/18 | F2/18 C3/18 | F2/18 C3/18 | Bb2/12 C3/24 |
[A.chords]
Fm/36 | Fm/36 | Fm/36 | Fm/18 C7/18 | Fm/36 | Fm/36 | Fm/36 | Bbm/12 C7/24 |

[B.lead]
G5/12 C5/6 G5/12 C5/6 | G5/30 C4/6 | G4/6 G4/6 C4/6 F4/6 F4/6 C4/6 | Bb4/6 Bb4/6 C4/6 Ab4/12 r/6 |
[B.bass]
C3/36 | C3/36 | C3/18 F2/18 | C3/18 F2/18 |
[B.chords]
C7/36 | C7/36 | C7/18 Fm/18 | C7/18 Fm/18 |
`;
// 小人の家: シューマン「楽しき農夫」と、踊りの歌「兄さんおいで」
score.house = `
key: F
meter: 48
bpm: 110

[A.lead]
F4/18 A4/6 C5/18 F4/6 | Bb4/6 D5/6 F5/6 D5/6 C5/18 A4/6 | Bb4/6 G4/6 C4/6 Bb4/6 A4/6 F4/6 C4/6 A4/6 | E4/12 D4/12 C4/12 r/6 C4/6 |
[A.bass]
F2/24 C3/24 | Bb2/24 F2/24 | C3/24 F2/24 | C3/24 F2/24 |
[A.chords]
F/48 | Bb/24 F/24 | C7/24 F/24 | C7/24 F/24 |

[B.lead]
G4/18 F4/6 E4/18 C4/6 | G4/6 F4/6 E4/6 D4/6 E4/18 C4/6 | F4/18 A4/6 C5/18 F4/6 | Bb4/6 D5/6 F5/6 D5/6 C5/18 A4/6 | Bb4/6 G4/6 C4/6 Bb4/6 A4/6 F4/6 C4/6 A4/6 | G4/12 E4/12 F4/12 r/6 C4/6 |
[B.bass]
C3/24 G2/24 | C3/24 G2/24 | F2/24 C3/24 | Bb2/24 F2/24 | C3/24 F2/24 | C3/24 F2/24 |
[B.chords]
C7/48 | C7/48 | F/48 | Bb/24 F/24 | C7/24 F/24 | C7/24 F/24 |

[D.lead]
C5/9 D5/3 C5/6 Bb4/6 A4/6 G4/6 F4/12 | G4/9 A4/3 G4/6 F4/6 E4/6 D4/6 C4/6 r/6 | A4/6 F4/6 C5/12 Bb4/6 G4/6 D5/12 | E5/9 D5/3 C5/9 Bb4/3 A4/6 G4/6 F4/12 |
C4/6 F4/6 A4/6 F4/6 C5/6 C5/6 C5/6 r/6 | C4/6 F4/6 A4/6 F4/6 D5/6 D5/6 D5/6 r/6 | Bb4/6 G4/6 E5/12 C5/6 A4/6 F5/12 | E5/9 D5/3 C5/9 Bb4/3 A4/6 G4/6 F4/12 |
[D.bass]
F2/24 C3/24 | C3/24 G2/24 | F2/24 C3/24 | C3/24 F2/24 | F2/24 C3/24 | F2/24 Bb2/24 | C3/24 F2/24 | C3/24 F2/24 |
[D.chords]
F/24 C7/12 F/12 | C7/48 | F/24 C7/24 | C7/24 F/24 | F/48 | F/24 Bb/24 | C7/24 F/24 | C7/24 F/24 |
`;
// 宝石の山: つるはしの行進(自作)
score.mine = `
key: Am
meter: 48
bpm: 112

[A.lead]
A4/12 C5/6 E5/6 E5/12 D5/6 C5/6 | B4/12 D5/12 E4/24 | A4/12 C5/6 E5/6 F5/12 E5/6 D5/6 | E5/36 r/12 |
F5/12 D5/6 F5/6 E5/12 C5/12 | D5/12 B4/6 D5/6 C5/12 A4/12 | B4/6 C5/6 D5/6 B4/6 G#4/12 E4/12 | A4/36 r/12 |
[A.bass]
A2/12 E3/12 A2/12 E3/12 | E2/12 B2/12 E2/12 B2/12 | A2/12 E3/12 D3/12 A2/12 | E2/12 B2/12 E3/12 E2/12 | D3/12 A2/12 C3/12 G2/12 | G2/12 D3/12 A2/12 E3/12 | E2/12 B2/12 E3/12 B2/12 | A2/12 E3/12 A2/24 |
[A.chords]
Am/48 | Em/48 | Am/24 Dm/24 | E/48 | Dm/24 C/24 | G/24 Am/24 | E7/48 | Am/48 |

[B.lead]
E5/24 G5/24 | F5/12 E5/12 D5/24 | C5/24 E5/12 C5/12 | B4/48 | C5/12 D5/12 E5/12 F5/12 | G5/24 E5/24 | F5/12 D5/12 B4/12 G#4/12 | A4/36 r/12 |
[B.bass]
C3/24 G2/24 | G2/24 D3/24 | A2/24 E3/24 | E2/24 B2/24 | A2/24 F2/24 | C3/24 G2/24 | D3/24 E3/24 | A2/48 |
[B.chords]
C/48 | G/48 | Am/48 | E/48 | Am/24 F/24 | C/48 | Dm/24 E7/24 | Am/48 |
`;
// 毒りんごの道: シューマン「勇敢な騎手」
score.apple = `
key: Am
meter: 36
bpm8: 252

[P.lead]
r/30 E4/6 |
[P.chords]
E7/36 |

[A.lead]
A4/6 E4/6 A4/6 C5/6 A4/6 C5/6 | E5/6 C5/6 F5/6 E5/6 C5/6 A4/6 | B4/6 G#4/6 C5/6 B4/6 G#4/6 E4/6 | A4/6 E4/6 C5/6 B4/6 r/6 E4/6 |
A4/6 E4/6 A4/6 C5/6 A4/6 C5/6 | E5/6 C5/6 F5/6 E5/6 C5/6 A4/6 | B4/6 G#4/6 C5/6 B4/6 G#4/6 E4/6 | A4/6 E4/6 G#4/6 A4/6 r/12 |
[A.bass]
A2/18 E3/18 | A2/18 D3/18 | E2/18 E3/18 | A2/18 E2/18 | A2/18 E3/18 | A2/18 D3/18 | E2/18 E3/18 | A2/12 E2/6 A2/18 |
[A.chords]
Am/36 | Am/12 Dm/6 Am/18 | E/12 Am/6 E/18 | Am/18 E/18 | Am/36 | Am/12 Dm/6 Am/18 | E/12 Am/6 E/18 | Am/12 E/6 Am/18 |

[B.lead]
F4/6 C4/6 F4/6 A4/6 F4/6 A4/6 | C5/6 A4/6 D5/6 C5/6 A4/6 F4/6 | G4/6 E4/6 A4/6 G4/6 E4/6 C4/6 | F4/6 C4/6 A4/6 G4/6 r/6 C4/6 |
F4/6 C4/6 F4/6 A4/6 F4/6 A4/6 | C5/6 A4/6 D5/6 C5/6 A4/6 F4/6 | G4/6 E4/6 A4/6 G4/6 E4/6 C4/6 | F4/6 C4/6 E4/6 F4/6 r/6 E4/6 |
[B.bass]
F2/18 C3/18 | F2/18 Bb2/18 | C3/18 G2/18 | F2/18 C3/18 | F2/18 C3/18 | F2/18 Bb2/18 | C3/18 G2/18 | F2/12 C3/6 F2/12 E2/6 |
[B.chords]
F/36 | F/12 Bb/6 F/18 | C7/36 | F/18 C/18 | F/36 | F/12 Bb/6 F/18 | C7/36 | F/12 C7/6 F/12 E7/6 |
`;
// 花の谷: シューマン「見知らぬ国と人々」と、ボヘミアの民謡「ぶんぶんぶん」
score.valley = `
key: G
meter: 24
bpm: 88

[A.lead]
B4/12 G5/12 | F#5/9 E5/3 D5/12 | B4/12 G5/12 | F#5/9 E5/3 D5/12 | B4/12 G5/12 | E5/9 D5/3 C5/12 | A4/12 D5/12 | B4/24 |
[A.bass]
G2/24 | D3/24 | G2/24 | D3/24 | E3/24 | C3/24 | D3/24 | G2/24 |
[A.chords]
G/24 | D7/24 | G/24 | D7/24 | Em/24 | C/24 | D7/24 | G/24 |

[B.lead]
D5/12 C5/12 | B4/24 | A4/6 B4/6 C5/6 A4/6 | G4/24 |
B4/6 C5/6 D5/6 B4/6 | A4/6 B4/6 C5/6 A4/6 | B4/6 C5/6 D5/6 B4/6 | A4/6 B4/6 C5/6 A4/6 |
D5/12 C5/12 | B4/24 | A4/6 B4/6 C5/6 A4/6 | G4/24 |
D5/12 C5/12 | B4/24 | A4/6 B4/6 C5/6 A4/6 | G4/24 |
[B.bass]
G2/12 D3/12 | G2/12 D3/12 | D3/12 A2/12 | G2/24 |
G2/12 D3/12 | D3/12 A2/12 | G2/12 D3/12 | D3/12 A2/12 |
G2/12 D3/12 | G2/12 D3/12 | D3/12 A2/12 | G2/24 |
G2/12 D3/12 | G2/12 D3/12 | D3/12 A2/12 | G2/24 |
[B.chords]
G/24 | G/24 | D7/24 | G/24 |
G/24 | D7/24 | G/24 | D7/24 |
G/24 | G/24 | D7/24 | G/24 |
G/24 | G/24 | D7/24 | G/24 |
[C.lead]
B4/6 C5/6 D5/6 B4/6 | A4/6 B4/6 C5/6 A4/6 | B4/6 C5/6 D5/6 B4/6 | A4/6 B4/6 C5/6 A4/6 |
D5/12 C5/12 | B4/24 | A4/6 B4/6 C5/6 A4/6 | G4/24 |
[C.bass]
G2/12 D3/12 | D3/12 A2/12 | G2/12 D3/12 | D3/12 A2/12 |
G2/12 D3/12 | G2/12 D3/12 | D3/12 A2/12 | G2/24 |
[C.chords]
G/24 | D7/24 | G/24 | D7/24 |
G/24 | G/24 | D7/24 | G/24 |
`;
score.win = `
key: F
meter: 48
bpm: 120

[D.lead]
C5/9 D5/3 C5/6 Bb4/6 A4/6 G4/6 F4/12 | G4/9 A4/3 G4/6 F4/6 E4/6 D4/6 C4/6 r/6 | A4/6 F4/6 C5/12 Bb4/6 G4/6 D5/12 | E5/9 D5/3 C5/9 Bb4/3 A4/6 G4/6 F4/12 |
C4/6 F4/6 A4/6 F4/6 C5/6 C5/6 C5/6 r/6 | C4/6 F4/6 A4/6 F4/6 D5/6 D5/6 D5/6 r/6 | Bb4/6 G4/6 E5/12 C5/6 A4/6 F5/12 | E5/9 D5/3 C5/9 Bb4/3 A4/6 G4/6 F4/12 |
[D.bass]
F2/24 C3/24 | C3/24 G2/24 | F2/24 C3/24 | C3/24 F2/24 | F2/24 C3/24 | F2/24 Bb2/24 | C3/24 F2/24 | C3/24 F2/24 |
[D.chords]
F/24 C7/12 F/12 | C7/48 | F/24 C7/24 | C7/24 F/24 | F/48 | F/24 Bb/24 | C7/24 F/24 | C7/24 F/24 |

[A.lead]
C5/9 D5/3 C5/6 Bb4/6 A4/6 G4/6 F4/12 | [A4 C5 F5]/36 r/12 |
[A.bass]
F2/24 C3/24 | F2/48 |
[A.chords]
F/24 C7/12 F/12 | F/48 |
`;
score.over = `
key: Fm
meter: 48
bpm: 56

[A.lead]
F4/30 E4/6 F4/6 Ab4/6 | C5/6 F5/6 F5/24 E5/6 Db5/6 | C5/6 F4/6 Ab4/12 G4/12 E4/12 | F4/48 |
[A.bass]
F2/48 | Bb2/48 | C3/48 | F2/48 |
[A.chords]
Fm/48 | Bbm/48 | Fm/24 C7/24 | Fm/48 |
`;

const two = (a, b) => [...a, ...b];
export default {
  score,
  band: {
    celesta: { seat: [0.25, 0.5, 0.6] },
    glass: { short: { lo: 60, hi: 100, sec: 2.4, tap: 0.03, parts: [[1, 1, 2], [2.76, 0.28, 1.1], [5.4, 0.1, 0.5]] }, seat: [-0.3, 0.32, 0.7], centre: 79 },
    xylophone: { short: { lo: 55, hi: 103, sec: 0.6, tap: 0.15, parts: [[1, 1, 0.45], [3, 0.35, 0.15], [6.2, 0.12, 0.06]] }, seat: [0.25, 0.42, 0.3], centre: 76 },
    pick: { drum: { sec: 0.3, noise: [0.35, 0.02, 0.6, 1], parts: [[4.2, 0.5, 0.22], [6.9, 0.3, 0.14], [9.7, 0.15, 0.08]] }, seat: [0.35, 0.22, 0.35] },
    stomp: { drum: { sec: 0.35, noise: [0.1, 0.03, 0, 0.15], parts: [[0.18, 1, 0.26], [0.33, 0.3, 0.1]] }, seat: [-0.1, 0.45, 0.2] },
    accordion: { long: { lo: 43, hi: 88, sec: 3, voices: 3, spread: 14, vib: 2, attack: 0.04, amp: (k) => (k % 2 ? 1 : 0.6) / k ** 0.9 }, seat: [0.2, 0.24, 0.3], centre: 64 },
  },
  plan: {
    title: { vol: 1.05, form: [
      { s: 'A', lead: [['horn', -12, 0.85]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345432', 0.4]] },
      { s: 'A', lead: [['violins', 0, 0.6], ['celesta', 12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.4], ['horn', '-------.', 0.22]] },
    ] },
    hall: { vol: 1.2, form: [
      { s: 'A', lead: [['celesta', 0, 0.9]], bass: [['pizz', 0, 0.6]], grid: [['glass', '.23', 0.35, 12]] },
      { s: 'B', lead: [['oboe', 0, 0.6]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123', 0.4], ['triangle', 'x..', 0.3]] },
      { s: 'A', lead: [['flute', 0, 0.6], ['glass', 12, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['celesta', '123', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.55], ['celesta', 12, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123', 0.4], ['timpani', 'o..', 0.3]] },
    ] },
    forest: { vol: 1.3, form: [
      { s: 'A', lead: [['horn', -12, 0.9]], bass: [['pizz', 0, 0.75]], grid: [['clarinet', '.,.,.,', 0.2], ['wood', 'x.....', 0.25]] },
      { s: 'B', lead: [['horn', -12, 0.7], ['flute', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['timpani', 'o.....', 0.3]] },
      { s: 'A', lead: [['oboe', 0, 0.65]], bass: [['bassoon', 0, 0.6]], grid: [['harp', '1.3.5.', 0.35], ['wood', 'x..,..', 0.22]] },
      { s: 'B', lead: [['bassoon', -12, 0.7], ['horn', -12, 0.5]], bass: [['cellos', 0, 0.6]], grid: [['violins', '~', 0.18]] },
    ] },
    house: { vol: 1.2, form: [
      { s: 'A', lead: [['clarinet', 0, 0.8]], bass: [['pizz', 0, 0.8]], grid: [['accordion', '.x.x', 0.3], ['triangle', '...x', 0.3]] },
      { s: 'A', lead: [['oboe', 0, 0.7]], bass: [['bassoon', 0, 0.6]], grid: [['pizz', '.x.x', 0.45], ['wood', 'x.x.', 0.3]] },
      { s: 'B', lead: [['horn', 0, 0.75]], bass: [['pizz', 0, 0.8]], grid: [['accordion', '.x.x', 0.3], ['wood', 'x.x.', 0.3]] },
      { s: 'D', lead: [['flute', 0, 0.55], ['clarinet', 0, 0.6]], bass: [['pizz', 0, 0.8]], grid: [['accordion', '.x.x', 0.32], ['tambourine', '..x...x.', 0.3], ['stomp', 'x...x...', 0.35]] },
      { s: 'D', lead: [['violins', 0, 0.65], ['glock', 12, 0.25]], bass: [['cellos', 0, 0.6]], grid: [['horn', '.x.x', 0.28], ['tambourine', '..x...xx', 0.3], ['stomp', 'x...x...', 0.4]] },
    ] },
    mine: { vol: 1.1, form: [
      { s: 'A', lead: [['bassoon', -12, 0.8], ['xylophone', 0, 0.45]], bass: [['pizz', 0, 0.8]], grid: [['pick', '..x...x.', 0.7], ['stomp', 'x...x...', 0.5]] },
      { s: 'B', lead: [['horn', -12, 0.85]], bass: [['cellos', 0, 0.65]], grid: [['pick', '..x...xx', 0.65], ['stomp', 'x...x...', 0.5], ['glock', '.1.3.5.3', 0.2, 12]] },
      { s: 'A', lead: [['clarinet', 0, 0.6], ['celesta', 12, 0.45]], bass: [['bassoon', 0, 0.6]], grid: [['pick', 'x.,.x.,.', 0.5], ['pizz', '.x.x', 0.35]] },
      { s: 'B', lead: [['trumpet', -12, 0.55], ['violins', 0, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['pick', '..x...xx', 0.65], ['timpani', 'o...f...', 0.35]] },
    ] },
    apple: { vol: 1.1, loop: 1, form: [
      { s: 'P', lead: [['xylophone', 0, 0.7]] },
      { s: 'A', lead: [['xylophone', 0, 0.75], ['clarinet', 0, 0.45]], bass: [['pizz', 0, 0.8]], grid: [['violins', '.,,.,,', 0.22, 0], ['wood', 'x..x..', 0.3]] },
      { s: 'B', lead: [['bassoon', -12, 0.8], ['cellos', -12, 0.45]], bass: [['pizz', 0, 0.7]], grid: [['violins', '.,,.,,', 0.2], ['triangle', 'x.....', 0.3]] },
      { s: 'A', lead: [['oboe', 0, 0.6], ['violins', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135135', 0.3], ['snare', 'x,,x,,', 0.2]] },
      { s: 'B', lead: [['horn', -12, 0.75], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['timpani', 'o..f..', 0.35], ['tambourine', '..x..x', 0.25]] },
    ] },
    valley: { form: [
      { s: 'A', lead: [['flute', 0, 0.75]], bass: [['pizz', 0, 0.65]], grid: [['harp', '123123', 0.4]] },
      { s: 'A', lead: [['violins', 0, 0.6]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123123', 0.4], ['celesta', '1..3..', 0.2, 12]] },
      { s: 'B', lead: [['oboe', 0, 0.65]], bass: [['pizz', 0, 0.65]], grid: [['harp', '1.3.', 0.4], ['triangle', 'x...', 0.2]] },
      { s: 'C', lead: [['horn', -12, 0.7], ['clarinet', 0, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['violins', '-', 0.2]] },
      { s: 'B', bars: 8, lead: [['violins', 0, 0.6], ['glock', 12, 0.25]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.', 0.4], ['horn', '-.', 0.2]] },
    ] },
    win: { fresh: true, last: true, form: [
      { s: 'D', lead: [['violins', 0, 0.75], ['trumpet', 0, 0.4], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['horn', '.x.x', 0.3], ['tambourine', 'x.x.x.x.', 0.3], ['stomp', 'x...x...', 0.4]] },
      { s: 'D', bars: 8, lead: [['flute', 0, 0.6], ['clarinet', 0, 0.6]], bass: [['pizz', 0, 0.8]], grid: [['accordion', '.x.x', 0.32], ['triangle', '...x', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.8], ['trumpet', 0, 0.45], ['glock', 12, 0.45]], bass: [['cellos', 0, 0.75]], grid: [['timpani', 'r...o...', 0.4]] },
    ] },
    over: { fresh: true, form: [{ s: 'A', lead: [['oboe', 0, 0.65]], bass: [['cellos', 0, 0.55]], grid: [['celesta', '1...', 0.3]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'title';
    if (ball.vy < -6) return null;
    const { x, y, z } = ball;
    if (y > 27.5) return 'hall';
    if (x > 58.5) return 'valley';
    if (x > 26.5) return z < 30 ? 'apple' : 'mine';
    return z > 24.5 && x > 6 ? 'house' : 'forest';
  },
  world: { air: ['wind', 'birds'], space: 0.35 },
  bridge: { run: 'harp', hold: [['horn', 0.2]], roll: 'timpani', swell: 'swell' },
  sounds: {
    check: (s, t) => [1047, 1319, 1568, 2093].forEach((f, i) => s.voice('box', f, t + i * 0.07, 1.1, 0.7)),
    ding: (s, t) => { s.voice('glass', 1568, t, 1.6, 0.6); s.voice('glass', 2350, t + 0.05, 1.2, 0.35); },
    ride: (s, t) => [392, 523, 392].forEach((f, i) => s.voice('pluck', f, t + i * 0.1, 0.7, 0.6)),
    jelly: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(150, t, 0.22, 0.25 * k + 0.08, 'sine', 330); s.burst(t, 0.1, 0.2 * k, 900); },
    splash: (s, t) => { s.burst(t, 0.45, 0.35, 1800); [2093, 1568, 2637].forEach((f, i) => s.voice('glass', f, t + 0.05 + i * 0.09, 0.7, 0.3)); },
    goal: (s, t) => [523, 659, 784, 1047, 1319].forEach((f, i) => s.voice('harp', f, t + i * 0.09, 1.6, 0.8)),
    'hit:silver': (s, t, v) => s.voice('glass', 1760, t, 0.5, Math.min(v / 9, 1) * 0.5),
  },
};
