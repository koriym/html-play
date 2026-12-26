// 遺跡の冒険の曲。旋律も編曲もすべて自作。場所ごとに楽器と調子を替え、朝は同じ主題をニ長調で鳴らす
const main = `
key: Dm
meter: 48
bpm: 88

[A.lead]
D5/12 A4/12 C5/24 | D5/6 E5/6 F5/12 E5/24 | G5/12 F5/12 E5/12 C5/12 | D5/48 |
A4/12 D5/12 F5/24 | E5/12 D5/12 B4/24 | C5/12 E5/12 D5/12 B4/12 | A4/48 |
[A.counter]
F4/48 | A4/48 | G4/48 | F4/48 |
F4/48 | G4/48 | E4/48 | E4/48 |
[A.bass]
D3/24 A2/24 | D3/24 A2/24 | C3/24 G2/24 | D3/24 A2/24 |
D3/24 A2/24 | G2/24 D3/24 | C3/24 G2/24 | A2/24 E3/24 |
[A.chords]
Dm/48 | Dm/48 | C/48 | Dm/48 |
Dm/48 | G/48 | C/48 | Am/48 |

[B.lead]
F5/24 G5/12 A5/12 | G5/36 E5/12 | F5/12 E5/12 D5/12 C5/12 | E5/48 |
F5/24 A5/12 C6/12 | B5/24 G5/24 | A5/12 G5/12 E5/12 C#5/12 | D5/48 |
[B.counter]
A4/48 | B4/48 | A4/48 | G4/48 |
C5/48 | D5/48 | E5/24 A4/24 | F4/48 |
[B.bass]
F2/24 C3/24 | G2/24 D3/24 | D3/24 A2/24 | C3/24 G2/24 |
F2/24 C3/24 | G2/24 D3/24 | A2/24 E3/24 | D3/48 |
[B.chords]
F/48 | G/48 | Dm/48 | C/48 |
F/48 | G/48 | A/48 | Dm/48 |
`;
// 歯車の部屋。刻む節
const gear = `
key: Am
meter: 48
bpm: 104

[A.lead]
A4/6 E5/6 A4/6 C5/6 E5/12 D5/12 | B4/6 D5/6 B4/6 G4/6 D5/24 | A4/6 E5/6 A4/6 C5/6 E5/12 G5/12 | F5/12 E5/12 B4/24 |
C5/6 E5/6 G5/12 E5/6 C5/6 E5/12 | D5/6 F5/6 A5/12 F5/6 D5/6 F5/12 | E5/6 D5/6 C5/6 B4/6 G#4/12 B4/12 | A4/36 r/12 |
[A.bass]
A2/12 r/12 E3/12 r/12 | G2/12 r/12 D3/12 r/12 | A2/12 r/12 E3/12 r/12 | F2/12 r/12 E3/12 r/12 |
C3/12 r/12 G2/12 r/12 | D3/12 r/12 A2/12 r/12 | E2/12 r/12 B2/12 r/12 | A2/24 A2/24 |
[A.chords]
Am/48 | G/48 | Am/48 | F/24 E/24 |
C/48 | Dm/48 | E/48 | Am/48 |
`;
// 鏡の部屋。長い音で広く
const mirror = `
key: F
meter: 48
bpm: 72

[A.lead]
C6/24 A5/24 | B5/36 G5/12 | A5/12 G5/12 E5/24 | F5/48 |
D5/12 F5/12 A5/24 | G5/12 B5/12 D6/24 | C6/12 A5/12 G5/12 E5/12 | F5/48 |
[A.counter]
F5/48 | D5/48 | C5/48 | A4/48 |
A4/48 | B4/48 | E5/48 | A4/48 |
[A.bass]
F2/48 | G2/48 | A2/48 | D3/48 |
B2/48 | G2/48 | C3/48 | F2/48 |
[A.chords]
Fmaj7/48 | G/48 | Am7/48 | Dm7/48 |
Bm7/48 | G/48 | C7/48 | Fmaj7/48 |
`;
// 大岩の坂。走る節
const roll = `
key: Dm
meter: 48
bpm: 126

[A.lead]
D5/12 D5/6 F5/6 A5/24 | G5/12 F5/6 E5/6 F5/12 D5/12 | C5/12 C5/6 E5/6 G5/24 | F5/12 E5/6 D5/6 E5/24 |
D5/12 D5/6 F5/6 A5/12 C6/12 | B5/12 A5/6 G5/6 A5/24 | G5/12 F5/12 E5/12 C#5/12 | D5/36 r/12 |
[A.counter]
F4/48 | A4/48 | E4/48 | C#4/48 |
F4/48 | D5/48 | B4/24 A4/24 | F4/48 |
[A.bass]
D3/12 D3/12 A2/12 D3/12 | D3/12 D3/12 A2/12 D3/12 | C3/12 C3/12 G2/12 C3/12 | A2/12 A2/12 E3/12 A2/12 |
D3/12 D3/12 A2/12 D3/12 | G2/12 G2/12 D3/12 G2/12 | A2/12 A2/12 E3/12 A2/12 | D3/24 D3/24 |
[A.chords]
Dm/48 | Dm/48 | C/48 | A/48 |
Dm/48 | G/48 | A7/48 | Dm/48 |
`;
// 空へ。打ち上げ
const fly = `
key: D
meter: 48
bpm: 96

[A.lead]
D5/6 F#5/6 A5/6 D6/6 E6/24 | F#6/36 E6/12 | D6/12 B5/12 A5/12 F#5/12 | A5/48 |
G5/12 B5/12 D6/24 | E6/12 D6/12 C#6/24 | D6/48 | _/48 |
[A.bass]
D3/48 | A2/48 | B2/48 | F#2/48 |
G2/48 | A2/48 | D3/48 | D3/48 |
[A.chords]
D/48 | A/48 | Bm/48 | F#m/48 |
G/48 | A/48 | D/48 | D/48 |
`;
// 水の井戸。3拍子
const well = `
key: G
meter: 36
bpm: 84

[A.lead]
B4/24 D5/12 | G5/36 | F#5/12 E5/12 D5/12 | E5/36 |
C5/24 E5/12 | A5/36 | G5/12 F#5/12 E5/12 | D5/36 |
[A.bass]
G2/36 | E3/36 | B2/36 | C3/36 |
A2/36 | F#2/36 | C3/36 | D3/36 |
[A.chords]
G/36 | Em/36 | Bm/36 | C/36 |
Am/36 | D/36 | C/36 | D/36 |
`;
// 朝。主題をニ長調で
const dawn = `
key: D
meter: 48
bpm: 92

[A.lead]
D5/12 A4/12 C#5/24 | D5/6 E5/6 F#5/12 E5/24 | G5/12 F#5/12 E5/12 C#5/12 | D5/48 |
F#5/12 A5/12 D6/24 | B5/12 A5/12 G5/24 | A5/12 F#5/12 E5/12 C#5/12 | D5/48 |
[A.counter]
F#4/48 | A4/48 | B4/24 A4/24 | F#4/48 |
A4/48 | D5/48 | C#5/48 | F#4/48 |
[A.bass]
D3/24 A2/24 | D3/24 A2/24 | G2/24 A2/24 | D3/24 A2/24 |
D3/24 F#2/24 | G2/24 D3/24 | A2/24 E3/24 | D3/48 |
[A.chords]
D/48 | D/48 | G/24 A/24 | D/48 |
D/48 | G/48 | A/48 | D/48 |
`;

export default {
  score: { main, gear, mirror, roll, fly, well, dawn },
  band: {
    marimba: { short: { lo: 45, hi: 100, sec: 1, tap: 0.1, parts: [[1, 1, 0.8], [4, 0.3, 0.18], [9.2, 0.08, 0.06]] }, seat: [0.2, 0.5, 0.35], centre: 72 },
    ocarina: { long: { lo: 57, hi: 93, sec: 3, voices: 2, spread: 4, vib: 10, attack: 0.05, hiss: 0.05, amp: (k) => [0, 1, 0.06, 0.1][k] || 0 }, seat: [-0.2, 0.45, 0.55], centre: 74 },
    choir: { long: { lo: 48, hi: 81, sec: 4, voices: 8, spread: 16, vib: 10, attack: 0.2, amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k }, seat: [0, 0.45, 0.6], centre: 64 },
    tom: { drum: { sec: 0.45, noise: [0.12, 0.05, 0, 0.3], parts: [[0.25, 1, 0.35], [0.38, 0.4, 0.18]] }, seat: [-0.25, 0.4, 0.3] },
  },
  plan: {
    // 入口：滝の裏。オカリナと木の太鼓だけ
    main: { vol: 1.7, speed: 0.92, form: [
      { s: 'A', lead: [['ocarina', 0, 0.8]], counter: [['choir', 0, 0.2]], bass: [['pizz', 0, 0.5]], grid: [['tom', 'x.....x.', 0.25], ['wood', '....x...', 0.25]] },
      { s: 'B', lead: [['ocarina', 0, 0.8]], counter: [['cellos', -24, 0.35]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.3.', 0.3]] },
    ] },
    // つたの橋：木琴がはねる
    bridge: { score: 'main', vol: 1.7, speed: 1.08, form: [
      { s: 'A', lead: [['marimba', 0, 0.9]], bass: [['pizz', 0, 0.6]], grid: [['marimba', '..x...x.', 0.25, 12], ['tom', 'x...x.x.', 0.25]] },
      { s: 'B', lead: [['marimba', 0, 0.8], ['ocarina', 0, 0.4]], bass: [['pizz', 0, 0.6]], grid: [['wood', 'x.x.x.x.', 0.2], ['tom', 'x...x...', 0.3]] },
    ] },
    gear: { vol: 1.7, form: [
      { s: 'A', lead: [['box', 0, 0.8]], bass: [['pizz', 0, 0.6]], grid: [['wood', 'x,x,x,x,', 0.3], ['triangle', '......x.', 0.25]] },
      { s: 'A', lead: [['marimba', 0, 0.7], ['bassoon', -24, 0.45, 's']], bass: [['cellos', 0, 0.45, 's']], grid: [['wood', 'x,x,x,x,', 0.3], ['timpani', 'x...x...', 0.3]] },
    ] },
    mirror: { vol: 1.8, form: [
      { s: 'A', lead: [['celesta', 0, 0.85]], counter: [['choir', -12, 0.45]], bass: [['cellos', 0, 0.35]], grid: [['harp', '1.3.5.6.', 0.35, 12]] },
      { s: 'A', lead: [['choir', -12, 0.6], ['glock', 0, 0.3]], counter: [['celesta', 0, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12345654', 0.3, 12]] },
    ] },
    // 大岩の坂：太鼓とホルン
    roll: { vol: 1.8, fresh: true, form: [
      { s: 'A', lead: [['horn', -12, 0.8], ['marimba', 0, 0.4]], bass: [['cellos', 0, 0.6, 's']], grid: [['tom', 'x.xxx.x.', 0.5], ['timpani', 'x...x...', 0.4]] },
      { s: 'A', lead: [['trumpet', -12, 0.65], ['violins', 0, 0.45]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.6, 's']], grid: [['tom', 'x.xxx.xx', 0.5], ['snare', '..x...x.', 0.3], ['timpani', 'x.......', 0.4]] },
    ] },
    fly: { vol: 1.7, fresh: true, loop: 0, form: [
      { s: 'A', lead: [['violins', -12, 0.75], ['glock', 0, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.45, 12], ['cymbal', 'x.......', 0.18]] },
    ] },
    // 井戸：ハープのワルツ
    well: { vol: 1.9, form: [
      { s: 'A', lead: [['flute', 0, 0.75]], bass: [['pizz', 0, 0.45]], grid: [['harp', '123432', 0.45, 12]] },
      { s: 'A', lead: [['violins', 0, 0.6], ['celesta', 12, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135653', 0.45, 12], ['triangle', 'x.....', 0.2]] },
    ] },
    win: { score: 'dawn', vol: 1.4, fresh: true, last: true, form: [
      { s: 'A', lead: [['violins', 0, 0.8], ['ocarina', 0, 0.5]], counter: [['choir', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.35, 12], ['glock', 'x...x...', 0.25, 12], ['timpani', 'x.......', 0.35]] },
    ] },
    over: { score: 'main', vol: 1.2, speed: 0.8, fresh: true, last: true, form: [{ s: 'A', bars: 4, lead: [['ocarina', 0, 0.8]], bass: [['cellos', 0, 0.45]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'main';
    if (b.vy < -6) return null;
    if (b.x < 10 && b.z < 13.2) return b.vy > 3 ? 'fly' : 'well';
    if (b.z > 35) return 'main';
    if (b.z > 31) return 'bridge';
    if (b.x > 29.6) return b.z > 22.5 ? 'gear' : 'mirror';
    if (b.x < 10 && b.y > 7) return 'fly';
    return 'roll';
  },
  sounds: {
    goal: (s, t) => { [62, 66, 69, 74, 78, 81, 86, 90].forEach((n, i) => s.voice('harp', 440 * 2 ** ((n - 69) / 12), t + i * 0.07, 1.8, 0.9)); [1175, 1760, 2349].forEach((f, i) => s.tone(f, t + 0.6 + i * 0.12, 1.4, 0.08, 'sine')); },
    check: (s, t) => { [587, 880, 1175].forEach((f, i) => s.voice('glass', f, t + i * 0.09, 1.2, 0.8)); s.burst(t, 0.3, 0.12, 900); },
    strike: (s, t) => { s.tone(120, t, 0.5, 0.4, 'sine', 50); s.tone(220, t, 0.9, 0.18, 'sawtooth', 880); s.burst(t, 0.3, 0.3, 1200); },
    ding: (s, t) => { s.voice('glass', 1319, t, 1.4, 0.8); s.voice('glass', 1976, t + 0.1, 1.2, 0.5); },
    tip: (s, t) => { s.tone(90, t, 0.6, 0.35, 'sine', 45); s.burst(t, 0.5, 0.25, 350); },
    clack: (s, t) => { s.burst(t, 0.2, 0.35, 700); s.tone(140, t, 0.2, 0.25, 'triangle', 80); },
    hop: (s, t) => s.tone(280, t, 0.2, 0.2, 'sine', 640),
  },
  world: { air: ['wind', 'birds', 'crickets'], space: 0.45 },
  bridge: { run: 'harp', hold: [['choir', 0.25]], roll: 'timpani', swell: 'swell' },
};
