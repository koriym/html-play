// 伝承「シェナンドー」(部屋と灯台)、伝承「マイ・ボニー」(夏の海と浜)、伝承「酔いどれ水夫」(嵐)。旋律は記憶で書いた(記憶・未照合)

const shenandoah = `
key: D
meter: 48
bpm: 76

[A.lead]
r/36 A3/12 | D4/12 D4/12 D4/18 E4/6 | F#4/12 G4/12 B4/12 A4/12 | A4/36 D5/12 |
D5/24 C#5/24 | B4/12 A4/12 B4/12 A4/12 | A4/36 A4/12 | B4/12 B4/12 B4/18 A4/6 |
F#4/12 A4/36 | r/24 A4/24 | D4/36 E4/12 | F#4/24 D4/24 | F#4/24 E4/24 | D4/48 |
[A.counter]
F#3/48 | A3/48 | B3/48 | F#3/48 | B3/48 | A3/48 | F#3/48 | B3/48 |
A3/48 | C#4/48 | B3/48 | A3/48 | G3/24 C#4/24 | F#3/48 |
[A.bass]
D2/48 | D3/48 | G2/48 | D3/48 | G2/48 | D3/48 | D3/48 | G2/48 |
D3/48 | A2/48 | B2/48 | F#2/48 | G2/24 A2/24 | D2/48 |
[A.chords]
D/48 | D/48 | G/48 | D/48 | G/48 | D/48 | D/48 | G/48 |
D/48 | A/48 | Bm/48 | D/48 | G/24 A7/24 | D/48 |
`;

const bonnie = `
key: C
meter: 36
bpm: 150

[A.lead]
r/24 G4/12 | E5/12 D5/12 C5/12 | D5/12 C5/12 A4/12 | G4/12 E4/12 _/12 | r/24 G4/12 |
E5/12 D5/12 C5/12 | C5/12 B4/12 C5/12 | D5/36 | _/24 G4/12 |
E5/12 D5/12 C5/12 | D5/12 C5/12 A4/12 | G4/12 E4/12 _/12 | r/24 G4/12 |
A4/12 D5/12 C5/12 | B4/12 A4/12 B4/12 | C5/36 | _/24 r/12 |
[A.bass]
C3/36 | C3/36 | F2/36 | C3/36 | C3/36 | C3/36 | A2/36 | D3/36 | G2/36 |
C3/36 | F2/36 | C3/36 | C3/36 | F2/36 | G2/36 | C3/36 | G2/36 |
[A.chords]
C/36 | C/36 | F/36 | C/36 | C/36 | C/36 | Am/36 | D7/36 | G7/36 |
C/36 | F/36 | C/36 | C/36 | F/36 | G7/36 | C/36 | G7/36 |

[B.lead]
G4/36 | C5/36 | A4/36 | D5/36 | B4/12 B4/12 B4/12 | B4/12 A4/12 B4/12 | C5/12 D5/24 | E5/36 |
G4/36 | C5/36 | A4/36 | D5/36 | B4/12 B4/12 B4/12 | A4/24 B4/12 | C5/36 | _/36 |
[B.bass]
C3/36 | C3/36 | F2/36 | F2/36 | G2/36 | G2/36 | C3/36 | C3/36 |
C3/36 | C3/36 | F2/36 | F2/36 | G2/36 | G2/36 | C3/36 | C3/36 |
[B.chords]
C/36 | C/36 | F/36 | F/36 | G7/36 | G7/36 | C/36 | C/36 |
C/36 | C/36 | F/36 | F/36 | G/36 | G7/36 | C/36 | C/36 |
`;

const sailor = `
key: Dm
meter: 24
bpm: 108

[A.lead]
A4/6 A4/3 A4/3 A4/6 A4/3 A4/3 | A4/6 D4/6 F4/6 A4/6 | G4/6 G4/3 G4/3 G4/6 G4/3 G4/3 | G4/6 C4/6 E4/6 G4/6 |
A4/6 A4/3 A4/3 A4/6 A4/3 A4/3 | A4/6 B4/6 C5/6 D5/6 | C5/6 A4/6 G4/6 E4/6 | D4/12 D4/12 |
[A.bass]
D2/12 A2/12 | D2/12 A2/12 | C2/12 G2/12 | C2/12 G2/12 | D2/12 A2/12 | D2/12 A2/12 | C2/12 G2/12 | D2/12 D2/12 |
[A.chords]
Dm/24 | Dm/24 | C/24 | C/24 | Dm/24 | Dm/24 | C/24 | Dm/24 |

[B.lead]
A4/18 A4/6 | A4/6 D4/6 F4/6 A4/6 | G4/18 G4/6 | G4/6 C4/6 E4/6 G4/6 |
A4/18 A4/6 | A4/6 B4/6 C5/6 D5/6 | C5/6 A4/6 G4/6 E4/6 | D4/24 |
[B.bass]
D2/24 | D2/24 | C2/24 | C2/24 | D2/24 | D2/24 | C2/12 G2/12 | D2/24 |
[B.chords]
Dm/24 | Dm/24 | C/24 | C/24 | Dm/24 | Dm/24 | C/24 | Dm/24 |
`;

const win = `
key: D
meter: 48
bpm: 76

[A.lead]
D4/12 F#4/12 A4/12 D5/12 | F#5/24 E5/24 | [F#4 A4 D5]/48 | _/48 |
[A.bass]
D3/48 | G2/24 A2/24 | D2/48 | _/48 |
[A.chords]
D/48 | G/24 A7/24 | D/48 | D/48 |
`;

export default {
  band: {
    accordion: { long: { lo: 43, hi: 88, sec: 3, voices: 3, spread: 14, vib: 2, attack: 0.04, amp: (k) => (k % 2 ? 1 : 0.6) / k ** 0.9 }, seat: [0.2, 0.3, 0.3], centre: 64 },
  },
  score: { shenandoah, bonnie, sailor, win },
  plan: {
    room: {
      score: 'shenandoah', vol: 1.4,
      form: [
        { s: 'A', lead: [['accordion', 0, 0.7]], bass: [['cellos', 0, 0.4]], grid: [['box', '1.3.5.3.', 0.25]] },
        { s: 'A', lead: [['clarinet', 0, 0.75]], counter: [['cellos', 0, 0.3]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.3]] },
      ],
    },
    sea: {
      score: 'bonnie', vol: 1.4,
      form: [
        { s: 'A', lead: [['flute', 0, 0.75]], bass: [['pizz', 0, 0.8]], grid: [['harp', '.35', 0.35]] },
        { s: 'B', lead: [['accordion', 0, 0.7]], bass: [['pizz', 0, 0.8]], grid: [['harp', '.35', 0.35], ['triangle', 'x..', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.65]], bass: [['cellos', 0, 0.55]], grid: [['celesta', '135', 0.25]] },
        { s: 'B', lead: [['violins', 0, 0.65], ['flute', 12, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135', 0.4]] },
      ],
    },
    storm: {
      score: 'sailor', vol: 1.25,
      form: [
        { s: 'A', lead: [['accordion', 0, 0.75]], bass: [['cellos', 0, 0.75, 's']], grid: [['drum', 'x..,x.,,', 0.5]] },
        { s: 'B', lead: [['horn', 0, 0.8], ['violins', 12, 0.4]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'x...x...', 0.45], ['cymbal', 'x.......|........', 0.2]] },
        { s: 'A', lead: [['trumpet', 0, 0.6], ['accordion', 0, 0.5]], bass: [['trombone', 12, 0.45, 's']], grid: [['snare', 'x.,,x.,,', 0.4]] },
        { s: 'B', lead: [['violins', 12, 0.6], ['horn', 0, 0.5]], bass: [['cellos', 0, 0.8]], grid: [['drum', 'x.x.x.xx', 0.45]] },
      ],
    },
    light: {
      score: 'shenandoah', vol: 1.5,
      form: [
        { s: 'A', lead: [['celesta', 12, 0.55], ['violins', 0, 0.45]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123456', 0.35]] },
        { s: 'A', lead: [['horn', 0, 0.65]], counter: [['violins', 12, 0.25]], bass: [['cellos', 0, 0.55]], grid: [['box', '135135', 0.3]] },
      ],
    },
    beach: {
      score: 'bonnie', speed: 0.72, vol: 1.5,
      form: [
        { s: 'B', lead: [['violins', 0, 0.7], ['horn', -12, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['harp', '135', 0.4], ['triangle', 'x..', 0.2]] },
        { s: 'A', lead: [['accordion', 0, 0.6]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135', 0.35]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.7], ['box', 12, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['harp', '135135', 0.4], ['triangle', 'x.......', 0.25]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'menu' || mode === 'level') return 'room';
    if (mode !== 'play' || ball.vy < -6) return null;
    if (ball.z < -40) return 'beach';
    if (ball.x > 49.5 && ball.z < -3) return 'light';
    if (ball.x > 31 && ball.z < -2) return 'storm';
    return ball.z > 16.5 ? 'room' : 'sea';
  },
  world: { air: ['sea', 'rain'], space: 0.4 },
  bridge: { run: 'harp', hold: [['accordion', 0.25]], roll: 'timpani', swell: 'swell' },
  sounds: {
    // 灯台の光が瓶を抜ける
    ding: (s, t) => { [1175, 1760, 2349, 2960].forEach((f, i) => s.voice('glass', f, t + i * 0.12, 2, 0.7)); for (let i = 0; i < 16; i++) s.tone(2200 + ((i * 733) % 2400), t + 0.3 + i * 0.07, 0.4, 0.04, 'sine'); },
    clack: (s, t, v) => { const g = Math.min(v / 9, 1); [2100, 3300].forEach((f) => s.tone(f, t, 0.25, 0.1 * g, 'sine', f * 0.995)); },
    // コルクの栓を抜く音
    strike: (s, t) => { s.tone(220, t, 0.14, 0.5, 'sine', 900); s.burst(t, 0.12, 0.5, 1800); },
    swing: (s, t) => { s.burst(t, 0.35, 0.25, 900); s.tone(150, t, 0.3, 0.2, 'sine', 210); },
    ride: (s, t) => { for (let i = 0; i < 7; i++) s.tone(180 + i * 14, t + i * 0.16, 0.09, 0.14, 'sawtooth', 150 + i * 14); },
    goal: (s, t) => { [587, 740, 880, 1175].forEach((f, i) => s.voice('harp', f, t + i * 0.14, 1.8, 0.9)); s.burst(t + 0.6, 2.2, 0.35, 700); },
  },
};
