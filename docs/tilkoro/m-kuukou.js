// 「荷物の旅」の曲。J.シュトラウス2世「常動曲」。旋律は記憶で書いた(記憶・未照合)。曲の希望は music/want-kuukou.md
const belt = `
key: A
meter: 24
bpm: 126

[P.lead]
E5/3 F#5/3 E5/3 D#5/3 E5/3 F#5/3 E5/3 D#5/3 | E5/6 r/6 E6/6 r/6 |
[P.bass]
A2/6 r/6 E2/6 r/6 | A2/6 r/6 E2/6 r/6 |
[P.chords]
A/24 | E7/24 |

[A.lead]
A5/3 E5/3 C#5/3 E5/3 A5/3 E5/3 C#5/3 E5/3 | A5/3 B5/3 C#6/3 B5/3 A5/6 E5/6 | G#5/3 E5/3 B4/3 E5/3 G#5/3 E5/3 B4/3 E5/3 | G#5/3 A5/3 B5/3 A5/3 G#5/6 E5/6 |
B4/3 D5/3 E5/3 G#5/3 B5/3 G#5/3 E5/3 D5/3 | D6/6 B5/6 G#5/6 E5/6 | A5/3 G#5/3 A5/3 B5/3 C#6/3 D6/3 E6/3 C#6/3 | A5/6 r/6 A5/6 r/6 |
[A.counter]
C#5/24 | E5/24 | B4/24 | D5/24 | D5/24 | E5/24 | C#5/12 E5/12 | C#5/6 r/18 |
[A.bass]
A2/6 r/6 E3/6 r/6 | A2/6 r/6 C#3/6 r/6 | E3/6 r/6 B2/6 r/6 | E3/6 r/6 G#2/6 r/6 |
E3/6 r/6 B2/6 r/6 | E3/6 r/6 G#2/6 r/6 | A2/6 r/6 E3/6 r/6 | A2/6 r/6 A2/6 r/6 |
[A.chords]
A/24 | A/24 | E7/24 | E7/24 | E7/24 | E7/24 | A/24 | A/24 |

[B.lead]
C#6/9 D6/3 C#6/6 A5/6 | F#5/9 G#5/3 A5/6 D6/6 | C#6/6 A5/6 E5/6 A5/6 | B5/3 C#6/3 B5/3 A#5/3 B5/6 r/6 |
C#6/9 D6/3 C#6/6 A5/6 | F#5/3 A5/3 D6/3 F#6/3 E6/6 D6/6 | C#6/3 E6/3 C#6/3 A5/3 B5/3 D6/3 B5/3 G#5/3 | A5/12 r/12 |
[B.counter]
A4/24 | A4/24 | A4/24 | G#4/24 | A4/24 | A4/24 | E5/12 D5/12 | C#5/12 r/12 |
[B.bass]
A2/6 r/6 E3/6 r/6 | D3/6 r/6 A2/6 r/6 | A2/6 r/6 E3/6 r/6 | E3/6 r/6 B2/6 r/6 |
A2/6 r/6 E3/6 r/6 | D3/6 r/6 F#3/6 r/6 | E3/6 r/6 E2/6 r/6 | A2/6 r/6 A2/6 r/6 |
[B.chords]
A/24 | D/24 | A/24 | E7/24 | A/24 | D/24 | A/12 E7/12 | A/24 |
`;
export default {
  score: { belt },
  plan: {
    // ベルトの部屋。弦の細かい音が止まらずに回り、楽器が次々に受け渡す
    main: {
      score: 'belt', loop: 1,
      form: [
        { s: 'P', lead: [['clarinet', 0, 0.6]], bass: [['pizz', 0, 0.8]], grid: [['wood', 'x.x.', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.65, 's']], bass: [['pizz', 0, 0.85]], grid: [['pizz', '.x.x', 0.35]] },
        { s: 'A', lead: [['flute', 0, 0.55]], counter: [['cellos', -12, 0.4]], bass: [['pizz', 0, 0.85]], grid: [['wood', '..x.', 0.35], ['pizz', '.x.x', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.65], ['glock', 0, 0.3]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.6, 's']], grid: [['triangle', 'x...', 0.4], ['harp', '1.3.', 0.35]] },
        { s: 'A', lead: [['clarinet', -12, 0.6], ['bassoon', -24, 0.45]], bass: [['pizz', 0, 0.9]], grid: [['snare', ',,x,', 0.3]] },
        { s: 'B', lead: [['oboe', 0, 0.6]], counter: [['violins', -12, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['box', '1.3.', 0.35]] },
      ],
    },
    // 夜明け前の受付。小さく、ゆっくり
    counter: {
      score: 'belt', fresh: true, speed: 0.82, vol: 0.75,
      form: [
        { s: 'P', lead: [['celesta', 0, 0.55]], grid: [['pizz', 'x.x.', 0.4]] },
        { s: 'A', lead: [['clarinet', -12, 0.55]], bass: [['pizz', 0, 0.6]], grid: [['box', '1.3.', 0.3]] },
        { s: 'B', lead: [['flute', 0, 0.45]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1.3.', 0.35]] },
      ],
    },
    // 牽引車の行列。打楽器が加わる
    apron: {
      score: 'belt', fresh: true,
      form: [
        { s: 'A', lead: [['trumpet', -12, 0.55], ['violins', 0, 0.45, 's']], bass: [['cellos', 0, 0.65, 's']], grid: [['snare', 'x,x,', 0.4], ['horn', '.x.x', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.7]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['snare', 'x,,,', 0.35], ['cymbal', 'x...', 0.2]] },
      ],
    },
    // 雲の上。朝日。同じ旋律をゆったり広く
    sky: {
      score: 'belt', fresh: true, speed: 0.62,
      form: [
        { s: 'B', lead: [['flute', 0, 0.65]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1234', 0.35]] },
        { s: 'B', lead: [['violins', 0, 0.7], ['horn', -12, 0.35]], counter: [['horn', -12, 0.35]], bass: [['cellos', -12, 0.55]], grid: [['harp', '1234', 0.45], ['timpani', 'o...', 0.3], ['triangle', 'x...', 0.35]] },
      ],
    },
    // 南の国。軽やかに
    island: {
      score: 'belt', fresh: true, speed: 0.94,
      form: [
        { s: 'B', lead: [['flute', 0, 0.6], ['glock', 0, 0.3]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.3.', 0.45], ['wood', 'x.xx', 0.35]] },
        { s: 'A', lead: [['clarinet', 0, 0.65]], bass: [['pizz', 0, 0.8]], grid: [['tambourine', '..x.', 0.4], ['harp', '1.3.', 0.35]] },
        { s: 'B', lead: [['violins', 0, 0.65]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['tambourine', 'x.x.', 0.35]] },
      ],
    },
    win: {
      score: 'belt', fresh: true, last: true,
      form: [{ s: 'B', lead: [['violins', 0, 0.75], ['glock', 0, 0.35]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1.3.', 0.45], ['triangle', 'x...', 0.4], ['timpani', 'o...', 0.35]] }],
    },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    const { x, y, z } = ball;
    if (x < -35 && x > -61 && z < 0 && z > -8) return 'sky';
    if (x < -58) return 'island';
    if (x < -8) return 'apron';
    if (x > 26 && z > 18 && y < 3.6) return 'counter';
    return 'main';
  },
  world: { air: ['wind'], space: 0.3 },
};
