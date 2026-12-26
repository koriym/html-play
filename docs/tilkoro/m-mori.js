// サン=サーンス「動物の謝肉祭」(1886)と、かめの場面はオッフェンバックのカンカン(遅く)。旋律は記憶で書いた(未照合)
export default {
  score: {
    march: `
key: Am
meter: 48
bpm: 104

[A.lead]
A3/18 B3/6 C4/12 D4/12 | E4/12 A3/12 E4/24 | E4/18 F4/6 E4/12 D4/12 | C4/12 B3/12 A3/24 |
[A.bass]
A2/12 E2/12 A2/12 E2/12 | A2/12 E2/12 A2/12 E2/12 | C3/12 G2/12 E2/12 G2/12 | A2/12 E2/12 A2/24 |
[A.chords]
Am/48 | Am/48 | C/24 E/24 | Am/48 |

[B.lead]
C4/18 D4/6 E4/12 F4/12 | G4/12 C4/12 G4/24 | A4/12 G#4/12 A4/12 B4/12 | E4/48 |
[B.counter]
r/24 E3/3 F3/3 G3/3 A3/3 B3/3 C4/3 D4/3 E4/3 | r/48 | r/24 E3/3 F3/3 G3/3 A3/3 B3/3 C4/3 D4/3 E4/3 | r/48 |
[B.bass]
C3/12 G2/12 C3/12 G2/12 | E3/12 G2/12 E3/24 | F2/12 C3/12 F2/12 C3/12 | E2/24 E3/24 |
[B.chords]
C/48 | C/48 | F/48 | E/48 |
`,
    hens: `
key: C
meter: 48
bpm: 132

[A.lead]
E5/6 E5/6 E5/6 E5/6 E5/12 r/12 | F5/6 F5/6 F5/6 F5/6 A5/6 r/18 | E5/6 E5/6 E5/6 E5/6 G#5/12 r/12 | E5/4 F5/4 E5/4 D5/12 C5/12 r/12 |
[A.counter]
r/36 B5/6 r/6 | r/36 C6/6 r/6 | r/36 D6/6 r/6 | r/36 A5/12 |
[A.bass]
C3/12 r/12 G2/12 r/12 | F2/12 r/12 C3/12 r/12 | E2/12 r/12 B2/12 r/12 | A2/12 r/12 A2/12 r/12 |
[A.chords]
C/48 | F/48 | E/48 | Am/48 |
`,
    tortoise: `
key: D
meter: 24
bpm: 58

[A.lead]
D4/24 | E4/6 G4/6 F#4/6 E4/6 | A4/12 A4/12 | A4/6 B4/6 F#4/6 G4/6 | E4/12 E4/12 | E4/6 G4/6 F#4/6 E4/6 | D4/6 D5/6 C#5/6 B4/6 | A4/6 G4/6 F#4/6 E4/6 |
[A.bass]
D2/24 | A2/24 | D2/24 | D2/24 | A2/24 | A2/24 | D2/12 G2/12 | A2/24 |
[A.chords]
D/24 | A7/24 | D/24 | D/24 | A7/24 | A7/24 | D/12 G/12 | A7/24 |
`,
    kangaroo: `
key: C
meter: 48
bpm: 120

[A.lead]
C4/3 r/3 E4/3 r/3 G4/3 r/3 C5/3 r/3 E5/3 r/3 D5/3 r/3 B4/3 r/3 G4/3 r/3 | r/24 A4/12 r/12 | D4/3 r/3 F4/3 r/3 A4/3 r/3 D5/3 r/3 F5/3 r/3 E5/3 r/3 C#5/3 r/3 A4/3 r/3 | r/24 B4/12 r/12 |
[A.bass]
C3/12 r/36 | F3/24 E3/24 | D3/12 r/36 | G3/24 G2/24 |
[A.chords]
C/48 | F/24 C/24 | Dm/48 | G7/48 |
`,
    aqua: `
key: Am
meter: 48
bpm: 76

[A.lead]
E6/12 F6/12 E6/12 D#6/12 | E6/12 C6/24 r/12 | D6/12 E6/12 D6/12 C#6/12 | D6/12 B5/24 r/12 |
[A.counter]
A4/24 G#4/24 | A4/48 | G4/24 F#4/24 | G4/48 |
[A.bass]
A2/48 | F2/48 | G2/48 | E2/48 |
[A.chords]
Am/48 | F/48 | G/48 | E7/48 |

[B.lead]
C6/6 B5/6 A#5/6 A5/6 G#5/6 G5/6 F#5/6 F5/6 | E5/24 A5/24 | B5/6 A#5/6 A5/6 G#5/6 G5/6 F#5/6 F5/6 E5/6 | E5/48 |
[B.counter]
E4/48 | C4/48 | D4/48 | B3/48 |
[B.bass]
A2/48 | A2/48 | D3/48 | E2/48 |
[B.chords]
Am/48 | Am/48 | Dm/48 | E/48 |
`,
    cuckoo: `
key: C
meter: 36
bpm: 80

[A.lead]
r/24 E5/6 C5/6 | r/36 | r/24 E5/6 C5/6 | r/36 |
[A.counter]
A4/12 G4/12 F4/12 | E4/36 | F4/12 E4/12 D4/12 | C4/36 |
[A.bass]
A2/36 | C3/36 | D3/36 | C3/36 |
[A.chords]
Am/36 | C/36 | Dm/36 | C/36 |
`,
    elephant: `
key: Eb
meter: 18
bpm: 66

[A.lead]
Eb2/6 G2/6 Bb2/6 | Eb3/12 D3/6 | C3/6 D3/6 Eb3/6 | F3/18 | Bb2/6 D3/6 F3/6 | Ab3/12 G3/6 | F3/6 D3/6 Bb2/6 | Eb3/18 |
[A.bass]
Eb2/18 | Eb2/18 | C2/18 | Bb1/18 | Bb1/18 | Bb1/18 | Bb1/18 | Eb2/18 |
[A.chords]
Eb/18 | Eb/18 | Cm/18 | Bb/18 | Bb7/18 | Bb7/18 | Bb7/18 | Eb/18 |
`,
    swan: `
key: G
meter: 72
bpm: 72

[A.lead]
G4/36 F#4/12 B4/24 | E4/24 D4/12 G4/36 | A3/24 B3/12 C4/36 | D4/12 E4/12 F#4/12 G4/12 A4/12 B4/12 |
[A.bass]
G2/36 G3/36 | C3/36 B2/36 | A2/36 A2/36 | D2/36 D3/36 |
[A.chords]
G/72 | C/36 G/36 | Am7/72 | D7/72 |

[B.lead]
F#5/36 E5/12 A4/24 | D5/24 C5/12 F#4/36 | G4/24 A4/12 B4/24 C5/12 | D5/72 |
[B.bass]
F#2/36 F#3/36 | A2/36 D3/36 | E2/36 A2/36 | D2/36 D3/36 |
[B.chords]
Bm/36 F#7/36 | Am/36 D7/36 | Em/36 Am/36 | D/72 |
`,
    finale: `
key: C
meter: 48
bpm: 144

[A.lead]
E5/6 G5/6 E5/6 G5/6 E5/6 G5/6 A5/6 G5/6 | E5/12 C5/12 C5/12 r/12 | F5/6 A5/6 F5/6 A5/6 F5/6 A5/6 B5/6 A5/6 | G5/12 E5/12 G5/12 r/12 |
[A.bass]
C3/12 G2/12 C3/12 G2/12 | C3/12 G2/12 C3/24 | F2/12 C3/12 F2/12 C3/12 | C3/12 G2/12 C3/24 |
[A.chords]
C/48 | C/48 | F/48 | C/48 |

[B.lead]
D5/6 E5/6 F5/6 G5/6 A5/6 B5/6 C6/6 D6/6 | E6/24 C6/24 | D6/6 C6/6 B5/6 A5/6 G5/6 F5/6 E5/6 D5/6 | C5/12 E5/12 C6/24 |
[B.bass]
G2/12 D3/12 G2/12 D3/12 | C3/24 A2/24 | G2/12 D3/12 G2/24 | C3/12 G2/12 C2/24 |
[B.chords]
G7/48 | C/24 Am/24 | G7/48 | C/48 |
`,
    win: `
key: C
meter: 48
bpm: 132

[A.lead]
C5/6 E5/6 G5/6 C6/6 E6/12 D6/12 | C6/12 G5/12 C6/24 |
[A.chords]
C/48 | C/48 |
[A.bass]
C3/24 G2/24 | C2/48 |
`,
  },
  plan: {
    march: { form: [
      { s: 'A', lead: [['cellos', -12, 0.9], ['violins', 12, 0.6]], bass: [['pizz', 0, 0.7]], grid: [['harp', 'x.,.x.,.', 0.4], ['timpani', 'o.......', 0.5]], lift: true },
      { s: 'B', lead: [['violins', 12, 0.8], ['horn', 0, 0.5]], counter: [['cellos', 0, 0.7]], bass: [['pizz', 0, 0.8]], grid: [['snare', 'x.,,x.,,', 0.4], ['cymbal', 'x|.|x|.', 0.35]] },
    ] },
    hens: { form: [
      { s: 'A', lead: [['violins', 0, 0.55, 's']], counter: [['clarinet', 0, 0.8, 's']], bass: [['pizz', 0, 0.7]], grid: [['harp', '.x.x', 0.3]] },
      { s: 'A', lead: [['oboe', 0, 0.7, 's']], counter: [['flute', 0, 0.6]], bass: [['pizz', 0, 0.7]], grid: [['wood', '..x...x.', 0.4]] },
    ] },
    tortoise: { form: [
      { s: 'A', lead: [['cellos', -12, 0.8], ['violins', 0, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1352', 0.45], ['box', 'x...', 0.2]] },
      { s: 'A', lead: [['bassoon', -12, 0.8]], bass: [['pizz', 0, 0.6]], grid: [['celesta', '.x.x', 0.35]] },
    ] },
    kangaroo: { form: [
      { s: 'A', lead: [['clarinet', 0, 0.8, 's'], ['pizz', 0, 0.5]], bass: [['pizz', 0, 0.8]], grid: [['triangle', '......x.', 0.5]] },
      { s: 'A', lead: [['flute', 12, 0.6, 's'], ['harp', 0, 0.6]], bass: [['cellos', 0, 0.6, 's']], grid: [['box', '...x', 0.3]] },
    ] },
    aqua: { form: [
      { s: 'A', lead: [['flute', 0, 0.6], ['celesta', 0, 0.6]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.35]], grid: [['harp', '12345432', 0.45, 12]] },
      { s: 'B', lead: [['glock', 0, 0.5], ['celesta', 0, 0.7]], counter: [['violins', 12, 0.35]], bass: [['cellos', 0, 0.35]], grid: [['harp', '54321234', 0.45, 12]] },
    ] },
    cuckoo: { form: [
      { s: 'A', lead: [['clarinet', 0, 0.9]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.4]], grid: [['harp', 'x.,', 0.35]] },
      { s: 'A', lead: [['flute', 0, 0.7]], counter: [['horn', 0, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['celesta', '.,,', 0.3]] },
    ] },
    elephant: { form: [
      { s: 'A', lead: [['cellos', 0, 1], ['bassoon', 0, 0.6]], bass: [['pizz', 12, 0.6]], grid: [['harp', '.xx', 0.45]] },
      { s: 'A', lead: [['bassoon', 0, 0.9], ['trombone', 0, 0.35]], bass: [['cellos', 12, 0.5]], grid: [['harp', '.xx', 0.4], ['triangle', 'x..', 0.4]], lift: true },
    ] },
    swan: { form: [
      { s: 'A', lead: [['cellos', -12, 1]], bass: [['pizz', 0, 0.45]], grid: [['harp', '135853135853', 0.4]] },
      { s: 'B', lead: [['violins', 0, 0.55], ['horn', -12, 0.55]], bass: [['cellos', 0, 0.35]], grid: [['harp', '135853135853', 0.4], ['celesta', 'x.....,.....', 0.3]] },
    ] },
    finale: { form: [
      { s: 'A', lead: [['violins', 0, 0.7, 's'], ['flute', 12, 0.4, 's']], bass: [['pizz', 0, 0.8]], grid: [['snare', 'x.,,x.,,', 0.45], ['tambourine', '..x...x.', 0.4]] },
      { s: 'B', lead: [['trumpet', -12, 0.6], ['violins', 0, 0.6]], bass: [['cellos', 0, 0.7, 's']], grid: [['timpani', 'o...f...', 0.5], ['glock', 'x...x...', 0.3]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['trumpet', -12, 0.7], ['glock', 12, 0.6], ['violins', 0, 0.7]], bass: [['cellos', 0, 0.6]], grid: [['cymbal', 'x|x', 0.4]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'march';
    if (ball.vy < -6) return null;
    const { x, z } = ball;
    if (z > 18.6) return x < 11 ? 'march' : 'hens';
    if (z > 11) return 'tortoise';
    if (x > 12) return 'kangaroo';
    if (x > 4.5) return z > -4 ? 'aqua' : 'kangaroo';
    if (z > -6) return x > -4.3 ? 'cuckoo' : 'elephant';
    if (x > -12.5) return 'elephant';
    return x > -23.5 ? 'swan' : 'finale';
  },
  world: { air: ['birds', 'wind'], space: 0.35 },
  bridge: { run: 'harp', roll: 'timpani', swell: 'swell' },
  sounds: {
    strike: (s, t) => { [233, 311, 466].forEach((f, i) => s.voice('deep', f / 2, t + i * 0.04, 0.6, 0.8)); s.tone(150, t + 0.05, 0.5, 0.25, 'sawtooth', 420); },
    spring: (s, t) => { s.tone(220, t, 0.28, 0.3, 'sine', 660); },
  },
};
