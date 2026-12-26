// 曲は J.S.バッハ 管弦楽組曲第2番 BWV 1067「バディヌリ」。冒頭の主題と属調の形を元にした自作の編曲。旋律は記憶で書いた(未照合)、つなぎと対旋律は自作
export default {
  score: {
    main: `
key: Bm
meter: 24
bpm: 96

[A.lead]
B5/6 D6/3 B5/3 F#5/6 B5/3 F#5/3 | D5/6 F#5/3 D5/3 B4/12 | F#4/3 B4/3 D5/3 B4/3 C#5/3 B4/3 C#5/3 B4/3 | A#4/3 C#5/3 E5/3 C#5/3 D5/6 B4/6 |
B5/6 D6/3 B5/3 F#5/6 B5/3 F#5/3 | D5/6 F#5/3 D5/3 B4/12 | D5/6 D5/6 D5/6 D5/6 | D5/3 F#5/3 B5/3 F#5/3 E5/6 A#4/6 |
[A.counter]
D4/12 D4/12 | F#4/12 D4/12 | D4/12 E4/12 | E4/12 D4/12 |
D4/12 D4/12 | F#4/12 D4/12 | G4/12 G4/12 | F#4/12 C#4/12 |
[A.bass]
B2/6 D3/6 B2/6 D3/6 | B2/6 F#2/6 B2/12 | B2/6 F#3/6 E3/6 G3/6 | F#3/6 F#2/6 B2/12 |
B2/6 D3/6 B2/6 D3/6 | B2/6 F#2/6 B2/12 | G2/6 B2/6 G2/6 B2/6 | B2/6 D3/6 F#3/6 F#2/6 |
[A.chords]
Bm/24 | Bm/24 | Bm/12 Em/12 | F#7/12 Bm/12 |
Bm/24 | Bm/24 | G/24 | Bm/12 F#/12 |

[B.lead]
F#5/6 A5/3 F#5/3 C#5/6 F#5/3 C#5/3 | A4/6 C#5/3 A4/3 F#4/12 | A4/6 C#5/6 A5/6 C#5/6 | B4/3 D5/3 F#5/3 D5/3 E#5/6 C#5/6 |
F#5/6 A5/3 F#5/3 D5/6 F#5/3 D5/3 | B4/6 D5/3 B4/3 G4/6 E5/6 | D5/3 C#5/3 B4/3 A4/3 B4/6 G#4/6 | F#4/24 |
[B.counter]
A4/24 | E4/12 C#4/12 | E4/24 | F#4/12 G#4/12 |
A4/12 F#4/12 | G4/12 B4/12 | F#4/12 E#4/12 | C#4/24 |
[B.bass]
F#2/6 A2/6 F#2/6 A2/6 | F#2/6 C#3/6 F#2/12 | A2/6 E3/6 A2/6 E3/6 | B2/6 D3/6 C#3/6 C#2/6 |
F#2/6 A2/6 D3/6 A2/6 | G2/6 B2/6 E3/6 C#3/6 | D3/6 A2/6 B2/6 C#3/6 | F#2/24 |
[B.chords]
F#m/24 | F#m/24 | A/24 | Bm/12 C#7/12 |
F#m/12 D/12 | G/12 Em/12 | D/12 C#7/12 | F#m/24 |
`,
    win: `
key: D
meter: 48
bpm: 92

[A.lead]
A5/6 D6/6 F#6/12 E6/6 D6/6 C#6/6 E6/6 | [F#5 A5 D6]/48 |
[A.counter]
F#4/24 G4/24 | A4/48 |
[A.bass]
D3/24 A2/24 | D2/48 |
[A.chords]
D/24 A7/24 | D/48 |
`,
  },
  plan: {
    // 夜明けの雲の上。ゆったり、笛と竪琴
    main: { score: 'main', vol: 1.5, speed: 0.72, form: [
      { s: 'A', lead: [['flute', 0, 0.75]], bass: [['cellos', 0, 0.3]], grid: [['harp', '1.3.5.3.', 0.3]] },
      { s: 'B', lead: [['flute', 0, 0.65]], counter: [['violins', 0, 0.22]], bass: [['cellos', 0, 0.3]], grid: [['harp', '1.3.5.3.', 0.3]] },
    ] },
    // ヤギの森。はねる調子
    goats: { score: 'main', vol: 1.35, form: [
      { s: 'A', lead: [['flute', 0, 0.8]], bass: [['pizz', 0, 0.65]], grid: [['wood', '..x...x.', 0.3]] },
      { s: 'A', lead: [['oboe', 0, 0.45], ['flute', 0, 0.35]], counter: [['bassoon', -12, 0.3]], bass: [['pizz', 0, 0.65]], grid: [['tambourine', '.x.x', 0.18], ['wood', 'x..x..x.', 0.2]] },
      { s: 'B', lead: [['clarinet', -12, 0.65]], counter: [['flute', 0, 0.25]], bass: [['pizz', 0, 0.6]], grid: [['wood', '..x...x.', 0.3]] },
    ] },
    // 花の丘。弦が加わって広く
    hill: { score: 'main', vol: 1.25, speed: 0.9, form: [
      { s: 'B', lead: [['violins', 0, 0.55], ['flute', 0, 0.45]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123456', 0.35], ['triangle', 'x...', 0.2]] },
      { s: 'A', lead: [['violins', 0, 0.55], ['oboe', 0, 0.3]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.3.', 0.4]] },
    ] },
    // 川と滝。間をあけて、水の粒のように
    river: { score: 'main', vol: 1.5, speed: 0.66, form: [
      { s: 'A', lead: [['clarinet', -12, 0.55]], bass: [['cellos', 0, 0.3]], grid: [['celesta', '1.3.5...', 0.3], ['harp', '654321', 0.25]] },
      { s: 'B', lead: [['flute', 0, 0.55]], bass: [['pizz', 0, 0.35]], grid: [['celesta', '5.3.1...', 0.3], ['harp', '123456', 0.25]] },
    ] },
    // 夕方の干し場。みんなでにぎやかに
    yard: { score: 'main', vol: 1.2, speed: 0.94, form: [
      { s: 'A', lead: [['violins', 0, 0.55], ['oboe', 0, 0.4]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['tambourine', 'x.xx', 0.25], ['drum', 'x.,.', 0.3]] },
      { s: 'B', lead: [['flute', 0, 0.6], ['violins', 0, 0.3]], counter: [['bassoon', -12, 0.3]], bass: [['pizz', 0, 0.65]], grid: [['tambourine', 'x.xx', 0.2], ['drum', 'x.,.', 0.3], ['harp', '1.5.', 0.25]] },
    ] },
    // 夜の家の前。同じ主題を半分ほどの速さで
    night: { score: 'main', vol: 1.6, speed: 0.56, form: [
      { s: 'A', lead: [['clarinet', -12, 0.55]], bass: [['cellos', 0, 0.3]], grid: [['harp', '1...5...', 0.3]] },
      { s: 'B', lead: [['flute', 0, 0.45]], counter: [['horn', -12, 0.2]], bass: [['cellos', 0, 0.3]], grid: [['harp', '1.3.5.3.', 0.25], ['box', 'x...', 0.12]] },
    ] },
    win: { score: 'win', fresh: true, last: true, vol: 1.1, form: [
      { s: 'A', lead: [['flute', 0, 0.7], ['violins', -12, 0.5], ['glock', 0, 0.12]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.4], ['triangle', 'x.......', 0.25]] },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'menu' || mode === 'level') return 'main';
    if (mode !== 'play') return null;
    if (ball.vy < -6) return null;
    const s = ball.x + ball.z;
    return s > 62 ? 'main' : s > 16 ? 'goats' : s > -17 ? 'hill' : s > -52 ? 'river' : s > -81 ? 'yard' : 'night';
  },
  sounds: {
    goal: (s, t) => [294, 370, 440, 587, 740].forEach((f, i) => s.voice('harp', f, t + i * 0.12, 1.6, 0.9)),
    check: (s, t) => [494, 740].forEach((f, i) => s.voice('glass', f, t + i * 0.13, 1.1, 0.8)),
    splash: (s, t) => s.burst(t, 0.5, 0.3, 900),
  },
  world: { air: ['wind', 'birds'], space: 0.34 },
};
