// 「うさぎとかえるの絵巻」の曲。ハイドンの交響曲第94番「驚愕」第2楽章の主題と、岡野貞一「紅葉」。
// どちらも記憶から書いた譜面で、原譜との照合はしていない
const theme = 'C4/6 C4/6 E4/6 E4/6 | G4/6 G4/6 E4/12 | F4/6 F4/6 D4/6 D4/6 | B3/6 B3/6 G3/12 | C4/6 C4/6 E4/6 E4/6 | G4/6 G4/6 E4/12 | C5/6 C5/6 F#4/6 F#4/6 | [B3 G4]/12 r/12 |';
// 主題を細かく刻んだ変奏(この面のために書いた飾り)
const vary = 'C4/3 B3/3 C4/3 D4/3 E4/3 D4/3 E4/3 F4/3 | G4/3 A4/3 G4/3 F4/3 E4/12 | F4/3 E4/3 F4/3 G4/3 D4/3 C#4/3 D4/3 E4/3 | B3/3 C4/3 D4/3 B3/3 G3/12 | C4/3 D4/3 E4/3 C4/3 E4/3 F4/3 G4/3 E4/3 | G4/3 A4/3 B4/3 G4/3 E4/12 | C5/3 B4/3 C5/3 A4/3 F#4/3 G4/3 A4/3 F#4/3 | G4/6 B4/6 D5/6 r/6 |';
const bass = 'C3/12 G2/12 | C3/12 C3/12 | D3/12 G2/12 | G2/12 G2/12 | C3/12 G2/12 | C3/12 C3/12 | A2/12 D3/12 | G2/12 r/12 |';
const chords = 'C/24 | C/24 | G7/24 | G7/24 | C/24 | C/24 | D7/24 | G/24 |';
const score = `
key: C
meter: 24
bpm: 92

[A.lead]
${theme}
[A.bass]
${bass}
[A.chords]
${chords}

[V.lead]
${vary}
[V.counter]
${theme}
[V.bass]
${bass}
[V.chords]
${chords}

[S.lead]
[C5 E5 G5 C6]/12 r/12 | r/24 |
[S.bass]
C2/12 r/12 | r/24 |
[S.chords]
C/24 | C/24 |
`;
const moon = `
key: C
meter: 48
bpm: 76

[G.lead]
E5/12 D5/12 C5/24 | E5/12 F5/12 G5/24 | C6/12 B5/12 A5/12 G5/12 | A5/6 G5/6 F5/6 E5/6 D5/24 | E5/12 D5/12 C5/24 | E5/12 F5/12 G5/24 | C6/12 B5/12 A5/12 G5/12 | A5/6 G5/6 F5/6 E5/6 D5/12 C5/12 |
[G.bass]
C3/48 | C3/48 | F2/24 C3/24 | F2/24 G2/24 | C3/48 | C3/48 | F2/24 C3/24 | G2/24 C3/24 |
[G.chords]
C/48 | C/48 | F/24 C/24 | F/24 G/24 | C/48 | C/48 | F/24 C/24 | G7/24 C/24 |
`;
const win = `
key: C
meter: 24
bpm: 96

[W.lead]
G4/6 G4/6 C5/6 E5/6 | [C5 E5 G5 C6]/24 |
[W.bass]
G2/12 G2/12 | C2/24 |
[W.chords]
G7/24 | C/24 |
`;

export default {
  score: { main: score, moon, win },
  plan: {
    // 川まで: ファゴットとはじく弦で、抜き足のように。二度目に、どんと驚かせる
    main: { vol: 1.1, form: [
      { s: 'A', lead: [['bassoon', -12, 0.75, 's']], bass: [['pizz', 0, 0.55]], grid: [['koto', '.1.3', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.45, 's'], ['flute', 12, 0.45]], bass: [['pizz', 0, 0.6]], grid: [['koto', '.x.x', 0.3]] },
      { s: 'S', lead: [['violins', 0, 0.8], ['horn', -12, 0.6]], bass: [['cellos', 0, 0.8]], grid: [['wadaiko', 'x...', 0.7]] },
      { s: 'V', lead: [['clarinet', 0, 0.65]], counter: [['pizz', 0, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['triangle', '..x.', 0.3]] },
    ] },
    // 追いかけっこと相撲: 速くして太鼓を打つ
    chase: { score: 'main', speed: 1.16, vol: 1.1, form: [
      { s: 'V', lead: [['flute', 12, 0.6], ['clarinet', 0, 0.45]], bass: [['pizz', 0, 0.7]], grid: [['wood', 'x.x.', 0.45], ['wadaiko', 'x...|x.,x', 0.4]] },
      { s: 'A', lead: [['trumpet', 0, 0.55, 's'], ['violins', 12, 0.4]], bass: [['cellos', 0, 0.6, 's']], grid: [['wadaiko', 'x.x.|x.xx', 0.55], ['triangle', '.x.x', 0.3]] },
    ] },
    // 蓮の池: 尺八と琴で、主題をゆっくり唱える
    pond: { score: 'main', speed: 0.72, vol: 1.3, form: [
      { s: 'A', lead: [['shakuhachi', 12, 0.55]], grid: [['koto', '1.3.5.3.', 0.35], ['wood', 'x...', 0.3]] },
      { s: 'V', lead: [['koto', 12, 0.6]], counter: [['shakuhachi', 12, 0.25]], bass: [['cellos', 0, 0.35]] },
    ] },
    // 秋の月
    moon: { vol: 1.35, form: [
      { s: 'G', lead: [['shakuhachi', 0, 0.6]], bass: [['cellos', 0, 0.45]], grid: [['harp', '.x-x', 0.35]] },
      { s: 'G', lead: [['koto', 0, 0.7], ['flute', 0, 0.2]], bass: [['cellos', 0, 0.45]], grid: [['harp', '.x-x', 0.35], ['glock', '..1.', 0.18, 12]] },
    ] },
    win: { fresh: true, last: true, vol: 1.1, form: [{ s: 'W', lead: [['koto', 0, 0.8], ['flute', 0, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['wadaiko', 'x...|x...', 0.8], ['glock', '....|1...', 0.4, 12]] }] },
  },
  band: {
    koto: { short: { lo: 48, hi: 96, sec: 2, tap: 0.12, parts: [[1, 1, 1.6], [2, 0.7, 1], [3, 0.5, 0.7], [4, 0.35, 0.5], [5, 0.25, 0.35], [7, 0.12, 0.2]] }, seat: [-0.3, 0.55, 0.4], centre: 67 },
    shakuhachi: { long: { lo: 57, hi: 88, sec: 3, voices: 1, spread: 0, vib: 18, attack: 0.09, hiss: 0.12, amp: (k) => [0, 1, 0.25, 0.12, 0.05, 0.03][k] || 0 }, seat: [-0.15, 0.5, 0.55], centre: 72 },
    wadaiko: { drum: { sec: 1.2, noise: [0.25, 0.08, 0, 0.12], parts: [[0.16, 1, 1], [0.27, 0.5, 0.5], [0.39, 0.25, 0.25]] }, seat: [0, 0.6, 0.45] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.x < -24 && ball.z > 27.5) return 'moon';
    if (ball.x < -9 && ball.z > 18) return 'pond';
    return ball.x < 15 ? 'chase' : 'main';
  },
  world: { air: ['wind', 'birds', 'crickets'], space: 0.34 },
  bridge: { run: 'koto', hold: [['shakuhachi', 0.2]], roll: 'wadaiko', swell: 'swell' },
  sounds: {
    // 相撲の投げは「驚愕」の一撃
    strike: (s, t) => { s.burst(t, 0.5, 0.45, 260); s.tone(110, t, 0.7, 0.35, 'sine', 45); for (const f of [262, 330, 392, 523]) s.tone(f, t, 0.35, 0.09, 'triangle'); },
    'ding:arrow': (s, t) => { s.burst(t + 0.25, 0.6, 0.22, 2600); s.voice('koto', 784, t, 0.6, 0.9); },
    'ding:gate': (s, t) => { s.tone(130, t, 0.3, 0.3, 'sine', 70); s.burst(t, 0.2, 0.3, 500); },
    'ding:frog': (s, t) => [0, 0.14, 0.42].forEach((d) => s.tone(190, t + d, 0.1, 0.2, 'sawtooth', 320)),
    'ding:drum': (s, t) => [0, 0.22, 0.34, 0.56].forEach((d, i) => s.tone(i % 3 ? 120 : 95, t + d, 0.35, 0.34, 'sine', 55)),
    'ding:hare': (s, t) => [659, 784, 988, 1319].forEach((f, i) => s.voice('koto', f, t + i * 0.08, 0.8, 0.7)),
    goal: (s, t) => { s.tone(90, t + 0.42, 0.9, 0.5, 'sine', 40); s.burst(t + 0.42, 0.35, 0.5, 320); [523, 659, 784, 1047].forEach((f, i) => s.voice('koto', f, t + 0.7 + i * 0.11, 1.4, 0.9)); },
  },
};
