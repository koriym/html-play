// チャイコフスキー「こんぺい糖の踊り」(海面と珊瑚)と、オッフェンバック「ホフマンの舟歌」(沈船から朝まで)。旋律は記憶で書いた(未照合)
export default {
  score: {
    plum: `
key: Em
meter: 24
bpm: 66

[A.lead]
G5/6 E5/6 G5/12 | F#5/12 D#5/6 E5/6 | D5/6 D5/6 D5/12 | C#5/6 C#5/6 C#5/12 | C5/6 C5/6 C5/12 | B4/6 E5/6 C5/6 E5/6 | B4/12 r/12 | r/24 | G5/6 E5/6 G5/12 | F#5/12 D#5/6 E5/6 | G5/6 G5/6 G5/12 | F#5/6 F#5/6 F#5/12 | B5/6 B5/6 B5/12 | A5/6 G5/6 F#5/6 D#5/6 | E5/12 r/12 | r/24 |
[A.counter]
r/6 G3/6 r/6 G3/6 | r/6 A3/6 r/6 A3/6 | r/6 F#3/6 r/6 F#3/6 | r/6 G3/6 r/6 G3/6 | r/6 C4/6 r/6 C4/6 | r/6 G3/6 r/6 G3/6 | r/6 A3/6 r/6 A3/6 | r/6 G3/6 r/6 G3/6 | r/6 G3/6 r/6 G3/6 | r/6 A3/6 r/6 A3/6 | r/6 G3/6 r/6 G3/6 | r/6 A3/6 r/6 A3/6 | r/6 B3/6 r/6 B3/6 | r/6 A3/6 r/6 A3/6 | r/6 G3/6 r/6 G3/6 | r/6 G3/6 r/6 G3/6 |
[A.bass]
E2/6 r/6 B2/6 r/6 | B2/6 r/6 F#2/6 r/6 | B2/6 r/6 F#2/6 r/6 | A2/6 r/6 E2/6 r/6 | A2/6 r/6 E2/6 r/6 | E2/6 r/6 B2/6 r/6 | B2/6 r/6 F#2/6 r/6 | E2/6 r/6 B2/6 r/6 | E2/6 r/6 B2/6 r/6 | B2/6 r/6 F#2/6 r/6 | E2/6 r/6 B2/6 r/6 | B2/6 r/6 F#2/6 r/6 | G2/6 r/6 D3/6 r/6 | B2/6 r/6 F#2/6 r/6 | E2/6 r/6 B2/6 r/6 | E2/6 r/6 B2/6 r/6 |
[A.chords]
Em/24 | B7/24 | Bm/24 | A7/24 | Am/24 | Em/24 | B7/24 | Em/24 | Em/24 | B7/24 | Em/24 | B7/24 | G/24 | B7/24 | Em/24 | Em/24 |
`,
    boat: `
key: D
meter: 36
bpm8: 138

[A.lead]
F#5/12 F#5/6 F#5/12 G5/6 | A5/12 A5/6 A5/18 | A5/12 G5/6 F#5/12 A5/6 | E5/36 |
E5/12 E5/6 E5/12 F#5/6 | G5/12 G5/6 G5/18 | G5/12 F#5/6 E5/12 G5/6 | F#5/36 |
[A.counter]
D5/18 D5/18 | F#5/36 | F#5/18 D5/18 | C#5/36 |
C#5/18 C#5/18 | E5/36 | E5/18 C#5/18 | D5/36 |
[A.bass]
D3/18 A2/18 | D3/18 A2/18 | D3/18 F#3/18 | A2/18 E3/18 |
A2/18 E3/18 | A2/18 E3/18 | A2/18 C#3/18 | D3/18 A2/18 |
[A.chords]
D/36 | D/36 | D/36 | A/36 |
A7/36 | A7/36 | A7/36 | D/36 |

[B.lead]
A5/12 B5/6 C#6/12 D6/6 | B5/18 G5/18 | F#5/12 G5/6 A5/12 B5/6 | A5/36 |
B5/12 A5/6 G5/12 F#5/6 | E5/18 G5/18 | F#5/12 E5/6 D5/12 C#5/6 | D5/36 |
[B.counter]
F#5/36 | G5/18 D5/18 | D5/36 | F#5/36 |
G5/36 | C#5/36 | D5/18 A4/18 | F#4/36 |
[B.bass]
D3/18 A2/18 | G2/18 D3/18 | D3/18 A2/18 | D3/36 |
G2/18 D3/18 | A2/18 E3/18 | D3/18 A2/18 | D3/36 |
[B.chords]
D/36 | G/36 | D/36 | D/36 |
G/36 | A7/36 | D/18 A7/18 | D/36 |
`,
    dark: `
key: Dm
meter: 36
bpm8: 132

[A.lead]
F5/12 F5/6 F5/12 G5/6 | A5/12 A5/6 A5/18 | A5/12 G5/6 F5/12 A5/6 | E5/36 |
E5/12 E5/6 E5/12 F5/6 | G5/12 G5/6 G5/18 | G5/12 F5/6 E5/12 G5/6 | F5/36 |
[A.bass]
D2/18 D3/18 | D2/18 D3/18 | D2/18 F3/18 | A2/18 A2/18 |
A2/18 E3/18 | A2/18 E3/18 | A2/18 C#3/18 | D2/36 |
[A.chords]
Dm/36 | Dm/36 | Dm/36 | A/36 |
A7/36 | A7/36 | A7/36 | Dm/36 |
`,
    win: `
key: D
meter: 36
bpm8: 126

[A.lead]
D5/6 F#5/6 A5/6 D6/18 | [F#5 A5 D6]/36 |
[A.counter]
F#4/6 A4/6 D5/6 F#5/18 | [D4 F#4 A4]/36 |
[A.bass]
D2/36 | D2/36 |
[A.chords]
D/36 | D/36 |
`,
  },
  plan: {
    sea: { score: 'plum', form: [
      { s: 'A', lead: [['celesta', 0, 0.8]], counter: [['pizz', 0, 0.45]], bass: [['pizz', 0, 0.6]], grid: [['triangle', '..,.', 0.2]] },
      { s: 'A', lead: [['clarinet', 0, 0.6], ['celesta', 12, 0.3]], counter: [['pizz', 0, 0.45]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.3.', 0.28]] },
      { s: 'A', lead: [['flute', 0, 0.55], ['celesta', 12, 0.4]], counter: [['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['harp', '13531353', 0.28], ['violins', 'x---', 0.15]], grow: true },
    ] },
    wreck: { score: 'boat', fresh: true, form: [
      { s: 'A', lead: [['oboe', 0, 0.7]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135135', 0.45]] },
      { s: 'B', lead: [['flute', 0, 0.7]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123432', 0.45]] },
    ] },
    vent: { score: 'dark', fresh: true, form: [
      { s: 'A', lead: [['bassoon', -24, 0.75], ['cellos', -24, 0.35]], bass: [['cellos', 0, 0.6], ['timpani', 0, 0.3]], grid: [['pizz', '.35.35', 0.45], ['timpani', 'x..,..', 0.3]] },
      { s: 'A', lead: [['horn', -12, 0.65]], bass: [['trombone', 0, 0.45]], grid: [['violins', '~-----', 0.2], ['timpani', 'x..x,,', 0.3]] },
    ] },
    abyss: { score: 'boat', speed: 0.72, vol: 0.85, form: [
      { s: 'A', lead: [['celesta', 0, 0.75]], bass: [['cellos', -12, 0.4]], grid: [['harp', '1.....|..3...|....5.|......', 0.35]] },
      { s: 'B', lead: [['box', 0, 0.75]], bass: [['cellos', -12, 0.4]], grid: [['violins', 'x-----', 0.18]] },
    ] },
    rise: { score: 'boat', fresh: true, loop: 1, form: [
      { s: 'A', bars: 4, grow: true, lead: [['cellos', -24, 0.7]], bass: [['cellos', -12, 0.5]], grid: [['timpani', 'rrrrrr', 0.22], ['harp', '123456', 0.45]] },
      { s: 'A', lead: [['violins', 0, 0.85], ['flute', 12, 0.25]], counter: [['horn', -12, 0.6]], bass: [['cellos', 0, 0.7], ['timpani', 0, 0.3]], grid: [['harp', '135135', 0.55], ['swell', 'x.....', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.85], ['trumpet', -12, 0.3]], counter: [['flute', 0, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['harp', '135635', 0.55], ['triangle', 'x..x..', 0.3]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.85], ['glock', 12, 0.45]], counter: [['horn', -12, 0.55]], bass: [['cellos', 0, 0.7], ['timpani', 0, 0.45]], grid: [['harp', '123456', 0.55], ['cymbal', 'x.....', 0.3]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'sea';
    if (ball.x > 45 && ball.z < 25) return 'rise';
    if (ball.vy < -6) return null;
    if (ball.x > 38 && ball.y < 6) return 'abyss';
    if (ball.x > 27 && ball.z > 21 && ball.y < 9) return 'vent';
    return ball.x > 11 ? 'wreck' : 'sea';
  },
  world: { air: ['sea'], space: 0.55 },
};
