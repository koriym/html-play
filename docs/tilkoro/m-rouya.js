// 「終わらない階段」の曲。主題はバッハ（記憶で書いた）。変奏の上の声はこの面で付けた
const theme = `G3/24 Eb3/12 | F3/24 G3/12 | Ab3/24 F3/12 | G3/24 D3/12 | Eb3/24 Bb2/12 | C3/24 Ab2/12 | F2/24 G2/12 | C2/24 C3/12 |`;
const harm = `Cm/36 | Fm/24 G/12 | Ab/24 Fm/12 | G/24 G7/12 | Eb/24 Bb/12 | Cm/24 Ab/12 | Fm/24 G7/12 | Cm/36 |`;
const sigh = `Eb5/18 D5/6 C5/12 | C5/18 Ab4/6 B4/12 | C5/18 Eb5/6 F5/12 | D5/24 B4/12 | G4/18 Ab4/6 Bb4/12 | G4/18 Ab4/6 C5/12 | Ab4/12 C5/12 B4/12 | C5/24 r/12 |`;
const run = `C5/6 Eb5/6 G5/6 Eb5/6 D5/6 C5/6 | Ab4/6 C5/6 F5/6 C5/6 B4/6 D5/6 | C5/6 Eb5/6 Ab5/6 G5/6 F5/6 C5/6 | B4/6 D5/6 G5/6 F5/6 D5/6 B4/6 | Bb4/6 Eb5/6 G5/6 Eb5/6 D5/6 F5/6 | Eb5/6 C5/6 G4/6 C5/6 Eb5/6 C5/6 | Ab4/6 C5/6 F5/6 Ab5/6 G5/6 F5/6 | Eb5/6 C5/6 G4/6 Eb4/6 C4/12 |`;
const hush = `r/36 | r/12 G5/24 | _/36 | r/36 | r/12 Bb5/24 | _/12 G5/12 r/12 | r/12 Ab5/12 G5/12 | Eb5/36 |`;
const sec = (s, lead) => `\n[${s}.lead]\n${lead}\n[${s}.bass]\n${theme}\n[${s}.chords]\n${harm}\n`;

// 主よ、人の望みの喜びよ（弾むほうの旋律）
const joy = `r/4 G4/4 A4/4 B4/4 D5/4 C5/4 C5/4 E5/4 D5/4 | D5/4 G5/4 F#5/4 G5/4 D5/4 B4/4 G4/4 A4/4 B4/4 | C5/4 D5/4 E5/4 D5/4 C5/4 B4/4 A4/4 B4/4 G4/4 | F#4/4 G4/4 A4/4 D4/4 F#4/4 A4/4 C5/4 B4/4 A4/4 | B4/4 G4/4 A4/4 B4/4 D5/4 C5/4 C5/4 E5/4 D5/4 | D5/4 G5/4 F#5/4 G5/4 D5/4 B4/4 G4/4 A4/4 B4/4 | E4/4 D5/4 C5/4 B4/4 A4/4 G4/4 D4/4 G4/4 F#4/4 | [B3 D4 G4]/36 |`;
const joyBass = `G2/12 B2/12 D3/12 | G3/12 D3/12 B2/12 | C3/12 E3/12 F#3/12 | D3/12 A2/12 D2/12 | G2/12 B2/12 D3/12 | G3/12 D3/12 B2/12 | C3/12 D3/12 D2/12 | G2/36 |`;
const joyHarm = `G/36 | G/36 | C/36 | D7/36 | G/36 | G/36 | Am7/12 D7/24 | G/36 |`;

export default {
  score: {
    main: `
key: Cm
meter: 48
bpm: 72

[I.lead]
A5/3 G5/3 A5/30 r/12 | G5/3 F5/3 E5/3 D5/3 C#5/12 D5/24 | [C#4 E4 G4 Bb4]/48 | [D4 F4 A4]/48 |
[I.bass]
r/48 | r/48 | D2/48 | D2/48 |
[I.chords]
Dm/48 | Dm/48 | C#dim/48 | Dm/48 |
`,
    low: `
key: Cm
meter: 36
bpm: 66

[T.bass]
${theme}
[T.chords]
${harm}
${sec('U', sigh)}`,
    up: `
key: Cm
meter: 36
bpm: 72
${sec('U', sigh)}${sec('V', run)}${sec('Q', hush)}${sec('X', sigh)}
[X.counter]
${run}
`,
    roof: `
key: G
meter: 36
bpm: 68

[A.lead]
${joy}
[A.bass]
${joyBass}
[A.chords]
${joyHarm}
`,
    win: `
key: G
meter: 36
bpm: 68

[A.lead]
r/4 G4/4 A4/4 B4/4 D5/4 C5/4 C5/4 E5/4 D5/4 | D5/4 G5/4 F#5/4 G5/4 D5/4 B4/4 G4/4 A4/4 B4/4 | [G4 B4 D5 G5]/36 |
[A.bass]
G2/12 B2/12 D3/12 | G3/12 D3/12 D2/12 | G2/36 |
[A.chords]
G/36 | G/36 | G/36 |
`,
  },
  band: {
    organ: { long: { lo: 24, hi: 96, sec: 6, voices: 3, spread: 6, vib: 0, attack: 0.05, amp: (k) => [0, 1, 0.6, 0.3, 0.45, 0.08, 0.22, 0.04, 0.28][k] || 0 }, seat: [0, 0.4, 0.7], centre: 60 },
  },
  plan: {
    // 紙の上: トッカータの出だしのあと、低い主題だけから
    main: {
      score: 'main',
      form: [{ s: 'I', lead: [['organ', 0, 0.75], ['organ', -12, 0.6]], bass: [['organ', 0, 0.6]], grid: [['timpani', 'r...|....|....|....', 0.15]] }],
    },
    low: {
      form: [
        { s: 'T', bass: [['pizz', 12, 0.8], ['cellos', 0, 0.55]], grid: [['harp', '..3', 0.18]] },
        { s: 'U', lead: [['clarinet', 0, 0.75]], bass: [['cellos', 0, 0.75]], grid: [['pizz', '.33', 0.3]] },
      ],
    },
    // 吹き抜けから上: 声が増え、渡りで静まり、天窓の下で全部そろう
    up: {
      form: [
        { s: 'U', lead: [['oboe', 0, 0.7]], bass: [['cellos', 0, 0.75], ['organ', -12, 0.3]], grid: [['harp', '123454', 0.45]], grow: true },
        { s: 'V', lead: [['violins', 0, 0.75]], bass: [['cellos', 0, 0.8]], grid: [['horn', 'o--', 0.35], ['harp', '1.3.5.', 0.35]] },
        { s: 'Q', lead: [['flute', 0, 0.65]], bass: [['pizz', 12, 0.7]], grid: [['violins', '~~~', 0.12], ['triangle', '...|x..|...|...', 0.3]], loud: 0.85 },
        { s: 'X', lead: [['trumpet', 0, 0.55], ['organ', 0, 0.45]], counter: [['violins', 0, 0.55]], bass: [['organ', -12, 0.55], ['cellos', 0, 0.6]], grid: [['timpani', 'o..', 0.45], ['organ', 'x--', 0.18]] },
      ],
    },
    roof: {
      form: [
        { s: 'A', lead: [['oboe', 0, 0.75], ['violins', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['harp', '135', 0.35], ['horn', 'x--', 0.25]] },
        { s: 'A', lead: [['violins', 0, 0.7], ['flute', 12, 0.35]], bass: [['cellos', 0, 0.75]], grid: [['organ', 'x--', 0.22], ['glock', 'x..', 0.3]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['trumpet', 0, 0.6], ['violins', 0, 0.6], ['glock', 12, 0.3]], bass: [['organ', 0, 0.5]], grid: [['timpani', 'x..', 0.4], ['cymbal', '...|...|x..', 0.35]] }] },
  },
  world: { air: ['wind'], space: 0.55 },
  scene: (() => {
    let began = false;
    return (mode, ball) => {
      if (mode === 'clear' || mode === 'won') return 'win';
      if (mode !== 'play') { began = false; return 'low'; }
      if (ball.vy < -6) return null;
      if (ball.y > 25.6 && ball.x < -18) return 'roof';
      if (ball.y > 3.2) return 'up';
      // 書き出しの上にいるあいだはトッカータ
      if (ball.x > 3.5 && ball.z > 6) { began = true; return 'main'; }
      return 'low';
    };
  })(),
};
