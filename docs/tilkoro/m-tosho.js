// シューマン「森の情景」op.82-7「予言の鳥」と ショパン「子守歌」op.57。旋律は記憶から書いた(楽譜との照合なし)
export default {
  score: {
    bird: `
key: Gm
meter: 48
bpm: 48

[A.lead]
C#5/3 D5/9 A#4/3 G4/9 C#5/3 D5/9 A#5/3 G5/9 | F#5/3 G5/9 D5/3 A#4/9 C#5/3 D5/21 | B4/3 C5/9 A4/3 F#4/9 B4/3 C5/9 A5/3 F#5/9 | F#5/3 G5/9 D5/3 A#4/9 G4/12 r/12 |
G5/3 D5/9 A#4/3 G4/9 A5/3 D#5/9 C5/3 A4/9 | A#5/3 G5/9 D5/3 A#4/9 C#5/3 D5/21 | D#5/3 C5/9 A4/3 F#4/9 D5/3 A#4/9 A4/3 F#4/9 | G4/24 r/24 |
[A.bass]
G2/24 D3/24 | G2/24 D3/24 | D3/24 A2/24 | G2/24 r/24 | G2/24 C3/24 | G2/24 D3/24 | C3/24 D3/24 | G2/24 r/24 |
[A.chords]
Gm/48 | Gm/48 | D7/48 | Gm/48 | Gm/24 Cm/24 | Gm/48 | Cm/24 D7/24 | Gm/48 |

[B.lead]
B4/12 D5/12 G5/18 F#5/6 | E5/12 C5/12 D5/24 | B4/12 C5/12 D5/12 G5/12 | F#5/24 D5/24 |
D#5/12 G5/12 A#5/18 G5/6 | G#5/12 F5/12 G5/24 | E5/12 C5/12 B4/12 A4/12 | G4/48 |
[B.counter]
D4/24 G4/24 | G4/24 F#4/24 | G4/24 G4/24 | A4/48 | G4/24 A#4/24 | C5/24 A#4/24 | G4/24 F#4/24 | B3/48 |
[B.bass]
G2/24 B2/24 | C3/24 D3/24 | G2/24 B2/24 | D3/48 | D#3/24 G3/24 | F3/24 D#3/24 | C3/24 D3/24 | G2/48 |
[B.chords]
G/48 | C/24 D/24 | G/48 | D/48 | D#/48 | Fm/24 D#/24 | C/24 D7/24 | G/48 |
`,
    lull: `
key: C#
meter: 36
bpm: 70

[I.bass]
Db2/6 Ab2/6 F3/6 Ab2/6 Gb3/6 C3/6 | Db2/6 Ab2/6 F3/6 Ab2/6 Gb3/6 C3/6 |
[I.chords]
Db/18 Ab7/18 | Db/18 Ab7/18 |

[A.lead]
F5/24 F5/6 Eb5/6 | Eb5/18 r/6 Gb5/6 F5/6 | F5/12 Eb5/6 Eb5/12 Db5/6 | C5/18 r/6 Ab4/6 Ab4/6 |
Ab5/24 Gb5/6 F5/6 | F5/12 Eb5/6 Gb5/12 C5/6 | Eb5/12 Db5/6 C5/6 Bb4/6 C5/6 | Db5/36 |
[A.counter]
Ab4/36 | Gb4/36 | Ab4/18 Gb4/18 | Ab4/36 | Db5/36 | C5/18 Ab4/18 | Gb4/36 | F4/36 |
[A.bass]
Db2/6 Ab2/6 F3/6 Ab2/6 Gb3/6 C3/6 | Db2/6 Ab2/6 F3/6 Ab2/6 Gb3/6 C3/6 | Db2/6 Ab2/6 F3/6 Ab2/6 Gb3/6 C3/6 | Db2/6 Ab2/6 F3/6 Ab2/6 Gb3/6 C3/6 |
Db2/6 Ab2/6 F3/6 Ab2/6 Gb3/6 C3/6 | Db2/6 Ab2/6 F3/6 Ab2/6 Gb3/6 C3/6 | Db2/6 Ab2/6 F3/6 Ab2/6 Gb3/6 C3/6 | Db2/6 Ab2/6 F3/6 Ab2/6 Db3/12 |
[A.chords]
Db/18 Ab7/18 | Db/18 Ab7/18 | Db/18 Ab7/18 | Db/18 Ab7/18 | Db/18 Ab7/18 | Db/18 Ab7/18 | Db/18 Ab7/18 | Db/36 |

[E.lead]
Ab5/18 F5/18 | Db6/36 |
[E.bass]
Db2/36 | Db2/36 |
[E.chords]
Db/36 | Db/36 |
`,
  },
  plan: {
    // 貸出の机: ひとりの鳥
    desk: { score: 'bird', vol: 1.5, form: [
      { s: 'A', lead: [['flute', 0, .6]], bass: [['pizz', 0, .35]], grid: [['harp', 'o.......', .25]] },
      { s: 'B', lead: [['clarinet', 0, .55]], counter: [['cellos', -12, .35]], bass: [['cellos', 0, .35]], grid: [['harp', '1.3.5.3.', .3]] },
    ] },
    // はしごと月の回廊
    ladder: { score: 'bird', speed: 1.14, vol: 1.45, form: [
      { s: 'A', lead: [['oboe', 0, .6]], bass: [['pizz', 0, .55]], grid: [['harp', '1.3.5.3.', .4], ['triangle', 'x.......', .25]] },
      { s: 'B', lead: [['violins', 0, .5]], counter: [['horn', -12, .35]], bass: [['cellos', 0, .45]], grid: [['harp', '13531353', .3]] },
    ] },
    // 紙の海: ゆりかごの低音が波になる
    sea: { score: 'lull', vol: 1.45, loop: 1, form: [
      { s: 'I', bass: [['cellos', 0, .45]], grid: [['harp', '1.3.5.', .35]] },
      { s: 'A', lead: [['flute', 0, .6]], counter: [['clarinet', -12, .3]], bass: [['cellos', 0, .45]], grid: [['harp', '135.3.', .35]] },
      { s: 'A', lead: [['violins', 0, .6]], counter: [['horn', -12, .35]], bass: [['cellos', 0, .5]], grid: [['harp', '135853', .4], ['swell', 'o.....', .2]] },
    ] },
    // 地図の間と地球儀: 中ほどの賛歌
    globe: { score: 'bird', speed: 1.08, vol: 1.45, form: [
      { s: 'B', lead: [['horn', -12, .6]], counter: [['clarinet', 0, .35]], bass: [['cellos', 0, .45]], grid: [['harp', '1.5.8.5.', .35]] },
      { s: 'A', lead: [['celesta', 0, .65]], bass: [['bassoon', 0, .35]], grid: [['harp', 'o...o...', .25]] },
    ] },
    // 丸天井の下の朝
    dawn: { score: 'lull', speed: 1.06, vol: 1.45, form: [
      { s: 'A', lead: [['violins', 0, .65], ['celesta', 12, .25]], counter: [['horn', 0, .35]], bass: [['cellos', 0, .5]], grid: [['harp', '135853', .4]] },
      { s: 'A', lead: [['oboe', 0, .55], ['flute', 12, .25]], counter: [['violins', 0, .3]], bass: [['cellos', 0, .5]], grid: [['harp', '1.3.5.', .35], ['triangle', 'x.....', .25]] },
    ] },
    win: { score: 'lull', speed: .9, fresh: true, last: true, form: [
      { s: 'E', lead: [['violins', 0, .7], ['box', 0, .4]], bass: [['cellos', 0, .55]], grid: [['harp', '135853', .45]] },
    ] },
  },
  world: { air: ['crickets'], space: .5 },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (!ball) return 'desk';
    const { x, y, z } = ball;
    if (y > 6.6) return 'dawn';
    if (z < -6 || (x < -10 && z < 0)) return 'globe';
    if (x < 2) return 'sea';
    return x > 9.5 ? 'desk' : 'ladder';
  },
};
