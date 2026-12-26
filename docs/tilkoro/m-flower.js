// 種の一年の曲。どれも自作の旋律。場所(季節)ごとに調・拍子・楽器が替わる
export default {
  score: {
    winter: `
key: Am
meter: 48
bpm: 84

[A.lead]
E5/12 A5/12 B5/12 C6/12 | B5/24 E5/24 | D5/12 F5/12 A5/24 | G#5/36 r/12 | E5/12 A5/12 B5/12 C6/12 | E6/24 C6/24 | B5/12 A5/12 F5/12 G#5/12 | A5/48 |
[A.bass]
A2/48 | E2/48 | D3/48 | E2/48 | A2/48 | C3/48 | D3/24 E3/24 | A2/48 |
[A.chords]
Am/48 | Em/48 | Dm/48 | E/48 | Am/48 | C/48 | Dm/24 E/24 | Am/48 |

[B.lead]
F5/24 E5/12 D5/12 | E5/36 C5/12 | D5/24 C5/12 B4/12 | B4/48 | C5/12 E5/12 A5/24 | G5/24 F5/12 E5/12 | D5/12 E5/12 F5/12 G#5/12 | A5/48 |
[B.bass]
D3/48 | A2/48 | D3/24 G2/24 | E2/48 | A2/48 | C3/24 F2/24 | D3/24 E2/24 | A2/48 |
[B.chords]
Dm/48 | Am/48 | Dm/24 G7/24 | E/48 | Am/48 | C/24 F/24 | Dm/24 E7/24 | Am/48 |
`,
    spring: `
key: F
meter: 48
bpm: 116

[A.lead]
C5/12 F5/12 G5/12 A5/12 | C6/24 A5/24 | Bb5/12 A5/12 G5/12 D5/12 | G5/36 r/12 | C5/12 F5/12 G5/12 A5/12 | C6/12 D6/12 C6/12 A5/12 | Bb5/12 A5/12 G5/12 E5/12 | F5/48 |
[A.bass]
F2/24 C3/24 | A2/24 C3/24 | G2/24 D3/24 | C3/24 G2/24 | F2/24 C3/24 | F2/24 A2/24 | G2/24 C3/24 | F2/24 C3/24 |
[A.chords]
F/48 | F/48 | Gm7/48 | C7/48 | F/48 | F/24 Am/24 | Gm7/24 C7/24 | F/48 |

[B.lead]
D5/12 F5/12 Bb5/24 | A5/12 G5/12 F5/24 | E5/12 G5/12 C6/24 | A5/36 r/12 | D6/24 C6/12 Bb5/12 | A5/24 F5/24 | G5/12 A5/12 Bb5/12 E5/12 | F5/48 |
[B.bass]
Bb2/48 | F2/48 | C3/48 | F2/24 C3/24 | Bb2/48 | F2/48 | G2/24 C3/24 | F2/48 |
[B.chords]
Bb/48 | F/48 | C/48 | F/48 | Bb/48 | F/48 | Gm7/24 C7/24 | F/48 |
`,
    pond: `
key: D
meter: 48
bpm: 96

[A.lead]
F#5/24 A5/24 | B5/12 A5/12 F#5/24 | G5/24 B5/24 | A5/48 | D6/24 C#6/12 B5/12 | A5/24 F#5/24 | G5/12 F#5/12 E5/12 C#5/12 | D5/48 |
[A.bass]
D3/48 | B2/48 | G2/48 | A2/48 | G2/48 | D3/48 | E3/24 A2/24 | D3/48 |
[A.chords]
D/48 | Bm/48 | G/48 | A/48 | G/48 | D/48 | Em7/24 A7/24 | D/48 |

[B.lead]
B5/12 D6/12 F#5/24 | A5/12 C#6/12 E5/24 | G5/12 B5/12 D5/24 | F#5/48 | B5/24 G5/24 | A5/24 F#5/24 | G5/24 E5/12 C#5/12 | D5/48 |
[B.bass]
B2/48 | A2/48 | G2/48 | D3/48 | G2/48 | D3/48 | A2/48 | D3/48 |
[B.chords]
Bm/48 | A/48 | G/48 | D/48 | G/48 | D/48 | A7/48 | D/48 |
`,
    summer: `
key: G
meter: 48
bpm: 132

[A.lead]
D5/6 G5/6 B5/12 D6/12 B5/12 | C6/12 A5/12 E5/24 | D5/6 F#5/6 A5/12 C6/12 A5/12 | B5/36 r/12 | D5/6 G5/6 B5/12 D6/12 B5/12 | E6/12 C6/12 G5/24 | A5/12 B5/12 C6/12 F#5/12 | G5/36 r/12 |
[A.bass]
G2/24 D3/24 | A2/24 E3/24 | D3/24 A2/24 | G2/24 D3/24 | G2/24 B2/24 | C3/24 G2/24 | D3/24 A2/24 | G2/48 |
[A.chords]
G/48 | Am/48 | D7/48 | G/48 | G/48 | C/48 | D7/48 | G/48 |
`,
    autumn: `
key: Em
meter: 36
bpm: 112

[A.lead]
B4/12 E5/12 G5/12 | F#5/24 E5/12 | D5/12 F#5/12 A5/12 | G5/36 | C5/12 E5/12 A5/12 | G5/24 E5/12 | F#5/12 E5/12 D#5/12 | E5/36 |
[A.bass]
E2/36 | E2/36 | D3/36 | G2/36 | A2/36 | E2/36 | B2/36 | E2/36 |
[A.chords]
Em/36 | Em/36 | D/36 | G/36 | Am/36 | Em/36 | B7/36 | Em/36 |
`,
    fly: `
key: C
meter: 36
bpm: 160

[A.lead]
G5/36 | E6/24 D6/12 | C6/36 | A5/24 G5/12 | A5/36 | F6/24 E6/12 | D6/36 | _/36 | G5/36 | E6/24 D6/12 | C6/12 D6/12 E6/12 | G6/36 | F6/24 E6/12 | D6/24 B5/12 | C6/36 | _/36 |
[A.counter]
E5/36 | G5/36 | E5/36 | C5/36 | C5/36 | A5/36 | B5/36 | G5/36 | E5/36 | G5/36 | A5/36 | B5/36 | A5/36 | G5/36 | E5/36 | E5/36 |
[A.bass]
C3/36 | C3/36 | A2/36 | F2/36 | F2/36 | F2/36 | G2/36 | G2/36 | C3/36 | C3/36 | A2/36 | E3/36 | F2/36 | G2/36 | C3/36 | C3/36 |
[A.chords]
C/36 | C/36 | Am/36 | F/36 | F/36 | F/36 | G/36 | G7/36 | C/36 | C/36 | Am/36 | Em/36 | F/36 | G7/36 | C/36 | C/36 |
`,
    dusk: `
key: C
meter: 48
bpm: 76

[A.lead]
E5/24 G5/24 | C6/36 A5/12 | G5/24 E5/24 | D5/48 | F5/24 A5/24 | G5/24 E5/12 C5/12 | D5/24 E5/12 D5/12 | C5/48 |
[A.bass]
C3/48 | F2/48 | C3/48 | G2/48 | F2/48 | C3/48 | G2/48 | C3/48 |
[A.chords]
C/48 | F/48 | C/48 | G/48 | F/48 | C/48 | G7/48 | C/48 |
`,
    win: `
key: C
meter: 48
bpm: 112

[A.lead]
C5/6 E5/6 G5/6 C6/6 E6/24 | F6/12 E6/12 D6/12 G6/12 | E6/48 | [E5 G5 C6]/48 |
[A.bass]
C3/48 | F2/24 G2/24 | C3/48 | C2/48 |
[A.chords]
C/48 | F/24 G/24 | C/48 | C/48 |
`,
  },
  plan: {
    winter: { vol: 1.5, form: [
      { s: 'A', lead: [['box', 0, 0.8]], grid: [['harp', '1...3...', 0.3]] },
      { s: 'B', lead: [['celesta', 0, 0.75]], bass: [['cellos', 0, 0.4]], grid: [['box', '1.3.5.3.', 0.2]] },
      { s: 'A', lead: [['clarinet', -12, 0.6], ['glock', 0, 0.2]], bass: [['cellos', 0, 0.45]], grid: [['harp', '13531353', 0.25]] },
    ] },
    spring: { vol: 1.4, fresh: true, form: [
      { s: 'A', lead: [['flute', 0, 0.8]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.4]] },
      { s: 'B', lead: [['oboe', 0, 0.65]], bass: [['cellos', 0, 0.45]], grid: [['pizz', '.x.x.x.x', 0.3], ['triangle', 'x.......', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.6], ['glock', 0, 0.25]], bass: [['pizz', 0, 0.65]], grid: [['harp', '13531353', 0.35]] },
    ] },
    pond: { vol: 1.4, form: [
      { s: 'A', lead: [['clarinet', 0, 0.65]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12345654', 0.4]] },
      { s: 'B', lead: [['flute', 0, 0.7]], bass: [['cellos', 0, 0.45]], grid: [['harp', '13531353', 0.35], ['celesta', '....x...', 0.2]] },
      { s: 'A', lead: [['violins', 0, 0.65], ['celesta', 0, 0.2]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345654', 0.35], ['horn', 'x.......', 0.25]] },
    ] },
    summer: { vol: 1.3, form: [
      { s: 'A', lead: [['xylophone', 0, 0.75], ['clarinet', -12, 0.4]], bass: [['pizz', 0, 0.75]], grid: [['pizz', '.x.x.x.x', 0.3], ['tambourine', 'x,x,x,x,', 0.35]] },
      { s: 'A', lead: [['trumpet', -12, 0.6], ['flute', 0, 0.35]], bass: [['bassoon', 0, 0.6, 's']], grid: [['harp', '13531353', 0.3], ['wood', 'x.x.x.x.', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.7, 's'], ['xylophone', 12, 0.35]], bass: [['cellos', 0, 0.65, 's']], grid: [['pizz', '.x.x.x.x', 0.35], ['snare', 'x.,,x.,,', 0.25]] },
    ] },
    autumn: { vol: 1.45, fresh: true, form: [
      { s: 'A', lead: [['oboe', 0, 0.7]], bass: [['pizz', 0, 0.6]], grid: [['harp', '.35', 0.3]] },
      { s: 'A', lead: [['clarinet', -12, 0.75]], bass: [['bassoon', 0, 0.45]], grid: [['accordion', '.xx', 0.25], ['harp', '135', 0.25]] },
    ] },
    fly: { vol: 1.2, fresh: true, form: [
      { s: 'A', lead: [['violins', 0, 0.95], ['flute', 0, 0.35]], counter: [['horn', -12, 0.6]], bass: [['cellos', 0, 0.7]], grid: [['harp', '123456', 0.45], ['cymbal', 'x..|...|...|...|...|...|...|...', 0.3], ['timpani', 'o..', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.85], ['trumpet', -12, 0.45], ['glock', 0, 0.2]], counter: [['horn', -12, 0.55]], bass: [['cellos', 0, 0.75]], grid: [['harp', '135531', 0.4], ['triangle', 'x..', 0.3], ['timpani', 'o..', 0.35]] },
    ] },
    dusk: { vol: 1.55, form: [
      { s: 'A', lead: [['celesta', 0, 0.7]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.3.', 0.35]] },
      { s: 'A', lead: [['violins', 0, 0.55], ['box', 12, 0.25]], bass: [['cellos', 0, 0.55]], grid: [['choir', 'x-------', 0.35], ['harp', '12345678', 0.25]] },
    ] },
    win: { fresh: true, last: true, vol: 1.1, form: [{ s: 'A', lead: [['violins', 0, 0.85], ['glock', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123456', 0.45], ['horn', 'x.......', 0.35], ['cymbal', 'x.......|........|x.......|........', 0.35]] }] },
  },
  band: {
    xylophone: { short: { lo: 60, hi: 108, sec: 0.6, tap: 0.15, parts: [[1, 1, 0.45], [3, 0.35, 0.15], [6.2, 0.12, 0.06]] }, seat: [0.25, 0.4, 0.3], centre: 79 },
    accordion: { long: { lo: 43, hi: 88, sec: 3, voices: 3, spread: 14, vib: 2, attack: 0.04, amp: (k) => (k % 2 ? 1 : 0.6) / k ** 0.9 }, seat: [0.2, 0.3, 0.3], centre: 64 },
    choir: { long: { lo: 48, hi: 81, sec: 3.5, voices: 8, spread: 16, vib: 12, attack: 0.18, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k }, seat: [0, 0.5, 0.6], centre: 64 },
  },
  world: { air: ['wind', 'birds'], space: 0.36 },
  bridge: { run: 'harp', hold: [['horn', 0.2]], roll: 'timpani', swell: 'swell' },
  sounds: {
    goal: (s, t) => [523, 659, 784, 1047, 1319].forEach((f, i) => s.voice('harp', f, t + i * 0.12, 1.8, 0.8)),
    // 芽・葉・綿毛に運ばれるとき
    ride: (s, t) => { s.tone(220, t, 0.9, 0.12, 'triangle', 660); [0, 4, 7, 12].forEach((n, i) => s.voice('glass', 523 * 2 ** (n / 12), t + i * 0.12, 0.6, 0.35)); },
    ding: (s, t) => { s.voice('glass', 1568, t, 1, 0.5); s.voice('glass', 2093, t + 0.08, 0.9, 0.35); },
    check: (s, t) => [784, 988, 1175].forEach((f, i) => s.voice('box', f, t + i * 0.08, 0.7, 0.55)),
    // 土と葉にやわらかく当たる
    bump: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(150, t, 0.14, 0.3 * k, 'sine', 70); s.burst(t, 0.07, 0.1 * k, 700); },
  },
  // いつどの曲か。場所(季節)で替わる
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'menu' || mode === 'level') return 'spring';
    if (mode !== 'play') return null;
    const { x, y, z } = ball;
    if (ball.vy < -6) return null;
    if (z > 47 && y < 3) return 'winter';
    if (z > 36) return 'spring';
    if (z > 19.5) return 'pond';
    if (z > 8 && x > -2) return 'summer';
    if (z > -0.5) return 'autumn';
    return z > -18.5 ? 'fly' : 'dusk';
  },
};
