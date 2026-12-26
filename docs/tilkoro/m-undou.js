// 「大玉ころがしの日」の曲。ヘンデル「見よ、勇者は帰る」とスコットランド民謡「故郷の空」。旋律は記憶で書いた(未照合)
const main = `
key: G
meter: 48
bpm: 96

[A.lead]
D5/24 B4/18 C5/6 | D5/24 G4/24 | G4/12 A4/12 B4/12 C5/12 | B4/24 A4/24 |
D5/24 B4/18 C5/6 | D5/24 G4/24 | G4/12 C5/12 B4/12 A4/12 | G4/48 |
[A.counter]
B3/48 | B3/24 D4/24 | E4/24 E4/24 | D4/48 |
B3/48 | B3/48 | E4/24 F#4/24 | B3/48 |
[A.bass]
G2/24 G3/24 | B2/24 G2/24 | E3/24 C3/24 | G2/24 D3/24 |
G2/24 G3/24 | B2/24 G2/24 | C3/24 D3/24 | G2/48 |
[A.chords]
G/48 | G/48 | Em/24 C/24 | G/24 D/24 |
G/48 | G/48 | C/24 D7/24 | G/48 |
`;
// スコットランド民謡「故郷の空」(ヘ長調)。旋律は記憶で起こした。後ろの2行はもう一度歌う
const bento = `
key: F
meter: 24
bpm: 68

[A.lead]
F4/9 F4/3 F4/6 A4/6 | G4/9 F4/3 G4/6 A4/6 | F4/9 F4/3 A4/6 C5/6 | D5/18 D5/6 |
C5/9 A4/3 A4/6 F4/6 | G4/9 F4/3 G4/6 A4/6 | F4/9 D4/3 D4/6 C4/6 | F4/18 r/6 |
C5/9 A4/3 A4/6 F4/6 | G4/9 F4/3 G4/6 A4/6 | F4/9 D4/3 D4/6 C4/6 | F4/18 r/6 |
[A.counter]
C4/24 | E4/24 | C4/24 | F4/24 |
F4/24 | E4/24 | A#3/24 | A3/18 r/6 |
A3/12 C4/12 | A#3/12 C4/12 | D4/12 A#3/12 | C4/18 r/6 |
[A.bass]
F2/12 C3/12 | C3/12 G2/12 | F2/12 C3/12 | A#2/12 F2/12 |
F2/12 C3/12 | C3/12 E3/12 | A#2/12 C3/12 | F2/24 |
A2/12 F3/12 | C3/12 C2/12 | D3/12 C3/12 | F2/24 |
[A.chords]
F/24 | C7/24 | F/24 | A#/24 |
F/24 | C7/24 | A#/12 C7/12 | F/24 |
F/24 | C7/24 | A#/12 C7/12 | F/24 |
`;
const win = `
key: G
meter: 48
bpm: 104

[A.lead]
D5/24 B4/18 C5/6 | D5/24 G5/24 | E5/12 C5/12 B4/12 A4/12 | [B4 D5 G5]/48 |
[A.bass]
G2/24 G3/24 | B2/24 G2/24 | C3/24 D3/24 | G2/48 |
[A.chords]
G/48 | G/48 | C/24 D7/24 | G/48 |
`;

export default {
  score: { main, bento, win },
  plan: {
    main: {
      loop: 1,
      form: [
        // 朝: 笛ひとつ
        { s: 'A', lead: [['flute', 0, 0.7]], bass: [['pizz', 0, 0.5]], grid: [['harp', '1...3...', 0.35]] },
        // 行進: 金管と太鼓
        { s: 'A', lead: [['trumpet', 0, 0.8]], bass: [['cellos', 0, 0.8]], grid: [['snare', 'x.,,x.,,', 0.45], ['timpani', 'x...x...', 0.4]] },
        { s: 'A', lead: [['clarinet', 0, 0.8], ['violins', 12, 0.35]], counter: [['horn', 0, 0.5]], bass: [['pizz', 0, 0.8]], grid: [['triangle', '....x...', 0.5]] },
      ],
    },
    bento: { score: 'bento', form: [
      { s: 'A', lead: [['oboe', 12, 0.65]], counter: [['clarinet', 0, 0.3]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.35]] },
      { s: 'A', lead: [['celesta', 12, 0.5], ['clarinet', 0, 0.55]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '13531353', 0.28]] },
    ] },
    relay: { score: 'main', speed: 1.3, form: [
      { s: 'A', lead: [['violins', 0, 0.9]], bass: [['cellos', 0, 0.8]], grid: [['snare', 'x,x,x,x,', 0.4]] },
      { s: 'A', lead: [['flute', 12, 0.5], ['violins', 0, 0.7]], counter: [['horn', 0, 0.5]], bass: [['cellos', 0, 0.8]], grid: [['snare', 'x,x,x,x,', 0.45], ['triangle', 'x...x...', 0.4]] },
    ] },
    okuri: { score: 'main', speed: 0.94, form: [
      { s: 'A', lead: [['trumpet', 0, 0.8], ['violins', 0, 0.8], ['horn', -12, 0.5]], counter: [['horn', 0, 0.6]], bass: [['trombone', 0, 0.6], ['cellos', 0, 0.8]], grid: [['timpani', 'x...x...', 0.6], ['cymbal', 'x.......', 0.35]], grow: 0.3 },
    ] },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['trumpet', 0, 0.8], ['glock', 12, 0.5], ['violins', 0, 0.8]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'x...x...', 0.6], ['cymbal', 'x.......', 0.4]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    const { x, z } = ball;
    if (z > 37 && x < 56) return 'okuri';
    if (x > 45 && z > 18) return 'relay';
    if (z > 15.5 && x > 29 && x <= 45 && z < 28) return 'bento';
    return 'main';
  },
  world: { air: ['wind', 'birds'], space: 0.3 },
};
