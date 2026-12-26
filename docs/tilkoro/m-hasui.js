// 青い夜の旅の曲。岡野貞一「故郷」、ショパン「雨だれ」、アメリカ民謡「峠の我が家」、ドビュッシー「雪の上の足跡」、「春の日の花と輝く」。
// 旋律は記憶で書き、楽譜と照合していない。編曲は自作
const gym = `
key: G
meter: 36
bpm: 72

[I.bass]
G2/36 | D2/36 |
[I.chords]
G/36 | D7/36 |

[A.lead]
G5/12 G5/12 G5/12 | A5/18 B5/6 A5/12 | B5/12 B5/12 C6/12 | D6/36 | C6/12 D6/12 E6/12 | B5/18 C6/6 B5/12 | A5/12 A5/12 F#5/12 | G5/36 |
[A.bass]
G2/36 | D2/36 | G2/36 | G2/36 | C2/36 | G2/36 | D2/36 | G2/36 |
[A.chords]
G/36 | D7/36 | G/36 | G/36 | C/36 | G/36 | D7/36 | G/36 |
`;
// 雨だれ。内声の A♭ の連打が雨
const rain = `
key: Db
meter: 48
bpm: 66

[A.lead]
F5/18 Db5/6 Ab4/24 | Bb4/18 C5/6 Db5/24 | Eb5/36 F5/12 | Gb5/18 F5/6 F5/12 Eb5/12 |
F5/18 Db5/6 Ab4/24 | Bb4/18 C5/6 Db5/12 Eb5/12 | Db5/48 | r/48 |
[A.counter]
Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 | Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 | Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 | Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 |
Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 | Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 | Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 | Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 Ab3/6 |
[A.bass]
Db3/48 | Gb2/24 Ab2/24 | Ab2/48 | Ab2/48 | Db3/48 | Gb2/24 Ab2/24 | Db3/48 | Db2/48 |
[A.chords]
Db/48 | Gb/24 Ab7/24 | Ab7/48 | Ab7/48 | Db/48 | Gb/24 Ab7/24 | Db/48 | Db/48 |
`;
const moon = `
key: C
meter: 36
bpm: 84

[A.lead]
r/24 G4/12 | G4/12 C5/12 D5/12 | E5/24 C5/6 B4/6 | A4/12 F5/12 F5/12 | F5/24 E5/6 F5/6 | G5/12 C5/12 C5/12 | C5/12 B4/12 C5/12 | D5/36 | r/24 G4/12 | G4/12 C5/12 D5/12 | E5/24 C5/6 B4/6 | A4/12 F5/12 F5/12 | E5/12 F5/12 E5/12 | D5/12 C5/12 B4/12 | C5/36 | _/36 |
[A.bass]
C2/36 | C2/36 | C2/36 | F2/36 | F2/36 | C2/36 | D2/36 | G2/36 | G1/36 | C2/36 | C2/36 | F2/36 | C2/36 | G1/36 | C2/36 | C2/36 |
[A.chords]
C/36 | C/36 | C/36 | F/36 | F/36 | C/36 | D7/36 | G/36 | G7/36 | C/36 | C/36 | F/36 | C/36 | G7/36 | C/36 | C/36 |
`;
// 雪の上の足跡。内声の足音 D-E、E-F。上の節はおぼろげ
const snow = `
key: Dm
meter: 48
bpm: 54

[A.lead]
r/48 | r/24 A4/12 G4/6 F4/6 | A4/36 r/12 | r/12 C5/12 D5/6 C5/6 Bb4/12 |
A4/48 | r/12 D5/12 E5/6 F5/6 E5/12 | D5/24 C5/12 A4/12 | D5/48 |
[A.counter]
D4/6 E4/18 E4/6 F4/18 | D4/6 E4/18 E4/6 F4/18 | D4/6 E4/18 E4/6 F4/18 | D4/6 E4/18 E4/6 F4/18 |
D4/6 E4/18 E4/6 F4/18 | D4/6 E4/18 E4/6 F4/18 | D4/6 E4/18 E4/6 F4/18 | D4/6 E4/18 E4/6 F4/18 |
[A.bass]
r/48 | D3/48 | Bb2/48 | G2/48 | F2/48 | Bb2/48 | G2/24 A2/24 | D2/48 |
[A.chords]
Dm/48 | Dm7/48 | Bbmaj7/48 | Gm7/48 | Fmaj7/48 | Bbmaj7/48 | Gm7/24 Am/24 | Dm/48 |
`;
const morning = `
key: C
meter: 36
bpm: 100

[A.lead]
r/24 E5/6 D5/6 | C5/18 D5/6 C5/12 | C5/12 E5/12 G5/12 | F5/12 A5/12 C6/12 | C6/24 B5/6 A5/6 | G5/18 A5/6 G5/12 | G5/12 E5/12 C5/12 | D5/24 E5/6 D5/6 | C5/18 D5/6 C5/12 | C5/12 E5/12 G5/12 | F5/12 A5/12 C6/12 | C6/24 B5/6 A5/6 | G5/18 A5/6 G5/12 | G5/12 E5/12 C5/12 | D5/18 C5/6 D5/12 | C5/36 |
[A.bass]
C3/36 | C3/36 | C3/36 | F2/36 | F2/36 | C3/36 | C3/36 | G2/36 | C3/36 | C3/36 | F2/36 | F2/36 | C3/36 | C3/36 | G2/36 | C3/36 |
[A.chords]
C/36 | C/36 | C/36 | F/36 | F/36 | C/36 | C/36 | G7/36 | C/36 | C/36 | F/36 | F/36 | C/36 | C/36 | G7/36 | C/36 |

[W.lead]
C5/12 E5/12 G5/12 | C6/12 G5/12 E5/12 | [C4 E4 C5]/36 |
[W.bass]
C3/36 | G2/36 | C3/36 |
[W.chords]
C/36 | C/36 | C/36 |
`;

export default {
  score: { main: gym, rain, moon, snow, morning, win: morning, over: gym },
  band: {
    piano: { short: { lo: 24, hi: 100, sec: 3, tap: 0.05, parts: [[1, 1, 2.6], [2, 0.45, 1.6], [3, 0.22, 1.1], [4, 0.12, 0.7], [5, 0.06, 0.45]] }, seat: [-0.08, 0.6, 0.5], centre: 66 },
    koto: { short: { lo: 36, hi: 96, sec: 2.2, tap: 0.12, parts: [[1, 1, 1.7], [2, 0.7, 1.1], [3, 0.5, 0.75], [4, 0.35, 0.5], [5, 0.25, 0.35], [7, 0.12, 0.2]] }, seat: [-0.3, 0.45, 0.5], centre: 67 },
    shakuhachi: { long: { lo: 55, hi: 91, sec: 4, voices: 1, spread: 0, vib: 18, attack: 0.1, hiss: 0.1, amp: (k) => [0, 1, 0.25, 0.12, 0.05, 0.03][k] || 0 }, seat: [0.15, 0.45, 0.65], centre: 72 },
    pad: { long: { lo: 40, hi: 84, sec: 4, voices: 6, spread: 18, vib: 3, attack: 0.6, amp: (k, f) => 1 / k / (1 + (f / 1500) ** 2) }, seat: [0, 0.3, 0.6], centre: 62 },
  },
  plan: {
    // 夕暮れ: ピアノひとり → 尺八が歌う → ピアノが高く、琴が分散
    main: { vol: 1.9, form: [
      { s: 'I', from: 0, bars: 2, bass: [['piano', 0, 0.55]], grid: [['piano', '.x-', 0.3]] },
      { s: 'A', lead: [['piano', 0, 0.9]], bass: [['piano', 0, 0.55]], grid: [['piano', '.x-', 0.3]] },
      { s: 'A', lead: [['shakuhachi', -12, 0.75]], bass: [['cellos', 0, 0.35]], grid: [['piano', '.x-', 0.3], ['koto', '...|..1|...|.3.|...|...|..5|...', 0.3, 12]] },
      { s: 'A', loud: 1.1, lead: [['piano', 0, 0.7], ['koto', 0, 0.4]], bass: [['cellos', 0, 0.45]], grid: [['pad', 'x--', 0.3], ['harp', '1.3.5.', 0.25]] },
    ] },
    // 雨の町: ピアノと連打 → チェロが受ける → 強くなって引く
    rain: { vol: 1.9, form: [
      { s: 'A', lead: [['piano', 0, 0.9]], counter: [['piano', 0, 0.22, 's']], bass: [['piano', 0, 0.45]] },
      { s: 'A', lead: [['cellos', -24, 0.75]], counter: [['koto', 12, 0.2, 's']], bass: [['pizz', 0, 0.45]], grid: [['pad', 'x---', 0.25]] },
      { s: 'A', loud: 1.15, lead: [['clarinet', 0, 0.55], ['piano', 0, 0.55]], counter: [['piano', 0, 0.28, 's']], bass: [['cellos', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.25, 12]] },
      { s: 'A', from: 4, bars: 4, loud: 0.8, lead: [['piano', 0, 0.8]], counter: [['piano', 0, 0.18, 's']] },
    ] },
    // 月の海: ピアノとハープ → 弦がふくらむ
    moon: { vol: 1.55, form: [
      { s: 'A', lead: [['piano', 0, 0.8]], bass: [['piano', 0, 0.45]], grid: [['pad', 'x--', 0.22]] },
      { s: 'A', grow: true, lead: [['violins', 0, 0.55], ['piano', 0, 0.4]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123456545', 0.3]] },
      { s: 'A', from: 0, bars: 8, loud: 0.8, lead: [['celesta', 0, 0.45]], bass: [['piano', 0, 0.4]], grid: [['harp', '1..3..5..', 0.3, 12]] },
    ] },
    // 雪の寺: 足音と尺八。間を広く
    snow: { vol: 2.1, form: [
      { s: 'A', lead: [['piano', 0, 0.75]], counter: [['piano', 0, 0.35]], bass: [['piano', 0, 0.4]] },
      { s: 'A', lead: [['shakuhachi', 0, 0.75]], counter: [['koto', 0, 0.3]], bass: [['cellos', 0, 0.35]], grid: [['celesta', '....|....|..5.|....', 0.3, 12]] },
      { s: 'A', loud: 0.85, lead: [['flute', 12, 0.4]], counter: [['piano', 0, 0.3]], grid: [['pad', 'x---', 0.3], ['glock', '....|...3|....|....', 0.18, 12]] },
    ] },
    // 朝の湖: フルート → オーボエ → 弦がそろう
    morning: { vol: 1.35, form: [
      { s: 'A', lead: [['flute', 0, 0.7]], bass: [['cellos', 0, 0.35]], grid: [['harp', '1.3.5.', 0.3]] },
      { s: 'A', lead: [['oboe', 0, 0.55]], bass: [['cellos', 0, 0.4]], grid: [['harp', '135135', 0.3], ['pad', 'x-----', 0.22]] },
      { s: 'A', loud: 1.2, lead: [['violins', 0, 0.65], ['flute', 0, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['horn', 'x-----', 0.25], ['harp', '123456', 0.3, 12], ['triangle', 'x.....', 0.2]] },
    ] },
    win: { vol: 1.5, fresh: true, last: true, form: [{ s: 'W', lead: [['flute', 0, 0.7], ['koto', -12, 0.6]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123456', 0.4, 12], ['glock', 'x.....', 0.2, 12]] }] },
    over: { vol: 1.5, fresh: true, last: true, form: [{ s: 'A', bars: 4, lead: [['shakuhachi', 0, 0.75]], bass: [['cellos', 0, 0.4]], grid: [['piano', '.x-', 0.3]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'main';
    if (b.vy < -6) return null;
    if (b.x < 33) return 'main';
    if (b.x < 80) return 'rain';
    if (b.x < 112) return 'moon';
    if (b.x < 156) return 'snow';
    return 'morning';
  },
  sounds: {
    goal: (s, t) => [64, 68, 71, 76, 78, 80, 83].forEach((n, i) => s.voice('koto', 440 * 2 ** ((n - 69) / 12), t + i * 0.09, 1.8, 0.7)),
    check: (s, t) => { s.voice('koto', 659, t, 1.4, 0.6); s.voice('koto', 988, t + 0.16, 1.4, 0.6); s.tone(1976, t + 0.3, 1, 0.05, 'sine'); },
    hit: (s, t, v) => s.tone(330, t, 0.09, Math.min(v / 9, 1) * 0.25, 'triangle', 300),
    fall: (s, t) => s.tone(560, t, 0.7, 0.14, 'sine', 180),
    splash: (s, t) => { s.burst(t, 0.5, 0.4, 1300); s.tone(150, t, 0.35, 0.18, 'sine', 60); },
  },
  world: { air: ['wind', 'sea'], space: 0.45 },
  bridge: { run: 'piano', hold: [['pad', 0.25]], swell: 'swell' },
};
