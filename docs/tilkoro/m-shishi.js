// ビゼー「真珠採り」(1863)。旋律は記憶から書いたもので未照合
export default {
  score: {
    // 二重唱「聖なる神殿の奥深く」
    main: `
key: Eb
meter: 48
bpm: 66

[A.lead]
Bb4/24 G4/12 Ab4/12 | Bb4/36 Eb5/12 | D5/24 C5/12 Bb4/12 | Bb4/48 | C5/24 Ab4/12 Bb4/12 | C5/36 F5/12 | Eb5/24 D5/12 C5/12 | Bb4/48 |
[A.counter]
G4/24 Eb4/24 | G4/48 | F4/24 Ab4/24 | G4/48 | Ab4/24 F4/24 | Ab4/48 | G4/24 F4/24 | D4/48 |
[A.bass]
Eb3/24 Bb2/24 | Eb3/24 G3/24 | Bb2/24 F3/24 | Eb3/24 Bb2/24 | Ab2/24 Eb3/24 | F3/24 C3/24 | Bb2/24 F3/24 | Bb2/48 |
[A.chords]
Eb/48 | Eb/48 | Bb7/48 | Eb/48 | Ab/48 | Fm/48 | Bb7/48 | Bb/48 |

[B.lead]
G5/24 F5/12 Eb5/12 | Eb5/24 D5/24 | F5/24 Eb5/12 D5/12 | D5/24 C5/24 | Eb5/18 D5/6 C5/12 Bb4/12 | Ab4/24 C5/24 | Bb4/24 D5/24 | Eb5/48 |
[B.counter]
Eb5/24 C5/24 | C5/24 Bb4/24 | D5/24 C5/24 | Bb4/24 Ab4/24 | G4/48 | F4/24 Ab4/24 | G4/24 F4/24 | G4/48 |
[B.bass]
C3/24 G3/24 | Bb2/24 F3/24 | D3/24 F3/24 | Ab2/24 Eb3/24 | Eb3/24 Bb2/24 | F3/24 C3/24 | Bb2/24 F3/24 | Eb3/48 |
[B.chords]
Cm/48 | Bb/48 | Bb7/48 | Ab/48 | Eb/48 | Fm/48 | Bb7/48 | Eb/48 |
`,
    // ナディールのロマンス「耳に残るは君の歌声」(6/8)
    romance: `
key: Am
meter: 36
bpm: 66

[A.lead]
E5/18 D5/12 C5/6 | B4/18 A4/18 | C5/12 D5/6 E5/18 | E5/36 | F5/18 E5/12 D5/6 | C5/18 E5/18 | D5/12 C5/6 B4/12 G#4/6 | A4/36 |
[A.bass]
A2/18 E3/18 | E3/18 A2/18 | A2/18 E3/18 | C3/18 E3/18 | D3/18 A2/18 | A2/18 E3/18 | E3/18 E2/18 | A2/36 |
[A.chords]
Am/36 | E7/18 Am/18 | Am/36 | C/36 | Dm/36 | Am/36 | E7/36 | Am/36 |

[B.lead]
G5/18 E5/12 C5/6 | D5/18 G4/18 | E5/12 F5/6 G5/18 | A5/18 G5/18 | F5/18 D5/12 F5/6 | E5/18 C5/18 | D5/12 C5/6 B4/12 D5/6 | C5/36 |
[B.bass]
C3/18 G3/18 | G2/18 D3/18 | C3/18 E3/18 | F3/18 C3/18 | D3/18 A2/18 | A2/18 E3/18 | G2/18 D3/18 | C3/36 |
[B.chords]
C/36 | G/36 | C/36 | F/18 C/18 | Dm/36 | Am/36 | G7/36 | C/36 |
`,
  },
  plan: {
    // 朝霧の水の庭。フルートと竪琴だけ
    garden: { score: 'main', vol: 1.5, form: [
      { s: 'A', loud: 0.8, lead: [['flute', 0, 0.7]], bass: [['pizz', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.4]] },
      { s: 'B', lead: [['clarinet', 0, 0.6]], counter: [['flute', 0, 0.2]], bass: [['cellos', 0, 0.45]], grid: [['harp', '13531353', 0.35]] },
      { s: 'A', lead: [['violins', 0, 0.45]], counter: [['clarinet', 0, 0.2]], bass: [['pizz', 0, 0.5]], grid: [['celesta', '1.5.3.5.', 0.25, 12]] },
    ] },
    // 大岩のすき間。低い弦と角笛
    gate: { score: 'main', speed: 1.12, vol: 1.3, form: [
      { s: 'A', lead: [['horn', -12, 0.6]], counter: [['clarinet', 0, 0.25]], bass: [['cellos', 0, 0.6]], grid: [['wood', 'x...x.x.', 0.25], ['harp', '1.5.3.5.', 0.3]] },
      { s: 'B', lead: [['oboe', 0, 0.6]], bass: [['bassoon', 0, 0.55]], grid: [['pizz', '.3.5.3.5', 0.4, 12]] },
    ] },
    // 蜂の岩かげと鏡の回廊。ロマンス
    climb: { score: 'romance', speed: 1.1, vol: 1.3, form: [
      { s: 'A', lead: [['oboe', 0, 0.65]], bass: [['pizz', 0, 0.65]], grid: [['harp', '135531', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.6]], bass: [['cellos', 0, 0.5]], grid: [['harp', '135531', 0.35], ['triangle', 'x.....', 0.18]] },
      { s: 'A', lead: [['celesta', 12, 0.55], ['flute', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['box', '1.3.5.', 0.2]] },
    ] },
    // 獅子の階段。二重唱がふくらむ
    lion: { score: 'main', vol: 1.15, fresh: true, form: [
      { s: 'A', grow: true, lead: [['violins', 0, 0.75], ['horn', -12, 0.45]], counter: [['cellos', -12, 0.35]], bass: [['cellos', 0, 0.75]], grid: [['timpani', 'o...o...', 0.3], ['harp', '12345432', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.8], ['trumpet', -12, 0.35]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'o...o.o.', 0.35], ['cymbal', 'x.......|........', 0.22], ['harp', '12345432', 0.35]] },
    ] },
    // 頂。声のない歌のように静かに
    summit: { score: 'main', speed: 0.92, vol: 1.5, form: [
      { s: 'B', lead: [['flute', 0, 0.55]], counter: [['choir', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.3.', 0.4]] },
      { s: 'A', lead: [['celesta', 12, 0.5]], counter: [['choir', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '13531353', 0.3]] },
      { s: 'B', lead: [['oboe', 0, 0.4]], bass: [['pizz', 0, 0.4]], grid: [['harp', '1...5...', 0.35]] },
    ] },
    win: { score: 'main', vol: 1.2, fresh: true, last: true, form: [
      { s: 'A', lead: [['violins', 0, 0.8], ['glock', 12, 0.18]], counter: [['horn', -12, 0.4], ['choir', 0, 0.3]], bass: [['cellos', 0, 0.65]], grid: [['harp', '12345432', 0.4], ['triangle', 'x.......', 0.2]] },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'garden';
    if (ball.vy < -6) return null;
    if (ball.y > 15) return 'summit';
    if (ball.z < -20) return 'lion';
    if (ball.y > 5.8) return 'climb';
    if (ball.y > 1) return 'gate';
    return 'garden';
  },
  band: {
    choir: {
      long: { lo: 36, hi: 81, sec: 3.5, voices: 8, spread: 16, vib: 12, attack: 0.18, hiss: 0.02,
        amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k },
      seat: [0, 0.5, 0.6], centre: 64,
    },
  },
  world: { air: ['wind', 'birds', 'crickets'], space: 0.35 },
};
