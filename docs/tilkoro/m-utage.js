// イッポリトフ＝イワノフ「コーカサスの風景」第1組曲から「峡谷にて」「酋長の行列」。旋律は記憶で書き、楽譜と照らしていない。
export default {
  score: { main: `
key: Am
meter: 48
bpm: 72

[A.lead]
E5/24 A5/12 E5/12 | D5/6 E5/6 F5/12 E5/24 | C5/12 D5/12 E5/18 D5/6 | C5/12 B4/12 A4/24 |
E5/12 G5/12 A5/24 | G5/6 A5/6 B5/12 A5/24 | F5/12 E5/12 D5/12 C5/12 | B4/24 A4/24 |
[A.echo]
r/48 | r/48 | r/24 E4/12 A4/12 | r/48 | r/48 | r/48 | r/24 A4/12 G4/12 | r/48 |
[A.bass]
A2/24 E3/24 | D3/24 A2/24 | A2/24 E3/24 | E3/24 A2/24 | C3/24 A2/24 | E3/24 A2/24 | D3/24 F3/24 | E3/24 A2/24 |
[A.chords]
Am/48 | Dm/24 Am/24 | C/24 Em/24 | E/24 Am/24 | C/24 Am/24 | Em/24 Am/24 | Dm/48 | E/24 Am/24 |

[B.lead]
A4/12 E5/12 E5/6 F5/6 E5/12 | D5/12 E5/12 C5/24 | D5/12 C5/6 D5/6 E5/12 D5/12 | C5/12 B4/12 A4/24 |
A5/12 G#5/6 A5/6 E5/24 | F5/12 E5/6 F5/6 D5/24 | C5/12 D5/12 E5/12 G#4/12 | A4/48 |
[B.bass]
A2/24 E3/24 | A2/24 A2/24 | D3/24 E3/24 | E3/24 A2/24 | A2/24 C3/24 | D3/24 F3/24 | A2/24 E3/24 | A2/48 |
[B.chords]
Am/48 | Am/48 | Dm/24 E/24 | E/24 Am/24 | Am/24 C/24 | Dm/48 | Am/24 E/24 | Am/48 |

[M.lead]
C5/18 C5/6 C5/12 E5/12 | G5/24 E5/24 | F5/12 E5/12 D5/12 F5/12 | E5/48 |
C5/18 C5/6 C5/12 E5/12 | A5/24 G5/24 | F5/12 E5/6 F5/6 D5/12 B4/12 | C5/48 |
G5/18 G5/6 G5/12 C6/12 | B5/24 G5/24 | A5/12 G5/12 F5/12 E5/12 | D5/48 |
C5/18 C5/6 E5/12 G5/12 | C6/24 A5/24 | G5/12 F5/12 E5/12 D5/12 | C5/48 |
[M.bass]
C3/12 G2/12 C3/12 G2/12 | C3/12 G2/12 C3/12 G2/12 | F2/12 C3/12 F2/12 C3/12 | C3/12 G2/12 C3/12 G2/12 |
C3/12 G2/12 C3/12 G2/12 | F2/12 C3/12 C3/12 G2/12 | F2/12 C3/12 G2/12 D3/12 | C3/12 G2/12 C3/24 |
C3/12 G2/12 C3/12 G2/12 | G2/12 D3/12 G2/12 D3/12 | F2/12 C3/12 F2/12 C3/12 | G2/12 D3/12 G2/12 D3/12 |
C3/12 G2/12 C3/12 G2/12 | F2/12 C3/12 F2/12 C3/12 | G2/12 D3/12 G2/12 D3/12 | C3/12 G2/12 C3/24 |
[M.chords]
C/48 | C/48 | F/24 Dm/24 | C/48 | C/48 | F/24 C/24 | F/24 G/24 | C/48 |
C/48 | G/48 | F/48 | G/48 | C/48 | F/48 | G/48 | C/48 |
`, win: `
key: C
meter: 48
bpm: 100

[A.lead]
G5/18 G5/6 C6/12 E6/12 | C6/48 |
[A.bass]
C3/12 G2/12 C3/12 G2/12 | C3/48 |
[A.chords]
C/48 | C/48 |
` },
  plan: {
    // 朝の村。遠くの笛から
    main: { vol: 0.95, form: [
      { s: 'A', lead: [['oboe', 0, 0.85]], echo: [['horn', -12, 0.45]], bass: [['pizz', 0, 0.4]], grid: [['harp', '1...3...', 0.4]] },
      { s: 'B', lead: [['clarinet', 0, 0.8]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.45]] },
    ] },
    // 白い牛の背。角笛と弦
    pasture: { score: 'main', speed: 1.06, vol: 1, form: [
      { s: 'A', lead: [['horn', -12, 0.85], ['flute', 0, 0.4]], echo: [['oboe', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['violins', '3-------', 0.3], ['harp', '1.5.3.5.', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.75]], bass: [['cellos', 0, 0.6]], grid: [['pizz', '.3.5.3.5', 0.35]] },
    ] },
    // 川と雨。峡谷の呼びかけ
    river: { score: 'main', speed: 0.96, vol: 0.95, form: [
      { s: 'B', lead: [['oboe', 0, 0.8]], bass: [['cellos', 0, 0.5]], grid: [['harp', '13531353', 0.45], ['celesta', '..5...3.', 0.3]] },
      { s: 'A', lead: [['cellos', -24, 0.85]], echo: [['flute', 12, 0.4]], bass: [['pizz', 0, 0.45]], grid: [['harp', '13531353', 0.45]] },
    ] },
    // ぶどう畑から町。行列の歩み
    march: { score: 'main', speed: 1.5, vol: 0.95, form: [
      { s: 'M', from: 0, bars: 8, lead: [['clarinet', 0, 0.85]], bass: [['pizz', 0, 0.75]], grid: [['pizz', '.3.5.3.5', 0.35], ['tambourine', '..x...x.', 0.3]] },
      { s: 'M', from: 8, bars: 8, lead: [['oboe', 0, 0.75], ['flute', 12, 0.4]], bass: [['bassoon', 0, 0.55]], grid: [['pizz', '.3.5.3.5', 0.4], ['drum', 'x...x...', 0.3]] },
    ] },
    // 長い食卓。皆で
    table: { score: 'main', speed: 1.4, vol: 1.05, form: [
      { s: 'M', from: 8, bars: 8, lead: [['violins', 0, 0.9], ['trumpet', 0, 0.45], ['glock', 12, 0.25]], bass: [['cellos', 0, 0.7], ['timpani', 0, 0.35]], grid: [['horn', '3---5---', 0.35], ['tambourine', '..x...x.', 0.3]] },
      { s: 'M', from: 0, bars: 8, lead: [['horn', -12, 0.85], ['clarinet', 0, 0.5]], bass: [['pizz', 0, 0.7]], grid: [['harp', '13531353', 0.4]] },
    ] },
    win: { fresh: true, last: true, form: [
      { s: 'A', lead: [['violins', 0, 0.9], ['trumpet', -12, 0.5], ['glock', 0, 0.35]], bass: [['cellos', 0, 0.8], ['timpani', 0, 0.5]], grid: [['harp', '13531353', 0.5]] },
    ] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (b.x > 68 && b.z > 68 && b.y < 2.9) return 'table';
    if (b.z > 43 && b.x > 49.5) return 'march';
    if (b.z > 31.5 && b.y < 9.4) return 'river';
    return b.x > 18 ? 'pasture' : 'main';
  },
  sounds: { goal: (s, t) => [523, 659, 784, 1047].forEach((f, i) => s.voice('harp', f, t + i * 0.09, 1.2, 0.8)) },
  world: { air: ['wind', 'birds'], space: 0.45 },
};
