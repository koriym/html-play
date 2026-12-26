// 歩く石の湖の曲。J.S.バッハ「ゴルトベルク変奏曲」アリア(BWV988)を、時刻に合わせて楽器と速さを変えて鳴らす。
// 旋律は記憶で書いたもので未照合。低音の下降(ソ・ファ♯・ミ・レ…)を土台にした。
export default {
  score: {
    main: `
key: G
meter: 36
bpm: 52

[A.lead]
G5/12 G5/12 A5/9 B5/3 | A5/12 F#5/12 D5/12 | E5/18 F#5/6 G5/12 | F#5/24 D5/12 |
D5/12 D6/12 C6/6 B5/6 | A5/12 G5/12 F#5/6 G5/6 | A5/12 F#5/12 D5/12 | B5/36 |
[A.bass]
G3/36 | F#3/36 | E3/36 | D3/36 |
B2/36 | C3/36 | D3/36 | G2/36 |
[A.chords]
G/36 | D/36 | Em/36 | D/36 |
Bm/36 | C/36 | D7/36 | G/36 |

[B.lead]
B5/12 D6/12 G5/6 A5/6 | B5/18 A5/6 G5/12 | C6/12 B5/6 A5/6 G5/12 | F#5/18 E5/6 D5/12 |
G5/12 F#5/6 E5/6 B5/12 | A5/18 G5/6 F#5/12 | G5/6 F#5/6 E5/6 D5/6 C#5/12 | D5/36 |
[B.bass]
G3/36 | F#3/36 | E3/36 | A3/36 |
F#3/36 | G3/36 | A2/36 | D3/36 |
[B.chords]
G/36 | D/36 | Em/36 | A7/36 |
D/36 | G/36 | A7/36 | D/36 |

[C.lead]
F#5/12 B5/18 C#6/6 | D6/12 C6/6 B5/6 A5/12 | G5/12 C6/12 E6/12 | D6/24 B5/12 |
C6/12 A5/6 B5/6 C6/6 A5/6 | B5/12 G5/12 D5/12 | E5/12 C6/12 F#5/12 | G5/36 |
[C.bass]
D3/36 | B2/36 | C3/36 | G3/36 |
A2/36 | B2/36 | C3/18 D3/18 | G2/36 |
[C.chords]
D/36 | Bm7/36 | C/36 | G/36 |
Am7/36 | Bm7/36 | C/18 D7/18 | G/36 |
`,
  },
  plan: {
    // 夕焼けの砂丘：ハープとオーボエだけ。風の間を空ける
    main: { vol: 1.8, loop: 1, form: [
      { s: 'A', bass: [['cellos', 0, 0.35]], lead: [['oboe', -12, 0.6]], grid: [['harp', 'o.x.f.', 0.4]] },
      { s: 'B', bass: [['cellos', 0, 0.35]], lead: [['harp', 0, 0.55]], grid: [['cellos', 'o-----', 0.3]] },
    ] },
    // 鉱物の丘：笛と弦のはずみ
    hills: { score: 'main', vol: 1.7, speed: 1.15, form: [
      { s: 'B', bass: [['cellos', 0, 0.35]], lead: [['flute', 0, 0.55]], grid: [['pizz', 'o.f.f.', 0.5], ['triangle', '....x.', 0.2]] },
      { s: 'C', bass: [['cellos', 0, 0.35]], lead: [['clarinet', -12, 0.65]], grid: [['pizz', 'o.f.f.', 0.5], ['harp', '1.3.5.', 0.3]] },
      { s: 'A', bass: [['cellos', 0, 0.35]], lead: [['flute', 0, 0.45], ['oboe', -12, 0.35]], grid: [['harp', '123432', 0.35]] },
    ] },
    // 塩の平原：爪弾きと木の音
    salt: { score: 'main', vol: 1.8, speed: 1.2, form: [
      { s: 'C', bass: [['cellos', 0, 0.35]], lead: [['celesta', 0, 0.55]], grid: [['pizz', 'o.x.f.', 0.5], ['wood', '..x.x.', 0.2]] },
      { s: 'A', bass: [['cellos', 0, 0.35]], lead: [['oboe', -12, 0.5]], grid: [['pizz', 'o.x.f.', 0.5], ['harp', '.3.5.3', 0.25]] },
    ] },
    // 満天の星：ゆっくり、オルゴールと水のような和音
    night: { score: 'main', vol: 2.1, speed: 0.82, form: [
      { s: 'A', bass: [['cellos', 0, 0.35]], lead: [['box', 0, 0.65]], grid: [['pad', 'x-----', 0.3]] },
      { s: 'C', bass: [['cellos', 0, 0.35]], lead: [['celesta', 0, 0.5]], grid: [['pad', 'o-----', 0.3], ['harp', '1..3..', 0.3]] },
      { s: 'B', bass: [['cellos', 0, 0.35]], lead: [['glass', 0, 0.7]], grid: [['pad', 'x-----', 0.3], ['glock', '....5.', 0.15, 12]] },
    ] },
    // 夜明けの氷と大石：低い弦とホルン、太鼓がふくらむ
    dawn: { score: 'main', vol: 1.5, form: [
      { s: 'B', bass: [['cellos', 0, 0.35]], lead: [['cellos', -24, 0.75]], grid: [['pad', 'o-----', 0.35], ['timpani', 'o.....', 0.3]] },
      { s: 'C', bass: [['cellos', 0, 0.35]], lead: [['horn', -12, 0.65]], grid: [['harp', '123432', 0.35], ['timpani', 'o.....', 0.35]], grow: 1.2 },
      { s: 'A', bass: [['cellos', 0, 0.35]], lead: [['horn', -12, 0.55], ['violins', 0, 0.45]], grid: [['timpani', 'o..f..', 0.35], ['harp', '123432', 0.35]] },
    ] },
    // 朝の線の絵：弦と鐘
    morning: { score: 'main', vol: 1.5, form: [
      { s: 'A', bass: [['cellos', 0, 0.35]], lead: [['violins', 0, 0.6], ['flute', 0, 0.3]], grid: [['harp', '123432', 0.4]] },
      { s: 'C', bass: [['cellos', 0, 0.35]], lead: [['violins', 0, 0.55], ['glock', 0, 0.2]], grid: [['harp', '123432', 0.4], ['pad', 'x-----', 0.2]] },
    ] },
    win: { score: 'main', fresh: true, last: true, vol: 1.3, form: [
      { s: 'C', bass: [['cellos', 0, 0.35]], lead: [['box', 0, 0.5], ['violins', 0, 0.5]], grid: [['harp', '123432', 0.35], ['horn', 'x-----', 0.3]] },
    ] },
    over: { score: 'main', fresh: true, last: true, vol: 1.7, form: [
      { s: 'A', bass: [['cellos', 0, 0.35]], lead: [['box', 0, 0.55]], grid: [['pad', 'x-----', 0.3]] },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    const { x } = ball;
    return x < 24 ? 'main' : x < 63 ? 'hills' : x < 80 ? 'salt' : x < 111 ? 'night' : x < 141 ? 'dawn' : 'morning';
  },
  band: {
    glass: { long: { lo: 48, hi: 96, sec: 4, voices: 3, spread: 6, vib: 5, attack: 0.16, amp: (k) => [0, 1, 0.08, 0.16, 0, 0.05][k] || 0 }, seat: [-0.2, 0.45, 0.65], centre: 74 },
    pad: { long: { lo: 36, hi: 84, sec: 4, voices: 6, spread: 20, vib: 3, attack: 0.5, amp: (k, f) => 1 / k / (1 + (f / 1800) ** 2) }, seat: [0, 0.35, 0.55], centre: 55 },
  },
  world: { air: ['wind'], space: 0.45 },
  sounds: {
    // 乾いた地面は短く、硬い音
    hit: (s, t, v) => { const g = Math.min(v / 9, 1); s.burst(t, 0.08, g * 0.3, 2200); s.tone(150, t, 0.1, g * 0.3, 'sine', 70); },
    hop: (s, t) => { s.tone(420, t, 0.16, 0.14, 'sine', 820); s.burst(t, 0.1, 0.25, 1600); },
    splash: (s, t) => { s.burst(t, 0.6, 0.5, 1400); s.tone(300, t, 0.3, 0.2, 'sine', 80); },
    fall: (s, t) => { s.tone(880, t, 0.8, 0.2, 'sine', 160); },
    crumble: (s, t) => { s.burst(t, 0.3, 0.45, 3400); [1500, 1100, 760].forEach((f, i) => s.tone(f, t + i * 0.05, 0.07, 0.12, 'triangle', f * 0.7)); },
    float: (s, t) => { s.burst(t, 1.4, 0.4, 900); s.tone(220, t, 1.3, 0.14, 'sine', 560); },
    // 氷の板が割れて動き、石がうなる
    ride: (s, t) => { s.burst(t, 0.25, 0.4, 4200); s.burst(t + 0.1, 1.2, 0.3, 260); s.tone(70, t, 1.2, 0.2, 'sine', 55); [988, 1319].forEach((f, i) => s.voice('glass', f, t + 0.2 + i * 0.12, 0.9, 0.4)); },
    check: (s, t) => [784, 988, 1175, 1568].forEach((f, i) => s.voice('glass', f, t + i * 0.09, 0.9, 0.8)),
    tick: (s, t) => s.voice('box', 1397, t, 0.25, 0.7),
    goal: (s, t) => [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => s.voice('box', f, t + i * 0.09, 1.4, 0.9)),
    timeup: (s, t) => [587, 494, 392, 294].forEach((f, i) => s.voice('glass', f, t + i * 0.22, 1, 0.9)),
  },
};
