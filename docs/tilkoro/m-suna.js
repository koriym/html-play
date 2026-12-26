// ビゼー「子供の遊び」から行進曲・子守歌・ギャロップ。旋律は記憶で書いた(記憶・未照合)
export default {
  score: {
    main: `
key: C
meter: 24
bpm: 100

[A.lead]
G4/9 G4/3 G4/6 E4/6 | A4/9 G4/3 E4/12 | G4/9 G4/3 G4/6 C5/6 | B4/9 A4/3 G4/12 |
E5/9 E5/3 E5/6 C5/6 | F5/9 E5/3 D5/12 | C5/6 E5/6 D5/6 B4/6 | C5/12 r/12 |
[A.counter]
E4/24 | F4/12 E4/12 | E4/24 | D4/24 |
G4/24 | A4/12 F4/12 | E4/12 F4/12 | E4/12 r/12 |
[A.bass]
C3/12 G2/12 | C3/12 G2/12 | C3/12 E3/12 | G2/12 D3/12 |
C3/12 G2/12 | F2/12 G2/12 | G2/12 G2/12 | C3/12 r/12 |
[A.chords]
C/24 | F/12 C/12 | C/24 | G7/24 | C/24 | Dm/12 G7/12 | C/12 G7/12 | C/24 |

[B.lead]
B4/18 D5/6 | G5/12 F#5/12 | E5/18 C5/6 | D5/24 |
B4/18 D5/6 | G5/12 A5/12 | F#5/6 E5/6 D5/6 A4/6 | G4/24 |
[B.counter]
D4/12 G4/12 | B4/12 A4/12 | G4/24 | A4/12 F#4/12 |
D4/12 G4/12 | B4/12 C5/12 | A4/12 F#4/12 | D4/24 |
[B.bass]
G2/12 D3/12 | G2/12 D3/12 | C3/12 G2/12 | D3/12 A2/12 |
G2/12 D3/12 | G2/12 C3/12 | D3/12 D2/12 | G2/24 |
[B.chords]
G/24 | G/12 D/12 | C/24 | D7/24 | G/24 | G/12 C/12 | D7/24 | G/24 |

[C.lead]
C5/6 E5/3 G5/3 G5/6 E5/6 | F5/6 A5/3 F5/3 E5/12 | D5/6 F5/3 A5/3 G5/6 F5/6 | E5/6 D5/6 C5/12 |
C5/6 E5/3 G5/3 C6/6 B5/6 | A5/6 G5/3 F5/3 E5/12 | D5/3 E5/3 F5/3 D5/3 G5/6 B4/6 | C5/12 [E4 G4 C5]/12 |
[C.counter]
G4/12 G4/12 | A4/12 G4/12 | F4/12 A4/12 | G4/12 E4/12 |
G4/12 G4/12 | C5/12 G4/12 | F4/12 F4/12 | E4/24 |
[C.bass]
C3/6 G3/6 E3/6 G3/6 | F3/6 A3/6 C3/6 G3/6 | D3/6 A3/6 G2/6 D3/6 | C3/6 G3/6 C3/6 G2/6 |
C3/6 G3/6 E3/6 G3/6 | F3/6 A3/6 C3/6 G3/6 | G2/6 D3/6 G2/6 B2/6 | C3/12 C2/12 |
[C.chords]
C/24 | F/12 C/12 | Dm/12 G7/12 | C/24 | C/24 | F/12 C/12 | G7/24 | C/24 |
`,
    win: `
key: C
meter: 24
bpm: 72

[A.lead]
E5/18 G5/6 | [E4 G4 C5]/24 |
[A.bass]
G2/24 | C2/24 |
[A.chords]
G7/24 | C/24 |
`,
  },
  plan: {
    // 朝の浜。木管の行進
    main: {
      score: 'main', loop: 0,
      form: [
        { s: 'A', lead: [['flute', 12, 0.75]], bass: [['pizz', 0, 0.8]], grid: [['pizz', '.x.x', 0.35]] },
        { s: 'A', lead: [['clarinet', 0, 0.65], ['glock', 24, 0.25]], counter: [['flute', 0, 0.3]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.3.5.3.', 0.35]] },
        { s: 'B', lead: [['oboe', 0, 0.65]], counter: [['clarinet', 0, 0.3]], bass: [['pizz', 0, 0.75]], grid: [['harp', '1.3.5.3.', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.65]], counter: [['flute', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['pizz', '.x.x', 0.35], ['triangle', 'x...', 0.3]] },
        { s: 'C', lead: [['flute', 0, 0.7]], counter: [['clarinet', 0, 0.3]], bass: [['pizz', 0, 0.75]], grid: [['harp', '1.3.5.3.', 0.35]] },
        { s: 'B', lead: [['violins', 0, 0.55], ['flute', 12, 0.3]], counter: [['horn', 0, 0.25]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13531353', 0.35]] },
        { s: 'C', lead: [['violins', 0, 0.6], ['glock', 12, 0.25]], counter: [['flute', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['pizz', '.x.x', 0.35], ['tambourine', 'x.xx', 0.2]] },
        { s: 'A', lead: [['oboe', 0, 0.6]], counter: [['violins', 0, 0.3]], bass: [['pizz', 0, 0.75]], grid: [['harp', '1.3.5.3.', 0.3]] },
      ],
    },
    // 城の門。太鼓とラッパ
    castle: {
      score: 'main', speed: 1.06,
      form: [
        { s: 'A', lead: [['trumpet', 0, 0.55], ['flute', 12, 0.3]], bass: [['cellos', 0, 0.65]], grid: [['snare', 'x.xx', 0.25], ['pizz', '.x.x', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.7]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.65]], grid: [['snare', 'x.xx', 0.2], ['triangle', 'x...', 0.35]] },
        { s: 'C', lead: [['oboe', 0, 0.6]], counter: [['horn', 0, 0.3]], bass: [['pizz', 0, 0.75]], grid: [['pizz', '.x.x', 0.35]] },
      ],
    },
    // しずくの塔。子守歌をハープで
    tower: {
      score: 'main', speed: 0.82,
      form: [
        { s: 'B', lead: [['violins', 0, 0.7]], counter: [['clarinet', 0, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '13531353', 0.4]] },
        { s: 'B', lead: [['flute', 12, 0.55], ['celesta', 12, 0.35]], counter: [['violins', 0, 0.25]], bass: [['pizz', 0, 0.7]], grid: [['harp', '12345432', 0.35]] },
      ],
    },
    // 夕立のトンネル。低く刻む
    rain: {
      score: 'main', speed: 0.9,
      form: [
        { s: 'B', lead: [['clarinet', -12, 0.7]], bass: [['cellos', 0, 0.75]], grid: [['pizz', 'xxxxxxxx', 0.25], ['timpani', 'o...', 0.35]] },
        { s: 'B', lead: [['cellos', -24, 0.75]], counter: [['clarinet', -12, 0.3]], bass: [['pizz', 0, 0.7]], grid: [['celesta', '....,...', 0.3, 12]] },
      ],
    },
    // 頂の宵
    dusk: {
      score: 'main', speed: 0.78,
      form: [
        { s: 'B', lead: [['violins', 0, 0.8], ['flute', 12, 0.3]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.75]], grid: [['harp', '12345678', 0.4]] },
        { s: 'B', lead: [['horn', -12, 0.55], ['celesta', 12, 0.35]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['harp', '13531353', 0.35]] },
      ],
    },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.85], ['flute', 12, 0.4], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.8]], grid: [['harp', '12345678', 0.5]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.x < -16.4 && ball.x > -28 && ball.y > 9 && ball.z > -11.6) return 'rain';
    if (ball.x < -28 && ball.z < -9) return 'dusk';
    if (ball.y > 6.6) return 'tower';
    if (ball.z < 1) return 'castle';
    return 'main';
  },
  world: { air: ['sea', 'wind', 'birds'], space: 0.4 },
  bridge: { run: 'harp', hold: [['cellos', 0.25]], swell: 'swell' },
};
