// 「いのちの樹」の組曲（自作）。太鼓と声で始まり、時代が進むごとに拍と音の層が増える。
const peak = (f, at, width) => Math.exp(-(((f - at) / width) ** 2));
const vowel = (a, b) => (k, f) => (0.12 + peak(f, a, 180) + 0.6 * peak(f, b, 260)) / k ** 0.8;

const HEAD = 'key: Dm\nmeter: 48\nbpm: 96\n';
const song = (...parts) => HEAD + parts.join('\n');

export default {
  score: {
    // 海の底: 低い呼び声
    sea: song(`[A.lead]
 D3/36 r/12 | F3/12 D3/24 r/12 | A3/36 G3/12 | D3/36 r/12 |
 D3/24 F3/24 | G3/36 F3/12 | E3/24 C3/24 | D3/36 r/12 |
[A.chords]
 D5/48 | D5/48 | D5/48 | D5/48 | Dm/48 | Gm/48 | C/48 | Dm/48 |
[B.lead]
 A3/12 A3/12 r/12 C4/12 | A3/36 r/12 | G3/12 G3/12 r/12 A3/12 | F3/36 r/12 |
 D4/24 C4/24 | A3/36 G3/12 | F3/24 E3/24 | D3/48 |
[B.chords]
 Dm/48 | Dm/48 | C/48 | Bb/48 | Dm/48 | F/48 | C/48 | Dm/48 |`),
    // 殻の背と渦: 流れる旋律
    swirl: song(`[A.lead]
 D5/12 F5/12 A5/18 G5/6 | F5/24 D5/24 | C5/12 E5/12 G5/18 F5/6 | E5/36 r/12 |
 F5/12 A5/12 C6/18 A5/6 | G5/24 Bb5/24 | A5/12 G5/12 E5/12 G5/12 | D5/48 |
[A.counter]
 A3/48 | Bb3/48 | G3/48 | A3/48 | C4/48 | D4/48 | C#4/48 | D4/48 |
[A.chords]
 Dm/48 | Bb/48 | C/48 | Am/48 | F/48 | Gm/48 | A7/48 | Dm/48 |`),
    // 水面を割る: 息をのむ
    flip: song(`[A.lead]
 r/48 | r/24 A4/24 | D5/48 | E5/48 | F5/48 | _/48 |
[A.chords]
 D5/48 | D5/48 | Bbmaj7/48 | C/48 | Dmaj7/48 | Dmaj7/48 |`),
    // 陸: 骨の橋の行進
    land: song(`[A.lead]
 D4/18 D4/6 A4/24 | G4/12 F4/12 E4/12 F4/12 | D4/18 D4/6 C5/24 | A4/36 r/12 |
 Bb4/18 A4/6 G4/24 | F4/12 G4/12 A4/24 | G4/12 E4/12 C4/12 E4/12 | D4/36 r/12 |
[A.bass]
 D2/24 D2/24 | D2/24 A2/24 | D2/24 D2/24 | A2/24 E2/24 | G2/24 G2/24 | F2/24 F2/24 | C2/24 C2/24 | D2/36 r/12 |
[A.chords]
 Dm/48 | Dm/48 | Dm/48 | Am/48 | Gm/48 | F/48 | C/48 | Dm/48 |`),
    // 冷えこみ: まばらで遅い
    cold: song(`[A.lead]
 A5/12 r/36 | r/24 F5/12 r/12 | E5/12 r/36 | r/48 |
 D5/12 r/12 A5/12 r/12 | r/24 G5/24 | F5/24 E5/24 | D5/48 |
[A.counter]
 D3/48 | F3/48 | C3/48 | E3/48 | Bb2/48 | D3/48 | A2/48 | C#3/48 |
[A.chords]
 Dm9/48 | Dm9/48 | C/48 | C/48 | Bbmaj7/48 | Gm/48 | Asus4/48 | A/48 |`),
    // 獣たち: 跳ねる拍と応え合う声
    beast: song(`[A.lead]
 F4/12 r/6 F4/6 A4/12 C5/12 | Bb4/18 A4/6 F4/24 | G4/12 r/6 G4/6 Bb4/12 D5/12 | C5/36 r/12 |
 D5/12 C5/12 A4/12 F4/12 | G4/18 A4/6 Bb4/24 | A4/12 G4/12 E4/12 G4/12 | F4/36 r/12 |
[A.bass]
 F2/12 r/12 C3/12 r/12 | Bb1/12 r/12 F2/12 r/12 | G2/12 r/12 D3/12 r/12 | C2/12 r/12 G2/12 r/12 |
 D2/12 r/12 A2/12 r/12 | G2/12 r/12 D3/12 r/12 | C2/12 r/12 G2/12 r/12 | F2/24 F2/24 |
[A.chords]
 F/48 | Bb/48 | Gm/48 | C/48 | Dm/48 | Gm/48 | C7/48 | F/48 |`),
    // 枝の先: 小さな笛と、空の底へ
    bud: song(`[A.lead]
 A5/24 F5/12 G5/12 | A5/36 r/12 | C6/24 A5/12 G5/12 | F5/36 r/12 |
 Bb5/24 A5/12 F5/12 | G5/24 E5/24 | F5/24 E5/12 C#5/12 | D5/48 |
[A.chords]
 F/48 | Dm/48 | Am/48 | Bbmaj7/48 | Gm/48 | C/48 | A7/48 | Dm/48 |`),
    // 樹全体がともる
    win: song(`[A.lead]
 D4/6 F4/6 A4/12 D5/24 | E5/24 F#5/24 | G5/18 F#5/6 E5/12 D5/12 | F#5/48 |
 A5/24 G5/12 F#5/12 | G5/24 B5/24 | A5/24 E5/24 | D5/48 |
[A.bass]
 D2/48 | A2/48 | G2/48 | D2/48 | F#2/48 | G2/48 | A2/48 | D2/48 |
[A.chords]
 D/48 | A/48 | G/48 | D/48 | F#m/48 | G/48 | A/48 | Dadd9/48 |`),
    over: song(`[A.lead]
 A3/24 F3/24 | E3/24 D3/24 | D3/48 |
[A.chords]
 Dm/48 | A7/48 | Dm/48 |`),
  },

  plan: {
    // タイトル画面: 遠い声
    menu: { score: 'sea', vol: 0.8, form: [
      { s: 'A', slow: 1.15, lead: [['chant', 0, 0.8]], grid: [['chant', '~-------', 0.28], ['taiko', 'x.......|........', 0.5]] },
      { s: 'B', slow: 1.15, lead: [['chant', 0, 0.8]], grid: [['chant', '~-------', 0.28], ['taiko', 'x.......', 0.45]] },
    ] },
    // 第1層: 太鼓と声だけ
    sea: { score: 'sea', vol: 0.95, form: [
      { s: 'A', lead: [['chant', 0, 0.9]], grid: [['taiko', 'x.......|x.....,.', 0.8]] },
      { s: 'B', lead: [['chant', 0, 0.95]], grid: [['taiko', 'x.....x.|x...,.x.', 0.8], ['chant', '~-------', 0.25]] },
    ] },
    // 第2・3層: 木の打ち物、竪琴、笛
    swirl: { vol: 0.9, form: [
      { s: 'A', lead: [['clarinet', 0, 0.7]], grid: [['taiko', 'x...x...', 0.7], ['wood', '..x...xx', 0.6], ['harp', '1.2.3.4.', 0.5]] },
      { s: 'A', lead: [['flute', 0, 0.8]], counter: [['chant', 0, 0.55]], grid: [['taiko', 'x...x.x.', 0.7], ['wood', '..x.x.xx', 0.6], ['harp', '12343212', 0.5]] },
    ] },
    flip: { vol: 0.8, fresh: true, loop: 1, form: [
      { s: 'A', from: 0, bars: 2, lead: [['sing', 0, 0.5]], grid: [['chant', '~-------', 0.12]] },
      { s: 'A', from: 2, lead: [['sing', 0, 0.8]], grid: [['sing', '~-------', 0.25], ['chant', '~-------', 0.3], ['harp', '1.3.2.4.', 0.35]] },
    ] },
    // 陸: 太鼓が倍になり、金管が入る
    land: { vol: 0.95, form: [
      { s: 'A', lead: [['horn', 0, 0.9]], bass: [['trombone', 0, 0.55]], grid: [['taiko', 'X..xx.x.', 0.85], ['wood', '.x.x.xxx', 0.45], ['chant', '~-------', 0.3]] },
      { s: 'A', lift: true, lead: [['horn', 0, 0.8], ['sing', 12, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['taiko', 'X.xxx.xx', 0.85], ['wood', 'x.xxx.xx', 0.45], ['chant', 'x..x..x.', 0.4], ['cymbal', 'x.......|........', 0.6]] },
    ] },
    cold: { vol: 0.8, fresh: true, form: [
      { s: 'A', slow: 1.2, lead: [['celesta', 0, 0.8]], counter: [['cellos', 0, 0.45]], grid: [['taiko', 'x.......|........', 0.4]] },
      { s: 'A', slow: 1.2, lead: [['box', 0, 0.8]], counter: [['chant', 12, 0.4]], grid: [['sing', '~-------', 0.14]] },
    ] },
    beast: { vol: 0.95, form: [
      { s: 'A', lead: [['bassoon', -12, 0.9]], bass: [['pizz', 0, 0.9]], grid: [['taiko', 'x.,xx.,.', 0.8], ['wood', '..x...x.', 0.6], ['tambourine', '.x.x.x.x', 0.45]] },
      { s: 'A', lead: [['horn', 0, 0.75], ['sing', 12, 0.55]], bass: [['pizz', 0, 0.9], ['trombone', 12, 0.35]], grid: [['taiko', 'x.xxx.x,', 0.85], ['wood', 'x.x.x.xx', 0.5], ['tambourine', 'xxxxxxxx', 0.35], ['chant', '.x.x.x.x', 0.35]] },
    ] },
    bud: { score: 'bud', vol: 0.85, form: [
      { s: 'A', lead: [['flute', 0, 0.7]], grid: [['harp', '1234.3..', 0.45], ['taiko', 'x.......', 0.35]] },
      { s: 'A', lead: [['sing', 0, 0.7]], grid: [['harp', '12345432', 0.4], ['chant', '~-------', 0.22], ['taiko', 'x.......', 0.3]] },
    ] },
    win: { vol: 1, fresh: true, last: true, loop: 1, form: [
      { s: 'A', lead: [['trumpet', 0, 0.8], ['sing', 0, 0.8]], bass: [['trombone', 0, 0.6]], grid: [['taiko', 'X.xxX.x.', 0.9], ['chant', '~-------', 0.42], ['violins', '~-------', 0.3], ['cymbal', 'x.......|........', 0.8], ['harp', '12345654', 0.45]] },
      { s: 'A', slow: 1.2, lead: [['sing', 0, 0.8]], bass: [['cellos', 0, 0.5]], grid: [['chant', '~-------', 0.28], ['harp', '1.3.5.3.', 0.45], ['taiko', 'x.......', 0.4]] },
    ] },
    over: { vol: 0.8, fresh: true, last: true, form: [{ s: 'A', slow: 1.3, lead: [['chant', 0, 0.7]], grid: [['taiko', 'x.......', 0.4]] }] },
  },

  band: {
    // 低い声の合唱（「お」に近い響き）
    chant: { long: { lo: 40, hi: 69, sec: 2.6, wide: true, voices: 6, spread: 12, vib: 9, attack: 0.12, hiss: 0.02, amp: vowel(430, 820) }, seat: [-0.2, 0.62, 0.55], centre: 55 },
    // 高い声（「あ」に近い響き）
    sing: { long: { lo: 57, hi: 91, sec: 2.6, wide: true, voices: 5, spread: 10, vib: 12, attack: 0.14, hiss: 0.015, amp: vowel(720, 1150) }, seat: [0.25, 0.46, 0.6], centre: 72 },
    taiko: { drum: { sec: 1.2, noise: [0.3, 0.06, 0, 0.12], parts: [[0.15, 1, 0.9], [0.24, 0.45, 0.45], [0.37, 0.18, 0.2]] }, seat: [0, 0.68, 0.38] },
  },
  bridge: { run: 'harp', hold: [['chant', 0.22]], roll: 'timpani', swell: 'swell' },
  world: { air: ['wind'], space: 0.45 },

  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'menu' || mode === 'level') return 'menu';
    if (mode !== 'play') return null;
    const { x, y, z } = ball;
    // 反転の後の道は x が 4.5 より小さい側
    if (x >= 4.5 || (z > 40 && y < 1)) {
      if (y > 9.6 && x < 7) return 'flip';
      return y < 4.3 && x > 27 && z > 41 ? 'sea' : 'swirl';
    }
    if (z < 27.5 && y > 10) return 'flip';
    if (z < 49) return 'land';
    if (z < 65.5) return 'cold';
    return z < 81.5 ? 'beast' : 'bud';
  },
};
