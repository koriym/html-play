// 人形の家の曲。「おもちゃの交響曲」の節を記憶で書いた(未照合)。scratchpad の music/want-ningyo.md
const lit = new Set();
const room = (b) => { const a = (b.x - b.z) * Math.SQRT1_2, k = Math.round((b.y - 0.3) / 3.4); return k + ':' + (k === 2 ? (a < 0 ? 0 : 1) : k === 3 ? (a < 0 ? 0 : 1) : a < -3.1 ? 0 : a < 3 ? 1 : 2); };
const A = { bass: [['pizz', 0, 0.7]] };

export default {
  score: {
    main: `
key: C
meter: 48
bpm: 112

[A.lead]
E5/12 G5/12 G5/12 G5/12 | A5/6 G5/6 F5/6 E5/6 G5/24 | E5/12 G5/12 G5/12 G5/12 | A5/6 G5/6 F5/6 E5/6 D5/24 |
C5/6 D5/6 E5/6 F5/6 G5/12 C6/12 | B5/6 A5/6 G5/6 F5/6 E5/24 | F5/6 A5/6 G5/6 F5/6 E5/6 G5/6 F5/6 E5/6 | D5/12 B4/12 C5/24 |
[A.counter]
C5/24 E5/24 | F5/24 E5/24 | C5/24 E5/24 | F5/24 B4/24 |
G4/24 E5/24 | D5/24 C5/24 | D5/24 C5/24 | B4/24 G4/24 |
[A.bass]
C3/12 G3/12 E3/12 G3/12 | F3/12 A3/12 C3/12 G3/12 | C3/12 G3/12 E3/12 G3/12 | F3/12 A3/12 G2/12 G3/12 |
C3/12 G3/12 E3/12 G3/12 | G2/12 G3/12 C3/12 G3/12 | D3/12 A3/12 C3/12 G3/12 | G2/12 G3/12 C3/24 |
[A.chords]
C/48 | F/24 C/24 | C/48 | F/24 G/24 | C/48 | G7/24 C/24 | Dm/24 C/24 | G7/24 C/24 |

[B.lead]
D5/12 G5/12 B5/12 G5/12 | A5/6 B5/6 C6/6 A5/6 B5/24 | D5/12 G5/12 B5/12 D6/12 | C6/6 B5/6 A5/6 F#5/6 G5/24 |
E5/6 F5/6 G5/12 G5/12 E5/12 | F5/6 G5/6 A5/12 A5/12 F5/12 | G5/6 A5/6 B5/6 C6/6 D6/12 B5/12 | C6/24 G5/24 |
[B.counter]
B4/24 D5/24 | C5/24 D5/24 | B4/24 D5/24 | E5/12 C5/12 B4/24 |
C5/48 | C5/48 | D5/24 F5/24 | E5/48 |
[B.bass]
G2/12 D3/12 B2/12 D3/12 | C3/12 E3/12 G2/12 D3/12 | G2/12 D3/12 B2/12 D3/12 | A2/12 D3/12 G2/24 |
C3/12 G3/12 E3/12 G3/12 | F3/12 A3/12 F3/12 C3/12 | G2/12 D3/12 F3/12 G3/12 | C3/12 G2/12 C3/24 |
[B.chords]
G/48 | C/24 G/24 | G/48 | D7/24 G/24 | C/48 | F/48 | G7/48 | C/48 |

[C.lead]
A4/12 C5/12 E5/24 | D5/6 C5/6 B4/6 C5/6 A4/24 | C5/12 E5/12 A5/24 | G5/6 F5/6 E5/6 D5/6 E5/24 |
F5/12 E5/12 D5/12 C5/12 | B4/6 C5/6 D5/6 E5/6 F5/24 | E5/12 D5/6 C5/6 D5/12 B4/12 | C5/48 |
[C.counter]
E4/48 | F4/24 E4/24 | A4/48 | B4/24 C5/24 |
A4/48 | G4/48 | G4/24 F4/24 | E4/48 |
[C.bass]
A2/24 E3/24 | D3/12 E3/12 A2/24 | A2/24 E3/24 | E3/24 C3/24 |
F3/24 D3/24 | G2/24 D3/24 | C3/24 G2/24 | C3/48 |
[C.chords]
Am/48 | Dm/12 E/12 Am/24 | Am/48 | Em/24 C/24 | F/24 Dm/24 | G7/48 | C/24 G7/24 | C/48 |
`,
    win: `
key: C
meter: 48
bpm: 112

[W.lead]
E5/12 G5/12 G5/12 G5/12 | A5/6 G5/6 F5/6 E5/6 G5/24 | C5/6 E5/6 G5/6 C6/6 E6/24 | [E5 G5 C6]/48 |
[W.bass]
C3/12 G3/12 E3/12 G3/12 | F3/12 A3/12 C3/24 | C3/48 | C2/48 |
[W.chords]
C/48 | F/24 C/24 | C/48 | C/48 |
`,
  },
  plan: {
    // ほこりの部屋: オルゴールひとつ
    main: { score: 'main', speed: 0.86, form: [
      { s: 'A', lead: [['box', 0, 0.8]] },
      { s: 'C', lead: [['box', 0, 0.75]], grid: [['celesta', '1.......', 0.3]] },
      { s: 'B', lead: [['box', 0, 0.8]], grid: [['celesta', '1...3...', 0.3]] },
    ] },
    // 灯りが3つ: 弦をはじく音と笛
    two: { score: 'main', speed: 0.94, form: [
      { s: 'A', lead: [['box', 0, 0.55], ['flute', 0, 0.6]], ...A },
      { s: 'C', lead: [['clarinet', 0, 0.7], ['box', 12, 0.25]], ...A, grid: [['harp', '1.3.5.3.', 0.35]] },
      { s: 'B', lead: [['flute', 0, 0.7]], ...A, grid: [['triangle', '....x...', 0.35]] },
    ] },
    // 灯りが6つ: おもちゃの楽隊
    three: { score: 'main', form: [
      { s: 'A', lead: [['violins', 0, 0.7], ['glock', 12, 0.25]], counter: [['clarinet', 0, 0.45]], ...A, grid: [['wood', 'x.o.x.o.', 0.35]] },
      { s: 'B', lead: [['flute', 0, 0.5], ['violins', 0, 0.6]], counter: [['horn', -12, 0.4]], ...A, grid: [['triangle', '..x...x.', 0.45]] },
      { s: 'C', lead: [['oboe', 0, 0.75]], counter: [['violins', 0, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.35]] },
    ] },
    // 灯りが9つ: みんなで
    all: { score: 'main', speed: 1.04, form: [
      { s: 'A', lead: [['violins', 0, 0.8], ['flute', 12, 0.45], ['glock', 12, 0.25]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.6], ['pizz', 0, 0.6]], grid: [['snare', 'x.,,x.,,', 0.3], ['triangle', '....x...', 0.4]] },
      { s: 'B', lead: [['trumpet', -12, 0.6], ['flute', 0, 0.5]], counter: [['violins', 0, 0.45]], ...A, grid: [['tambourine', '..x...x.', 0.4], ['wood', 'x...o...', 0.35]] },
    ] },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'W', lead: [['box', 0, 0.6], ['violins', 0, 0.8], ['glock', 12, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['harp', '13531353', 0.4], ['triangle', 'x.......', 0.5]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') { lit.clear(); return 'main'; }
    lit.add(room(ball));
    return lit.size >= 9 ? 'all' : lit.size >= 6 ? 'three' : lit.size >= 3 ? 'two' : 'main';
  },
  world: { air: ['wind'], space: 0.35 },
};
