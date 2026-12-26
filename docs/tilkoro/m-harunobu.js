// 雪の縁側から橋のたもとまでの曲。伝承「江戸子守唄（ねんねんころりよ）」。
// 旋律は記憶で書き、楽譜と照合していない。編曲は自作
const lull = `
key: Am
meter: 48
bpm: 66

[A.lead]
B4/12 C5/12 B4/12 A4/12 | B4/24 r/12 A4/12 | A4/12 B4/12 A4/12 F4/12 | E4/36 r/12 |
E4/12 F4/12 A4/12 B4/12 | C5/24 B4/12 A4/12 | B4/12 A4/12 F4/12 A4/6 F4/6 | E4/48 |
[A.bass]
A2/48 | E2/24 E3/24 | D3/24 F2/24 | E2/48 | A2/48 | F2/24 A2/24 | D3/24 F2/24 | E2/48 |
[A.chords]
Am/48 | Em/48 | Dm/48 | Em/48 | Am/48 | F/48 | Dm/48 | Em/48 |

[B.lead]
B4/12 B4/12 C5/12 E5/12 | F5/24 E5/12 C5/12 | B4/12 C5/12 B4/12 A4/6 F4/6 | E4/36 r/12 |
A4/12 B4/12 C5/12 E5/12 | C5/24 B4/12 A4/12 | B4/12 A4/12 F4/12 A4/6 F4/6 | E4/48 |
[B.bass]
E2/48 | F2/48 | D3/24 F2/24 | E2/48 | A2/48 | A2/24 F2/24 | D3/24 F2/24 | A1/48 |
[B.chords]
Em/48 | F/48 | Dm/48 | Em/48 | Am/48 | F/48 | Dm/48 | Am/48 |

[W.lead]
A4/12 B4/12 C5/12 E5/12 | F5/12 E5/12 C5/12 B4/12 | [A4 E5]/48 |
[W.bass]
A2/48 | F2/48 | A1/48 |
[W.chords]
Am/48 | F/48 | Am/48 |
`;

export default {
  score: { main: lull, ume: lull, kawa: lull, tsuki: lull, hashi: lull, win: lull, over: lull },
  band: {
    koto: { short: { lo: 36, hi: 96, sec: 2.4, tap: 0.12, parts: [[1, 1, 1.8], [2, 0.7, 1.1], [3, 0.5, 0.75], [4, 0.33, 0.5], [5, 0.22, 0.35], [7, 0.1, 0.2]] }, seat: [-0.25, 0.45, 0.5], centre: 67 },
    shakuhachi: { long: { lo: 55, hi: 91, sec: 4, voices: 1, spread: 0, vib: 18, attack: 0.12, hiss: 0.1, amp: (k) => [0, 1, 0.24, 0.11, 0.05, 0.03][k] || 0 }, seat: [0.2, 0.45, 0.65], centre: 71 },
    pad: { long: { lo: 40, hi: 84, sec: 4, voices: 6, spread: 16, vib: 3, attack: 0.7, amp: (k, f) => 1 / k / (1 + (f / 1300) ** 2) }, seat: [0, 0.3, 0.6], centre: 62 },
  },
  plan: {
    // 縁側の雪の朝: 琴ひとり → 尺八が歌う
    main: { vol: 2, form: [
      { s: 'A', lead: [['koto', 0, 0.8]], bass: [['koto', 0, 0.35]] },
      { s: 'A', lead: [['shakuhachi', 0, 0.7]], grid: [['koto', '1...3...5...3...', 0.3]] },
      { s: 'B', lead: [['koto', 12, 0.6]], bass: [['cellos', 0, 0.3]], grid: [['pad', 'x---', 0.25]] },
    ] },
    // 梅の夜: フルートと琴の分散
    ume: { vol: 1.9, form: [
      { s: 'A', lead: [['flute', 12, 0.55]], bass: [['pizz', 0, 0.4]], grid: [['koto', '1.3.5.3.', 0.32]] },
      { s: 'B', loud: 1.15, lead: [['flute', 12, 0.5], ['koto', 0, 0.45]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135135', 0.22]] },
    ] },
    // 川と蛍: チェレスタ、ゆれる低音
    kawa: { vol: 2, form: [
      { s: 'A', lead: [['celesta', 12, 0.55]], bass: [['cellos', 0, 0.3]], grid: [['harp', '1..3..5..3..', 0.3]] },
      { s: 'A', lead: [['clarinet', -12, 0.55]], grid: [['pad', 'x---', 0.25], ['glock', '....|...5|....|....', 0.14, 12]] },
      { s: 'B', loud: 0.85, lead: [['celesta', 0, 0.5]], bass: [['cellos', 0, 0.28]], grid: [['harp', '123456545', 0.25]] },
    ] },
    // 秋の月: 尺八と琴。間を広く
    tsuki: { vol: 2, form: [
      { s: 'B', lead: [['shakuhachi', 0, 0.75]], bass: [['cellos', 0, 0.28]], grid: [['koto', '..1.|....|..5.|....', 0.4]] },
      { s: 'A', lead: [['koto', 0, 0.75]], bass: [['cellos', 0, 0.35]], grid: [['pad', 'x---', 0.22]] },
    ] },
    // 橋のたもと: 弦がそっと支える
    hashi: { vol: 1.8, form: [
      { s: 'A', lead: [['violins', 0, 0.45], ['koto', 0, 0.5]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.3.', 0.28, 12], ['pad', 'x---', 0.2]] },
      { s: 'B', loud: 1.1, lead: [['flute', 12, 0.45], ['shakuhachi', 0, 0.5]], bass: [['cellos', 0, 0.45]], grid: [['koto', '135135', 0.3], ['glock', 'x...', 0.14, 12]] },
    ] },
    win: { vol: 1.6, fresh: true, last: true, form: [{ s: 'W', lead: [['koto', 0, 0.7], ['flute', 12, 0.4]], bass: [['cellos', 0, 0.5]], grid: [['harp', '123456', 0.35, 12], ['glock', 'x...', 0.18, 12]] }] },
    over: { vol: 1.5, fresh: true, last: true, form: [{ s: 'A', bars: 4, lead: [['shakuhachi', 0, 0.7]], bass: [['cellos', 0, 0.4]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'main';
    if (b.vy < -6) return null;
    if (b.x < 29) return 'main';
    if (b.x < 69) return 'ume';
    if (b.x < 98) return 'kawa';
    if (b.x < 122) return 'tsuki';
    return 'hashi';
  },
  sounds: {
    goal: (s, t) => [57, 64, 69, 71, 72, 76, 81].forEach((n, i) => s.voice('koto', 440 * 2 ** ((n - 69) / 12), t + i * 0.12, 2, 0.7)),
    check: (s, t) => { s.voice('koto', 659, t, 1.4, 0.55); s.voice('koto', 988, t + 0.18, 1.4, 0.55); },
    spring: (s, t) => { s.burst(t, 0.12, 0.35, 900); s.burst(t + 0.05, 0.8, 0.18, 500); [64, 69, 71, 76].forEach((n, i) => s.voice('koto', 440 * 2 ** ((n - 69) / 12), t + 0.05 + i * 0.07, 1.2, 0.55)); },
    hit: (s, t, v) => s.tone(294, t, 0.1, Math.min(v / 9, 1) * 0.25, 'triangle', 260),
    fall: (s, t) => s.tone(494, t, 0.8, 0.13, 'sine', 165),
    splash: (s, t) => { s.burst(t, 0.5, 0.35, 1200); s.tone(150, t, 0.35, 0.16, 'sine', 60); },
  },
  world: { air: ['wind'], space: 0.45 },
  bridge: { run: 'koto', hold: [['pad', 0.22]] },
};
