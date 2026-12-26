// 人魚姫の曲。嵐の船、沈む海、砂の庭、海の王の城、渦の底、泡の上り、朝の海。
// 主題はサン＝サーンス「水族館」、メンデルスゾーン「美しいメルジーネの物語」の波の音型、
// フランス民謡「月の光に」、ハイドン「皇帝」四重奏曲の主題。ほかは自作、編曲は自前。
export default {
  score: {
    // 城: 水族館
    castle: `
key: Am
meter: 48
bpm: 66

[A.lead]
E5/12 F5/12 E5/12 D#5/12 | E5/24 B4/24 | C5/12 B4/12 A4/24 | _/36 r/12 |
E5/12 F5/12 E5/12 D#5/12 | E5/24 B4/24 | C5/12 D5/12 E5/12 F5/12 | E5/48 |
[A.counter]
A4/48 | G#4/48 | A4/24 F4/24 | E4/48 | A4/48 | G#4/48 | A4/24 C5/24 | B4/48 |
[A.bass]
A2/48 | E3/48 | A2/24 D3/24 | A2/48 | A2/48 | E3/48 | F3/24 D3/24 | E3/48 |
[A.chords]
Am/48 | E7/48 | Am/24 Dm/24 | Am/48 | Am/48 | E7/48 | F/24 Dm7/24 | E/48 |

[B.lead]
A5/24 G5/12 E5/12 | F5/36 D5/12 | G5/24 F5/12 D5/12 | E5/48 |
C5/12 E5/12 A5/24 | G#5/24 B5/24 | A5/24 E5/24 | A4/48 |
[B.counter]
E5/48 | A4/48 | B4/48 | C5/48 | A4/48 | E5/48 | C5/24 G#4/24 | E4/48 |
[B.bass]
C3/48 | D3/48 | G2/48 | C3/48 | F3/48 | E3/48 | A2/24 E3/24 | A2/48 |
[B.chords]
C/48 | Dm/48 | G/48 | C/48 | F/48 | E7/48 | Am/24 E7/24 | Am/48 |
`,
    // 沈む海: 波の音型
    deep: `
key: F
meter: 48
bpm: 72

[A.lead]
C4/6 F4/6 A4/6 C5/6 F5/6 A5/6 C6/6 A5/6 | F5/6 C5/6 A4/6 C5/6 F5/24 |
D4/6 F4/6 A#4/6 D5/6 F5/6 A#5/6 D6/6 A#5/6 | F5/6 D5/6 A#4/6 D5/6 F5/24 |
C4/6 F4/6 A4/6 C5/6 F5/6 A5/6 C6/6 A5/6 | G5/6 E5/6 C5/6 E5/6 G5/24 |
A5/6 F5/6 C5/6 A4/6 A#4/6 D5/6 G5/6 E5/6 | F5/48 |
[A.counter]
A4/48 | C5/48 | A#4/48 | D5/48 | C5/48 | C5/48 | C5/24 A#4/24 | A4/48 |
[A.bass]
F2/48 | F3/48 | A#2/48 | A#2/48 | F2/48 | C3/48 | F3/24 C3/24 | F2/48 |
[A.chords]
F/48 | F/48 | Bb/48 | Bb/48 | F/48 | C7/48 | F/24 C7/24 | F/48 |

[B.lead]
A5/36 G5/12 | F5/24 D5/24 | G5/36 F5/12 | E5/48 |
F5/36 E5/12 | D5/24 A#4/24 | C5/24 E5/24 | F5/48 |
[B.counter]
F4/48 | A4/48 | A#4/48 | G4/48 | A4/48 | F4/48 | G4/48 | A4/48 |
[B.bass]
D3/48 | A#2/48 | G2/48 | C3/48 | D3/48 | G2/48 | C3/48 | F2/48 |
[B.chords]
Dm/48 | Bb/48 | Gm7/48 | C/48 | Dm/48 | Gm7/48 | C7/48 | F/48 |
`,
    // 砂の庭: フランス民謡「月の光に」
    garden: `
key: D
meter: 48
bpm: 84

[A.lead]
D5/12 D5/12 D5/12 E5/12 | F#5/24 E5/24 | D5/12 F#5/12 E5/12 E5/12 | D5/48 |
D5/12 D5/12 D5/12 E5/12 | F#5/24 E5/24 | D5/12 F#5/12 E5/12 E5/12 | D5/36 r/12 |
[A.counter]
F#4/24 A4/24 | A4/24 G4/24 | F#4/24 G4/24 | F#4/48 |
A4/24 B4/24 | A4/24 C#5/24 | B4/24 G4/24 | F#4/48 |
[A.bass]
D3/24 A2/24 | D3/24 A2/24 | D3/24 A2/24 | D3/24 A2/24 |
B2/24 G2/24 | D3/24 A2/24 | B2/24 A2/24 | D3/24 D2/24 |
[A.chords]
D/48 | D/24 A/24 | D/24 A7/24 | D/48 |
Bm/24 G/24 | D/24 A/24 | Bm/24 A7/24 | D/48 |

[B.lead]
E5/12 E5/12 E5/12 E5/12 | B4/24 B4/24 | E5/12 D5/12 C#5/12 B4/12 | A4/48 |
D5/12 D5/12 D5/12 E5/12 | F#5/24 E5/24 | D5/12 F#5/12 E5/12 E5/12 | D5/36 r/12 |
[B.counter]
G4/48 | G4/24 F#4/24 | G4/48 | C#4/48 |
F#4/24 A4/24 | A4/24 G4/24 | F#4/24 G4/24 | F#4/48 |
[B.bass]
E3/24 B2/24 | E3/24 B2/24 | E3/24 E3/24 | A2/24 A2/24 |
D3/24 F#3/24 | D3/24 A2/24 | B2/24 A2/24 | D3/24 D2/24 |
[B.chords]
Em/48 | Em/24 Bm/24 | Em/48 | A7/48 |
D/48 | D/24 A/24 | D/24 A7/24 | D/48 |
`,
    // 渦の底
    abyss: `
key: Cm
meter: 48
bpm: 60

[A.lead]
G4/36 Ab4/12 | G4/48 | C5/24 Bb4/12 Ab4/12 | B4/48 |
Eb5/36 D5/12 | C5/24 G4/24 | Ab4/24 F4/24 | G4/48 |
[A.counter]
Eb4/48 | C4/48 | F4/48 | D4/48 | G4/48 | Eb4/48 | C4/48 | B3/48 |
[A.bass]
C2/48 | Ab2/48 | F2/48 | G2/48 | C3/48 | Ab2/48 | F2/48 | G2/48 |
[A.chords]
Cm/48 | Ab/48 | Fm/48 | G/48 | Cm/48 | Ab/48 | Fm6/48 | G7/48 |
`,
    // 泡で上る
    rise: `
key: C
meter: 48
bpm: 104

[A.lead]
C5/12 E5/12 G5/12 C6/12 | D5/12 F#5/12 A5/12 D6/12 | E5/12 G5/12 C6/12 E6/12 | F5/12 A5/12 C6/12 F6/12 |
G5/12 B5/12 D6/12 G6/12 | E6/24 C6/24 | D6/24 B5/24 | C6/48 |
[A.counter]
E4/48 | F#4/48 | G4/48 | A4/48 | B4/48 | C5/48 | B4/48 | C5/48 |
[A.bass]
C3/48 | C3/48 | C3/48 | F3/48 | G2/48 | A2/48 | G2/48 | C3/48 |
[A.chords]
C/48 | D/C/48 | C/48 | F/48 | G/48 | Am/48 | G7/48 | C/48 |
`,
    // 嵐の船
    storm: `
key: Dm
meter: 36
bpm8: 224

[A.lead]
D4/6 A4/6 D5/6 D5/18 | E5/6 F5/6 E5/6 D5/12 A4/6 | D4/6 A4/6 D5/6 F5/18 | E5/36 |
G5/12 F5/6 E5/12 D5/6 | F5/12 E5/6 D5/12 C5/6 | A#4/6 D5/6 G5/6 F5/6 E5/6 D5/6 | C#5/36 |
[A.counter]
F4/36 | G4/36 | A4/36 | G4/36 | A#4/36 | A4/36 | G4/36 | E4/36 |
[A.bass]
D2/18 A2/18 | A2/18 E3/18 | D2/18 A2/18 | A2/18 E3/18 | G2/18 D3/18 | F2/18 C3/18 | G2/36 | A2/36 |
[A.chords]
Dm/36 | A7/36 | Dm/36 | A/36 | Gm/36 | F/36 | Gm6/36 | A/36 |

[B.lead]
A5/18 F5/18 | G5/12 A5/6 A#5/18 | A5/18 E5/18 | F5/36 |
D5/6 F5/6 A5/6 D6/18 | C6/6 A#5/6 A5/6 G5/18 | F5/6 E5/6 D5/6 C#5/6 E5/6 G5/6 | D5/36 |
[B.counter]
D5/36 | D5/36 | C#5/36 | D5/36 | F4/36 | G4/36 | E4/36 | F4/36 |
[B.bass]
D3/36 | G2/36 | A2/36 | D3/36 | D2/36 | G2/36 | A2/36 | D2/36 |
[B.chords]
Dm/36 | Gm/36 | A7/36 | Dm/36 | Dm/36 | Gm/36 | A7/36 | Dm/36 |
`,
    // 朝の海: ハイドン「皇帝」四重奏曲 第2楽章の主題
    dawn: `
key: E
meter: 48
bpm: 76

[A.lead]
E5/18 F#5/6 G#5/12 F#5/12 | A5/12 G#5/12 F#5/6 D#5/6 E5/12 | C#6/12 B5/12 A5/12 G#5/12 | F#5/12 G#5/6 E5/6 B5/24 |
E5/18 F#5/6 G#5/12 F#5/12 | A5/12 G#5/12 F#5/6 D#5/6 E5/12 | C#6/12 B5/12 A5/12 G#5/12 | F#5/12 G#5/6 E5/6 B4/24 |
[A.counter]
B4/24 D#5/24 | C#5/12 B4/12 A4/12 G#4/12 | E5/24 C#5/12 B4/12 | A4/24 F#4/24 |
G#4/24 B4/24 | E5/12 B4/12 A4/12 B4/12 | E5/24 C#5/12 B4/12 | A4/24 D#4/24 |
[A.bass]
E3/24 B2/24 | A2/12 E3/12 B2/12 E3/12 | A2/12 E3/12 F#3/12 E3/12 | B2/12 E3/12 B2/24 |
E3/24 D#3/24 | C#3/12 E3/12 B2/12 E3/12 | A2/12 G#2/12 F#2/12 E3/12 | B2/24 B2/24 |
[A.chords]
E/24 B/24 | A/12 E/12 B7/12 E/12 | A/12 E/12 F#m/12 E/12 | B7/12 E/12 B/24 |
E/24 B7/24 | A/12 E/12 B7/12 E/12 | A/12 E/12 F#m/12 E/12 | B7/24 B/24 |

[B.lead]
E6/18 D#6/6 D#6/12 C#6/6 B5/6 | C#6/18 B5/6 B5/12 A5/6 G#5/6 | F#5/12 G#5/6 A5/6 B5/3 C#6/3 A5/6 F#5/12 | G#5/12 F#5/12 E5/24 |
E6/18 D#6/6 D#6/12 C#6/6 B5/6 | C#6/18 B5/6 B5/12 A5/6 G#5/6 | F#5/12 G#5/6 A5/6 B5/3 C#6/3 A5/6 F#5/12 | G#5/12 F#5/12 E5/24 |
[B.counter]
G#5/24 F#5/24 | A5/24 E5/24 | D#5/24 C#5/12 D#5/12 | E5/12 D#5/12 G#4/24 |
B4/24 B4/24 | E5/24 C#5/24 | B4/24 A4/24 | B4/12 A4/12 G#4/24 |
[B.bass]
E3/24 B2/24 | A2/24 E3/24 | B2/24 F#3/12 B2/12 | B2/24 C#3/24 |
G#3/24 B2/24 | A2/24 E3/24 | D#3/24 B2/24 | B2/12 B2/12 E2/24 |
[B.chords]
E/24 B/24 | A/24 E/24 | B7/24 F#m/12 B7/12 | E/12 B7/12 C#m/24 |
E/24 B7/24 | A/24 E/24 | B7/24 B7/24 | E/12 B7/12 E/24 |
`,
    win: `
key: E
meter: 36
bpm8: 168

[A.lead]
B5/6 G#5/6 F#5/6 E5/6 F#5/6 G#5/6 | B5/6 C#6/6 D#6/6 E6/18 | [G#5 B5 E6]/36 |
[A.bass]
E3/36 | B2/18 E3/18 | E2/36 |
[A.chords]
E/36 | B7/18 E/18 | E/36 |
`,
    over: `
key: Am
meter: 48
bpm: 58

[A.lead]
E5/12 D#5/12 D5/12 C#5/12 | C5/24 B4/24 | A4/48 |
[A.bass]
A2/48 | E3/48 | A2/48 |
[A.chords]
Am/48 | E7/48 | Am/48 |
`,
  },

  band: {
    armonica: { long: { lo: 55, hi: 96, sec: 3.5, voices: 2, spread: 6, vib: 6, attack: 0.16, amp: (k) => [0, 1, 0.05, 0.16, 0, 0.05][k] || 0 }, seat: [0.15, 0.5, 0.7], centre: 76 },
    voice: { long: { lo: 45, hi: 84, sec: 4, voices: 6, spread: 14, vib: 14, attack: 0.3, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 620) / 0.55) ** 2)) + 0.45 * Math.exp(-((Math.log2(f / 1100) / 0.35) ** 2)) + 0.12) / k }, seat: [-0.1, 0.45, 0.75], centre: 64 },
    pearl: { short: { lo: 60, hi: 108, sec: 1.6, tap: 0.05, parts: [[1, 1, 1.3], [2.76, 0.3, 0.6], [5.4, 0.1, 0.25]] }, seat: [0.3, 0.3, 0.6], centre: 84 },
  },

  plan: {
    main: {
      score: 'castle',
      vol: 1.35,
      form: [
        { s: 'A', lead: [['armonica', 0, 0.8]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12343212', 0.45]] },
        { s: 'B', lead: [['flute', 0, 0.8]], counter: [['voice', 0, 0.4]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.4.3.', 0.45]] },
        { s: 'A', lead: [['flute', 0, 0.6], ['pearl', 12, 0.35]], counter: [['violins', 0, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['harp', '43214321', 0.4]] },
      ],
    },
    castle: {
      vol: 1.2,
      form: [
        { s: 'A', lead: [['flute', 0, 0.75], ['armonica', 0, 0.55]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['pearl', '43214321', 0.35, 12], ['harp', '1.2.3.4.', 0.4]] },
        { s: 'B', lead: [['violins', 0, 0.65]], counter: [['voice', 0, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345432', 0.45], ['triangle', 'x.......', 0.3]] },
        { s: 'A', lead: [['celesta', 0, 0.8]], counter: [['voice', 0, 0.4]], bass: [['pizz', 0, 0.6]], grid: [['harp', '43214321', 0.4]] },
      ],
    },
    deep: {
      vol: 1.15,
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.75]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.4]] },
        { s: 'B', lead: [['violins', 0, 0.65]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12343212', 0.45]] },
        { s: 'A', lead: [['flute', 0, 0.75], ['pearl', 0, 0.3]], counter: [['voice', 0, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['harp', '43214321', 0.4]] },
      ],
    },
    garden: {
      vol: 1.45,
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.75]], grid: [['harp', '.3.5', 0.4]] },
        { s: 'B', lead: [['celesta', 0, 0.75]], counter: [['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1353', 0.35]] },
        { s: 'A', lead: [['flute', 0, 0.7], ['pearl', 0, 0.3]], counter: [['violins', 0, 0.3]], bass: [['pizz', 0, 0.75]], grid: [['pizz', '13243546', 0.25], ['triangle', '...x', 0.3]] },
        { s: 'B', lead: [['oboe', 0, 0.6]], counter: [['cellos', -12, 0.35]], bass: [['bassoon', 0, 0.55, 's']], grid: [['celesta', '1234', 0.3, 12], ['harp', '1.3.5.3.', 0.3]] },
      ],
    },
    abyss: {
      vol: 1.3,
      form: [
        { s: 'A', lead: [['voice', 0, 0.75]], counter: [['cellos', -12, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1...3...', 0.35], ['timpani', 'o.......', 0.35]] },
        { s: 'A', lead: [['armonica', 12, 0.65]], counter: [['voice', 0, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['pearl', '..4...3.', 0.3], ['timpani', 'o...,...', 0.3]] },
      ],
    },
    rise: {
      vol: 1.1,
      form: [
        { s: 'A', lead: [['harp', 0, 0.8]], counter: [['voice', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['violins', '~', 0.25]], grow: true },
        { s: 'A', lead: [['flute', 0, 0.7], ['pearl', 0, 0.35]], counter: [['violins', 0, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['harp', '12345678', 0.4], ['swell', 'x', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.65]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['harp', '12345678', 0.4], ['triangle', 'x...', 0.3]] },
      ],
    },
    storm: {
      vol: 1.15,
      form: [
        { s: 'A', lead: [['horn', -12, 0.75]], counter: [['violins', 0, 0.35, 't']], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o..o..', 0.45]] },
        { s: 'B', lead: [['violins', 0, 0.7]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o..,,,', 0.45], ['cymbal', 'x.....|......', 0.25]] },
        { s: 'A', lead: [['trumpet', 0, 0.55]], counter: [['voice', 0, 0.45]], bass: [['trombone', 0, 0.45]], grid: [['violins', '~', 0.22], ['timpani', 'o..o,,', 0.4]] },
        { s: 'B', lead: [['flute', 0, 0.65], ['violins', 0, 0.45]], counter: [['voice', 0, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['timpani', 'o.....', 0.4]] },
      ],
    },
    dawn: {
      vol: 1.15,
      form: [
        { s: 'A', lead: [['flute', 0, 0.8]], counter: [['violins', 0, 0.25]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.3.', 0.4]] },
        { s: 'A', lead: [['oboe', -12, 0.65]], counter: [['voice', 0, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12343212', 0.4]] },
        { s: 'B', lead: [['violins', 0, 0.7]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345432', 0.45], ['timpani', 'o.......', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.6], ['flute', 0, 0.45]], counter: [['voice', 0, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345432', 0.45], ['pearl', '1...3...', 0.3, 12]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.75], ['flute', 0, 0.6], ['pearl', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123456', 0.5], ['triangle', 'x..x..', 0.35]] }] },
    over: { fresh: true, last: true, vol: 1.2, form: [{ s: 'A', lead: [['armonica', 0, 0.8]], bass: [['cellos', 0, 0.55]], grid: [['harp', '4.3.2.1.', 0.45]] }] },
  },

  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'main';
    const { x, y, z, vy } = ball;
    if (vy < -6) return null;
    if (y > 27.8) return z > 30 ? 'dawn' : 'storm';
    if (x > 24 && z > 40) return y > 6 && z > 48 ? 'rise' : 'abyss';
    if (z > 29 && x < 24) return 'castle';
    return z > 18 && x < 21 ? 'garden' : 'deep';
  },

  sounds: {
    splash: (s, t) => { s.burst(t, 0.7, 0.5, 1800); s.burst(t + 0.05, 1.2, 0.25, 500); [784, 1047, 1319, 1568].forEach((f, i) => s.voice('glass', f, t + 0.08 + i * 0.07, 1.2, 0.5)); },
    sink: (s, t) => { s.tone(520, t, 0.5, 0.18, 'sine', 130); [0, 1, 2, 3, 4].forEach((i) => s.tone(300 + i * 90, t + 0.1 + i * 0.09, 0.08, 0.14, 'sine', 700 + i * 90)); },
    float: (s, t) => [0, 1, 2, 3, 4, 5, 6].forEach((i) => s.tone(380 + i * 75, t + i * 0.08, 0.1, 0.16, 'sine', 760 + i * 90)),
    ride: (s, t) => [523, 659, 784].forEach((f, i) => s.voice('harp', f, t + i * 0.09, 1, 0.8)),
    ding: (s, t) => { s.voice('glass', 1319, t, 1.4, 0.8); s.voice('glass', 1976, t + 0.1, 1.2, 0.5); },
    gust: (s, t) => { s.burst(t, 1.1, 0.35, 700); s.tone(160, t, 0.9, 0.15, 'sine', 640); },
    check: (s, t) => [659, 880, 1319].forEach((f, i) => s.voice('harp', f, t + i * 0.1, 1.2, 0.9)),
    bump: (s, t, v) => { s.tone(240, t, 0.16, Math.min(v / 8, 1) * 0.35, 'sine', 520); s.burst(t, 0.08, 0.12, 900); },
    goal: (s, t) => [659, 831, 988, 1319, 1661].forEach((f, i) => s.voice('harp', f, t + i * 0.1, 1.6, 1)),
  },
  world: { air: ['sea'], space: 0.6 },
  bridge: { run: 'harp', hold: [['voice', 0.25]], swell: 'swell' },
};
