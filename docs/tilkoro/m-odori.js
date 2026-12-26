// 貼り紙の夜のおどりの曲。フランス民謡「月の光に」と、ビゼー(1838-1875)「カルメン」の前奏曲と闘牛士の歌。
// 旋律は記憶で書いた(記憶・未照合)。編曲は自作
const lune = `
key: C
meter: 48
bpm: 88

[A.lead]
C5/12 C5/12 C5/12 D5/12 | E5/24 D5/24 | C5/12 E5/12 D5/12 D5/12 | C5/36 r/12 |
C5/12 C5/12 C5/12 D5/12 | E5/24 D5/24 | C5/12 E5/12 D5/12 D5/12 | C5/36 r/12 |
[A.counter]
E4/48 | G4/24 F4/24 | E4/24 F4/24 | E4/48 |
G4/48 | G4/24 G4/24 | A4/24 B4/24 | G4/48 |
[A.bass]
C3/24 G3/24 | C3/24 G2/24 | A2/24 G2/24 | C3/48 |
A2/24 E3/24 | C3/24 G2/24 | F2/24 G2/24 | C3/48 |
[A.chords]
C/48 | C/24 G/24 | Am/24 G/24 | C/48 |
Am/48 | C/24 G/24 | F/24 G/24 | C/48 |

[B.lead]
D5/12 D5/12 D5/12 D5/12 | A4/24 A4/24 | D5/12 C5/12 B4/12 A4/12 | G4/36 r/12 |
C5/12 C5/12 C5/12 D5/12 | E5/24 D5/24 | C5/12 E5/12 D5/12 D5/12 | C5/36 r/12 |
[B.counter]
F4/48 | E4/48 | F4/24 D4/24 | D4/48 |
E4/48 | G4/24 F4/24 | E4/24 F4/24 | E4/48 |
[B.bass]
D3/24 A2/24 | A2/24 E3/24 | D3/24 D2/24 | G2/48 |
C3/24 G3/24 | C3/24 G2/24 | A2/24 G2/24 | C3/48 |
[B.chords]
Dm/48 | Am/48 | D7/48 | G/48 |
C/48 | C/24 G/24 | Am/24 G/24 | C/48 |
`;
const parade = `
key: A
meter: 24
bpm: 108

[A.lead]
A5/9 B5/3 A5/6 G#5/6 | F#5/12 F#5/12 | F#5/9 G#5/3 F#5/6 E5/6 | E5/12 E5/12 |
D5/9 E5/3 D5/6 C#5/6 | B4/6 E5/6 A5/12 | G#5/6 F#5/6 E5/6 D#5/6 | E5/24 |
A5/9 B5/3 A5/6 G#5/6 | F#5/12 F#5/12 | B5/9 C#6/3 B5/6 A5/6 | G#5/12 G#5/12 |
C#6/12 B5/6 A5/6 | F#5/12 D5/12 | E5/12 G#5/12 | A5/18 r/6 |
[A.counter]
C#5/24 | D5/24 | D5/24 | C#5/24 |
A4/24 | G#4/12 C#5/12 | B4/24 | B4/24 |
C#5/24 | D5/24 | D#5/24 | E5/24 |
E5/24 | D5/24 | B4/12 D5/12 | C#5/24 |
[A.bass]
A2/12 E3/12 | D3/12 A2/12 | B2/12 D3/12 | A2/12 E3/12 |
B2/12 E3/12 | E3/12 A2/12 | B2/12 F#2/12 | E2/12 B2/12 |
A2/12 E3/12 | D3/12 A2/12 | B2/12 F#3/12 | E3/12 E2/12 |
A2/12 E3/12 | D3/12 D2/12 | E2/12 E2/12 | A2/18 r/6 |
[A.chords]
A/24 | D/24 | Bm/24 | A/24 |
Bm/24 | E/12 A/12 | B7/24 | E/24 |
A/24 | D/24 | B7/24 | E/24 |
A/24 | D/24 | E7/24 | A/24 |
`;
const toast = `
key: F
meter: 48
bpm: 104

[A.lead]
C5/18 D5/6 C5/12 A4/12 | A4/24 A4/12 r/12 | A4/9 G4/3 A4/12 A#4/12 A4/12 | A#4/36 r/12 |
G4/18 C5/6 A4/24 | F4/12 r/12 D4/12 G4/12 | C4/36 r/12 | G4/12 A4/12 A#4/12 B4/12 |
C5/18 D5/6 C5/12 A4/12 | A4/24 A4/12 r/12 | A4/9 G4/3 A4/12 A#4/12 A4/12 | D5/36 r/12 |
C5/12 A#4/12 A4/12 G4/12 | A4/24 D5/24 | C5/18 E4/6 G4/24 | F4/36 r/12 |
[A.bass]
F2/12 C3/12 F2/12 C3/12 | F2/12 C3/12 F2/12 C3/12 | F2/12 C3/12 D3/12 C3/12 | C3/12 G2/12 E2/12 C2/12 |
C3/12 G2/12 F2/12 C3/12 | D3/12 A2/12 G2/12 D3/12 | C3/12 G2/12 C3/12 r/12 | E2/12 F2/12 G2/12 G2/12 |
F2/12 C3/12 F2/12 C3/12 | F2/12 C3/12 F2/12 C3/12 | F2/12 C3/12 F2/12 C3/12 | A#2/12 F2/12 A#2/12 D3/12 |
C3/12 C2/12 D2/12 E2/12 | F2/24 A#2/24 | C3/24 C2/24 | F2/36 r/12 |
[A.chords]
F/48 | F/48 | F/48 | C7/48 |
C/24 F/24 | Dm/24 Gm/24 | C/48 | C7/48 |
F/48 | F/48 | F/48 | Bb/48 |
C7/48 | F/24 Bb/24 | C7/48 | F/48 |
`;
export default {
  score: {
    night: lune, print: lune, coach: lune, parade, toast,
    win: `
key: A
meter: 48
bpm: 112

[A.lead]
A5/9 B5/3 A5/12 E5/12 A5/12 | C#6/24 A5/24 | [C#5 E5 A5]/48 |
[A.bass]
A2/12 E3/12 A2/12 E3/12 | E3/24 A2/24 | A2/48 |
[A.chords]
A/48 | A/48 | A/48 |
`,
  },
  plan: {
    // 雨の街角: 木管ひと節にピチカート。休みを多く
    night: {
      score: 'night', vol: 1.2,
      form: [
        { s: 'A', lead: [['clarinet', -12, 0.8]], bass: [['pizz', 0, 0.7]] },
        { s: 'B', lead: [['flute', 0, 0.7]], counter: [['cellos', -12, 0.3]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.35]] },
        { s: 'A', lead: [['oboe', 0, 0.6]], counter: [['cellos', -12, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['celesta', '....5...', 0.35, 12]] },
      ],
    },
    // 印刷所: 版が重なるように楽器が 1 つずつ増える。刷りの拍は太鼓
    print: {
      score: 'print', speed: 1.18,
      form: [
        { s: 'A', lead: [['bassoon', -12, 0.8]], bass: [['pizz', 0, 0.8]], grid: [['wood', 'x...,...', 0.5]] },
        { s: 'B', lead: [['clarinet', 0, 0.8]], counter: [['bassoon', -12, 0.4]], bass: [['cellos', 0, 0.6, 's']], grid: [['wood', 'x...,.,.', 0.5], ['triangle', '......x.', 0.4]] },
        { s: 'A', lead: [['violins', 0, 0.75, 's'], ['flute', 12, 0.35]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.7, 's']], grid: [['snare', '..,...,.', 0.45], ['timpani', 'x.......', 0.4]] },
      ],
    },
    // 裾の波: 前奏曲の行進を全合奏で
    parade: {
      form: [
        { s: 'A', lead: [['violins', 0, 0.85], ['trumpet', -12, 0.5]], bass: [['cellos', 0, 0.8], ['timpani', 0, 0.35]], grid: [['cymbal', 'x.......|........', 0.35], ['snare', ',.x,', 0.4], ['horn', '.,.,', 0.3]] },
        { s: 'A', lead: [['flute', 0, 0.6], ['oboe', 0, 0.5]], counter: [['violins', 0, 0.45]], bass: [['pizz', 0, 0.8]], grid: [['triangle', 'x...', 0.4], ['harp', '1353', 0.35]] },
        { s: 'A', lead: [['trumpet', -12, 0.75], ['violins', 0, 0.6]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.8]], grid: [['snare', 'x,x,', 0.45], ['tambourine', '.x.x', 0.35]] },
      ],
    },
    // コントラバスの首と譜面: 闘牛士の歌を低い楽器で
    toast: {
      form: [
        { s: 'A', lead: [['cellos', -12, 0.9]], bass: [['pizz', 0, 0.8]], grid: [['harp', '..3...5.', 0.35]] },
        { s: 'A', lead: [['horn', -12, 0.75], ['clarinet', 0, 0.4]], bass: [['cellos', 0, 0.55, 's']], grid: [['tambourine', '..x...x.', 0.35], ['violins', '.,.,.,.,', 0.25]] },
      ],
    },
    // 曲馬の輪: 同じ行進を速く、蹄の拍を足す
    circus: {
      score: 'parade', speed: 1.12,
      form: [
        { s: 'A', lead: [['trumpet', -12, 0.7], ['glock', 12, 0.3]], bass: [['trombone', 0, 0.45, 's']], grid: [['wood', 'x,x.x,x.', 0.55], ['snare', '..x.', 0.4]] },
        { s: 'A', lead: [['violins', 0, 0.8], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.75, 's']], grid: [['wood', 'x,x.x,x.', 0.5], ['cymbal', 'x.......|........', 0.3]] },
      ],
    },
    // 夜明け前の馬車: 遅く、鈴と箱の音。余白を残す
    coach: {
      score: 'coach', speed: 0.9, vol: 0.9,
      form: [
        { s: 'B', lead: [['box', 12, 0.7]], counter: [['cellos', -12, 0.35]], grid: [['sleigh', 'x...,...', 0.3]] },
        { s: 'A', lead: [['horn', -12, 0.6]], counter: [['clarinet', -12, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['sleigh', 'x...,...', 0.3], ['harp', '1.3.5.3.', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.65], ['celesta', 12, 0.35]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['triangle', 'x.......', 0.35]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['trumpet', -12, 0.7], ['glock', 12, 0.5], ['violins', 0, 0.7]], bass: [['cellos', 0, 0.8]], grid: [['cymbal', 'x.......', 0.35], ['timpani', 'x...x...', 0.4]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'night';
    if (ball.vy < -6) return null;
    const { x, z } = ball;
    if (z > 57) return 'coach';
    if (x > 54) return 'circus';
    if (x >= 40 && z >= 38) return 'toast';
    if (z > 23 || (x >= 23 && z > 14.5)) return 'parade';
    if (x >= 12) return 'print';
    return 'night';
  },
  sounds: {
    // 版を刷る重い音と、朝の鐘
    strike: (s, t) => { s.burst(t, 0.18, 0.45, 500); s.tone(110, t, 0.2, 0.35, 'sine', 60); },
    goal: (s, t) => [880, 1109, 1319, 1760].forEach((f, i) => s.voice('glass', f, t + i * 0.13, 1.4, 0.8)),
  },
  world: { air: ['rain'], space: 0.3 },
};
