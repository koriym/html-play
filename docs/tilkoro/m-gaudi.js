// 逆さまのガウディの曲。すべて自作。同じ節(鎖の動機)が、鏡の手前では短調、抜けると長調で立ち上がる
const kobo = `
key: Dm
meter: 48
bpm: 72

[A.lead]
D5/24 A4/12 F4/12 | G4/12 A4/12 D4/24 | F4/12 G4/12 A4/12 C5/12 | A4/48 |
D5/24 C5/12 A4/12 | Bb4/12 A4/12 G4/24 | F4/12 E4/12 D4/12 E4/12 | D4/48 |
[A.counter]
A3/48 | Bb3/48 | C4/48 | C#4/48 |
D4/48 | D4/48 | A3/24 G3/24 | A3/48 |
[A.bass]
D3/24 A2/24 | Bb2/24 G2/24 | F2/24 C3/24 | A2/24 E2/24 |
D3/24 A2/24 | G2/24 D3/24 | A2/48 | D2/48 |
[A.chords]
Dm/48 | Gm/48 | F/48 | A/48 |
Dm/48 | Gm/48 | Asus4/24 A/24 | Dm/48 |
`;
const omori = `
key: Dm
meter: 48
bpm: 92

[A.lead]
D4/12 F4/6 A4/6 D5/12 A4/12 | G4/12 Bb4/6 D5/6 G4/24 | C4/12 E4/6 G4/6 C5/12 G4/12 | A4/12 C#5/6 E5/6 A4/24 |
F4/6 G4/6 A4/12 D5/12 F5/12 | E5/12 D5/6 Bb4/6 G4/24 | A4/12 F4/12 E4/12 C#4/12 | D4/36 r/12 |
[A.counter]
F4/24 r/24 | D4/24 r/24 | E4/24 r/24 | C#4/24 r/24 |
A3/48 | Bb3/48 | A3/48 | F3/36 r/12 |
[A.bass]
D2/12 r/12 A2/12 r/12 | G2/12 r/12 D3/12 r/12 | C3/12 r/12 G2/12 r/12 | A2/12 r/12 E2/12 r/12 |
D3/12 r/12 A2/12 r/12 | G2/12 r/12 Bb2/12 r/12 | A2/12 r/12 A2/12 r/12 | D2/24 r/24 |
[A.chords]
Dm/48 | Gm/48 | C/48 | A/48 |
Dm/48 | Gm/48 | A7/48 | Dm/48 |
`;
const tou = `
key: D
meter: 48
bpm: 80

[A.lead]
D5/24 A4/12 F#4/12 | G4/12 A4/12 D5/24 | F#5/12 E5/12 D5/12 A4/12 | B4/48 |
D5/24 E5/12 F#5/12 | G5/24 F#5/12 E5/12 | F#5/12 D5/12 E5/12 C#5/12 | D5/48 |
[A.counter]
F#4/48 | D4/48 | A4/48 | G4/48 |
F#4/48 | B4/48 | A4/24 G4/24 | F#4/48 |
[A.bass]
D2/24 D3/24 | G2/24 B2/24 | D3/24 F#2/24 | G2/24 D3/24 |
B2/24 F#2/24 | G2/24 E2/24 | A2/24 A2/24 | D2/48 |
[A.chords]
D/48 | G/48 | D/48 | G/48 |
Bm/48 | Em7/48 | D/24 A7/24 | D/48 |

[B.lead]
A5/36 F#5/12 | G5/24 B5/24 | A5/12 G5/12 F#5/12 D5/12 | E5/48 |
F#5/36 D5/12 | E5/24 G5/24 | F#5/12 E5/12 D5/12 C#5/12 | D5/48 |
[B.counter]
D5/48 | D5/48 | D5/48 | C#5/48 |
B4/48 | B4/48 | A4/48 | F#4/48 |
[B.bass]
D3/48 | G2/48 | B2/48 | A2/48 |
B2/48 | E2/48 | A2/48 | D2/48 |
[B.chords]
D/48 | G/48 | Bm/48 | A/48 |
Bm/48 | Em/48 | A7/48 | D/48 |
`;
const hone = `
key: G
meter: 48
bpm: 96

[A.lead]
B4/12 D5/12 G5/18 F#5/6 | E5/12 C5/12 G4/24 | A4/12 C5/12 F5/18 E5/6 | D5/48 |
B4/6 C5/6 D5/12 G5/12 B5/12 | A5/12 G5/12 E5/24 | F5/12 C5/12 D5/12 E5/6 F#5/6 | G5/48 |
[A.counter]
D4/48 | E4/48 | F4/48 | G4/48 |
G4/48 | G4/48 | A4/48 | B4/48 |
[A.bass]
G2/24 D3/24 | C3/24 G2/24 | F2/24 C3/24 | G2/24 D3/24 |
E3/24 B2/24 | C3/24 G2/24 | F2/24 D3/24 | G2/48 |
[A.chords]
G/48 | C/48 | F/48 | G/48 |
Em/48 | C/48 | Fmaj7/24 D/24 | G/48 |
`;
const kai = `
key: D
meter: 36
bpm: 138

[A.lead]
D5/12 F#5/12 A5/12 | B5/24 A5/12 | G5/12 E5/12 G5/12 | F#5/36 |
E5/12 G5/12 B5/12 | C#6/24 B5/12 | A5/12 F#5/12 E5/12 | D5/36 |
F#5/12 A5/12 D6/12 | C#6/24 B5/12 | B5/12 G5/12 D5/12 | E5/36 |
G5/12 B5/12 D6/12 | A5/24 F#5/12 | E5/12 F#5/12 C#5/12 | D5/36 |
[A.bass]
D3/36 | B2/36 | E3/36 | D3/36 |
E2/36 | A2/36 | F#2/36 | B2/36 |
D3/36 | A2/36 | G2/36 | A2/36 |
G2/36 | D3/36 | A2/36 | D2/36 |
[A.chords]
D/36 | G/36 | Em/36 | D/36 |
Em/36 | A7/36 | D/24 A/12 | D/36 |
D/36 | A/36 | G/36 | A/36 |
G/36 | D/36 | A7/36 | D/36 |
`;
const sora = `
key: D
meter: 48
bpm: 100

[A.lead]
D5/36 A5/12 | B5/24 F#5/24 | G5/12 A5/12 B5/12 D6/12 | A5/48 |
F#5/36 A5/12 | B5/24 D6/24 | C#6/12 B5/12 A5/12 C#6/12 | D6/48 |
[A.counter]
A4/48 | D5/48 | D5/48 | E5/48 |
D5/48 | D5/48 | E5/48 | F#5/48 |
[A.bass]
D2/24 A2/24 | B2/24 D3/24 | G2/24 B2/24 | A2/24 E3/24 |
D3/24 A2/24 | G2/24 D3/24 | A2/24 E2/24 | D2/48 |
[A.chords]
D/48 | Bm/48 | G/48 | A/48 |
D/48 | G/48 | A7/48 | D/48 |
`;
const win = `
key: D
meter: 48
bpm: 96

[A.lead]
D5/6 F#5/6 A5/6 D6/6 A5/24 | B5/12 A5/12 F#5/24 | G5/12 B5/12 A5/12 C#6/12 | D6/48 | [F#5 A5 D6]/48 |
[A.bass]
D2/48 | B2/48 | A2/48 | D3/48 | D2/48 |
[A.chords]
D/48 | Bm/48 | G/24 A/24 | D/48 | D/48 |
`;
const over = `
key: Dm
meter: 48
bpm: 60

[A.lead]
A4/24 F4/24 | G4/24 E4/24 | F4/12 E4/12 C#4/24 | D4/48 |
[A.bass]
D3/48 | G2/48 | A2/48 | D2/48 |
[A.chords]
Dm/48 | Gm/48 | A/48 | Dm/48 |
`;

export default {
  score: { kobo, omori, tou, hone, kai, sora, win, over },
  band: {
    kusari: { short: { lo: 60, hi: 108, sec: 1.6, tap: 0.3, parts: [[1, 0.8, 1.2], [2.76, 0.45, 0.6], [5.4, 0.2, 0.3], [8.9, 0.1, 0.15]] }, seat: [0.35, 0.28, 0.55], centre: 82 },
    choir: { long: { lo: 48, hi: 84, sec: 4, voices: 8, spread: 16, vib: 12, attack: 0.25, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k }, seat: [0, 0.4, 0.65], centre: 67 },
  },
  plan: {
    // 工房: 低い弦の上で、鎖が鳴る
    kobo: { vol: 1.8, form: [
      { s: 'A', lead: [['clarinet', 0, 0.7]], bass: [['cellos', 0, 0.4]], grid: [['kusari', '1...3...', 0.3, 12]] },
      { s: 'A', lead: [['bassoon', -12, 0.6], ['celesta', 12, 0.35]], counter: [['violins', 0, 0.3]], bass: [['pizz', 0, 0.6]], grid: [['kusari', '1..3..5.', 0.28, 12], ['wood', '....x...', 0.25]] },
    ] },
    // 砂袋: 振り子の刻み
    omori: { vol: 1.8, form: [
      { s: 'A', lead: [['clarinet', 0, 0.75, 's']], bass: [['pizz', 0, 0.7]], grid: [['wood', 'x...,...', 0.45], ['kusari', '..1...5.', 0.22, 12]] },
      { s: 'A', lead: [['oboe', 0, 0.55], ['pizz', 0, 0.4]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.45, 's']], grid: [['wood', 'x.,.x.,.', 0.4], ['timpani', 'o.......', 0.3, -12]] },
    ] },
    // 塔の森: 鎖の動機が長調で立つ
    tou: { vol: 1.25, loop: 1, form: [
      { s: 'A', lead: [['violins', 0, 0.8], ['horn', -12, 0.5]], counter: [['choir', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.35, 12], ['cymbal', 'x.......', 0.18], ['timpani', 'o...f...', 0.3, -12]] },
      { s: 'B', lead: [['trumpet', -12, 0.55], ['violins', 0, 0.6]], counter: [['choir', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.35, 12], ['glock', 'x...x...', 0.18, 12]] },
      { s: 'A', lead: [['flute', 0, 0.6], ['celesta', 0, 0.35]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.3.', 0.35, 12]] },
    ] },
    // 骨の部屋と水路
    hone: { vol: 1.8, form: [
      { s: 'A', lead: [['flute', 0, 0.75]], bass: [['pizz', 0, 0.65]], grid: [['harp', '12343212', 0.38, 12], ['triangle', '......x.', 0.3]] },
      { s: 'A', lead: [['oboe', 0, 0.6], ['box', 12, 0.3]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.5.3.5.', 0.35, 12], ['tambourine', '..x...x.', 0.22]] },
    ] },
    // 貝の階段: 回るワルツ
    kai: { vol: 1.8, form: [
      { s: 'A', lead: [['celesta', 0, 0.75], ['flute', 0, 0.3]], bass: [['pizz', 0, 0.7]], grid: [['harp', '.33', 0.35, 12], ['triangle', 'x..', 0.25]] },
    ] },
    // 光の吹き抜けと色ガラス
    sora: { vol: 1.15, form: [
      { s: 'A', lead: [['violins', 0, 0.75], ['trumpet', -12, 0.45]], counter: [['choir', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.4, 12], ['glock', 'x.x.x.x.', 0.16, 12], ['timpani', 'o...o...', 0.3, -12], ['cymbal', 'x.......', 0.2]] },
    ] },
    win: { vol: 1.1, fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.75], ['glock', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.45, 12], ['timpani', 'o...o...', 0.35, -12], ['cymbal', 'x.......', 0.25]] }] },
    over: { vol: 1.4, fresh: true, last: true, form: [{ s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['cellos', 0, 0.45]], grid: [['kusari', '1...', 0.3, 12]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'kobo';
    if (b.vy < -6) return null;
    if (b.y > 14.5) return b.z > 11 && b.x < 15 ? 'kobo' : 'omori';
    if (b.x < 2.5 && b.z > 18 && b.y > 7.4) return 'sora';
    if (b.y > 8.6) return b.x > 18 ? 'omori' : 'tou';
    if (b.z > 24.6 && b.x < 3.6) return 'kai';
    if (b.z > 24.6 && b.x < 11.6) return 'hone';
    return 'tou';
  },
  sounds: {
    check: (s, t) => [587, 740, 880, 1175].forEach((f, i) => { s.tone(f, t + i * 0.07, 0.8, 0.1, 'sine'); s.tone(f * 2.76, t + i * 0.07, 0.25, 0.03, 'sine'); }),
    bump: (s, t) => { s.tone(330, t, 0.16, 0.26, 'triangle', 660); s.burst(t, 0.03, 0.2, 1800); },
    'hit:table': (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(170, t, 0.11, k * 0.35, 'sine', 90); s.burst(t, 0.04, k * 0.2, 900); },
    'hit:cloud': (s, t, v) => { const k = Math.min(v / 9, 1); [1568, 2349].forEach((f) => s.tone(f, t, 0.35, k * 0.12, 'sine')); },
    ride: (s, t) => [0, 0.09, 0.18, 0.3].forEach((d, i) => s.tone(1900 - i * 210, t + d, 0.08, 0.1, 'square', 700)),
    float: (s, t) => [740, 880, 1175, 1480, 1760].forEach((f, i) => s.tone(f, t + i * 0.06, 1, 0.05, 'sine')),
    goal: (s, t) => { [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => s.voice('glass', 440 * 2 ** ((n - 69) / 12), t + i * 0.07, 1.6, 0.8)); },
  },
  world: { air: ['wind'], space: 0.45 },
};
