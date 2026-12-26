// 夜明けまでの大レースの曲。ネッケ「クシコス・ポスト」(昼・跳び台・夜明け)、J.シュトラウス2世「雷鳴と電光」(夕立)、
// ドヴォルザーク「月に寄せる歌」(夜の輪と霧の森)。旋律は記憶で書いた(記憶・未照合)。曲の希望は music/want-race.md
const post = `
key: C
meter: 24
bpm: 132

[I.lead]
E5/3 E5/3 E5/6 E5/3 E5/3 E5/6 | E5/3 E5/3 E5/6 E5/3 E5/3 E5/6 | E5/6 F5/6 E5/6 D#5/6 | E5/12 r/12 |
[I.bass]
A2/12 r/12 | E2/12 r/12 | A2/12 E2/12 | A2/12 r/12 |
[I.chords]
Am/24 | E7/24 | Am/12 E7/12 | Am/24 |

[A.lead]
A4/6 C5/6 E5/6 A5/6 | G#5/6 A5/6 B5/6 G#5/6 | A5/6 E5/6 C5/6 E5/6 | A4/12 E5/12 | D5/6 F5/6 A5/6 F5/6 | C5/6 E5/6 A5/6 E5/6 | B4/3 C5/3 D5/6 C5/3 B4/3 G#4/6 | A4/12 r/12 |
[A.bass]
A2/6 r/6 E3/6 r/6 | E2/6 r/6 E3/6 r/6 | A2/6 r/6 E3/6 r/6 | A2/6 r/6 E3/6 r/6 | D3/6 r/6 A2/6 r/6 | A2/6 r/6 E3/6 r/6 | E2/6 r/6 B2/6 r/6 | A2/12 r/12 |
[A.chords]
Am/24 | E7/24 | Am/24 | Am/24 | Dm/24 | Am/24 | E7/24 | Am/24 |

[B.lead]
G5/6 E5/3 G5/3 C6/12 | G5/6 E5/3 G5/3 C6/12 | B5/6 A5/6 G5/6 F5/6 | E5/6 G5/6 D5/12 | G5/6 E5/3 G5/3 C6/12 | A5/6 F5/3 A5/3 D6/12 | C6/6 G5/6 A5/6 B5/6 | C6/12 r/12 |
[B.bass]
C3/6 r/6 G2/6 r/6 | C3/6 r/6 G2/6 r/6 | G2/6 r/6 D3/6 r/6 | C3/6 r/6 G2/6 r/6 | C3/6 r/6 G2/6 r/6 | F2/6 r/6 C3/6 r/6 | C3/6 r/6 G2/6 r/6 | C3/12 r/12 |
[B.chords]
C/24 | C/24 | G7/24 | C/12 G7/12 | C/24 | F/12 Dm/12 | C/12 G7/12 | C/24 |
`;

const thunder = `
key: G
meter: 24
bpm: 138

[T.lead]
D5/6 G5/6 B5/6 D6/6 | D6/12 B5/6 r/6 | C6/6 A5/6 F#5/6 A5/6 | B5/12 G5/12 | D5/6 G5/6 B5/6 D6/6 | E6/12 C6/6 r/6 | D6/6 B5/6 A5/6 F#5/6 | G5/12 r/12 |
[T.bass]
G2/12 D3/12 | G2/12 D3/12 | D3/12 A2/12 | G2/12 D3/12 | G2/12 D3/12 | C3/12 G2/12 | D3/12 D2/12 | G2/12 r/12 |
[T.chords]
G/24 | G/24 | D7/24 | G/24 | G/24 | C/24 | G/12 D7/12 | G/24 |
`;

const moon = `
key: G
meter: 36
bpm: 88

[M.lead]
B4/24 D5/12 | B5/24 A5/6 G5/6 | A5/24 D5/12 | G5/24 F#5/6 E5/6 | F#5/24 D5/12 | E5/12 F#5/12 G5/12 | C5/12 B4/12 A4/12 | G4/36 |
[M.bass]
G2/36 | G2/36 | D3/36 | C3/36 | D3/36 | C3/36 | D3/36 | G2/36 |
[M.chords]
G/36 | G/36 | D/36 | C/36 | D/36 | C/36 | D7/36 | G/36 |
`;

export default {
  score: { post, thunder, moon },
  plan: {
    // 号砲と昼の町。ラッパの前ぶれから、二巡目は弦と打楽器が加わる
    day: {
      score: 'post', loop: 1, vol: 0.9,
      form: [
        { s: 'I', lead: [['trumpet', -12, 0.8]], bass: [['cellos', 0, 0.6]], grid: [['snare', 'x,x,x,x,', 0.4]] },
        { s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.9]], grid: [['triangle', '.x.x', 0.45]] },
        { s: 'B', lead: [['violins', 0, 0.75], ['flute', 0, 0.3]], bass: [['cellos', 0, 0.7, 's']], grid: [['horn', '.x.x', 0.35], ['snare', 'x,,,x,,,', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.7, 's'], ['oboe', 0, 0.45]], bass: [['pizz', 0, 0.9]], grid: [['horn', '.x.x', 0.3], ['triangle', '..x.', 0.4]] },
        { s: 'B', lead: [['trumpet', -12, 0.65], ['glock', 12, 0.35]], bass: [['trombone', 0, 0.5, 's']], grid: [['snare', 'x,x,', 0.45], ['cymbal', 'x...', 0.25]] },
      ],
    },
    // 夕立。稲光のシンバルと雷のティンパニ
    rain: {
      score: 'thunder', vol: 0.85,
      form: [
        { s: 'T', lead: [['violins', 0, 0.75, 's'], ['clarinet', -12, 0.5]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'o.f.', 0.55], ['cymbal', 'x.......', 0.45], ['snare', 'x,x,', 0.3]] },
        { s: 'T', lead: [['trumpet', -12, 0.6], ['flute', 0, 0.5]], bass: [['trombone', 0, 0.5, 's']], grid: [['timpani', 'o...', 0.5], ['harp', '1353', 0.4]], grow: true },
      ],
    },
    // 夜の輪と霧の森。ゆっくり歌う
    night: {
      score: 'moon', vol: 0.95,
      form: [
        { s: 'M', lead: [['horn', -12, 0.75]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135', 0.45], ['celesta', '..5', 0.35, 12]] },
        { s: 'M', lead: [['violins', 0, 0.65], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['harp', '135', 0.45], ['glock', 'x..', 0.2]] },
      ],
    },
    // 跳び台。全員で駆けあがる
    jump: {
      score: 'post', vol: 1, fresh: true,
      form: [
        { s: 'B', lead: [['trumpet', -12, 0.8], ['violins', 0, 0.7], ['glock', 12, 0.45]], bass: [['trombone', 0, 0.55, 's']], grid: [['timpani', 'o.o.', 0.55], ['snare', 'x,x,x,x,', 0.45], ['cymbal', 'x...', 0.45]] },
        { s: 'A', lead: [['violins', 0, 0.8], ['flute', 12, 0.4]], bass: [['cellos', 0, 0.8, 's']], grid: [['horn', '.x.x', 0.35], ['snare', 'x,x,', 0.4]] },
      ],
    },
    // 夜明けの直線
    dawn: {
      score: 'post', vol: 0.95, fresh: true,
      form: [
        { s: 'B', lead: [['horn', -12, 0.8], ['violins', 0, 0.7]], bass: [['cellos', 0, 0.75]], grid: [['harp', '1353', 0.45], ['triangle', '.x.x', 0.45]], slow: 1.04 },
        { s: 'B', lead: [['trumpet', -12, 0.75], ['violins', 0, 0.7], ['flute', 0, 0.35]], bass: [['trombone', 0, 0.55, 's']], grid: [['timpani', 'o.f.', 0.5], ['snare', 'x,x,x,x,', 0.4], ['cymbal', 'x...', 0.35]] },
      ],
    },
    win: { score: 'post', fresh: true, last: true, form: [{ s: 'B', from: 4, bars: 4, lead: [['trumpet', -12, 0.8], ['violins', 0, 0.6], ['glock', 12, 0.5]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'o.o.', 0.5], ['cymbal', 'x...', 0.4]] }] },
  },
  sounds: {
    'ride:pit': (s, t) => { for (let i = 0; i < 6; i++) s.tone(900 + i * 70, t + i * 0.18, 0.09, 0.08, 'triangle'); },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'day';
    if (ball.vy < -6) return null;
    if (ball.z > 25 && ball.x < 8.4 && ball.y > 1.5) return 'jump';
    if (ball.z > 11 && ball.x > 4 && ball.y > 0.6) return 'night';
    if (ball.x < -28 && ball.z > 8) return 'night';
    if (ball.x < -3 && ball.z > 3 && ball.z < 10) return 'dawn';
    if (ball.z > 17) return ball.x > 4 ? 'rain' : 'jump';
    return 'day';
  },
  world: { air: ['wind'], space: 0.3 },
};
