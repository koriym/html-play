// 水車の鍛冶場: 水の流れの弦と、金床の拍
const trout = `
key: D
meter: 24
bpm: 72

[I.lead]
r/24 | r/18 A4/6 |
[I.bass]
D3/12 A2/12 | D3/12 A2/12 |
[I.chords]
D/24 | A7/24 |

[A.lead]
D5/6 D5/6 F#5/6 F#5/6 | D5/6 A4/12 A4/6 | A4/9 A4/3 E5/3 D5/3 C#5/3 B4/3 | A4/18 A4/6 |
D5/6 D5/6 F#5/6 F#5/6 | D5/6 A4/12 A4/6 | A4/6 G#4/3 A4/3 E5/6 G#4/6 | A4/18 A4/6 |
[A.counter]
F#4/24 | F#4/24 | G4/24 | F#4/24 | F#4/24 | F#4/24 | G4/24 | F#4/24 |
[A.bass]
D3/12 A2/12 | D3/12 F#3/12 | A2/12 E3/12 | D3/12 A2/12 | D3/12 A2/12 | D3/12 F#3/12 | A2/12 E3/12 | D3/12 D3/12 |
[A.chords]
D/24 | D/24 | A7/24 | D/24 | D/24 | D/24 | A7/24 | D/24 |

[B.lead]
B4/6 B4/6 D5/6 B4/6 | C#5/6 E5/12 C#5/6 | D5/6 F#5/6 E5/6 D5/6 | C#5/18 A4/6 |
B4/6 D5/6 G5/6 F#5/6 | F#5/6 E5/6 D5/6 A4/6 | B4/6 C#5/6 E5/6 C#5/6 | D5/18 A4/6 |
[B.counter]
G4/24 | A4/24 | F#4/12 G#4/12 | G4/24 | G4/24 | F#4/24 | G4/24 | F#4/24 |
[B.bass]
G2/12 D3/12 | A2/12 E3/12 | D3/12 E3/12 | A2/12 E3/12 | G2/12 B2/12 | D3/12 F#3/12 | A2/12 A2/12 | D3/12 A2/12 |
[B.chords]
G/24 | A/24 | D/12 E7/12 | A7/24 | G/24 | D/24 | A7/24 | D/24 |
`;

// 樋をつたう水（自作）
const flume = `
key: G
meter: 36
bpm8: 190

[A.lead]
D5/12 B4/6 G5/12 F#5/6 | E5/12 C5/6 E5/18 | D5/6 G5/6 B5/6 A5/12 G5/6 | F#5/18 D5/18 |
E5/12 G5/6 C6/12 B5/6 | A5/6 B5/6 G5/6 D5/18 | E5/12 A5/6 G5/6 F#5/6 E5/6 | F#5/6 E5/6 F#5/6 G5/18 |
[A.counter]
B4/36 | G4/36 | B4/36 | A4/36 | G4/36 | B4/36 | C5/36 | A4/18 B4/18 |
[A.bass]
G2/18 D3/18 | C3/18 G2/18 | G2/18 D3/18 | D3/18 A2/18 | C3/18 G2/18 | G2/18 B2/18 | A2/18 E3/18 | D3/18 G2/18 |
[A.chords]
G/36 | C/36 | G/36 | D/36 | C/36 | G/36 | Am/36 | D7/18 G/18 |

[B.lead]
B5/18 G5/12 E5/6 | F#5/12 A5/6 C6/18 | B5/12 G5/6 D5/12 G5/6 | A5/36 |
G5/12 E5/6 B5/18 | A5/12 F#5/6 D6/18 | C6/6 B5/6 A5/6 F#5/6 A5/6 F#5/6 | G5/36 |
[B.counter]
G4/36 | A4/36 | G4/36 | F#4/36 | G4/36 | F#4/36 | E4/18 A4/18 | B4/36 |
[B.bass]
E2/18 B2/18 | D3/18 A2/18 | G2/18 D3/18 | D3/18 A2/18 | E2/18 B2/18 | D3/18 F#2/18 | C3/18 D3/18 | G2/36 |
[B.chords]
Em/36 | D/36 | G/36 | D/36 | Em/36 | D/36 | C/18 D7/18 | G/36 |
`;

// 炉の口（自作）。低い弦の刻みの上に、重い金管
const furnace = `
key: Dm
meter: 48
bpm: 96

[I.bass]
D2/12 D2/12 D2/12 D2/12 | D2/12 D2/12 C#2/12 C#2/12 |
[I.chords]
Dm/48 | A7/48 |

[A.lead]
D4/18 D4/6 A4/24 | Bb4/18 A4/6 G4/12 F4/12 | E4/12 F4/12 G4/12 A4/12 | F4/12 E4/12 D4/24 |
D4/18 D4/6 A4/24 | D5/18 C5/6 Bb4/12 A4/12 | G4/12 Bb4/12 E4/12 G4/12 | A4/48 |
[A.counter]
A3/48 | D4/48 | C#4/48 | A3/48 | A3/48 | F4/48 | D4/48 | C#4/48 |
[A.bass]
D2/12 A2/12 D2/12 A2/12 | G2/12 D3/12 G2/12 D3/12 | A2/12 E3/12 A2/12 E3/12 | D2/12 A2/12 D2/12 A2/12 | D2/12 A2/12 D2/12 A2/12 | Bb2/12 F3/12 Bb2/12 F3/12 | G2/12 D3/12 G2/12 D3/12 | A2/12 A2/12 G2/12 E2/12 |
[A.chords]
Dm/48 | Gm/48 | A7/48 | Dm/48 | Dm/48 | Bb/48 | Gm/48 | A7/48 |

[B.lead]
F5/24 E5/12 D5/12 | C5/18 Bb4/6 A4/24 | Bb4/12 C5/12 D5/12 F5/12 | E5/48 |
F5/24 A5/12 G5/12 | F5/18 E5/6 D5/24 | Bb4/12 D5/12 C#5/12 E5/12 | D5/36 r/12 |
[B.counter]
A4/48 | F4/48 | F4/48 | A4/48 | C5/48 | A4/48 | G4/24 G4/24 | F4/48 |
[B.bass]
D3/24 A2/24 | F2/24 C3/24 | Bb2/24 F2/24 | A2/24 E2/24 | F2/24 C3/24 | D3/24 A2/24 | G2/24 A2/24 | D2/48 |
[B.chords]
Dm/48 | F/48 | Bb/48 | A/48 | F/48 | Dm/48 | Gm/24 A7/24 | Dm/48 |
`;

// 槌の歌（自作）。働く行進
const forge = `
key: C
meter: 48
bpm: 112

[A.lead]
G4/12 C5/18 C5/6 E5/12 | D5/12 G5/24 F5/12 | E5/18 D5/6 C5/12 E5/12 | D5/36 G4/12 |
G4/12 C5/18 C5/6 E5/12 | F5/12 A5/24 F5/12 | E5/12 G5/12 D5/18 B4/6 | C5/36 r/12 |
[A.counter]
E4/48 | B4/48 | G4/48 | B4/48 | E4/48 | A4/48 | G4/24 F4/24 | E4/48 |
[A.bass]
C3/24 G2/24 | G2/24 D3/24 | C3/24 G2/24 | G2/24 B2/24 | C3/24 E3/24 | F3/24 C3/24 | G2/24 G2/24 | C3/24 G2/24 |
[A.chords]
C/48 | G/48 | C/48 | G/48 | C/48 | F/48 | C/24 G7/24 | C/48 |

[B.lead]
E5/6 E5/6 E5/12 C5/12 A4/12 | F5/6 F5/6 F5/12 D5/24 | G5/6 G5/6 G5/12 E5/12 C5/12 | A5/12 G5/12 F#5/12 D5/12 |
G5/18 E5/6 C5/12 G5/12 | A5/18 F5/6 C5/24 | B4/12 D5/12 G5/12 B5/12 | C6/36 r/12 |
[B.counter]
C5/48 | A4/48 | C5/48 | C5/48 | E5/48 | C5/48 | D5/48 | E5/48 |
[B.bass]
A2/24 E3/24 | D3/24 A2/24 | C3/24 G2/24 | D3/24 D3/24 | C3/24 E3/24 | F3/24 A2/24 | G2/24 D3/24 | C3/24 C2/24 |
[B.chords]
Am/48 | Dm/48 | C/48 | D7/48 | C/48 | F/48 | G7/48 | C/48 |
`;

// ふいごのワルツ（自作）。吸って吐く2小節ずつ
const bellows = `
key: Am
meter: 36
bpm: 126

[A.lead]
E5/24 A5/12 | G#5/24 E5/12 | F5/12 E5/12 D5/12 | E5/36 |
D5/24 F5/12 | E5/24 C5/12 | B4/12 D5/12 G#4/12 | A4/36 |
C5/12 E5/12 A5/12 | B5/24 G#5/12 | C6/12 B5/12 A5/12 | B5/36 |
F5/12 A5/12 D6/12 | C6/24 A5/12 | B5/12 G#5/12 E5/12 | A5/36 |
[A.counter]
C4/36 | B3/36 | A3/36 | C4/36 | A3/36 | A3/36 | B3/36 | C4/36 | E4/36 | E4/36 | E4/36 | E4/36 | F4/36 | E4/36 | D4/36 | C4/36 |
[A.bass]
A2/36 | E2/36 | D3/36 | A2/36 | D3/36 | A2/36 | E2/36 | A2/36 | A2/36 | E2/36 | A2/36 | E2/36 | D3/36 | A2/36 | E2/36 | A2/36 |
[A.chords]
Am/36 | E7/36 | Dm/36 | Am/36 | Dm/36 | Am/36 | E7/36 | Am/36 | Am/36 | E/36 | Am/36 | E7/36 | Dm/36 | Am/36 | E7/36 | Am/36 |

[B.lead]
G5/24 E5/12 | C5/24 E5/12 | F5/24 D5/12 | B4/36 |
E5/24 G5/12 | A5/24 C6/12 | B5/12 A5/12 F#5/12 | G#5/36 |
[B.counter]
E4/36 | E4/36 | F4/36 | D4/36 | G4/36 | E4/36 | D#4/36 | E4/36 |
[B.bass]
C3/36 | C3/36 | D3/36 | G2/36 | C3/36 | A2/36 | B2/36 | E2/36 |
[B.chords]
C/36 | C/36 | Dm/36 | G/36 | C/36 | Am/36 | B7/36 | E7/36 |
`;

// 夕暮れの橋: シューベルト「菩提樹」の旋律をもとにした編曲と、自作の中間部
const bridgeSong = `
key: C
meter: 36
bpm: 78

[I.lead]
r/36 | r/24 G4/12 |
[I.bass]
C3/36 | G2/36 |
[I.chords]
C/36 | G7/36 |

[A.lead]
G4/9 E4/3 E4/12 E4/12 | E4/12 C4/12 r/9 C4/3 | D4/9 E4/3 F4/12 E4/12 | D4/24 G4/12 |
G4/9 E4/3 E4/12 E4/12 | E4/12 C4/12 E4/9 F4/3 | G4/12 G4/9 A4/3 F4/9 D4/3 | C4/24 G4/12 |
[A.counter]
E3/36 | E3/36 | B3/36 | B3/36 | E3/36 | G3/36 | B3/36 | E3/36 |
[A.bass]
C3/36 | C3/36 | G2/36 | G2/36 | C3/36 | C3/36 | G2/36 | C3/36 |
[A.chords]
C/36 | C/36 | G7/36 | G/36 | C/36 | C/36 | C/12 G7/24 | C/36 |

[B.lead]
A4/18 B4/6 C5/12 | B4/18 A4/6 G4/12 | A4/12 F4/12 A4/12 | G4/36 |
C5/18 B4/6 A4/12 | G4/18 E4/6 C5/12 | B4/12 A4/12 D4/12 | C4/36 |
[B.counter]
F4/36 | E4/36 | C4/36 | E4/36 | E4/36 | E4/36 | F4/36 | E4/36 |
[B.bass]
F2/36 | C3/36 | D3/36 | C3/36 | A2/36 | C3/36 | G2/36 | C3/36 |
[B.chords]
F/36 | C/36 | Dm/36 | C/36 | Am/36 | C/36 | G7/36 | C/36 |
`;

const win = `
key: D
meter: 48
bpm: 112

[A.lead]
A4/6 D5/6 F#5/6 A5/6 D6/12 A5/12 | B5/12 G5/12 A5/12 C#6/12 | [F#5 A5 D6]/24 r/12 [F#5 A5 D6]/12 | [F#5 A5 D6]/48 |
[A.bass]
D3/24 A2/24 | G2/24 A2/24 | D3/24 A2/24 | D2/48 |
[A.chords]
D/48 | G/24 A7/24 | D/48 | D/48 |
`;

const over = `
key: Dm
meter: 48
bpm: 66

[A.lead]
A4/24 G4/24 | F4/24 E4/24 | D4/48 |
[A.bass]
D3/24 Bb2/24 | G2/24 A2/24 | D2/48 |
[A.chords]
Dm/24 Bb/24 | Gm/24 A7/24 | Dm/48 |
`;

const anvil = (p, v = 0.5) => ['anvil', p, v];

export default {
  band: {
    anvil: { drum: { sec: 0.7, noise: [0.35, 0.015, 0.6, 1], parts: [[2.63, 0.8, 0.5], [4.19, 0.6, 0.35], [6.71, 0.45, 0.22], [9.4, 0.25, 0.12]] }, seat: [0.3, 0.34, 0.35] },
    puff: { drum: { sec: 0.6, noise: [0.7, 0.3, 0.05, 0.25], parts: [] }, seat: [-0.3, 0.35, 0.25] },
    // 打弦琴。水のきらめき
    dulcimer: { short: { lo: 48, hi: 100, sec: 1.6, tap: 0.1, parts: [[1, 1, 1.1], [1.004, 0.5, 1], [2, 0.55, 0.7], [3, 0.3, 0.4], [4.01, 0.15, 0.25]] }, seat: [-0.25, 0.42, 0.45], centre: 71 },
    handbell: { short: { lo: 55, hi: 100, sec: 2.6, tap: 0.06, parts: [[1, 1, 2.2], [2.76, 0.35, 1], [5.4, 0.15, 0.4]] }, seat: [0.2, 0.36, 0.55], centre: 76 },
    fiddle: { long: { lo: 55, hi: 96, sec: 3, voices: 2, spread: 9, vib: 16, attack: 0.05, hiss: 0.03, amp: (k) => 1 / k ** 0.9 * (k % 4 === 0 ? 0.4 : 1) }, seat: [-0.2, 0.36, 0.35], centre: 74 },
    accordion: { long: { lo: 43, hi: 88, sec: 3, voices: 3, spread: 14, vib: 2, attack: 0.05, amp: (k) => (k % 2 ? 1 : 0.6) / k ** 1.1 }, seat: [0.2, 0.28, 0.3], centre: 64 },
  },
  score: { source: trout, flume, furnace, forge, bellows, bridge: bridgeSong, win, over },
  plan: {
    source: {
      vol: 1.4, loop: 1,
      form: [
        { s: 'I', lead: [['clarinet', 0, 0.7]], bass: [['pizz', 0, 0.7]], grid: [['dulcimer', '135313', 0.45]] },
        { s: 'A', lead: [['clarinet', 0, 0.85]], bass: [['pizz', 0, 0.7]], grid: [['dulcimer', '135313', 0.4]] },
        { s: 'B', lead: [['flute', 0, 0.75]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1353', 0.45]] },
        { s: 'A', lead: [['fiddle', 0, 0.75]], counter: [['clarinet', 0, 0.4]], bass: [['pizz', 0, 0.75]], grid: [['dulcimer', '12345432', 0.35], ['wood', '..x...x.', 0.35]] },
        { s: 'B', lead: [['oboe', 0, 0.7], ['glock', 12, 0.2]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['dulcimer', '1.3.5.3.', 0.45]] },
      ],
    },
    flume: {
      vol: 1.4,
      form: [
        { s: 'A', lead: [['flute', 0, 0.8]], bass: [['pizz', 0, 0.75]], grid: [['harp', '135531', 0.45]] },
        { s: 'B', lead: [['violins', 0, 0.65]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.5]], grid: [['dulcimer', '135135', 0.4], ['triangle', 'x.....', 0.35]] },
        { s: 'A', lead: [['fiddle', 0, 0.75]], counter: [['clarinet', 0, 0.45]], bass: [['pizz', 0, 0.75]], grid: [['dulcimer', '153535', 0.4], ['wood', 'x..,..', 0.35]] },
        { s: 'B', lead: [['oboe', 0, 0.7], ['handbell', 0, 0.35]], counter: [['violins', 0, 0.3]], bass: [['bassoon', 0, 0.5]], grid: [['celesta', '135531', 0.3], ['harp', '1..3..', 0.4]] },
      ],
    },
    furnace: {
      vol: 1.25, loop: 1,
      form: [
        { s: 'I', bass: [['cellos', 0, 0.8, 's']], grid: [anvil('x.....x.', 0.5), ['timpani', 'x...x...', 0.45]] },
        { s: 'A', lead: [['horn', 0, 0.85]], counter: [['trombone', 0, 0.35]], bass: [['cellos', 0, 0.75, 's']], grid: [anvil('..x...x,', 0.5), ['timpani', 'x.......', 0.45]] },
        { s: 'B', lead: [['violins', 0, 0.7]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.7]], grid: [anvil('x..x..x.', 0.4), ['snare', ',,x,,,x,', 0.22]] },
        { s: 'A', lead: [['trumpet', 0, 0.6], ['horn', 0, 0.5]], counter: [['violins', 12, 0.3, 't']], bass: [['bassoon', 0, 0.5, 's'], ['cellos', 0, 0.6, 's']], grid: [anvil('x,..x,x.', 0.55), ['timpani', 'x...x...', 0.45], ['cymbal', 'x.......|........', 0.25]] },
        { s: 'B', lead: [['oboe', 0, 0.75]], counter: [['accordion', 0, 0.3]], bass: [['pizz', 0, 0.8]], grid: [anvil('..x.....', 0.45), ['harp', '1.3.5.3.', 0.35]] },
      ],
    },
    forge: {
      vol: 1.3,
      form: [
        { s: 'A', lead: [['trumpet', 0, 0.6]], bass: [['cellos', 0, 0.7, 's']], grid: [anvil('..x...x.', 0.55), ['horn', '.x.x.x.x', 0.22]] },
        { s: 'B', lead: [['fiddle', 0, 0.8]], counter: [['horn', -12, 0.35]], bass: [['pizz', 0, 0.8]], grid: [anvil('x.,.x.,,', 0.45), ['accordion', '.x.x.x.x', 0.22]] },
        { s: 'A', lead: [['violins', 0, 0.7], ['flute', 12, 0.3]], counter: [['trombone', -12, 0.35]], bass: [['cellos', 0, 0.7, 's']], grid: [anvil('x...x.x.', 0.5), ['snare', 'x.,,x.,,', 0.28], ['timpani', 'x...x...', 0.35]] },
        { s: 'B', lead: [['trumpet', 0, 0.55], ['handbell', 0, 0.35]], counter: [['violins', 0, 0.3]], bass: [['bassoon', 0, 0.55, 's']], grid: [anvil('..x...xx', 0.5), ['triangle', 'x.......', 0.35]] },
      ],
    },
    bellows: {
      vol: 1.65,
      form: [
        { s: 'A', lead: [['accordion', 0, 0.75]], bass: [['pizz', 0, 0.8]], grid: [['puff', 'x..|...', 0.45], ['harp', '.35', 0.3]] },
        { s: 'B', lead: [['clarinet', 0, 0.8]], counter: [['bassoon', 0, 0.4]], bass: [['pizz', 0, 0.75]], grid: [['accordion', '.xx', 0.2], ['puff', 'x..|...', 0.35], anvil('..x|...', 0.3)] },
        { s: 'A', lead: [['fiddle', 0, 0.75]], counter: [['accordion', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['dulcimer', '.35', 0.4], anvil('x..|..,', 0.3), ['puff', '...|x..', 0.35]] },
      ],
    },
    bridge: {
      vol: 1.35, loop: 1,
      form: [
        { s: 'I', lead: [['horn', 0, 0.6]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1.3.5.', 0.45]] },
        { s: 'A', lead: [['horn', 0, 0.8]], bass: [['cellos', 0, 0.5]], grid: [['harp', '135531', 0.35]] },
        { s: 'B', lead: [['violins', 12, 0.65]], counter: [['clarinet', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['dulcimer', '135', 0.35]] },
        { s: 'A', lead: [['box', 12, 0.75], ['flute', 12, 0.3]], counter: [['cellos', 0, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['celesta', '135531', 0.3], ['triangle', 'x..', 0.25]] },
        { s: 'B', lead: [['oboe', 12, 0.65]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135', 0.4], ['handbell', 'x..', 0.25]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['trumpet', -12, 0.6], ['handbell', 0, 0.6], ['violins', 0, 0.5]], bass: [['cellos', 0, 0.7]], grid: [anvil('x.x.x...', 0.45), ['cymbal', '........|........|x.......', 0.3]] }] },
    over: { fresh: true, last: true, form: [{ s: 'A', lead: [['horn', 0, 0.8]], bass: [['cellos', 0, 0.7]], grid: [['puff', 'x.......', 0.4], anvil('....,...', 0.3)] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'menu' || mode === 'level') return 'source';
    if (mode !== 'play' || ball.vy < -6) return null;
    if (ball.z > 24) return 'bridge';
    if (ball.z > 18) return 'bellows';
    if (ball.z > 8) return 'forge';
    return ball.x > 21 ? 'furnace' : ball.x > 11 ? 'flume' : 'source';
  },
  world: { air: ['rain', 'crickets'], space: 0.3 },
  bridge: { run: 'dulcimer', hold: [['violins', 0.2]], roll: 'timpani', swell: 'swell' },
  sounds: {
    // 石に当たる鈍い音
    hit: (s, t, v) => { const g = Math.min(v / 9, 1); s.tone(170, t, 0.11, 0.35 * g, 'sine', 90); s.burst(t, 0.05, 0.3 * g, 1800); },
    bump: (s, t, v) => { const g = Math.min(v / 9, 1); s.tone(130, t, 0.14, 0.45 * g, 'sine', 65); s.burst(t, 0.08, 0.25 * g, 500); },
    clack: (s, t, v) => { const g = Math.min(v / 9, 1); [1760, 2790].forEach((f) => s.tone(f, t, 0.25, 0.12 * g, 'sine', f * 0.99)); s.burst(t, 0.02, 0.25 * g, 4000); },
    // ふいごの一吹き
    spring: (s, t) => { s.breath(t, 0.7, 0.9, 300, 2600, 0.9); s.tone(110, t, 0.5, 0.5, 'sine', 520); },
    // 水車の腕がきしんで回る
    swing: (s, t) => { s.burst(t, 0.3, 0.3, 800); s.tone(96, t, 0.3, 0.25, 'sawtooth', 130); },
    // 水の力の大槌
    strike: (s, t) => { s.tone(72, t, 0.35, 0.9, 'sine', 34); s.burst(t, 0.06, 0.7, 4500); [1150, 1840, 2920, 4100].forEach((f, i) => s.tone(f, t, 1.2 - i * 0.22, 0.14, 'sine', f * 0.99)); },
    splash: (s, t, v) => { const p = Math.min(1, 0.3 + v / 9); s.burst(t, 0.6 * p + 0.15, 0.65 * p, 2400); [420, 640, 520].forEach((f, i) => s.tone(f, t + 0.06 + i * 0.09, 0.12, 0.18 * p, 'sine', f * 1.7)); },
    check: (s, t) => [0, 0.14].forEach((d, i) => [1320, 2110, 3360].forEach((f) => s.tone(f * (1 + i * 0.125), t + d, 0.5, 0.1, 'sine'))),
    goal: (s, t) => {
      [587, 740, 880, 1175].forEach((f, i) => s.voice('glass', f, t + i * 0.12, 1.2, 0.9));
      [0, 0.18, 0.36].forEach((d) => [1175, 2190, 3470].forEach((f) => s.tone(f, t + 0.45 + d, 0.6, 0.09, 'sine')));
    },
    timeup: (s, t) => { s.breath(t, 1.4, 0.7, 2000, 200, 0.9); s.tone(220, t, 1.3, 0.3, 'triangle', 70); },
  },
};
