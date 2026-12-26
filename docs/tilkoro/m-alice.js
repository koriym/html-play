// 不思議の国のアリスの曲。きらきら星・Row, Row, Row Your Boat・Pop Goes the Weasel（いずれも伝承）、
// 裁判はバッハ BWV565 の冒頭、ほかは自作。編曲は自作
const hoshi = `
key: C
meter: 48
bpm: 92

[A.lead]
C5/12 C5/12 G5/12 G5/12 | A5/12 A5/12 G5/24 | F5/12 F5/12 E5/12 E5/12 | D5/12 D5/12 C5/24 |
G5/12 G5/12 F5/12 F5/12 | E5/12 E5/12 D5/24 | G5/12 G5/12 F5/12 F5/12 | E5/12 E5/12 D5/24 |
C5/12 C5/12 G5/12 G5/12 | A5/12 A5/12 G5/24 | F5/12 F5/12 E5/12 E5/12 | D5/12 D5/12 C5/24 |
[A.counter]
E4/48 | F4/24 E4/24 | D4/24 C4/24 | B3/24 C4/24 |
E4/24 D4/24 | C4/24 B3/24 | E4/24 D4/24 | C4/24 B3/24 |
E4/48 | F4/24 E4/24 | D4/24 C4/24 | B3/24 C4/24 |
[A.bass]
C3/24 E3/24 | F3/24 C3/24 | D3/24 A2/24 | G2/24 C3/24 |
C3/24 D3/24 | A2/24 G2/24 | C3/24 D3/24 | A2/24 G2/24 |
C3/24 E3/24 | F3/24 C3/24 | D3/24 A2/24 | G2/24 C3/24 |
[A.chords]
C/48 | F/24 C/24 | Dm/24 Am/24 | G7/24 C/24 |
C/24 G7/24 | Am/24 G/24 | C/24 G7/24 | Am/24 G/24 |
C/48 | F/24 C/24 | Dm/24 Am/24 | G7/24 C/24 |
`;
// 時計を見て走る白うさぎ（自作）
const usagi = `
key: D
meter: 48
bpm: 126

[A.lead]
A5/6 r/6 A5/6 r/6 F#5/12 D5/12 | E5/6 F#5/6 G5/6 A5/6 B5/24 | A5/6 G5/6 F#5/6 E5/6 D5/12 F#5/12 | E5/12 C#5/12 A4/24 |
A5/6 r/6 A5/6 r/6 F#5/12 D5/12 | G5/6 A5/6 B5/6 C#6/6 D6/24 | C#6/6 B5/6 A5/6 G5/6 F#5/12 E5/12 | D5/12 A4/12 D5/12 r/12 |
[A.bass]
D3/12 A2/12 D3/12 A2/12 | G2/12 D3/12 G2/12 D3/12 | D3/12 A2/12 D3/12 A2/12 | A2/12 E3/12 A2/12 E3/12 |
D3/12 A2/12 D3/12 A2/12 | G2/12 D3/12 G2/12 D3/12 | A2/12 E3/12 A2/12 E3/12 | D3/12 A2/12 D3/24 |
[A.chords]
D/48 | G/48 | D/48 | A7/48 |
D/48 | G/48 | A7/48 | D/48 |

[B.lead]
F#5/12 F#5/6 G5/6 A5/12 F#5/12 | G5/12 E5/12 C#5/24 | D5/12 D5/6 E5/6 F#5/12 D5/12 | E5/36 r/12 |
B5/12 B5/6 A5/6 G5/12 B5/12 | A5/12 F#5/12 D5/24 | E5/6 F#5/6 G5/6 E5/6 F#5/6 G5/6 A5/6 B5/6 | A5/24 A5/12 r/12 |
[B.bass]
F#2/24 A2/24 | E3/24 A2/24 | B2/24 F#2/24 | A2/24 E3/24 |
G2/24 B2/24 | D3/24 A2/24 | A2/24 C#3/24 | A2/24 A2/24 |
[B.chords]
F#m/48 | Em/24 A/24 | Bm/48 | A/48 |
G/48 | D/48 | A7/48 | A/48 |
`;
// うさぎ穴を落ちていく（自作）
const ana = `
key: Dm
meter: 36
bpm: 112

[A.lead]
D6/12 C#6/12 C6/12 | B5/12 A#5/12 A5/12 | G5/12 F5/12 E5/12 | F5/24 r/12 |
A#5/12 A5/12 G#5/12 | G5/12 F#5/12 F5/12 | E5/12 D5/12 C#5/12 | D5/24 r/12 |
F5/18 A5/18 | D6/36 | E5/18 G5/18 | C#6/36 |
D5/12 F5/12 A5/12 | G5/12 A#5/12 D6/12 | A5/12 F5/12 E5/12 | D5/36 |
[A.bass]
D3/36 | C3/36 | A#2/36 | A2/36 |
G2/36 | D3/36 | A2/36 | D3/36 |
D3/36 | A#2/36 | C3/36 | A2/36 |
D3/36 | G2/36 | A2/36 | D3/36 |
[A.chords]
Dm/36 | Am/36 | Gm/36 | A/36 |
Gm/36 | Dm/36 | A7/36 | Dm/36 |
Dm/36 | A#/36 | C/36 | A/36 |
Dm/36 | Gm/36 | A7/36 | Dm/36 |
`;
// 涙の池。Row, Row, Row Your Boat を舟歌に
const namida = `
key: F
meter: 36
bpm8: 132

[A.lead]
F4/18 F4/18 | F4/12 G4/6 A4/18 | A4/12 G4/6 A4/12 A#4/6 | C5/36 |
F5/6 F5/6 F5/6 C5/6 C5/6 C5/6 | A4/6 A4/6 A4/6 F4/6 F4/6 F4/6 | C5/12 A#4/6 A4/12 G4/6 | F4/36 |
[A.counter]
A3/36 | C4/36 | F4/18 D4/18 | E4/36 |
A4/36 | C4/36 | E4/36 | A3/36 |
[A.bass]
F2/36 | F3/36 | F3/18 A#2/18 | C3/36 |
F3/36 | F2/36 | C3/36 | F2/36 |
[A.chords]
F/36 | F/36 | F/18 A#/18 | C/36 |
F/36 | F/36 | C7/36 | F/36 |

[B.lead]
A5/18 G5/12 F5/6 | E5/18 D5/18 | D5/12 E5/6 F5/12 G5/6 | A5/36 |
A#5/18 A5/12 G5/6 | F5/18 D5/18 | C5/12 F5/6 E5/12 G5/6 | F5/36 |
[B.counter]
C5/36 | C#5/18 A4/18 | A#4/36 | C5/36 |
D5/36 | A#4/36 | A4/18 A#4/18 | A4/36 |
[B.bass]
F2/36 | A2/36 | A#2/36 | F2/36 |
G2/36 | A#2/36 | C3/36 | F2/36 |
[B.chords]
F/36 | A7/18 Dm/18 | A#/36 | F/36 |
Gm7/36 | A#/36 | F/18 C7/18 | F/36 |
`;
// 終わらないお茶会。Pop Goes the Weasel と自作の中の節
const ocha = `
key: C
meter: 36
bpm8: 228

[A.lead]
C5/12 C5/6 D5/12 D5/6 | E5/6 G5/6 E5/6 C5/12 G4/6 | C5/12 C5/6 D5/12 D5/6 | E5/18 C5/12 G4/6 |
C5/12 C5/6 D5/12 D5/6 | E5/6 G5/6 E5/6 C5/12 r/6 | A5/18 D5/12 F5/6 | E5/18 C5/18 |
[A.bass]
C3/18 G2/18 | C3/18 E3/18 | F3/18 G2/18 | C3/18 G2/18 |
C3/18 G2/18 | C3/18 E3/18 | F3/18 D3/18 | G2/18 C3/18 |
[A.chords]
C/18 G7/18 | C/36 | F/18 G7/18 | C/36 |
C/18 G7/18 | C/36 | F/18 Dm/18 | G7/18 C/18 |

[B.lead]
G5/12 E5/6 G5/12 E5/6 | F5/6 G5/6 F5/6 D5/18 | F5/12 D5/6 F5/12 D5/6 | E5/6 F5/6 E5/6 C5/18 |
E5/6 F5/6 G5/6 A5/12 G5/6 | F5/6 G5/6 A5/6 B5/12 A5/6 | G5/6 E5/6 C6/6 B5/6 G5/6 D5/6 | C5/18 r/18 |
[B.bass]
C3/18 E3/18 | D3/18 G2/18 | D3/18 G2/18 | C3/18 G2/18 |
C3/18 A2/18 | F2/18 D3/18 | G2/18 G2/18 | C3/18 r/18 |
[B.chords]
C/36 | Dm/18 G7/18 | G7/36 | C/36 |
C/18 Am/18 | F/36 | C/18 G7/18 | C/36 |
`;
// きのこの森と水ぎせるの芋虫（自作）
const kinoko = `
key: Em
meter: 48
bpm: 84

[A.lead]
B4/18 C5/6 B4/12 A4/12 | G4/12 F#4/6 G4/6 E4/24 | E4/12 G4/12 A#4/12 B4/12 | A4/36 r/12 |
B4/18 C5/6 E5/12 D#5/12 | E5/12 C5/6 B4/6 A4/24 | G4/12 A4/6 G4/6 F#4/12 D#4/12 | E4/36 r/12 |
[A.counter]
r/12 G4/6 r/30 | r/12 E4/6 r/30 | r/24 G4/24 | F#4/48 |
r/12 G4/6 r/30 | r/12 E4/6 r/30 | B3/48 | B3/48 |
[A.bass]
E2/18 B2/6 E3/24 | C3/18 G2/6 E2/24 | C3/24 E2/24 | B2/24 F#2/24 |
E2/18 B2/6 E3/24 | A2/18 E3/6 A2/24 | B2/24 B2/24 | E2/48 |
[A.chords]
Em/48 | C/24 Em/24 | C7/48 | B7/48 |
Em/48 | Am/48 | Em/24 B7/24 | Em/48 |

[B.lead]
E5/24 D5/12 B4/12 | C5/18 D5/6 E5/24 | F#5/12 E5/12 D5/12 A4/12 | B4/48 |
C5/24 B4/12 G4/12 | A4/18 B4/6 C5/24 | B4/12 A#4/12 B4/12 D#5/12 | E5/36 r/12 |
[B.counter]
G4/48 | G4/48 | A4/48 | G4/48 |
E4/48 | E4/48 | F#4/48 | G4/48 |
[B.bass]
E3/48 | C3/48 | D3/48 | G2/48 |
C3/48 | A2/48 | B2/48 | E2/48 |
[B.chords]
Em/48 | C/48 | D/48 | G/48 |
C/48 | Am/48 | B7/48 | Em/48 |
`;
// フラミンゴのクロッケー。ポルカ（自作）
const bara = `
key: G
meter: 24
bpm: 124

[A.lead]
D5/6 G5/6 B5/6 G5/6 | A5/3 B5/3 A5/6 F#5/12 | D5/6 F#5/6 A5/6 F#5/6 | G5/3 A5/3 G5/6 E5/6 D5/6 |
D5/6 G5/6 B5/6 D6/6 | C6/6 A5/6 E5/6 C6/6 | B5/6 D6/6 A5/6 F#5/6 | G5/12 G5/6 r/6 |
[A.bass]
G2/12 D3/12 | D3/12 A2/12 | D3/12 A2/12 | G2/12 D3/12 |
G2/12 D3/12 | C3/12 G2/12 | D3/12 D3/12 | G2/12 G2/12 |
[A.chords]
G/24 | D7/24 | D7/24 | G/24 |
G/24 | C/24 | G/12 D7/12 | G/24 |

[B.lead]
B5/6 B5/6 C6/6 B5/6 | A5/6 F#5/6 D5/12 | A5/6 A5/6 B5/6 A5/6 | G5/6 D5/6 B4/12 |
E5/6 F#5/6 G5/6 A5/6 | B5/6 C6/6 D6/12 | C6/3 B5/3 A5/6 G5/6 F#5/6 | G5/6 D5/6 G5/6 r/6 |
[B.bass]
G2/12 D3/12 | D3/12 A2/12 | D3/12 A2/12 | G2/12 D3/12 |
C3/12 E3/12 | G2/12 B2/12 | D3/12 D3/12 | G2/12 G2/12 |
[B.chords]
G/24 | D/24 | D7/24 | G/24 |
C/24 | G/24 | D7/24 | G/24 |
`;
// 裁判のトランプが舞う。バッハ「トッカータとフーガ ニ短調」BWV565 の冒頭の呼び声。後半の分散和音と締めは自作
const saiban = `
key: Dm
meter: 48
bpm: 62

[A.lead]
A5/3 G5/3 A5/30 r/12 | G5/3 F5/3 E5/3 D5/3 C#5/12 D5/24 | A4/3 G4/3 A4/30 r/12 | E4/12 F4/12 C#4/12 D4/12 |
r/48 | r/48 | C#4/6 E4/6 G4/6 A#4/6 C#5/6 E5/6 G5/6 A#5/6 | A5/36 r/12 |
D5/6 G5/6 A#5/6 G5/6 D5/6 G5/6 A#5/6 G5/6 | D5/6 F5/6 A5/6 F5/6 D5/6 F5/6 A5/6 F5/6 | C#5/6 E5/6 G5/6 E5/6 C#5/6 E5/6 A5/6 G5/6 | [F#5 A5]/48 |
[A.counter]
r/48 | r/48 | r/48 | r/48 |
A3/3 G3/3 A3/30 r/12 | G3/3 F3/3 E3/3 D3/3 C#3/12 D3/24 | [A#3 C#4]/48 | [A3 D4]/36 r/12 |
A#3/48 | A3/48 | G3/48 | A3/48 |
[A.bass]
r/48 | D2/48 | r/48 | D2/48 |
r/48 | D2/48 | D2/48 | D2/36 r/12 |
G2/48 | D3/48 | A2/48 | D2/48 |
[A.chords]
Dm/48 | A/24 Dm/24 | Dm/48 | A/24 Dm/24 |
Dm/48 | A/24 Dm/24 | A7/48 | Dm/48 |
Gm/48 | Dm/48 | A7/48 | D/48 |
`;
const win = `
key: C
meter: 48
bpm: 108

[A.lead]
C5/6 E5/6 G5/6 C6/6 E6/6 G6/6 E6/12 | C5/12 C5/12 G5/12 G5/12 | A5/12 A5/12 G5/24 | F5/12 F5/12 E5/12 E5/12 | D5/12 D5/12 C5/24 | [E5 G5 C6]/48 |
[A.bass]
C3/48 | C3/24 E3/24 | F3/24 C3/24 | D3/24 A2/24 | G2/24 C3/24 | C3/48 |
[A.chords]
C/48 | C/48 | F/24 C/24 | Dm/24 Am/24 | G7/24 C/24 | C/48 |
`;
// 時間切れ。きらきら星を短調で
const over = `
key: Am
meter: 48
bpm: 66

[A.lead]
A4/12 A4/12 E5/12 E5/12 | F5/12 F5/12 E5/24 | D5/12 D5/12 C5/12 C5/12 | B4/12 B4/12 A4/24 |
[A.bass]
A2/48 | D3/24 A2/24 | F2/24 A2/24 | E2/24 A2/24 |
[A.chords]
Am/48 | Dm/24 Am/24 | F/24 Am/24 | E7/24 Am/24 |
`;

export default {
  score: { start: hoshi, usagi, ana, namida, ocha, kinoko, bara, saiban, win, over },
  band: {
    harpsichord: { short: { lo: 36, hi: 96, sec: 1.4, tap: 0.08, parts: [[1, 1, 1.2], [2, 0.8, 1], [3, 0.6, 0.8], [4, 0.5, 0.6], [5, 0.4, 0.45], [6, 0.3, 0.35], [8, 0.2, 0.25]] }, seat: [0.25, 0.36, 0.3], centre: 62 },
    // ティーカップと匙
    teacup: { short: { lo: 67, hi: 108, sec: 0.5, tap: 0.25, parts: [[1, 1, 0.3], [2.32, 0.5, 0.16], [4.25, 0.25, 0.08]] }, seat: [-0.35, 0.3, 0.35], centre: 86 },
    saucer: { drum: { sec: 0.18, noise: [0.25, 0.015, 0.7, 1], parts: [[5.6, 0.5, 0.09], [9.1, 0.3, 0.05]] }, seat: [0.4, 0.22, 0.3] },
  },
  plan: {
    // 題の面：オルゴールのきらきら星。二巡目はクラリネットが歌う
    start: { vol: 1.85, form: [
      { s: 'A', lead: [['box', 0, 0.9]], bass: [['harp', 0, 0.45]] },
      { s: 'A', lead: [['clarinet', 0, 0.7]], counter: [['bassoon', 0, 0.3]], bass: [['pizz', 0, 0.45]], grid: [['harpsichord', '1.3.5.3.', 0.35, 12], ['teacup', '......x.', 0.2, 12]] },
    ] },
    // 白うさぎ：走る時計
    usagi: { vol: 1.75, form: [
      { s: 'A', lead: [['clarinet', 0, 0.85, 's']], bass: [['bassoon', 0, 0.55, 's']], grid: [['wood', 'x.,.x.,.', 0.35], ['harpsichord', '.x.x.x.x', 0.3]] },
      { s: 'B', lead: [['flute', 0, 0.75]], bass: [['pizz', 0, 0.6]], grid: [['wood', 'x.,.x.,.', 0.35], ['harpsichord', '13531353', 0.28, 12]] },
      { s: 'A', lead: [['flute', 0, 0.55], ['harpsichord', 0, 0.6]], bass: [['bassoon', 0, 0.5, 's']], grid: [['wood', 'x.x.x.x.', 0.3], ['triangle', '....x...', 0.35], ['horn', '.,.,', 0.25]] },
    ] },
    // うさぎ穴：下りていくクラリネットと鐘
    ana: { vol: 1.8, form: [
      { s: 'A', lead: [['celesta', 0, 0.8]], bass: [['bassoon', 0, 0.45]], grid: [['harp', '654321', 0.45, 12], ['glock', 'x.....', 0.2, 12]] },
      { s: 'A', lead: [['clarinet', -12, 0.75], ['box', 0, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['harpsichord', '123456', 0.3], ['wood', 'x.x.x.', 0.2]] },
    ] },
    // 涙の池
    namida: { vol: 1.8, form: [
      { s: 'A', lead: [['clarinet', 0, 0.8]], bass: [['pizz', 0, 0.5]], grid: [['harp', '135653', 0.4]] },
      { s: 'B', lead: [['oboe', 0, 0.65]], counter: [['clarinet', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135653', 0.4], ['celesta', '...x..', 0.2, 12]] },
      { s: 'A', lead: [['flute', 12, 0.6], ['celesta', 12, 0.35]], counter: [['bassoon', -12, 0.35]], bass: [['cellos', 0, 0.5]], grid: [['harp', '123456', 0.35], ['glock', 'x.....', 0.18, 12]] },
      { s: 'B', lead: [['violins', 0, 0.6]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '135653', 0.45]] },
    ] },
    // お茶会：カップを匙で叩きながら
    ocha: { vol: 1.7, form: [
      { s: 'A', lead: [['clarinet', 0, 0.85]], bass: [['bassoon', 0, 0.55, 's']], grid: [['teacup', 'x.,x.,', 0.35, 12], ['harpsichord', '.xx.xx', 0.25]] },
      { s: 'B', lead: [['harpsichord', 0, 0.85]], bass: [['pizz', 0, 0.55]], grid: [['teacup', '1.35.3', 0.35, 12], ['saucer', '..x..x', 0.35]] },
      { s: 'A', lead: [['flute', 12, 0.55], ['teacup', 12, 0.5]], bass: [['bassoon', 0, 0.55, 's']], grid: [['harpsichord', 'o.fo.f', 0.3], ['saucer', 'x.,x.,', 0.35], ['triangle', '...x..', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.55], ['oboe', 0, 0.45]], bass: [['cellos', 0, 0.45, 's']], grid: [['teacup', 'xxxx.x', 0.25, 12], ['saucer', '..x..x', 0.35], ['wood', 'x..x..', 0.25]] },
    ] },
    // きのこの森：ファゴットと煙のようなオーボエ
    kinoko: { vol: 1.9, form: [
      { s: 'A', lead: [['bassoon', -12, 0.85]], counter: [['clarinet', 0, 0.35, 's']], bass: [['pizz', 0, 0.55]], grid: [['wood', '..x...x.', 0.2]] },
      { s: 'B', lead: [['oboe', 0, 0.65]], counter: [['clarinet', -12, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.3.', 0.35], ['tambourine', '....x...', 0.25]] },
      { s: 'A', lead: [['clarinet', 0, 0.7], ['bassoon', -24, 0.4]], counter: [['celesta', 12, 0.3]], bass: [['pizz', 0, 0.55]], grid: [['harpsichord', '1.5.3.5.', 0.3], ['drum', 'x.....,.', 0.2]] },
    ] },
    // クロッケー
    bara: { vol: 1.4, form: [
      { s: 'A', lead: [['flute', 0, 0.75]], bass: [['bassoon', 0, 0.55, 's']], grid: [['pizz', '.x.x', 0.45], ['wood', 'x...', 0.35]] },
      { s: 'B', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.6]], grid: [['harpsichord', '.x.x', 0.4], ['triangle', '..x.', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.65], ['harpsichord', 0, 0.45]], bass: [['cellos', 0, 0.45, 's']], grid: [['horn', '.,.,', 0.35], ['snare', ',.x.', 0.3], ['glock', 'x...', 0.2, 12]] },
      { s: 'B', lead: [['flute', 0, 0.45], ['oboe', 0, 0.55]], bass: [['bassoon', 0, 0.55, 's']], grid: [['pizz', '.x.x', 0.45], ['snare', ',,x,', 0.3], ['wood', 'x...', 0.3]] },
      { s: 'A', lead: [['clarinet', 0, 0.75, 's']], bass: [['pizz', 0, 0.55]], grid: [['teacup', '1.3.', 0.3, 12], ['wood', 'x.x.', 0.25]] },
      { s: 'B', lead: [['harpsichord', 0, 0.8]], bass: [['bassoon', 0, 0.55, 's']], grid: [['tambourine', '..x.', 0.3], ['triangle', 'x...', 0.25]] },
    ] },
    // 裁判：オルガンの呼び声。声が増えて札が舞う
    saiban: { vol: 1.3, form: [
      { s: 'A', lead: [['harpsichord', 0, 0.85], ['oboe', 0, 0.4]], counter: [['bassoon', 0, 0.55]], bass: [['cellos', 0, 0.55]] },
      { s: 'A', lead: [['violins', 0, 0.7], ['flute', 12, 0.25]], counter: [['cellos', 0, 0.55]], bass: [['cellos', 0, 0.5], ['bassoon', 0, 0.35]], grid: [['snare', ',.,.,.,.', 0.2], ['timpani', 'o.......', 0.35]], grow: true },
      { s: 'A', lead: [['trumpet', 0, 0.5], ['harpsichord', 0, 0.6]], counter: [['horn', 0, 0.45]], bass: [['trombone', 0, 0.45], ['cellos', 0, 0.55]], grid: [['timpani', 'o...o...', 0.4], ['cymbal', 'x.......', 0.2], ['teacup', '......x.', 0.2, 12]] },
    ] },
    win: { vol: 1.3, fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.75], ['glock', 0, 0.4], ['clarinet', -12, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harpsichord', '1356', 0.4, 12], ['timpani', 'o...', 0.35], ['triangle', 'x.x.', 0.3]] }] },
    over: { vol: 1.7, fresh: true, last: true, form: [{ s: 'A', lead: [['bassoon', -12, 0.8]], bass: [['cellos', 0, 0.45]], grid: [['box', 'x...', 0.3, 12], ['wood', 'x.x.', 0.2]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'start';
    if (b.x > 12.5 && b.z < 9.5 && b.y > 14.5 && b.y < 24.4) return 'ana';
    if (b.vy < -6) return null;
    if (b.y > 24.4) return 'usagi';
    if (b.x > 14.5 && b.z < 13) return 'namida';
    if (b.y < 14 || (b.x > -5 && b.y < 17.5)) return 'ocha';
    if (b.z < 17.5) return 'kinoko';
    if (b.z < 25) return 'bara';
    return 'saiban';
  },
  sounds: {
    goal: (s, t) => { [60, 64, 67, 72, 76, 79, 84, 88].forEach((n, i) => s.voice('box', 440 * 2 ** ((n - 69) / 12), t + i * 0.07, 1.4, 0.8)); for (let i = 0; i < 14; i++) s.burst(t + 0.2 + i * 0.06, 0.04, 0.2 - i * 0.01, 5200); },
    // カップは陶器の音
    'hit:cup': (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(1760, t, 0.18, k * 0.18, 'sine'); s.tone(4090, t, 0.09, k * 0.08, 'sine'); },
    hit: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(330, t, 0.09, k * 0.3, 'triangle', 300); s.burst(t, 0.03, k * 0.2, 2600); },
    bump: (s, t) => { s.tone(150, t, 0.3, 0.45, 'sine', 620); s.voice('box', 1319, t + 0.05, 0.6, 0.4); },
    strike: (s, t) => { s.tone(520, t, 0.45, 0.3, 'sawtooth', 190); s.burst(t, 0.12, 0.5, 2000); s.tone(90, t, 0.3, 0.6, 'sine', 40); },
    check: (s, t) => { [1568, 2093, 2637].forEach((f, i) => s.voice('box', f, t + i * 0.09, 0.9, 0.55)); s.tone(2350, t + 0.32, 0.2, 0.09, 'sine'); },
    hop: (s, t) => s.tone(280, t, 0.2, 0.2, 'sine', 700),
    float: (s, t) => [880, 784, 698, 587, 523].forEach((f, i) => s.voice('glass', f, t + i * 0.08, 0.7, 0.35)),
    tick: (s, t) => { s.tone(2100, t, 0.025, 0.14, 'square'); s.tone(1500, t + 0.12, 0.025, 0.1, 'square'); },
    splash: (s, t) => { s.burst(t, 0.5, 0.45, 1400); s.tone(900, t + 0.05, 0.15, 0.1, 'sine', 300); },
    fall: (s, t) => { s.tone(900, t, 0.8, 0.16, 'sine', 140); },
    timeup: (s, t) => { for (let i = 0; i < 12; i++) s.tone(i % 2 ? 1760 : 2217, t + i * 0.07, 0.06, 0.16, 'triangle'); },
  },
  world: { air: ['wind', 'birds'], space: 0.32 },
  bridge: { run: 'harpsichord', hold: [['clarinet', 0.2]], roll: 'timpani', swell: 'swell' },
};
