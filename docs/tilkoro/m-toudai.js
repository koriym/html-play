// グリーグ「過ぎし春」(港と灯台と海)、アメリカ民謡「いとしのクレメンタイン」(岬)、グリーグ「君を愛す」(大レンズ)、船乗りの歌「スパニッシュ・レディーズ」(朝の港)。旋律は記憶で書いた(記憶・未照合)

const spring = `
key: G
meter: 48
bpm: 66

[A.lead]
B4/24 A4/12 G4/12 | D5/36 B4/12 | C5/12 B4/12 A4/12 G4/12 | A4/48 |
B4/24 A4/12 G4/12 | E5/36 D5/12 | C5/12 B4/12 A4/12 F#4/12 | G4/48 |
D5/24 E5/12 F#5/12 | G5/36 D5/12 | E5/12 D5/12 C5/12 B4/12 | A4/48 |
B4/24 C5/12 D5/12 | E5/24 G5/24 | D5/12 C5/12 B4/12 A4/12 | G4/48 |
[A.counter]
D4/48 | G4/48 | E4/48 | F#4/48 | D4/48 | G4/48 | E4/24 D4/24 | B3/48 |
B4/48 | B4/48 | G4/48 | F#4/48 | G4/48 | C5/48 | G4/24 F#4/24 | D4/48 |
[A.bass]
G2/48 | G2/48 | C3/48 | D3/48 | G2/48 | C3/48 | A2/24 D3/24 | G2/48 |
G2/48 | E2/48 | C3/48 | D3/48 | G2/48 | C3/48 | D3/48 | G2/48 |
[A.chords]
G/48 | G/48 | C/48 | D/48 | G/48 | C/48 | Am/24 D7/24 | G/48 |
G/48 | Em/48 | C/48 | D/48 | G/48 | C/48 | D7/48 | G/48 |
`;

const sicilienne = `
key: C
meter: 36
bpm: 84

[I.bass]
C3/36 | G2/36 |
[I.chords]
C/36 | G7/36 |

[A.lead]
r/24 C5/9 C5/3 | C5/12 G4/12 E5/9 E5/3 | E5/12 C5/12 C5/9 E5/3 | G5/12 G5/12 F5/9 E5/3 | D5/24 D5/9 E5/3 | F5/12 F5/12 E5/9 D5/3 | E5/12 C5/12 C5/9 E5/3 | D5/12 G4/12 B4/9 D5/3 | C5/24 C5/9 C5/3 | C5/12 G4/12 E5/9 E5/3 | E5/12 C5/12 C5/9 E5/3 | G5/12 G5/12 F5/9 E5/3 | D5/24 D5/9 E5/3 | F5/12 F5/12 E5/9 D5/3 | E5/12 C5/12 C5/9 E5/3 | D5/12 G4/12 B4/9 D5/3 | C5/24 r/12 |
[A.bass]
C3/36 | C3/36 | C3/36 | C3/36 | G2/36 | F2/36 | C3/36 | G2/36 | C3/36 | C3/36 | C3/36 | C3/36 | G2/36 | F2/36 | C3/36 | G2/36 | C3/36 |
[A.chords]
C/36 | C/36 | C/36 | C/36 | G7/36 | F/36 | C/36 | G7/36 | C/36 | C/36 | C/36 | C/36 | G7/36 | F/36 | C/36 | G7/36 | C/36 |
`;

const love = `
key: C
meter: 48
bpm: 64

[A.lead]
r/24 G4/12 G4/12 | E5/24 D#5/12 E5/12 | G5/24 F5/12 D5/12 | C5/36 A4/12 |
A4/24 B4/12 C5/12 | E5/24 D5/12 A4/12 | C5/24 B4/24 | r/24 G4/12 G4/12 |
E5/24 D#5/12 E5/12 | A5/36 G5/12 | F5/12 E5/12 D5/12 C5/12 | B4/24 D5/24 |
G5/36 E5/12 | F5/24 A4/24 | E5/24 D5/24 | C5/48 |
[A.counter]
E4/48 | G4/48 | F4/48 | E4/48 | F4/48 | F#4/48 | E4/24 D4/24 | D4/48 |
G4/48 | C5/48 | A4/48 | G4/48 | C5/48 | C5/48 | G4/24 F4/24 | E4/48 |
[A.bass]
C3/48 | C3/48 | G2/48 | A2/48 | F2/48 | D3/48 | G2/48 | G2/48 |
C3/48 | A2/48 | D3/48 | G2/48 | C3/48 | F2/48 | G2/48 | C3/48 |
[A.chords]
C/48 | C/48 | G7/48 | Am/48 | F/48 | D7/48 | C/24 G7/24 | G7/48 |
C/48 | Am/48 | Dm/48 | G/48 | C/48 | F/48 | C/24 G7/24 | C/48 |
`;

const sailor = `
key: Dm
meter: 36
bpm: 152

[A.lead]
r/24 A4/12 | D5/12 D5/12 E5/12 | F5/12 E5/12 D5/12 | A4/24 A4/12 | D5/12 D5/12 E5/12 |
F5/24 D5/12 | C5/36 | _/24 A4/12 | F5/12 F5/12 G5/12 | A5/12 G5/12 F5/12 |
E5/24 C5/12 | G5/12 F5/12 E5/12 | D5/12 E5/12 F5/12 | E5/12 D5/12 C#5/12 | D5/36 | _/36 |
[A.bass]
D3/36 | D3/36 | D3/36 | D3/36 | D3/36 | D3/36 | C3/36 | C3/36 |
F2/36 | F2/36 | C3/36 | C3/36 | A#2/36 | A2/36 | D3/36 | A2/36 |
[A.chords]
Dm/36 | Dm/36 | Dm/36 | Dm/36 | Dm/36 | Dm/36 | C/36 | C/36 |
F/36 | F/36 | C/36 | C/36 | Bb/36 | A7/36 | Dm/36 | A7/36 |
`;

const win = `
key: D
meter: 48
bpm: 72

[A.lead]
D4/12 F#4/12 A4/12 D5/12 | F#5/24 E5/24 | [F#4 A4 D5]/48 | _/48 |
[A.bass]
D3/48 | G2/24 A2/24 | D2/48 | _/48 |
[A.chords]
D/48 | G/24 A7/24 | D/48 | D/48 |
`;

export default {
  score: { spring, sicilienne, love, sailor, win },
  plan: {
    harbor: {
      score: 'spring', vol: 1.4,
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.7]], bass: [['cellos', 0, 0.35]], grid: [['harp', '1.3.5.3.', 0.28]] },
        { s: 'A', lead: [['oboe', 0, 0.55]], counter: [['violins', 0, 0.28]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135.135.', 0.3]] },
      ],
    },
    cape: {
      score: 'sicilienne', vol: 1.45,
      form: [
        { s: 'I', bass: [['cellos', 0, 0.45]], grid: [['harp', '123', 0.32]] },
        { s: 'A', lead: [['flute', 0, 0.7]], bass: [['pizz', 0, 0.6]], grid: [['harp', '123', 0.32]] },
        { s: 'A', lead: [['oboe', 0, 0.45]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135135', 0.28]] },
      ],
    },
    rooms: {
      score: 'spring', speed: 1.12, vol: 1.9,
      form: [
        { s: 'A', lead: [['box', 12, 0.55], ['clarinet', -12, 0.3]], bass: [['pizz', 0, 0.55]], grid: [['celesta', '1.3.5.3.', 0.22]] },
        { s: 'A', lead: [['bassoon', -12, 0.5]], counter: [['violins', 0, 0.2]], bass: [['pizz', 0, 0.55]], grid: [['box', '135135', 0.25]] },
      ],
    },
    lens: {
      score: 'love', vol: 1.5,
      form: [
        { s: 'A', lead: [['violins', 0, 0.7], ['celesta', 12, 0.3]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123456', 0.38]] },
        { s: 'A', lead: [['horn', -12, 0.6], ['violins', 0, 0.45]], counter: [['violins', 12, 0.22]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135135', 0.4], ['triangle', 'x.......', 0.15]] },
      ],
    },
    sea: {
      score: 'spring', speed: 0.86, vol: 1.45,
      form: [
        { s: 'A', lead: [['horn', -12, 0.55]], counter: [['violins', 0, 0.22]], bass: [['cellos', 0, 0.4]], grid: [['celesta', '1...5...', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.55], ['flute', 12, 0.22]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1.5.3.5.', 0.3]] },
      ],
    },
    morning: {
      score: 'sailor', vol: 1.3,
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.7]], bass: [['pizz', 0, 0.75]], grid: [['tambourine', 'x.,', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.65], ['flute', 12, 0.3]], bass: [['cellos', 0, 0.65]], grid: [['harp', '.35', 0.35], ['triangle', 'x..', 0.22]] },
        { s: 'A', lead: [['trumpet', -12, 0.5], ['clarinet', 0, 0.45]], bass: [['trombone', 0, 0.35, 's']], grid: [['drum', 'x.,', 0.35], ['tambourine', 'x.x', 0.22]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.7], ['box', 12, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['harp', '135135', 0.4], ['triangle', 'x.......', 0.25]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'menu' || mode === 'level') return 'harbor';
    if (mode !== 'play' || ball.vy < -6) return null;
    if (ball.y < 2) return ball.x > 27 && ball.z < 13 && ball.z > -16 ? 'morning' : ball.z > 2 ? 'harbor' : 'sea';
    if (Math.hypot(ball.x + 9.8, ball.z + 18.8) < 6.5 && ball.y > 11.5) return 'lens';
    if (ball.z < -18 && ball.y < 12.5) return 'sea';
    return ball.x >= 7.5 && ball.y < 8.2 ? 'cape' : 'rooms';
  },
  world: { air: ['wind', 'sea'], space: 0.4 },
  bridge: { run: 'harp', hold: [['cellos', 0.2]], roll: 'timpani', swell: 'swell' },
  sounds: {
    // 灯りがともる
    ding: (s, t) => { [1047, 1568, 2093].forEach((f, i) => s.voice('glass', f, t + i * 0.13, 2, 0.6)); },
    clack: (s, t, v) => { const g = Math.min(v / 9, 1); [1700, 2900].forEach((f) => s.tone(f, t, 0.25, 0.1 * g, 'sine', f * 0.995)); },
    // かもめの声
    strike: (s, t) => { s.tone(1400, t, 0.2, 0.25, 'sine', 900); s.tone(1300, t + 0.22, 0.25, 0.2, 'sine', 850); },
    swing: (s, t) => { s.burst(t, 0.35, 0.22, 900); s.tone(150, t, 0.3, 0.2, 'sine', 210); },
    // 起重機と舟のきしみ
    ride: (s, t) => { for (let i = 0; i < 6; i++) s.tone(150 + i * 12, t + i * 0.2, 0.1, 0.1, 'sawtooth', 120 + i * 12); },
    goal: (s, t) => { [587, 740, 880, 1175].forEach((f, i) => s.voice('harp', f, t + i * 0.14, 1.8, 0.9)); s.burst(t + 0.6, 2.2, 0.3, 700); },
  },
};
