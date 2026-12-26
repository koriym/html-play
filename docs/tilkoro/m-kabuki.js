// 回り舞台の面の曲。3曲とも旋律は記憶で書いたもので、楽譜と照合していない。
//   通りゃんせ（わらべうた）、かごめかごめ（わらべうた）、ヴェルディ「女心の歌」
const tori = `
key: Am
meter: 48
bpm: 92

[I.lead]
A4/48 | E5/48 | B4/24 C5/24 | B4/48 |
[I.bass]
A2/48 | A2/48 | E2/48 | E2/48 |
[I.chords]
Am/48 | Am/48 | Esus4/48 | E/48 |

[A.lead]
E5/12 E5/6 D5/6 E5/24 | E5/12 E5/6 D5/6 E5/24 | A4/12 A4/12 B4/12 C5/12 | E5/12 C5/12 B4/24 |
C5/12 C5/12 E5/12 F5/12 | E5/12 C5/12 B4/24 | A4/12 B4/12 C5/12 B4/12 | A4/12 F4/12 E4/24 |
[A.counter]
A4/48 | C5/48 | E4/48 | G#4/48 |
A4/48 | G#4/48 | E4/48 | B3/48 |
[A.bass]
A2/24 E3/24 | A2/24 E3/24 | A2/24 E3/24 | E2/24 B2/24 |
F2/24 C3/24 | E2/24 B2/24 | A2/24 E3/24 | D3/24 E2/24 |
[A.chords]
Am/48 | Am/48 | Am/48 | E/48 |
F/48 | E/48 | Am/48 | Dm/24 E/24 |

[B.lead]
E5/12 E5/12 F5/12 E5/12 | C5/12 B4/12 A4/24 | E5/12 E5/12 F5/12 E5/12 | C5/12 B4/12 A4/24 |
B4/12 C5/12 B4/12 A4/12 | F4/12 A4/12 B4/12 C5/12 | B4/12 A4/12 F4/12 E4/12 | A4/48 |
[B.counter]
C5/48 | E4/48 | A4/48 | E4/48 |
G#4/48 | D4/48 | G#4/48 | E4/48 |
[B.bass]
A2/24 F2/24 | E2/24 A2/24 | A2/24 F2/24 | E2/24 A2/24 |
E2/24 B2/24 | D3/24 A2/24 | E2/24 B2/24 | A2/48 |
[B.chords]
Am/24 F/24 | E/24 Am/24 | Am/24 F/24 | E/24 Am/24 |
E/48 | Dm/48 | E/48 | Am/48 |
`;
// かごめかごめ。奈落の底で
const kago = `
key: Am
meter: 48
bpm: 84

[A.lead]
A4/12 A4/12 G4/24 | A4/12 A4/12 G4/24 | A4/12 A4/12 A4/12 G4/12 | A4/12 C5/12 A4/12 G4/12 |
A4/12 A4/12 A4/12 G4/12 | A4/12 A4/12 G4/24 | A4/12 C5/12 C5/12 A4/12 | C5/12 D5/12 C5/12 A4/12 |
A4/12 A4/12 C5/12 A4/12 | A4/12 G4/12 E4/24 | A4/12 A4/12 A4/12 A4/12 | A4/48 |
[A.bass]
A2/48 | A2/48 | A2/24 E2/24 | A2/48 |
F2/48 | E2/48 | A2/48 | F2/24 G2/24 |
A2/48 | E2/48 | D2/24 E2/24 | A2/48 |
[A.chords]
Am/48 | Am/48 | Am/48 | Am7/48 |
F/48 | Em/48 | Am/48 | F/24 G/24 |
Am/48 | Em/48 | Dm/24 Em/24 | Am/48 |
`;
// ヴェルディ「女心の歌」。大ぜりで屋根の上へ、千両役者の晴れの節
const donna = `
key: C
meter: 36
bpm: 150

[I.lead]
r/36 | r/36 | [G4 D5]/12 [G4 D5]/12 [G4 D5]/12 | [G4 D5 G5]/24 r/12 |
[I.bass]
G2/36 | G2/36 | G2/12 G2/12 G2/12 | G2/24 r/12 |
[I.chords]
G7/36 | G7/36 | G7/36 | G7/36 |

[A.lead]
G5/12 G5/12 G5/12 | B5/9 A5/3 F5/24 | F5/12 F5/12 F5/12 | A5/9 G5/3 E5/24 |
E5/9 D5/3 D5/12 F5/12 | F5/9 E5/3 C5/24 | D5/12 E5/12 F5/12 | E5/9 D5/3 C5/24 |
[A.counter]
E4/36 | D4/36 | D4/36 | C4/36 |
C4/36 | E4/36 | F4/36 | F4/12 E4/24 |
[A.bass]
C3/36 | G2/36 | G2/36 | C3/36 |
F2/36 | C3/36 | G2/36 | C3/12 G2/12 C3/12 |
[A.chords]
C/36 | G7/36 | G7/36 | C/36 |
F/36 | C/36 | G7/36 | G7/12 C/24 |

[B.lead]
A5/12 A5/12 A5/12 | C6/9 B5/3 G#5/24 | G5/12 G5/12 G5/12 | B5/9 A5/3 F#5/24 |
F5/12 F5/12 F5/12 | A5/9 G5/3 E5/24 | D5/12 G5/12 B5/12 | D6/24 r/12 |
[B.counter]
C5/36 | E5/24 D5/12 | B4/36 | D5/24 C5/12 |
A4/36 | C5/36 | B4/36 | G4/24 r/12 |
[B.bass]
A2/36 | E2/36 | G2/36 | D3/36 |
F2/36 | C3/36 | G2/36 | G2/24 G2/12 |
[B.chords]
Am/36 | E7/36 | Em/36 | D7/36 |
Dm/36 | C/36 | G7/36 | G7/36 |

[K.lead]
G5/12 G5/12 G5/12 | B5/9 A5/3 F5/24 | F5/12 F5/12 F5/12 | A5/9 G5/3 E5/24 |
E5/12 F5/12 G5/12 | A5/36 | B5/36 | C6/36 |
[K.counter]
E4/36 | D4/36 | D4/36 | C4/36 |
C5/36 | F5/36 | F5/36 | E5/36 |
[K.bass]
C3/36 | G2/36 | G2/36 | C3/36 |
C3/36 | F2/36 | G2/36 | C3/36 |
[K.chords]
C/36 | G7/36 | G7/36 | C/36 |
C/36 | F/36 | G7/36 | C/36 |
`;
const win = `
key: C
meter: 24
bpm: 132

[A.lead]
C6/6 B5/6 A5/6 G5/6 | F5/6 E5/6 D5/6 G5/6 | C6/12 G5/12 | C6/24 | [E5 G5 C6]/24 | _/24 |
[A.bass]
C3/12 G2/12 | G2/12 G2/12 | C3/12 G2/12 | C3/24 | C2/24 | _/24 |
[A.chords]
C/24 | G7/24 | C/24 | C/24 | C/24 | C/24 |
`;

export default {
  score: { tori, kago, donna, win },
  plan: {
    // 夜明けの通りと花道。一人の笛と箏から、三味線と太鼓が加わる
    tori: {
      form: [
        { s: 'I', lead: [['shakuhachi', 0, 0.7]], bass: [['cellos', 0, 0.35]], grid: [['hyoshigi', 'x...|x...|x.x.|xxxX', 0.7]] },
        { s: 'A', lead: [['shakuhachi', 0, 0.8]], grid: [['koto', '1.3.4.3.', 0.45]], bass: [['pizz', 0, 0.5]] },
        { s: 'A', lead: [['shamisen', 0, 0.9]], counter: [['shakuhachi', 0, 0.3]], bass: [['pizz', 0, 0.7]], grid: [['wadaiko', 'x.....x.', 0.4], ['hyoshigi', '....,...', 0.25]] },
        { s: 'B', lead: [['shamisen', 0, 0.8], ['flute', 12, 0.45]], counter: [['cellos', -12, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['koto', '12341234', 0.4], ['wadaiko', 'x...x.x.', 0.45]], grow: true },
      ],
      loop: 1,
    },
    // 回り舞台と張りぼて。同じ歌を速い祭りにする
    mawari: {
      score: 'tori', speed: 1.3,
      form: [
        { s: 'A', lead: [['flute', 12, 0.7], ['shamisen', 0, 0.7]], bass: [['pizz', 0, 0.8]], grid: [['wadaiko', 'X.x,x.x,', 0.55], ['triangle', '..x...x.', 0.35], ['koto', '13431343', 0.35]] },
        { s: 'B', lead: [['violins', 0, 0.8], ['shamisen', 0, 0.6]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.8, 's']], grid: [['wadaiko', 'X,x,X,xx', 0.6], ['tambourine', ',.x.,.x.', 0.4]], lift: true },
        { s: 'A', lead: [['trumpet', 0, 0.55], ['flute', 12, 0.5]], counter: [['violins', 0, 0.4]], bass: [['cellos', 0, 0.8, 's']], grid: [['wadaiko', 'X.xxX.x.', 0.6], ['hyoshigi', '..x...x.', 0.3]] },
      ],
    },
    naraku: {
      score: 'kago',
      form: [
        { s: 'A', from: 0, bars: 4, lead: [['glock', 12, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['woodblock', '..x.....', 0.4]] },
        { s: 'A', lead: [['shakuhachi', 0, 0.7]], bass: [['cellos', 0, 0.55]], grid: [['koto', '1...3...', 0.35], ['woodblock', '..x...,.', 0.4], ['wadaiko', 'x.......', 0.3]] },
        { s: 'A', lead: [['clarinet', 0, 0.6], ['glock', 12, 0.25]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.35], ['wadaiko', 'x...x...', 0.3]], lift: true },
      ],
      loop: 1,
    },
    galop: {
      score: 'donna',
      form: [
        { s: 'I', lead: [['horn', -12, 0.7]], bass: [['timpani', 0, 0.6]], grid: [['wadaiko', 'x..|x.x|xxx|X..', 0.55]], grow: true },
        { s: 'A', lead: [['violins', 0, 0.75], ['flute', 12, 0.3]], bass: [['cellos', 0, 0.6, 's']], grid: [['pizz', '.xx', 0.45], ['triangle', 'x..', 0.25], ['wadaiko', 'x..', 0.35]] },
        { s: 'A', lead: [['trumpet', 0, 0.7], ['shamisen', -12, 0.6]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.7, 's']], grid: [['pizz', '.xx', 0.45], ['tambourine', 'x,,', 0.3], ['wadaiko', 'X.,', 0.45]] },
        { s: 'B', lead: [['violins', 0, 0.7], ['clarinet', 0, 0.45]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['harp', '135', 0.3], ['wadaiko', 'x..', 0.4]], grow: true },
        { s: 'A', loud: 1.15, lead: [['violins', 0, 0.7], ['flute', 12, 0.4], ['shamisen', -12, 0.5]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.7, 's'], ['trombone', 0, 0.35, 's']], grid: [['pizz', '.xx', 0.4], ['cymbal', 'x..|...|...|...', 0.3], ['wadaiko', 'X.x', 0.5], ['triangle', 'x..', 0.25]] },
        { s: 'K', loud: 1.15, lead: [['trumpet', 0, 0.7], ['violins', 0, 0.6]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.75], ['trombone', 0, 0.35]], grid: [['pizz', '.xx', 0.4], ['wadaiko', 'X.x', 0.55], ['hyoshigi', '...|...|...|...|...|...|...|xxX', 0.6]] },
      ],
      loop: 1,
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['trumpet', 0, 0.8], ['violins', 0, 0.7]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'x.|x.|x.|X.|X.|..', 0.6], ['hyoshigi', '..|..|..|x.|..|xX', 0.8]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'tori';
    if (ball.vy < -6) return null;
    return ball.x < 55 ? 'tori' : ball.x < 95 ? 'mawari' : ball.x < 122 ? 'naraku' : 'galop';
  },
  band: {
    koto: { short: { lo: 48, hi: 96, sec: 2, tap: 0.12, parts: [[1, 1, 1.6], [2, 0.7, 1], [3, 0.5, 0.7], [4, 0.35, 0.5], [5, 0.25, 0.35], [7, 0.12, 0.2]] }, seat: [-0.3, 0.5, 0.4], centre: 67 },
    shamisen: { short: { lo: 48, hi: 91, sec: 0.8, tap: 0.35, parts: [[1, 0.8, 0.5], [2, 0.9, 0.35], [3, 0.8, 0.28], [4, 0.45, 0.2], [5, 0.5, 0.16], [7, 0.3, 0.1], [9, 0.2, 0.08]] }, seat: [0.25, 0.5, 0.25], centre: 69 },
    shakuhachi: { long: { lo: 57, hi: 88, sec: 3, voices: 1, spread: 0, vib: 18, attack: 0.09, hiss: 0.12, amp: (k) => [0, 1, 0.25, 0.12, 0.05, 0.03][k] || 0 }, seat: [-0.15, 0.55, 0.55], centre: 72 },
    wadaiko: { drum: { sec: 1.2, noise: [0.25, 0.08, 0, 0.12], parts: [[0.16, 1, 1], [0.27, 0.5, 0.5], [0.39, 0.25, 0.25]] }, seat: [0, 0.6, 0.45] },
    // 拍子木。高く乾いた2本の木
    hyoshigi: { drum: { sec: 0.6, noise: [0.5, 0.008, 0.6, 1], parts: [[4.6, 1, 0.35], [6.9, 0.5, 0.18], [9.3, 0.25, 0.08]] }, seat: [0.1, 0.4, 0.55] },
    woodblock: { drum: { sec: 0.2, noise: [0.2, 0.005, 0.5, 1], parts: [[1.8, 1, 0.12], [2.9, 0.4, 0.06]] }, seat: [-0.35, 0.3, 0.4] },
  },
  sounds: {
    // チョン、チョン、チョーン
    goal: (s, t) => [0, 0.45, 0.72, 0.9, 1.05, 1.6].forEach((d, i) => { s.tone(2050, t + d, i === 5 ? 0.7 : 0.25, 0.3, 'triangle', 2000); s.burst(t + d, 0.03, 0.5, 6000); }),
    check: (s, t) => { for (const d of [0, 0.2]) { s.tone(2050, t + d, 0.3, 0.22, 'triangle', 2000); s.burst(t + d, 0.02, 0.35, 6000); } s.voice('koto', 659, t + 0.3, 1.2, 0.7); },
    // つけ。板を打つ
    spring: (s, t) => { s.tone(95, t, 0.5, 0.6, 'sine', 50); for (const d of [0, 0.09, 0.16]) s.burst(t + d, 0.05, 0.6, 3200); },
    hit: (s, t, v) => { s.burst(t, 0.04, Math.min(v / 9, 1) * 0.5, 2600); s.tone(240, t, 0.08, Math.min(v / 9, 1) * 0.25, 'sine', 120); },
    gust: (s, t) => s.burst(t, 0.8, 0.35, 900),
  },
  world: { air: ['wind'], space: 0.35 },
  bridge: { run: 'koto', hold: [['shakuhachi', 0.2]], roll: 'wadaiko', swell: 'swell' },
};
