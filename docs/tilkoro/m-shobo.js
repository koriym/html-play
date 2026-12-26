// はしご車の面の曲。スッペ「軽騎兵」序曲(出動と火の夜)、ブラームス「ワルツ」作品39第15番(はしご)、
// ヨハン・シュトラウス1世「ラデツキー行進曲」(水と夜明け)。旋律は記憶で書いた(記憶・未照合)。曲の希望は music/want-shobo.md
const cavalry = `
key: A
meter: 48
bpm: 120

[F.lead]
E5/18 E5/6 E5/12 A5/12 | C#6/36 r/12 | E5/18 E5/6 E5/12 C#6/12 | E6/36 r/12 |
[F.bass]
r/48 | A2/24 r/24 | r/48 | A2/24 E2/24 |
[F.chords]
A/48 | A/48 | A/48 | A/48 |

[G.lead]
E5/6 r/6 E5/6 E5/6 A5/12 E5/12 | F#5/6 r/6 F#5/6 F#5/6 A5/12 F#5/12 | E5/6 A5/6 C#6/6 A5/6 B5/6 G#5/6 E5/12 | A5/12 C#6/12 A5/12 r/12 |
E5/6 r/6 E5/6 E5/6 A5/12 E5/12 | F#5/6 r/6 F#5/6 F#5/6 B5/12 D6/12 | C#6/6 D6/6 E6/6 C#6/6 B5/6 A5/6 G#5/6 B5/6 | A5/24 A5/12 r/12 |
[G.counter]
C#5/48 | D5/48 | C#5/24 D5/24 | C#5/36 r/12 | C#5/48 | D5/48 | E5/24 D5/24 | C#5/36 r/12 |
[G.bass]
A2/12 r/12 E3/12 r/12 | D3/12 r/12 A2/12 r/12 | A2/12 r/12 E2/12 r/12 | A2/12 r/12 A2/12 r/12 | A2/12 r/12 E3/12 r/12 | D3/12 r/12 B2/12 r/12 | A2/12 r/12 E3/12 r/12 | A2/12 r/12 A2/12 r/12 |
[G.chords]
A/48 | D/48 | A/24 E7/24 | A/48 | A/48 | D/24 Bm/24 | A/24 E7/24 | A/48 |

[H.lead]
F#5/24 E5/12 F#5/12 | A5/36 G#5/12 | F#5/24 E5/12 D5/12 | C#5/36 r/12 | B4/24 C#5/12 D5/12 | F#5/36 E5/12 | D5/12 C#5/12 B4/12 G#4/12 | A4/36 r/12 |
[H.bass]
D3/24 A2/24 | D3/24 A2/24 | D3/24 E3/24 | A2/24 E3/24 | E3/24 B2/24 | D3/24 B2/24 | E3/24 E2/24 | A2/24 r/24 |
[H.chords]
D/48 | D/48 | D/24 E7/24 | A/48 | E7/48 | Bm/48 | E7/48 | A/48 |
`;

const stars = `
key: A
meter: 36
bpm: 112

[W.lead]
C#5/12 C#5/9 E5/3 C#5/12 | C#5/24 E5/12 | A5/12 A5/9 B5/3 G#5/12 | F#5/24 E5/12 | D5/12 D5/9 F#5/3 D5/12 | D5/24 B4/12 | E5/12 F#5/9 D5/3 B4/12 | C#5/36 |
C#5/12 C#5/9 E5/3 C#5/12 | C#5/24 E5/12 | A5/12 A5/9 C#6/3 B5/12 | A5/24 F#5/12 | E5/12 A5/9 F#5/3 E5/12 | E5/24 C#5/12 | D5/12 C#5/9 B4/3 G#4/12 | A4/24 r/12 |
[W.counter]
A4/36 | A4/36 | C#5/36 | A4/36 | F#4/36 | G#4/36 | G#4/36 | A4/36 |
A4/36 | A4/36 | C#5/36 | D5/36 | C#5/36 | A4/36 | G#4/36 | E4/24 r/12 |
[W.bass]
A2/36 | A2/36 | C#3/36 | D3/36 | B2/36 | E2/36 | E3/36 | A2/36 |
A2/36 | A2/36 | C#3/36 | D3/36 | A2/36 | A2/36 | E2/36 | A2/24 r/12 |
[W.chords]
A/36 | A/36 | A/36 | D/36 | Bm/36 | E7/36 | E7/36 | A/36 |
A/36 | A/36 | A/36 | D/36 | A/36 | A/36 | E7/36 | A/36 |
`;

const radetzky = `
key: D
meter: 24
bpm: 108

[R.lead]
A4/3 r/3 A4/3 r/3 D5/6 F#5/6 | A5/12 A5/6 B5/6 | A5/6 F#5/6 F#5/6 G5/6 | F#5/6 E5/6 E5/6 r/6 |
A4/3 r/3 A4/3 r/3 C#5/6 E5/6 | G5/12 G5/6 A5/6 | G5/6 E5/6 E5/6 F#5/6 | E5/6 D5/6 D5/6 r/6 |
[R.bass]
D3/12 A2/12 | D3/12 A2/12 | D3/12 A2/12 | A2/12 E3/12 | A2/12 E3/12 | A2/12 E3/12 | A2/12 E3/12 | D3/12 D3/6 r/6 |
[R.chords]
D/24 | D/24 | D/24 | A7/24 | A7/24 | A7/24 | A7/24 | D/24 |

[T.lead]
F#5/12 F#5/6 F#5/6 | G5/6 F#5/6 E5/6 D5/6 | B5/12 A5/12 | F#5/18 r/6 | E5/12 E5/6 E5/6 | F#5/6 E5/6 D5/6 C#5/6 | D5/6 F#5/6 A5/6 F#5/6 | D6/18 r/6 |
[T.bass]
D3/12 A2/12 | D3/12 A2/12 | G2/12 D3/12 | D3/12 A2/12 | A2/12 E3/12 | A2/12 E3/12 | D3/12 A2/12 | D3/12 D3/6 r/6 |
[T.chords]
D/24 | D/24 | G/24 | D/24 | A7/24 | A7/24 | D/24 | D/24 |
`;

export default {
  score: { cavalry, stars, radetzky },
  plan: {
    // 鐘が鳴って出動。ラッパ一本から、だんだん隊がそろう
    ride: {
      score: 'cavalry', loop: 1, vol: 0.9,
      form: [
        { s: 'F', lead: [['trumpet', -12, 0.8]], bass: [['cellos', 0, 0.6]], grid: [['timpani', 'o...', 0.5]] },
        { s: 'G', lead: [['clarinet', -12, 0.8], ['violins', 0, 0.5, 's']], bass: [['pizz', 0, 0.9]], grid: [['horn', '.x.x', 0.35]] },
        { s: 'G', lead: [['violins', 0, 0.8]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.8, 's']], grid: [['snare', 'x,,,x,,,', 0.4], ['triangle', '..x...x.', 0.5]] },
        { s: 'H', lead: [['oboe', 0, 0.7], ['flute', 0, 0.4]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.3.5.3.', 0.5]] },
        { s: 'F', lead: [['trumpet', -12, 0.7], ['horn', -12, 0.6]], bass: [['cellos', 0, 0.6]], grid: [['timpani', 'o.o.', 0.5]] },
        { s: 'G', lead: [['trumpet', -12, 0.6], ['violins', 0, 0.6]], counter: [['cellos', -24, 0.5]], bass: [['trombone', 0, 0.5, 's']], grid: [['snare', 'x,x,x,x,', 0.4], ['cymbal', 'x...', 0.25]] },
      ],
    },
    // はしご。ホルンが歌い、チェレスタの星がまたたき、二巡目で弦が広がる
    ladder: {
      score: 'stars', vol: 0.95,
      form: [
        { s: 'W', lead: [['horn', -12, 0.85]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123456', 0.5], ['celesta', '....5.', 0.4, 12]], slow: 1.08 },
        { s: 'W', lead: [['violins', 0, 0.8], ['flute', 0, 0.35]], counter: [['horn', 0, 0.45], ['clarinet', 0, 0.2]], bass: [['cellos', 0, 0.7]], grid: [['harp', '123456', 0.45], ['triangle', 'x.....', 0.4]], grow: true },
      ],
    },
    // 樽の水と朝。全員で行進
    dawn: {
      score: 'radetzky', vol: 0.9, fresh: true,
      form: [
        { s: 'R', lead: [['violins', 0, 0.8], ['flute', 12, 0.4]], bass: [['trombone', 0, 0.55, 's']], grid: [['horn', '.x.x', 0.35], ['snare', 'x,x,', 0.5], ['cymbal', 'x...', 0.3]] },
        { s: 'T', lead: [['clarinet', 0, 0.7], ['glock', 12, 0.35]], bass: [['pizz', 0, 0.9]], grid: [['triangle', '.x.x', 0.45]] },
        { s: 'R', lead: [['trumpet', 0, 0.7], ['violins', 0, 0.6]], bass: [['cellos', 0, 0.75, 's']], grid: [['horn', '.x.x', 0.35], ['snare', 'x,x,', 0.5], ['timpani', 'o.f.', 0.45]] },
      ],
    },
    win: { score: 'radetzky', fresh: true, last: true, form: [{ s: 'R', from: 4, bars: 4, lead: [['trumpet', 0, 0.8], ['violins', 0, 0.6], ['glock', 12, 0.5]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'o.o.', 0.5], ['cymbal', 'x...', 0.4]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'ride';
    if (ball.vy < -6) return null;
    if (ball.x < -44.5) return 'dawn';
    return ball.x < -16 && ball.y > 4.5 ? 'ladder' : 'ride';
  },
  world: { air: ['wind'], space: 0.35 },
};
