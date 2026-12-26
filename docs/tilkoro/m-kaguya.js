// 竹取物語の曲。フォスター「故郷の人々」、パガニーニの主題、ヴェルディ「怒りの日」、荒城の月(滝廉太郎)の冒頭、ほかは自作。編曲は自作
// フォスター「故郷の人々」。5音の節なので琴と尺八に合う
const furusato = `
key: C
meter: 48
bpm: 68

[A.lead]
E4/24 D4/6 C4/6 E4/6 D4/6 | C4/12 C5/9 A4/3 C5/24 | G4/24 E4/12 C4/12 | D4/36 r/12 |
E4/24 D4/6 C4/6 E4/6 D4/6 | C4/12 C5/9 A4/3 C5/24 | G4/12 E4/9 C4/3 D4/12 D4/12 | C4/36 r/12 |
[A.counter]
G3/48 | E3/24 A3/24 | C4/24 G3/24 | B3/48 |
G3/48 | E3/24 A3/24 | C4/24 B3/24 | E3/48 |
[A.bass]
C3/24 G3/24 | C3/24 F2/24 | C3/24 E3/24 | G2/24 D3/24 |
C3/24 G3/24 | C3/24 F2/24 | C3/24 G2/24 | C3/48 |
[A.chords]
C/48 | C/24 F/24 | C/48 | G/48 |
C/48 | C/24 F/24 | C/24 G7/24 | C/48 |

[B.lead]
B4/18 C5/6 D5/12 G4/12 | G4/18 A4/6 G4/12 C5/12 | C5/12 A4/12 F4/12 A4/12 | G4/36 r/12 |
E4/24 D4/6 C4/6 E4/6 D4/6 | C4/12 C5/9 A4/3 C5/24 | G4/12 E4/9 C4/3 D4/12 D4/12 | C4/48 |
[B.counter]
D4/48 | E4/48 | F4/24 C4/24 | E4/24 D4/24 |
G3/48 | E3/24 A3/24 | C4/24 B3/24 | G3/48 |
[B.bass]
G2/24 D3/24 | C3/24 E3/24 | F2/24 C3/24 | C3/24 G2/24 |
C3/24 G3/24 | C3/24 F2/24 | C3/24 G2/24 | C3/24 C2/24 |
[B.chords]
G/48 | C/48 | F/48 | C/24 G7/24 |
C/48 | C/24 F/24 | C/24 G7/24 | C/48 |

[C.lead]
E4/18 G4/6 D4/6 C4/6 E4/6 D4/6 | C4/6 G4/6 C5/6 D5/3 C5/3 A4/6 G4/6 C5/12 | G4/12 A4/6 G4/6 E4/6 D4/6 C4/12 | D4/12 E4/6 D4/6 B3/6 D4/6 G4/12 |
E4/18 G4/6 D4/6 C4/6 E4/6 D4/6 | C4/6 G4/6 C5/6 E5/6 D5/6 C5/6 A4/6 C5/6 | G4/6 A4/6 E4/6 C4/6 D4/6 E4/6 D4/12 | C4/36 r/12 |
[C.counter]
C4/48 | G3/24 F3/24 | E3/48 | G3/48 |
C4/48 | G3/24 A3/24 | E3/24 F3/24 | E3/48 |
[C.bass]
C3/48 | E3/24 F2/24 | C3/48 | G2/48 |
A2/48 | E3/24 F2/24 | G2/48 | C3/48 |
[C.chords]
C/48 | C/24 F/24 | C/48 | G/48 |
Am/48 | C/24 F/24 | C/24 G7/24 | C/48 |
`;
// 雅楽ふう（自作）
const gagaku = `
key: D
meter: 48
bpm: 66

[A.lead]
B4/36 A4/12 | B4/24 D5/24 | E5/36 D5/12 | B4/48 |
A4/36 F#4/12 | A4/24 B4/24 | D5/12 B4/12 A4/24 | B4/48 |
[A.counter]
F#4/48 | G4/48 | A4/48 | F#4/48 |
E4/48 | D4/48 | A4/24 E4/24 | F#4/48 |
[A.bass]
B2/48 | G2/48 | A2/48 | B2/48 |
E2/48 | D3/48 | A2/48 | B2/48 |
[A.chords]
Bm7/48 | Gmaj7/48 | Asus4/48 | Bm7/48 |
Em7/48 | Dadd9/48 | Asus4/48 | Bm7/48 |

[B.lead]
D5/24 E5/24 | F#5/36 E5/12 | D5/24 B4/24 | A4/48 |
B4/24 A4/12 F#4/12 | E4/36 F#4/12 | A4/24 B4/24 | B4/48 |
[B.counter]
A4/48 | B4/48 | G4/48 | E4/48 |
F#4/48 | B3/48 | E4/48 | F#4/48 |
[B.bass]
D3/48 | B2/48 | G2/48 | A2/48 |
B2/48 | E2/48 | A2/48 | B2/48 |
[B.chords]
Dadd9/48 | Bm7/48 | Gmaj7/48 | Asus4/48 |
Bm7/48 | Em7/48 | Asus4/48 | Bm7/48 |
`;
// 玉の枝。はねる節（自作）
const tama = `
key: Am
meter: 48
bpm: 92

[A.lead]
E5/12 E5/6 F5/6 E5/12 B4/12 | C5/12 B4/6 A4/6 B4/24 | E5/12 F5/12 A5/12 F5/12 | E5/36 r/12 |
A5/12 F5/6 E5/6 F5/12 E5/12 | C5/12 E5/6 C5/6 B4/24 | A4/12 B4/12 C5/12 E5/12 | B4/36 r/12 |
[A.counter]
A4/24 G#4/24 | A4/24 E4/24 | A4/48 | B4/24 G#4/24 |
C5/48 | A4/24 E4/24 | E4/48 | E4/48 |
[A.bass]
A2/24 E3/24 | A2/24 E2/24 | D3/24 F2/24 | E2/24 B2/24 |
F2/24 C3/24 | A2/24 E2/24 | A2/24 A2/24 | E2/24 E3/24 |
[A.chords]
Am/24 E/24 | Am/24 E/24 | Dm/24 F/24 | E/48 |
F/48 | Am/24 E/24 | Am/48 | Esus4/48 |

[B.lead]
B4/6 C5/6 E5/12 E5/24 | F5/6 E5/6 C5/12 E5/24 | A5/12 B5/12 C6/12 B5/12 | A5/6 B5/6 A5/12 F5/24 |
E5/12 C5/12 E5/12 F5/12 | E5/12 C5/12 B4/24 | A4/12 B4/6 C5/6 B4/12 A4/12 | B4/48 |
[B.counter]
E4/48 | A4/48 | C5/48 | A4/48 |
A4/48 | A4/24 G#4/24 | E4/48 | E4/48 |
[B.bass]
E2/24 B2/24 | F2/24 C3/24 | A2/24 E3/24 | D3/24 F2/24 |
A2/24 D3/24 | A2/24 E2/24 | A2/24 E3/24 | E2/48 |
[B.chords]
Em/48 | F/48 | Am/48 | Dm/48 |
Am/24 F/24 | Am/24 E/24 | Am/48 | E/48 |
`;
// 火鼠の皮衣。パガニーニ「カプリース第24番」の主題(B まで)と、同じ和音の変奏
const hi = `
key: Am
meter: 48
bpm: 108

[A.lead]
A4/12 A4/3 C5/3 B4/3 A4/3 E5/12 E4/12 | A4/12 A4/3 C5/3 B4/3 A4/3 E4/24 | A4/12 A4/3 C5/3 B4/3 A4/3 E5/12 E4/12 | A4/12 A4/3 C5/3 B4/3 A4/3 E4/24 |
[A.counter]
C4/24 B3/24 | C4/24 G#3/24 | E4/24 G#4/24 | E4/24 B3/24 |
[A.bass]
A2/12 E3/12 E2/12 B2/12 | A2/12 E3/12 E2/24 | A2/12 C3/12 E2/12 G#2/12 | A2/12 E3/12 E2/12 E3/12 |
[A.chords]
Am/24 E/24 | Am/24 E/24 | Am/24 E/24 | Am/24 E/24 |

[B.lead]
A4/6 D5/6 F5/6 A5/6 G4/6 C5/6 E5/6 G5/6 | F4/6 B4/6 D5/6 F5/6 E4/6 A4/6 C5/6 E5/6 | D#4/6 F#4/6 B4/12 E4/6 G#4/6 B4/12 | C5/6 B4/6 A4/6 G#4/6 A4/24 |
[B.counter]
F4/24 E4/24 | D4/24 C4/24 | A3/24 G#3/24 | E4/24 C4/24 |
[B.bass]
D3/24 C3/24 | B2/24 A2/24 | B2/24 E2/24 | F2/12 E2/12 A2/24 |
[B.chords]
Dm/24 C/24 | Bdim/24 Am/24 | B7/24 E/24 | F/12 E/12 Am/24 |

[C.lead]
A4/3 B4/3 C5/3 D5/3 E5/3 D5/3 C5/3 B4/3 E5/3 D#5/3 E5/3 B4/3 G#4/3 B4/3 E4/6 | A4/3 C5/3 E5/3 A5/3 G#5/3 A5/3 E5/3 C5/3 B4/3 E5/3 G#5/3 B5/3 E5/12 |
A5/3 G#5/3 A5/3 E5/3 C5/3 E5/3 A4/6 B4/3 C5/3 B4/3 A4/3 G#4/3 B4/3 E5/6 | C5/3 B4/3 A4/3 C5/3 E5/3 C5/3 A5/6 G#5/3 F5/3 E5/3 D5/3 B4/3 G#4/3 E4/6 |
[C.counter]
E4/24 B3/24 | C4/24 D4/24 | C4/24 D4/24 | E4/24 B3/24 |
[C.bass]
A2/12 A2/12 E2/12 E2/12 | A2/12 C3/12 E2/12 G#2/12 | A2/12 A2/12 E2/12 E2/12 | A2/12 C3/12 E2/24 |
[C.chords]
Am/24 E/24 | Am/24 E/24 | Am/24 E/24 | Am/24 E/24 |

[D.lead]
A4/4 D5/4 F5/4 A5/4 F5/4 D5/4 G4/4 C5/4 E5/4 G5/4 E5/4 C5/4 | F4/4 B4/4 D5/4 F5/4 D5/4 B4/4 E4/4 A4/4 C5/4 E5/4 C5/4 A4/4 |
B4/4 D#5/4 F#5/4 B5/4 F#5/4 D#5/4 E5/4 G#5/4 B5/4 E6/4 B5/4 G#5/4 | F5/4 C5/4 A4/4 E5/4 B4/4 G#4/4 A4/12 A5/6 r/6 |
[D.bass]
D3/24 C3/24 | B2/24 A2/24 | B2/24 E2/24 | F2/12 E2/12 A2/24 |
[D.chords]
Dm/24 C/24 | Bdim/24 Am/24 | B7/24 E/24 | F/12 E/12 Am/24 |
`;
// 荒海と龍。ヴェルディ「レクイエム」の「怒りの日」
const ryu = `
key: Gm
meter: 48
bpm: 144

[A.lead]
[G4 Bb4 D5 G5]/12 r/12 [G4 Bb4 D5 G5]/12 r/12 | [G4 Bb4 D5 G5]/12 r/12 [G4 Bb4 D5 G5]/12 r/12 | G5/48 | _/36 G5/12 |
[G4 Bb4 D5 G5]/12 r/12 [G4 Bb4 D5 G5]/12 r/12 | [G4 Bb4 D5 G5]/12 r/12 [G4 Bb4 D5 G5]/12 r/12 | A5/48 | _/24 Bb5/24 |
[A.counter]
r/48 | r/48 | D5/6 C#5/6 C5/6 B4/6 Bb4/6 A4/6 Ab4/6 G4/6 | F#4/6 F4/6 E4/6 Eb4/6 D4/24 |
r/48 | r/48 | D6/6 C#6/6 C6/6 B5/6 Bb5/6 A5/6 Ab5/6 G5/6 | F#5/6 F5/6 E5/6 Eb5/6 D5/24 |
[A.bass]
G2/12 r/12 G2/12 r/12 | G2/12 r/12 G2/12 r/12 | G2/24 D3/24 | G2/24 D2/24 |
G2/12 r/12 G2/12 r/12 | G2/12 r/12 G2/12 r/12 | D2/24 D3/24 | D2/24 G2/24 |
[A.chords]
Gm/48 | Gm/48 | Gm/48 | Gm/24 D/24 |
Gm/48 | Gm/48 | D7/48 | D7/24 Gm/24 |

[B.lead]
D6/12 C#6/12 C6/12 B5/12 | Bb5/12 A5/12 Ab5/12 G5/12 | F#5/12 F5/12 E5/12 Eb5/12 | D5/36 D5/12 |
G5/24 F#5/24 | F5/24 E5/24 | Eb5/24 C#5/24 | D5/48 |
[B.counter]
Bb4/48 | G4/48 | A4/24 G4/24 | F#4/48 |
Bb4/24 A4/24 | Ab4/24 G4/24 | G4/48 | F#4/48 |
[B.bass]
G2/12 G3/12 G2/12 G3/12 | E2/12 E3/12 Eb2/12 Eb3/12 | D2/12 D3/12 C2/12 C3/12 | D2/12 D3/12 D2/12 D3/12 |
G2/24 D2/24 | Bb2/24 C3/24 | Eb3/24 A2/24 | D2/48 |
[B.chords]
Gm/48 | Gm/24 Eb/24 | D7/24 Cm/24 | D/48 |
Gm/24 D/24 | Bb7/24 C/24 | Eb/24 A7/24 | D/48 |

[C.lead]
G4/6 r/6 G4/6 r/6 G4/12 r/12 | Ab4/6 r/6 Ab4/6 r/6 Ab4/12 r/12 | A4/6 r/6 A4/6 r/6 Bb4/12 Bb4/12 | C5/24 D5/24 |
Eb5/12 r/12 Eb5/12 r/12 | E5/12 r/12 F#5/12 r/12 | G5/48 | [G4 Bb4 D5 G5]/12 r/36 |
[C.bass]
G2/24 r/24 | F2/24 r/24 | F2/24 G2/24 | Ab2/24 A2/24 |
C3/24 C3/24 | C#3/24 D3/24 | D3/24 D2/24 | G2/12 r/36 |
[C.chords]
Gm/48 | Fm/48 | F/24 Gm/24 | Ab/24 D/24 |
Cm/48 | A7/24 D/24 | Gm/24 D7/24 | Gm/48 |
`;
// 子安貝。段物ふう（自作）
const dan = `
key: Am
meter: 48
bpm: 88

[A.lead]
E5/24 r/12 B4/12 | E5/12 F5/6 E5/6 C5/12 B4/12 | A4/6 B4/6 C5/6 E5/6 B4/24 | A4/12 F4/12 E4/24 |
B4/12 E4/6 B4/6 C5/12 E5/12 | F5/6 A5/6 F5/6 E5/6 F5/24 | B5/12 A5/6 F5/6 E5/6 C5/6 E5/12 | B4/36 r/12 |
A4/6 E4/6 A4/6 B4/6 C5/6 B4/6 C5/6 E5/6 | F5/12 E5/12 C5/12 B4/12 | C5/6 E5/6 F5/6 A5/6 B5/12 A5/12 | F5/6 E5/6 C5/6 B4/6 E5/24 |
[A.bass]
E2/24 E3/24 | A2/24 E2/24 | A2/24 E2/24 | F2/24 E2/24 |
E2/24 A2/24 | D3/24 F2/24 | E3/24 A2/24 | E2/48 |
A2/24 A2/24 | D3/24 A2/24 | A2/24 E2/24 | F2/24 E2/24 |
[A.chords]
E/48 | Am/24 E/24 | Am/24 E/24 | F/24 E/24 |
E/24 Am/24 | Dm/24 F/24 | E/24 Am/24 | Esus4/48 |
Am/48 | Dm/24 Am/24 | Am/24 E/24 | F/24 E/24 |
`;
// 荒城の月（冒頭の二句）と、間の自作の句
const tsuki = `
key: Am
meter: 48
bpm: 72

[A.lead]
E4/12 E4/12 A4/12 B4/12 | C5/12 B4/12 A4/24 | F4/12 F4/12 E4/12 D4/12 | E4/36 r/12 |
E4/12 E4/12 A4/12 B4/12 | C5/12 B4/12 A4/24 | F4/12 D4/12 E4/12 E4/12 | A4/36 r/12 |
[A.counter]
C4/48 | E4/48 | A3/48 | G#3/48 |
C4/48 | E4/48 | A3/24 G#3/24 | C4/48 |
[A.bass]
A2/48 | A2/24 E3/24 | D3/48 | E2/48 |
A2/48 | A2/24 E3/24 | D3/24 E2/24 | A2/48 |
[A.chords]
Am/48 | Am/48 | Dm/48 | E/48 |
Am/48 | Am/48 | Dm/24 E/24 | Am/48 |

[B.lead]
C5/24 B4/12 A4/12 | D5/24 C5/24 | B4/12 C5/12 D5/12 E5/12 | E5/48 |
E5/24 D5/12 C5/12 | F5/24 E5/12 D5/12 | C5/12 A4/12 B4/24 | A4/48 |
[B.counter]
A4/48 | A4/48 | G4/48 | G#4/48 |
A4/48 | A4/48 | E4/24 G#4/24 | E4/48 |
[B.bass]
A2/48 | D3/48 | G2/48 | E2/48 |
C3/48 | D3/48 | E2/48 | A2/48 |
[B.chords]
Am/48 | Dm/48 | G/48 | E/48 |
C/48 | Dm/48 | E/48 | Am/48 |
`;
const win = `
key: Am
meter: 48
bpm: 96

[A.lead]
E4/6 F4/6 B4/6 C5/6 E5/6 F5/6 B5/6 C6/6 | E6/48 | A5/12 A5/12 B5/24 | E5/12 F5/12 B5/6 A5/6 F5/12 | [A4 E5 A5]/48 |
[A.bass]
E2/48 | A2/48 | A2/48 | E2/48 | A2/48 |
[A.chords]
Esus4/48 | Am/48 | Am/48 | Em/24 Dm/24 | Am/48 |
`;
const over = `
key: Am
meter: 48
bpm: 63

[A.lead]
F4/12 F4/12 E4/12 D4/12 | E4/48 | F4/12 D4/12 E4/24 | [A3 E4]/48 |
[A.bass]
D3/48 | E2/48 | E2/48 | A2/48 |
[A.chords]
Dm/48 | E/48 | E/48 | Am/48 |
`;

const rasp = (k) => (k ? 1 / k ** 0.55 : 0);
export default {
  score: { start: furusato, take: furusato, hachi: gagaku, eda: tama, hinezumi: hi, ryu, koyasu: dan, tsuki, win, over },
  band: {
    koto: { short: { lo: 36, hi: 96, sec: 2.2, tap: 0.12, parts: [[1, 1, 1.7], [2, 0.7, 1.1], [3, 0.5, 0.75], [4, 0.35, 0.5], [5, 0.25, 0.35], [7, 0.12, 0.2]] }, seat: [-0.3, 0.55, 0.4], centre: 67 },
    shamisen: { short: { lo: 45, hi: 88, sec: 0.7, tap: 0.35, parts: [[1, 0.8, 0.45], [2, 0.9, 0.35], [3, 0.8, 0.28], [4, 0.55, 0.2], [5.1, 0.45, 0.15], [7.2, 0.3, 0.1], [9.4, 0.2, 0.07]] }, seat: [0.3, 0.42, 0.25], centre: 66 },
    shakuhachi: { long: { lo: 55, hi: 91, sec: 3.5, voices: 1, spread: 0, vib: 20, attack: 0.09, hiss: 0.12, amp: (k) => [0, 1, 0.25, 0.12, 0.05, 0.03][k] || 0 }, seat: [-0.12, 0.5, 0.55], centre: 72 },
    ryuteki: { long: { lo: 62, hi: 100, sec: 3.5, voices: 1, spread: 0, vib: 14, attack: 0.07, hiss: 0.07, amp: (k) => [0, 1, 0.4, 0.15, 0.07][k] || 0 }, seat: [0.15, 0.36, 0.6], centre: 79 },
    hichiriki: { long: { lo: 55, hi: 84, sec: 3.5, voices: 2, spread: 8, vib: 16, attack: 0.12, hiss: 0.03, amp: (k, f) => rasp(k) * Math.exp(-((Math.log2(f / 1500) / 1.3) ** 2)) }, seat: [-0.2, 0.34, 0.5], centre: 69 },
    sho: { long: { lo: 55, hi: 100, sec: 5, voices: 3, spread: 6, vib: 2, attack: 0.7, amp: (k) => [0, 1, 0.55, 0.4, 0.2, 0.14, 0.08][k] || 0 }, seat: [0.1, 0.2, 0.65], centre: 79 },
    suzu: { short: { lo: 72, hi: 108, sec: 1.2, tap: 0.2, parts: [[1, 0.8, 0.9], [1.51, 0.6, 0.6], [2.37, 0.4, 0.4]] }, seat: [0.4, 0.22, 0.5], centre: 91 },
    tsuzumi: { drum: { sec: 0.45, noise: [0.18, 0.025, 0.1, 0.45], parts: [[0.75, 1, 0.24], [1.22, 0.35, 0.12]] }, seat: [0.25, 0.4, 0.45] },
    taiko: { drum: { sec: 1.2, noise: [0.25, 0.08, 0, 0.12], parts: [[0.16, 1, 1], [0.27, 0.5, 0.5], [0.39, 0.25, 0.25]] }, seat: [0, 0.6, 0.45] },
    shimedaiko: { drum: { sec: 0.3, noise: [0.3, 0.02, 0.15, 0.55], parts: [[0.6, 0.8, 0.12], [0.95, 0.4, 0.07]] }, seat: [-0.3, 0.3, 0.3] },
  },
  plan: {
    // 題の面：笙の上に琴がひとりで弾き、尺八が受ける
    start: { vol: 1.8, form: [
      { s: 'A', lead: [['koto', 12, 0.9]], counter: [['shakuhachi', 12, 0.2]], bass: [['koto', 0, 0.45]], grid: [['sho', 'x---', 0.45, 12]] },
      { s: 'B', lead: [['shakuhachi', 12, 0.75]], counter: [['koto', 0, 0.4]], bass: [['koto', 0, 0.6]], grid: [['sho', 'x---', 0.4, 12]] },
      { s: 'C', lead: [['koto', 12, 0.85]], counter: [['shakuhachi', 12, 0.25]], bass: [['koto', 0, 0.5]], grid: [['sho', 'x---', 0.35, 12], ['suzu', 'x.......', 0.18]] },
    ] },
    // 竹林：琴の節、尺八が歌い、琴の飾り、最後は弦と龍笛
    take: { vol: 1.8, speed: 1.05, form: [
      { s: 'A', lead: [['koto', 12, 0.9]], counter: [['shakuhachi', 12, 0.22]], bass: [['koto', 0, 0.55]], grid: [['tsuzumi', '....x...', 0.35]] },
      { s: 'B', lead: [['shakuhachi', 12, 0.8]], counter: [['koto', 0, 0.35]], bass: [['cellos', 0, 0.4]], grid: [['koto', '1.3.5.3.', 0.3, 12], ['tsuzumi', 'x.....x.', 0.3]] },
      { s: 'C', lead: [['koto', 12, 0.85]], counter: [['shakuhachi', 12, 0.3]], bass: [['pizz', 0, 0.55]], grid: [['tsuzumi', '..x...x.', 0.3], ['suzu', '....x...', 0.22]] },
      { s: 'B', lead: [['violins', 12, 0.5], ['ryuteki', 12, 0.35]], counter: [['koto', 0, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.6.', 0.35], ['sho', 'x---', 0.3, 12], ['suzu', 'x...x...', 0.18]] },
    ] },
    // 御石の鉢：雅楽の楽器
    hachi: { vol: 1.9, form: [
      { s: 'A', lead: [['hichiriki', 0, 0.7]], counter: [['shakuhachi', 0, 0.3]], bass: [['cellos', 0, 0.35]], grid: [['sho', 'x---', 0.55, 12], ['taiko', 'x.......', 0.35]] },
      { s: 'B', lead: [['ryuteki', 12, 0.7], ['hichiriki', 0, 0.35]], counter: [['koto', 0, 0.35]], bass: [['cellos', 0, 0.4]], grid: [['sho', 'x---', 0.5, 12], ['taiko', 'x.......', 0.35], ['shimedaiko', '....x.x.', 0.3], ['suzu', 'x.......', 0.25]] },
    ] },
    // 玉の枝
    eda: { vol: 1.8, form: [
      { s: 'A', lead: [['koto', 0, 0.85]], bass: [['pizz', 0, 0.55]], grid: [['suzu', '..x...x.', 0.25], ['tsuzumi', 'x...x.x.', 0.3]] },
      { s: 'B', lead: [['shakuhachi', 0, 0.75]], counter: [['koto', 0, 0.3]], bass: [['pizz', 0, 0.55]], grid: [['koto', '1.3.5.6.', 0.32, 12], ['tsuzumi', 'x.x.x...', 0.3]] },
      { s: 'A', lead: [['ryuteki', 12, 0.55], ['koto', 0, 0.55]], counter: [['shakuhachi', 0, 0.3]], bass: [['cellos', 0, 0.4]], grid: [['shamisen', 'o.f.o.f.', 0.35, 12], ['shimedaiko', 'x.,,x.,,', 0.3], ['suzu', '....x...', 0.25]] },
    ] },
    // 火鼠の皮衣
    hinezumi: { vol: 2.0, form: [
      { s: 'A', lead: [['shamisen', 0, 0.95, 's']], bass: [['pizz', 0, 0.6]], grid: [['shimedaiko', 'x.x.x.x.', 0.35], ['tsuzumi', '....x...', 0.4]] },
      { s: 'B', lead: [['ryuteki', 0, 0.55], ['shamisen', 0, 0.5]], counter: [['shakuhachi', 0, 0.3]], bass: [['pizz', 0, 0.65]], grid: [['taiko', 'x...x...', 0.35], ['shimedaiko', ',,x,,,x,', 0.4]] },
      { s: 'C', lead: [['shamisen', 0, 0.9, 's']], counter: [['cellos', -12, 0.3]], bass: [['pizz', 0, 0.6]], grid: [['shimedaiko', 'x.,,x.,,', 0.35], ['suzu', '....x...', 0.2]] },
      { s: 'A', lead: [['koto', 12, 0.6], ['shamisen', 0, 0.6, 's']], counter: [['shakuhachi', 0, 0.35]], bass: [['cellos', 0, 0.45, 's']], grid: [['taiko', 'x.x.x...', 0.4], ['tsuzumi', '..x...x.', 0.35]] },
      { s: 'D', lead: [['shamisen', 0, 0.8, 's'], ['ryuteki', 0, 0.3]], bass: [['cellos', 0, 0.55, 's']], grid: [['taiko', 'x.x.x.x.', 0.45], ['shimedaiko', 'xxxxx.x.', 0.35]] },
    ] },
    // 荒海と龍
    ryu: { form: [
      { s: 'A', lead: [['horn', -12, 0.65], ['violins', 0, 0.5]], counter: [['violins', 0, 0.55], ['ryuteki', 0, 0.3]], bass: [['cellos', 0, 0.55, 's']], grid: [['taiko', '..x...x.', 0.65]] },
      { s: 'B', lead: [['violins', 0, 0.6], ['trumpet', -12, 0.45]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.55, 's'], ['trombone', 0, 0.3]], grid: [['taiko', 'x.x.x.x.', 0.45], ['shimedaiko', 'x.x.xxx.', 0.3]] },
      { s: 'C', grow: true, lead: [['shamisen', 0, 0.75], ['horn', -12, 0.5]], bass: [['cellos', 0, 0.6]], grid: [['taiko', 'x.x.xrx.', 0.5], ['koto', '1.2.3.4.', 0.3, 12]] },
      { s: 'A', lead: [['trumpet', 0, 0.5], ['shakuhachi', 0, 0.45]], counter: [['violins', 0, 0.55]], bass: [['cellos', 0, 0.55, 's'], ['trombone', 0, 0.3]], grid: [['taiko', 'x.x...x.', 0.6], ['cymbal', 'x.......', 0.18]] },
      { s: 'B', lead: [['violins', 0, 0.55], ['ryuteki', 0, 0.45]], counter: [['shamisen', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['taiko', 'x..xx.x.', 0.5]] },
    ] },
    // 子安貝
    koyasu: { vol: 2.1, form: [
      { s: 'A', lead: [['koto', 0, 0.9]], bass: [['koto', 0, 0.55]], grid: [['tsuzumi', '......x.', 0.35]] },
      { s: 'A', lead: [['koto', 12, 0.6], ['shamisen', 0, 0.45]], bass: [['pizz', 0, 0.55]], grid: [['sho', 'x---', 0.25, 12], ['tsuzumi', '..x...x.', 0.35], ['suzu', 'x.......', 0.22]] },
    ] },
    // 月へ昇る：尺八ひとり → 弦と笙が加わる
    tsuki: { form: [
      { s: 'A', lead: [['shakuhachi', 12, 0.85]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.6.', 0.4], ['sho', 'x---', 0.3, 12]] },
      { s: 'B', lead: [['violins', 0, 0.75], ['ryuteki', 12, 0.3]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345678', 0.35, 12], ['sho', 'x---', 0.45, 12], ['suzu', 'x...x...', 0.22], ['taiko', 'x.......', 0.3]] },
      { s: 'A', lead: [['violins', 12, 0.6], ['koto', 0, 0.6]], counter: [['shakuhachi', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['celesta', '1.3.5.3.', 0.35, 12], ['sho', 'x---', 0.4, 12], ['suzu', '....x...', 0.22]] },
    ] },
    win: { vol: 1.4, fresh: true, last: true, form: [{ s: 'A', lead: [['koto', 0, 0.9], ['ryuteki', 0, 0.5]], bass: [['cellos', 0, 0.6]], grid: [['sho', 'x---', 0.5, 12], ['suzu', 'x.x.x.x.', 0.25], ['taiko', 'x.......', 0.45]] }] },
    over: { vol: 1.2, fresh: true, last: true, form: [{ s: 'A', lead: [['shakuhachi', 0, 0.85]], bass: [['cellos', 0, 0.45]], grid: [['koto', 'o...', 0.5], ['tsuzumi', 'x.......', 0.4]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'start';
    if (b.vy < -6) return null;
    if (b.x > 24 && b.z < 17.6) return 'tsuki';
    if (b.x > 18.5 && b.z < 23) return 'koyasu';
    if (b.z > 24.6 && b.x > 3.8) return 'ryu';
    if (b.z > 19.6 && b.x < 5) return 'hinezumi';
    if (b.z > 11.6 && b.x < 10 && b.y < 9.6) return 'eda';
    if (b.x > 9 && b.z > 9.6 && b.x < 13.6 && b.z < 14) return 'hachi';
    return 'take';
  },
  sounds: {
    goal: (s, t) => { [57, 64, 65, 69, 71, 72, 76, 77, 83, 84, 88].forEach((n, i) => s.voice('koto', 440 * 2 ** ((n - 69) / 12), t + i * 0.055, 1.6, 0.8)); [1760, 2637, 3520].forEach((f, i) => s.tone(f, t + 0.6 + i * 0.09, 1.1, 0.07, 'sine')); },
    'hit:tatami': (s, t, v) => s.burst(t, 0.07, Math.min(v / 9, 1) * 0.35, 500),
    hit: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(392, t, 0.1, k * 0.3, 'triangle', 370); s.burst(t, 0.03, k * 0.2, 2400); },
    bump: (s, t) => [1319, 1976, 2637].forEach((f, i) => s.tone(f, t + i * 0.03, 0.5, 0.16 - i * 0.04, 'sine')),
    check: (s, t) => { [2093, 2637, 3136].forEach((f, i) => s.tone(f, t + i * 0.07, 0.7, 0.09, 'sine')); s.voice('koto', 659, t, 1.2, 0.7); s.voice('koto', 988, t + 0.14, 1.2, 0.7); },
    splash: (s, t) => { s.burst(t, 0.5, 0.45, 1400); s.tone(160, t, 0.35, 0.2, 'sine', 60); },
    hop: (s, t) => { s.tone(300, t, 0.18, 0.2, 'sine', 620); },
    float: (s, t) => [880, 1109, 1319, 1760].forEach((f, i) => s.tone(f, t + i * 0.05, 0.9, 0.05, 'sine')),
    tick: (s, t) => s.tone(950, t, 0.05, 0.18, 'triangle', 700),
    fall: (s, t) => { s.tone(620, t, 0.6, 0.16, 'sine', 180); s.voice('koto', 165, t + 0.1, 1, 0.6); },
    timeup: (s, t) => [0, 0.35, 0.6, 0.78].forEach((d) => { s.tone(330, t + d, 0.22, 0.3, 'sine', 180); s.burst(t + d, 0.04, 0.25, 1800); }),
  },
  world: { air: ['wind', 'birds', 'crickets'], space: 0.38 },
  bridge: { run: 'koto', hold: [['sho', 0.25]], roll: 'taiko', swell: 'swell' },
};
