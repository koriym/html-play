// 「猫の江戸、骨の夜」の曲。お江戸日本橋(古謡)、グノー「操り人形の葬送行進曲」、ベートーヴェン交響曲第5番。
// どれも記憶で書き、譜面とは照合していない。
const town = `
key: C
meter: 48
bpm: 112

[A.lead]
G4/12 A4/12 C5/12 C5/12 | D5/12 C5/6 A4/6 G4/24 | A4/12 C5/12 D5/12 E5/12 | D5/36 r/12 |
E5/12 G5/12 E5/12 D5/12 | C5/12 D5/6 C5/6 A4/24 | G4/12 A4/6 C5/6 D5/12 C5/6 A4/6 | G4/36 r/12 |
[A.bass]
C3/24 G3/24 | C3/24 G3/24 | F3/24 C3/24 | G2/24 D3/24 | C3/24 G3/24 | A2/24 E3/24 | F3/24 G3/24 | C3/24 G2/24 |
[A.chords]
C/48 | C/48 | F/48 | G/48 | C/48 | Am/48 | F/24 G/24 | C/48 |

[B.lead]
E5/6 E5/6 D5/12 C5/12 D5/12 | E5/24 r/24 | C5/6 D5/6 C5/12 A4/12 C5/12 | G4/36 r/12 |
E5/6 E5/6 D5/12 C5/12 D5/12 | E5/12 G5/12 A5/24 | G5/12 E5/6 D5/6 C5/12 D5/12 | C5/36 r/12 |
[B.bass]
C3/24 G3/24 | C3/24 E3/24 | F3/24 C3/24 | C3/24 G2/24 | C3/24 G3/24 | A2/24 F3/24 | G2/24 D3/24 | C3/48 |
[B.chords]
C/48 | C/48 | F/48 | C/48 | C/48 | Am/24 F/24 | G7/48 | C/48 |
`;
const bone = `
key: Dm
meter: 36
bpm8: 176

[A.lead]
D5/12 C#5/6 D5/12 E5/6 | F5/12 E5/6 D5/12 A4/6 | A#4/12 A4/6 G4/12 F4/6 | E4/18 A4/12 A4/6 |
D5/12 C#5/6 D5/12 E5/6 | F5/12 G5/6 A5/18 | A#5/6 A5/6 G5/6 F5/6 E5/6 C#5/6 | D5/24 r/12 |
[A.bass]
D2/18 A2/18 | D2/18 A2/18 | G2/18 D2/18 | A2/18 E2/18 | D2/18 A2/18 | D2/18 F2/18 | G2/18 A2/18 | D2/18 D2/18 |
[A.chords]
Dm/36 | Dm/36 | Gm/36 | A7/36 | Dm/36 | Dm/36 | Gm/18 A7/18 | Dm/36 |

[B.lead]
F5/6 F5/6 F5/6 F5/12 G5/6 | A5/18 F5/18 | G5/6 G5/6 G5/6 G5/12 A5/6 | A#5/18 G5/18 |
A5/6 G5/6 F5/6 E5/6 F5/6 G5/6 | F5/12 E5/6 D5/18 | A4/6 C#5/6 E5/6 G5/12 F5/6 | D5/24 r/12 |
[B.bass]
F2/18 C3/18 | F2/18 A2/18 | C3/18 G2/18 | G2/18 D3/18 | F2/18 C3/18 | A#2/18 D3/18 | A2/18 E3/18 | D2/36 |
[B.chords]
F/36 | F/36 | C7/36 | Gm/36 | F/36 | Bb/18 Dm/18 | A7/36 | Dm/36 |
`;
const fate = `
key: Cm
meter: 24
bpm: 190

[A.lead]
r/6 G4/6 G4/6 G4/6 | Eb4/24 | r/6 F4/6 F4/6 F4/6 | D4/24 | D4/24 |
r/6 G4/6 G4/6 G4/6 | Eb4/6 Ab4/6 Ab4/6 Ab4/6 | G4/6 Eb5/6 Eb5/6 Eb5/6 | C5/24 |
r/6 G4/6 G4/6 G4/6 | D4/6 Ab4/6 Ab4/6 Ab4/6 | G4/6 F5/6 F5/6 F5/6 | D5/24 |
r/6 G5/6 G5/6 F5/6 | Eb5/6 G5/6 G5/6 F5/6 | Eb5/6 G5/6 G5/6 F5/6 | Eb5/12 C5/12 | G5/24 |
[A.counter]
r/6 G3/6 G3/6 G3/6 | Eb3/24 | r/6 F3/6 F3/6 F3/6 | D3/24 | D3/24 |
r/24 | C4/24 | C4/24 | Eb4/24 |
r/24 | B3/24 | B3/24 | G4/24 |
Eb4/24 | C4/24 | Eb4/24 | G4/12 Eb4/12 | B4/24 |
[A.bass]
r/6 G2/6 G2/6 G2/6 | Eb2/24 | r/6 F2/6 F2/6 F2/6 | D2/24 | D2/24 |
C3/12 r/12 | C3/12 r/12 | C3/12 r/12 | C3/12 G2/12 |
B2/12 r/12 | B2/12 r/12 | B2/12 r/12 | B2/12 G2/12 |
C3/12 G2/12 | C3/12 G2/12 | C3/12 G2/12 | C3/12 C3/12 | G2/24 |
[A.chords]
Cm/24 | Cm/24 | G7/24 | G7/24 | G7/24 |
Cm/24 | Cm/24 | Cm/24 | Cm/24 |
G7/24 | G7/24 | G7/24 | G7/24 |
Cm/24 | Cm/24 | Cm/24 | Cm/24 | G/24 |

[B.lead]
r/6 Bb4/6 Bb4/6 Bb4/6 | Eb4/24 | F4/24 | Bb3/24 |
Bb4/12 Eb5/12 | D5/12 Eb5/12 | F5/12 C5/12 | C5/12 Bb4/12 |
Bb5/12 Eb6/12 | D6/12 Eb6/12 | F6/12 C6/12 | C6/12 Bb5/12 |
[B.counter]
r/24 | Bb3/24 | D4/24 | D4/24 |
G4/24 | F4/12 G4/12 | Ab4/24 | Ab4/12 G4/12 |
G4/24 | F4/12 G4/12 | Ab4/24 | D4/24 |
[B.bass]
r/24 | Eb3/24 | Bb2/24 | Bb2/24 |
r/6 Bb2/6 Bb2/6 Bb2/6 | Eb3/24 | r/6 Bb2/6 Bb2/6 Bb2/6 | D3/24 |
r/6 Eb3/6 Eb3/6 Eb3/6 | G3/24 | r/6 D3/6 D3/6 D3/6 | Bb2/24 |
[B.chords]
Eb/24 | Eb/24 | Bb7/24 | Bb7/24 |
Eb/24 | Bb7/12 Eb/12 | Bb7/24 | Bb7/12 Eb/12 |
Eb/24 | Bb7/12 Eb/12 | Bb7/24 | Bb7/24 |
`;
export default {
  score: { town, bone, fate },
  plan: {
    // 長屋の朝と町: 箏と尺八。二回目から鼓が入る
    main: {
      score: 'town', vol: 0.95,
      form: [
        { s: 'A', lead: [['koto', 0, 0.9]], bass: [['pizz', 0, 0.5]] },
        { s: 'B', lead: [['shakuhachi', 0, 0.7]], bass: [['pizz', 0, 0.55]], grid: [['koto', '1.3.5.3.', 0.35], ['wood', 'x...x.x.', 0.35]] },
        { s: 'A', lead: [['shakuhachi', 0, 0.75], ['koto', 0, 0.45]], bass: [['pizz', 0, 0.6]], grid: [['koto', '12345321', 0.3], ['wadaiko', 'o.......', 0.35], ['wood', '..x...x.', 0.35]] },
        { s: 'B', grow: true, lead: [['flute', 0, 0.7], ['koto', 0, 0.5]], bass: [['cellos', 0, 0.45]], grid: [['wadaiko', 'o...,.o.', 0.4], ['triangle', '....x...', 0.35]] },
      ],
    },
    // 夕方の芝居小屋: 同じ節をゆっくり、拍子木を打って幕を待つ
    stage: {
      score: 'town', speed: 0.78, vol: 0.9, fresh: true,
      form: [
        { s: 'B', lead: [['shakuhachi', 0, 0.55]], grid: [['wood', 'x.......', 0.55], ['cellos', '--------', 0.22]] },
        { s: 'A', grow: true, lead: [['clarinet', -12, 0.65]], bass: [['pizz', 0, 0.45]], grid: [['wood', 'x...x.xx', 0.45], ['wadaiko', '....o...', 0.4]] },
      ],
    },
    // 骨の夜: 操り人形の行進。木琴の骨の音から、手のひらで全員に
    night: {
      score: 'bone', vol: 1, fresh: true,
      form: [
        { s: 'A', lead: [['bassoon', -24, 0.95]], bass: [['pizz', 0, 0.6]], grid: [['wood', 'x..x..', 0.3]] },
        { s: 'A', lead: [['clarinet', 0, 0.8], ['box', 0, 0.35]], bass: [['pizz', 0, 0.65]], grid: [['cellos', '.33.33', 0.35], ['timpani', 'o.....', 0.4]] },
        { s: 'B', grow: true, lead: [['violins', 0, 0.85], ['horn', -12, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['trombone', 'o..o..', 0.35], ['timpani', 'o..,..', 0.55], ['cymbal', 'x.....', 0.35]] },
        { s: 'A', lead: [['oboe', 0, 0.75]], bass: [['pizz', 0, 0.55]], grid: [['box', '135135', 0.25], ['wood', '..x..x', 0.3]] },
      ],
    },
    // 嵐の海: ベートーヴェン「運命」
    sea: {
      score: 'fate', vol: 1, fresh: true,
      form: [
        { s: 'A', lead: [['violins', 0, 0.85], ['clarinet', 0, 0.35]], counter: [['cellos', -12, 0.45]], bass: [['cellos', 0, 0.75]], grid: [['timpani', 'o...', 0.45]] },
        { s: 'B', lead: [['horn', -12, 0.8]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1353', 0.3]] },
        { s: 'A', grow: true, lead: [['violins', 0, 0.8], ['trumpet', 0, 0.4]], counter: [['horn', 0, 0.4]], bass: [['trombone', 0, 0.5], ['cellos', 0, 0.6]], grid: [['violins', '~~~~', 0.2], ['timpani', 'o.,.', 0.5], ['cymbal', 'x...', 0.25]] },
        { s: 'B', lead: [['violins', 0, 0.6], ['celesta', 12, 0.25]], counter: [['clarinet', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['pizz', '1353', 0.3]] },
        { s: 'A', lead: [['trumpet', 0, 0.55], ['violins', 0, 0.7]], counter: [['cellos', -12, 0.5]], bass: [['trombone', 0, 0.5]], grid: [['timpani', 'o,,,', 0.5], ['cymbal', 'x.......', 0.3]] },
      ],
    },
    // 朝の親分の膝: 町の節をゆったり。オーボエから
    home: {
      score: 'town', speed: 0.7, vol: 0.9, fresh: true,
      form: [
        { s: 'A', lead: [['oboe', 0, 0.8]], bass: [['pizz', 0, 0.45]], grid: [['harp', '1.3.5.3.', 0.4]] },
        { s: 'B', lead: [['flute', 0, 0.75], ['celesta', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12345432', 0.35], ['violins', '--------', 0.2]] },
      ],
    },
    win: {
      score: 'town', vol: 1, fresh: true, last: true,
      form: [{ s: 'B', from: 4, lead: [['koto', 0, 0.9], ['shakuhachi', 0, 0.6], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['wadaiko', 'o...o...', 0.4], ['triangle', 'x.......', 0.4]] }],
    },
  },
  band: {
    koto: { short: { lo: 48, hi: 96, sec: 2, tap: 0.12, parts: [[1, 1, 1.6], [2, 0.7, 1], [3, 0.5, 0.7], [4, 0.35, 0.5], [5, 0.25, 0.35], [7, 0.12, 0.2]] }, seat: [-0.3, 0.55, 0.4], centre: 67 },
    shakuhachi: { long: { lo: 57, hi: 88, sec: 3, voices: 1, spread: 0, vib: 18, attack: 0.09, hiss: 0.12, amp: (k) => [0, 1, 0.25, 0.12, 0.05, 0.03][k] || 0 }, seat: [-0.15, 0.5, 0.55], centre: 72 },
    wadaiko: { drum: { sec: 1.2, noise: [0.25, 0.08, 0, 0.12], parts: [[0.16, 1, 1], [0.27, 0.5, 0.5], [0.39, 0.25, 0.25]] }, seat: [0, 0.6, 0.45] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.x > -23) return 'main';
    if (ball.x > -45) return 'stage';
    if (ball.x > -72.5) return 'night';
    return ball.x > -98 ? 'sea' : 'home';
  },
};
