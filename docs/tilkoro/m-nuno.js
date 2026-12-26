// シューマン(1810-1856)「子供のためのアルバム」作品68-1「メロディー」(20小節。前の4小節を繰り返し、後ろの8小節も繰り返す)。
// 音は Mutopia 647(ペータース版を浄書、Philippe Hézaine、CC BY-SA 2.5)の .ly と照らした。指使いと強弱は写していない
export default {
  score: {
    main: `
key: C
meter: 48
bpm: 66

[A.lead]
E5/12 D5/12 C5/12 B4/12 |
A4/6 C5/6 B4/6 D5/6 C5/12 G4/12 |
G5/12 F5/12 E5/12 C5/12 |
B4/12 [F#4 A4]/12 G4/12 r/12 |
[A.counter]
C4/6 G4/6 F4/6 G4/6 E4/6 G4/6 C4/6 E4/6 |
F4/6 D4/6 G4/6 F4/6 E4/6 F4/6 E4/6 D4/6 |
E4/6 G4/6 D4/6 G4/6 C4/6 G4/6 E4/6 G4/6 |
D4/6 G4/6 C4/6 D4/6 B3/6 D4/6 G3/12 |
[B.lead]
D5/12 C5/12 B4/12 r/12 |
F5/12 E5/12 D5/12 r/12 |
A5/12 G5/12 F5/12 E5/12 |
D5/6 F5/6 E5/6 G5/6 F5/18 D5/6 |
[B.counter]
F4/6 G4/6 E4/6 G4/6 D4/6 G4/6 F#4/6 G4/6 |
D4/6 G4/6 C4/6 G4/6 B3/6 G4/6 F#4/6 G4/6 |
F4/6 G4/6 E4/6 G4/6 D4/6 G4/6 C4/6 G4/6 |
B3/6 G4/6 C4/6 C#4/6 D4/12 G4/12 |
[B.bass]
r/48 |
r/48 |
r/48 |
r/24 A4/6 C5/6 B4/6 D5/6 |
[C.lead]
[C5 E5]/12 D5/12 C5/12 B4/12 |
A4/6 C5/6 B4/6 D5/6 C5/12 G4/12 |
A5/12 G5/12 [B4 F5]/12 [C5 E5]/12 |
D5/6 F5/6 B4/6 D5/6 C5/12 r/12 |
[C.counter]
C4/6 G4/6 F4/6 G4/6 E4/6 G4/6 C4/6 E4/6 |
F4/6 D4/6 G4/6 F4/6 E4/6 F4/6 E4/6 C4/6 |
F4/6 C5/6 E4/6 C5/6 D4/6 G4/6 C4/6 G4/6 |
F4/6 A4/6 G4/6 F4/6 E4/6 G4/6 C4/6 E4/6 |
`,
    win: `
key: C
meter: 48
bpm: 66

[A.lead]
A5/12 G5/12 [B4 F5]/12 [C5 E5]/12 |
D5/6 F5/6 B4/6 D5/6 C5/24 |
[A.counter]
F4/6 C5/6 E4/6 C5/6 D4/6 G4/6 C4/6 G4/6 |
F4/6 A4/6 G4/6 F4/6 E4/6 G4/6 C4/12 |
`,
  },
  plan: {
    // 朝の板の間。笛と爪弾き
    main: {
      vol: 0.8,
      form: [
        { s: 'A', lead: [['harp', 0, 0.95]], counter: [['pizz', 0, 0.45]] },
        { s: 'A', lead: [['flute', 0, 0.75]], counter: [['harp', 0, 0.55]] },
        { s: 'B', lead: [['flute', 0, 0.75]], counter: [['harp', 0, 0.55]], bass: [['harp', 0, 0.55]] },
        { s: 'C', lead: [['violins', 0, 0.55], ['flute', 12, 0.25]], counter: [['harp', 0, 0.55]] },
      ],
    },
    // かめの台。雨だれのような爪弾き
    jars: {
      score: 'main',
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.75]], counter: [['pizz', 0, 0.55]] },
        { s: 'B', lead: [['clarinet', 0, 0.75]], counter: [['pizz', 0, 0.55]], bass: [['pizz', 0, 0.55]] },
        { s: 'C', lead: [['clarinet', 0, 0.75]], counter: [['pizz', 0, 0.55]] },
      ],
    },
    // 月の川。低い弦と、木を打つ音
    night: {
      score: 'main', speed: 0.94,
      form: [
        { s: 'A', lead: [['cellos', -24, 0.8]], counter: [['harp', 0, 0.35]] },
        { s: 'B', lead: [['cellos', -24, 0.8]], counter: [['harp', 0, 0.35]], bass: [['harp', 0, 0.35]] },
        { s: 'C', lead: [['cellos', -24, 0.8]], counter: [['harp', 0, 0.35]] },
      ],
    },
    // 雪の屋根
    snow: {
      score: 'main',
      form: [
        { s: 'A', lead: [['celesta', 12, 0.7], ['horn', -12, 0.25]], counter: [['pizz', 0, 0.45]] },
        { s: 'B', lead: [['celesta', 12, 0.7], ['horn', -12, 0.25]], counter: [['pizz', 0, 0.45]], bass: [['pizz', 0, 0.45]] },
        { s: 'C', lead: [['celesta', 12, 0.7], ['horn', -12, 0.25]], counter: [['pizz', 0, 0.45]] },
      ],
    },
    // 夕方の丘
    hill: {
      score: 'main', vol: 1,
      form: [
        { s: 'B', lead: [['violins', 0, 0.8], ['flute', 12, 0.3]], counter: [['cellos', -12, 0.45], ['harp', 0, 0.3]], bass: [['cellos', -12, 0.45], ['harp', 0, 0.3]] },
        { s: 'C', lead: [['violins', 0, 0.8], ['flute', 12, 0.3]], counter: [['cellos', -12, 0.45], ['harp', 0, 0.3]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.8], ['glock', 12, 0.5]], counter: [['harp', 0, 0.55]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.y > 10) return 'hill';
    if (ball.y > 6 && ball.x < 4.5) return 'snow';
    if (ball.x < 13.2 && ball.z < 27) return 'night';
    if (ball.x < 22 && ball.z > 22) return 'jars';
    return 'main';
  },
  sounds: {
    strike: (s, t) => { s.tone(190, t, 0.16, 0.45, 'sine', 90); s.burst(t, 0.07, 0.3, 1400); },
    spring: (s, t) => { s.tone(130, t, 0.35, 0.4, 'sine', 320); s.burst(t, 0.12, 0.25, 600); },
  },
  world: { air: ['birds', 'wind'], space: 0.35 },
};
