// 宇宙開発の歴史の曲。すべて自作。時代が進むほど楽器が新しくなる
const farm = `
key: C
meter: 48
bpm: 132

[A.lead]
G4/6 r/6 C5/6 r/6 E5/12 D5/6 C5/6 | D5/6 r/6 B4/6 r/6 G4/24 | A4/6 r/6 C5/6 r/6 F5/12 E5/6 D5/6 | E5/12 C5/12 G4/24 |
G4/6 r/6 C5/6 r/6 E5/12 G5/12 | F5/6 E5/6 D5/12 B4/24 | A4/12 D5/12 C5/12 B4/12 | C5/24 r/24 |
[A.bass]
C3/24 G2/24 | G2/24 D3/24 | F2/24 C3/24 | C3/24 G2/24 |
C3/24 G2/24 | G2/24 D3/24 | D3/24 G2/24 | C3/24 G2/24 |
[A.chords]
C/48 | G/48 | F/48 | C/48 |
C/48 | G7/48 | Dm7/24 G7/24 | C/48 |
`;
const radio = `
key: F
meter: 48
bpm: 112

[A.lead]
C5/12 F5/18 E5/6 F5/12 | A5/24 G5/12 F5/12 | G5/12 D5/18 D5/6 G5/12 | E5/36 r/12 |
F5/12 A5/18 G5/6 F5/12 | D5/12 F5/12 A#5/24 | A5/12 F5/12 G5/12 E5/12 | F5/36 r/12 |
[A.counter]
A4/48 | C5/48 | A#4/48 | C5/24 A#4/24 |
A4/48 | A#4/48 | C5/24 A#4/24 | A4/48 |
[A.bass]
F2/24 C3/24 | F2/24 A2/24 | G2/24 D3/24 | C3/24 G2/24 |
F2/24 C3/24 | A#2/24 F2/24 | C3/24 C2/24 | F2/48 |
[A.chords]
F/48 | F/48 | Gm7/48 | C7/48 |
F/48 | A#/48 | F/24 C7/24 | F/48 |
`;
const pad = `
key: Dm
meter: 48
bpm: 100

[A.lead]
D4/24 A4/24 | A#4/36 A4/12 | G4/12 A4/12 A#4/12 C5/12 | A4/48 |
D5/24 F5/24 | E5/36 D5/12 | A#4/12 D5/12 C5/12 A#4/12 | A4/48 |
[A.counter]
F4/48 | F4/48 | D4/48 | E4/48 |
F4/48 | G4/48 | F4/48 | C#4/48 |
[A.bass]
D2/12 D2/12 A2/12 D2/12 | A#1/12 A#1/12 F2/12 A#1/12 | G2/12 G2/12 D3/12 G2/12 | A2/12 A2/12 E2/12 A2/12 |
D2/12 D2/12 A2/12 D2/12 | C2/12 C2/12 G2/12 C2/12 | A#1/12 A#1/12 F2/12 A#1/12 | A2/12 A2/12 A2/12 A2/12 |
[A.chords]
Dm/48 | A#/48 | Gm/48 | A/48 |
Dm/48 | C/48 | A#/48 | A7/48 |
`;
const moon = `
key: F
meter: 36
bpm: 80

[A.lead]
A5/24 G5/12 | E5/36 | F5/12 A5/12 C6/12 | B5/36 |
A5/24 G5/12 | E5/24 C5/12 | D5/12 E5/12 G5/12 | E5/36 |
A5/24 C6/12 | E6/36 | D6/12 C6/12 A5/12 | B5/36 |
G5/24 A5/12 | C6/24 G5/12 | F5/12 E5/12 D5/12 | C5/36 |
[A.bass]
F2/36 | C3/36 | F2/36 | G2/36 |
F2/36 | A2/36 | A#2/36 | C3/36 |
D3/36 | C3/36 | A#2/36 | G2/36 |
E2/36 | A2/36 | A#2/36 | F2/36 |
[A.chords]
Fmaj7/36 | Cmaj7/36 | Fmaj7/36 | G/36 |
Fmaj7/36 | Am7/36 | A#maj7/36 | C/36 |
Dm9/36 | Cmaj7/36 | A#maj7/36 | G/36 |
Em7/36 | Am7/36 | A#maj7/36 | Fmaj7/36 |
`;
const station = `
key: D
meter: 48
bpm: 96

[A.lead]
F#5/18 E5/6 D5/24 | A5/36 F#5/12 | G5/18 F#5/6 E5/24 | C#5/48 |
D5/18 E5/6 F#5/24 | B5/36 A5/12 | G5/12 F#5/12 E5/12 G5/12 | F#5/48 |
[A.counter]
A4/48 | C#5/48 | B4/48 | A4/48 |
A4/48 | D5/48 | B4/24 C#5/24 | A4/48 |
[A.bass]
D2/18 D2/6 D2/12 A2/12 | A1/18 A1/6 A1/12 E2/12 | G1/18 G1/6 G1/12 D2/12 | A1/18 A1/6 A1/12 E2/12 |
D2/18 D2/6 D2/12 A2/12 | B1/18 B1/6 B1/12 F#2/12 | G1/24 A1/24 | D2/48 |
[A.chords]
Dadd9/48 | A/48 | Gmaj7/48 | A/48 |
Dadd9/48 | Bm7/48 | G/24 A/24 | Dmaj7/48 |
`;
const ride = `
key: D
meter: 48
bpm: 104

[A.lead]
D5/36 E5/12 | F#5/36 G5/12 | A5/36 B5/12 | A5/48 |
B5/36 C#6/12 | D6/36 A5/12 | B5/24 C#6/24 | D6/48 |
[A.counter]
F#4/48 | A4/48 | D5/48 | C#5/48 |
D5/48 | F#5/48 | G5/24 E5/24 | F#5/48 |
[A.bass]
D2/12 D2/12 D2/12 D2/12 | D2/12 D2/12 D2/12 D2/12 | F#2/12 F#2/12 F#2/12 F#2/12 | A2/12 A2/12 A2/12 A2/12 |
G2/12 G2/12 G2/12 G2/12 | F#2/12 F#2/12 F#2/12 F#2/12 | G2/12 G2/12 A2/12 A2/12 | D2/48 |
[A.chords]
D/48 | Dmaj7/48 | F#m/48 | A/48 |
G/48 | D/48 | G/24 A/24 | D/48 |
`;
const win = `
key: D
meter: 48
bpm: 96

[A.lead]
D5/6 F#5/6 A5/6 D6/6 F#6/24 | [F#5 A5 D6]/48 | E5/12 G5/12 C#6/12 E6/12 | [F#5 A5 D6]/48 |
[A.bass]
D2/48 | D2/48 | A1/48 | D2/48 |
[A.chords]
D/48 | D/48 | A7/48 | D/48 |
`;

export default {
  score: { farm, radio, pad, moon, station, ride, win },
  band: {
    // 活動写真の伴奏ピアノ
    upright: { short: { lo: 36, hi: 96, sec: 0.9, tap: 0.2, parts: [[1, 1, 0.7], [1.012, 0.8, 0.6], [2, 0.4, 0.3], [3, 0.2, 0.2]] }, seat: [0, 0.5, 0.15], centre: 67 },
    pad: { long: { lo: 40, hi: 84, sec: 4, voices: 6, spread: 20, vib: 3, attack: 0.5, amp: (k, f) => 1 / k / (1 + (f / 1800) ** 2) }, seat: [0, 0.4, 0.55], centre: 62 },
    lead: { long: { lo: 57, hi: 96, sec: 3, voices: 3, spread: 9, vib: 7, attack: 0.03, amp: (k, f) => (k % 2 ? 1 : 0.3) / k / (1 + (f / 3500) ** 2) }, seat: [-0.1, 0.34, 0.45], centre: 76 },
    synthbass: { long: { lo: 28, hi: 60, sec: 2, voices: 2, spread: 7, vib: 0, attack: 0.01, amp: (k, f) => 1 / k / (1 + (f / 500) ** 2) }, seat: [0, 0.6, 0.1], centre: 43, low: 33 },
    kick: { drum: { sec: 0.35, noise: [0.08, 0.02, 0, 0.15], parts: [[0.12, 1, 0.28], [0.22, 0.3, 0.1]] }, seat: [0, 0.55, 0.15] },
    hat: { drum: { sec: 0.12, noise: [0.7, 0.06, 0.85, 1], parts: [] }, seat: [0.3, 0.14, 0.2] },
  },
  plan: {
    // 畑：伴奏ピアノと、映写機のかたかた(木魚)
    farm: { vol: 1.7, form: [
      { s: 'A', lead: [['upright', 0, 0.9]], bass: [['upright', 0, 0.6]], grid: [['upright', '.x.x', 0.3], ['wood', ',,,,,,,,', 0.12]] },
      { s: 'A', lead: [['upright', 12, 0.6], ['clarinet', 0, 0.45]], bass: [['pizz', 0, 0.6]], grid: [['upright', '.x.x', 0.28], ['wood', ',,x,,,x,', 0.14]] },
    ] },
    // ラジオと衛星：吹奏の行進
    radio: { vol: 1.5, form: [
      { s: 'A', lead: [['clarinet', 0, 0.8]], bass: [['pizz', 0, 0.7]], counter: [['horn', 0, 0.35]], grid: [['horn', '.x.x', 0.25], ['snare', '..x...x,', 0.3]] },
      { s: 'A', lead: [['trumpet', 0, 0.65], ['flute', 12, 0.3]], counter: [['horn', 0, 0.45]], bass: [['trombone', 12, 0.45, 's']], grid: [['snare', 'x.,,x.,,', 0.35], ['triangle', '....x...', 0.3], ['glock', '1...3...', 0.25, 12]] },
    ] },
    // 発射台：低弦が刻み、金管が重なって高まる
    pad: { vol: 1.5, form: [
      { s: 'A', lead: [['horn', 0, 0.75]], counter: [['cellos', -12, 0.35]], bass: [['cellos', 0, 0.55, 's']], grid: [['timpani', 'o.......', 0.45], ['snare', ',,,,,,x,', 0.3]] },
      { s: 'A', grow: true, lead: [['trumpet', 0, 0.7], ['violins', 0, 0.5]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.6, 's'], ['trombone', 12, 0.3, 's']], grid: [['timpani', 'o...o.oo', 0.5], ['snare', 'x,,,x,xx', 0.35], ['cymbal', 'x.......', 0.2]] },
    ] },
    // 月面：三拍子で、ふわりと
    moon: { vol: 2, form: [
      { s: 'A', lead: [['celesta', 0, 0.85]], bass: [['cellos', 12, 0.35]], grid: [['harp', '1.3.5.', 0.35], ['pad', 'x-----', 0.3]] },
      { s: 'A', lead: [['flute', -12, 0.6], ['celesta', 0, 0.35]], bass: [['cellos', 12, 0.4]], grid: [['harp', '135643', 0.3, 12], ['pad', 'x-----', 0.35], ['triangle', 'x.....', 0.2]] },
    ] },
    // ステーション：電子の音と軽い拍
    station: { vol: 1.6, form: [
      { s: 'A', lead: [['lead', 0, 0.6]], counter: [['pad', 0, 0.4]], bass: [['synthbass', 0, 0.55]], grid: [['pad', 'x---', 0.3], ['hat', '..,...,.', 0.6], ['celesta', '13531353', 0.18, 12]] },
      { s: 'A', lead: [['lead', 0, 0.55], ['violins', 0, 0.4]], counter: [['horn', 0, 0.3]], bass: [['synthbass', 0, 0.6]], grid: [['pad', 'x---', 0.35], ['kick', 'x...x...', 0.55], ['hat', ',,x,,,x,', 0.6], ['harp', '12345432', 0.2, 12]] },
    ] },
    // 帰還：全部の楽器で降りてくる
    ride: { vol: 1.5, fresh: true, form: [
      { s: 'A', grow: true, lead: [['violins', 0, 0.75], ['lead', 0, 0.3]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.6, 's'], ['synthbass', 0, 0.4]], grid: [['timpani', 'o...o...', 0.4], ['pad', 'x---', 0.35], ['harp', '12345678', 0.25, 12], ['kick', 'x...x...', 0.4]] },
      { s: 'A', lead: [['trumpet', -12, 0.65], ['violins', 0, 0.55]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.65, 's']], grid: [['timpani', 'o..oo.oo', 0.45], ['pad', 'x---', 0.4], ['snare', 'x.,,x.,,', 0.25], ['cymbal', 'x.......', 0.2]] },
    ] },
    win: { vol: 1.3, fresh: true, last: true, form: [{ s: 'A', lead: [['trumpet', -12, 0.7], ['glock', 0, 0.4], ['violins', 0, 0.5]], bass: [['cellos', 0, 0.6]], grid: [['timpani', 'o...o.o.', 0.45], ['horn', 'x---', 0.35], ['cymbal', 'x.......', 0.25]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'farm';
    if (b.z < -0.5) return 'ride';
    if (b.vy < -6) return null;
    if (b.z < 13 && b.y > 5) return 'station';
    if (b.y > 11) return 'moon';
    if (b.z < 34.5 && b.x < 29) return 'pad';
    if (b.x < 34) return 'radio';
    return 'farm';
  },
  sounds: {
    // 衛星の「ピッ、ピッ」
    // 腕が閉じる金属音と、広がる歓声
    'tick:catch': (s, t) => { [131, 196, 262].forEach((f, i) => s.tone(f, t + i * 0.02, 0.9, 0.16, 'triangle', f * 0.98)); s.burst(t, 0.18, 0.3, 700); [0.25, 0.9, 1.7].forEach((d, i) => s.burst(t + d, 1.4, 0.17 - i * 0.03, 1300 + i * 350)); [523, 659, 784, 1047].forEach((f, i) => s.tone(f, t + 0.35 + i * 0.13, 0.5, 0.11, 'triangle')); },
    'tick:sat': (s, t) => [0, 0.22].forEach((d) => s.tone(1180, t + d, 0.09, 0.1, 'sine')),
    tick: (s, t) => s.tone(950, t, 0.05, 0.18, 'triangle', 700),
    check: (s, t) => { [880, 1320, 1760].forEach((f, i) => s.tone(f, t + i * 0.08, 0.4, 0.1, 'sine')); s.burst(t, 0.06, 0.15, 3000); },
    hit: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(220, t, 0.1, k * 0.35, 'triangle', 110); s.burst(t, 0.04, k * 0.2, 1500); },
    'hit:snow': (s, t, v) => { const k = Math.min(v / 9, 1); s.burst(t, 0.22, k * 0.3, 600); s.tone(120, t, 0.25, k * 0.2, 'sine', 70); },
    hop: (s, t) => s.tone(260, t, 0.5, 0.16, 'sine', 780),
    // 打ち上げの轟き
    float: (s, t) => { s.burst(t, 1.4, 0.45, 500); s.tone(55, t, 1.3, 0.3, 'sawtooth', 110); s.tone(220, t + 0.2, 1, 0.07, 'sine', 880); },
    jelly: (s, t) => s.burst(t, 0.3, 0.3, 700),
    ride: (s, t) => { s.burst(t, 1.8, 0.35, 350); s.tone(70, t, 1.6, 0.22, 'sawtooth', 45); },
    gust: (s, t) => s.burst(t, 0.8, 0.15, 1800),
    fall: (s, t) => s.tone(700, t, 0.7, 0.16, 'sine', 140),
    // 腕が受け止める、重い金属の音と歓声
    goal: (s, t) => { [0, 0.09].forEach((d) => { s.tone(92, t + d, 1.1, 0.4, 'triangle', 60); [411, 633, 977].forEach((f) => s.tone(f, t + d, 0.9, 0.07, 'sine')); }); s.burst(t, 0.12, 0.5, 2500); s.burst(t + 0.4, 2.2, 0.22, 1400); },
    timeup: (s, t) => [0, 0.3, 0.6].forEach((d) => s.tone(440, t + d, 0.2, 0.22, 'square', 330)),
  },
  world: { air: ['wind', 'crickets'], space: 0.4 },
  bridge: { run: 'harp', hold: [['pad', 0.25]], roll: 'timpani', swell: 'swell' },
};
