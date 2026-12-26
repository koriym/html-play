// リスト「コンソレーション第3番」(港・月の道・夜明け) と、ワーグナー「さまよえるオランダ人」の呼び声 (嵐)。
// どちらも記憶で書き、楽譜とは照合していない。原曲の変ニ長調はニ長調へ移した。
const consolation = `
key: D
meter: 48
bpm: 60

[A.lead]
F#5/48 | _/12 E5/12 D5/12 E5/12 | F#5/24 A5/24 | A5/36 G5/12 |
F#5/48 | _/12 E5/12 F#5/12 G5/12 | B4/24 E5/24 | D5/48 |
[A.counter]
A4/48 | A4/48 | A4/24 D5/24 | C#5/48 | D5/48 | C#5/48 | G4/48 | F#4/48 |
[A.bass]
D2/48 | D2/48 | D2/48 | A2/48 | D2/48 | A2/48 | G2/24 A2/24 | D2/48 |
[A.chords]
D/48 | D/48 | D/48 | A7/48 | D/48 | A7/48 | Em7/24 A7/24 | D/48 |

[B.lead]
A5/24 B5/12 A5/12 | G5/36 F#5/12 | E5/24 F#5/12 G5/12 | F#5/48 |
B5/24 A5/12 G5/12 | F#5/36 D5/12 | E5/24 C#5/24 | D5/48 |
[B.counter]
F#4/48 | B4/48 | C#5/48 | A4/48 | D5/48 | A4/48 | G4/48 | F#4/48 |
[B.bass]
D3/48 | G2/48 | A2/48 | D3/48 | G2/48 | A2/48 | A2/48 | D2/48 |
[B.chords]
D/48 | G/48 | A7/48 | D/48 | G/48 | D/48 | A7/48 | D/48 |
`;

const dutchman = `
key: Dm
meter: 48
bpm: 104

[A.lead]
r/36 A3/12 | D4/48 | _/24 r/12 A3/12 | D4/36 A3/12 | D4/24 F4/24 | A4/48 | _/48 | r/48 |
r/36 A4/12 | D5/48 | _/24 r/12 A4/12 | D5/36 A4/12 | D5/24 F5/24 | A5/36 G5/12 | F5/24 E5/24 | D5/48 |
[A.bass]
D2/48 | D2/48 | D2/48 | A2/48 | D2/48 | F2/48 | D2/48 | A2/48 |
D2/48 | A#1/48 | A#1/48 | A2/48 | D2/48 | F2/48 | A2/48 | D2/48 |
[A.chords]
Dm/48 | Dm/48 | Dm/48 | A7/48 | Dm/48 | F/48 | Dm/48 | A7/48 |
Dm/48 | Bb/48 | Bb/48 | A7/48 | Dm/48 | F/48 | A7/48 | Dm/48 |
`;

const win = `
key: D
meter: 48
bpm: 66

[A.lead]
D5/12 F#5/12 A5/12 D6/12 | F#6/48 | [F#5 A5 D6]/48 | _/48 |
[A.bass]
D3/48 | G2/24 A2/24 | D2/48 | _/48 |
[A.chords]
D/48 | G/24 A7/24 | D/48 | D/48 |
`;

export default {
  score: { consolation, dutchman, win },
  plan: {
    harbor: {
      score: 'consolation', vol: 1.5,
      form: [
        { s: 'A', lead: [['clarinet', -12, 0.65]], bass: [['cellos', 0, 0.35]], grid: [['harp', '1.3.5.3.', 0.3]] },
        { s: 'B', lead: [['oboe', 0, 0.5]], counter: [['violins', 0, 0.22]], bass: [['cellos', 0, 0.4]], grid: [['harp', '135.135.', 0.3]] },
      ],
    },
    moon: {
      score: 'consolation', speed: 0.94, vol: 1.6,
      form: [
        { s: 'A', lead: [['violins', 0, 0.65]], counter: [['horn', -12, 0.2]], bass: [['cellos', 0, 0.4]], grid: [['harp', '123456', 0.34], ['celesta', '....5...', 0.2]] },
        { s: 'B', lead: [['violins', 0, 0.75], ['celesta', 0, 0.2]], counter: [['flute', 0, 0.2]], bass: [['cellos', 0, 0.5]], grid: [['harp', '135135', 0.36]] },
      ],
    },
    storm: {
      score: 'dutchman', vol: 1.35,
      form: [
        { s: 'A', lead: [['horn', -12, 0.75], ['cellos', -24, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['violins', '12121212', 0.22], ['timpani', 'o.......', 0.35]] },
      ],
    },
    dawn: {
      score: 'consolation', speed: 1.04, vol: 1.55,
      form: [
        { s: 'B', lead: [['flute', 0, 0.65]], counter: [['violins', 0, 0.25]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.32]] },
        { s: 'A', lead: [['violins', 0, 0.7], ['flute', 12, 0.22]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135135', 0.38], ['triangle', 'x.......', 0.14]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.75], ['box', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135135', 0.4], ['triangle', 'x.......', 0.22]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'menu' || mode === 'level') return 'harbor';
    if (mode !== 'play' || ball.vy < -6) return null;
    if (ball.z < -33) return 'dawn';
    if (ball.z < 6 && ball.x < -8) return 'storm';
    return ball.x < 10.5 ? 'moon' : 'harbor';
  },
  world: { air: ['wind', 'sea'], space: 0.45 },
  bridge: { run: 'harp', hold: [['cellos', 0.2]], roll: 'timpani', swell: 'swell' },
  sounds: {
    ding: (s, t) => { [1175, 1480, 2349].forEach((f, i) => s.voice('glass', f, t + i * 0.13, 2, 0.55)); },
    // 泡の渦が打ち上げる波音
    strike: (s, t) => { s.burst(t, 0.9, 0.4, 700); s.tone(160, t, 0.5, 0.2, 'sine', 520); },
    swing: (s, t) => { s.burst(t, 0.35, 0.22, 900); s.tone(150, t, 0.3, 0.2, 'sine', 210); },
    // 帆と綱のきしみ
    ride: (s, t) => { for (let i = 0; i < 6; i++) s.tone(150 + i * 12, t + i * 0.2, 0.1, 0.09, 'sawtooth', 120 + i * 12); },
    goal: (s, t) => { [587, 740, 880, 1175].forEach((f, i) => s.voice('harp', f, t + i * 0.14, 1.8, 0.9)); s.burst(t + 0.6, 2.2, 0.3, 700); },
  },
};
