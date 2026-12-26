// 曲は記憶から書いた旋律。楽譜とは照らしていない
export default {
  score: {
    // ロッシーニ「ウィリアム・テル」序曲の牧歌（牛追い歌）
    main: `
key: G
meter: 18
bpm: 56

[A.lead]
D5/6 G5/6 B5/6 | D6/12 B5/6 | C6/3 B5/3 A5/3 B5/3 G5/6 | D5/18 | D5/6 G5/6 B5/6 | D6/9 E6/3 D6/6 | C6/3 B5/3 A5/3 G5/3 F#5/3 A5/3 | G5/12 r/6 |
[A.counter]
B4/18 | D5/18 | E5/9 D5/9 | B4/18 | B4/18 | D5/18 | C5/9 A4/9 | B4/12 r/6 |
[A.bass]
G2/18 | G2/18 | C3/9 G2/9 | G2/18 | G2/18 | G2/18 | D3/9 D2/9 | G2/12 r/6 |
[A.chords]
G/18 | G/18 | C/9 G/9 | G/18 | G/18 | G/18 | D7/18 | G/18 |

[B.lead]
r/6 D6/6 B5/6 | G5/12 D5/6 | E5/6 A5/6 C6/6 | B5/18 | r/6 D6/6 B5/6 | G5/6 A5/6 B5/6 | A5/9 B5/3 F#5/6 | G5/18 |
[B.counter]
B4/18 | B4/18 | C5/18 | D5/18 | B4/18 | B4/18 | C5/18 | B4/18 |
[B.bass]
G2/18 | G2/18 | C3/18 | G2/18 | G2/18 | E3/18 | D3/18 | G2/18 |
[B.chords]
G/18 | G/18 | C/18 | G/18 | G/18 | Em/18 | D7/18 | G/18 |
`,
    // ベートーヴェン「田園」終楽章の牧人の歌
    down: `
key: F
meter: 36
bpm: 90

[A.lead]
C5/6 D5/6 C5/6 F5/6 C6/6 A#5/6 | A5/18 C5/18 | C5/6 D5/6 C5/6 F5/6 C6/6 D6/6 | A#5/18 r/6 G5/6 A5/6 | A#5/6 A5/6 G5/6 A5/6 G5/6 F5/6 | E5/18 F5/6 G5/6 A5/6 | G5/6 F5/6 E5/6 D5/6 E5/6 G5/6 | F5/36 |
[A.counter]
A4/36 | F4/18 A4/18 | A4/36 | G4/36 | E4/36 | G4/18 A4/18 | A#4/18 G4/18 | A4/36 |
[A.bass]
F3/18 C3/18 | F3/18 C3/18 | F3/18 C3/18 | C3/18 G2/18 | C3/18 E3/18 | C3/18 F3/18 | A#2/18 C3/18 | F3/18 F2/18 |
[A.chords]
F/36 | F/36 | F/36 | C7/36 | C7/36 | C7/18 F/18 | A#/18 C7/18 | F/36 |

[B.lead]
A5/12 A5/6 A5/12 G5/6 | F5/6 G5/6 A5/6 C6/18 | D6/12 D6/6 D6/12 C6/6 | A#5/6 A5/6 A#5/6 G5/18 | C6/12 A5/6 F5/12 A5/6 | C6/6 D6/6 C6/6 A#5/6 A5/6 G5/6 | F5/6 G5/6 A5/6 G5/12 E5/6 | F5/36 |
[B.bass]
F3/18 C3/18 | F3/18 A2/18 | A#2/18 F3/18 | C3/18 E3/18 | F3/18 A2/18 | C3/18 E3/18 | C3/18 C2/18 | F2/36 |
[B.chords]
F/36 | F/36 | A#/36 | C7/36 | F/36 | C7/36 | C7/36 | F/36 |
`,
    win: `
key: F
meter: 36
bpm: 80

[A.lead]
C5/6 F5/6 A5/6 C6/18 | D6/12 C6/6 A#5/12 G5/6 | A5/6 C6/6 A5/6 G5/12 E5/6 | F5/36 |
[A.bass]
F3/36 | A#2/18 C3/18 | C3/18 C2/18 | F2/36 |
[A.chords]
F/36 | A#/18 C7/18 | F/18 C7/18 | F/36 |
`,
  },
  plan: {
    main: {
      form: [
        { s: 'A', lead: [['oboe', -1, 0.75]], grid: [['harp', '1.....', 0.25]] },
        { s: 'B', lead: [['flute', 0, 0.7]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1.3.5.', 0.4]] },
        { s: 'A', lead: [['clarinet', -1, 0.75]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['pizz', '..3.5.', 0.4]] },
        { s: 'B', lead: [['oboe', -1, 0.7], ['flute', 0, 0.35]], counter: [['horn', -1, 0.35]], bass: [['pizz', 0, 0.55]], grid: [['triangle', 'x.....', 0.2]] },
      ],
    },
    down: {
      score: 'down',
      form: [
        { s: 'A', lead: [['clarinet', -1, 0.8]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.3.5.', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.7]], counter: [['horn', -1, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['pizz', '..3..5', 0.4]] },
        { s: 'B', lead: [['flute', -1, 0.75], ['clarinet', -1, 0.45]], bass: [['pizz', 0, 0.6]], grid: [['harp', '135315', 0.35], ['sleigh', 'x..x..', 0.18]] },
        { s: 'A', lead: [['violins', 0, 0.8], ['flute', 0, 0.35]], counter: [['horn', -1, 0.5]], bass: [['cellos', 0, 0.65]], grid: [['harp', '1.3.5.', 0.45], ['triangle', 'x.....', 0.2]] },
      ],
    },
    win: {
      score: 'win', fresh: true, last: true,
      form: [{ s: 'A', lead: [['violins', 0, 0.85], ['clarinet', -1, 0.55]], bass: [['cellos', 0, 0.7]], grid: [['harp', '135135', 0.5], ['timpani', 'x.....', 0.3], ['glock', 'x..x..', 0.2]] }],
    },
  },
  scene(mode, ball, want) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    const s = ball.x + ball.z;
    return s < (want === 'down' ? -6 : -2) ? 'main' : 'down';
  },
};
