// ベートーヴェン交響曲第7番 第2楽章(朝霧の川と闇の水路)と第5番 第4楽章(大広間)。旋律は記憶で、譜面と未照合。
export default {
  score: {
    // 朝と星空: 第7番の中間部(イ長調)
    river: `
key: A
meter: 24
bpm: 72

[A.lead]
E5/24 | _/12 C#5/12 | E5/24 | _/12 D5/12 | C#5/12 B4/12 | C#5/12 D5/12 | B4/24 | _/12 r/12 |
[A.bass]
A2/24 | A2/24 | A2/24 | E3/24 | A2/24 | F#3/24 | E3/24 | E2/24 |
[A.chords]
A/24 | A/24 | A/24 | E7/24 | A/24 | F#m/24 | E/24 | E7/24 |

[B.lead]
D5/24 | _/12 B4/12 | E5/24 | _/12 C#5/12 | F#5/12 E5/12 | D5/12 B4/12 | A4/24 | _/12 r/12 |
[B.bass]
B2/24 | E3/24 | A2/24 | A2/24 | D3/24 | E3/24 | A2/24 | A2/24 |
[B.chords]
Bm/24 | E7/24 | A/24 | A/24 | D/24 | E7/24 | A/24 | A/24 |
`,
    // 闇: 第7番の主題。長・短短・長・長
    dark: `
key: Am
meter: 24
bpm: 66

[A.lead]
E4/12 E4/6 E4/6 | E4/12 E4/12 | E4/12 E4/6 E4/6 | G#4/12 G#4/12 | A4/12 A4/6 A4/6 | A4/12 A4/12 | G#4/12 G#4/6 G#4/6 | B4/12 B4/12 |
[A.counter]
r/24 | r/24 | r/24 | r/24 | C5/24 | B4/12 A4/12 | B4/24 | E5/24 |
[A.bass]
A2/12 A2/6 A2/6 | A2/12 A2/12 | E2/12 E2/6 E2/6 | E2/12 E2/12 | F2/12 F2/6 F2/6 | D2/12 D2/12 | E2/12 E2/6 E2/6 | E2/12 E2/12 |
[A.chords]
Am/24 | Am/24 | E/24 | E/24 | F/24 | Dm/24 | E/24 | E/24 |

[B.lead]
C5/12 C5/6 C5/6 | C5/12 C5/12 | B4/12 B4/6 B4/6 | D5/12 D5/12 | C5/12 C5/6 C5/6 | B4/12 B4/12 | A4/12 A4/6 A4/6 | A4/12 r/12 |
[B.counter]
E5/24 | A5/24 | G5/24 | F5/24 | E5/24 | D5/12 C5/12 | C5/12 B4/12 | A4/12 r/12 |
[B.bass]
C3/12 C3/6 C3/6 | A2/12 A2/12 | G2/12 G2/6 G2/6 | G2/12 G2/12 | A2/12 A2/6 A2/6 | E2/12 E2/12 | A2/12 E2/6 E2/6 | A2/12 r/12 |
[B.chords]
C/24 | Am/24 | G/24 | G7/24 | Am/24 | E7/24 | Am/24 | Am/24 |
`,
    // 大広間: 第5番の終楽章の主題
    hall: `
key: C
meter: 48
bpm: 138

[A.lead]
C5/24 E5/24 | G5/48 | F5/12 E5/12 D5/12 C5/12 | D5/36 C5/12 | E5/24 G5/24 | C6/48 | B5/12 A5/12 G5/12 F#5/12 | G5/36 r/12 |
[A.bass]
C3/12 C3/12 C3/12 C3/12 | E3/12 E3/12 E3/12 E3/12 | F3/12 F3/12 G3/12 G3/12 | G2/12 G2/12 C3/12 C3/12 | C3/12 C3/12 E3/12 E3/12 | A2/12 A2/12 A2/12 A2/12 | G3/12 E3/12 D3/12 D3/12 | G2/12 G3/12 G2/12 r/12 |
[A.chords]
C/48 | C/48 | F/24 G/24 | G7/24 C/24 | C/48 | Am/48 | G/24 D7/24 | G/48 |

[B.lead]
A5/36 B5/12 | C6/24 A5/24 | G5/36 A5/12 | G5/24 E5/24 | F5/12 G5/12 A5/12 B5/12 | C6/12 D6/12 E6/12 F6/12 | E6/24 D6/24 | C6/48 |
[B.bass]
F3/24 F2/24 | F3/24 D3/24 | C3/24 C3/24 | C3/24 E3/24 | D3/24 F3/24 | A3/24 F3/24 | G3/24 G2/24 | C3/12 G2/12 C3/24 |
[B.chords]
F/48 | F/48 | C/48 | C/48 | Dm/48 | Am/24 F/24 | C/24 G7/24 | C/48 |
`,
    win: `
key: C
meter: 48
bpm: 132

[A.lead]
C5/24 E5/24 | G5/48 | F5/12 E5/12 D5/12 C5/12 | D5/36 C5/12 | [C5 E5 G5 C6]/12 r/12 [C5 E5 G5 C6]/12 r/12 | [C5 E5 G5 C6]/48 |
[A.bass]
C3/48 | E3/48 | F3/24 G3/24 | G2/24 C3/24 | C3/12 r/12 C3/12 r/12 | C2/48 |
[A.chords]
C/48 | C/48 | F/24 G/24 | G7/24 C/24 | C/48 | C/48 |
`,
  },
  plan: {
    river: {
      vol: 0.95,
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.85]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.2.3.2.', 0.4]] },
        { s: 'B', lead: [['clarinet', 0, 0.75], ['flute', 12, 0.4]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123.321.', 0.4]] },
        { s: 'A', lead: [['flute', 0, 0.8], ['oboe', -12, 0.35]], bass: [['cellos', 0, 0.5]], grid: [['violins', 'x-------', 0.2], ['harp', '1.3.5.3.', 0.35]] },
        { s: 'B', lead: [['oboe', 0, 0.7], ['violins', 0, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['horn', 'x---x---', 0.25], ['pizz', '1.2.3.2.', 0.3]] },
      ],
    },
    // しずくと低い弦だけで始め、楽器が足されていく
    dark: {
      form: [
        { s: 'A', lead: [['cellos', -12, 0.8]], bass: [['pizz', 0, 0.5]], grid: [['box', '......x.|........|...x....|........', 0.3, 12]] },
        { s: 'B', lead: [['cellos', -12, 0.75]], counter: [['clarinet', -12, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['celesta', '....4...|........', 0.3, 12]] },
        { s: 'A', lead: [['horn', 0, 0.8]], counter: [['violins', -12, 0.45]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1...3...', 0.3, 12]] },
        { s: 'B', lead: [['violins', 0, 0.75]], counter: [['oboe', 0, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['celesta', '12341234', 0.22, 12], ['timpani', 'o-..,...', 0.35]], grow: true },
      ],
    },
    hall: {
      fresh: true, vol: 0.92,
      form: [
        { s: 'A', lead: [['trumpet', 0, 0.8], ['violins', 0, 0.7], ['horn', -12, 0.45]], bass: [['cellos', 0, 0.7], ['trombone', 0, 0.45]], grid: [['timpani', 'o...o...', 0.6], ['cymbal', 'x.......|........|........|........', 0.55]] },
        { s: 'B', lead: [['violins', 0, 0.8], ['flute', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['horn', 'x.x.x.x.', 0.25], ['timpani', 'o.......', 0.45]] },
        { s: 'A', lead: [['horn', -12, 0.8], ['clarinet', 0, 0.4]], bass: [['pizz', 0, 0.7]], grid: [['harp', '12345432', 0.35]] },
        { s: 'B', lead: [['violins', 0, 0.75], ['trumpet', -12, 0.45]], bass: [['cellos', 0, 0.65], ['bassoon', 0, 0.4]], grid: [['snare', '..,,..x.', 0.3], ['timpani', 'o...o...', 0.45]], grow: true },
      ],
    },
    // 星空は川の旋律をゆっくり
    sky: {
      score: 'river', speed: 0.86, vol: 0.9,
      form: [
        { s: 'A', lead: [['horn', -12, 0.7], ['celesta', 12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345678', 0.35], ['violins', 'x-------', 0.2]] },
        { s: 'B', lead: [['violins', 0, 0.7], ['flute', 12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['celesta', '1..3..5.', 0.3, 12], ['horn', 'x-------', 0.25]] },
      ],
    },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['trumpet', 0, 0.8], ['violins', 0, 0.7], ['flute', 12, 0.3]], bass: [['cellos', 0, 0.7], ['trombone', 0, 0.45]], grid: [['timpani', 'o...o...', 0.55], ['horn', 'x---x---', 0.35]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'river';
    if (ball.vy < -6) return null;
    if (ball.y > 11.5 && ball.z < -6) return 'sky';
    if (ball.x < 11.5 && ball.z < 12) return 'hall';
    return ball.x > 31 ? 'river' : 'dark';
  },
  world: { air: ['rain'], space: 0.6 },
  sounds: {
    ding: (s, t) => s.voice('glass', 880, t, 1.4, 0.8),
    goal: (s, t) => [523, 659, 784, 1047, 1319].forEach((f, i) => s.voice('glass', f, t + i * 0.14, 1.6, 0.8)),
  },
};
