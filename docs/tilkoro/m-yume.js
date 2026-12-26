// 夢の中の子守歌。すべて自作。同じ節が、場所ごとに違う楽器と速さで戻り、ゆがんでいく
// ふつうの子守歌
const uta = `
key: C
meter: 36
bpm: 92

[A.lead]
E5/12 G5/24 | E5/12 C5/24 | D5/12 F5/12 E5/12 | D5/36 |
E5/12 G5/24 | C6/12 A5/24 | G5/12 E5/12 D5/12 | C5/36 |
[A.counter]
G4/36 | A4/36 | A4/36 | B4/36 |
G4/36 | A4/36 | E4/24 F4/12 | E4/36 |
[A.bass]
C3/36 | A2/36 | D3/36 | G2/36 |
C3/36 | F2/36 | G2/36 | C3/36 |
[A.chords]
C/36 | Am/36 | Dm/36 | G7/36 |
C/36 | F/36 | C/24 G7/12 | C/36 |

[B.lead]
A5/24 G5/12 | F5/24 E5/12 | F5/12 A5/12 C6/12 | G5/36 |
A5/24 G5/12 | F5/12 D5/24 | E5/12 F5/12 D5/12 | C5/36 |
[B.counter]
C5/36 | A4/36 | A4/36 | E4/36 |
C5/36 | A4/36 | B4/36 | G4/36 |
[B.bass]
F2/36 | C3/36 | D3/36 | C3/36 |
F2/36 | D3/36 | G2/36 | C3/36 |
[B.chords]
F/36 | C/36 | Dm/36 | C/36 |
F/36 | Dm/36 | G7/36 | C/36 |
`;
// ゆがんだ子守歌。音がひとつずつ、ずれて戻る
const yugami = `
key: C
meter: 36
bpm: 92

[A.lead]
E5/12 G#5/24 | D#5/12 C5/24 | D5/12 F#5/12 E5/12 | C#5/36 |
E5/12 G5/24 | C6/12 G#5/24 | F#5/12 D#5/12 D5/12 | C5/36 |
[A.counter]
G#4/36 | G#4/36 | A#4/36 | A4/36 |
G4/36 | G#4/36 | A4/24 G#4/12 | E4/36 |
[A.bass]
C3/36 | G#2/36 | D3/36 | A2/36 |
C3/36 | F2/36 | G#2/36 | C3/36 |
[A.chords]
Caug/36 | G#/36 | D/36 | A/36 |
C/36 | Fm/36 | G#7/36 | Caug/36 |

[B.lead]
A5/24 G#5/12 | F#5/24 E5/12 | F5/12 A5/12 C#6/12 | G#5/36 |
A5/24 G5/12 | F5/12 C#5/24 | D#5/12 F5/12 D5/12 | C5/36 |
[B.bass]
F2/36 | D3/36 | C#3/36 | G#2/36 |
F2/36 | A#2/36 | B2/36 | C3/36 |
[B.chords]
F/36 | D/36 | C#/36 | G#/36 |
F/36 | A#m/36 | G7/36 | C/36 |
`;
// 階段の牢獄。同じ節を短調で、低く
const roya = `
key: Am
meter: 36
bpm: 92

[A.lead]
E4/12 G4/24 | E4/12 C4/24 | D4/12 F4/12 E4/12 | B3/36 |
E4/12 G4/24 | C5/12 A4/24 | G#4/12 E4/12 D4/12 | C4/36 |
[A.counter]
C5/36 | A4/36 | A4/36 | G#4/36 |
C5/36 | E5/36 | B4/36 | A4/36 |
[A.bass]
A2/36 | F2/36 | D3/36 | E2/36 |
A2/36 | F2/36 | E2/36 | A2/36 |
[A.chords]
Am/36 | F/36 | Dm/36 | E/36 |
Am/36 | F/36 | E7/36 | Am/36 |
`;
const win = `
key: C
meter: 36
bpm: 96

[A.lead]
C5/6 E5/6 G5/6 C6/6 E6/12 | E5/12 G5/24 | E5/12 C5/24 | D5/12 F5/12 E5/12 | [E5 G5 C6]/36 |
[A.bass]
C3/36 | C3/36 | A2/36 | G2/36 | C3/36 |
[A.chords]
C/36 | C/36 | Am/36 | G7/36 | C/36 |
`;

export default {
  score: { main: uta, yugami, roya, win },
  band: {
    harpsichord: { short: { lo: 36, hi: 96, sec: 1.4, tap: 0.08, parts: [[1, 1, 1.2], [2, 0.8, 1], [3, 0.6, 0.8], [4, 0.5, 0.6], [5, 0.4, 0.45], [6, 0.3, 0.35], [8, 0.2, 0.25]] }, seat: [0.25, 0.34, 0.35], centre: 62 },
    choir: { long: { lo: 48, hi: 84, sec: 3.5, voices: 8, spread: 16, vib: 12, attack: 0.18, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k }, seat: [0, 0.45, 0.6], centre: 67 },
  },
  plan: {
    // 子ども部屋：オルゴール
    main: { vol: 1.85, form: [
      { s: 'A', lead: [['box', 0, 0.9]], bass: [['harp', 0, 0.4]] },
      { s: 'B', lead: [['box', 0, 0.85]], bass: [['harp', 0, 0.45]], grid: [['celesta', '..x..x', 0.2]] },
      { s: 'A', lead: [['clarinet', 0, 0.6], ['box', 12, 0.3]], counter: [['bassoon', -12, 0.3]], bass: [['pizz', 0, 0.45]], grid: [['harp', '135', 0.3]] },
    ] },
    // 花の街灯の通り
    main_street: { score: 'main', speed: 1.18, vol: 1.7, form: [
      { s: 'A', lead: [['celesta', 0, 0.8]], bass: [['pizz', 0, 0.55]], grid: [['harp', '135', 0.35]] },
      { s: 'B', lead: [['clarinet', 0, 0.7]], counter: [['flute', 0, 0.3]], bass: [['pizz', 0, 0.55]], grid: [['harpsichord', '.xx', 0.25], ['triangle', 'x..', 0.2]] },
      { s: 'A', lead: [['flute', 12, 0.55], ['celesta', 0, 0.5]], counter: [['clarinet', 0, 0.3]], bass: [['bassoon', 0, 0.45, 's']], grid: [['pizz', '.xx', 0.35], ['glock', 'x..', 0.18, 12]] },
      { s: 'B', lead: [['oboe', 0, 0.6]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135', 0.4]] },
    ] },
    // 出たはずの同じ部屋：節が少しだけおかしい
    skew: { score: 'yugami', speed: 0.92, vol: 1.8, form: [
      { s: 'A', lead: [['box', 0, 0.9]], bass: [['harp', 0, 0.4]], grid: [['wood', 'x..', 0.2]] },
      { s: 'B', lead: [['celesta', 0, 0.7]], bass: [['bassoon', 0, 0.4]], grid: [['wood', 'x..', 0.2], ['harp', '321', 0.25]] },
    ] },
    // 野菜と果物の寝顔：寝息の三拍子
    face: { score: 'yugami', speed: 1.3, vol: 1.6, form: [
      { s: 'A', lead: [['bassoon', -24, 0.8]], counter: [['clarinet', 0, 0.3, 's']], bass: [['pizz', 0, 0.6]], grid: [['harpsichord', '.xx', 0.3], ['wood', 'x..', 0.25]] },
      { s: 'B', lead: [['clarinet', 0, 0.75]], bass: [['bassoon', 0, 0.5, 's']], grid: [['harpsichord', '135', 0.3], ['tambourine', '..x', 0.22]] },
      { s: 'A', lead: [['oboe', 0, 0.6], ['glock', 12, 0.25]], bass: [['pizz', 0, 0.55]], grid: [['horn', '.,,', 0.3], ['triangle', 'x..', 0.2]] },
      { s: 'B', lead: [['flute', 0, 0.6], ['harpsichord', 0, 0.45]], bass: [['cellos', 0, 0.45]], grid: [['pizz', '.xx', 0.35]] },
    ] },
    // 終わりのない階段
    prison: { score: 'roya', speed: 0.85, vol: 1.7, form: [
      { s: 'A', lead: [['cellos', -12, 0.7]], bass: [['cellos', 0, 0.35]], grid: [['box', '.x.', 0.2, 12]] },
      { s: 'A', lead: [['oboe', 0, 0.6]], counter: [['horn', -12, 0.3]], bass: [['bassoon', 0, 0.45]], grid: [['harp', '123', 0.3], ['timpani', 'o..', 0.2]] },
      { s: 'A', lead: [['choir', 0, 0.55]], bass: [['cellos', 0, 0.45]], grid: [['glock', 'x..', 0.16, 12], ['harp', '321', 0.25]] },
    ] },
    // 鎖の吊り橋：同じ短調を足早に
    chain: { score: 'roya', speed: 1.3, vol: 1.5, form: [
      { s: 'A', lead: [['clarinet', 0, 0.75, 's']], counter: [['bassoon', -12, 0.3]], bass: [['pizz', 0, 0.6]], grid: [['harpsichord', '.xx', 0.35], ['snare', ',,,', 0.15]] },
      { s: 'A', lead: [['violins', 0, 0.65]], bass: [['cellos', 0, 0.5, 's']], grid: [['harpsichord', '135', 0.3], ['triangle', '..x', 0.25]] },
    ] },
    // 目玉の気球：遅い合唱と竪琴
    balloon: { score: 'main', speed: 0.8, vol: 1.6, fresh: true, form: [
      { s: 'B', lead: [['choir', 0, 0.8]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135', 0.4, 12]] },
      { s: 'A', lead: [['violins', 0, 0.7], ['choir', 0, 0.4]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '123', 0.4], ['glock', 'x..', 0.18, 12]] },
    ] },
    // 朝の子ども部屋：はじめの節が、そのまま戻る
    morning: { score: 'main', vol: 1.5, fresh: true, form: [
      { s: 'A', lead: [['flute', 0, 0.7], ['box', 12, 0.35]], counter: [['violins', 0, 0.25]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135', 0.4]] },
      { s: 'B', lead: [['violins', 0, 0.65]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135', 0.4], ['triangle', 'x..', 0.2]] },
    ] },
    win: { vol: 1.3, fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.75], ['box', 0, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135', 0.4, 12], ['triangle', 'x..', 0.3]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'main';
    if (b.y > 19 && b.z < -5) return 'morning';
    if (b.x < -11.5 && b.z < 9.5) return 'balloon';
    if (b.vy < -6) return null;
    if (b.x < -4 && b.z < 8) return 'chain';
    if (b.x < 3.2 && b.z > 4 && b.y > 9.3) return 'prison';
    if (b.x < 14.2 && b.z > 13.5) return 'face';
    if (b.z > 13 && b.y < 12) return 'skew';
    if (b.x > 6 && b.y < 9.8) return 'main_street';
    return 'main';
  },
  sounds: {
    goal: (s, t) => [60, 64, 67, 72, 76, 79, 84, 88].forEach((n, i) => s.voice('box', 440 * 2 ** ((n - 69) / 12), t + i * 0.11, 1.8, 0.8)),
    // 落ちた窓から、天井へ
    'ding:warp': (s, t) => { [88, 84, 81, 76, 72, 69, 64].forEach((n, i) => s.voice('glass', 440 * 2 ** ((n - 69) / 12), t + i * 0.06, 0.9, 0.5)); s.breath(t, 0.9, 0.3, 2400, 300, 2, 0.05); },
    'tip:secret': (s, t) => [1319, 1661, 1976, 2637].forEach((f, i) => s.voice('box', f, t + i * 0.1, 1.2, 0.6)),
    // 寝息
    gust: (s, t) => { s.breath(t, 1.2, 0.55, 300, 1400, 1.2, 0.3); s.tone(160, t, 0.7, 0.18, 'sine', 420); },
    float: (s, t) => [523, 659, 784].forEach((f, i) => s.voice('glass', f, t + i * 0.12, 0.9, 0.3)),
    sink: (s, t) => { s.tone(520, t, 1.1, 0.14, 'sine', 180); s.voice('box', 988, t + 0.2, 1.2, 0.35); },
    ride: (s, t) => { [60, 67, 72, 76].forEach((n, i) => s.voice('harp', 440 * 2 ** ((n - 69) / 12), t + i * 0.18, 1.6, 0.6)); s.breath(t, 2, 0.2, 500, 900, 1, 0.8); },
    check: (s, t) => [1047, 1319, 1568].forEach((f, i) => s.voice('box', f, t + i * 0.1, 1, 0.5)),
    hit: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(300, t, 0.09, k * 0.3, 'triangle', 260); s.burst(t, 0.03, k * 0.18, 1800); },
    fall: (s, t) => s.tone(800, t, 1, 0.14, 'sine', 160),
  },
  world: { air: ['wind', 'crickets'], space: 0.42 },
  bridge: { run: 'box', hold: [['choir', 0.2]], roll: 'harp', swell: 'swell' },
};
