// ゴッホの面の曲。全部この面のための自作で、場所ごとに拍子・調・楽器を替える
const room = `
key: F
meter: 36
bpm: 96

[A.lead]
C5/12 A4/12 C5/12 | F5/24 E5/12 | D5/12 Bb4/12 D5/12 | C5/36 |
A4/12 C5/12 F5/12 | A5/24 G5/12 | F5/12 D5/12 E5/12 | F5/36 |
[A.bass]
F2/36 | F2/36 | Bb2/36 | F2/36 |
F2/36 | D3/36 | C3/36 | F2/36 |
[A.chords]
F/36 | F/36 | Bb/36 | F/36 |
F/36 | Dm/36 | C7/36 | F/36 |

[B.lead]
A5/24 Bb5/12 | A5/12 G5/12 F5/12 | G5/24 E5/12 | C5/36 |
D5/12 F5/12 Bb5/12 | A5/24 F5/12 | G5/12 F5/12 E5/12 | F5/36 |
[B.bass]
D3/36 | Bb2/36 | C3/36 | A2/36 |
Bb2/36 | F2/36 | C3/36 | F2/36 |
[B.chords]
Dm/36 | Bb/36 | C/36 | Am/36 |
Bb/36 | F/36 | C7/36 | F/36 |
`;
const sun = `
key: D
meter: 48
bpm: 116

[A.lead]
D5/6 F#5/6 A5/12 A5/12 F#5/12 | B5/18 A5/6 F#5/24 | G5/6 B5/6 D6/12 C#6/12 B5/12 | A5/36 r/12 |
F#5/6 A5/6 D6/12 C#6/12 A5/12 | B5/18 G5/6 E5/24 | A5/12 G5/12 F#5/12 E5/12 | D5/36 r/12 |
[A.counter]
F#4/48 | G4/48 | D5/48 | C#5/48 |
A4/48 | G4/48 | E4/24 C#5/24 | A4/48 |
[A.bass]
D3/12 A3/12 D3/12 A3/12 | G2/12 D3/12 D3/12 A3/12 | G2/12 D3/12 G2/12 D3/12 | A2/12 E3/12 A2/12 E3/12 |
D3/12 A3/12 D3/12 A3/12 | E3/12 B3/12 E3/12 B3/12 | A2/12 E3/12 A2/12 E3/12 | D3/12 A2/12 D3/24 |
[A.chords]
D/48 | G/24 D/24 | G/48 | A/48 |
D/48 | Em/48 | A7/48 | D/48 |

[B.lead]
B5/24 D6/24 | C#6/12 B5/12 A5/24 | G5/24 B5/24 | A5/12 F#5/12 D5/24 |
E5/12 F#5/12 G5/12 B5/12 | A5/12 D6/12 F#6/24 | E6/12 D6/12 C#6/12 E6/12 | D6/48 |
[B.counter]
D5/48 | E5/48 | D5/48 | A4/48 |
B4/48 | D5/48 | G4/24 A4/24 | F#4/48 |
[B.bass]
B2/24 F#3/24 | A2/24 E3/24 | G2/24 D3/24 | D3/24 A2/24 |
E3/24 B2/24 | D3/24 F#3/24 | A2/24 A2/24 | D3/48 |
[B.chords]
Bm/48 | A/48 | G/48 | D/48 |
Em/48 | D/48 | A7/48 | D/48 |
`;
const wheat = `
key: Em
meter: 48
bpm: 132

[A.lead]
E5/12 B4/6 E5/6 G5/12 F#5/12 | E5/24 D5/12 B4/12 | C5/12 E5/6 G5/6 A5/12 G5/12 | F#5/36 r/12 |
G5/12 E5/6 G5/6 B5/12 A5/12 | G5/24 E5/12 D5/12 | C5/12 B4/12 A4/12 D#5/12 | E5/36 r/12 |
[A.bass]
E2/24 B2/24 | E2/24 B2/24 | C3/24 G2/24 | D3/24 A2/24 |
E2/24 B2/24 | G2/24 D3/24 | A2/24 B2/24 | E2/48 |
[A.chords]
Em/48 | Em/48 | C/48 | D/48 |
Em/48 | G/48 | Am/24 B7/24 | Em/48 |

[B.lead]
B5/24 G5/24 | A5/12 B5/12 A5/12 F#5/12 | G5/24 E5/24 | F#5/12 G5/12 F#5/12 D5/12 |
E5/12 G5/12 B5/12 E6/12 | D6/24 B5/24 | C6/12 A5/12 B5/12 F#5/12 | E5/48 |
[B.bass]
E2/24 E3/24 | D3/24 D2/24 | C3/24 C2/24 | B2/24 B1/24 |
E2/24 E3/24 | G2/24 D3/24 | A2/24 B2/24 | E2/48 |
[B.chords]
Em/48 | D/48 | C/48 | Bm/48 |
Em/48 | G/48 | Am/24 B7/24 | Em/48 |
`;
const cafe = `
key: Gm
meter: 36
bpm: 150

[A.lead]
D5/12 G5/12 A5/12 | Bb5/18 A5/6 G5/12 | F#5/12 A5/12 D5/12 | G5/36 |
Bb5/12 A5/12 G5/12 | C6/24 Bb5/12 | A5/12 G5/12 F#5/12 | G5/36 |
D5/6 Eb5/6 D5/6 C#5/6 D5/12 | Bb5/24 G5/12 | C5/6 D5/6 C5/6 B4/6 C5/12 | A5/36 |
Bb4/12 D5/12 G5/12 | Eb5/12 G5/12 C6/12 | D6/12 C6/12 A5/12 | G5/36 |
[A.bass]
G2/36 | G2/36 | D3/36 | G2/36 |
G2/36 | C3/36 | D3/36 | G2/36 |
G2/36 | G2/36 | C3/36 | D3/36 |
G2/36 | C3/36 | D3/36 | G2/36 |
[A.chords]
Gm/36 | Gm/36 | D7/36 | Gm/36 |
Gm/36 | Cm/36 | D7/36 | Gm/36 |
Gm/36 | Gm/36 | Cm/36 | D7/36 |
Gm/36 | Cm/36 | D7/36 | Gm/36 |

[B.lead]
F5/24 D5/12 | Bb5/24 F5/12 | G5/12 F5/12 Eb5/12 | D5/36 |
Eb5/24 G5/12 | D5/24 Bb5/12 | A5/12 Bb5/12 C6/12 | D6/36 |
[B.bass]
Bb2/36 | Bb2/36 | Eb3/36 | Bb2/36 |
C3/36 | G2/36 | D3/36 | D3/36 |
[B.chords]
Bb/36 | Bb/36 | Eb/36 | Bb/36 |
Cm/36 | Gm/36 | D7/36 | D7/36 |
`;
const river = `
key: A
meter: 36
bpm8: 132

[A.lead]
E5/12 C#5/6 E5/12 A5/6 | G#5/12 F#5/6 E5/18 | F#5/12 D5/6 F#5/12 B5/6 | A5/36 |
C#6/12 B5/6 A5/12 E5/6 | F#5/12 A5/6 D6/18 | C#6/12 A5/6 B5/12 G#5/6 | A5/36 |
[A.counter]
C#4/36 | E4/36 | D4/36 | C#4/36 |
E4/36 | F#4/36 | E4/18 D4/18 | C#4/36 |
[A.bass]
A2/18 E3/18 | C#3/18 E3/18 | D3/18 A2/18 | A2/18 E3/18 |
A2/18 E3/18 | D3/18 A2/18 | E3/18 E2/18 | A2/36 |
[A.chords]
A/36 | C#m/36 | Bm/36 | A/36 |
A/36 | D/36 | A/18 E7/18 | A/36 |

[B.lead]
A5/18 F#5/18 | G#5/12 E5/6 C#5/18 | D5/12 F#5/6 A5/18 | G#5/36 |
F#5/18 A5/18 | E5/12 A5/6 C#6/18 | B5/12 A5/6 G#5/12 B5/6 | A5/36 |
[B.counter]
A4/36 | E4/36 | F#4/36 | E4/36 |
D4/36 | E4/36 | D4/36 | C#4/36 |
[B.bass]
F#2/18 C#3/18 | C#3/18 G#2/18 | D3/18 A2/18 | E2/18 B2/18 |
D3/18 A2/18 | A2/18 E3/18 | E2/18 B2/18 | A2/36 |
[B.chords]
F#m/36 | C#m/36 | D/36 | E/36 |
D/36 | A/36 | E7/36 | A/36 |
`;
const star = `
key: C
meter: 48
bpm: 92

[A.lead]
E5/24 G5/24 | B5/36 A5/12 | C6/24 A5/24 | G5/48 |
F5/24 A5/24 | D6/36 C6/12 | B5/12 C6/12 D6/12 E6/12 | D6/48 |
[A.counter]
C5/48 | E5/48 | E5/48 | D5/48 |
C5/48 | F5/48 | G5/48 | G5/48 |
[A.bass]
C3/48 | E3/48 | A2/48 | G2/48 |
F2/48 | D3/48 | G2/48 | G2/48 |
[A.chords]
C/48 | Em/48 | Am/48 | G/48 |
F/48 | Dm/48 | G/48 | G7/48 |

[B.lead]
E6/36 G6/12 | F6/24 E6/12 C6/12 | D6/36 E6/12 | C6/48 |
A5/24 C6/24 | F6/24 E6/24 | D6/12 E6/12 F6/12 B5/12 | C6/48 |
[B.counter]
G5/48 | A5/48 | B5/48 | G5/48 |
F5/48 | A5/48 | G5/48 | E5/48 |
[B.bass]
C3/24 G3/24 | F2/24 C3/24 | G2/24 D3/24 | A2/24 E3/24 |
F2/24 C3/24 | D3/24 A2/24 | G2/24 G2/24 | C2/48 |
[B.chords]
C/48 | F/48 | G/48 | Am/48 |
F/48 | Dm/48 | G7/48 | C/48 |
`;
const win = `
key: C
meter: 48
bpm: 104

[A.lead]
G5/6 C6/6 E6/6 G6/6 E6/12 G6/12 | [E5 G5 C6]/48 |
[A.chords]
C/48 | C/48 |
`;
const low = `
key: Am
meter: 48
bpm: 70

[A.lead]
E5/24 C5/24 | A4/48 |
[A.chords]
Am/24 E7/24 | Am/48 |
`;

export default {
  score: { room, sun, wheat, cafe, river, star, win, low },
  band: {
    accordion: { long: { lo: 43, hi: 88, sec: 3, voices: 3, spread: 14, vib: 2, attack: 0.04, amp: (k) => (k % 2 ? 1 : 0.6) / k ** 0.9 }, seat: [0.2, 0.3, 0.3], centre: 64 },
    choir: { long: { lo: 48, hi: 81, sec: 3.5, voices: 8, spread: 16, vib: 12, attack: 0.18, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k }, seat: [0, 0.5, 0.6], centre: 64 },
    pad: { long: { lo: 40, hi: 84, sec: 4, voices: 6, spread: 20, vib: 3, attack: 0.5, amp: (k, f) => 1 / k / (1 + (f / 1800) ** 2) }, seat: [0, 0.4, 0.55], centre: 62 },
  },
  plan: {
    // 寝室: 朝のゆったりした三拍子
    room: { form: [
      { s: 'A', lead: [['clarinet', 0, 0.8]], bass: [['pizz', 0, 0.8]], grid: [['harp', '135', 0.45]] },
      { s: 'B', lead: [['flute', 0, 0.8]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135', 0.45], ['violins', 'x--', 0.2]] },
      { s: 'A', lead: [['celesta', 12, 0.6], ['clarinet', 0, 0.5]], bass: [['pizz', 0, 0.8]], grid: [['harp', '135', 0.4]] },
    ] },
    // ひまわり: 明るいはずむ節
    sun: { form: [
      { s: 'A', lead: [['oboe', 0, 0.75], ['glock', 12, 0.3]], counter: [['violins', 0, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.3.5.3.', 0.35], ['tambourine', '..x...x.', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.8]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.35], ['tambourine', '..x,..x,', 0.4]] },
      { s: 'A', lead: [['flute', 12, 0.55], ['violins', 0, 0.55]], counter: [['horn', 0, 0.3]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.3.5.3.', 0.35], ['triangle', 'x.......', 0.3]] },
    ] },
    // 麦畑: 風にあおられて走る
    wheat: { form: [
      { s: 'A', lead: [['violins', 0, 0.75, 't']], bass: [['cellos', 0, 0.8, 's']], grid: [['drum', 'x..,x.,.', 0.5]] },
      { s: 'B', lead: [['trumpet', -12, 0.6], ['violins', 0, 0.5]], bass: [['cellos', 0, 0.8]], grid: [['horn', ',-------', 0.3], ['drum', 'x..,x.,,', 0.55]] },
      { s: 'A', lead: [['flute', 12, 0.55], ['violins', 0, 0.55]], bass: [['pizz', 0, 0.9]], grid: [['snare', '..,...,,', 0.4]] },
    ] },
    // 夜のカフェ: アコーディオンのワルツ
    cafe: { form: [
      { s: 'A', lead: [['accordion', 0, 0.85]], bass: [['pizz', 0, 0.9]], grid: [['accordion', '.,,', 0.3], ['triangle', 'x..', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.7]], bass: [['pizz', 0, 0.9]], grid: [['accordion', '.,,', 0.32]] },
      { s: 'A', lead: [['clarinet', 0, 0.75], ['celesta', 12, 0.3]], bass: [['pizz', 0, 0.9]], grid: [['accordion', '.,,', 0.3]] },
    ] },
    // ローヌ川: 舟歌
    river: { form: [
      { s: 'A', lead: [['flute', 0, 0.7]], counter: [['cellos', -12, 0.5]], bass: [['pizz', 0, 0.7]], grid: [['harp', '123432', 0.45]] },
      { s: 'B', lead: [['violins', 0, 0.65]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123432', 0.45], ['celesta', 'x.....', 0.3, 12]] },
    ] },
    // 星月夜: 渦で積み上げて、月で鳴りきる
    star: { form: [
      { s: 'A', grow: true, lead: [['choir', -12, 0.75], ['celesta', 12, 0.4]], counter: [['pad', -12, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345432', 0.45], ['timpani', 'o-------', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.85], ['trumpet', -12, 0.45], ['glock', 0, 0.25]], counter: [['choir', -12, 0.5], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.8]], grid: [['harp', '12345432', 0.4], ['timpani', 'o...f...', 0.5], ['cymbal', 'x.......', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.6]], counter: [['choir', 0, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['celesta', '12345432', 0.35, 12]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.8], ['glock', 0, 0.5], ['trumpet', -12, 0.5]], grid: [['harp', '12345678', 0.45], ['cymbal', 'x.......', 0.35], ['timpani', 'o.......', 0.5]] }] },
    low: { fresh: true, last: true, form: [{ s: 'A', lead: [['clarinet', -12, 0.8]], grid: [['pad', 'x---', 0.3]] }] },
  },
  // 玉の場所で絵(=曲)が替わる
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'low';
    if (mode !== 'play') return 'star';
    if (ball.vy < -6) return null;
    if (ball.x < 9.8 && ball.z < 16) return 'star';
    if (ball.z > 21 && ball.x < 10.5) return 'room';
    if (ball.z > 21 && ball.x < 23) return 'sun';
    if (ball.z > 12.3) return 'wheat';
    return ball.x >= 19.5 ? 'cafe' : 'river';
  },
  sounds: {
    check: (s, t) => [587, 740, 880, 1175].forEach((f, i) => s.voice('harp', f, t + i * 0.07, 1.1, 0.7)),
    spring: (s, t) => { s.tone(220, t, 0.5, 0.25, 'triangle', 990); [784, 988, 1319].forEach((f, i) => s.voice('glass', f, t + 0.15 + i * 0.09, 0.8, 0.5)); },
    gust: (s, t) => { s.burst(t, 1.6, 0.25, 1400); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => s.voice('harp', f, t + i * 0.1, 1.2, 0.5)); },
    hit: (s, t, v) => { s.tone(150, t, 0.1, Math.min(v / 9, 1) * 0.35, 'sine', 70); s.burst(t, 0.06, Math.min(v / 9, 1) * 0.2, 900); },
    goal: (s, t) => [784, 988, 1175, 1568, 1976].forEach((f, i) => s.voice('glass', f, t + i * 0.1, 1.4, 0.8)),
  },
  world: { air: ['wind', 'crickets'], space: 0.35 },
};
