// ナポリ民謡「サンタ・ルチア」(星の夜の大河) と グリーグ「朝」(夜明けから神殿まで)
const swan = `
key: G
meter: 36
bpm: 84

[A.lead]
D5/18 D5/6 G5/12 | G5/12 F#5/12 F#5/12 | C5/18 C5/6 F#5/12 | F#5/12 E5/12 E5/12 |
E5/18 D#5/6 E5/12 | A5/12 C5/12 C5/12 | D5/18 C#5/6 D5/12 | G5/12 B4/24 |
B4/18 C5/6 D5/12 | E5/12 C5/24 | A4/18 B4/6 C5/12 | D5/12 B4/24 |
E5/18 D5/6 C5/12 | B4/12 G4/12 D5/12 | C5/12 A4/12 F#4/12 | G4/36 |
[A.bass]
G2/36 | D3/36 | D3/36 | D3/36 | A2/36 | A2/36 | D3/36 | G2/36 |
G2/36 | C3/36 | D3/36 | G2/36 | C3/36 | D3/36 | D3/36 | G2/36 |
[A.chords]
G/36 | D7/36 | D7/36 | D7/36 | Am/36 | Am/36 | D7/36 | G/36 |
G/36 | C/36 | D7/36 | G/36 | C/36 | G/36 | D7/36 | G/36 |
`;
const morning = `
key: E
meter: 36
bpm8: 138

[A.lead]
B5/6 G#5/6 F#5/6 E5/6 F#5/6 G#5/6 | B5/6 G#5/6 F#5/6 E5/6 F#5/3 G#5/3 F#5/3 G#5/3 | B5/6 G#5/6 B5/6 C#6/6 G#5/6 C#6/6 | B5/6 G#5/6 F#5/6 E5/18 |
[A.bass]
E3/36 | E3/36 | E3/18 C#3/18 | E3/36 |
[A.chords]
E/36 | E/36 | E/18 C#m/18 | E/36 |

[B.lead]
D#6/6 C6/6 A#5/6 G#5/6 A#5/6 C6/6 | D#6/6 C6/6 A#5/6 G#5/6 A#5/3 C6/3 A#5/3 C6/3 | D#6/6 C6/6 D#6/6 F6/6 C6/6 F6/6 | D#6/6 C6/6 A#5/6 G#5/18 |
[B.bass]
G#2/36 | G#2/36 | G#2/18 F3/18 | G#2/36 |
[B.chords]
G#/36 | G#/36 | G#/18 Fm/18 | G#/36 |
`;
export default {
  score: { swan, morning },
  plan: {
    // 川: チェロの舟歌とハープの水
    river: {
      score: 'swan', vol: 0.95,
      form: [
        { s: 'A', lead: [['cellos', -24, 0.95]], bass: [['pizz', 0, 0.3]], grid: [['harp', '123432', 0.42]] },
        { s: 'A', lead: [['clarinet', 0, 0.6], ['violins', 0, 0.3]], bass: [['cellos', 0, 0.35]], grid: [['harp', '123432', 0.45], ['celesta', '3..5..', 0.22, 12]] },
        { s: 'A', from: 8, lead: [['cellos', -24, 0.85], ['flute', 0, 0.35]], bass: [['pizz', 0, 0.35]], grid: [['harp', '1.3.4.', 0.4]] },
      ],
    },
    // 夜明けの石切り場と崖: 笛からオーボエへ
    dawn: {
      score: 'morning', vol: 0.9, fresh: true,
      form: [
        { s: 'A', lead: [['flute', 0, 0.8]], grid: [['violins', '------', 0.22]] },
        { s: 'A', lead: [['oboe', 0, 0.75]], bass: [['cellos', 0, 0.45]], grid: [['violins', '------', 0.25]] },
        { s: 'B', lead: [['flute', 0, 0.8]], bass: [['cellos', 0, 0.5]], grid: [['violins', '------', 0.28], ['harp', '1.3.5.', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.75], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['horn', '---,--', 0.28], ['harp', '135135', 0.3], ['triangle', 'x.....', 0.3]] },
      ],
    },
    // 暗い広間: 遠いホルンと鼓動。光が進むにつれて厚くなる
    hall: {
      score: 'morning', speed: 0.82, vol: 0.9,
      form: [
        { s: 'A', lead: [['horn', -12, 0.55]], grid: [['cellos', '------', 0.3], ['timpani', 'o..,..', 0.3], ['celesta', '..5..3', 0.25, 12]] },
        { s: 'B', grow: true, lead: [['clarinet', -12, 0.65]], bass: [['cellos', 0, 0.55]], grid: [['violins', '~~~~~~', 0.24], ['timpani', 'o..o..', 0.34], ['celesta', '135135', 0.28, 12]] },
        { s: 'A', grow: true, lift: true, lead: [['violins', -12, 0.7], ['horn', -12, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['harp', '123456', 0.38], ['swell', 'x.....', 0.35]] },
      ],
    },
    // 光が届く: 全員で
    win: {
      score: 'morning', speed: 0.92, vol: 1, fresh: true, last: true,
      form: [
        { s: 'A', lead: [['violins', 0, 1], ['trumpet', -12, 0.5], ['flute', 0, 0.35]], bass: [['cellos', -12, 0.8], ['trombone', 0, 0.4]], grid: [['horn', '------', 0.55], ['harp', '123456', 0.5], ['timpani', 'o..o..', 0.55], ['cymbal', 'x.....', 0.5]] },
        { s: 'B', lead: [['violins', 0, 0.9], ['glock', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['horn', '---,--', 0.45], ['harp', '135135', 0.45], ['triangle', 'x..x..', 0.3]] },
        { s: 'A', lead: [['flute', 0, 0.6], ['celesta', 0, 0.4]], grid: [['violins', '------', 0.3], ['harp', '1.3.5.', 0.35]] },
      ],
      loop: 1,
    },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'river';
    if (ball.vy < -6) return null;
    if (ball.y > 4.3 && ball.x < 23.5) return 'hall';
    return ball.y > 1.2 || ball.z < 30 ? 'dawn' : 'river';
  },
};
