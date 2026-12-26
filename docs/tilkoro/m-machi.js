// 街の一日の曲。朝から昼はアメリカ民謡「ヤンキー・ドゥードゥル」(記憶で起こした)。ほかの曲の出どころは scratchpad の music/want-machi.md
export default {
  score: {
    // アメリカ民謡「ヤンキー・ドゥードゥル」(ト長調)。前半8小節が歌い出し、後半8小節が繰り返しの節
    camp: `
key: G
meter: 24
bpm: 92

[A.lead]
G4/6 G4/6 A4/6 B4/6 | G4/6 B4/6 A4/6 D4/6 | G4/6 G4/6 A4/6 B4/6 | G4/12 F#4/6 D4/6 |
G4/6 G4/6 A4/6 B4/6 | C5/6 B4/6 A4/6 G4/6 | F#4/6 D4/6 E4/6 F#4/6 | G4/12 G4/12 |
E4/9 F#4/3 E4/6 D4/6 | E4/6 F#4/6 G4/12 | D4/9 E4/3 D4/6 C4/6 | B3/12 D4/12 |
E4/9 F#4/3 E4/6 D4/6 | E4/6 F#4/6 G4/6 E4/6 | D4/6 G4/6 F#4/6 A4/6 | G4/12 G4/12 |
[A.counter]
B3/24 | B3/12 A3/12 | B3/24 | B3/12 A3/12 |
B3/24 | E4/12 C4/12 | A3/12 C4/12 | B3/12 B3/12 |
C4/24 | C4/12 B3/12 | B3/12 A3/12 | G3/12 B3/12 |
C4/24 | C4/12 B3/12 | A3/12 C4/12 | B3/12 B3/12 |
[A.bass]
G2/12 D3/12 | G2/12 D3/12 | G2/12 D3/12 | G2/12 D3/12 |
G2/12 B2/12 | C3/12 E3/12 | D3/12 D2/12 | G2/12 D3/12 |
C3/12 G2/12 | C3/12 G2/12 | G2/12 D3/12 | G2/12 D3/12 |
C3/12 G2/12 | C3/12 E3/12 | D3/12 D2/12 | G2/12 G2/12 |
[A.chords]
G/24 | G/12 D/12 | G/24 | G/12 D/12 |
G/24 | C/24 | D7/24 | G/24 |
C/24 | C/12 G/12 | G/12 D7/12 | G/24 |
C/24 | C/12 G/12 | D7/24 | G/24 |
`,
    // ロッシーニ「ウィリアム・テル」序曲 終曲の主題
    tell: `
key: E
meter: 24
bpm: 138

[A.lead]
B4/6 B4/3 B4/3 B4/6 B4/3 B4/3 | B4/6 B4/3 B4/3 E5/6 F#5/6 | G#5/6 B4/3 B4/3 B4/6 B4/3 B4/3 | E5/6 G#5/3 G#5/3 F#5/6 D#5/6 |
B4/6 B4/3 B4/3 B4/6 B4/3 B4/3 | B4/6 B4/3 B4/3 E5/6 F#5/6 | G#5/6 E5/3 G#5/3 B5/12 | A5/3 G#5/3 F#5/3 E5/3 G#5/6 E5/6 |
[A.bass]
E2/6 r/6 B2/6 r/6 | E2/6 r/6 B2/6 r/6 | E2/6 r/6 B2/6 r/6 | B2/6 r/6 F#2/6 r/6 |
E2/6 r/6 B2/6 r/6 | E2/6 r/6 B2/6 r/6 | E2/6 r/6 G#2/6 r/6 | B2/6 r/6 E2/6 r/6 |
[A.chords]
E/24 | E/24 | E/24 | E/12 B7/12 |
E/24 | E/24 | E/24 | B7/12 E/12 |
`,
    // エルガー「威風堂々」第1番 中間部の旋律(ハ長調に移調)
    pomp: `
key: C
meter: 48
bpm: 80

[A.lead]
C5/24 B4/12 C5/12 | D5/24 A4/24 | G4/48 | F4/24 E4/12 F4/12 |
G4/24 C4/24 | D4/48 | E4/24 F#4/12 G4/12 | A4/24 D4/24 |
G4/48 | C5/24 B4/12 C5/12 | D5/24 A4/24 | G4/48 |
C5/24 D5/12 E5/12 | E5/24 A4/24 | D5/24 B4/24 | C5/48 |
[A.counter]
E4/48 | F4/48 | E4/24 D4/24 | C4/48 |
E4/48 | A3/24 B3/24 | C4/48 | C4/48 |
B3/48 | E4/48 | F4/48 | E4/48 |
G4/48 | C5/24 F4/24 | F4/48 | E4/48 |
[A.bass]
C3/24 E3/24 | F3/24 F#3/24 | G3/24 E3/24 | D3/24 A2/24 |
E3/24 A2/24 | F3/24 G3/24 | C3/24 A2/24 | D3/24 D2/24 |
G2/24 G3/24 | C3/24 E3/24 | F3/24 F#3/24 | G3/24 E3/24 |
E3/24 C3/24 | A2/24 D3/24 | G2/24 G3/24 | C3/48 |
[A.chords]
C/48 | Dm/24 D7/24 | C/24 Em/24 | Dm/48 |
C/24 Am/24 | Dm/24 G7/24 | C/24 Am/24 | D7/48 |
G/48 | C/48 | Dm/24 D7/24 | C/48 |
C/48 | Am/24 Dm/24 | G7/48 | C/48 |
`,
    win: `
key: C
meter: 48
bpm: 92

[W.lead]
C5/24 D5/12 E5/12 | E5/24 A4/24 | D5/24 B4/24 | [C5 E5 G5 C6]/48 |
[W.bass]
E3/24 C3/24 | A2/24 D3/24 | G2/24 G3/24 | C3/48 |
[W.chords]
C/48 | Am/24 Dm/24 | G7/48 | C/48 |
`,
  },
  plan: {
    // 朝の車庫と通り: 木管だけで静かに始め、街が起きて弦と小太鼓
    asa: { score: 'camp', loop: 1, form: [
      { s: 'A', bars: 8, lead: [['clarinet', 12, 0.75]], bass: [['pizz', 0, 0.6]] },
      { s: 'A', from: 8, lead: [['flute', 12, 0.7]], counter: [['bassoon', -12, 0.4]], bass: [['pizz', 0, 0.75]], grid: [['glock', ',.......', 0.25]] },
      { s: 'A', lead: [['violins', 12, 0.7]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['pizz', '.x.x.x.x', 0.35], ['triangle', '....x...', 0.35]] },
    ] },
    // 工事現場: 低い管と打つ音
    genba: { score: 'camp', speed: 1.14, form: [
      { s: 'A', lead: [['bassoon', -12, 0.85], ['clarinet', 0, 0.4]], bass: [['pizz', 0, 0.8]], grid: [['wood', 'x..x..x.', 0.5]] },
      { s: 'A', lead: [['trumpet', 12, 0.55]], counter: [['trombone', -12, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['snare', '..x...x.', 0.4], ['wood', 'x...x...', 0.4]] },
    ] },
    // 昼の広場: 鉄琴とハープ
    hiru: { score: 'camp', speed: 1.04, form: [
      { s: 'A', lead: [['glock', 24, 0.5], ['oboe', 12, 0.55]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.45]] },
      { s: 'A', lead: [['violins', 12, 0.75], ['flute', 24, 0.25]], counter: [['horn', 0, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.4], ['tambourine', '..x...x.', 0.3]] },
    ] },
    // はしご車の出動
    shobo: { score: 'tell', loop: 0, form: [
      { s: 'A', lead: [['trumpet', 0, 0.7]], bass: [['pizz', 0, 0.8]], grid: [['snare', 'x.,,x.,,', 0.4]] },
      { s: 'A', lead: [['violins', 0, 0.85]], bass: [['cellos', 0, 0.75]], grid: [['snare', 'x.,,x.,,', 0.5], ['horn', '..x...x.', 0.4]] },
      { s: 'A', lead: [['clarinet', 0, 0.6], ['flute', 12, 0.45]], bass: [['pizz', 0, 0.7]], grid: [['triangle', 'x...x...', 0.4]] },
      { s: 'A', lead: [['trumpet', 0, 0.65], ['violins', 0, 0.7]], bass: [['cellos', 0, 0.8], ['trombone', 0, 0.4]], grid: [['snare', 'x.,,x.,,', 0.55], ['cymbal', 'x.......', 0.3]] },
      { s: 'A', lead: [['flute', 12, 0.45], ['oboe', 0, 0.45]], bass: [['pizz', 0, 0.55]] },
      { s: 'A', lead: [['violins', 0, 0.85], ['trumpet', 0, 0.55]], bass: [['cellos', 0, 0.8]], grid: [['snare', 'x.,,x.,,', 0.5], ['timpani', 'x...x...', 0.4]] },
    ] },
    // 夕方の空港: 弱く、ゆったり
    yu: { score: 'pomp', speed: 0.9, vol: 0.85, form: [
      { s: 'A', lead: [['horn', 0, 0.75]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1...5...', 0.4]] },
      { s: 'A', lead: [['clarinet', 0, 0.7]], counter: [['cellos', -12, 0.45]], bass: [['pizz', 0, 0.6]], grid: [['celesta', '....3...', 0.35]] },
    ] },
    // 夜の空: 弦が歌い、二回目は全部の楽器
    yoru: { score: 'pomp', form: [
      { s: 'A', lead: [['violins', 0, 0.85]], counter: [['horn', 0, 0.5]], bass: [['cellos', 0, 0.75]], grid: [['harp', '1.3.5.3.', 0.45]] },
      { s: 'A', lead: [['violins', 12, 0.7], ['trumpet', 0, 0.6]], counter: [['horn', 0, 0.55], ['trombone', -12, 0.35]], bass: [['cellos', 0, 0.85]], grid: [['timpani', 'x...x...', 0.45], ['glock', '....x...', 0.35], ['cymbal', 'x.......', 0.25]] },
    ] },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'W', lead: [['violins', 0, 0.85], ['trumpet', 0, 0.6], ['glock', 12, 0.4]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'x...x...', 0.5], ['cymbal', 'x.......', 0.4]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'asa';
    if (ball.vy < -6) return null;
    if (ball.y > 16.6 || (ball.y > 15.5 && ball.z > -17)) return 'yoru';
    if (ball.y > 11.4 && ball.x < 1.5) return 'yu';
    if (ball.y > 8.6 && ball.z < -13) return 'shobo';
    if (ball.z < -4.5) return 'hiru';
    return ball.z > 13 && ball.y < 3 ? 'asa' : 'genba';
  },
  sounds: {
    'ride:truck': (s, t, v) => { s.tone(150, t, 0.09, v * 0.2, 'square'); s.tone(150, t + 0.14, 0.14, v * 0.2, 'square'); },
    'ride:tram': (s, t, v) => { s.voice('glass', 1320, t, 0.3, v * 0.35); s.voice('glass', 1320, t + 0.22, 0.4, v * 0.35); },
    'ride:crane': (s, t, v) => { s.tone(120, t, 0.8, v * 0.1, 'sawtooth', 210); },
    'ride:ladder': (s, t, v) => { for (let i = 0; i < 4; i++) s.tone(i % 2 ? 640 : 860, t + i * 0.3, 0.26, v * 0.09, 'triangle'); },
    'ride:lift': (s, t, v) => { s.tone(330, t, 0.6, v * 0.09, 'sine', 660); },
    'ride:plane': (s, t, v) => { s.tone(70, t, 1.6, v * 0.14, 'sawtooth', 140); s.burst(t, 1.6, v * 0.12, 500); },
    ding: (s, t, v) => s.voice('harp', 784, t, 0.5, v * 0.3),
    'bump:fountain': (s, t, v) => { s.burst(t, 0.4, v * 0.3, 2400); s.voice('glass', 988, t, 0.4, v * 0.3); },
    'bump:case': (s, t, v) => s.voice('pluck', 196, t, 0.2, v * 0.5),
  },
  world: { air: ['wind', 'birds'], space: 0.2 },
};
