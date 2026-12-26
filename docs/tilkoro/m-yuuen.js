// フチーク「剣闘士の入場」と、ローサス「波濤を越えて」。どちらも旋律は記憶で、譜面と未照合。
export default {
  score: {
    march: `
key: C
meter: 48
bpm: 112

[A.lead]
C6/24 B5/12 A#5/12 | A5/12 G#5/12 A5/12 A#5/12 | A5/12 G#5/12 G5/12 F#5/12 | G5/24 r/12 G5/12 |
A5/6 A#5/6 B5/6 C6/6 C#6/6 C6/6 B5/6 A#5/6 | A5/6 G#5/6 G5/6 F#5/6 F5/12 E5/12 | D5/12 E5/12 F5/12 F#5/12 | G5/24 r/24 |
[A.counter]
E5/48 | F5/48 | D5/48 | E5/48 | F5/48 | D5/48 | B4/48 | D5/24 r/24 |
[A.bass]
C3/24 G2/24 | F2/24 C3/24 | G2/24 D3/24 | C3/24 G2/24 | F2/24 C3/24 | D3/24 A2/24 | G2/24 D3/24 | G2/24 r/24 |
[A.chords]
C/48 | F/48 | G7/48 | C/48 | F/48 | Dm7/48 | G7/48 | G/48 |

[B.lead]
E5/36 G5/12 | C6/48 | B5/24 A5/24 | G5/48 | F5/36 A5/12 | D6/48 | C6/24 B5/24 | C6/48 |
[B.counter]
C5/24 E5/24 | G5/12 F#5/12 F5/12 E5/12 | D5/48 | E5/12 D#5/12 D5/12 C#5/12 | D5/48 | F5/12 E5/12 D#5/12 D5/12 | E5/24 D5/24 | E5/48 |
[B.bass]
C3/24 G2/24 | C3/24 E3/24 | G2/24 D3/24 | C3/24 G2/24 | D3/24 A2/24 | D3/24 F3/24 | G2/24 G2/24 | C3/24 C2/24 |
[B.chords]
C/48 | C/48 | G7/48 | C/48 | Dm/48 | Dm7/48 | C/24 G7/24 | C/48 |
`,
    waves: `
key: G
meter: 36
bpm: 156

[A.lead]
D5/12 C#5/12 D5/12 | B5/36 | _/24 A#5/12 | B5/36 | D5/12 C#5/12 D5/12 | C6/36 | _/24 B5/12 | C6/36 |
D5/12 E5/12 F#5/12 | A5/36 | _/24 G#5/12 | A5/24 F#5/12 | E5/12 F#5/12 G5/12 | A5/24 C6/12 | B5/36 | _/24 r/12 |
[A.bass]
G2/36 | G2/36 | D3/36 | G2/36 | G2/36 | D3/36 | A2/36 | D3/36 |
D3/36 | D3/36 | A2/36 | D3/36 | D3/36 | A2/36 | G2/36 | D3/36 |
[A.chords]
G/36 | G/36 | G/36 | G/36 | G/36 | D7/36 | D7/36 | D7/36 |
D7/36 | D7/36 | D7/36 | D7/36 | D7/36 | D7/36 | G/36 | G/36 |

[B.lead]
B5/24 G5/12 | E6/24 B5/12 | D6/36 | B5/36 | A5/24 F#5/12 | D6/24 A5/12 | C6/36 | A5/36 |
G5/24 E5/12 | C6/24 G5/12 | B5/36 | D6/36 | C6/12 B5/12 A5/12 | F#5/24 A5/12 | G5/36 | _/24 r/12 |
[B.bass]
G2/36 | G2/36 | G2/36 | D3/36 | D3/36 | D3/36 | D3/36 | A2/36 |
C3/36 | C3/36 | G2/36 | G2/36 | D3/36 | D3/36 | G2/36 | G2/36 |
[B.chords]
G/36 | Em/36 | G/36 | G/36 | D7/36 | D7/36 | D7/36 | D7/36 |
C/36 | C/36 | G/36 | G/36 | D7/36 | D7/36 | G/36 | G/36 |
`,
    win: `
key: C
meter: 48
bpm: 116

[A.lead]
G5/6 A5/6 A#5/6 B5/6 C6/12 E6/12 | G6/12 E6/12 [E5 G5 C6]/24 |
[A.bass]
G2/24 C3/24 | G2/24 C2/24 |
[A.chords]
G7/24 C/24 | C/48 |
`,
  },
  plan: {
    // 眠っている切符売り場。手回しのオルゴールだけ
    sleep: { score: 'waves', speed: 0.72, vol: 2.2, form: [
      { s: 'A', lead: [['box', 0, 0.6]], grid: [] },
      { s: 'A', lead: [['box', 0, 0.5]], bass: [['pizz', 0, 0.4]], grid: [['celesta', '.,,', 0.22]] },
    ] },
    // 的当て。行進曲がおそるおそる始まる
    gallery: { score: 'march', speed: 0.92, vol: 1.5, form: [
      { s: 'A', lead: [['clarinet', -12, 0.65]], bass: [['pizz', 0, 0.55]], grid: [['wood', 'x...x...', 0.3]] },
      { s: 'A', lead: [['flute', 0, 0.6]], counter: [['clarinet', -12, 0.3]], bass: [['bassoon', 0, 0.55]], grid: [['accordion', '.x.x', 0.3], ['triangle', '....x...', 0.3]] },
      { s: 'B', lead: [['oboe', 0, 0.6]], bass: [['pizz', 0, 0.55]], grid: [['accordion', '.x.x', 0.3], ['glock', '1.......', 0.2]] },
    ] },
    // 回転木馬。手回しオルガンのワルツ
    carousel: { score: 'waves', form: [
      { s: 'A', lead: [['accordion', 0, 0.75]], bass: [['cellos', 0, 0.55]], grid: [['accordion', '.xx', 0.28]] },
      { s: 'B', lead: [['flute', 0, 0.7], ['accordion', -12, 0.4]], bass: [['pizz', 0, 0.7]], grid: [['harp', '135', 0.3], ['triangle', 'x..', 0.25]] },
      { s: 'A', lead: [['violins', 0, 0.7], ['glock', 0, 0.2]], bass: [['cellos', 0, 0.55]], grid: [['accordion', '.xx', 0.28], ['drum', 'x..', 0.18]] },
    ] },
    // びっくりハウス。曲がよろける
    crooked: { score: 'march', speed: 0.76, vol: 1.5, form: [
      { s: 'A', lead: [['bassoon', -24, 0.75]], bass: [['pizz', 0, 0.5]], grid: [['wood', '..x...,x', 0.35]] },
      { s: 'B', lead: [['clarinet', -12, 0.6]], counter: [['bassoon', -12, 0.35]], bass: [['pizz', 0, 0.5]], grid: [['wood', 'x..x..x.', 0.3]] },
      { s: 'A', lead: [['oboe', -12, 0.5], ['box', 0, 0.35]], bass: [['bassoon', 0, 0.5]], grid: [['celesta', '...5...3', 0.25]] },
    ] },
    // 綿あめの雲。ふんわりしたワルツ
    floss: { score: 'waves', speed: 0.82, form: [
      { s: 'B', lead: [['celesta', 0, 0.75]], bass: [['cellos', 0, 0.4]], grid: [['harp', '135', 0.35]] },
      { s: 'A', lead: [['flute', 0, 0.55]], bass: [['cellos', 0, 0.4]], grid: [['harp', '153', 0.3], ['violins', 'x--', 0.15]] },
    ] },
    // コースター。全員の行進曲
    coaster: { score: 'march', speed: 1.1, fresh: true, form: [
      { s: 'A', lead: [['trumpet', -12, 0.7], ['flute', 0, 0.45]], bass: [['trombone', 0, 0.55]], grid: [['snare', 'x.,,x.,,', 0.4], ['horn', '.x.x', 0.3]], grow: true },
      { s: 'B', lead: [['violins', 0, 0.85], ['horn', -12, 0.45]], counter: [['clarinet', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o...f...', 0.4], ['cymbal', 'x.......', 0.2]] },
      { s: 'A', lead: [['trumpet', -12, 0.75], ['violins', 0, 0.5]], bass: [['trombone', 0, 0.6]], grid: [['snare', 'x.,,x.,,', 0.45], ['drum', 'x...x...', 0.35]] },
    ] },
    // てっぺん。全部の乗り物が回る
    finale: { score: 'march', speed: 1.02, form: [
      { s: 'B', lead: [['violins', 0, 0.85], ['trumpet', -12, 0.55]], counter: [['flute', 12, 0.3]], bass: [['trombone', 0, 0.55]], grid: [['accordion', '.x.x', 0.3], ['glock', '1.3.5.3.', 0.2], ['drum', 'x...x...', 0.3]] },
      { s: 'A', lead: [['horn', -12, 0.6], ['flute', 0, 0.55]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['sleigh', 'x.x.x.x.', 0.2], ['triangle', '..x...x.', 0.3]] },
    ] },
    // 朝もや。ゆっくり思い出すワルツ
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['glock', 0, 0.6], ['violins', 0, 0.75]], bass: [['trombone', 0, 0.5]], grid: [['cymbal', 'X.......', 0.3]] }] },
    morning: { score: 'waves', speed: 0.66, vol: 1.5, form: [
      { s: 'A', lead: [['flute', 0, 0.6]], bass: [['cellos', 0, 0.35]], grid: [['harp', '135', 0.25]] },
      { s: 'B', lead: [['box', 0, 0.55]], bass: [['pizz', 0, 0.4]], grid: [['violins', 'x--', 0.12]] },
    ] },
  },
  band: {
    accordion: { long: { lo: 43, hi: 93, sec: 3, voices: 3, spread: 16, vib: 3, attack: 0.03, amp: (k) => (k % 2 ? 1 : 0.55) / k ** 0.95 }, seat: [0.2, 0.3, 0.35], centre: 64 },
  },
  sounds: {
    goal: (s, t) => { [523, 659, 784, 1047, 1319].forEach((f, i) => s.voice('glass', f, t + i * 0.09, 1.4, 0.8)); [0.7, 1.2, 1.75].forEach((d) => { s.burst(t + d, 0.5, 0.35, 900); s.burst(t + d + 0.12, 0.7, 0.12, 5000); }); },
    check: (s, t) => [784, 988, 1175].forEach((f, i) => s.voice('box', f, t + i * 0.08, 1, 0.8)),
    ride: (s, t) => { for (let i = 0; i < 18; i++) s.burst(t + i * 0.22, 0.04, 0.25, 2200); },
    'hit:fair': (s, t, v) => s.tone(170, t, 0.1, Math.min(v / 9, 1) * 0.3, 'sine', 90),
  },
  world: { air: ['wind', 'crickets'], space: 0.4 },
  scene(mode, ball, was) {
    if (mode === 'won') return 'morning';
    if (mode === 'clear') return 'win';
    if (mode !== 'play') return 'sleep';
    if (ball.vy < -6 && ball.y < -1) return null;
    const { x, y, z } = ball;
    if (x > 30 && y > 6) return 'finale';
    if (x > 28 && z > -9) return 'finale';
    if (z < -12.8 || (x > 22 && z < -9)) return 'coaster';
    if (x > 16 && z < -6) return 'floss';
    if (z < -1.5) return 'crooked';
    if (x > 11.5) return 'carousel';
    if (x > 4) return 'gallery';
    return 'sleep';
  },
};
