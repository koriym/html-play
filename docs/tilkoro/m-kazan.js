// 曲はベルリオーズ 幻想交響曲。第4楽章「断頭台への行進」の下る主題と金管の行進、第2楽章「舞踏会」のワルツを元にした自作の編曲。旋律は記憶で書いた(未照合)
export default {
  score: {
    march: `
key: Gm
meter: 48
bpm: 100

[A.lead]
G4/24 F4/12 Eb4/12 | D4/24 C4/24 | Bb3/18 A3/6 G3/24 | _/24 r/24 | G5/24 F5/12 Eb5/12 | D5/24 C5/24 | Bb4/18 A4/6 G4/24 | _/24 r/12 D4/12 |
[A.counter]
Bb3/48 | A3/48 | D3/48 | r/48 | Bb4/48 | A4/48 | D4/24 Bb3/24 | r/48 |
[A.bass]
G2/24 D2/24 | D2/24 D2/24 | G2/24 D2/24 | G2/12 r/12 D2/12 r/12 | G2/24 D2/24 | A2/24 D2/24 | G2/24 D2/24 | G2/12 r/36 |
[A.chords]
Gm/48 | D/48 | Gm/48 | Gm/48 | Gm/48 | D7/48 | Gm/48 | Gm/48 |

[B.lead]
Bb4/18 Bb4/6 Bb4/12 C5/12 | D5/24 Bb4/24 | C5/18 C5/6 C5/12 D5/12 | Eb5/24 C5/24 | D5/18 D5/6 F5/12 D5/12 | Eb5/12 D5/12 C5/12 Bb4/12 | A4/18 Bb4/6 C5/12 A4/12 | Bb4/36 r/12 |
[B.counter]
D4/48 | F4/48 | F4/48 | G4/48 | F4/48 | G4/48 | F4/48 | D4/36 r/12 |
[B.bass]
Bb2/24 F2/24 | Bb2/24 F2/24 | F2/24 C3/24 | C3/24 G2/24 | Bb2/24 F2/24 | Eb2/24 Eb3/24 | F2/24 F2/24 | Bb2/36 r/12 |
[B.chords]
Bb/48 | Bb/48 | F7/48 | Cm/48 | Bb/48 | Eb/48 | F7/48 | Bb/48 |
`,
    waltz: `
key: A
meter: 36
bpm: 132

[A.lead]
C#5/24 E5/12 | A5/24 E5/12 | G#5/12 F#5/12 E5/12 | C#5/36 | D5/24 F#5/12 | B5/24 F#5/12 | A5/12 G#5/12 F#5/12 | E5/36 |
[A.counter]
E4/36 | A4/36 | B4/36 | A4/36 | F#4/36 | F#4/36 | D4/36 | C#4/36 |
[A.bass]
A2/12 r/24 | A2/12 r/24 | E2/12 r/24 | A2/12 r/24 | D2/12 r/24 | B2/12 r/24 | E2/12 r/24 | A2/12 r/24 |
[A.chords]
A/36 | A/36 | E7/36 | A/36 | D/36 | Bm/36 | E7/36 | A/36 |
`,
    win: `
key: Bb
meter: 48
bpm: 96

[A.lead]
F4/18 F4/6 Bb4/12 D5/12 | F5/24 D5/12 F5/12 | Bb5/36 r/12 | [D4 F4 Bb4 D5]/48 |
[A.bass]
Bb2/24 F2/24 | Bb2/24 D2/24 | Eb2/24 F2/24 | Bb2/48 |
[A.chords]
Bb/48 | Bb/48 | Eb/24 F7/24 | Bb/48 |
`,
  },
  plan: {
    // 朝の浜。ワルツをゆっくり、木管で
    base: { score: 'waltz', vol: 1.4, speed: 0.82, form: [
      { s: 'A', lead: [['flute', 0, 0.6]], bass: [['pizz', 0, 0.45]], grid: [['harp', '1..3..5..', 0.3]] },
      { s: 'A', lead: [['clarinet', -12, 0.55]], counter: [['flute', 0, 0.25]], bass: [['pizz', 0, 0.45]], grid: [['harp', '1.3.5.', 0.3]] },
    ] },
    // しまの谷。行進をぬき足で
    valley: { score: 'march', vol: 1.3, speed: 1.04, form: [
      { s: 'A', lead: [['bassoon', -12, 0.65]], bass: [['pizz', 0, 0.6]], grid: [['timpani', 'x...x...', 0.18], ['wood', '..x...x.', 0.25]] },
      { s: 'A', from: 4, lead: [['clarinet', -12, 0.5], ['oboe', 0, 0.3]], counter: [['bassoon', -12, 0.3]], bass: [['pizz', 0, 0.6]], grid: [['snare', 'x..x..x.', 0.15]] },
    ] },
    spring: { score: 'waltz', vol: 1.3, form: [
      { s: 'A', lead: [['violins', 0, 0.55], ['glock', 12, 0.15]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.4]], grid: [['harp', '123456', 0.4], ['triangle', 'x.....', 0.2]] },
      { s: 'A', lead: [['flute', 0, 0.55], ['celesta', 0, 0.3]], bass: [['pizz', 0, 0.55]], grid: [['harp', '654321', 0.35]] },
    ] },
    // 溶岩の管。低く、間をあけて
    tube: { score: 'march', vol: 1.5, speed: 0.86, form: [
      { s: 'A', lead: [['cellos', -24, 0.6]], bass: [['cellos', 0, 0.3]], grid: [['timpani', 'x.......', 0.3]] },
      { s: 'A', from: 4, lead: [['bassoon', -12, 0.55]], counter: [['horn', -12, 0.25]], bass: [['pizz', 0, 0.5]], grid: [['timpani', 'x.....xx', 0.25], ['harp', '1...5...', 0.25]] },
    ] },
    // 火口。金管の行進を全員で
    crater: { score: 'march', vol: 1.15, speed: 1.08, form: [
      { s: 'B', lead: [['trumpet', 0, 0.55], ['violins', 0, 0.45]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['snare', 'x..xx.x.', 0.3], ['timpani', 'x...x...', 0.35]] },
      { s: 'A', from: 4, lead: [['violins', 0, 0.65], ['trombone', -24, 0.4]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['snare', 'x.x.x.xx', 0.25], ['timpani', 'x.....x.', 0.35]] },
    ] },
    lookout: { score: 'waltz', vol: 1.2, speed: 0.9, form: [
      { s: 'A', lead: [['horn', -12, 0.55]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.4]], grid: [['harp', '135', 0.35], ['box', 'x..', 0.15]] },
    ] },
    win: { score: 'win', fresh: true, last: true, vol: 1.05, form: [
      { s: 'A', lead: [['trumpet', 0, 0.55], ['violins', 0, 0.6], ['glock', 12, 0.2]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345678', 0.4], ['cymbal', 'x.......', 0.25], ['timpani', 'x...x...', 0.3]] },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'menu' || mode === 'level') return 'base';
    if (mode !== 'play') return null;
    if (ball.vy < -6) return null;
    if (ball.z < -60) return 'lookout';
    if (ball.z < -24) return 'crater';
    if (ball.z < 8 && ball.y > 8) return 'tube';
    if (ball.x < -5 && ball.z < 22) return 'spring';
    if (ball.x < 11) return 'valley';
    return 'base';
  },
  sounds: {
    goal: (s, t) => [233, 294, 349, 466, 587].forEach((f, i) => s.voice('harp', f, t + i * 0.12, 1.6, 0.9)),
    check: (s, t) => [466, 698].forEach((f, i) => s.voice('glass', f, t + i * 0.13, 1.1, 0.8)),
    splash: (s, t) => s.burst(t, 0.5, 0.3, 900),
  },
  bridge: { run: 'harp', hold: [['horn', 0.2]], roll: 'timpani', swell: 'swell' },
  world: { air: ['wind', 'birds'], space: 0.4 },
};
