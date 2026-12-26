// 石の森と空の塔の曲。すべて自作。「石の動機」(四度上がって一音上がる)が、昇るごとに姿を変える
const piece = (key, meter, bpm, body) => `\nkey: ${key}\nmeter: ${meter}\nbpm: ${bpm}\n\n${body}`;

const ishi = piece('Dm', 48, 72, `
[A.lead]
D4/12 G4/12 A4/24 | G4/12 F4/12 D4/24 | D4/12 G4/12 C5/24 | A4/48 |
Bb4/12 A4/12 G4/24 | F4/12 G4/12 A4/24 | E4/12 F4/12 G4/12 E4/12 | D4/48 |
[A.counter]
A3/48 | Bb3/48 | C4/48 | C#4/48 |
D4/48 | C4/48 | C#4/48 | A3/48 |
[A.bass]
D2/48 | G2/48 | A2/48 | A2/48 |
G2/48 | F2/48 | A2/48 | D2/48 |
[A.chords]
Dm/48 | Gm/48 | Am/48 | A/48 |
Gm/48 | F/48 | A7/48 | Dm/48 |
`);
const uma = piece('G', 48, 108, `
[A.lead]
D5/12 G5/6 G5/6 A5/12 G5/12 | E5/12 C5/12 D5/24 | B4/6 C5/6 D5/12 G5/12 B5/12 | A5/36 r/12 |
C6/12 B5/6 A5/6 G5/24 | F5/12 E5/6 D5/6 C5/24 | B4/12 D5/12 A4/12 F#4/12 | G4/36 r/12 |
[A.counter]
B4/24 D5/24 | C5/24 B4/24 | G4/48 | F#4/48 |
E4/48 | A4/48 | G4/24 D4/24 | B3/48 |
[A.bass]
G2/12 r/12 D3/12 r/12 | C3/12 r/12 G2/12 r/12 | G2/12 r/12 D3/12 r/12 | D3/12 r/12 A2/12 r/12 |
C3/12 r/12 E3/12 r/12 | F2/12 r/12 C3/12 r/12 | D3/12 r/12 D2/12 r/12 | G2/24 r/24 |
[A.chords]
G/48 | C/24 G/24 | G/48 | D/48 |
C/48 | F/48 | G/24 D7/24 | G/48 |
`);
const ashiba = piece('D', 48, 96, `
[A.lead]
A4/12 D5/12 E5/18 F#5/6 | G5/12 F#5/12 D5/24 | B4/12 E5/12 F#5/12 A5/12 | F#5/48 |
A5/12 D6/12 B5/18 A5/6 | G5/12 E5/12 C5/24 | B4/6 D5/6 E5/12 D5/12 C#5/12 | D5/36 r/12 |
[A.counter]
F#4/48 | B4/48 | G4/48 | A4/48 |
D5/48 | C5/48 | G4/24 A4/24 | F#4/48 |
[A.bass]
D3/24 A2/24 | G2/24 D3/24 | E2/24 B2/24 | D3/24 A2/24 |
D3/24 F#2/24 | C3/24 G2/24 | E2/24 A2/24 | D2/48 |
[A.chords]
D/48 | G/48 | Em/48 | D/48 |
D/24 Bm/24 | C/48 | Em7/24 A7/24 | D/48 |
`);
const asa = piece('G', 48, 76, `
[A.lead]
D5/12 G5/12 A5/24 | B5/36 A5/12 | G5/12 C6/12 D6/24 | B5/48 |
E6/24 D6/12 B5/12 | C6/24 A5/24 | B5/12 A5/12 G5/12 F#5/12 | G5/48 |
[A.counter]
B4/48 | D5/48 | E5/48 | D5/48 |
G5/48 | E5/48 | D5/24 C5/24 | B4/48 |
[A.bass]
G2/48 | B2/48 | C3/48 | G2/48 |
C3/48 | A2/48 | D3/24 D2/24 | G2/48 |
[A.chords]
G/48 | Bm/48 | C/48 | G/48 |
C/48 | Am7/48 | D/48 | G/48 |
`);
const yu = piece('Bb', 48, 76, `
[A.lead]
F4/12 Bb4/12 C5/24 | D5/36 C5/12 | Bb4/12 Eb5/12 F5/24 | D5/48 |
G5/24 F5/12 D5/12 | Eb5/24 C5/24 | D5/12 F5/12 Eb5/12 C5/12 | Bb4/48 |
[A.counter]
D4/48 | F4/48 | G4/48 | F4/48 |
Bb4/48 | G4/48 | F4/24 A4/24 | D4/48 |
[A.bass]
Bb2/24 F2/24 | D3/24 A2/24 | Eb3/24 Bb2/24 | Bb2/24 F2/24 |
G2/24 D3/24 | C3/24 G2/24 | F2/48 | Bb2/48 |
[A.chords]
Bb/48 | Dm/48 | Eb/48 | Bb/48 |
Gm/48 | Cm7/48 | F7/48 | Bb/48 |
`);
const rasen = piece('Am', 36, 144, `
[A.lead]
A4/12 D5/12 E5/12 | C5/24 A4/12 | B4/12 E5/12 F#5/12 | D5/36 |
E5/12 A5/12 B5/12 | G5/24 E5/12 | F5/12 E5/12 D5/12 | E5/36 |
C5/12 F5/12 G5/12 | A5/24 F5/12 | D5/12 G5/12 A5/12 | B5/36 |
C6/12 B5/12 A5/12 | G5/24 E5/12 | F5/12 D5/12 G#4/12 | A4/36 |
[A.bass]
A2/36 | F2/36 | E2/36 | G2/36 |
A2/36 | C3/36 | D3/36 | E2/36 |
F2/36 | F3/36 | G2/36 | G3/36 |
A2/36 | C3/36 | E2/36 | A2/36 |
[A.chords]
Am/36 | F/36 | Em/36 | G/36 |
Am/36 | C/36 | Dm/36 | E/36 |
F/36 | F/36 | G/36 | G/36 |
Am/36 | C/36 | E7/36 | Am/36 |
`);
const kumo = piece('F', 48, 84, `
[A.lead]
C5/12 F5/12 G5/24 | E5/48 | C5/12 G5/12 A5/24 | F5/48 |
D5/12 A5/12 Bb5/24 | A5/24 F5/24 | G5/12 F5/12 E5/12 G5/12 | F5/48 |
[A.counter]
A4/48 | C5/48 | E5/48 | D5/48 |
F5/48 | C5/48 | Bb4/48 | A4/48 |
[A.bass]
F2/48 | A2/48 | C3/48 | Bb2/48 |
G2/48 | A2/48 | C3/48 | F2/48 |
[A.chords]
F/48 | Am/48 | C/48 | Bb/48 |
Gm7/48 | F/48 | C7/48 | F/48 |
`);
const itadaki = piece('D', 48, 80, `
[A.lead]
A4/12 D5/12 E5/24 | F#5/36 E5/12 | D5/12 G5/12 A5/24 | F#5/48 |
B5/24 A5/12 F#5/12 | G5/24 B5/24 | A5/12 D6/12 C#6/12 E6/12 | D6/48 |
[A.counter]
F#4/48 | A4/48 | B4/48 | A4/48 |
D5/48 | D5/48 | E5/48 | F#5/48 |
[A.bass]
D2/24 D3/24 | F#2/24 A2/24 | G2/24 D3/24 | D3/24 A2/24 |
B2/24 F#2/24 | G2/24 E2/24 | A2/24 A2/24 | D2/48 |
[A.chords]
D/48 | F#m/48 | G/48 | D/48 |
Bm/48 | G/48 | A7/48 | D/48 |
`);
const win = piece('D', 48, 84, `
[A.lead]
A4/6 D5/6 E5/12 A5/6 D6/6 E6/12 | F#6/36 E6/12 | D6/12 E6/12 G6/24 | F#6/48 |
B5/12 D6/12 G6/12 F#6/12 | E6/24 C#6/24 | D6/48 | [F#5 A5 D6]/48 |
[A.counter]
F#4/48 | A4/48 | B4/48 | A4/48 |
B4/48 | A4/48 | F#4/48 | D5/48 |
[A.bass]
D2/48 | D3/48 | G2/48 | D2/48 |
G2/48 | A2/48 | D3/48 | D2/48 |
[A.chords]
D/48 | F#m/48 | G/48 | D/48 |
G/48 | A7/48 | D/48 | D/48 |
`);
const over = piece('Dm', 48, 60, `
[A.lead]
D4/12 G4/12 A4/24 | G4/24 E4/24 | F4/12 E4/12 C#4/24 | D4/48 |
[A.bass]
D3/48 | G2/48 | A2/48 | D2/48 |
[A.chords]
Dm/48 | Gm/48 | A/48 | Dm/48 |
`);

export default {
  score: { ishi, uma, ashiba, asa, yu, rasen, kumo, itadaki, win, over },
  band: {
    choir: { long: { lo: 48, hi: 84, sec: 4, voices: 8, spread: 16, vib: 12, attack: 0.25, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k }, seat: [0, 0.4, 0.65], centre: 67 },
  },
  plan: {
    // 地下: 低い弦と遠い合唱、石を刻む音
    ishi: { vol: 1.8, form: [
      { s: 'A', lead: [['cellos', -12, 0.7]], bass: [['cellos', 0, 0.3]], grid: [['wood', 'x.......', 0.18], ['celesta', '1...3...', 0.22, 12]] },
      { s: 'A', lead: [['horn', 0, 0.5], ['celesta', 12, 0.25]], counter: [['choir', 0, 0.3]], bass: [['cellos', 0, 0.4]], grid: [['wood', 'x...,...', 0.2]] },
    ] },
    // 馬車の現場: ひづめの刻みと踊り
    uma: { vol: 1.6, form: [
      { s: 'A', lead: [['clarinet', 0, 0.75, 's']], bass: [['pizz', 0, 0.7]], grid: [['wood', 'x.,.x.,.', 0.4]] },
      { s: 'A', lead: [['oboe', 0, 0.55], ['pizz', 0, 0.35]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.4, 's']], grid: [['wood', 'x.,.x.,.', 0.35], ['tambourine', '..x...x.', 0.2], ['triangle', 'x.......', 0.2]] },
    ] },
    // 高い足場と水の樋
    ashiba: { vol: 1.6, form: [
      { s: 'A', lead: [['flute', 0, 0.75]], bass: [['pizz', 0, 0.65]], grid: [['harp', '12343212', 0.38, 12], ['triangle', '......x.', 0.25]] },
      { s: 'A', lead: [['oboe', 0, 0.6], ['box', 12, 0.25]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.5.3.5.', 0.35, 12], ['wood', '....x...', 0.25]] },
    ] },
    // 石の森の朝: 青と緑の光
    asa: { vol: 1.35, loop: 0, form: [
      { s: 'A', lead: [['flute', 0, 0.65], ['celesta', 0, 0.35]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12345678', 0.35, 12], ['glock', 'x...x...', 0.14, 12]] },
      { s: 'A', lead: [['violins', 0, 0.65]], counter: [['choir', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.35, 12], ['triangle', '....x...', 0.2]] },
    ] },
    // 石の森の夕: 赤と金
    yu: { vol: 1.25, form: [
      { s: 'A', lead: [['violins', 0, 0.75], ['horn', -12, 0.45]], counter: [['choir', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.35, 12], ['timpani', 'o...f...', 0.25, -12]] },
      { s: 'A', lead: [['horn', -12, 0.6]], counter: [['violins', 0, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.3, 12], ['glock', 'x.......', 0.15, 12]] },
    ] },
    // ねじれた階段: 回るワルツ
    rasen: { vol: 1.6, form: [
      { s: 'A', lead: [['celesta', 0, 0.6], ['clarinet', 0, 0.45]], bass: [['pizz', 0, 0.7]], grid: [['harp', '.33', 0.35, 12], ['triangle', 'x..', 0.2]] },
      { s: 'A', lead: [['violins', 0, 0.6]], bass: [['cellos', 0, 0.45]], grid: [['harp', '.33', 0.4, 12], ['tambourine', 'x..', 0.18]] },
    ] },
    // 雲の上: 風の中の高い鈴
    kumo: { vol: 1.5, form: [
      { s: 'A', lead: [['celesta', 0, 0.6], ['flute', 0, 0.45]], counter: [['choir', 0, 0.35]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.5.3.5.', 0.35, 12], ['glock', '......x.', 0.15, 12]] },
      { s: 'A', lead: [['violins', 0, 0.55], ['box', 0, 0.3]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12343212', 0.33, 12]] },
    ] },
    // 頂: 石の動機が全部の楽器で
    itadaki: { vol: 1.15, form: [
      { s: 'A', lead: [['violins', 0, 0.75], ['trumpet', -12, 0.4]], counter: [['choir', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.4, 12], ['glock', 'x.x.x.x.', 0.14, 12], ['timpani', 'o...o...', 0.3, -12], ['cymbal', 'x.......', 0.18]] },
    ] },
    win: { vol: 1.1, fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.75], ['glock', 12, 0.3]], counter: [['choir', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.45, 12], ['timpani', 'o...o...', 0.35, -12], ['cymbal', 'x.......', 0.25]] }] },
    over: { vol: 1.4, fresh: true, last: true, form: [{ s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['cellos', 0, 0.45]], grid: [['wood', 'x.......', 0.2]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'ishi';
    if (b.vy < -6) return null;
    if (b.y > 28.5) return 'itadaki';
    if (b.y > 19.5) return 'kumo';
    if (b.y > 11.5 || (b.y > 9 && b.x < -3 && b.z < 14.8)) return 'rasen';
    if (b.y > 9) return b.x > 5 ? 'ashiba' : b.x > -1.2 ? 'asa' : 'yu';
    if (b.y > 2.6 || b.x < 24) return 'uma';
    return 'ishi';
  },
  sounds: {
    check: (s, t) => [587, 784, 880].forEach((f, i) => { s.tone(f, t + i * 0.11, 1, 0.1, 'sine'); s.tone(f * 2.76, t + i * 0.11, 0.25, 0.03, 'sine'); }),
    bump: (s, t) => { s.tone(150, t, 0.14, 0.28, 'triangle', 90); s.burst(t, 0.05, 0.22, 700); },
    ride: (s, t) => [0, 0.1, 0.2, 0.3].forEach((d, i) => { s.burst(t + d, 0.03, 0.12, 2200); s.tone(420 + i * 30, t + d, 0.06, 0.07, 'square', 260); }),
    ding: (s, t) => [880, 1320].forEach((f, i) => s.tone(f, t + i * 0.12, 0.9, 0.08, 'sine')),
    spring: (s, t) => [392, 784, 1082, 1568].forEach((f, i) => s.tone(f, t, 2 - i * 0.35, 0.16 / (i + 1), 'sine')),
    goal: (s, t) => { [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => s.voice('glass', 440 * 2 ** ((n - 69) / 12), t + i * 0.09, 2, 0.8)); [294, 588, 815].forEach((f) => s.tone(f, t + 0.7, 3, 0.1, 'sine')); },
  },
  world: { air: ['wind'], space: 0.5 },
};
