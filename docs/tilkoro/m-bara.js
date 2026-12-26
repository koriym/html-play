// ばら色の岩の都の曲。ボロディン「中央アジアの草原にて」、サン＝サーンス「バッカナール」、
// リムスキー＝コルサコフ「シェエラザード」第3楽章。旋律は記憶から書いたもの(楽譜と未照合)。
export default {
  score: {
    // 夜明けの隊商
    main: `
key: A
meter: 24
bpm: 92

[A.lead]
E5/24 | _/12 F#5/6 E5/6 | D5/12 C#5/12 | B4/24 | C#5/12 D5/6 E5/6 | B4/12 A4/12 | B4/24 | _/24 |
[A.bass]
A2/12 E3/12 | A2/12 E3/12 | D3/12 A3/12 | E2/12 B2/12 | A2/12 E3/12 | D3/12 A2/12 | E2/12 B2/12 | E2/12 B2/12 |
[A.chords]
A/24 | A/24 | D/24 | E/24 | A/24 | Bm/24 | E/24 | E/24 |

[B.lead]
A4/12 B4/12 | C#5/18 D5/6 | E5/12 A5/12 | F#5/24 | E5/12 D5/6 C#5/6 | B4/12 C#5/12 | A4/24 | _/24 |
[B.counter]
E6/24 | _/24 | _/24 | D6/24 | E6/24 | _/24 | _/24 | _/24 |
[B.bass]
A2/12 E3/12 | A2/12 E3/12 | C#3/12 E3/12 | D3/12 A2/12 | A2/12 E3/12 | E2/12 B2/12 | A2/12 E3/12 | A2/12 E3/12 |
[B.chords]
A/24 | A/24 | C#m/24 | D/24 | A/24 | E7/24 | A/24 | A/24 |
`,
    // 岩の裂け目。オーボエの独り語り
    siq: `
key: Am
meter: 48
bpm: 70

[A.lead]
E5/30 F5/3 E5/3 D#5/3 E5/9 | A5/24 G#5/6 F5/6 E5/12 | F5/6 E5/6 D5/6 C#5/6 D5/24 | E5/48 |
[A.bass]
A2/48 | A2/48 | Bb2/48 | A2/48 |
[A.chords]
Asus4/48 | Am/48 | Bb/48 | A/48 |

[B.lead]
A4/6 Bb4/6 C#5/6 D5/6 E5/24 | F5/3 G5/3 F5/3 E5/3 D5/12 C#5/24 | D5/6 C#5/6 Bb4/6 C#5/6 A4/24 | _/48 |
[B.bass]
A2/48 | A2/48 | Bb2/48 | A2/48 |
[B.chords]
A/48 | A/48 | Gm/48 | A/48 |
`,
    // 正面があらわれる
    front: `
key: G
meter: 36
bpm8: 132

[A.lead]
B4/12 C5/6 D5/12 E5/6 | D5/6 C5/6 B4/6 A4/12 B4/6 | C5/12 D5/6 E5/12 F#5/6 | E5/6 D5/6 C5/6 D5/18 |
[A.bass]
G2/18 D3/18 | D3/18 A2/18 | C3/18 G2/18 | A2/18 D3/18 |
[A.chords]
G/36 | D7/36 | C/36 | D/36 |

[B.lead]
G5/12 F#5/6 E5/12 D5/6 | E5/6 D5/6 C5/6 B4/12 D5/6 | C5/6 B4/6 A4/6 D5/12 F#4/6 | G4/36 |
[B.bass]
G2/18 B2/18 | C3/18 G2/18 | A2/18 D3/18 | G2/18 D3/18 |
[B.chords]
G/36 | C/36 | D7/36 | G/36 |
`,
    // 鉄砲水
    flood: `
key: Am
meter: 24
bpm: 132

[A.lead]
E5/3 F5/3 E5/3 D#5/3 E5/6 A5/6 | G#5/3 F5/3 E5/3 D5/3 E5/12 | F5/3 G5/3 F5/3 E5/3 D5/6 F5/6 | E5/3 D5/3 C#5/3 Bb4/3 A4/12 |
A5/3 Bb5/3 A5/3 G#5/3 A5/6 E5/6 | F5/3 E5/3 D5/3 C#5/3 D5/12 | E5/6 F5/6 G#5/6 A5/6 | E5/12 r/12 |
[A.bass]
A2/6 E3/6 A2/6 E3/6 | A2/6 E3/6 A2/6 E3/6 | D3/6 A2/6 D3/6 A2/6 | A2/6 E3/6 A2/6 E3/6 | A2/6 E3/6 A2/6 E3/6 | Bb2/6 F3/6 Bb2/6 F3/6 | E2/6 B2/6 E2/6 B2/6 | A2/6 E3/6 A2/12 |
[A.chords]
A/24 | E7/24 | Dm/24 | A/24 | A/24 | Bb/24 | E7/24 | A/24 |
`,
    // 日が沈み、ろうそくが灯る
    night: `
key: G
meter: 36
bpm8: 108

[A.lead]
B4/12 C5/6 D5/12 E5/6 | D5/6 C5/6 B4/6 A4/12 B4/6 | C5/12 D5/6 E5/12 F#5/6 | E5/6 D5/6 C5/6 D5/18 |
G5/12 F#5/6 E5/12 D5/6 | E5/6 D5/6 C5/6 B4/12 D5/6 | C5/6 B4/6 A4/6 D5/12 F#4/6 | G4/36 |
[A.bass]
G2/36 | D3/36 | C3/36 | D3/36 | G2/36 | C3/36 | D3/36 | G2/36 |
[A.chords]
G/36 | D7/36 | C/36 | D/36 | G/36 | C/36 | D7/36 | G/36 |
`,
    win: `
key: G
meter: 36
bpm8: 120

[A.lead]
B4/6 D5/6 G5/6 B5/18 | [G4 B4 D5 G5]/36 |
[A.chords]
G/36 | G/36 |
`,
  },
  plan: {
    main: { vol: 1.25, form: [
      { s: 'A', lead: [['clarinet', 0, 0.9]], bass: [['pizz', 0, 0.8]], grid: [['violins', '-', 0.22, 12]] },
      { s: 'B', lead: [['horn', -12, 0.8]], counter: [['violins', 0, 0.25]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.3.', 0.35]] },
    ] },
    siq: { vol: 1.2, form: [
      { s: 'A', lead: [['oboe', 0, 0.9]], bass: [['cellos', 0, 0.45]], grid: [['harp', 'o...5...', 0.4], ['drum', ',.......', 0.3]] },
      { s: 'B', lead: [['oboe', 0, 0.9]], bass: [['cellos', 0, 0.45]], grid: [['tambourine', '......,,', 0.3], ['drum', ',...,...', 0.3]] },
    ] },
    front: { fresh: true, loop: 1, form: [
      { s: 'A', lead: [['violins', 0, 0.9], ['horn', -12, 0.4]], bass: [['cellos', 0, 0.8]], grid: [['harp', '123456', 0.55], ['timpani', 'r.....', 0.35], ['cymbal', 'x.....|......|......|......', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.85], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['harp', '135531', 0.5], ['horn', '-', 0.3]] },
    ] },
    flood: { form: [
      { s: 'A', lead: [['oboe', 0, 0.8], ['violins', 0, 0.6]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'o.o.', 0.6], ['tambourine', 'x,x,x,x,', 0.5]] },
      { s: 'A', lead: [['trumpet', 0, 0.6], ['violins', 0, 0.7]], bass: [['trombone', 0, 0.6]], grid: [['timpani', 'o.oo', 0.7], ['snare', 'x,,,x,,,', 0.45], ['cymbal', 'x...|....|....|....', 0.4]] },
    ] },
    night: { form: [
      { s: 'A', lead: [['celesta', 0, 0.75]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.', 0.4]] },
      { s: 'A', lead: [['violins', 0, 0.7], ['flute', 0, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135531', 0.45], ['box', '5..3..', 0.3]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.8], ['glock', 12, 0.5]], grid: [['harp', '123456', 0.5], ['timpani', 'r.....', 0.4]] }] },
  },
  // 裂け目を抜けて初めて立つ広場は front、崖から戻った広場は night
  scene(mode, ball, want) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    const { x, y, z } = ball;
    if (y > 2.6 && (z < -8 || x > 20 && z < 10)) return 'night';
    if (x > 10 && x < 20 && z < 3.6) return 'flood';
    if (x < 10.5 && z < 10.5) return want === 'night' ? 'night' : 'front';
    if (want === 'night' && z < 10) return 'night';
    return x >= 16.5 && z > 18 ? 'main' : 'siq';
  },
  world: { air: ['wind'], space: 0.45 },
};
