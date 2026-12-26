// 旋律はどれも記憶から書き起こしたもので、楽譜との照合はしていない
export default {
  score: {
    // 夜明けと氷の中: R.シュトラウス「ツァラトゥストラはこう語った」冒頭
    dawn: `
key: C
meter: 48
bpm: 66

[A.lead]
r/48 | C4/24 G4/24 | C5/36 E5/3 _/9 | Eb5/36 r/12 |
C4/24 G4/24 | C5/36 Eb5/3 _/9 | E5/36 r/12 | A5/24 G5/24 |
[A.bass]
C2/48 | C2/48 | C2/48 | C2/48 | C2/48 | C2/48 | C2/48 | F2/24 C2/24 |
[A.chords]
C5/48 | C5/48 | C/24 C/24 | Cm/48 | C5/48 | Cm/48 | C/48 | F/24 C/24 |
`,
    // 氷の道: ロシア民謡「ヴォルガの舟歌」(そりを引くかけ声)
    volga: `
key: Am
meter: 48
bpm: 92

[A.lead]
C5/12 A4/12 D5/12 A4/12 | C5/12 A4/12 D5/12 A4/12 | E5/12 G5/6 F5/6 E5/12 D5/12 | C5/12 A4/12 D5/12 A4/12 |
C5/12 A4/12 D5/12 A4/12 | C5/12 A4/12 D5/12 A4/12 | E5/12 G5/6 F5/6 E5/12 D5/12 | C5/12 A4/36 |
[A.counter]
E4/48 | E4/24 F4/24 | G4/24 B4/24 | A4/24 F4/24 | E4/48 | E4/24 F4/24 | G4/24 B4/24 | A4/24 E4/24 |
[A.bass]
A2/24 D2/24 | A2/24 D2/24 | C3/24 B2/24 | A2/24 D2/24 | A2/24 D2/24 | A2/24 D2/24 | C3/24 E2/24 | A2/48 |
[A.chords]
Am/24 Dm/24 | Am/24 Dm/24 | C/24 G/24 | Am/24 Dm/24 | Am/24 Dm/24 | Am/24 Dm/24 | C/24 E7/24 | Am/48 |

[B.lead]
E5/12 E5/12 F5/12 E5/12 | D5/12 C5/12 A4/24 | E5/12 E5/12 G5/12 F5/12 | E5/24 A4/24 |
E5/12 E5/12 F5/12 E5/12 | D5/12 C5/12 A4/24 | C5/12 A4/12 D5/12 A4/12 | C5/12 A4/36 |
[B.counter]
A4/48 | F4/24 E4/24 | G4/24 B4/24 | C5/24 E4/24 | A4/48 | F4/24 E4/24 | E4/24 F4/24 | E4/48 |
[B.bass]
A2/24 E3/24 | D3/24 A2/24 | C3/24 G2/24 | A2/24 E2/24 | A2/24 E3/24 | D3/24 A2/24 | A2/24 D2/24 | A2/48 |
[B.chords]
Am/48 | Dm/24 Am/24 | C/24 G/24 | Am/48 | Am/48 | Dm/24 Am/24 | Am/24 Dm/24 | Am/48 |
`,
    // 吹雪: シューベルト「魔王」
    erl: `
key: Gm
meter: 48
bpm: 138

[A.lead]
r/48 | r/48 | r/48 | r/48 | D5/24 D5/12 G5/12 | Bb5/24 A5/12 G5/12 | F#5/24 G5/12 A5/12 | G5/36 r/12 |
[A.bass]
G2/4 A2/4 Bb2/4 C3/4 D3/4 Eb3/4 D3/12 r/12 | Bb2/12 G2/12 r/24 | G2/4 A2/4 Bb2/4 C3/4 D3/4 Eb3/4 D3/12 r/12 | Bb2/12 G2/12 r/24 |
G2/24 D3/24 | G2/24 Eb3/24 | D3/24 D2/24 | G2/4 A2/4 Bb2/4 C3/4 D3/4 Eb3/4 D3/12 G2/12 |
[A.chords]
Gm/48 | Gm/48 | Gm/48 | Gm/48 | Gm/48 | Gm/24 Eb/24 | D7/48 | Gm/48 |
`,
    win: `
key: C
meter: 48
bpm: 72

[A.lead]
C4/24 G4/24 | C5/36 E5/3 _/9 | F5/24 G5/24 | [E5 G5 C6]/48 |
[A.bass]
C2/48 | C2/48 | F2/24 G2/24 | C2/48 |
[A.chords]
C5/48 | C/48 | F/24 G/24 | C/48 |
`,
  },
  plan: {
    main: {
      score: 'dawn', vol: 1.4,
      form: [
        { s: 'A', lead: [['trumpet', 0, 0.7]], bass: [['cellos', 12, 0.5]], grid: [['timpani', '........|........|..o.o...|o.......', 0.45], ['violins', '1-------', 0.2]] },
        { s: 'A', lead: [['horn', -12, 0.75], ['trumpet', 0, 0.35]], bass: [['cellos', 12, 0.55]], grid: [['harp', '13531353', 0.3], ['timpani', 'o...o...', 0.3]], grow: true },
      ],
    },
    trek: {
      score: 'volga',
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.75]], grid: [['sleigh', 'x.,.x.,.', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.7], ['flute', 12, 0.25]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['sleigh', 'x.,,x.,,', 0.35], ['snare', ',.,.,.,.', 0.25]] },
        { s: 'B', lead: [['oboe', 0, 0.75]], counter: [['horn', -12, 0.35]], bass: [['bassoon', 12, 0.5]], grid: [['harp', '1.3.5.3.', 0.35], ['triangle', '....x...', 0.3]] },
        { s: 'B', lead: [['trumpet', -12, 0.65], ['violins', 0, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['timpani', 'o...f...', 0.3], ['horn', '.,.,', 0.25]] },
      ],
    },
    cave: {
      score: 'volga', speed: 0.7, vol: 1.35,
      form: [
        { s: 'A', lead: [['celesta', 0, 0.55]], bass: [['cellos', 0, 0.4]], grid: [['harp', '13535353', 0.25]] },
        { s: 'B', lead: [['flute', 0, 0.6]], bass: [['cellos', 0, 0.4]], grid: [['box', '1.3.5.3.', 0.25]] },
      ],
    },
    mammoth: {
      score: 'dawn', fresh: true,
      form: [{ s: 'A', lead: [['horn', -12, 0.75], ['cellos', -24, 0.5]], bass: [['cellos', 12, 0.55]], grid: [['timpani', '........|........|..o.o...|o.......', 0.4], ['celesta', '13531353', 0.2, 12], ['violins', '1-------', 0.25]] }],
    },
    storm: {
      score: 'erl', fresh: true,
      form: [
        { s: 'A', lead: [['oboe', -12, 0.8]], bass: [['cellos', 0, 0.8]], grid: [['violins', 'xxxxxxxxxxxx', 0.22]] },
        { s: 'A', lead: [['trumpet', -12, 0.6], ['violins', 0, 0.5]], bass: [['cellos', 0, 0.85]], grid: [['horn', 'xxxxxxxxxxxx', 0.18], ['timpani', 'r.......', 0.2]] },
      ],
    },
    star: {
      score: 'volga', speed: 0.9,
      form: [
        { s: 'A', lead: [['violins', 0, 0.75], ['horn', -12, 0.4]], counter: [['celesta', 12, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '13531353', 0.35]] },
        { s: 'B', lead: [['violins', 0, 0.75], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['harp', '13531353', 0.3], ['glock', 'x...', 0.25, 12], ['timpani', 'o...', 0.25]] },
      ],
    },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['trumpet', 0, 0.65], ['violins', 0, 0.6], ['glock', 12, 0.3]], bass: [['cellos', 12, 0.6]], grid: [['timpani', 'o...o...', 0.4], ['harp', '1353', 0.35]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    const { x, y, z } = ball;
    if (z > 16 && y > 4) return 'main';
    if (x < -20 && z < -28) return 'star';
    if (x < -18 && y > 3) return 'storm';
    if (x < -6 && z < -5) return Math.hypot(x + 11.4, z + 15) < 6.5 ? 'mammoth' : 'cave';
    return 'trek';
  },
  world: { air: ['wind'], space: 0.45 },
};
