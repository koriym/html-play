// 生きた根の橋の曲。朝は「野ばら」、雨と濁流はブルグミュラー「バラード」、雨上がりは「ロザムンデ」。旋律は記憶で書いた(記憶・未照合)
export default {
  score: {
    main: `
key: G
meter: 24
bpm: 72

[A.lead]
B4/6 B4/6 B4/6 B4/6 | D5/6 D5/6 C5/6 B4/6 | A4/12 r/12 | A4/6 A4/6 A4/6 B4/6 |
C#5/6 C#5/6 E5/6 C#5/6 | D5/12 r/12 | D5/6 E5/6 D5/6 C5/6 | B4/6 A4/6 G4/12 |
[A.bass]
G2/12 D3/12 | B2/12 G2/12 | D3/12 F#2/12 | D3/12 A2/12 |
A2/12 E3/12 | D3/12 F#3/12 | B2/12 A2/12 | D3/12 G2/12 |
[A.chords]
G/24 | G/24 | D/24 | D7/24 | A7/24 | D/24 | G/12 Am/12 | D7/12 G/12 |

[B.lead]
B4/6 C5/6 D5/6 E5/6 | F#5/6 G5/6 E5/12 | D5/6 B4/6 G4/6 B4/6 | D5/12 C5/6 A4/6 |
G4/6 B4/6 D5/6 G5/6 | E5/12 C5/12 | B4/9 C5/3 A4/12 | G4/18 r/6 |
[B.bass]
G2/12 B2/12 | C3/12 C3/12 | G2/12 G3/12 | D3/12 D2/12 |
G2/12 B2/12 | C3/12 E3/12 | D3/12 D2/12 | G2/24 |
[B.chords]
G/24 | C/24 | G/24 | D7/24 | G/24 | C/24 | D7/24 | G/24 |
`,
    rain: `
key: Cm
meter: 18
bpm8: 210

[A.lead]
C3/3 D3/3 Eb3/3 F3/3 G3/6 | G3/12 r/6 | C3/3 D3/3 Eb3/3 F3/3 G3/6 | G3/12 r/6 |
F3/3 G3/3 Ab3/3 B3/3 C4/6 | C4/12 r/6 | Ab3/6 G3/6 F3/6 | Eb3/6 D3/6 C3/6 |
[A.chords]
Cm/18 | Cm/18 | Cm/18 | Cm/18 | Fm/18 | Fm/18 | Fm/12 Cm/6 | G7/12 Cm/6 |

[B.lead]
G5/12 Ab5/6 | G5/6 Eb5/6 C5/6 | F5/12 G5/6 | F5/6 D5/6 B4/6 |
C5/6 Eb5/6 G5/6 | C6/12 Ab5/6 | G5/6 D5/6 B4/6 | C5/12 r/6 |
[B.chords]
Cm/18 | Cm/18 | Dm7/18 | G7/18 | Cm/18 | Fm/18 | G7/18 | Cm/18 |
`,
    after: `
key: Bb
meter: 48
bpm: 76

[A.lead]
D5/24 D5/18 Eb5/6 | D5/12 C5/12 C5/24 | C5/24 C5/18 D5/6 | C5/12 Bb4/12 Bb4/24 |
Bb4/12 C5/12 D5/12 Eb5/12 | F5/24 G5/12 Eb5/12 | D5/24 C5/18 Bb4/6 | Bb4/36 r/12 |
[A.bass]
Bb2/24 F3/24 | F2/24 C3/24 | F2/24 A2/24 | Bb2/24 F3/24 |
G2/24 Bb2/24 | D3/24 Eb3/24 | F3/24 F2/24 | Bb2/48 |
[A.chords]
Bb/48 | F7/48 | F7/48 | Bb/48 | Gm/48 | Bb/24 Eb/24 | Bb/24 F7/24 | Bb/48 |
`,
  },
  plan: {
    main: { form: [
      { s: 'A', lead: [['clarinet', 0, 0.85]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1.3.', 0.45]] },
      { s: 'B', lead: [['flute', 0, 0.8]], bass: [['pizz', 0, 0.75]], grid: [['harp', '1324', 0.45]] },
      { s: 'A', lead: [['violins', 0, 0.7], ['oboe', 0, 0.5]], bass: [['cellos', 0, 0.6, 's']], grid: [['horn', ',...', 0.3], ['triangle', '..x.', 0.4]] },
      { s: 'B', lead: [['oboe', 0, 0.8], ['glock', 12, 0.25]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1353', 0.4]], slow: 1.04 },
    ] },
    rain: { fresh: true, form: [
      { s: 'A', lead: [['cellos', 0, 0.9]], grid: [['violins', '.x.x.x', 0.3], ['timpani', 'o.....|......', 0.5]] },
      { s: 'A', lead: [['cellos', 0, 0.9], ['bassoon', 0, 0.7]], grid: [['violins', 'x,x,x,', 0.4], ['timpani', 'o.....', 0.55]], grow: true, lift: true },
      { s: 'B', lead: [['violins', 0, 0.9], ['trumpet', -12, 0.4]], grid: [['cellos', 'o.f.o.', 0.55], ['horn', 'x..x..', 0.35], ['cymbal', '......|......|......|x.....', 0.5]], loud: 1.1 },
      { s: 'B', lead: [['flute', 0, 0.7], ['clarinet', -12, 0.6]], grid: [['harp', '1.3.5.', 0.35]], loud: 0.85, slow: 1.08 },
    ] },
    after: { fresh: true, form: [
      { s: 'A', lead: [['violins', 0, 0.75]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12341234', 0.45]] },
      { s: 'A', lead: [['flute', 0, 0.7], ['clarinet', -12, 0.6]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.45], ['horn', ',...,...', 0.3]] },
    ] },
    win: { score: 'after', fresh: true, last: true, form: [
      { s: 'A', from: 4, bars: 4, lead: [['violins', 0, 0.9], ['horn', -12, 0.5], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.8]], grid: [['harp', '12345678', 0.5], ['timpani', 'o.......', 0.4]], slow: 1.1 },
    ] },
  },
  // 下の段で雨に入り、二段目へ上がると雨上がり
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.y > 2.5) return 'after';
    return ball.z < 15 ? 'rain' : 'main';
  },
  world: { air: ['wind', 'birds'], space: 0.35 },
};
