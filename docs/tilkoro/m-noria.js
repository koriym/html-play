// 「歌う水車の町」の曲。旋律は作曲者が 1955 年より前に亡くなったクラシックを記憶から書いた(記憶・未照合)。
export default {
  score: {
    // ヘンデル「私を泣かせてください」(1685-1759)
    lascia: `
key: F
meter: 72
bpm: 92

[A.lead]
F4/24 F4/24 r/24 | G4/24 G4/24 r/24 | A4/24 A4/36 Bb4/12 | G4/48 r/24 |
C5/24 C5/24 r/24 | D5/24 D5/24 r/24 | C5/36 Bb4/12 A4/24 | G4/48 r/24 |
[A.counter]
C4/72 | E4/72 | F4/48 D4/24 | E4/72 | A4/72 | Bb4/72 | A4/48 F4/24 | E4/72 |
[A.bass]
F2/48 C3/24 | C3/48 E3/24 | F3/48 Bb2/24 | C3/72 | A2/48 F3/24 | Bb2/48 F3/24 | F3/48 D3/24 | C3/72 |
[A.chords]
F/72 | C7/72 | F/48 Bb/24 | C/72 | F/72 | Bb/72 | F/48 Dm/24 | C/72 |
`,
    // ロシア民謡「カリンカ」(ラリオノフ 1830-1889)。2 回目は細かい音で回し、旋律は下の声部へ
    kalinka: `
key: Am
meter: 24
bpm: 100

[A.lead]
E5/6 D5/6 B4/6 C5/6 | E5/6 D5/6 B4/6 C5/6 | E5/6 D5/6 C5/6 B4/6 | A4/12 A4/12 | E5/6 D5/6 B4/6 C5/6 | E5/6 D5/6 B4/6 C5/6 | E5/6 D5/6 C5/6 B4/6 | A4/12 A4/12 |
[A.counter]
G#4/12 A4/12 | B4/12 C5/12 | G#4/24 | E4/24 | G#4/12 A4/12 | B4/12 C5/12 | G#4/24 | E4/24 |
[A.bass]
E3/12 A2/12 | E3/12 A2/12 | E2/12 E3/12 | A2/12 E3/12 | E3/12 A2/12 | E3/12 A2/12 | E2/12 E3/12 | A2/12 E3/12 |
[A.chords]
E7/12 Am/12 | E7/12 Am/12 | E7/24 | Am/24 | E7/12 Am/12 | E7/12 Am/12 | E7/24 | Am/24 |

[V.lead]
E5/3 G#5/3 D5/3 E5/3 B4/3 D5/3 C5/3 E5/3 | E5/3 B4/3 D5/3 G#4/3 B4/3 D5/3 C5/3 A4/3 | E5/3 F5/3 D5/3 E5/3 C5/3 D5/3 B4/3 C5/3 | A4/3 C5/3 E5/3 A5/3 A4/6 E4/6 | E5/3 G#5/3 D5/3 E5/3 B4/3 D5/3 C5/3 E5/3 | E5/3 B4/3 D5/3 G#4/3 B4/3 D5/3 C5/3 A4/3 | E5/3 F5/3 D5/3 E5/3 C5/3 D5/3 B4/3 C5/3 | A4/3 C5/3 E5/3 A5/3 A4/6 E4/6 |
[V.counter]
E5/6 D5/6 B4/6 C5/6 | E5/6 D5/6 B4/6 C5/6 | E5/6 D5/6 C5/6 B4/6 | A4/12 A4/12 | E5/6 D5/6 B4/6 C5/6 | E5/6 D5/6 B4/6 C5/6 | E5/6 D5/6 C5/6 B4/6 | A4/12 A4/12 |
[V.bass]
E3/12 A2/12 | E3/12 A2/12 | E2/12 E3/12 | A2/12 E3/12 | E3/12 A2/12 | E3/12 A2/12 | E2/12 E3/12 | A2/12 E3/12 |
[V.chords]
E7/12 Am/12 | E7/12 Am/12 | E7/24 | Am/24 | E7/12 Am/12 | E7/12 Am/12 | E7/24 | Am/24 |
`,
    // アイルランドの舞曲「アイリッシュ・ウォッシャーウーマン」
    washer: `
key: G
meter: 36
bpm8: 230

[A.lead]
B4/6 G4/6 G4/6 D4/6 G4/6 G4/6 | B4/6 G4/6 B4/6 D5/6 C5/6 B4/6 | C5/6 A4/6 A4/6 E4/6 A4/6 A4/6 | C5/6 A4/6 C5/6 E5/6 D5/6 C5/6 | B4/6 G4/6 G4/6 D4/6 G4/6 G4/6 | B4/6 G4/6 B4/6 D5/6 C5/6 B4/6 | C5/6 B4/6 C5/6 A4/6 D5/6 C5/6 | B4/6 G4/6 G4/6 G4/6 D5/6 C5/6 |
[A.counter]
B3/36 | D4/36 | C4/36 | E4/36 | B3/36 | D4/36 | C4/18 F#4/18 | D4/36 |
[A.bass]
G2/18 D3/18 | G2/18 D3/18 | A2/18 E3/18 | A2/18 E3/18 | G2/18 D3/18 | G2/18 D3/18 | A2/18 D3/18 | G2/18 D3/18 |
[A.chords]
G/36 | G/36 | Am/36 | Am/36 | G/36 | G/36 | Am/18 D7/18 | G/36 |
`,
    // ブラームス「ハンガリー舞曲」第5番(1833-1897)
    dance: `
key: Gm
meter: 24
bpm: 98

[A.lead]
D4/12 G4/12 | Bb4/12 G4/12 | F#4/9 G4/3 A4/6 F#4/6 | G4/18 r/6 |
Eb5/9 D5/3 C5/6 Bb4/6 | D5/9 C5/3 Bb4/6 A4/6 | C5/9 Bb4/3 A4/6 F#4/6 | G4/18 r/6 |
[A.bass]
G2/12 D3/12 | G2/12 D3/12 | D3/12 A2/12 | G2/12 D3/12 | C3/12 G2/12 | G2/12 D3/12 | D3/12 D2/12 | G2/24 |
[A.chords]
Gm/24 | Gm/24 | D7/24 | Gm/24 | Cm/24 | Gm/24 | D7/24 | Gm/24 |
`,
    win: `
key: A
meter: 24
bpm: 100

[A.lead]
E5/6 D5/6 B4/6 C#5/6 | E5/6 D5/6 B4/6 C#5/6 | E5/6 D5/6 C#5/6 B4/6 | [A4 C#5 E5 A5]/24 |
[A.chords]
E7/12 A/12 | E7/12 A/12 | E7/24 | A/24 |
`,
  },
  band: {
    // 打弦のサントゥール風
    santur: { short: { lo: 48, hi: 96, sec: 1.8, tap: 0.18, parts: [[1, 1, 1.3], [2, 0.6, 0.8], [3, 0.35, 0.5], [4.02, 0.25, 0.35], [6, 0.1, 0.2]] }, seat: [0.3, 0.45, 0.45], centre: 72 },
  },
  plan: {
    // 夜明けの川べり。まずオーボエだけ、次に弦と笛
    dawn: { score: 'lascia', vol: 1.2, form: [
      { s: 'A', loud: 0.8, lead: [['oboe', 0, 0.8]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.', 0.35]] },
      { s: 'A', lead: [['violins', 0, 0.6], ['flute', 12, 0.3]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['santur', '1...5...3...', 0.3]] },
    ] },
    // 水車に乗って上がる。回るうちに楽器が増える
    wheel: { score: 'kalinka', form: [
      { s: 'A', grow: true, lead: [['clarinet', 0, 0.75]], counter: [['cellos', -12, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1353', 0.35]] },
      { s: 'V', lead: [['violins', 0, 0.6]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.65]], grid: [['santur', '13531353', 0.25]] },
      { s: 'A', lead: [['oboe', 0, 0.65], ['flute', 12, 0.3]], counter: [['horn', -12, 0.35]], bass: [['bassoon', 0, 0.55]], grid: [['santur', '13531353', 0.25], ['tambourine', '..x...x.', 0.2]] },
      { s: 'V', lead: [['flute', 0, 0.55], ['violins', 0, 0.45]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.65]], grid: [['harp', '13531353', 0.35], ['triangle', 'x.......', 0.2]] },
    ] },
    // 水道橋と果樹園。はずむ笛
    water: { score: 'washer', vol: 1.1, form: [
      { s: 'A', lead: [['flute', 0, 0.75]], bass: [['pizz', 0, 0.8]], grid: [['harp', '123432', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.6]], counter: [['horn', -12, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['santur', '135135', 0.3], ['tambourine', 'x..x..', 0.2]] },
      { s: 'A', lead: [['clarinet', 0, 0.7], ['celesta', 12, 0.3]], bass: [['bassoon', 0, 0.55]], grid: [['pizz', '.,,.,,', 0.3], ['triangle', 'x.....', 0.2]] },
      { s: 'A', lead: [['oboe', 0, 0.6], ['flute', 12, 0.35]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['santur', '135135', 0.3], ['wood', 'x..x..', 0.25]] },
    ] },
    // 染め物と銅の中庭
    court: { score: 'dance', form: [
      { s: 'A', lead: [['violins', 0, 0.75], ['clarinet', 0, 0.45]], bass: [['pizz', 0, 0.9]], grid: [['santur', '..x...x.', 0.3], ['wood', 'x.x.', 0.3], ['tambourine', '..x...x.', 0.25]] },
      { s: 'A', lead: [['oboe', 0, 0.6], ['trumpet', 0, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['santur', '13531353', 0.3], ['triangle', 'x.......', 0.25]] },
    ] },
    // 夕方の川。チェロで歌い直す
    evening: { score: 'lascia', speed: 1.05, form: [
      { s: 'A', lead: [['cellos', -12, 0.9]], counter: [['flute', 0, 0.25]], bass: [['cellos', -12, 0.35]], grid: [['harp', '1.3.5.', 0.4]] },
      { s: 'A', lead: [['violins', 0, 0.65], ['horn', -12, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['santur', '1...5...3...', 0.3]] },
    ] },
    // 大水車のてっぺんへ
    great: { score: 'kalinka', speed: 0.94, fresh: true, form: [
      { s: 'A', grow: true, lead: [['violins', 0, 0.75], ['oboe', 0, 0.35]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.8]], grid: [['harp', '13531353', 0.35], ['timpani', 'o...', 0.25]] },
      { s: 'V', lead: [['flute', 0, 0.55], ['violins', 0, 0.55]], counter: [['horn', -12, 0.55], ['trumpet', 0, 0.25]], bass: [['cellos', 0, 0.75]], grid: [['santur', '13531353', 0.25], ['glock', 'x...', 0.2]] },
      { s: 'A', lead: [['clarinet', 0, 0.7], ['celesta', 12, 0.3]], counter: [['violins', 0, 0.3]], bass: [['bassoon', 0, 0.6]], grid: [['harp', '13531353', 0.35], ['tambourine', '..x...x.', 0.2]] },
      { s: 'V', lead: [['violins', 0, 0.65], ['oboe', 0, 0.35]], counter: [['horn', -12, 0.55], ['trumpet', 0, 0.3]], bass: [['cellos', 0, 0.8]], grid: [['santur', '13531353', 0.3], ['timpani', 'o...', 0.25]] },
    ] },
    win: { score: 'win', vol: 0.85, fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.8], ['flute', 12, 0.35], ['glock', 12, 0.25]], grid: [['horn', 'x-------', 0.4], ['harp', '13531353', 0.4], ['timpani', 'o...|rrrr', 0.25]] }] },
  },
  // 玉のいる場所で曲を替える。落ちている間はそのまま
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'dawn';
    if (ball.vy < -6) return null;
    if (ball.z < -20) return ball.x > 61 ? 'great' : 'evening';
    if (ball.x > 43) return 'court';
    if (ball.x > 22 && ball.z < 9) return 'water';
    return ball.z < 14 && ball.x > 14 ? 'wheel' : 'dawn';
  },
  sounds: {
    goal: (s, t) => [392, 494, 587, 784].forEach((f, i) => s.voice('harp', f, t + i * 0.12, 1.4, 1)),
    'hit:wood': (s, t, v) => s.tone(170, t, 0.14, Math.min(v / 9, 1) * 0.4, 'sine', 90),
  },
  world: { air: ['wind', 'birds'], space: 0.35 },
};
