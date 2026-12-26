// 緑だったサハラの曲。マスネ「タイスの瞑想曲」(夕べと星空) と ヴェルディ「アイーダ」凱旋行進曲 (牛の大移動)。
// 旋律は記憶から書いた譜で未照合。狩りの場面は自作
export default {
  score: {
    main: `
key: D
meter: 48
bpm: 66

[A.lead]
F#5/24 D5/12 A4/12 | D5/12 E5/12 F#5/12 G5/12 | B5/24 A5/12 G5/12 | F#5/36 r/12 |
F#5/24 E5/12 D5/12 | C#5/12 D5/12 E5/12 F#5/12 | A5/18 G5/6 E5/24 | D5/48 |
[A.bass]
D3/24 A3/24 | B2/24 F#3/24 | G2/24 D3/24 | D3/24 A2/24 |
B2/24 F#3/24 | A2/24 E3/24 | A2/24 A3/24 | D3/48 |
[A.chords]
D/48 | Bm/48 | G/48 | D/48 |
Bm/48 | A/48 | A7/48 | D/48 |
`,
    hunt: `
key: D
meter: 48
bpm: 104

[A.lead]
A4/12 D5/6 E5/6 F#5/12 A5/12 | B5/6 A5/6 F#5/12 E5/24 | G5/12 F#5/6 E5/6 D5/12 F#5/12 | E5/36 r/12 |
A4/12 D5/6 E5/6 F#5/12 A5/12 | D6/12 B5/12 A5/24 | G5/6 F#5/6 E5/12 C#5/12 E5/12 | D5/36 r/12 |
[A.bass]
D3/12 A3/12 D3/12 A3/12 | G2/12 D3/12 A2/12 E3/12 | G2/12 D3/12 D3/12 A3/12 | A2/12 E3/12 A2/12 C#3/12 |
D3/12 A3/12 D3/12 A3/12 | B2/12 F#3/12 D3/12 A3/12 | G2/12 D3/12 A2/12 E3/12 | D3/24 r/24 |
[A.chords]
D/48 | G/24 A/24 | G/24 D/24 | A/48 |
D/48 | Bm/24 D/24 | G/24 A/24 | D/48 |
`,
    march: `
key: C
meter: 48
bpm: 108

[A.lead]
C5/24 D5/9 E5/3 E5/12 | E5/24 r/12 D5/9 E5/3 | F5/24 E5/12 D5/12 | E5/36 G4/12 |
C5/24 D5/9 E5/3 E5/12 | E5/24 r/12 E5/9 F5/3 | G5/24 F5/12 E5/12 | D5/36 G4/12 |
C5/24 D5/9 E5/3 E5/12 | A5/24 r/12 G5/9 F5/3 | E5/24 D5/12 D5/12 | C5/36 r/12 |
[A.bass]
C3/12 G3/12 C3/12 G3/12 | C3/12 G3/12 C3/12 G3/12 | G2/12 D3/12 G2/12 D3/12 | C3/12 G3/12 C3/12 G3/12 |
C3/12 G3/12 C3/12 G3/12 | C3/12 G3/12 C3/12 E3/12 | G2/12 D3/12 B2/12 D3/12 | G2/12 D3/12 G2/12 B2/12 |
C3/12 G3/12 C3/12 G3/12 | F2/12 C3/12 F2/12 A2/12 | G2/12 E3/12 G2/12 D3/12 | C3/24 r/24 |
[A.chords]
C/48 | C/48 | G7/48 | C/48 |
C/48 | C/48 | G/48 | G/48 |
C/48 | F/48 | C/24 G7/24 | C/48 |
`,
    win: `
key: C
meter: 48
bpm: 96

[A.lead]
G4/12 C5/12 E5/12 G5/12 | A5/24 G5/24 | [E5 G5 C6]/48 |
[A.bass]
C3/48 | F2/24 G2/24 | C3/48 |
[A.chords]
C/48 | F/24 G/24 | C/48 |
`,
  },
  plan: {
    main: { form: [
      { s: 'A', lead: [['flute', 0, 0.85]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.5]] },
      { s: 'A', lead: [['violins', 0, 0.75]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.6.', 0.5], ['horn', ',-------', 0.3]] },
    ] },
    hunt: { score: 'hunt', form: [
      { s: 'A', lead: [['oboe', 0, 0.85]], bass: [['pizz', 0, 0.8]], grid: [['tambourine', '..x...x.', 0.45], ['wood', 'x..x..x.', 0.4]] },
      { s: 'A', lead: [['flute', 0, 0.8], ['clarinet', -12, 0.5]], bass: [['pizz', 0, 0.8]], grid: [['harp', '.3.5.3.5', 0.45], ['drum', 'x...,...', 0.5]] },
    ] },
    march: { score: 'march', form: [
      { s: 'A', lead: [['trumpet', 0, 0.85]], bass: [['cellos', 0, 0.8]], grid: [['timpani', '1...5...', 0.6], ['snare', 'x.,,x.,,', 0.4], ['horn', '.,.,.,.,', 0.3]] },
      { s: 'A', lead: [['trumpet', 0, 0.75], ['violins', 0, 0.7]], bass: [['trombone', 0, 0.7], ['cellos', 0, 0.6]], grid: [['timpani', '1...5...', 0.7], ['cymbal', 'x.......', 0.35], ['snare', 'x.,,x,x,', 0.4]] },
    ] },
    dry: { score: 'march', speed: 0.66, vol: 0.85, form: [
      { s: 'A', lead: [['oboe', 0, 0.8]], bass: [['bassoon', 0, 0.6]], grid: [['wood', 'x...x.x.', 0.35], ['harp', '1...3...', 0.4]] },
    ] },
    night: { score: 'main', speed: 0.94, form: [
      { s: 'A', lead: [['violins', 0, 0.8], ['celesta', 12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13563186', 0.45]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['trumpet', 0, 0.6], ['violins', 0, 0.8], ['glock', 12, 0.5]], bass: [['cellos', 0, 0.8]], grid: [['timpani', '1.......', 0.6]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    const { x, z } = ball;
    if (z > 36 || x > 104) return 'night';
    if (x > 86) return 'dry';
    if (x > 45 && z > 18) return 'march';
    return x > 15 ? 'hunt' : 'main';
  },
};
