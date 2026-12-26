// シューマン「パピヨン」op.2 終曲の「おじいさんの踊り」8 小節(英語版ウィキペディアの楽譜で確認)。和声と編曲は自作
export default {
  score: {
    pap: `
key: D
meter: 36
bpm: 112

[I.lead]
r/24 A4/12 |
[I.bass]
D3/12 A2/12 r/12 |
[I.chords]
D/36 |

[A.lead]
D5/18 D5/6 D5/12 | D5/12 E5/12 F#5/12 | F#5/12 E5/12 E5/12 | E5/24 E5/12 | F#5/18 G5/6 A5/12 | A5/12 G5/12 F#5/12 | F#5/12 E5/12 E5/12 | E5/24 A4/12 |
[A.counter]
F#4/36 | F#4/24 A4/12 | G4/36 | C#4/36 | A4/36 | D5/24 A4/12 | G4/36 | C#4/36 |
[A.bass]
D3/12 r/24 | D3/12 r/24 | A2/12 r/24 | A2/12 r/24 | D3/12 r/24 | D3/12 r/24 | A2/12 r/24 | A2/12 E3/12 A2/12 |
[A.chords]
D/36 | D/36 | A7/36 | A7/36 | D/36 | D/36 | A7/36 | A7/36 |

[E.lead]
D5/36 | D5/36 |
[E.bass]
D3/36 | D3/36 |
[E.chords]
D/36 | D/36 |

[K.lead]
A5/12 A5/12 A5/12 | A5/12 A5/12 A5/12 |
[K.bass]
D3/36 | D3/36 |
[K.chords]
D/36 | D/36 |
`,
  },
  plan: {
    // 朝の大広間: フルート
    hall: { score: 'pap', vol: 1.5, form: [
      { s: 'I', lead: [['flute', 0, .6]], bass: [['pizz', 0, .4]], grid: [['harp', '1.3.5.', .25]] },
      { s: 'A', lead: [['flute', 0, .65]], bass: [['cellos', 0, .4]], grid: [['harp', '135.3.', .35]] },
    ] },
    // 引き出しと結晶: チェレスタと指ではじく低音
    stone: { score: 'pap', speed: 1.08, vol: 1.5, form: [
      { s: 'A', lead: [['celesta', 0, .65]], bass: [['pizz', 0, .5]], grid: [['harp', '1.5.3.5.', .3], ['triangle', 'x.....', .2]] },
    ] },
    // 星の部屋: ホルンと鉄琴
    star: { score: 'pap', speed: .92, vol: 1.45, form: [
      { s: 'A', lead: [['horn', -12, .6]], counter: [['glock', 12, .12]], bass: [['cellos', 0, .4]], grid: [['harp', '135853', .35]] },
    ] },
    // 昼の修復室: オーボエとクラリネット
    mend: { score: 'pap', speed: 1.12, vol: 1.9, form: [
      { s: 'A', lead: [['oboe', 0, .55]], counter: [['clarinet', 0, .3]], bass: [['bassoon', 0, .4]], grid: [['wood', 'o..o..', .2], ['harp', '1.3.5.', .25]] },
    ] },
    // 夕焼けの草原: 弦がそろう
    dusk: { score: 'pap', speed: 1, vol: 1.45, form: [
      { s: 'A', lead: [['violins', 0, .65]], counter: [['horn', 0, .35]], bass: [['cellos', 0, .5]], grid: [['harp', '135853', .4], ['swell', 'o.....', .18]] },
    ] },
    // 夜の収蔵庫: チェロがひとりで、遅く
    night: { score: 'pap', speed: .72, vol: 1.5, form: [
      { s: 'A', lead: [['cellos', -24, .7]], grid: [['harp', '1...5...', .3]] },
      { s: 'A', lead: [['clarinet', 0, .5]], counter: [['violins', 0, .22]], bass: [['cellos', 0, .35]], grid: [['harp', '1.3.5.', .3]] },
    ] },
    win: { score: 'pap', speed: .92, fresh: true, last: true, form: [
      { s: 'A', lead: [['violins', 0, .7], ['box', 12, .3]], counter: [['horn', 0, .45]], bass: [['cellos', 0, .55]], grid: [['harp', '135853', .5], ['swell', 'o.....', .25]] },
      { s: 'E', lead: [['violins', 0, .7], ['celesta', 0, .4]], bass: [['cellos', 0, .55]], grid: [['harp', '135853', .4]] },
      // 終曲の時計の 6 時
      { s: 'K', lead: [['glock', 0, .4]], bass: [['cellos', 0, .3]] },
    ] },
  },
  world: { air: ['wind'], space: .55 },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (!ball) return 'hall';
    const { x, y, z } = ball;
    if (y > 8.6 || (z < -34 && x < -22.5)) return 'night';
    if (z < -18.4) return 'dusk';
    if (x < -14.5 && z < -10) return 'mend';
    if (z < .8) return 'star';
    return x < 8 ? 'stone' : 'hall';
  },
};
