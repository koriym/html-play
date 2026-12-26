// ワーグナー「ラインの黄金」前奏、霊歌「漕げよマイケル」、ヘンデル「ハレルヤ」、ウェールズ民謡「夜もすがら」。旋律は記憶から書き、楽譜と照合していない
export default {
  score: {
    main: `
key: C
meter: 48
bpm: 88

[P.lead]
r/24 C4/12 E4/12 |
[P.chords]
C/48 |
[A.lead]
G4/18 E4/6 G4/12 A4/12 | G4/24 E4/12 G4/12 | A4/24 A4/24 | G4/24 E4/12 G4/12 | G4/18 E4/6 F4/12 E4/12 | D4/24 C4/12 D4/12 | E4/24 D4/24 | C4/24 C4/12 E4/12 |
[A.counter]
E4/24 E4/24 | C4/24 C4/24 | F4/24 C4/24 | E4/24 r/24 | E4/24 C4/24 | B3/24 G3/24 | C4/24 B3/24 | G3/24 r/24 |
[A.bass]
C3/24 G2/24 | C3/24 G2/24 | F2/24 C3/24 | C3/24 G2/24 | C3/24 G2/24 | G2/24 D3/24 | C3/24 G2/24 | C3/24 G2/24 |
[A.chords]
C/48 | C/48 | F/24 C/24 | C/48 | C/48 | G/48 | C/24 G/24 | C/48 |
`,
    rhein: `
key: Eb
meter: 36
bpm8: 132

[W.lead]
Bb2/12 Eb3/6 G3/12 Bb3/6 | Eb4/12 G4/6 Bb4/18 | G3/12 Bb3/6 Eb4/12 G4/6 | Bb4/12 Eb5/6 G5/18 |
[W.counter]
r/36 | r/36 | Eb5/6 F5/6 G5/6 Ab5/6 Bb5/6 G5/6 | Eb5/6 F5/6 G5/6 Ab5/6 Bb5/6 C6/6 |
[W.bass]
Eb2/36 | Eb2/36 | Eb2/36 | Eb2/36 |
[W.chords]
Eb/36 | Eb/36 | Eb/36 | Eb/36 |
`,
    hall: `
key: D
meter: 48
bpm: 100

[H.lead]
D5/18 A4/6 B4/6 A4/6 r/12 | D5/18 A4/6 B4/6 A4/6 r/12 | D5/6 D5/6 D5/6 B4/6 A4/12 D5/6 D5/6 | D5/6 B4/6 A4/12 r/24 |
A5/18 E5/6 F#5/6 E5/6 r/12 | A5/18 E5/6 F#5/6 E5/6 r/12 | A5/6 A5/6 A5/6 F#5/6 E5/12 A5/6 A5/6 | A5/6 F#5/6 E5/12 r/24 |
[H.counter]
F#4/18 F#4/6 G4/6 F#4/6 r/12 | F#4/18 F#4/6 G4/6 F#4/6 r/12 | F#4/18 G4/6 F#4/24 | G4/12 F#4/12 r/24 |
C#5/18 C#5/6 D5/6 C#5/6 r/12 | C#5/18 C#5/6 D5/6 C#5/6 r/12 | C#5/18 D5/6 C#5/24 | D5/12 C#5/12 r/24 |
[H.bass]
D3/24 G2/12 D3/12 | D3/24 G2/12 D3/12 | D3/18 G2/18 D3/12 | G2/12 D3/12 r/24 |
A2/24 D3/12 A2/12 | A2/24 D3/12 A2/12 | A2/18 D3/18 A2/12 | D3/12 A2/12 r/24 |
[H.chords]
D/24 G/12 D/12 | D/24 G/12 D/12 | D/18 G/18 D/12 | G/12 D/36 |
A/24 D/12 A/12 | A/24 D/12 A/12 | A/18 D/18 A/12 | D/12 A/36 |
[K.lead]
D5/36 D5/12 | D5/6 D5/6 D5/6 D5/6 D5/12 r/12 | E5/36 E5/12 | E5/6 E5/6 E5/6 E5/6 E5/12 r/12 |
F#5/36 F#5/12 | F#5/6 F#5/6 F#5/6 F#5/6 F#5/12 r/12 | G5/36 G5/12 | G5/18 F#5/6 E5/12 D5/12 | D5/24 B4/24 | A4/48 |
[K.counter]
A4/48 | B4/24 A4/24 | C#5/48 | C#5/24 B4/24 | D5/48 | D5/24 C#5/24 | D5/48 | B4/24 A4/12 G4/12 | G4/48 | F#4/48 |
[K.bass]
D3/24 D2/24 | G2/24 D3/24 | A2/24 A1/24 | A2/24 E2/24 | B2/24 B1/24 | B2/24 F#2/24 | G2/24 G3/24 | E3/12 D3/12 A2/12 D3/12 | G2/48 | D2/48 |
[K.chords]
D/48 | G/24 D/24 | A/48 | A/24 E/24 | Bm/48 | Bm/24 F#m/24 | G/48 | Em/12 D/12 A7/12 D/12 | G/48 | D/48 |
`,
    night: `
key: G
meter: 48
bpm: 66

[A.lead]
G4/18 F#4/6 E4/12 G4/12 | A4/18 G4/6 F#4/12 D4/12 | E4/12 E4/12 F#4/24 | G4/48 |
[A.counter]
D4/24 C4/24 | C4/24 A3/24 | C4/48 | B3/48 |
[A.bass]
G2/24 C3/24 | D3/48 | C3/24 D3/24 | G2/48 |
[A.chords]
G/24 C/24 | D7/48 | C/24 D/24 | G/48 |
[B.lead]
C5/18 B4/6 C5/12 D5/12 | E5/18 D5/6 C5/12 B4/12 | C5/18 B4/6 A4/12 G4/12 | A4/48 |
[B.counter]
E4/48 | G4/24 E4/24 | E4/48 | F#4/48 |
[B.bass]
C3/48 | C3/24 G2/24 | A2/48 | D3/48 |
[B.chords]
C/48 | C/24 G/24 | Am/48 | D/48 |
`,
    win: `
key: C
meter: 48
bpm: 92

[M.lead]
G5/18 E5/6 F5/12 E5/12 | D5/24 C5/12 D5/12 | E5/24 D5/24 | [E4 G4 C5]/48 |
[M.bass]
C3/24 G2/24 | G2/24 D3/24 | C3/24 G2/24 | C2/48 |
[M.chords]
C/48 | G/48 | C/24 G7/24 | C/48 |
`,
  },
  plan: {
    dawn: { score: 'rhein', fresh: true, form: [ // 夜明け。低い持続音の上に角笛が昇る
      { s: 'W', lead: [['horn', 0, 0.75]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123456', 0.25]] },
      { s: 'W', lead: [['horn', 0, 0.8]], counter: [['flute', 0, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123456', 0.4], ['violins', 'o-----', 0.25]], grow: true },
    ] },
    river: { score: 'main', form: [ // 川。丸木舟の舟歌を木管から弦へ
      { s: 'P', loud: 0.7, lead: [['oboe', 12, 0.6]], grid: [['harp', '1.3.5.8.', 0.3]] },
      { s: 'A', lead: [['oboe', 12, 0.7]], counter: [['flute', 12, 0.3]], bass: [['pizz', 0, 0.65]], grid: [['harp', '1.3.5.3.', 0.35]] },
      { s: 'A', lead: [['clarinet', 12, 0.65]], counter: [['flute', 12, 0.35]], bass: [['pizz', 0, 0.65]], grid: [['harp', '13585313', 0.35]] },
      { s: 'A', loud: 1.05, lead: [['violins', 12, 0.65]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13585313', 0.4], ['triangle', 'x...x...', 0.3]] },
    ] },
    pool: { score: 'rhein', vol: 0.85, form: [ // 落ちる前の静かな水
      { s: 'W', lead: [['clarinet', 0, 0.45]], bass: [['cellos', 0, 0.35]], grid: [['celesta', '1..3..', 0.35, 12]] },
      { s: 'W', lead: [['horn', 0, 0.55]], counter: [['flute', 0, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['timpani', 'r-----', 0.3], ['violins', '~-----', 0.25]], grow: true },
    ] },
    fall: { score: 'hall', fresh: true, form: [ // 水の壁。全員で
      { s: 'H', lead: [['violins', 0, 0.75], ['trumpet', 0, 0.45]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.7], ['trombone', 12, 0.35]], grid: [['harp', '13585313', 0.4], ['timpani', 'o...o...', 0.5]] },
      { s: 'K', lead: [['violins', 0, 0.75], ['trumpet', 0, 0.4]], counter: [['flute', 0, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345678', 0.4], ['timpani', 'o.....f.', 0.45], ['cymbal', 'x.......|........', 0.3]], grow: true },
      { s: 'H', loud: 0.85, lead: [['flute', 0, 0.7], ['violins', 0, 0.5]], counter: [['clarinet', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['celesta', '1.3.5.3.', 0.3, 0]] },
      { s: 'K', loud: 1.1, lead: [['violins', 0, 0.75], ['horn', -12, 0.55], ['trumpet', 0, 0.35]], counter: [['flute', 0, 0.4]], bass: [['cellos', 0, 0.7], ['trombone', 12, 0.35]], grid: [['harp', '12345678', 0.45], ['timpani', 'o...o.f.', 0.5]] },
    ] },
    moon: { score: 'night', fresh: true, form: [ // 満月の夜と月の虹
      { s: 'A', lead: [['violins', 0, 0.55]], counter: [['clarinet', 0, 0.3]], bass: [['cellos', 0, 0.4]], grid: [['celesta', '1...3...', 0.3, 12]] },
      { s: 'A', lead: [['flute', 12, 0.55]], counter: [['violins', 0, 0.25]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.3.', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.6]], counter: [['clarinet', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '13585313', 0.35]] },
      { s: 'A', loud: 0.8, lead: [['horn', 0, 0.55]], counter: [['violins', 0, 0.25]], bass: [['pizz', 0, 0.4]], grid: [['celesta', '1.3.5.8.', 0.3, 0]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'M', lead: [['violins', 0, 0.75], ['horn', -12, 0.55], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345432', 0.45], ['timpani', 'o.......', 0.45]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'dawn';
    if (ball.vy < -6) return null;
    const u = (ball.x + ball.z) * Math.SQRT1_2, v = (ball.x - ball.z) * Math.SQRT1_2;
    if (ball.y > 17) return u < -24 ? 'dawn' : u < -1 ? 'river' : 'pool';
    return u > 10 && v < 6.5 ? 'moon' : 'fall';
  },
  world: { air: ['sea', 'birds'], space: 0.45 },
};
