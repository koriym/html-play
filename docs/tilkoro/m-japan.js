// 日本の曲。「さくら さくら」は日本古謡（記憶・未照合）。ほかは自作。
const bar = (s) => s.trim().replace(/\n\s*/g, ' ');
const sakura = bar(`
A4/12 A4/12 B4/24 | A4/12 A4/12 B4/24 | A4/12 B4/12 C5/12 B4/12 | A4/12 B4/6 A4/6 F4/24 |
E4/12 C4/12 E4/12 F4/12 | E4/12 E4/6 C4/6 B3/24 | A4/12 B4/12 C5/12 B4/12 | A4/12 B4/6 A4/6 F4/24 |
E4/12 C4/12 E4/12 F4/12 | E4/12 E4/6 C4/6 B3/24 | A4/12 A4/12 B4/24 | A4/12 A4/12 B4/24 |
E4/12 F4/12 B4/6 A4/6 F4/12 | E4/48 |`);
const sakuraBass = 'A2/24 E3/24 | A2/24 E3/24 | F3/24 E3/24 | F3/24 D3/24 | A2/24 D3/24 | A2/24 E3/24 | A2/24 E3/24 | F3/24 D3/24 | A2/24 D3/24 | A2/24 E3/24 | A2/24 E3/24 | A2/24 E3/24 | D3/24 F3/24 | E2/48 |';
const sakuraCh = 'Am/48 | Am/48 | F/24 E/24 | F/24 Dm/24 | Am/24 F/24 | Am/24 E/24 | Am/48 | F/24 Dm/24 | Am/24 F/24 | Am/24 E/24 | Am/24 Em/24 | Am/24 Em/24 | Dm/24 F/24 | Asus4/48 |';

const score = {
  // 夜明けの富士。尺八と箏
  fuji: `
key: Am
meter: 48
bpm: 66

[A.lead]
E5/36 F5/12 | E5/24 _/12 r/12 | A4/12 Bb4/12 D5/24 | E5/48 | A5/36 F5/12 | E5/24 D5/12 Bb4/12 | A4/36 Bb4/12 | A4/48 |
[A.bass]
A2/48 | E2/48 | D3/48 | A2/48 | F3/48 | Bb2/48 | E2/48 | A2/48 |
[A.chords]
Asus4/48 | Asus4/48 | Dm/48 | Asus4/48 | F/48 | Bb/48 | Esus4/48 | Asus4/48 |

[B.lead]
D5/12 E5/12 F5/24 | A5/36 Bb5/12 | A5/12 F5/12 E5/24 | _/24 r/24 | D5/12 F5/12 E5/12 D5/12 | Bb4/36 D5/12 | E5/36 D5/12 | E5/48 |
[B.counter]
A4/48 | D5/48 | C5/48 | A4/48 | A4/48 | F4/48 | B4/48 | B4/48 |
[B.bass]
D3/48 | Bb2/48 | F3/48 | A2/48 | D3/48 | Bb2/48 | E2/48 | E2/48 |
[B.chords]
Dm/48 | Bb/48 | F/48 | Asus4/48 | Dm/48 | Bb/48 | Esus4/48 | E/48 |
`,
  // 列車の旅。弾む木琴と笛
  train: `
key: G
meter: 48
bpm: 132

[A.lead]
D5/6 E5/6 G5/12 G5/6 A5/6 B5/12 | A5/6 G5/6 E5/12 D5/24 | E5/6 G5/6 A5/12 B5/6 D6/6 B5/12 | A5/36 r/12 |
D6/12 B5/6 A5/6 G5/12 E5/12 | G5/6 A5/6 B5/12 A5/24 | E5/6 G5/6 A5/6 G5/6 E5/12 D5/12 | G5/36 r/12 |
[A.bass]
G2/12 D3/12 G2/12 D3/12 | C3/12 G3/12 D3/12 A3/12 | E3/12 B2/12 G2/12 D3/12 | D3/12 A2/12 D3/12 F#3/12 |
G2/12 D3/12 E3/12 B2/12 | C3/12 G3/12 D3/12 A3/12 | C3/12 G2/12 D3/12 A2/12 | G2/12 D3/12 G2/24 |
[A.chords]
G/48 | C/24 D/24 | Em/24 G/24 | D/48 | G/24 Em/24 | C/24 D/24 | C/24 D/24 | G/48 |

[B.lead]
B5/24 A5/12 G5/12 | E5/12 G5/12 A5/24 | B5/12 D6/12 E6/12 D6/12 | B5/36 r/12 | E6/24 D6/12 B5/12 | A5/12 B5/12 D6/24 | B5/6 A5/6 G5/12 E5/12 A5/12 | G5/48 |
[B.bass]
E3/24 B2/24 | C3/24 D3/24 | G2/24 C3/24 | E3/24 B2/24 | C3/24 G2/24 | D3/24 A2/24 | C3/24 D3/24 | G2/48 |
[B.chords]
Em/48 | C/24 D/24 | G/24 C/24 | Em/48 | C/48 | D/48 | C/24 D/24 | G/48 |
`,
  // 水路の昼。箏のせせらぎ
  canal: `
key: Am
meter: 48
bpm: 80

[A.lead]
E5/12 F5/6 E5/6 C5/12 B4/12 | A4/24 B4/12 C5/12 | E5/12 F5/12 A5/12 F5/12 | E5/36 r/12 |
A5/12 B5/6 A5/6 F5/12 E5/12 | C5/12 E5/12 F5/24 | E5/12 C5/12 B4/12 C5/12 | A4/48 |
[A.bass]
A2/24 E3/24 | F3/24 C3/24 | D3/24 F3/24 | A2/24 E3/24 | F3/24 D3/24 | A2/24 F3/24 | A2/24 E3/24 | A2/48 |
[A.chords]
Am/48 | F/48 | Dm/48 | Asus4/48 | F/24 Dm/24 | Am/24 F/24 | Am/24 E/24 | Am/48 |

[B.lead]
B4/12 C5/12 E5/24 | F5/12 E5/12 C5/24 | B4/12 C5/6 B4/6 A4/12 F4/12 | E4/36 r/12 |
A4/12 C5/12 E5/12 F5/12 | A5/24 F5/12 E5/12 | C5/12 B4/12 E5/12 B4/12 | A4/48 |
[B.bass]
E3/24 A2/24 | F3/24 A2/24 | D3/24 F3/24 | E2/48 | A2/24 E3/24 | F3/24 D3/24 | E3/24 E2/24 | A2/48 |
[B.chords]
E/48 | F/48 | Dm/48 | Esus4/48 | Am/48 | F/48 | Am/24 E/24 | Am/48 |
`,
  // 鳥居と石段。一歩ずつの太鼓と笛
  torii: `
key: Dm
meter: 48
bpm: 76

[A.lead]
D5/24 E5/12 G5/12 | A5/36 G5/12 | E5/12 G5/12 A5/12 C6/12 | A5/48 |
C6/24 A5/12 G5/12 | E5/36 D5/12 | E5/12 G5/12 E5/12 C5/12 | D5/48 |
[A.bass]
D3/24 A2/24 | D3/24 A2/24 | C3/24 G2/24 | A2/48 | F3/24 C3/24 | C3/24 G2/24 | A2/48 | D3/48 |
[A.chords]
Dsus4/48 | Dm7/48 | C/48 | Am7/48 | F/48 | C/48 | Am7/48 | Dsus4/48 |

[B.lead]
A4/12 C5/12 D5/24 | E5/12 D5/12 C5/12 A4/12 | G4/12 A4/12 C5/12 D5/12 | E5/48 |
G5/24 E5/12 D5/12 | C5/12 D5/12 E5/24 | D5/12 C5/12 A4/12 C5/12 | D5/48 |
[B.bass]
D3/48 | A2/48 | G2/48 | A2/48 | C3/48 | A2/48 | G2/24 A2/24 | D3/48 |
[B.chords]
Dm7/48 | Am7/48 | Gsus4/48 | Am/48 | C/48 | Am7/48 | Gsus4/48 | Dsus4/48 |
`,
  // 五重塔の夕暮れ。さくら さくら
  pagoda: `
key: Am
meter: 48
bpm: 72

[A.lead]
${sakura}
[A.bass]
${sakuraBass}
[A.chords]
${sakuraCh}
`,
  // 縁日。祭り囃子
  matsuri: `
key: D
meter: 48
bpm: 138

[A.lead]
D5/6 E5/6 G5/12 A5/6 B5/6 A5/12 | B5/6 D6/6 B5/6 A5/6 G5/12 E5/12 | D5/6 E5/6 G5/6 E5/6 D5/12 B4/12 | D5/24 r/12 A5/12 |
B5/12 B5/6 A5/6 G5/6 A5/6 B5/12 | D6/12 E6/6 D6/6 B5/24 | A5/6 B5/6 A5/6 G5/6 E5/6 G5/6 A5/12 | D5/36 r/12 |
[A.bass]
D3/12 r/12 A2/12 r/12 | G2/12 r/12 D3/12 r/12 | D3/12 r/12 G2/12 r/12 | D3/12 A2/12 D3/24 |
G2/12 r/12 D3/12 r/12 | G2/12 r/12 B2/12 r/12 | A2/12 r/12 E3/12 r/12 | D3/12 A2/12 D3/24 |
[A.chords]
Dsus4/48 | G/48 | D/24 G/24 | Dsus4/48 | G/48 | G/24 Bm/24 | Asus4/48 | D/48 |

[B.lead]
A5/24 B5/12 D6/12 | E6/36 D6/12 | B5/12 D6/6 B5/6 A5/12 G5/12 | A5/36 r/12 |
E5/12 G5/12 A5/12 B5/12 | D6/6 B5/6 A5/6 B5/6 D6/24 | B5/12 A5/12 G5/6 E5/6 G5/12 | D5/36 r/12 |
[B.bass]
D3/12 A2/12 D3/12 A2/12 | E3/12 B2/12 E3/12 B2/12 | G2/12 D3/12 G2/12 D3/12 | A2/12 E3/12 A2/12 E3/12 |
E3/12 B2/12 E3/12 B2/12 | G2/12 D3/12 B2/12 F#3/12 | G2/12 D3/12 E3/12 B2/12 | D3/12 A2/12 D3/24 |
[B.chords]
D/48 | Em/48 | G/48 | Asus4/48 | Em/48 | G/24 Bm/24 | G/24 Em/24 | D/48 |
`,
  // 石庭の夜。間を聞かせる
  niwa: `
key: Am
meter: 48
bpm: 56

[A.lead]
r/12 E5/36 | F5/12 E5/24 r/12 | r/24 B4/12 C5/12 | B4/36 r/12 | r/12 A5/36 | F5/24 E5/24 | r/12 C5/12 B4/24 | A4/48 |
[A.counter]
r/48 | r/24 A4/12 E5/12 | r/48 | r/24 E4/12 B4/12 | r/48 | r/24 C5/12 F5/12 | r/48 | r/12 E4/12 A4/24 |
[A.bass]
A2/48 | F3/48 | E3/48 | E2/48 | A2/48 | D3/48 | E2/48 | A2/48 |
[A.chords]
Asus4/48 | Fmaj7/48 | Am/48 | Esus4/48 | Am/48 | Dm7/48 | Esus4/48 | Asus4/48 |
`,
  // 花火。大きく晴れやかに
  win: `
key: D
meter: 48
bpm: 112

[A.lead]
D5/6 E5/6 G5/6 A5/6 B5/12 D6/12 | [G5 D6]/24 [A5 E6]/24 | [F#5 A5 D6]/48 |
[A.bass]
D3/48 | G2/24 A2/24 | D2/48 |
[A.chords]
D/48 | G/24 A/24 | D/48 |
`,
  timeup: `
key: Am
meter: 48
bpm: 60

[A.lead]
E5/24 C5/12 B4/12 | A4/48 |
[A.bass]
F3/48 | A2/48 |
[A.chords]
F/48 | Am/48 |
`,
};

const taiko = ['wadaiko', 'x.......', 0.5];
const plan = {
  fuji: { score: 'fuji', vol: 1.55, loop: 1, form: [
    { s: 'A', lead: [['shakuhachi', 0, 0.9]], bass: [['pad', 12, 0.3]], grid: [['koto', '1...3...', 0.45]] },
    { s: 'B', lead: [['shakuhachi', 0, 0.9]], counter: [['pad', 0, 0.4]], bass: [['cellos', 0, 0.45]], grid: [['koto', '1.3.5.3.', 0.45], ['bonsho', 'x.......|........', 0.35]], grow: true },
    { s: 'A', lead: [['koto', 0, 0.9]], bass: [['pizz', 0, 0.5]], grid: [['koto', '..5...3.', 0.3], ['glock', '.......1', 0.25, 12]] },
  ] },
  train: { score: 'train', vol: 1.55, loop: 0, form: [
    { s: 'A', lead: [['xylophone', 0, 0.8]], bass: [['pizz', 0, 0.8]], grid: [['koto', '.x.x.x.x', 0.28], ['shime', 'x,,,x,,,', 0.3]] },
    { s: 'B', lead: [['fue', 0, 0.7]], bass: [['pizz', 0, 0.8]], grid: [['koto', '13531353', 0.3], ['shime', 'x,x,x,xx', 0.3]] },
    { s: 'A', lead: [['fue', 0, 0.55], ['xylophone', 0, 0.55]], bass: [['cellos', 0, 0.6, 's']], grid: [['koto', '.x.x.x.x', 0.28], ['shime', 'x,,,x,xx', 0.32], ['kane', '..x...x.', 0.18]] },
    { s: 'B', lead: [['violins', 0, 0.6], ['glock', 0, 0.3]], bass: [['pizz', 0, 0.8]], grid: [['koto', '13531353', 0.3], ['shime', 'x,x,x,xx', 0.3]] },
  ] },
  canal: { score: 'canal', vol: 1.55, loop: 0, form: [
    { s: 'A', lead: [['koto', 0, 0.9]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.25]] },
    { s: 'B', lead: [['shakuhachi', 0, 0.7]], bass: [['cellos', 0, 0.4]], grid: [['koto', '13531353', 0.28], ['wood', '......x.|........', 0.35]] },
    { s: 'A', lead: [['fue', 0, 0.45], ['koto', -12, 0.5]], bass: [['pizz', 0, 0.55]], grid: [['koto', '.5.3.5.3', 0.25], ['wood', '....x...|........', 0.3]] },
  ] },
  torii: { score: 'torii', vol: 1.55, loop: 0, form: [
    { s: 'A', lead: [['fue', 0, 0.6]], bass: [['cellos', 0, 0.5]], grid: [['wadaiko', 'x...,...', 0.35], ['kane', '......x.|........', 0.15]] },
    { s: 'B', lead: [['koto', 0, 0.9]], bass: [['pizz', 0, 0.7]], grid: [['pad', '-.......', 0.3], ['wadaiko', 'x.......', 0.35], ['suzu', '....x...', 0.3]] },
    { s: 'A', lead: [['fue', 0, 0.55], ['koto', -12, 0.5]], bass: [['cellos', 0, 0.55]], grid: [['wadaiko', 'x..,x...', 0.4], ['suzu', '..x...x.', 0.22], ['harp', '1.3.5.3.', 0.2]] },
  ] },
  pagoda: { score: 'pagoda', vol: 1.3, loop: 0, form: [
    { s: 'A', from: 0, bars: 10, lead: [['koto', 0, 1]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1...5...', 0.2]] },
    { s: 'A', from: 10, lead: [['koto', 0, 0.9], ['shakuhachi', 12, 0.35]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.25], ['bonsho', 'x.......|........', 0.25]] },
    { s: 'A', from: 0, bars: 10, lead: [['shakuhachi', 0, 0.85]], bass: [['cellos', 0, 0.5]], grid: [['koto', '.3.5.8.5', 0.3], ['pad', '-.......', 0.25]] },
  ] },
  sakura: { score: 'pagoda', loop: 0, speed: 1.12, form: [
    { s: 'A', lead: [['violins', 0, 0.7], ['koto', 0, 0.6]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345432', 0.35], ['choir', '-.......', 0.3], ['glock', '......3.', 0.2, 12]] },
  ] },
  matsuri: { score: 'matsuri', vol: 1.55, loop: 0, form: [
    { s: 'A', lead: [['fue', 0, 0.75]], bass: [['pizz', 0, 0.8]], grid: [['wadaiko', 'x..,x.x.', 0.5], ['shime', ',,x,,,xx', 0.35], ['kane', 'x.xxx.xx', 0.2]] },
    { s: 'B', lead: [['fue', 0, 0.75]], bass: [['pizz', 0, 0.8]], grid: [['wadaiko', 'x.x.x.,,', 0.5], ['shime', ',x,x,x,x', 0.35], ['kane', '..x...x.', 0.22], ['koto', '.x.x.x.x', 0.3]] },
    { s: 'A', lead: [['fue', 0, 0.6], ['xylophone', 0, 0.55]], bass: [['pizz', 0, 0.8]], grid: [['wadaiko', 'x..xx.x.', 0.5], ['shime', ',,x,,xxx', 0.35], ['kane', 'x.xxx.xx', 0.2], ['koto', '.x.x.x.x', 0.3]] },
    { s: 'B', lead: [['trumpet', -12, 0.45], ['fue', 0, 0.5]], bass: [['cellos', 0, 0.6, 's']], grid: [['wadaiko', 'x.x.xxxx', 0.5], ['shime', 'xxxxxxxx', 0.22], ['kane', '..x...x.', 0.22]] },
  ] },
  niwa: { score: 'niwa', vol: 1.25, loop: 0, form: [
    { s: 'A', lead: [['shakuhachi', 0, 0.75]], counter: [['koto', 0, 0.55]], bass: [['pad', 12, 0.25]], grid: [['bonsho', 'x.......|........|........|........', 0.3]] },
    { s: 'A', lead: [['koto', 0, 0.75]], counter: [['glock', 12, 0.25]], bass: [['pad', 12, 0.3]], grid: [['suzu', '........|........|....x...|........', 0.2]] },
  ] },
  win: { score: 'win', fresh: true, last: true, loop: 1, form: [
    { s: 'A', lead: [['violins', 0, 0.8], ['fue', 0, 0.5], ['koto', -12, 0.7]], bass: [['cellos', 0, 0.8]], grid: [['wadaiko', 'x..xx...', 0.6], ['suzu', 'x.x.x.x.', 0.25], ['choir', '-.......', 0.4], ['swell', 'x.......', 0.3]] },
    { s: 'A', lead: [['koto', 0, 0.7]], bass: [['pizz', 0, 0.5]], grid: [['harp', '1.3.5.8.', 0.3], ['wadaiko', 'x.......', 0.35]], loud: 0.6 },
  ] },
  timeup: { score: 'timeup', fresh: true, last: true, form: [{ s: 'A', lead: [['shakuhachi', 0, 0.8]], bass: [['cellos', 0, 0.6]], grid: [['koto', '1.3.5...', 0.4]] }] },
};

const band = {
  koto: { short: { lo: 45, hi: 96, sec: 2, tap: 0.12, parts: [[1, 1, 1.6], [2, 0.7, 1], [3, 0.5, 0.7], [4, 0.35, 0.5], [5, 0.25, 0.35], [7, 0.12, 0.2]] }, seat: [-0.3, 0.55, 0.4], centre: 67 },
  shakuhachi: { long: { lo: 45, hi: 93, sec: 3.6, voices: 1, spread: 0, vib: 18, attack: 0.09, hiss: 0.12, amp: (k) => [0, 1, 0.25, 0.12, 0.05, 0.03][k] || 0 }, seat: [-0.15, 0.5, 0.55], centre: 72 },
  fue: { long: { lo: 60, hi: 100, sec: 2.6, voices: 2, spread: 6, vib: 10, attack: 0.03, hiss: 0.07, amp: (k) => [0, 1, 0.4, 0.22, 0.08, 0.04][k] || 0 }, seat: [0.2, 0.34, 0.4], centre: 81 },
  xylophone: { short: { lo: 55, hi: 108, sec: 0.6, tap: 0.15, parts: [[1, 1, 0.45], [3, 0.35, 0.15], [6.2, 0.12, 0.06]] }, seat: [0.25, 0.4, 0.3], centre: 79 },
  pad: { long: { lo: 40, hi: 84, sec: 5, voices: 6, spread: 20, vib: 3, attack: 0.5, amp: (k, f) => 1 / k / (1 + (f / 1800) ** 2) }, seat: [0, 0.4, 0.55], centre: 62 },
  choir: { long: { lo: 48, hi: 81, sec: 4.5, voices: 8, spread: 16, vib: 12, attack: 0.18, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k }, seat: [0, 0.5, 0.6], centre: 64 },
  wadaiko: { drum: { sec: 1.2, noise: [0.25, 0.08, 0, 0.12], parts: [[0.16, 1, 1], [0.27, 0.5, 0.5], [0.39, 0.25, 0.25]] }, seat: [0, 0.6, 0.45] },
  shime: { drum: { sec: 0.25, noise: [0.3, 0.05, 0.1, 0.5], parts: [[0.75, 0.8, 0.12], [1.2, 0.3, 0.08]] }, seat: [-0.3, 0.3, 0.3] },
  kane: { drum: { sec: 0.5, noise: [0.08, 0.02, 0.8, 1], parts: [[2.9, 0.6, 0.3], [4.13, 0.45, 0.22], [6.7, 0.25, 0.14]] }, seat: [0.4, 0.22, 0.3] },
  suzu: { drum: { sec: 0.6, noise: [0.25, 0.2, 0.85, 1], parts: [[7.3, 0.3, 0.4], [9.1, 0.25, 0.3], [11.8, 0.2, 0.25]] }, seat: [0.35, 0.2, 0.5] },
  bonsho: { drum: { sec: 4, noise: [0.05, 0.03, 0, 0.2], parts: [[0.25, 1, 3.5], [0.502, 0.5, 2.6], [0.69, 0.3, 2], [1.02, 0.2, 1.2]] }, seat: [-0.2, 0.3, 0.7] },
};

// 効果音は場所で鳴らし分けるので、scene で玉の位置を覚える
let at = { x: 0, y: 20, z: 0 };
const hard = (v) => Math.min(v / 9, 1);
const inPagoda = () => at.x > 43 && at.x < 58 && at.z > 29 && at.y > 6.6 && at.y < 17;
const note = (n) => 440 * 2 ** ((n - 69) / 12);
const sounds = {
  // 塔は下の階ほど低い音
  'hit:table': (s, t, v) => {
    if (!inPagoda()) return s.burst(t, 0.06, hard(v) * 0.25, 1600);
    const n = [57, 60, 64, 65, 69, 71, 72, 76][Math.max(0, Math.min(7, Math.floor((at.y - 7) / 1.3)))];
    s.voice('koto', note(n), t, 1.6, 1); s.voice('glass', note(n + 12), t + 0.03, 1.2, 0.35); s.burst(t, 0.08, hard(v) * 0.2, 900);
  },
  bump: (s, t, v) => {
    if (at.x > 93) { s.tone(150, t, 0.12, 0.3, 'sine', 90); s.burst(t, 0.05, 0.15, 900); return; }
    const n = [86, 88, 91, 93, 95, 98][Math.floor(Math.abs(at.x * 3 + at.z * 5)) % 6];
    s.voice('box', note(n), t, 0.6, 0.8); s.tone(note(n) * 2.7, t, 0.05, 0.08, 'triangle');
  },
  'jelly': (s, t) => { s.tone(92, t, 0.7, 0.65, 'sine', 52); s.tone(150, t, 0.25, 0.2, 'sine', 90); s.burst(t, 0.12, 0.4, 500); },
  tip: (s, t) => { s.tone(620, t, 0.12, 0.35, 'triangle', 420); s.burst(t, 0.05, 0.3, 2400); s.burst(t + 0.14, 0.5, 0.16, 1500); },
  float: (s, t) => [69, 71, 72, 76, 77, 81, 83, 84].forEach((n, i) => s.voice('koto', note(n), t + i * 0.085, 1.4, 0.55)),
  sink: (s, t) => { s.burst(t, 0.45, 0.3, 1100); s.voice('harp', note(64), t, 1.2, 0.6); },
  ride: (s, t) => { [79, 83, 86].forEach((n, i) => s.voice('glass', note(n), t + i * 0.16, 0.8, 0.7)); },
  check: (s, t) => [69, 76, 81].forEach((n, i) => s.voice('koto', note(n), t + i * 0.09, 1.1, 0.9)),
  goal: (s, t) => {
    [62, 67, 69, 74, 79, 81, 86].forEach((n, i) => s.voice('koto', note(n), t + i * 0.08, 1.6, 0.8));
    // 打ち上げ花火
    for (let i = 0; i < 5; i++) { const q = t + 0.5 + i * 0.55; s.tone(300 + i * 40, q, 0.4, 0.07, 'sine', 1300 + i * 90); s.tone(110, q + 0.45, 0.5, 0.4, 'sine', 45); s.burst(q + 0.45, 0.5, 0.35, 1800); s.burst(q + 0.62, 0.7, 0.14, 5200); }
  },
};

export default {
  score, plan, band, sounds,
  world: { air: ['birds'], space: 0.35 },
  bridge: { run: 'koto', hold: [['pad', 0.2]], roll: 'wadaiko', swell: 'swell' },
  scene(mode, ball) {
    at = ball;
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'timeup';
    if (mode !== 'play' && mode !== 'pause') return 'fuji';
    if (ball.vy < -6) return null;
    const { x, y, z } = ball;
    if (x >= 93) return 'niwa';
    if (x >= 69) return 'matsuri';
    if (z > 36 && (y < 6.6 || x > 55)) return 'sakura';
    if (z > 29.5) return 'pagoda';
    if (z > 15.5 && x > 44) return 'torii';
    if (x > 38) return 'canal';
    if (x > 16.5) return 'train';
    return 'fuji';
  },
};
