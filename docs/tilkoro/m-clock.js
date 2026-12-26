// 真夜中の時計塔の曲。ウェストミンスターの鐘（伝承）、「死の舞踏」の出だし（サン＝サーンス）、ほかは自作。編曲は自作
const start = `
key: E
meter: 60
bpm: 66

[A.lead]
G#4/12 F#4/12 E4/12 B3/24 | E4/12 G#4/12 F#4/12 B3/24 | E4/12 F#4/12 G#4/12 E4/24 | G#4/12 E4/12 F#4/12 B3/24 |
B3/12 F#4/12 G#4/12 E4/24 | r/60 |
[A.bass]
E2/60 | E2/24 B2/36 | C#3/60 | A2/24 B2/36 | B2/36 E2/24 | E2/60 |
[A.chords]
E/60 | E/24 B/36 | C#m/60 | A/24 B/36 | B/36 E/24 | E/60 |

[B.lead]
B4/18 G#4/6 E5/24 D#5/12 | C#5/18 B4/6 G#4/36 | A4/12 C#5/12 E5/12 D#5/12 C#5/12 | B4/48 r/12 |
B4/18 G#4/6 E5/24 F#5/12 | G#5/18 F#5/6 E5/36 | C#5/12 A4/12 F#4/12 B4/12 D#4/12 | E4/48 r/12 |
[B.counter]
G#4/36 B4/24 | G#4/36 E4/24 | E4/36 A4/24 | F#4/36 D#4/24 | G#4/36 B4/24 | B4/36 G#4/24 | A4/36 F#4/24 | G#3/60 |
[B.bass]
E2/36 G#2/24 | C#3/36 E3/24 | A2/36 F#2/24 | B2/36 B1/24 | E2/36 G#2/24 | C#3/36 E3/24 | F#2/36 B2/24 | E2/60 |
[B.chords]
E/36 E/24 | C#m/60 | A/36 F#m/24 | B/60 | E/60 | C#m/60 | F#m/36 B/24 | E/60 |
`;
const andante = `
key: G
meter: 48
bpm: 80

[A.lead]
D5/18 B4/6 G5/12 F#5/12 | E5/6 D5/6 C5/6 B4/6 A4/24 | B4/6 C5/6 D5/6 E5/6 F#5/6 G5/6 A5/6 B5/6 | A5/18 F#5/6 D5/24 |
D5/18 B4/6 G5/12 B5/12 | A5/6 G5/6 F#5/6 E5/6 E5/12 C#5/12 | D5/12 F#5/6 E5/6 D5/6 C5/6 B4/6 A4/6 | G4/24 r/24 |
[A.counter]
B3/48 | C4/24 C4/24 | D4/48 | F#4/48 | B3/48 | C#4/48 | A3/24 C4/24 | B3/48 |
[A.bass]
G2/6 B2/6 D3/6 B2/6 G2/6 B2/6 D3/6 B2/6 | F#2/6 A2/6 D3/6 A2/6 F#2/6 A2/6 D3/6 A2/6 | G2/6 B2/6 D3/6 B2/6 G2/6 B2/6 D3/6 B2/6 | F#2/6 A2/6 D3/6 A2/6 F#2/6 A2/6 D3/6 A2/6 | G2/6 B2/6 D3/6 B2/6 G2/6 B2/6 D3/6 B2/6 | A2/6 C#3/6 E3/6 C#3/6 A2/6 C#3/6 E3/6 C#3/6 | D2/6 A2/6 C3/6 A2/6 D2/6 A2/6 C3/6 A2/6 | G2/6 B2/6 D3/6 B2/6 G2/6 B2/6 D3/6 B2/6 |
[A.chords]
G/48 | D7/48 | G/48 | D/48 | G/48 | A7/48 | D7/48 | G/48 |

[B.lead]
B5/6 r/6 B5/6 r/6 G5/12 E5/12 | A5/6 r/6 A5/6 r/6 F#5/12 D5/12 | G5/6 F#5/6 E5/6 D5/6 C5/12 E5/12 | D5/36 r/12 |
E5/18 G5/6 C6/12 B5/12 | B5/6 A5/6 G5/6 A5/6 B5/24 | C6/6 A5/6 F#5/6 D5/6 B5/6 G5/6 E5/6 C5/6 | B4/12 A4/12 G4/24 |
[B.counter]
G4/48 | F#4/48 | E4/48 | F#4/48 | G4/48 | D4/48 | E4/24 C4/24 | B3/48 |
[B.bass]
E2/6 G2/6 B2/6 G2/6 E2/6 G2/6 B2/6 G2/6 | F#2/6 A2/6 D3/6 A2/6 F#2/6 A2/6 D3/6 A2/6 | E2/6 G2/6 C3/6 G2/6 E2/6 G2/6 C3/6 G2/6 | F#2/6 A2/6 D3/6 A2/6 F#2/6 A2/6 D3/6 A2/6 | E2/6 G2/6 C3/6 G2/6 E2/6 G2/6 C3/6 G2/6 | G2/6 B2/6 D3/6 B2/6 G2/6 B2/6 D3/6 B2/6 | A2/6 C3/6 E3/6 C3/6 A2/6 C3/6 E3/6 C3/6 | G2/6 B2/6 D3/6 B2/6 G2/6 B2/6 D3/6 B2/6 |
[B.chords]
Em/48 | D/48 | C/48 | D/48 | C/48 | G/48 | Am/48 | D7/24 G/24 |
`;
const furiko = `
key: Dm
meter: 36
bpm: 112

[A.lead]
A4/24 D5/12 | F5/24 E5/12 | D5/12 C#5/12 D5/12 | A4/36 | Bb4/24 D5/12 | G5/24 F5/12 | E5/12 D5/12 C#5/12 | E5/36 |
A4/24 D5/12 | F5/24 A5/12 | G5/12 F5/12 E5/12 | F5/24 D5/12 | Bb4/12 D5/12 G5/12 | F5/12 E5/12 D5/12 | C#5/12 E5/12 A4/12 | D5/36 |
[A.bass]
D2/36 | D2/36 | A2/36 | D2/36 | G2/36 | G2/36 | A2/36 | A2/36 | D2/36 | D2/36 | C3/36 | D2/36 | G2/36 | A2/36 | A2/36 | D2/36 |
[A.chords]
Dm/36 | Dm/36 | A7/36 | Dm/36 | Gm/36 | Gm/36 | A/36 | A7/36 | Dm/36 | Dm/36 | C/36 | Dm/36 | Gm/36 | Dm/36 | A7/36 | Dm/36 |

[B.lead]
F5/6 E5/6 F5/12 C5/12 | A5/24 F5/12 | E5/6 D5/6 E5/12 Bb4/12 | G5/24 E5/12 | D5/6 C#5/6 D5/12 F5/12 | Bb5/24 G5/12 | A5/12 G5/12 E5/12 | C#5/36 |
F5/6 E5/6 F5/12 A5/12 | C6/24 A5/12 | Bb5/12 A5/12 G5/12 | E5/36 | F5/12 D5/12 Bb4/12 | E5/12 D5/12 C#5/12 | D5/36 | r/36 |
[B.counter]
A4/36 | C5/36 | G4/36 | Bb4/36 | F4/36 | D5/36 | C#5/36 | E4/36 | A4/36 | F4/36 | D5/36 | C5/36 | Bb4/36 | A4/36 | F4/36 | A4/36 |
[B.bass]
F2/36 | F2/36 | C3/36 | C3/36 | Bb2/36 | G2/36 | A2/36 | A2/36 | F2/36 | F2/36 | G2/36 | C3/36 | Bb2/36 | A2/36 | D2/36 | D2/36 |
[B.chords]
F/36 | F/36 | C/36 | C7/36 | Bb/36 | Gm/36 | A/36 | A7/36 | F/36 | F/36 | Gm/36 | C/36 | Bb/36 | A7/36 | Dm/36 | Dm/36 |
`;
const shourou = `
key: A
meter: 48
bpm: 92

[A.lead]
E5/12 C#5/12 A4/12 E5/12 | F#5/24 E5/24 | D5/12 F#5/12 E5/12 D5/12 | C#5/36 r/12 | E5/12 A5/12 G#5/12 E5/12 | F#5/12 A5/12 D5/24 | B4/12 C#5/12 D5/12 G#4/12 | A4/48 |
[A.counter]
C#5/12 B4/12 A4/12 E4/12 | A4/12 C#5/12 B4/12 E4/12 | A4/12 B4/12 C#5/12 A4/12 | C#5/12 A4/12 B4/12 E4/12 | E4/12 B4/12 C#5/12 A4/12 | D5/48 | G#4/48 | E4/48 |
[A.bass]
A2/48 | D3/24 A2/24 | B2/48 | A2/48 | C#3/48 | D3/48 | E2/48 | A2/48 |
[A.chords]
A/48 | D/24 A/24 | Bm/48 | A/48 | C#m/48 | D/48 | E7/48 | A/48 |

[B.lead]
C#5/18 D5/6 E5/24 | A5/18 G#5/6 F#5/24 | B4/18 C#5/6 D5/24 | G#5/18 F#5/6 E5/24 | C#5/18 D5/6 E5/12 A5/12 | B5/24 A5/12 F#5/12 | E5/12 A5/12 G#5/12 B4/12 | A5/48 |
[B.counter]
A4/48 | C#5/24 A4/24 | F#4/48 | B4/24 G#4/24 | A4/48 | D5/48 | C#5/24 D5/24 | C#5/48 |
[B.bass]
A2/24 E3/24 | F#2/24 C#3/24 | B2/24 F#2/24 | E2/24 B2/24 | A2/24 C#3/24 | D3/24 B2/24 | E3/24 E2/24 | A2/48 |
[B.chords]
A/48 | F#m/48 | Bm/48 | E/48 | A/48 | D/24 Bm/24 | A/24 E7/24 | A/48 |
`;
const mojiban = `
key: D
meter: 48
bpm: 76

[A.lead]
A4/12 D5/24 E5/12 | F#5/36 A5/12 | B5/24 A5/12 F#5/12 | E5/48 | F#5/12 B5/24 A5/12 | G5/24 E5/12 G5/12 | F#5/24 E5/12 C#5/12 | D5/48 |
[A.counter]
F#4/48 | A4/48 | D5/48 | C#5/24 A4/24 | D5/48 | B4/48 | A4/24 G4/24 | F#4/48 |
[A.bass]
D2/48 | F#2/48 | G2/48 | A2/48 | B2/48 | E2/48 | A2/48 | D2/48 |
[A.chords]
D/48 | F#m/48 | G/48 | A/48 | Bm/48 | Em/48 | A7/48 | D/48 |

[B.lead]
D6/24 C#6/12 B5/12 | A5/36 F#5/12 | G5/12 B5/12 D6/24 | C#6/36 A5/12 | B5/24 C#6/12 D6/12 | E6/24 D6/12 B5/12 | A5/24 G5/12 E5/12 | D5/48 |
[B.counter]
F#5/48 | D5/48 | D5/48 | E5/48 | D5/48 | G5/48 | F#5/24 C#5/24 | A4/48 |
[B.bass]
B2/48 | D3/48 | G2/48 | A2/48 | G2/48 | E2/48 | A2/48 | D2/48 |
[B.chords]
Bm/48 | D/48 | G/48 | A/48 | G/48 | Em/48 | A7/48 | D/48 |
`;
const ningyou = `
key: F
meter: 36
bpm: 100

[A.lead]
C6/12 A5/12 F5/12 | G5/6 A5/6 Bb5/12 G5/12 | E5/12 G5/12 C6/12 | A5/36 | D6/12 Bb5/12 G5/12 | C6/12 A5/12 F5/12 | G5/12 F5/6 E5/6 G5/12 | F5/36 |
C6/12 A5/12 F5/12 | A5/6 C6/6 F6/24 | E6/12 D6/12 C6/12 | D6/24 Bb5/12 | G5/6 Bb5/6 D6/12 C6/12 | A5/12 F5/12 A5/12 | Bb5/12 G5/12 E5/12 | F5/36 |
[A.bass]
F3/36 | C3/36 | C3/36 | F3/36 | Bb2/36 | F3/36 | C3/36 | F3/36 | F3/36 | D3/36 | A2/36 | Bb2/36 | G2/36 | F3/36 | C3/36 | F3/36 |
[A.chords]
F/36 | C7/36 | C7/36 | F/36 | Gm/36 | F/36 | C7/36 | F/36 | F/36 | Dm/36 | Am/36 | Bb/36 | Gm/36 | F/36 | C7/36 | F/36 |

[B.lead]
A5/18 Bb5/6 A5/12 | F5/24 D5/12 | G5/18 A5/6 G5/12 | E5/36 | F5/12 A5/12 D6/12 | D6/12 C6/12 Bb5/12 | A5/12 G5/12 E5/12 | C5/36 |
[B.counter]
F5/36 | D5/36 | E5/36 | C5/36 | A4/36 | F5/36 | C5/36 | A4/36 |
[B.bass]
D3/36 | Bb2/36 | C3/36 | A2/36 | D3/36 | Bb2/36 | C3/36 | F3/36 |
[B.chords]
Dm/36 | Bb/36 | C/36 | Am/36 | Dm/36 | Bb/36 | C7/36 | F/36 |
`;
const butou = `
key: Gm
meter: 36
bpm: 138

[intro.harp]
D5/12 D5/12 D5/12 | D5/12 D5/12 D5/12 | D5/12 D5/12 D5/12 | D5/12 D5/12 D5/12 |
[intro.counter]
r/36 | r/36 | [A4 Eb5]/36 | [A4 Eb5]/36 |
[intro.chords]
D/36 | D/36 | D7/36 | D7/36 |

[A.lead]
D5/6 r/6 G5/6 r/6 A5/6 r/6 | Bb5/12 A5/6 G5/6 F#5/12 | G5/12 Bb5/12 D6/12 | D6/24 r/12 | Eb6/12 D6/6 C6/6 Bb5/12 | D6/12 C6/6 Bb5/6 A5/12 | C6/12 Bb5/6 A5/6 F#5/12 | G5/24 r/12 |
D5/6 r/6 G5/6 r/6 A5/6 r/6 | Bb5/12 D6/6 C6/6 Bb5/12 | C6/12 Eb6/12 G6/12 | F#6/24 D6/12 | G6/12 D6/12 Bb5/12 | C6/12 A5/12 Eb5/12 | D5/6 F#5/6 A5/6 C6/6 F#5/12 | G5/24 r/12 |
[A.bass]
G2/36 | D2/36 | G2/36 | D2/36 | C3/36 | G2/36 | D2/36 | G2/36 | G2/36 | G2/36 | C3/36 | D2/36 | G2/36 | C3/36 | D2/36 | G2/36 |
[A.chords]
Gm/36 | D7/36 | Gm/36 | D/36 | Cm/36 | Gm/36 | D7/36 | Gm/36 | Gm/36 | Gm/36 | Cm/36 | D/36 | Gm/36 | Cm/36 | D7/36 | Gm/36 |

[B.lead]
D6/36 | C#6/36 | C6/36 | B5/36 | Bb5/24 D6/12 | A5/24 C6/12 | G5/12 F#5/12 A5/12 | G5/36 |
[B.counter]
G4/36 | G4/36 | F#4/36 | G4/36 | D5/36 | Eb5/36 | C5/36 | Bb4/36 |
[B.bass]
G2/36 | A2/36 | D2/36 | G2/36 | G2/36 | C3/36 | D2/36 | G2/36 |
[B.chords]
Gm/36 | A7/36 | D7/36 | G/36 | Gm/36 | Cm/36 | D7/36 | Gm/36 |
`;
const win = `
key: E
meter: 60
bpm: 112

[A.lead]
E4/12 G#4/12 F#4/12 B3/24 | E4/12 F#4/12 G#4/12 E4/24 | G#4/12 E4/12 F#4/12 B3/24 | B3/12 F#4/12 G#4/12 E4/24 |
E3/30 E3/30 | E3/30 E3/30 | E3/30 E3/30 | E3/30 E3/30 | E3/30 E3/30 | E3/30 E3/30 |
[A.counter]
r/60 | r/60 | r/60 | r/60 |
[G#5 B5]/60 | [A5 C#6]/60 | [G#5 E6]/60 | [F#5 B5]/60 | [A5 C#6]/30 [B5 D#6]/30 | [G#5 E6]/60 |
[A.bass]
E2/60 | C#3/60 | A2/24 B2/36 | B2/36 E2/24 | E2/60 | A2/60 | E2/60 | B2/60 | A2/30 B2/30 | E2/60 |
[A.chords]
E/60 | C#m/60 | A/24 B/36 | B/36 E/24 | E/60 | A/60 | E/60 | B/60 | A/30 B7/30 | E/60 |
`;
const over = `
key: Em
meter: 48
bpm: 60

[A.lead]
B4/12 G4/12 E4/12 B3/12 | C5/18 A4/6 E4/24 | A4/18 F#4/6 D#4/24 | E4/48 |
[A.bass]
E2/48 | A2/48 | B2/48 | E2/48 |
[A.chords]
Em/48 | Am/48 | B7/48 | Em/48 |
`;

export default {
  score: { start, andante, furiko, shourou, mojiban, ningyou, butou, win, over },
  band: {
    kane: { short: { lo: 40, hi: 96, sec: 3.2, tap: 0.1, parts: [[0.5, 0.35, 2.6], [1, 1, 2.2], [1.19, 0.4, 1.4], [1.5, 0.25, 1], [2, 0.5, 0.9], [2.74, 0.25, 0.5], [3.76, 0.12, 0.3]] }, seat: [-0.15, 0.4, 0.65], centre: 64 },
    suzugane: { short: { lo: 67, hi: 103, sec: 1.6, tap: 0.18, parts: [[1, 1, 1.2], [2.76, 0.35, 0.45], [5.4, 0.15, 0.2]] }, seat: [0.35, 0.28, 0.5], centre: 84 },
    organ: { long: { lo: 36, hi: 96, sec: 4, voices: 2, spread: 5, vib: 3, attack: 0.12, amp: (k) => [0, 1, 0.6, 0.2, 0.3, 0.05, 0.12, 0, 0.1][k] || 0 }, seat: [0, 0.24, 0.6], centre: 62 },
    kachi: { drum: { sec: 0.07, noise: [0.3, 0.006, 0.2, 0.95], parts: [[7.5, 0.8, 0.02], [11, 0.4, 0.012]] }, seat: [-0.35, 0.3, 0.2] },
    koto2: { drum: { sec: 0.1, noise: [0.2, 0.008, 0.3, 0.7], parts: [[4.6, 0.9, 0.035], [7.1, 0.35, 0.02]] }, seat: [0.35, 0.3, 0.25] },
  },
  plan: {
    // 月の屋根：鐘がひとりで時を告げ、オルゴールと弦が受ける
    start: { vol: 1.3, form: [
      { s: 'A', loud: 0.9, lead: [['kane', 0, 0.9]], bass: [['cellos', 0, 0.35]], grid: [['violins', 'x----', 0.25, 12], ['kachi', 'x.x.x.x.x.', 0.25]] },
      { s: 'B', lead: [['box', 12, 0.8], ['celesta', 0, 0.35]], counter: [['clarinet', 0, 0.55]], bass: [['pizz', 0, 0.7], ['cellos', 0, 0.3]], grid: [['harp', '1.3.5.3.5.', 0.35], ['kachi', 'x...x...x.', 0.25], ['koto2', '..x...x...', 0.22]] },
      { s: 'B', lead: [['violins', 0, 0.85], ['flute', 0, 0.35]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1234543212', 0.4], ['suzugane', 'x....', 0.2]] },
    ] },
    // 歯車の屋根：刻みの上の小さなアンダンテ。二巡目で楽器が入れ替わる
    andante: { vol: 1.1, form: [
      { s: 'A', loud: 0.9, lead: [['violins', 0, 0.95]], bass: [['bassoon', 0, 0.75, 's'], ['pizz', 0, 0.6]], grid: [['kachi', 'x.x.x.x.', 0.18]] },
      { s: 'B', lead: [['violins', 0, 0.85], ['flute', 0, 0.55]], counter: [['clarinet', 0, 0.55]], bass: [['bassoon', 0, 0.75, 's'], ['pizz', 0, 0.6]], grid: [['kachi', 'x.x.x.x.', 0.2], ['triangle', 'x...', 0.25]] },
      { s: 'A', lead: [['flute', 0, 0.8], ['box', 12, 0.45]], counter: [['oboe', 12, 0.3]], bass: [['clarinet', 12, 0.5, 's'], ['pizz', 0, 0.75]], grid: [['kachi', 'x...x...', 0.3], ['koto2', '..x...x.', 0.3], ['suzugane', 'x.......', 0.18]] },
      { s: 'B', lead: [['celesta', 0, 0.8], ['oboe', 0, 0.6]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.45, 's'], ['pizz', 0, 0.75]], grid: [['harp', '1.3.5.3.', 0.3, 12], ['kachi', 'x...x...', 0.28], ['koto2', '..x...x.', 0.28]] },
    ] },
    // 振り子の回廊
    furiko: { vol: 0.98, form: [
      { s: 'A', lead: [['clarinet', 0, 0.9]], bass: [['pizz', 0, 0.85]], grid: [['pizz', '.,,', 0.5], ['kachi', 'x..', 0.35], ['koto2', '.x.', 0.25]] },
      { s: 'B', lead: [['violins', 0, 0.85]], counter: [['horn', -12, 0.4]], bass: [['pizz', 0, 0.8], ['cellos', 0, 0.35]], grid: [['harp', '135', 0.35, 12], ['triangle', 'x..|...', 0.25]] },
      { s: 'A', lead: [['violins', 0, 0.75], ['oboe', 0, 0.55]], bass: [['bassoon', 0, 0.7, 's'], ['pizz', 0, 0.8]], grid: [['organ', '.,,', 0.4, 12], ['suzugane', 'x..|...|...|...', 0.3], ['kachi', 'x..', 0.3], ['koto2', '.x.', 0.22]] },
      { s: 'B', loud: 1.05, lead: [['violins', 0, 0.85], ['flute', 0, 0.55]], counter: [['clarinet', 0, 0.55]], bass: [['cellos', 0, 0.6], ['pizz', 0, 0.7]], grid: [['horn', '.,,', 0.5], ['timpani', 'x..', 0.3], ['triangle', 'x..|...', 0.25]] },
    ] },
    // 鐘楼
    shourou: { vol: 1.05, form: [
      { s: 'A', lead: [['kane', 0, 0.75]], counter: [['horn', -12, 0.35]], bass: [['pizz', 0, 0.7]], grid: [['violins', '.,.,', 0.4], ['triangle', 'x...', 0.2]] },
      { s: 'B', lead: [['violins', 0, 0.85], ['flute', 0, 0.45]], counter: [['clarinet', 0, 0.5]], bass: [['cellos', 0, 0.55]], grid: [['suzugane', '1.3.5.3.', 0.22], ['harp', '12345432', 0.3], ['timpani', 'x.......', 0.3]] },
      { s: 'A', lead: [['trumpet', 0, 0.55], ['suzugane', 12, 0.45]], counter: [['kane', -12, 0.35]], bass: [['cellos', 0, 0.45], ['pizz', 0, 0.6]], grid: [['horn', '.,.,', 0.45], ['kachi', 'x...x...', 0.2]] },
      { s: 'B', loud: 1.05, lead: [['violins', 0, 0.9], ['oboe', 0, 0.4]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.55], ['trombone', 0, 0.3]], grid: [['kane', 'o...', 0.35], ['harp', '1.3.5.6.', 0.35, 12], ['timpani', 'x...x...', 0.3]] },
    ] },
    // 大文字盤の広場：弦とオルガン、二巡目で鐘と金管
    mojiban: { vol: 0.8, form: [
      { s: 'A', loud: 0.9, lead: [['cellos', -24, 1], ['horn', -12, 0.5]], counter: [['violins', 0, 0.45]], bass: [['cellos', 0, 0.5]], grid: [['harp', '12345654', 0.45], ['organ', 'x---', 0.35]] },
      { s: 'B', lead: [['violins', -12, 0.9], ['flute', 0, 0.45]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345678', 0.45], ['organ', 'x---', 0.4], ['suzugane', 'x...', 0.2], ['timpani', 'x.......', 0.3]] },
      { s: 'A', loud: 1.05, lead: [['violins', 0, 0.9], ['trumpet', -12, 0.5]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.55], ['trombone', 0, 0.35]], grid: [['harp', '1234567876543212', 0.4], ['kane', 'o.......', 0.45], ['timpani', 'x...x...', 0.3], ['organ', 'x---', 0.35]] },
      { s: 'B', loud: 1.08, lead: [['violins', -12, 0.85], ['trumpet', -12, 0.45], ['suzugane', 0, 0.3]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.6], ['trombone', 0, 0.4]], grid: [['organ', 'x---', 0.45, 12], ['kane', 'o.......', 0.4], ['cymbal', 'x...|....|....|....', 0.22], ['timpani', 'x...x.x.', 0.3]] },
    ] },
    // 人形の回廊：オルゴール
    ningyou: { vol: 1.7, form: [
      { s: 'A', lead: [['box', 0, 0.95]], bass: [['pizz', 0, 0.6]], grid: [['celesta', '.,,', 0.3, 12]] },
      { s: 'B', lead: [['celesta', 0, 0.85], ['flute', 0, 0.35]], counter: [['clarinet', 0, 0.45]], bass: [['pizz', 0, 0.65]], grid: [['harp', '135', 0.35, 12], ['triangle', 'x..|...', 0.2]] },
      { s: 'A', lead: [['glock', 0, 0.4], ['oboe', -12, 0.55]], bass: [['bassoon', 0, 0.55, 's'], ['pizz', 0, 0.55]], grid: [['pizz', '.,,', 0.5], ['koto2', '.x.', 0.2], ['kachi', 'x..', 0.2]] },
      { s: 'B', lead: [['box', 0, 0.8], ['violins', -12, 0.6]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['celesta', '.,,', 0.3, 12], ['suzugane', 'x..|...', 0.2]] },
    ] },
    // 真夜中の舞踏：12打と三全音のあと、木の骨が鳴るワルツ
    butou: { vol: 0.92, loop: 1, form: [
      { s: 'intro', harp: [['harp', -12, 0.95]], counter: [['violins', 0, 0.75]] },
      { s: 'A', lead: [['violins', 0, 0.9]], bass: [['pizz', 0, 0.85]], grid: [['pizz', '.,,', 0.55], ['wood', 'x..', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.8], ['oboe', -12, 0.45]], counter: [['clarinet', 0, 0.5]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135', 0.4, 12], ['timpani', 'x..', 0.3]] },
      { s: 'A', loud: 1.05, lead: [['violins', 0, 0.8], ['glock', 0, 0.3], ['flute', 0, 0.5]], bass: [['bassoon', 0, 0.65, 's'], ['pizz', 0, 0.8]], grid: [['horn', '.,,', 0.5], ['wood', 'x.x', 0.35], ['triangle', 'x..|...', 0.25], ['timpani', 'x..', 0.25]] },
      { s: 'B', lead: [['horn', -12, 0.65], ['violins', 0, 0.6]], counter: [['cellos', -24, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['organ', 'x', 0.35], ['kane', 'o..|...', 0.3], ['wood', '.xx', 0.22]] },
    ] },
    win: { vol: 1.25, fresh: true, last: true, form: [{ s: 'A', lead: [['kane', 0, 1]], counter: [['violins', -12, 0.55], ['organ', -12, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1234567876', 0.3], ['suzugane', 'x.x.x.x.x.', 0.14]] }] },
    over: { vol: 1.3, fresh: true, last: true, form: [{ s: 'A', slow: 0.6, lead: [['box', 12, 0.9], ['clarinet', 0, 0.4]], bass: [['cellos', 0, 0.45]], grid: [['kachi', 'x...x...', 0.25]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'start';
    if (b.vy < -6) return null;
    if (b.y > 15) {
      if (b.z >= 12.8) return 'shourou';
      return b.x >= 13.8 ? 'furiko' : 'andante';
    }
    if (b.z < 23) return 'shourou';
    if (b.z >= 32.5) return 'butou';
    return b.x >= 7 ? 'mojiban' : 'ningyou';
  },
  sounds: {
    // 時の鐘を12打
    goal: (s, t) => {
      for (let i = 0; i < 12; i++) for (const [f, v] of [[164.8, 0.2], [329.6, 0.12], [392, 0.06], [659.3, 0.04]]) s.tone(f, t + i * 0.42, i === 11 ? 3 : 1.1, v, 'sine');
    },
    'hit:metal': (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(523, t, 0.25, k * 0.16, 'sine'); s.tone(1437, t, 0.12, k * 0.1, 'sine'); s.burst(t, 0.02, k * 0.2, 4000); },
    hit: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(330, t, 0.09, k * 0.3, 'triangle', 300); s.burst(t, 0.025, k * 0.22, 2600); },
    bump: (s, t) => [392, 932, 1568].forEach((f, i) => s.tone(f, t + i * 0.01, 0.7 - i * 0.15, 0.18 - i * 0.05, 'sine')),
    swing: (s, t) => { s.burst(t, 0.3, 0.16, 700); s.tone(110, t, 0.3, 0.12, 'sine', 80); },
    strike: (s, t) => { [196, 466, 784].forEach((f, i) => s.tone(f, t, 1.2 - i * 0.3, 0.2 - i * 0.05, 'sine')); s.burst(t, 0.05, 0.3, 1500); },
    check: (s, t) => [659.3, 830.6, 740, 493.9].forEach((f, i) => s.voice('glass', f, t + i * 0.13, 0.9, 0.7)),
    ride: (s, t) => { for (let i = 0; i < 6; i++) s.burst(t + i * 0.09, 0.02, 0.2, 3000); s.tone(220, t, 0.6, 0.08, 'triangle', 330); },
    tick: (s, t) => { s.burst(t, 0.012, 0.25, 5000); s.tone(2100, t, 0.03, 0.08, 'triangle', 1500); },
    hop: (s, t) => { s.tone(260, t, 0.2, 0.2, 'triangle', 660); },
    fall: (s, t) => { s.tone(880, t, 0.7, 0.14, 'sine', 220); for (let i = 0; i < 5; i++) s.burst(t + i * (0.08 + i * 0.03), 0.02, 0.18, 3000); },
    timeup: (s, t) => [0, 0.5, 1.1].forEach((d) => { s.tone(165, t + d, 0.6, 0.3, 'sine'); s.tone(392, t + d, 0.3, 0.1, 'sine'); }),
  },
  world: { air: ['wind'], space: 0.45 },
  bridge: { run: 'suzugane', hold: [['organ', 0.2]], roll: 'timpani', swell: 'swell' },
};
