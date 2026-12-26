// 子犬の寺の曲。ドヴォルザーク「ユモレスク」第7番の主題(記憶による採譜。楽譜との照合は未確認)。中間の節と編曲は自作
const main = `
key: G
meter: 48
bpm: 112

[A.lead]
G4/9 A4/3 G4/9 A4/3 B4/9 D5/3 E5/9 D5/3 | G5/9 F#5/3 A5/9 G5/3 F#5/9 E5/3 D5/12 | G4/9 A4/3 G4/9 A4/3 B4/9 D5/3 E5/9 D5/3 | E5/9 D5/3 G4/9 B4/3 A4/24 |
G4/9 A4/3 G4/9 A4/3 B4/9 D5/3 E5/9 D5/3 | G5/9 F#5/3 A5/9 G5/3 F#5/9 E5/3 D5/12 | E5/9 D5/3 G4/9 B4/3 A4/9 G4/3 A4/9 B4/3 | G4/36 r/12 |
[A.counter]
B3/24 D4/24 | B3/24 A3/24 | D4/24 G4/24 | E4/24 F#4/24 |
B3/24 D4/24 | B3/24 A3/24 | C4/24 C4/24 | B3/36 r/12 |
[A.bass]
G2/24 D3/24 | E3/24 D3/24 | G2/24 D3/24 | C3/24 D3/24 |
G2/24 D3/24 | E3/24 D3/24 | C3/24 D3/24 | G2/24 D3/12 G2/12 |
[A.chords]
G/48 | Em/24 D7/24 | G/48 | C/24 D/24 |
G/48 | Em/24 D7/24 | C/24 D7/24 | G/48 |

[B.lead]
B5/24 A5/12 G5/12 | E5/36 D5/12 | G5/24 F#5/12 E5/12 | D5/48 |
B5/24 A5/12 G5/12 | E5/36 G5/12 | F#5/12 E5/12 D5/12 F#5/12 | G5/36 r/12 |
[B.counter]
D4/48 | C4/48 | E4/48 | F#4/48 |
G4/48 | G4/48 | A4/24 F#4/24 | B4/36 r/12 |
[B.bass]
G2/24 B2/24 | C3/24 G2/24 | C3/24 E3/24 | D3/24 A2/24 |
G2/24 B2/24 | C3/24 E3/24 | D3/24 D3/24 | G2/36 r/12 |
[B.chords]
G/48 | C/48 | C/24 Am/24 | D/48 |
G/48 | C/48 | D7/48 | G/48 |
`;
const win = `
key: G
meter: 48
bpm: 112

[A.lead]
G5/9 A5/3 G5/9 A5/3 B5/9 D6/3 E6/9 D6/3 | [G5 B5 D6 G6]/48 |
[A.bass]
G2/24 D3/24 | G2/48 |
[A.chords]
G/48 | G/48 |
`;
// 節の並び。A→B→別の楽器の A で一回り
const three = (a, b, c) => [{ s: 'A', ...a }, { s: 'B', ...b }, { s: 'A', ...c }];
export default {
  score: { main, win },
  band: {
    suzu: { short: { lo: 72, hi: 108, sec: 1.2, tap: 0.2, parts: [[1, 0.8, 0.9], [1.51, 0.6, 0.6], [2.37, 0.4, 0.4]] }, seat: [0.4, 0.22, 0.5], centre: 91 },
    koto: { short: { lo: 36, hi: 96, sec: 2.2, tap: 0.12, parts: [[1, 1, 1.7], [2, 0.7, 1.1], [3, 0.5, 0.75], [4, 0.35, 0.5], [5, 0.25, 0.35], [7, 0.12, 0.2]] }, seat: [-0.3, 0.55, 0.4], centre: 67 },
    shakuhachi: { long: { lo: 55, hi: 91, sec: 3.5, voices: 1, spread: 0, vib: 20, attack: 0.09, hiss: 0.12, amp: (k) => [0, 1, 0.25, 0.12, 0.05, 0.03][k] || 0 }, seat: [-0.12, 0.5, 0.55], centre: 72 },
  },
  plan: {
    // 雪の朝の縁側。琴だけで小さく始める
    dawn: { score: 'main', form: three(
      { lead: [['koto', 0, 0.9]], bass: [['pizz', 0, 0.4]] },
      { lead: [['shakuhachi', 0, 0.6]], bass: [['koto', 0, 0.45]], grid: [['koto', '1.3.5.3.', 0.25]] },
      { lead: [['koto', 0, 0.8]], counter: [['shakuhachi', 0, 0.25]], bass: [['pizz', 0, 0.45]] }) },
    // 座敷
    room: { score: 'main', form: three(
      { lead: [['shakuhachi', 0, 0.75]], bass: [['pizz', 0, 0.55]], grid: [['koto', '..3...5.', 0.35]] },
      { lead: [['violins', 0, 0.55]], counter: [['koto', 0, 0.3]], bass: [['cellos', 0, 0.4]] },
      { lead: [['koto', 0, 0.85]], counter: [['shakuhachi', 0, 0.3]], bass: [['pizz', 0, 0.55]] }) },
    // 雪の庭。高く軽く
    snow: { score: 'main', form: three(
      { lead: [['flute', 0, 0.6], ['glock', 12, 0.2]], bass: [['pizz', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.35]] },
      { lead: [['clarinet', -12, 0.7]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.6.', 0.35]] },
      { lead: [['celesta', 12, 0.6], ['koto', 0, 0.6]], bass: [['pizz', 0, 0.5]] }) },
    // 滝と鯉。のびやかに
    falls: { score: 'main', form: [
      { s: 'B', lead: [['violins', 0, 0.75]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.45]] },
      { s: 'A', lead: [['violins', 0, 0.65], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345678', 0.4]] },
      { s: 'B', lead: [['horn', -12, 0.7]], counter: [['violins', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.6.', 0.4]] },
    ] },
    // 月夜の竹。尺八ひとつ
    moon: { score: 'main', speed: 0.9, form: three(
      { lead: [['shakuhachi', 0, 0.8]], grid: [['koto', 'o...f...', 0.3]] },
      { lead: [['shakuhachi', 0, 0.75]], bass: [['koto', 0, 0.45]] },
      { lead: [['koto', -12, 0.8]], counter: [['shakuhachi', 0, 0.3]] }) },
    // 虎の広間。低い楽器でゆっくり大きく
    hall: { score: 'main', speed: 0.72, form: three(
      { lead: [['cellos', -24, 0.85], ['bassoon', -24, 0.5]], bass: [['cellos', -12, 0.5]], grid: [['timpani', 'o.......', 0.45], ['horn', '----,---', 0.3]] },
      { lead: [['horn', -12, 0.75], ['cellos', -24, 0.6]], counter: [['violins', 0, 0.35]], bass: [['trombone', 0, 0.35]], grid: [['timpani', 'o...o...', 0.4]] },
      { lead: [['trombone', -24, 0.7], ['cellos', -24, 0.75]], bass: [['cellos', -12, 0.5]], grid: [['timpani', 'o.....,,', 0.45]] }) },
    // 虎の背。だんだん大きく
    ride: { score: 'main', speed: 1.06, form: three(
      { grow: true, lead: [['violins', 0, 0.75], ['trumpet', 0, 0.35]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.45], ['triangle', 'x...x...', 0.3]] },
      { lead: [['violins', 0, 0.8]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.4]] },
      { lead: [['violins', 0, 0.75], ['flute', 12, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.6.', 0.4]] }) },
    // 朝の縁側。軽く
    home: { score: 'main', form: three(
      { lead: [['flute', 0, 0.55], ['koto', 0, 0.75]], bass: [['pizz', 0, 0.55]], grid: [['suzu', '..x...x.', 0.2]] },
      { lead: [['glock', 0, 0.35], ['clarinet', -12, 0.55]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.35]] },
      { lead: [['koto', 0, 0.85]], counter: [['flute', 12, 0.25]], bass: [['pizz', 0, 0.55]], grid: [['triangle', 'x.......', 0.25]] }) },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['koto', 0, 0.85], ['glock', 0, 0.4], ['violins', -12, 0.5]], bass: [['cellos', 0, 0.55]] }] },
  },
  scene(mode, ball, was) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'dawn';
    if (ball.vy < -6) return null;
    const { x, y, z } = ball;
    if (y > 11.5) return x > 8 && z < 4.5 ? 'hall' : x < 8 ? 'moon' : 'ride';
    if (y > 5 && x > 8) return 'ride';
    if (x > 29 && z > 20) return 'home';
    if (z > 29.5) return 'dawn';
    if (z > 20) return 'room';
    return x > 15 ? 'snow' : 'falls';
  },
  world: { air: ['wind', 'birds'], space: 0.35 },
};
