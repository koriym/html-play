// 赤い星の温室の曲。旋律は記憶から書き、楽譜と照合していない
// バッハ ブーレ ホ短調(BWV996) → 「埴生の宿」(ビショップ) → パッヘルベル「カノン」
const walk = `
key: Em
meter: 48
bpm: 96

[A.lead]
r/24 E5/12 F#5/12 |
G5/12 F#5/6 E5/6 D#5/12 E5/6 F#5/6 | B4/12 C#5/6 D#5/6 E5/12 D5/6 C5/6 | B4/12 A4/6 G4/6 F#4/12 G4/6 A4/6 | G4/24 E5/12 F#5/12 |
G5/12 F#5/6 E5/6 D#5/12 E5/6 F#5/6 | B4/12 C#5/6 D#5/6 E5/12 D5/6 C5/6 | B4/12 A4/6 G4/6 F#4/12 G4/6 A4/6 | G4/48 |
[A.counter]
r/48 |
B4/24 B4/24 | G4/24 G4/24 | G4/24 D4/24 | D4/24 B4/24 |
B4/24 B4/24 | G4/24 G4/24 | G4/24 D4/24 | D4/48 |
[A.bass]
r/24 E3/24 |
E3/12 G3/12 B2/12 D#3/12 | G3/12 F#3/12 E3/12 A2/12 | D3/12 E3/12 D3/12 D2/12 | G2/24 E3/24 |
E3/12 G3/12 B2/12 D#3/12 | G3/12 F#3/12 E3/12 A2/12 | D3/12 E3/12 D3/12 D2/12 | G2/48 |
[A.chords]
Em/48 |
Em/24 B7/24 | Em/24 Am/24 | G/24 D7/24 | G/24 Em/24 |
Em/24 B7/24 | Em/24 Am/24 | G/24 D7/24 | G/48 |
`;
const swan = `
key: G
meter: 48
bpm: 66

[A.lead]
r/24 G4/12 A4/12 |
B4/18 C5/6 C5/12 D5/12 | D5/12 B4/12 D5/24 | C5/18 B4/6 C5/12 A4/12 | B4/24 G4/12 A4/12 |
B4/18 C5/6 C5/12 D5/12 | D5/12 B4/12 D5/24 | C5/18 B4/6 C5/12 A4/12 | G4/48 |
[A.bass]
r/48 |
G2/24 C3/24 | G2/24 B2/24 | A2/24 D2/24 | G2/24 D3/24 |
G2/24 C3/24 | G2/24 B2/24 | A2/24 D2/24 | G2/48 |
[A.chords]
D7/48 |
G/24 C/24 | G/48 | Am/24 D7/24 | G/48 |
G/24 C/24 | G/48 | Am/24 D7/24 | G/48 |
`;
const canon = `
key: D
meter: 48
bpm: 76

[A.lead]
F#5/24 E5/24 | D5/24 C#5/24 | B4/24 A4/24 | B4/24 C#5/24 |
D5/24 C#5/24 | B4/24 A4/24 | G4/24 F#4/24 | G4/24 E4/24 |
[A.bass]
D3/24 A2/24 | B2/24 F#2/24 | G2/24 D2/24 | G2/24 A2/24 |
D3/24 A2/24 | B2/24 F#2/24 | G2/24 D2/24 | G2/24 A2/24 |
[A.chords]
D/24 A/24 | Bm/24 F#m/24 | G/24 D/24 | G/24 A/24 |
D/24 A/24 | Bm/24 F#m/24 | G/24 D/24 | G/24 A/24 |

[B.lead]
D5/12 F#5/12 A5/12 G5/12 | F#5/12 D5/12 F#5/12 E5/12 | D5/12 B4/12 D5/12 A5/12 | G5/12 B5/12 A5/12 G5/12 |
F#5/12 D5/12 E5/12 C#6/12 | D6/12 F#6/12 A6/12 A5/12 | B5/12 G5/12 A5/12 F#5/12 | D5/12 D6/12 C#6/24 |
[B.counter]
F#4/24 E4/24 | D4/24 C#4/24 | B3/24 A3/24 | B3/24 C#4/24 |
D4/24 C#4/24 | B3/24 A3/24 | G3/24 F#3/24 | G3/24 E3/24 |
[B.bass]
D3/24 A2/24 | B2/24 F#2/24 | G2/24 D2/24 | G2/24 A2/24 |
D3/24 A2/24 | B2/24 F#2/24 | G2/24 D2/24 | G2/24 A2/24 |
[B.chords]
D/24 A/24 | Bm/24 F#m/24 | G/24 D/24 | G/24 A/24 |
D/24 A/24 | Bm/24 F#m/24 | G/24 D/24 | G/24 A/24 |
`;
const win = `
key: D
meter: 48
bpm: 84

[A.lead]
D5/12 F#5/12 A5/12 G5/12 | F#5/12 D5/12 F#5/12 E5/12 | D5/12 F#5/12 A5/12 C#6/12 | [F#5 A5 D6]/48 |
[A.bass]
D3/24 A2/24 | B2/24 F#2/24 | G2/24 A2/24 | D2/48 |
[A.chords]
D/24 A/24 | Bm/24 F#m/24 | G/24 A/24 | D/48 |
`;

export default {
  score: { walk, swan, canon, win },
  plan: {
    // 着陸台：小さな足取りのブーレ。探査車に乗ると足音が増える
    walk: { vol: 1.5, form: [
      { s: 'A', lead: [['bassoon', -12, 0.7]], bass: [['pizz', 0, 0.55]], grid: [['snare', ',.,.,.,.', 0.2]] },
      { s: 'A', lead: [['clarinet', 0, 0.65]], counter: [['horn', -12, 0.25]], bass: [['cellos', 0, 0.45]], grid: [['timpani', 'o...o...', 0.3], ['snare', ',.,.,.,.', 0.2]] },
      { s: 'A', grow: true, lead: [['trumpet', 0, 0.55], ['violins', 0, 0.45]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.55], ['pizz', 0, 0.35]], grid: [['timpani', 'o..o.o..', 0.4], ['harp', '13531353', 0.22], ['triangle', '....x...', 0.2]] },
    ] },
    // 弱い重力の谷と氷の洞窟：ふるさとの歌。ハープが波になる
    swan: { vol: 1.4, form: [
      { s: 'A', lead: [['cellos', -12, 0.85]], bass: [['cellos', 0, 0.3]], grid: [['harp', '13585358', 0.3]] },
      { s: 'A', lead: [['flute', 12, 0.5], ['celesta', 12, 0.35]], bass: [['cellos', 0, 0.35]], grid: [['harp', '12345432', 0.25], ['glock', '1...5...', 0.12]] },
    ] },
    // 朝日の板から温室へ：同じ低音の上に声が重なっていく
    canon: { vol: 1.6, fresh: true, form: [
      { s: 'A', lead: [['violins', 0, 0.6]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1358', 0.3], ['celesta', '....5...', 0.2, 12]] },
      { s: 'B', grow: true, lead: [['flute', 0, 0.6], ['violins', -12, 0.35]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.55], ['pizz', 0, 0.35]], grid: [['harp', '13585313', 0.25], ['glock', '1...3...', 0.15, 12], ['triangle', 'x.......', 0.15]] },
    ] },
    win: { vol: 1.3, fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.65], ['flute', 0, 0.4], ['glock', 0, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '13585858', 0.3], ['horn', 'x---', 0.35], ['timpani', '......oo', 0.3], ['cymbal', 'x.......', 0.12]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'swan';
    if (b.x <= 1.8 && b.z < -5) return 'canon';
    if (b.z < 22 && b.x < 28) return 'swan';
    return 'walk';
  },
  sounds: {
    'tick': (s, t) => s.tone(950, t, 0.05, 0.14, 'triangle', 700),
    // 板が起きて、かちりと止まる
    clack: (s, t) => { s.burst(t, 0.05, 0.22, 2400); s.tone(392, t, 0.25, 0.12, 'sine', 784); },
    check: (s, t) => [784, 988, 1319].forEach((f, i) => s.tone(f, t + i * 0.09, 0.45, 0.1, 'sine')),
    hit: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(1500, t, 0.09, k * 0.14, 'sine', 900); s.burst(t, 0.04, k * 0.2, 3000); },
    // 噴気孔に押し上げられる
    jelly: (s, t) => { s.burst(t, 0.9, 0.3, 900); s.tone(180, t, 0.9, 0.16, 'sine', 620); },
    float: (s, t) => { s.burst(t, 1.2, 0.3, 1400); s.tone(260, t, 1, 0.09, 'sine', 620); },
    ride: (s, t) => { s.burst(t, 1.6, 0.25, 300); s.tone(82, t, 1.5, 0.18, 'sawtooth', 110); },
    ding: (s, t) => s.tone(1568, t, 0.4, 0.1, 'sine'),
    gust: (s, t) => s.burst(t, 0.9, 0.2, 1500),
    fall: (s, t) => s.tone(900, t, 0.7, 0.14, 'sine', 180),
    // 氷がとけて水になり、鈴が上っていく
    goal: (s, t) => { s.burst(t, 1.6, 0.18, 1800); [587, 740, 880, 1175, 1480, 1760].forEach((f, i) => s.tone(f, t + i * 0.11, 0.8, 0.09, 'sine')); },
    timeup: (s, t) => [0, 0.3, 0.6].forEach((d) => s.tone(440, t + d, 0.2, 0.2, 'square', 330)),
  },
  world: { air: ['wind'], space: 0.55 },
  bridge: { run: 'harp', hold: [['pizz', 0.2]], swell: 'swell' },
};
