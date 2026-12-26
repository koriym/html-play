// 銅版画の国の曲。スザートの舞曲「ラ・ムーリスク」。旋律は記憶から書き、楽譜と照合していない
export default {
  score: {
    main: `
key: Gm
meter: 48
bpm: 96

[A.lead]
D5/18 D5/6 D5/12 C5/12 | A#4/12 C5/12 D5/24 | C5/12 A#4/12 A4/12 G4/12 | A4/36 r/12 |
D5/18 D5/6 D5/12 C5/12 | A#4/12 C5/12 D5/12 D#5/12 | D5/12 C5/12 A#4/12 A4/12 | G4/48 |
[A.counter]
A#4/24 A4/24 | G4/24 A#4/24 | G4/24 F4/12 D#4/12 | F#4/48 |
A#4/24 A4/24 | G4/24 G4/24 | F4/24 D4/24 | D4/48 |
[A.bass]
G2/24 D3/24 | G2/24 D3/24 | C3/24 G2/24 | D3/24 D2/24 |
G2/24 D3/24 | G2/24 D#3/24 | A#2/24 D3/24 | G2/48 |
[A.chords]
Gm/48 | Gm/48 | Cm/24 Gm/24 | D/48 |
Gm/48 | Gm/24 D#/24 | A#/24 D/24 | G/48 |

[B.lead]
F5/18 F5/6 F5/12 D#5/12 | D5/12 D#5/12 F5/24 | D#5/12 D5/12 C5/12 A#4/12 | A4/36 r/12 |
D5/12 F5/12 D#5/12 D5/12 | C5/12 D5/12 A#4/24 | C5/6 A#4/6 A4/6 G4/6 A4/18 G4/6 | G4/48 |
[B.counter]
C5/24 A4/24 | A#4/48 | G4/48 | F#4/48 |
A#4/48 | A4/24 F4/24 | G4/24 F#4/24 | D4/48 |
[B.bass]
F2/24 C3/24 | A#2/24 F2/24 | C3/24 G2/24 | D3/24 D2/24 |
A#2/24 F2/24 | F2/24 A#2/24 | C3/24 D3/24 | G2/48 |
[B.chords]
F/48 | A#/48 | Cm/48 | D/48 |
A#/48 | F/24 A#/24 | Cm/24 D/24 | G/48 |
`,
    win: `
key: G
meter: 48
bpm: 104

[A.lead]
G4/6 B4/6 D5/6 G5/6 B5/24 | A5/12 G5/12 F#5/12 A5/12 | [B4 D5 G5]/48 |
[A.bass]
G2/48 | C3/24 D3/24 | G2/48 |
[A.chords]
G/48 | C/24 D/24 | G/48 |
`,
  },
  plan: {
    // 下絵の机と銅の溝：笛とリュート
    main: { vol: 1.35, form: [
      { s: 'A', lead: [['flute', 0, 0.7]], bass: [['pizz', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.3]] },
      { s: 'A', lead: [['oboe', 0, 0.55]], counter: [['flute', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '13531353', 0.28], ['tambourine', 'x..xx...', 0.18]] },
      { s: 'B', lead: [['clarinet', 0, 0.65]], counter: [['horn', 0, 0.25]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.3], ['drum', 'o...o.o.', 0.3]] },
    ] },
    // サイの背：低い金管と太鼓
    rhino: { score: 'main', vol: 1.15, form: [
      { s: 'A', lead: [['trombone', -12, 0.7], ['horn', 0, 0.45]], bass: [['bassoon', 0, 0.6], ['cellos', 0, 0.4]], grid: [['timpani', 'o...o.o.', 0.4], ['drum', '..x...x.', 0.25]] },
      { s: 'B', lead: [['horn', 0, 0.7]], counter: [['trombone', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['timpani', 'o..oo...', 0.4], ['tambourine', 'x.x.x.x.', 0.15]] },
    ] },
    // 魔法陣と塔と砂時計：鈴と小箱
    tower: { score: 'main', vol: 1.8, form: [
      { s: 'B', lead: [['celesta', 0, 0.6], ['box', 12, 0.25]], bass: [['pizz', 0, 0.45]], grid: [['wood', 'x...x...', 0.25]] },
      { s: 'A', lead: [['box', 12, 0.45], ['oboe', 0, 0.3]], counter: [['clarinet', 0, 0.25]], bass: [['pizz', 0, 0.45]], grid: [['wood', 'x.x.x.x.', 0.2], ['triangle', '....x...', 0.2]] },
    ] },
    // 刷り機と色の庭：みんなで踊る
    press: { score: 'main', vol: 1.05, form: [
      { s: 'A', lead: [['trumpet', 0, 0.55], ['violins', 0, 0.45]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.55], ['bassoon', 0, 0.35]], grid: [['harp', '13581358', 0.25], ['tambourine', 'x.xxx.x.', 0.22], ['drum', 'o...o.o.', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.6], ['flute', 12, 0.3]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13581358', 0.25], ['tambourine', 'x.xxx.x.', 0.22], ['triangle', 'x.......', 0.2]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.7], ['trumpet', 0, 0.45], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '13585858', 0.3], ['timpani', 'o.....oo', 0.35], ['cymbal', 'x.......', 0.15]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'main';
    if (b.z > 21.5 && b.y < 6.7) return 'press';
    if (b.x > 20.5 && b.z > 10.5) return 'tower';
    if (b.x > 10.2 && b.z > 10.5) return 'rhino';
    return 'main';
  },
  world: { air: ['birds', 'wind'], space: 0.35 },
  bridge: { run: 'harp', hold: [['pizz', 0.2]], swell: 'swell' },
};
