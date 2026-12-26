// メンデルスゾーン 無言歌「春の歌」(op.62-6)。旋律は記憶で書いた(記憶・未照合)
export default {
  score: {
    main: `
key: A
meter: 24
bpm: 66

[P.lead]
E5/6 A5/6 C#5/6 B4/6 |
[P.bass]
A2/6 E3/6 E2/6 E3/6 |
[P.chords]
A/24 |

[A.lead]
C#5/9 B4/3 A4/6 C#5/6 | E5/18 C#5/6 | B4/9 C#5/3 D5/6 G#4/6 | A4/18 r/6 |
E5/9 D#5/3 E5/6 A#4/6 | B4/12 F#5/12 | E5/9 D5/3 C#5/6 B4/6 | A4/18 r/6 |
[A.counter]
A4/24 | C#5/12 A4/12 | G#4/12 E4/12 | E4/24 |
C#5/12 C#5/12 | F#4/12 D5/12 | G#4/24 | E4/18 r/6 |
[A.bass]
A2/6 E3/6 E2/6 E3/6 | A2/6 E3/6 E2/6 E3/6 | E2/6 D3/6 B2/6 D3/6 | A2/6 E3/6 C#3/6 E3/6 |
A2/6 E3/6 F#2/6 E3/6 | B2/6 F#3/6 D3/6 F#3/6 | E2/6 D3/6 G#2/6 D3/6 | A2/6 E3/6 A2/12 |
[A.chords]
A/24 | A/24 | E7/24 | A/24 | A/12 F#7/12 | Bm/24 | E7/24 | A/24 |

[B.lead]
E5/9 F#5/3 G#5/6 E5/6 | A5/12 E5/12 | D5/9 E5/3 F#5/6 D5/6 | C#5/24 |
F#5/9 E5/3 D5/6 B4/6 | E5/9 D5/3 C#5/6 A4/6 | B4/6 C#5/6 D5/6 G#4/6 | A4/18 r/6 |
[B.counter]
G#4/24 | C#5/24 | B4/24 | A4/12 E4/12 |
D5/12 F#4/12 | C#5/12 E4/12 | F#4/12 E4/12 | E4/18 r/6 |
[B.bass]
E2/6 E3/6 B2/6 E3/6 | A2/6 E3/6 C#3/6 E3/6 | B2/6 F#3/6 D3/6 F#3/6 | A2/6 E3/6 E2/6 E3/6 |
B2/6 F#3/6 D3/6 F#3/6 | A2/6 E3/6 C#3/6 E3/6 | E2/6 D3/6 E2/6 D3/6 | A2/6 E3/6 A2/12 |
[B.chords]
E7/24 | A/24 | Bm/24 | A/24 | Bm/24 | A/24 | E7/24 | A/24 |

[C.lead]
C5/9 B4/3 A4/6 C5/6 | E5/18 C5/6 | B4/9 C5/3 D5/6 G#4/6 | A4/18 r/6 |
E5/9 D5/3 E5/6 C5/6 | D5/12 F5/12 | E5/9 D5/3 C5/6 B4/6 | A4/12 r/12 |
[C.counter]
A4/24 | C5/24 | G#4/24 | E4/24 | A4/24 | A4/24 | G#4/24 | E4/12 r/12 |
[C.bass]
A2/6 A2/6 E3/6 A2/6 | A2/6 A2/6 E3/6 A2/6 | E2/6 E2/6 B2/6 E2/6 | A2/6 A2/6 E3/6 A2/6 |
A2/6 A2/6 E3/6 A2/6 | D2/6 D2/6 A2/6 D2/6 | E2/6 E2/6 B2/6 E2/6 | A2/12 r/12 |
[C.chords]
Am/24 | Am/24 | E7/24 | Am/24 | Am/24 | Dm/24 | E7/24 | Am/24 |
`,
    win: `
key: A
meter: 24
bpm: 60

[A.lead]
E5/6 A5/6 C#6/6 B5/6 | [C#5 E5 A5]/24 |
[A.bass]
E2/12 E3/12 | A2/24 |
[A.chords]
E7/24 | A/24 |
`,
  },
  plan: {
    // 夕ぐれの落ち葉。クラリネットと爪弾き
    main: {
      score: 'main', loop: 1,
      form: [
        { s: 'P', lead: [['flute', 0, 0.7]], bass: [['pizz', 0, 0.7]] },
        { s: 'A', lead: [['clarinet', 0, 0.85]], bass: [['pizz', 0, 0.7]], grid: [['harp', '.3.5.3.5', 0.35]] },
        { s: 'B', lead: [['flute', 0, 0.75]], counter: [['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.7]], grid: [['harp', '.3.5.3.5', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.6]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13531353', 0.3]] },
      ],
    },
    // 根の台所。オルゴールとチェレスタ
    kitchen: {
      score: 'main', speed: 1.06,
      form: [
        { s: 'A', lead: [['box', 12, 0.55], ['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.75]], grid: [['wood', '..o...o.', 0.25], ['pizz', '.3.5.3.5', 0.3]] },
        { s: 'B', lead: [['celesta', 12, 0.65], ['oboe', 0, 0.4]], bass: [['pizz', 0, 0.75]], grid: [['wood', '..o...o.', 0.25], ['pizz', '.3.5.3.5', 0.3]] },
      ],
    },
    // 地下の小川。チェロが歌い、ハープが流れる
    stream: {
      score: 'main', speed: 0.92,
      form: [
        { s: 'A', lead: [['cellos', -12, 0.85]], bass: [['pizz', 0, 0.45]], grid: [['harp', '13531353', 0.45]] },
        { s: 'B', lead: [['oboe', 0, 0.65]], counter: [['cellos', -12, 0.4]], grid: [['harp', '13531353', 0.45], ['celesta', '....5...', 0.25, 12]] },
      ],
    },
    // 手のひら。弦がゆっくりふくらむ
    hand: {
      score: 'main', speed: 0.85,
      form: [
        { s: 'B', loud: 0.9, lead: [['violins', 0, 0.55]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '13531353', 0.35]] },
        { s: 'A', loud: 1.1, lead: [['violins', 0, 0.6], ['flute', 12, 0.3]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['harp', '13531353', 0.4], ['glock', 'o.......', 0.25, 36]] },
      ],
    },
    // 嵐の枝。短調の春の歌
    storm: {
      score: 'main', speed: 1.14,
      form: [
        { s: 'C', lead: [['violins', 0, 0.65, 't']], counter: [['clarinet', 0, 0.3]], bass: [['cellos', 0, 0.75]], grid: [['pizz', 'xxxxxxxx', 0.25], ['timpani', 'o...', 0.4]] },
        { s: 'C', lead: [['oboe', 0, 0.7]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.75]], grid: [['pizz', 'xxxxxxxx', 0.25], ['timpani', 'o.o,', 0.35]] },
      ],
    },
    // 夜明けのこずえ
    crown: {
      score: 'main',
      form: [
        { s: 'A', lead: [['violins', 0, 0.65], ['flute', 12, 0.35]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['harp', '13531353', 0.4], ['glock', 'o...o...', 0.22, 36]] },
        { s: 'B', loud: 1.08, lead: [['violins', 0, 0.65], ['flute', 12, 0.35]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['harp', '13531353', 0.4], ['triangle', 'o.......', 0.3]] },
      ],
    },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.65], ['glock', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['harp', '13531353', 0.4]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (!b) return 'main';
    if (b.y > 17.5 || b.z < -16.5) return 'crown';
    if ((b.y > 14.5 && b.x > -16 && b.z < -0.5) || b.z < -8) return 'storm';
    if (b.y > 4.5 || b.x < -12) return 'hand';
    if (b.x < 11.5) return 'stream';
    if (b.x < 23) return 'kitchen';
    return 'main';
  },
  world: { air: ['wind', 'birds'], space: 0.45 },
};
