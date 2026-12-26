// タレガ「アルハンブラの思い出」とアルベニス「アストゥリアス」。どちらも記憶で書いた（楽譜と未照合）

// 1拍を4つに割り、頭は親指の低音に譲って残り3つで同じ音を震わせる
const trem = (bars) => bars.split('|').map((b) => b.trim().split(' ').map((n) => `r/3 ${n}/3 ${n}/3 ${n}/3`).join(' ')).join(' | ') + ' |';
const sing = (bars) => bars.split('|').map((b) => b.trim().split(' ').map((n) => `${n}/12`).join(' ')).join(' | ') + ' |';
const A = 'E5 E5 E5 | E5 F5 E5 | D#5 E5 C6 | B5 A5 G#5 | B5 B5 B5 | B5 C6 B5 | A5 G#5 F5 | E5 E5 E5';
const A2 = 'A5 A5 A5 | A5 A#5 A5 | G5 F5 E5 | F5 A5 D6 | C6 B5 A5 | E5 A5 C6 | B5 D6 G#5 | A5 A5 A5';
const M = 'C#6 C#6 C#6 | C#6 D6 C#6 | B5 A5 G#5 | A5 E5 A5 | F#5 F#5 F#5 | D6 C#6 B5 | B5 C#6 G#5 | A5 A5 A5';
const CA = 'Am/36 | Am/36 | Am/36 | E7/36 | E7/36 | E7/36 | E7/36 | Am/36 |';
const CA2 = 'Am/36 | A7/36 | Dm/36 | Dm/36 | Am/36 | Am/36 | E7/36 | Am/36 |';
const CM = 'A/36 | A/36 | E7/36 | A/36 | D/36 | Bm/36 | E7/36 | A/36 |';
const roots = (s) => s.split('|').filter((x) => x.trim()).map((x) => x.trim()[0]);
const bass = (c) => roots(c).map((r) => `${r}${r === 'D' ? 3 : 2}/12 ${r}3/12 ${r}3/12`).join(' | ') + ' |';
const part = (name, mel, ch) => `[${name}.lead]\n${trem(mel)}\n[${name}.counter]\n${sing(mel)}\n[${name}.bass]\n${bass(ch)}\n[${name}.chords]\n${ch}\n`;

// 低音の旋律と開放弦の B を交互に鳴らす
const ped = (notes) => notes.split(' ').map((n) => `${n}/3 B3/3`).join(' ');
const run = ['E3 G3 E3 F#3 E3 G3', 'E3 A3 E3 G3 E3 F#3', 'E3 G3 E3 F#3 E3 G3', 'E3 A3 E3 G3 E3 F#3'];
const climb = ['G3 B3 G3 A3 G3 B3', 'A3 C4 A3 B3 A3 C4', 'B3 D4 B3 C4 B3 D4', 'D#4 E4 D#4 F#4 G4 F#4'];

const score = {
  main: `key: Am\nmeter: 36\nbpm: 76\n${part('A', A, CA)}${part('B', A2, CA2)}${part('M', M, CM)}`,
  dome: `key: Em\nmeter: 36\nbpm: 112\n[A.lead]\n${run.map(ped).join(' | ')} |\n[A.bass]\nE2/36 | E2/36 | E2/36 | E2/36 |\n[A.chords]\nEm/36 | Em/36 | Em/36 | Em/36 |\n[B.lead]\n${climb.map(ped).join(' | ')} |\n[B.bass]\nE2/36 | A2/36 | B2/36 | B2/36 |\n[B.chords]\nEm/36 | Am/36 | B7/36 | B7/36 |\n`,
  win: `key: A\nmeter: 36\nbpm: 84\n[A.lead]\nA4/3 C#5/3 E5/3 A5/3 C#6/3 E6/3 A6/18 | [C#5 E5 A5]/36 |\n[A.bass]\nA2/36 | A2/36 |\n[A.chords]\nA/36 | A/36 |\n`,
};

const g = (s, vol = 0.8) => ({ s, lead: [['guitar', 0, vol]], bass: [['guitar', 0, 0.55]] });

export default {
  score,
  band: {
    guitar: { short: { lo: 40, hi: 96, sec: 1.8, tap: 0.14, parts: [[1, 1, 1.3], [2, 0.6, 0.9], [3, 0.4, 0.6], [4, 0.22, 0.4], [5, 0.12, 0.28], [6, 0.06, 0.18]] }, seat: [-0.15, 0.55, 0.4], centre: 64 },
  },
  plan: {
    // 昼の坂: ギター1本から、並木で笛がそっと重なる
    day: { score: 'main', vol: 1.3, form: [
      g('A'),
      { ...g('B'), counter: [['flute', 0, 0.3]] },
      { ...g('M'), counter: [['clarinet', -12, 0.35]], grid: [['pizz', '..x.x.', 0.3]] },
    ] },
    // 水の庭と獅子の中庭: 歌を木管へ、水の粒を竪琴へ
    garden: { score: 'main', vol: 1.3, speed: 0.94, form: [
      { s: 'A', lead: [['clarinet', -12, 0.6]], bass: [['pizz', 0, 0.5]], grid: [['harp', '123456543212', 0.35]] },
      { s: 'B', lead: [['oboe', -12, 0.55]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135.531.', 0.35]] },
      { s: 'A', lead: [['celesta', 0, 0.7]], counter: [['flute', -12, 0.25]], grid: [['harp', '1.3.5.3.', 0.35]] },
    ] },
    // 星の床: 模様が開く。震える音を鉄琴が追いかける
    stars: { score: 'main', vol: 1.25, speed: 1.08, form: [
      { s: 'M', lead: [['guitar', 0, 0.8]], counter: [['glock', 0, 0.35]], bass: [['guitar', 0, 0.55]], grid: [['harp', '123456', 0.35, 12], ['triangle', 'x.....', 0.35]] },
      { s: 'B', lead: [['guitar', 0, 0.8]], counter: [['violins', -12, 0.4]], bass: [['cellos', 0, 0.5]], grid: [['tambourine', ',.,x.,', 0.25]] },
    ] },
    // らせん: 低音と開放弦を刻み、だんだん楽器が増える
    dome: { score: 'dome', fresh: true, vol: 1.25, loop: 2, form: [
      { s: 'A', lead: [['guitar', 0, 0.85]] },
      { s: 'A', lead: [['guitar', 0, 0.85]], bass: [['cellos', 0, 0.55]], grid: [['tambourine', 'x.,x.,', 0.25]] },
      { s: 'B', lead: [['guitar', 0, 0.8], ['violins', 12, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['horn', 'x.....', 0.35]], grow: true },
      { s: 'A', lead: [['violins', 12, 0.6], ['guitar', 0, 0.7]], bass: [['cellos', 0, 0.65]], grid: [['timpani', 'o.....', 0.4], ['tambourine', 'x,,x,,', 0.3]] },
    ] },
    // 月の間: 長調の中間部を弦が大きく歌う
    moon: { score: 'main', fresh: true, vol: 1.25, speed: 0.92, form: [
      { s: 'M', lead: [['violins', -12, 0.75]], counter: [['flute', -12, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123456', 0.4], ['celesta', 'x..x..', 0.2, 12]] },
      { s: 'A', lead: [['guitar', 0, 0.8]], bass: [['guitar', 0, 0.5]], counter: [['horn', -24, 0.3]] },
    ] },
    win: { fresh: true, last: true, vol: 1.3, form: [{ s: 'A', lead: [['guitar', 0, 0.9], ['glock', 12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', 'x.....', 0.5]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'day';
    if (ball.vy < -6) return null;
    if (ball.y > 21.5 && ball.x < 51) return 'moon';
    if (ball.y > 13.7 && ball.z > 49) return 'dome';
    if (ball.x > 41) return 'stars';
    return ball.x > 22 ? 'garden' : 'day';
  },
  bridge: { run: 'harp', hold: [['cellos', 0.25]], roll: 'timpani', swell: 'swell' },
  world: { air: ['wind', 'birds'], space: 0.34 },
  sounds: {
    goal: (s, t) => [440, 554, 659, 880, 1109].forEach((f, i) => s.voice('harp', f, t + i * 0.1, 1.6, 0.8)),
  },
};
