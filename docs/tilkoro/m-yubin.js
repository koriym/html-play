// 一通の手紙の旅の曲。シューベルト『冬の旅』より「郵便馬車」(浜・仕分け・坂の町・手紙の家)、
// J.シュトラウス2世「トリッチ・トラッチ・ポルカ」(夜行列車)、モーツァルト K.605-3「そりすべり」(雪の峠)。
// 旋律は記憶で書いた(記憶・未照合)。曲の希望は music/want-yubin.md
const post = `
key: Eb
meter: 36
bpm8: 264

[P.lead]
r/12 Bb4/6 Eb5/12 G5/6 | Bb5/18 G5/18 | r/12 Bb4/6 Eb5/12 G5/6 | Bb5/36 |
[P.bass]
Eb3/12 r/6 Bb2/12 r/6 | Eb3/12 r/6 Bb2/12 r/6 | Eb3/12 r/6 Bb2/12 r/6 | Eb3/12 r/6 Bb2/12 r/6 |
[P.chords]
Eb/36 | Eb/36 | Eb/36 | Eb/36 |

[A.lead]
Bb4/6 r/6 Bb4/6 Eb5/12 F5/6 | G5/18 Eb5/12 r/6 | Bb4/12 Eb5/6 G5/12 Bb5/6 | Ab5/12 F5/6 D5/12 r/6 |
Bb4/12 D5/6 F5/12 G5/6 | Ab5/18 F5/12 r/6 | Bb5/12 Ab5/6 G5/12 F5/6 | Eb5/24 r/12 |
[A.counter]
G4/36 | Bb4/36 | G4/36 | F4/36 | F4/36 | F4/36 | G4/18 D4/18 | Eb4/36 |
[A.bass]
Eb3/12 r/6 Bb2/12 r/6 | Eb3/12 r/6 G3/12 r/6 | Eb3/12 r/6 G3/12 r/6 | Bb2/12 r/6 F3/12 r/6 |
Bb2/12 r/6 D3/12 r/6 | Bb2/12 r/6 F3/12 r/6 | Eb3/12 r/6 Bb2/12 r/6 | Eb3/12 r/6 Eb2/12 r/6 |
[A.chords]
Eb/36 | Eb/36 | Eb/36 | Bb7/36 | Bb7/36 | Bb7/36 | Eb/18 Bb7/18 | Eb/36 |

[B.lead]
G5/18 Bb5/18 | Eb6/30 r/6 | F5/18 Ab5/18 | D6/30 r/6 | Eb6/12 D6/6 C6/12 Bb5/6 | Ab5/12 G5/6 F5/12 r/6 | Bb5/18 D5/18 | Eb5/30 r/6 |
[B.counter]
Eb5/36 | G5/36 | D5/36 | F5/36 | G5/36 | C5/36 | Bb4/36 | G4/30 r/6 |
[B.bass]
Eb3/18 Bb2/18 | Eb3/18 G3/18 | Bb2/18 F3/18 | Bb2/18 D3/18 | C3/18 Eb3/18 | Ab2/18 F3/18 | Bb2/18 Bb2/18 | Eb3/18 Eb2/18 |
[B.chords]
Eb/36 | Eb/36 | Bb7/36 | Bb7/36 | Cm/36 | Ab/18 Fm/18 | Bb7/36 | Eb/36 |

[M.lead]
Bb4/6 r/6 Bb4/6 Eb5/12 F5/6 | Gb5/18 Eb5/18 | B4/12 Eb5/6 Gb5/12 B5/6 | Bb5/18 F5/12 r/6 |
Ab5/12 Gb5/6 F5/12 Eb5/6 | Db5/18 F5/18 | Gb5/12 F5/6 Eb5/12 D5/6 | Eb5/30 r/6 |
[M.bass]
Eb3/6 Eb3/6 Eb3/6 Eb3/12 r/6 | Eb3/6 Eb3/6 Eb3/6 Eb3/12 r/6 | B2/6 B2/6 B2/6 B2/12 r/6 | Bb2/6 Bb2/6 Bb2/6 Bb2/12 r/6 |
Ab2/6 Ab2/6 Ab2/6 Ab2/12 r/6 | Db3/6 Db3/6 Db3/6 Db3/12 r/6 | Bb2/6 Bb2/6 Bb2/6 Bb2/12 r/6 | Eb3/18 Eb2/18 |
[M.chords]
Ebm/36 | Ebm/36 | B/36 | Bb/36 | Abm/36 | Db/36 | Bb7/36 | Ebm/36 |
`;

const gossip = `
key: A
meter: 24
bpm: 132

[T.lead]
E5/6 A5/6 C#6/6 A5/6 | E6/12 C#6/6 r/6 | D6/6 B5/6 G#5/6 B5/6 | C#6/6 A5/6 E5/6 r/6 | E5/6 G#5/6 B5/6 D6/6 | F#6/12 D6/6 r/6 | B5/6 C#6/6 D6/6 G#5/6 | A5/18 r/6 |
[T.bass]
A2/12 E3/12 | A2/12 E3/12 | E2/12 B2/12 | A2/12 E3/12 | E2/12 B2/12 | E2/12 B2/12 | E2/12 E3/12 | A2/12 A2/6 r/6 |
[T.chords]
A/24 | A/24 | E7/24 | A/24 | E7/24 | E7/24 | E7/24 | A/24 |

[U.lead]
C#6/3 D6/3 C#6/6 B#5/6 C#6/6 | A5/12 E5/12 | B5/3 C#6/3 B5/6 A#5/6 B5/6 | G#5/12 E5/12 | D6/3 E6/3 D6/6 C#6/6 D6/6 | B5/12 G#5/12 | A5/6 C#6/6 B5/6 G#5/6 | A5/12 A4/6 r/6 |
[U.bass]
A2/12 E3/12 | A2/12 E3/12 | E2/12 B2/12 | E2/12 B2/12 | E2/12 B2/12 | E2/12 B2/12 | A2/12 E2/12 | A2/12 A2/6 r/6 |
[U.chords]
A/24 | A/24 | E7/24 | E7/24 | E7/24 | E7/24 | A/12 E7/12 | A/24 |
`;

const sleigh = `
key: C
meter: 36
bpm: 150

[K.lead]
C5/12 E5/12 G5/12 | C6/24 G5/12 | A5/12 F5/12 A5/12 | G5/24 r/12 | F5/12 D5/12 F5/12 | E5/12 C5/12 E5/12 | D5/12 G5/12 B4/12 | C5/24 r/12 |
[K.bass]
C3/12 r/24 | E3/12 r/24 | F3/12 r/24 | C3/12 r/24 | D3/12 r/24 | C3/12 r/24 | G2/12 r/24 | C3/24 r/12 |
[K.chords]
C/36 | C/36 | F/36 | C/36 | G7/36 | C/36 | G7/36 | C/36 |

[Q.lead]
G4/12 C5/12 E5/12 | G5/36 | E5/12 G5/12 E5/12 | C5/24 r/12 | G4/12 D5/12 F5/12 | G5/36 | F5/12 D5/12 G4/12 | C5/24 r/12 |
[Q.bass]
C3/12 r/24 | C3/12 r/24 | E3/12 r/24 | C3/12 r/24 | G2/12 r/24 | B2/12 r/24 | G2/12 r/24 | C3/24 r/12 |
[Q.chords]
C/36 | C/36 | C/36 | C/36 | G7/36 | G7/36 | G7/36 | C/36 |
`;

export default {
  score: { post, gossip, sleigh },
  plan: {
    // 浜から仕分け場。ポストホルンが呼んで、馬の足どりで歌う
    main: {
      score: 'post', loop: 1,
      form: [
        { s: 'P', lead: [['horn', -12, 0.8]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1..3..', 0.4]] },
        { s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.85]], grid: [['harp', '1.2.3.', 0.4]] },
        { s: 'B', lead: [['violins', -12, 0.7], ['flute', 0, 0.35]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.6, 's']], grid: [['harp', '1.3.5.', 0.45], ['triangle', '...x..', 0.4]] },
        { s: 'P', lead: [['horn', -12, 0.6], ['trumpet', -12, 0.3]], bass: [['pizz', 0, 0.8]] },
        { s: 'A', lead: [['oboe', 0, 0.7]], counter: [['cellos', -12, 0.45]], bass: [['pizz', 0, 0.85]], grid: [['wood', 'x..x..', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.7]], counter: [['clarinet', -12, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['harp', '123432', 0.4], ['horn', ',..,..', 0.3]] },
      ],
    },
    // 夜行列車。おしゃべりなポルカで、袋がつぎつぎ飛ぶ
    train: {
      score: 'gossip', fresh: true, vol: 0.9,
      form: [
        { s: 'T', lead: [['clarinet', -12, 0.7], ['violins', 0, 0.5, 's']], bass: [['pizz', 0, 0.9]], grid: [['snare', 'x,,,', 0.35], ['horn', '.x.x', 0.3]] },
        { s: 'U', lead: [['flute', 0, 0.55], ['violins', -12, 0.6, 's']], bass: [['cellos', 0, 0.6, 's']], grid: [['triangle', '..x.', 0.45], ['pizz', '.x.x', 0.35]] },
        { s: 'T', lead: [['trumpet', -12, 0.6], ['violins', 0, 0.55]], bass: [['cellos', 0, 0.7, 's']], grid: [['snare', 'x,x,', 0.4], ['cymbal', 'x.', 0.2]] },
        { s: 'U', lead: [['oboe', -12, 0.6], ['glock', 12, 0.3]], bass: [['pizz', 0, 0.9]], grid: [['wood', 'x.x.', 0.35]] },
      ],
    },
    // 嵐の海。同じ郵便の歌が短調になる
    storm: {
      score: 'post', vol: 0.95,
      form: [
        { s: 'M', lead: [['horn', -12, 0.75]], bass: [['cellos', -12, 0.5, 's']], grid: [['violins', 'r', 0.22], ['timpani', 'o.....', 0.6]] },
        { s: 'M', lead: [['violins', 0, 0.75], ['horn', -12, 0.5]], bass: [['trombone', 0, 0.5, 's']], grid: [['cellos', '123123', 0.45, -12], ['timpani', 'o..o..', 0.6], ['cymbal', 'x.....', 0.25]] },
      ],
    },
    // 雪の峠。鈴とポストホルン
    snow: {
      score: 'sleigh', fresh: true,
      form: [
        { s: 'K', lead: [['flute', 0, 0.55], ['violins', 0, 0.5]], bass: [['pizz', 0, 0.8]], grid: [['sleigh', 'x.x.x.', 0.5]] },
        { s: 'Q', lead: [['trumpet', 0, 0.6]], bass: [['pizz', 0, 0.7]], grid: [['sleigh', 'x.,.,.', 0.4], ['pizz', '..x.x.', 0.3]] },
        { s: 'K', lead: [['violins', 0, 0.65], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.6, 's']], grid: [['sleigh', 'x.x.x.', 0.5], ['horn', '..x.x.', 0.3], ['triangle', 'x.....', 0.4]] },
        { s: 'Q', lead: [['horn', -12, 0.7], ['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.7]], grid: [['sleigh', 'x...x.', 0.35], ['harp', '1.3.5.', 0.4]] },
      ],
    },
    // 朝の坂の町。自転車のベルのように軽く
    morning: {
      score: 'post', fresh: true, speed: 1.06, vol: 0.95,
      form: [
        { s: 'A', lead: [['flute', 0, 0.65]], bass: [['pizz', 0, 0.85]], grid: [['box', '1.3.5.', 0.35], ['triangle', 'x.....', 0.35]] },
        { s: 'B', lead: [['violins', -12, 0.7], ['flute', 0, 0.4]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.6, 's']], grid: [['harp', '1.3.5.', 0.4]] },
      ],
    },
    // おばあさんの家。ゆっくり、ひそやかに
    home: {
      score: 'post', fresh: true, speed: 0.72, vol: 0.85,
      form: [
        { s: 'P', lead: [['horn', -12, 0.5]], grid: [['harp', '1..3..', 0.35]] },
        { s: 'A', lead: [['celesta', 0, 0.6]], counter: [['cellos', -12, 0.4]], grid: [['harp', '123432', 0.35]] },
        { s: 'A', lead: [['violins', -12, 0.55]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.', 0.35]] },
      ],
    },
    win: {
      score: 'post', fresh: true, last: true,
      form: [{ s: 'B', lead: [['violins', 0, 0.75], ['glock', 0, 0.35]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['harp', '123456', 0.45], ['triangle', 'x.....', 0.4]] }],
    },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    const { x, z } = ball;
    if (z < -49) return 'home';
    if (x < -35 && z < -34) return 'morning';
    if (z < -20) return 'snow';
    if (x < -19.5 && z < -2) return 'storm';
    if (x < 6 && z < 6) return 'train';
    return 'main';
  },
  world: { air: ['sea', 'wind'], space: 0.3 },
};
