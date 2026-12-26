// 曲はドビュッシー 映像第1集「水の反映」の冒頭の動機 (A♭-F-E♭) を元にした自作の編曲。動機は記憶で書いた(記憶・未照合)。ほかの旋律は自作
export default {
  score: {
    main: `
key: Db
meter: 48
bpm: 76

[A.lead]
Ab4/24 F4/24 | Eb4/48 | Ab4/24 F4/24 | Eb4/36 r/12 | Ab5/24 F5/24 | Eb5/24 F5/12 Ab5/12 | Bb5/24 Ab5/12 F5/12 | Eb5/48 |
[A.counter]
Db5/48 | C5/48 | Db5/48 | Bb4/48 | C5/48 | Bb4/48 | Db5/48 | C5/48 |
[A.bass]
Db2/48 | Db2/48 | Gb2/48 | Gb2/48 | F2/48 | Eb2/48 | Gb2/48 | Ab2/48 |
[A.chords]
Dbadd9/48 | Ebm7/Db/48 | Gbmaj7/48 | Ebm7/48 | Fm7/48 | Ebm7/48 | Gbmaj7/48 | Ab9/48 |

[B.lead]
F5/12 Eb5/6 F5/6 Ab5/24 | Bb5/12 Ab5/12 F5/24 | Eb5/12 F5/6 Eb5/6 Db5/24 | Eb5/36 r/12 | F5/12 Ab5/12 Bb5/12 Db6/12 | C6/24 Ab5/24 | Bb5/12 Ab5/12 F5/12 Eb5/12 | Db5/48 |
[B.counter]
Ab4/48 | Db5/48 | Bb4/48 | C5/48 | Db5/48 | Eb5/48 | Db5/24 C5/24 | Ab4/48 |
[B.bass]
Db2/24 Ab2/24 | Gb2/24 Db3/24 | Eb2/24 Bb2/24 | Ab2/24 Eb3/24 | Bb2/24 F3/24 | Ab2/24 Eb3/24 | Gb2/24 Ab2/24 | Db2/48 |
[B.chords]
Db6/48 | Gbmaj7/48 | Ebm7/48 | Ab7/48 | Bbm7/48 | Fm7/48 | Ebm7/24 Ab7/24 | Db/48 |

[W.lead]
Db5/12 r/12 F5/12 Ab5/12 | Bb5/12 Ab5/12 F5/24 | Ab5/12 r/12 F5/12 Eb5/12 | Db5/24 r/24 |
[W.bass]
Db2/24 Ab2/24 | Gb2/24 Db3/24 | Eb2/24 Ab2/24 | Db2/24 r/24 |
[W.chords]
Db6/48 | Gbmaj7/48 | Ebm7/24 Ab7/24 | Db/48 |
`,
    win: `
key: Db
meter: 48
bpm: 72

[A.lead]
Ab5/24 F5/24 | Eb5/48 | [F4 Ab4 Db5 F5]/48 |
[A.bass]
Gb2/48 | Ab2/48 | Db2/48 |
[A.chords]
Gbmaj7/48 | Ab9/48 | Dbadd9/48 |
`,
  },
  band: {
    wood: { drum: { sec: 0.18, noise: [0.12, 0.02, 0.2, 0.7], parts: [[1.5, 1, 0.09], [2.4, 0.3, 0.05]] }, seat: [0.25, 0.26, 0.35] },
    tom: { drum: { sec: 0.6, noise: [0.12, 0.05, 0, 0.3], parts: [[0.25, 1, 0.45], [0.38, 0.4, 0.2]] }, seat: [-0.25, 0.3, 0.45] },
    wadaiko: { drum: { sec: 1.2, noise: [0.25, 0.08, 0, 0.12], parts: [[0.16, 1, 1], [0.27, 0.5, 0.5], [0.39, 0.25, 0.25]] }, seat: [0, 0.5, 0.45] },
    pad: { long: { lo: 36, hi: 84, sec: 4, voices: 6, spread: 18, vib: 3, attack: 0.5, amp: (k, f) => 1 / k / (1 + (f / 1500) ** 2) }, seat: [0, 0.35, 0.6], centre: 62 },
  },
  plan: {
    // 朝の村。水面のゆれはハープ
    village: {
      score: 'main', vol: 1.4,
      form: [
        { s: 'A', lead: [['flute', 0, 0.65]], bass: [['cellos', 0, 0.35]], grid: [['harp', '12343212', 0.4]] },
        { s: 'B', lead: [['oboe', 0, 0.55]], counter: [['clarinet', 0, 0.3]], bass: [['pizz', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.45], ['wood', '......x.', 0.3]] },
      ],
    },
    market: {
      score: 'main', vol: 1.3, speed: 1.14,
      form: [
        { s: 'B', lead: [['clarinet', 0, 0.6]], bass: [['pizz', 0, 0.65]], grid: [['harp', '1.5.3.5.', 0.35], ['wood', 'x..x..x.', 0.4], ['tom', 'x...,...', 0.25]] },
        { s: 'A', lead: [['flute', 0, 0.6], ['box', 12, 0.2]], counter: [['bassoon', -12, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['wood', 'x.,.x.,,', 0.4]] },
      ],
    },
    // 夕方の舞台。水太鼓と拍子木
    stage: {
      score: 'main', vol: 1.25, speed: 1.2,
      form: [
        { s: 'B', lead: [['violins', 0, 0.6, 's'], ['flute', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['wadaiko', 'x.......', 0.4], ['wood', 'x.xx..x.', 0.45], ['tom', '....x.x.', 0.35], ['harp', 'x...x...', 0.3]] },
        { s: 'A', lead: [['oboe', 0, 0.6], ['cellos', -24, 0.35]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['wood', '..x...xx', 0.4], ['tom', 'x..x....', 0.35], ['triangle', '....x...', 0.3]] },
      ],
    },
    // 水の下。音を減らし、遠くの鐘のように
    under: {
      score: 'main', vol: 1.7, speed: 0.82,
      form: [
        { s: 'A', lead: [['celesta', 0, 0.55]], bass: [['pad', 12, 0.45]], grid: [['harp', '1..3..5.', 0.3]] },
        { s: 'A', lead: [['clarinet', -12, 0.45]], counter: [['celesta', 12, 0.18]], bass: [['cellos', 0, 0.4]], grid: [['harp', '87654321', 0.22]] },
      ],
    },
    dragon: {
      score: 'main', vol: 1.15, speed: 1.05,
      form: [
        { s: 'A', from: 4, lead: [['horn', -12, 0.7], ['violins', 0, 0.6]], bass: [['cellos', 0, 0.65]], grid: [['harp', '12345678', 0.45], ['wadaiko', 'x.....x.', 0.45], ['cymbal', 'x.......|........', 0.3]], grow: true },
        { s: 'B', lead: [['violins', 0, 0.65, 's'], ['trumpet', -12, 0.4]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['harp', '13531353', 0.4], ['wadaiko', 'x..x..x.', 0.45], ['wood', 'x.x.x.x.', 0.3], ['timpani', 'o...f...', 0.35]] },
        { s: 'A', from: 4, lead: [['trumpet', -12, 0.55], ['violins', 0, 0.55], ['glock', 12, 0.2]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['harp', '87654321', 0.45], ['wadaiko', 'x...x.x.', 0.45], ['timpani', 'o.....~~', 0.4]] },
      ],
    },
    rest: {
      score: 'main', vol: 1.3,
      form: [{ s: 'W', lead: [['flute', 0, 0.55], ['box', 0, 0.3]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1.3.5...', 0.4]] }, { s: 'A', lead: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.3]], grid: [['harp', '12343212', 0.35]] }],
    },
    win: { score: 'win', fresh: true, last: true, vol: 1, form: [{ s: 'A', lead: [['violins', 0, 0.7], ['flute', 12, 0.3], ['glock', 12, 0.25]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345678', 0.55], ['timpani', 'o.....~~', 0.35], ['cymbal', '........|........', 0.3]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'menu' || mode === 'level') return 'rest';
    if (mode !== 'play') return null;
    if (ball.vy < -6) return null;
    if (ball.x < -33) return 'dragon';
    if (ball.z < -8) return 'under';
    if (ball.x < -13 && ball.z < 12) return 'stage';
    if (ball.x < -3) return 'market';
    return 'village';
  },
  sounds: {
    goal: (s, t) => [277, 349, 415, 554, 698].forEach((f, i) => s.voice('harp', f, t + i * 0.12, 1.6, 0.9)),
    check: (s, t) => [415, 554].forEach((f, i) => s.voice('glass', f, t + i * 0.13, 1.1, 0.8)),
    spring: (s, t) => { s.burst(t, 0.8, 0.35, 1100); s.tone(140, t, 0.5, 0.35, 'sine', 420); },
    splash: (s, t) => s.burst(t, 0.5, 0.3, 900),
    'hit:leaf': (s, t, v) => s.tone(520, t, 0.14, Math.min(v / 9, 1) * 0.25, 'sine', 260),
  },
  bridge: { run: 'harp', hold: [['pad', 0.25]], roll: 'tom', swell: 'swell' },
  world: { air: ['birds', 'crickets'], space: 0.55 },
};
