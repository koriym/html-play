// モーツァルト「トルコ行進曲」(ピアノ・ソナタ K.331 第3楽章)と、デーカー「デイジー・ベル」。どちらも旋律は記憶で、譜面と未照合。
export default {
  score: {
    turca: `
key: Am
meter: 24
bpm: 104

[A.lead]
r/12 B4/3 A4/3 G#4/3 A4/3 | C5/12 D5/3 C5/3 B4/3 C5/3 | E5/12 F5/3 E5/3 D#5/3 E5/3 | B5/3 A5/3 G#5/3 A5/3 B5/3 A5/3 G#5/3 A5/3 |
C6/12 A5/6 C6/6 | B5/6 A5/6 G5/6 A5/6 | B5/6 A5/6 G5/6 A5/6 | B5/6 A5/6 G5/6 F#5/6 | E5/24 |
[A.counter]
r/24 | A4/12 r/12 | C5/12 r/12 | C5/24 |
E5/24 | G4/24 | G4/24 | E4/12 D#4/12 | E4/24 |
[A.bass]
r/24 | A2/6 E3/6 A2/6 E3/6 | A2/6 E3/6 A2/6 E3/6 | A2/6 E3/6 A2/6 E3/6 |
A2/6 E3/6 A2/6 E3/6 | E2/6 B2/6 E2/6 B2/6 | E2/6 B2/6 E2/6 B2/6 | B2/6 B2/6 B2/6 B2/6 | E2/24 |
[A.chords]
Am/24 | Am/24 | Am/24 | Am/24 | Am/24 | Em/24 | Em/24 | Em/12 B7/12 | Em/24 |
`,
    janissary: `
key: A
meter: 24
bpm: 112

[A.lead]
r/12 A5/6 B5/6 | C#6/12 C#6/12 | C#6/6 B5/6 A5/6 B5/6 | C#6/6 B5/6 A5/6 G#5/6 |
F#5/12 A5/6 B5/6 | C#6/12 C#6/12 | C#6/6 B5/6 A5/6 B5/6 | C#6/6 B5/6 A5/6 G#5/6 | F#5/24 |
[A.counter]
r/24 | E5/12 E5/12 | E5/12 D5/12 | E5/24 |
C#5/24 | E5/12 E5/12 | E5/12 D5/12 | E5/12 E5/12 | C#5/24 |
[A.bass]
r/24 | [A2 E3]/6 [A2 E3]/6 [A2 E3]/6 [A2 E3]/6 | A2/6 E3/6 E2/6 E3/6 | A2/6 E3/6 A2/6 E3/6 |
F#2/6 C#3/6 F#2/6 C#3/6 | A2/6 E3/6 A2/6 E3/6 | A2/6 E3/6 E2/6 E3/6 | A2/6 E3/6 C#3/6 G#2/6 | F#2/24 |
[A.chords]
A/24 | A/24 | A/12 E/12 | A/24 | F#m/24 | A/24 | A/12 E/12 | A/12 C#7/12 | F#m/24 |
`,
    morning: `
key: G
meter: 36
bpm: 172

[A.lead]
D6/36 | B5/36 | G5/36 | D5/36 | E5/12 F#5/12 G5/12 | E5/24 G5/12 | D5/36 | _/36 | A5/36 | D6/36 | B5/36 | G5/36 | E5/12 F#5/12 G5/12 | A5/24 B5/12 | A5/36 | _/24 B5/12 |
[A.counter]
[B4 D4]/36 | [B4 D4]/36 | [B4 D4]/36 | [B4 D4]/36 | [E4 G4]/36 | [E4 G4]/36 | [B4 D4]/36 | [B4 D4]/36 | [F#4 A4]/36 | [F#4 A4]/36 | [B4 D4]/36 | [B4 D4]/36 | [C#4 G4]/36 | [C#4 G4]/36 | [F#4 C5]/36 | [F#4 C5]/36 |
[A.bass]
G2/36 | G2/36 | G2/36 | G2/36 | C3/36 | C3/36 | G2/36 | G2/36 | D3/36 | D3/36 | G2/36 | G2/36 | A2/36 | A2/36 | D3/36 | D3/36 |
[A.chords]
G/36 | G/36 | G/36 | G/36 | C/36 | C/36 | G/36 | G/36 | D/36 | D/36 | G/36 | G/36 | A7/36 | A7/36 | D7/36 | D7/36 |

[B.lead]
B5/12 C6/12 B5/12 | A5/12 D6/12 B5/12 | A5/12 G5/24 | _/24 A5/12 | B5/24 G5/12 | E5/24 G5/12 | E5/12 D5/24 | _/24 D5/12 | G5/24 B5/12 | A5/24 D5/12 | G5/24 B5/12 | A5/12 B5/12 C6/12 | D6/12 B5/12 G5/12 | A5/24 D5/12 | G5/36 | _/36 |
[B.counter]
[B4 D4]/36 | [F#4 C5]/36 | [B4 D4]/36 | [F#4 C5]/36 | [B4 D4]/36 | [E4 G4]/36 | [B4 D4]/36 | [B4 D4]/36 | [B4 D4]/36 | [F#4 C5]/36 | [B4 D4]/36 | [F#4 C5]/36 | [B4 D4]/36 | [F#4 C5]/36 | [B4 D4]/36 | [B4 D4]/36 |
[B.bass]
G2/36 | D3/36 | G2/36 | D3/36 | G2/36 | C3/36 | G2/36 | G2/36 | G2/36 | D3/36 | G2/36 | D3/36 | G2/36 | D3/36 | G2/36 | G2/36 |
[B.chords]
G/36 | D7/36 | G/36 | D7/36 | G/36 | C/36 | G/36 | G/36 | G/36 | D7/36 | G/36 | D7/36 | G/36 | D7/36 | G/36 | G/36 |

`,
    win: `
key: G
meter: 36
bpm: 160

[A.lead]
D6/36 | B5/36 | G5/24 A5/12 | [B5 D6 G6]/36 |
[A.counter]
[B4 D5]/36 | [B4 D5]/36 | [C5 D5]/36 | [B4 D5 G5]/36 |
[A.bass]
G2/36 | G2/36 | D2/36 | G2/36 |
[A.chords]
G/36 | G/36 | D7/36 | G/36 |
`,
  },
  plan: {
    // 夜: 谷の向こうから、小さく行進曲
    night: { score: 'turca', speed: 0.9, vol: 0.85, form: [
      { s: 'A', lead: [['clarinet', -12, 0.6]], bass: [['pizz', 0, 0.45]], grid: [] },
      { s: 'A', lead: [['flute', 0, 0.45]], bass: [['pizz', 0, 0.45]], grid: [['drum', 'x...x...', 0.12]] },
      { s: 'A', lead: [['bassoon', -24, 0.6]], counter: [['clarinet', 0, 0.3]], bass: [['pizz', 0, 0.45]], grid: [['harp', '1.3.5.3.', 0.25]] },
    ] },
    // 地下の町: ろうそくの部屋で、そっと
    under: { score: 'turca', speed: 0.76, vol: 0.95, form: [
      { s: 'A', lead: [['celesta', 0, 0.6]], bass: [['cellos', 0, 0.35]], grid: [] },
      { s: 'A', lead: [['clarinet', -12, 0.6]], counter: [['bassoon', -12, 0.35]], bass: [['pizz', 0, 0.55]], grid: [['box', '....5...', 0.25]] },
      { s: 'A', lead: [['box', 0, 0.55]], bass: [['pizz', 0, 0.55]], grid: [['violins', 'x-------', 0.15]] },
    ] },
    // 夜明け: 空のワルツを笛とオーボエで
    dawn: { score: 'morning', fresh: true, form: [
      { s: 'A', lead: [['flute', 0, 0.75]], counter: [['clarinet', 0, 0.3]], bass: [['cellos', 0, 0.35]], grid: [] },
      { s: 'B', lead: [['oboe', -12, 0.7]], counter: [['clarinet', 0, 0.3]], bass: [['cellos', 0, 0.35]], grid: [['harp', '.,,', 0.3]] },
      { s: 'A', lead: [['flute', 0, 0.7], ['glock', 0, 0.15]], counter: [['violins', 0, 0.3]], bass: [['pizz', 0, 0.55]], grid: [['harp', '135', 0.35]] },
      { s: 'B', lead: [['oboe', -12, 0.65], ['flute', 0, 0.3]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['harp', '.,,', 0.35], ['triangle', 'x..', 0.25]] },
    ] },
    // 気球が浮く: 弦が加わって大きくふくらむ
    ride: { score: 'morning', fresh: true, form: [
      { s: 'A', grow: true, lead: [['violins', -12, 0.7]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135', 0.4], ['timpani', 'r..', 0.18]] },
      { s: 'B', lead: [['violins', 0, 0.85], ['flute', 0, 0.35]], counter: [['horn', -12, 0.6]], bass: [['cellos', 0, 0.7], ['timpani', 0, 0.35]], grid: [['harp', '135635', 0.5], ['swell', 'x.....', 0.35]] },
    ] },
    // 雲の上: 長調の行進曲を、打楽器と金管を足して全員で
    sky: { score: 'janissary', fresh: true, form: [
      { s: 'A', lead: [['violins', -12, 0.8], ['flute', 0, 0.45]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.65]], grid: [['tambourine', 'x.xx', 0.35], ['triangle', '..x.', 0.3], ['drum', 'x...', 0.3]] },
      { s: 'A', lead: [['trumpet', -12, 0.65], ['flute', 0, 0.4]], counter: [['violins', 0, 0.4]], bass: [['cellos', 0, 0.65], ['trombone', 0, 0.3]], grid: [['cymbal', 'x.......', 0.22], ['drum', 'x.x.', 0.3], ['tambourine', 'xxxx', 0.25]] },
      { s: 'A', lead: [['clarinet', -12, 0.65], ['glock', 0, 0.3]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1.5.3.5.', 0.35], ['triangle', 'x..x', 0.25]] },
      { s: 'A', lead: [['violins', 0, 0.85], ['trumpet', -12, 0.5]], counter: [['horn', -12, 0.55]], bass: [['cellos', 0, 0.7], ['timpani', 0, 0.35]], grid: [['cymbal', 'x.......', 0.22], ['snare', '..xx', 0.2], ['tambourine', 'x.xx', 0.3]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.85], ['trumpet', -12, 0.45], ['glock', 0, 0.35]], counter: [['horn', -12, 0.55]], bass: [['cellos', 0, 0.7], ['timpani', 0, 0.45]], grid: [['harp', '135', 0.55], ['cymbal', 'x..', 0.3]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'night';
    if (ball.y > 8.6) return 'sky';
    if (ball.y > 2) return 'ride';
    const depth = ball.x + ball.z;
    return depth > 34 ? 'night' : depth > 4 ? 'under' : 'dawn';
  },
  world: { air: ['wind', 'birds'], space: 0.45 },
};
