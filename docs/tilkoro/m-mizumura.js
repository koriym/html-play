// 湖がふくらむ村の曲。ベイリー「久しき昔」(と変奏)、モーツァルト『魔笛』「おいらは鳥刺し」。旋律は記憶から書いた(楽譜と未照合)
export default {
  score: {
    main: `
key: A
meter: 48
bpm: 104

[A.lead]
A4/12 A4/6 B4/6 C#5/12 C#5/6 D5/6 | E5/12 F#5/12 E5/12 C#5/12 | E5/12 D5/6 C#5/6 B4/24 | D5/12 C#5/6 B4/6 A4/24 | A4/12 A4/6 B4/6 C#5/12 C#5/6 D5/6 | E5/12 F#5/12 E5/12 C#5/12 | E5/12 D5/6 C#5/6 B4/24 | D5/12 C#5/6 B4/6 A4/24 |
[A.counter]
E4/48 | C#4/24 E4/24 | C#4/24 D4/24 | D4/24 C#4/24 | E4/48 | C#4/24 E4/24 | C#4/24 D4/24 | D4/24 C#4/24 |
[A.bass]
A2/24 E3/24 | A2/24 A2/24 | A2/24 E2/24 | E2/24 A2/24 | A2/24 E3/24 | A2/24 A2/24 | A2/24 E2/24 | E2/24 A2/24 |
[A.chords]
A/48 | A/48 | A/24 E7/24 | E7/24 A/24 | A/48 | A/48 | A/24 E7/24 | E7/24 A/24 |

[B.lead]
A4/6 C#5/6 A4/6 B4/6 C#5/6 E5/6 C#5/6 D5/6 | E5/6 C#5/6 F#5/6 D5/6 E5/6 A5/6 C#5/6 E5/6 | E5/6 F#5/6 D5/6 C#5/6 B4/6 G#4/6 B4/6 E5/6 | D5/6 E5/6 C#5/6 B4/6 A4/6 C#5/6 E5/12 | A4/6 C#5/6 A4/6 B4/6 C#5/6 E5/6 C#5/6 D5/6 | E5/6 C#5/6 F#5/6 D5/6 E5/6 A5/6 C#5/6 E5/6 | E5/6 F#5/6 D5/6 C#5/6 B4/6 G#4/6 B4/6 E5/6 | D5/6 E5/6 C#5/6 B4/6 A4/24 |
[B.counter]
A4/12 A4/6 B4/6 C#5/12 C#5/6 D5/6 | E5/12 F#5/12 E5/12 C#5/12 | E5/12 D5/6 C#5/6 B4/24 | D5/12 C#5/6 B4/6 A4/24 | A4/12 A4/6 B4/6 C#5/12 C#5/6 D5/6 | E5/12 F#5/12 E5/12 C#5/12 | E5/12 D5/6 C#5/6 B4/24 | D5/12 C#5/6 B4/6 A4/24 |
[B.bass]
A2/24 E3/24 | A2/24 A2/24 | A2/24 E2/24 | E2/24 A2/24 | A2/24 E3/24 | A2/24 A2/24 | A2/24 E2/24 | E2/24 A2/24 |
[B.chords]
A/48 | A/48 | A/24 E7/24 | E7/24 A/24 | A/48 | A/48 | A/24 E7/24 | E7/24 A/24 |
`,
    market: `
key: G
meter: 24
bpm: 92

[A.lead]
G4/6 G4/6 A4/6 B4/6 | B4/12 A4/6 D5/6 | B4/6 B4/6 C5/6 D5/6 | D5/12 C5/6 C5/6 |
B4/6 B4/6 A4/6 A4/6 | G4/6 B4/6 D5/6 G5/6 | F#5/6 E5/6 D5/6 C5/6 | B4/12 r/12 |
[A.bass]
G2/12 D3/12 | G2/12 D3/12 | G2/12 D3/12 | D3/12 A2/12 |
G2/12 D3/12 | G2/12 B2/12 | D3/12 D2/12 | G2/12 D3/12 |
[A.chords]
G/24 | G/12 D7/12 | G/24 | D7/24 |
G/12 D7/12 | G/24 | D7/24 | G/24 |

[B.lead]
D5/6 E5/3 D5/3 C5/6 B4/6 | A4/6 B4/6 C5/12 | C5/6 D5/3 C5/3 B4/6 A4/6 | G4/6 A4/6 B4/12 |
G4/3 A4/3 B4/3 C5/3 D5/6 G5/6 | F#5/3 E5/3 D5/3 C5/3 B4/6 E5/6 | D5/6 C5/6 B4/6 A4/6 | G4/12 r/12 |
[B.bass]
G2/12 D3/12 | D3/12 A2/12 | D3/12 A2/12 | G2/12 D3/12 |
G2/12 B2/12 | D3/12 C3/12 | D3/12 D2/12 | G2/24 |
[B.chords]
G/24 | D7/24 | D7/24 | G/24 |
G/24 | D7/12 C/12 | G/12 D7/12 | G/24 |
`,
    win: `
key: A
meter: 48
bpm: 112

[A.lead]
D5/12 C#5/6 B4/6 A4/12 E5/12 | [A4 C#5 E5 A5]/48 |
[A.bass]
E2/24 A2/24 | A2/48 |
[A.chords]
E7/24 A/24 | A/48 |
`,
  },
  plan: {
    main: {
      form: [
        { s: 'A', lead: [['oboe', 0, 0.65]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1353', 0.3]] },
        { s: 'A', lead: [['clarinet', -12, 0.7], ['harp', 0, 0.3]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13531353', 0.3], ['triangle', 'x...', 0.2]], grow: true },
        { s: 'B', lead: [['flute', 0, 0.65]], counter: [['horn', -12, 0.55]], bass: [['cellos', 0, 0.7]], grid: [['pizz', '.,,,', 0.3], ['timpani', 'o...', 0.2]], lift: true },
        { s: 'A', lead: [['violins', 0, 0.75], ['flute', 12, 0.3]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1353', 0.35]] },
      ],
      loop: 1,
    },
    // 浮かぶ村の市場
    market: {
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.8]], bass: [['pizz', 0, 0.75]], grid: [['pizz', '.x.x', 0.3], ['wood', 'x.xx', 0.3]] },
        { s: 'B', lead: [['flute', 12, 0.6]], bass: [['pizz', 0, 0.75]], grid: [['harp', '.x.x', 0.3], ['tambourine', '..x.', 0.3]] },
        { s: 'A', lead: [['bassoon', -12, 0.75], ['glock', 12, 0.25]], bass: [['pizz', 0, 0.8]], grid: [['pizz', '.x.x', 0.35], ['triangle', 'x...', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.7], ['flute', 12, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['horn', '.x.x', 0.35], ['tambourine', 'x.x.', 0.3]] },
      ],
    },
    // 網の上から夕暮れ。同じ旋律をゆっくり
    dusk: {
      score: 'main', speed: 0.85,
      form: [
        { s: 'A', lead: [['horn', -12, 0.75]], counter: [['harp', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['violins', 'x---', 0.2]] },
        { s: 'A', lead: [['violins', 0, 0.65], ['celesta', 12, 0.3]], counter: [['clarinet', 0, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['harp', '13531353', 0.3]] },
        { s: 'B', lead: [['flute', 0, 0.6]], counter: [['violins', 0, 0.55], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.8]], grid: [['harp', '13531353', 0.3], ['glock', 'x...', 0.2]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.75], ['glock', 12, 0.35], ['trumpet', -12, 0.45]], bass: [['cellos', 0, 0.8]], grid: [['harp', '1353', 0.35], ['timpani', 'o...', 0.4], ['cymbal', 'x...', 0.25]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.x < -24) return 'dusk';
    return ball.y > 7 && ball.x < -0.5 && ball.z < 2 ? 'market' : 'main';
  },
  world: { air: ['wind', 'birds'], space: 0.3 },
};
