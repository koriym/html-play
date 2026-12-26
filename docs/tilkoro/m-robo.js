// ねぼすけロボットの曲。ペツォルトのメヌエット ト長調(伝バッハ)、伝バッハのミュゼット ニ長調(BWV Anh.126)、締めはエルガー「威風堂々」第1番の中間部。
// どれも記憶で書き、譜面とは照合していない。
const minuet = `
key: G
meter: 36
bpm: 116

[A.lead]
D5/12 G4/6 A4/6 B4/6 C5/6 | D5/12 G4/12 G4/12 | E5/12 C5/6 D5/6 E5/6 F#5/6 | G5/12 G4/12 G4/12 |
C5/12 D5/6 C5/6 B4/6 A4/6 | B4/12 C5/6 B4/6 A4/6 G4/6 | F#4/12 G4/6 A4/6 B4/6 G4/6 | A4/36 |
D5/12 G4/6 A4/6 B4/6 C5/6 | D5/12 G4/12 G4/12 | E5/12 C5/6 D5/6 E5/6 F#5/6 | G5/12 G4/12 G4/12 |
C5/12 D5/6 C5/6 B4/6 A4/6 | B4/12 C5/6 B4/6 A4/6 G4/6 | A4/12 B4/6 A4/6 G4/6 F#4/6 | G4/36 |
[A.bass]
G3/24 A3/12 | B3/36 | C4/36 | B3/36 | A3/36 | G3/36 | D4/12 B3/12 G3/12 | D4/12 D3/24 |
G3/24 A3/12 | B3/36 | C4/36 | B3/36 | A3/36 | G3/36 | C3/12 D3/24 | G2/36 |
[A.chords]
G/36 | G/36 | C/36 | G/36 | Am/36 | Em/36 | D7/36 | D/36 |
G/36 | G/36 | C/36 | G/36 | Am/36 | Em/36 | D7/36 | G/36 |
`;
const sonata = `
key: D
meter: 48
bpm: 92

[B.lead]
A5/6 G5/6 F#5/6 E5/6 D5/24 | A5/6 G5/6 F#5/6 E5/6 D5/24 | E5/6 F#5/6 G5/6 F#5/6 E5/6 F#5/6 G5/12 | F#5/6 G5/6 A5/6 G5/6 F#5/6 G5/6 A5/12 |
A5/6 G5/6 F#5/6 E5/6 D5/24 | A5/6 G5/6 F#5/6 E5/6 D5/24 | B4/12 E5/12 C#5/12 A4/12 | D5/36 r/12 |
[B.bass]
D3/12 D4/12 D3/12 D4/12 | D3/12 D4/12 D3/12 D4/12 | A2/12 A3/12 A2/12 A3/12 | D3/12 D4/12 D3/12 D4/12 |
D3/12 D4/12 D3/12 D4/12 | D3/12 D4/12 D3/12 D4/12 | G2/24 A2/24 | D3/24 D3/24 |
[B.chords]
D/48 | D/48 | A7/48 | D/48 | D/48 | D/48 | G/24 A7/24 | D/48 |
`;
const pomp = `
key: C
meter: 48
bpm: 84

[A.lead]
E5/18 D#5/6 E5/12 F5/12 | D5/24 C5/24 | A4/12 B4/12 C5/12 D5/12 | G4/48 |
E5/18 D#5/6 E5/12 F5/12 | D5/24 G5/24 | C5/48 | C5/36 r/12 |
[A.bass]
C3/24 A2/24 | G2/24 A2/24 | F2/24 F#2/24 | G2/24 G3/24 | C3/24 A2/24 | G2/24 G2/24 | C3/24 G2/24 | C3/48 |
[A.chords]
C/24 F/24 | G7/24 C/24 | F/48 | G/48 | C/24 F/24 | G/24 G7/24 | C/48 | C/48 |
`;
export default {
  score: { main: minuet, sonata, win: pomp },
  plan: {
    main: {
      form: [
        { s: 'A', lead: [['box', 0, 0.8]], bass: [['pizz', 0, 0.5]] },
        { s: 'A', lead: [['flute', 0, 0.8], ['box', 12, 0.3]], bass: [['bassoon', 0, 0.6]], grid: [['harp', '1.3.5.', 0.45]], loud: 1.05 },
        { s: 'A', lead: [['violins', 0, 0.7], ['horn', -12, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1.3.5.', 0.45], ['timpani', 'x.....', 0.25]], loud: 1.15 },
      ],
    },
    sonata: {
      form: [
        { s: 'B', lead: [['clarinet', 0, 0.8]], bass: [['pizz', 0, 0.8]], grid: [['wood', 'x...x...', 0.3], ['harp', '13231323', 0.4]] },
        { s: 'B', lead: [['celesta', 0, 0.9], ['violins', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['glock', 'x.......', 0.3], ['triangle', '....x...', 0.25], ['pizz', '.3.3.3.3', 0.4]], loud: 1.1 },
      ],
    },
    win: { vol: 1.35, fresh: true, last: true, form: [{ s: 'A', lead: [['horn', -12, 0.8], ['violins', 0, 0.7], ['trumpet', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'x...x...', 0.4], ['cymbal', 'x.......', 0.2], ['glock', 'x...', 0.2]], grow: true }] },
  },
  // 歯車やピストンの段と胸の上はミュゼット、ほかはメヌエット
  scene(mode, ball) { if (mode === 'clear' || mode === 'won') return 'win'; if (ball.vy < -6) return null; const y = ball.y; return (y > 6.2 && y < 12.5) || y > 18.3 ? 'sonata' : 'main'; },
  world: { air: ['wind', 'birds'], space: 0.35 },
};
