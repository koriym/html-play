// さかさの木の並木道の曲。昼はシューベルト(1797-1828)「楽興の時」第3番、洞から夕暮れと夜はサン=サーンス(1835-1921)「白鳥」。
// 旋律は記憶で書いた(記憶・未照合)。夜明けの前ぶれは自作。
export default {
  score: {
    dawn: `
key: G
meter: 48
bpm: 66

[A.lead]
r/24 D5/12 G5/12 | F#5/36 r/12 | r/24 E5/12 B4/12 | D5/36 r/12 |
[A.bass]
G2/48 | D3/48 | C3/48 | G2/48 |
[A.chords]
G/48 | D/48 | C/48 | G/48 |
`,
    day: `
key: Fm
meter: 24
bpm: 84

[A.lead]
C5/9 Db5/3 C5/6 C5/6 | C5/6 F5/6 E5/6 F5/6 | G5/6 F5/6 E5/6 F5/6 | C5/18 r/6 |
Db5/9 Eb5/3 Db5/6 Db5/6 | C5/6 Bb4/6 Ab4/6 Bb4/6 | C5/6 Ab4/6 G4/6 E4/6 | F4/18 r/6 |
[A.bass]
F2/12 C3/12 | F2/12 C3/12 | C3/12 G2/12 | F2/12 C3/12 |
Bb2/12 F3/12 | F2/12 C3/12 | C3/12 C2/12 | F2/12 r/12 |
[A.chords]
Fm/24 | Fm/24 | C7/24 | Fm/24 | Bbm/24 | Fm/24 | Fm/12 C7/12 | Fm/24 |

[B.lead]
Ab4/6 C5/6 Eb5/12 | Db5/6 C5/6 Bb4/12 | G4/6 Bb4/6 Db5/12 | C5/6 Bb4/6 Ab4/12 |
C5/6 Eb5/6 Ab5/12 | G5/6 F5/6 Eb5/12 | Db5/6 Bb4/6 G4/6 Bb4/6 | Ab4/18 r/6 |
[B.bass]
Ab2/12 Eb3/12 | Eb2/12 Bb2/12 | Eb2/12 Bb2/12 | Ab2/12 Eb3/12 |
Ab2/12 Eb3/12 | C3/12 Eb3/12 | Eb3/12 Eb2/12 | Ab2/12 r/12 |
[B.chords]
Ab/24 | Eb7/24 | Eb7/24 | Ab/24 | Ab/24 | Ab/24 | Eb7/24 | Ab/24 |
`,
    swan: `
key: G
meter: 72
bpm: 84

[A.lead]
G4/24 F#4/12 B3/12 E4/12 D4/12 | G3/24 A3/12 B3/12 C4/24 | D4/12 E4/12 F#4/12 G4/12 A4/12 B4/12 | F#4/60 r/12 |
G4/24 F#4/12 B3/12 E4/12 D4/12 | G3/24 A3/12 B3/12 C4/24 | E4/12 F#4/12 G4/12 A4/12 B4/12 C#5/12 | D5/60 r/12 |
[A.bass]
G2/72 | G2/36 A2/36 | D3/72 | D3/36 D2/36 |
G2/72 | G2/36 A2/36 | E3/36 A2/36 | D3/72 |
[A.chords]
G/72 | G/36 Am7/36 | D7/72 | D/72 | G/72 | G/36 Am7/36 | Em/36 A7/36 | D/72 |

[B.lead]
B4/24 A4/12 D4/12 G4/12 F#4/12 | E4/36 F#4/12 G4/24 | A4/24 B4/12 C5/24 F#4/12 | G4/72 |
[B.bass]
G2/72 | C3/72 | D3/72 | G2/72 |
[B.chords]
G/72 | C/72 | D7/72 | G/72 |
`,
  },
  plan: {
    dawn: { form: [{ s: 'A', lead: [['flute', 0, 0.7]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.3.', 0.4]] }, { s: 'A', lead: [['oboe', 0, 0.65], ['celesta', 12, 0.2]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12341234', 0.4]] }] },
    day: { fresh: true, form: [
      { s: 'A', lead: [['clarinet', 0, 0.8]], bass: [['pizz', 0, 0.85]], grid: [['pizz', '.x.x', 0.35], ['wood', 'x..x..x.', 0.4]] },
      { s: 'A', lead: [['oboe', 0, 0.8]], bass: [['pizz', 0, 0.85]], grid: [['pizz', '.x.x', 0.4], ['wood', 'x.,x.,x,', 0.45]] },
      { s: 'B', lead: [['violins', 0, 0.6], ['flute', 0, 0.5]], bass: [['cellos', 0, 0.6, 's']], grid: [['harp', '1.3.', 0.4], ['wood', 'x...x.x.', 0.4]] },
      { s: 'A', lead: [['flute', 12, 0.6]], bass: [['bassoon', 0, 0.6, 's']], grid: [['pizz', '1324', 0.4], ['triangle', '....x...', 0.35]] },
    ] },
    hollow: { score: 'swan', fresh: true, form: [
      { s: 'B', lead: [['horn', 0, 0.55]], bass: [['cellos', 0, 0.35]], grid: [['harp', '123432123454', 0.5], ['celesta', '..........x.', 0.2, 12]] },
      { s: 'B', lead: [['clarinet', 0, 0.6]], bass: [['cellos', 0, 0.4]], grid: [['harp', '123432123454', 0.5]], grow: true },
    ] },
    eve: { score: 'swan', fresh: true, loop: 1, form: [
      { s: 'A', lead: [['cellos', -12, 1]], bass: [['pizz', 0, 0.4]], grid: [['harp', '123432123454', 0.45]] },
      { s: 'B', lead: [['cellos', -12, 1], ['horn', 0, 0.35]], bass: [['cellos', 0, 0.35]], grid: [['harp', '123432123454', 0.45]], grow: true },
      { s: 'A', lead: [['violins', 12, 0.65], ['cellos', -12, 0.7]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123456545432', 0.45], ['timpani', 'o...........', 0.25]] },
    ] },
    night: { score: 'swan', fresh: true, form: [
      { s: 'A', from: 4, bars: 4, lead: [['flute', 12, 0.45], ['celesta', 12, 0.35]], grid: [['harp', '123432123454', 0.4]], loud: 0.85 },
      { s: 'B', lead: [['violins', 0, 0.6]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123456545432', 0.45], ['glock', '......x.....', 0.2, 12]] },
      { s: 'A', lead: [['cellos', -12, 0.85], ['celesta', 12, 0.2]], bass: [['cellos', 0, 0.35]], grid: [['harp', '123432123454', 0.4]], slow: 1.08 },
    ] },
    win: { score: 'swan', fresh: true, last: true, form: [
      { s: 'B', lead: [['violins', 12, 0.8], ['horn', 0, 0.5], ['celesta', 12, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123456787654', 0.5], ['timpani', 'o...........', 0.35], ['cymbal', '............|............|............|x...........', 0.25]], slow: 1.1 },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'dawn';
    if (ball.vy < -6) return null;
    if (ball.x > 34) return 'dawn';
    if (ball.x > -10) return 'day';
    if (ball.x > -31) return 'hollow';
    return ball.x > -65 ? 'eve' : 'night';
  },
  world: { air: ['wind', 'birds'], space: 0.45 },
};
