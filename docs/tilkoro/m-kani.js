// 赤いカニの島の曲。ラヴェル「ボレロ」の主題を、群れが増えるほど楽器を重ねて弾く。記憶から書いた譜
export default {
  score: {
    main: `
key: C
meter: 36
bpm: 74

[A.lead]
C5/15 B4/3 C5/3 D5/3 C5/3 B4/3 A4/6 | C5/6 C5/3 A4/3 C5/18 B4/3 C5/3 | A4/3 G4/3 E4/3 F4/3 G4/24 | G4/12 F4/3 E4/3 D4/3 E4/3 F4/3 G4/3 A4/6 |
G4/36 | E4/3 F4/3 G4/18 A4/3 G4/3 F4/3 E4/3 | D4/6 E4/3 D4/3 C4/12 C4/3 D4/3 E4/6 | D4/36 |
[A.bass]
C2/12 G2/12 G2/12 | C2/12 G2/12 G2/12 | C2/12 G2/12 G2/12 | C2/12 G2/12 G2/12 |
C2/12 G2/12 G2/12 | C2/12 G2/12 G2/12 | G1/12 G2/12 G2/12 | G1/12 G2/12 G2/12 |
[A.chords]
C/36 | C/36 | C/36 | C/36 | C/36 | C/36 | G7/36 | G7/36 |

[B.lead]
A#5/15 A5/3 A#5/3 C6/3 A#5/3 A5/3 G5/6 | A#5/6 A#5/3 G5/3 A#5/24 | A#5/6 A5/3 F5/3 G5/18 A5/6 | G5/24 F5/3 E5/3 D5/3 E5/3 |
F5/6 E5/3 D5/3 C5/18 D5/3 E5/3 | F5/12 E5/6 D5/6 E5/12 | D5/6 C5/6 B4/6 C5/6 D5/12 | C5/36 |
[B.bass]
C2/12 G2/12 G2/12 | C2/12 G2/12 G2/12 | C2/12 G2/12 G2/12 | C2/12 G2/12 G2/12 |
C2/12 G2/12 G2/12 | F2/12 C3/12 C3/12 | G1/12 G2/12 G2/12 | C2/12 G2/12 C3/12 |
[B.chords]
C7/36 | C7/36 | Gm7/36 | C/36 | C/36 | F/36 | G7/36 | C/36 |
`,
  },
  plan: {
    main: {
      form: [
        { s: 'A', lead: [['flute', 0, 0.6]], bass: [['pizz', 0, 0.55]], grid: [['snare', 'X..,,,x..,,,x..x..', 0.16]] },
        { s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.65]], grid: [['snare', 'X..,,,x..,,,x..x..', 0.24], ['harp', 'x.....,.....,.....', 0.3]] },
        { s: 'B', lead: [['bassoon', -12, 0.75], ['harp', 0, 0.25]], bass: [['pizz', 0, 0.7], ['cellos', 0, 0.3]], grid: [['snare', 'X..,,,x..,,,x..x..', 0.3], ['pizz', '..x...x...x.', 0.3]] },
        { s: 'A', lead: [['oboe', 0, 0.7], ['flute', 12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['snare', 'X..,,,x..,,,x..x..', 0.38], ['pizz', '..x...x...x.', 0.35]] },
        { s: 'B', lead: [['trumpet', -12, 0.6], ['flute', 0, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['snare', 'X..,,,x..,,,x..x..', 0.45], ['horn', '..x...x...x.', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.75], ['horn', -12, 0.5]], bass: [['cellos', 0, 0.75], ['trombone', 12, 0.3]], grid: [['snare', 'X..,,,x..,,,x..x..', 0.55], ['timpani', 'o.....f.....f.....', 0.35]], lift: true },
        { s: 'B', lead: [['violins', 0, 0.75], ['trumpet', -12, 0.6], ['flute', 12, 0.35]], bass: [['cellos', 0, 0.8], ['trombone', 12, 0.4]], grid: [['snare', 'X..,,,x..,,,x..x..', 0.6], ['timpani', 'o.....f.....f.....', 0.45], ['cymbal', 'x.................', 0.25]] },
      ],
      loop: 2,
    },
    // 月の浜は同じ主題を静かに
    moon: {
      score: 'main', speed: 0.88, vol: 0.9,
      form: [
        { s: 'A', lead: [['harp', 0, 0.8], ['box', 12, 0.35]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.....3.....5.....', 0.22]] },
        { s: 'B', lead: [['clarinet', -12, 0.65]], bass: [['cellos', 0, 0.45]], grid: [['celesta', '......1.....3.....', 0.25], ['harp', '1.....3.....5.....', 0.2]] },
        { s: 'A', lead: [['flute', 0, 0.6], ['glock', 12, 0.15]], bass: [['pizz', 0, 0.5]], grid: [['snare', 'X..,,,x..,,,x..x..', 0.14]] },
      ],
    },
    // 夜明け。全員で
    win: {
      score: 'main', fresh: true, last: true,
      form: [{ s: 'B', from: 4, lead: [['violins', 0, 0.8], ['trumpet', -12, 0.65], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.8], ['trombone', 12, 0.4]], grid: [['snare', 'X..,,,x..,,,x..x..', 0.6], ['timpani', 'o.....f.....f.....', 0.5], ['cymbal', 'x.................', 0.35]] }],
    },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    return ball.z > 35.5 && ball.x > 22 ? 'moon' : 'main';
  },
  sounds: {
    strike: (s, t) => { s.burst(t, 0.9, 0.55, 900); s.tone(90, t, 0.4, 0.35, 'sine', 320); },
    float: (s, t) => s.burst(t, 0.6, 0.25, 2200),
  },
  world: { air: ['sea', 'birds', 'crickets'], space: 0.35 },
};
