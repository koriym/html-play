// ジャックと豆の木の組曲。シューベルト「子守歌」D.498、グリーグ「山の魔王の宮殿にて」、ヘンデル「サラバンド」HWV437の主題、ほかは自作
const step = 'x.......';
export default {
  score: {
    // 農家と雲の上: シューベルト「子守歌」D.498
    lullaby: `
key: G
meter: 48
bpm: 66

[A.lead]
B5/12 B5/12 D6/24 | A5/18 A5/6 B5/12 C6/12 | B5/6 B5/6 A5/6 G5/6 F#5/6 G5/6 A5/6 D5/6 |
B5/12 B5/12 D6/24 | A5/18 A5/6 B5/12 C6/12 | B5/6 A5/6 G5/6 A5/6 G5/24 |
[A.counter]
D5/24 G5/24 | F#5/24 A5/24 | G5/24 D5/24 |
D5/24 G5/24 | F#5/24 A5/24 | G5/12 C5/12 B4/24 |
[A.bass]
G2/24 D3/24 | D3/24 A2/24 | G2/24 D3/24 |
G2/24 D3/24 | D3/24 F#3/24 | D3/24 G2/24 |
[A.chords]
G/48 | D7/48 | G/24 D/24 |
G/48 | D7/48 | D7/24 G/24 |

[B.lead]
B5/6 C6/6 B5/12 D6/18 E6/6 | A5/18 G#5/3 A5/3 B5/6 A5/6 C6/12 | B5/6 C6/6 A5/6 B5/6 G5/6 F#5/6 A5/6 D5/6 |
B5/12 C6/6 B5/6 E6/12 D6/12 | A5/12 F#5/6 A5/6 B5/6 D6/6 C6/12 | B5/6 D6/6 C6/6 A5/6 G5/24 |
[B.counter]
G5/48 | F#5/48 | G5/24 F#5/24 |
G5/48 | F#5/24 A5/24 | G5/12 F#5/12 D5/24 |
[B.bass]
G2/12 D3/12 B3/12 D3/12 | D3/12 A3/12 C4/12 A3/12 | G2/12 D3/12 D3/12 A3/12 |
E3/12 B3/12 G3/12 B3/12 | D3/12 A3/12 F#3/12 A3/12 | D3/24 G2/24 |
[B.chords]
G/48 | D7/48 | G/24 D/24 |
Em/48 | D7/48 | D7/24 G/24 |
`,
    // つるを登る: 自作。上へ上へ
    vine: `
key: G
meter: 36
bpm8: 176

[A.lead]
D5/6 G5/6 B5/6 A5/12 G5/6 | E5/6 A5/6 C6/6 B5/12 A5/6 | G5/6 B5/6 D6/6 C6/6 B5/6 A5/6 | B5/18 r/6 D5/12 |
E5/6 G5/6 C6/6 B5/12 G5/6 | F#5/6 A5/6 D6/6 C6/12 A5/6 | B5/6 D6/6 G6/6 F#6/6 E6/6 F#6/6 | G6/36 |
[A.counter]
B4/36 | C5/36 | D5/36 | G4/18 B4/18 |
G4/36 | A4/36 | B4/18 D5/18 | D5/36 |
[A.bass]
G2/18 D3/18 | A2/18 E3/18 | B2/18 F#3/18 | G2/18 D3/18 |
C3/18 G2/18 | D3/18 A2/18 | E3/18 C3/18 | G2/18 D3/18 |
[A.chords]
G/36 | Am/36 | Bm7/36 | G/36 |
C/36 | D7/36 | Em/18 C/18 | G/36 |

[B.lead]
B4/12 E5/6 G5/12 F#5/6 | E5/6 F#5/6 G5/6 B5/18 | C5/12 E5/6 A5/12 G5/6 | F#5/36 |
G5/12 B5/6 E6/12 D6/6 | C6/6 B5/6 A5/6 G5/18 | A5/6 B5/6 C6/6 D6/6 E6/6 F#6/6 | D6/36 |
[B.bass]
E2/18 B2/18 | E2/18 B2/18 | A2/18 E3/18 | D3/18 A2/18 |
E3/18 B2/18 | C3/18 G2/18 | A2/18 C3/18 | D3/18 D2/18 |
[B.chords]
Em/36 | Em/36 | Am/36 | D/36 |
Em/36 | C/36 | Am7/36 | D7/36 |
`,
    // 巨人の食卓: 「山の魔王の宮殿にて」
    king: `
key: Bm
meter: 48
bpm: 112

[A.lead]
B2/6 C#3/6 D3/6 E3/6 F#3/6 D3/6 F#3/12 | F3/6 C#3/6 F3/12 E3/6 C3/6 E3/12 | B2/6 C#3/6 D3/6 E3/6 F#3/6 D3/6 F#3/6 B3/6 | A3/6 F#3/6 D3/6 F#3/6 A3/24 |
B2/6 C#3/6 D3/6 E3/6 F#3/6 D3/6 F#3/12 | F3/6 C#3/6 F3/12 E3/6 C3/6 E3/12 | B2/6 C#3/6 D3/6 E3/6 F#3/6 D3/6 F#3/6 B3/6 | A3/6 F#3/6 D3/6 F#3/6 A3/24 |
[A.bass]
B1/12 F#2/12 B1/12 F#2/12 | C#2/12 G#2/12 C2/12 G2/12 | B1/12 F#2/12 B1/12 F#2/12 | D2/12 A2/12 D2/12 A2/12 |
B1/12 F#2/12 B1/12 F#2/12 | C#2/12 G#2/12 C2/12 G2/12 | B1/12 F#2/12 B1/12 F#2/12 | D2/12 A2/12 D2/24 |
[A.chords]
Bm/48 | C#/24 C/24 | Bm/48 | D/48 |
Bm/48 | C#/24 C/24 | Bm/48 | D/48 |

[B.lead]
F#3/6 G#3/6 A#3/6 B3/6 C#4/6 A#3/6 C#4/12 | D4/6 A#3/6 D4/12 C#4/6 A#3/6 C#4/12 | F#3/6 G#3/6 A#3/6 B3/6 C#4/6 A#3/6 C#4/6 F#4/6 | E4/6 C#4/6 A#3/6 C#4/6 E4/24 |
B2/6 C#3/6 D3/6 E3/6 F#3/6 D3/6 F#3/12 | F3/6 C#3/6 F3/12 E3/6 C3/6 E3/12 | B2/6 C#3/6 D3/6 E3/6 F#3/6 E3/6 D3/6 C#3/6 | B2/12 F#3/12 B2/24 |
[B.bass]
F#2/12 C#3/12 F#2/12 C#3/12 | D2/12 A#2/12 F#2/12 C#3/12 | F#2/12 C#3/12 F#2/12 C#3/12 | F#2/12 C#3/12 F#2/24 |
B1/12 F#2/12 B1/12 F#2/12 | C#2/12 G#2/12 C2/12 G2/12 | B1/12 F#2/12 F#2/12 F#2/12 | B1/12 F#2/12 B1/24 |
[B.chords]
F#/48 | A#/24 F#/24 | F#/48 | F#7/48 |
Bm/48 | C#/24 C/24 | Bm/24 F#7/24 | Bm/48 |
`,
    // 竪琴と金の卵: ヘンデル「サラバンド」HWV437。3/2
    sarabande: `
key: Dm
meter: 72
bpm: 108

[A.lead]
D5/24 D5/36 D5/12 | C#5/24 C#5/36 C#5/12 | D5/24 D5/36 D5/12 | E5/24 E5/36 E5/12 |
F5/24 F5/36 F5/12 | G5/24 G5/36 G5/12 | F5/24 E5/24 D5/24 | C#5/72 |
[A.counter]
F4/24 F4/48 | E4/24 E4/48 | F4/24 F4/48 | G4/24 G4/48 |
A4/24 A4/48 | C5/24 C5/48 | A4/24 Bb4/48 | A4/24 G4/24 E4/24 |
[A.bass]
D3/24 D3/48 | A2/24 A2/48 | D3/24 D3/48 | C3/24 C3/48 |
F3/24 F3/48 | E3/24 C3/48 | D3/24 G2/48 | A2/24 A2/48 |
[A.chords]
Dm/72 | A/72 | Dm/72 | C/72 |
F/72 | C/72 | Dm/24 Gm/48 | A/72 |

[B.lead]
D5/12 F5/12 A5/12 F5/12 D5/12 F5/12 | E5/12 C#5/12 E5/12 A5/12 E5/12 C#5/12 | F5/12 D5/12 F5/12 A5/12 F5/12 D5/12 | G5/12 E5/12 C5/12 E5/12 G5/12 E5/12 |
A5/12 F5/12 C5/12 F5/12 A5/12 F5/12 | Bb5/12 G5/12 E5/12 G5/12 C6/12 G5/12 | A5/12 F5/12 D5/12 G5/12 Bb5/12 G5/12 | A5/24 E5/12 C#5/12 A4/24 |
[B.counter]
A4/72 | A4/72 | A4/72 | G4/72 |
A4/72 | C5/72 | A4/24 D5/48 | C#5/72 |
[B.bass]
D3/24 A3/48 | A2/24 E3/48 | D3/24 A3/48 | C3/24 G3/48 |
F3/24 C3/48 | C3/24 G3/48 | D3/24 G3/48 | A2/24 E3/24 A2/24 |
[B.chords]
Dm/72 | A/72 | Dm/72 | C/72 |
F/72 | C/72 | Dm/24 Gm/48 | A/72 |

[C.lead]
F5/24 F5/36 E5/12 | E5/24 E5/36 D5/12 | F5/24 F5/36 G5/12 | G5/24 G5/36 F5/12 |
A5/24 A5/36 G5/12 | E5/24 G5/36 Bb5/12 | A5/24 Bb5/24 G5/24 | A5/24 G5/24 E5/24 |
[C.counter]
A4/24 D5/48 | C#5/24 A4/48 | D5/24 A4/48 | E5/24 C5/48 |
C5/24 F5/48 | C5/24 E5/48 | F5/24 D5/48 | E5/24 C#5/48 |
[C.bass]
D3/12 E3/12 F3/12 E3/12 D3/12 F3/12 | E3/12 D3/12 C#3/12 B2/12 A2/12 C#3/12 | D3/12 E3/12 F3/12 G3/12 A3/12 F3/12 | C3/12 D3/12 E3/12 F3/12 G3/12 E3/12 |
F3/12 E3/12 D3/12 E3/12 F3/12 A3/12 | G3/12 F3/12 E3/12 D3/12 C3/12 E3/12 | D3/12 F3/12 G2/12 A2/12 Bb2/12 G2/12 | A2/24 A2/24 A2/24 |
[C.chords]
Dm/72 | A/72 | Dm/72 | C/72 |
F/72 | C/72 | Dm/24 Gm/48 | A7/72 |
`,
    // さやの滑り台: 自作の早駆け
    slide: `
key: D
meter: 48
bpm: 144

[A.lead]
D6/6 C#6/6 B5/6 A5/6 B5/12 F#5/12 | G5/6 A5/6 B5/6 C#6/6 D6/24 | E6/6 D6/6 C#6/6 B5/6 C#6/12 A5/12 | F#5/6 G5/6 A5/6 B5/6 A5/24 |
D6/6 C#6/6 B5/6 A5/6 B5/12 F#5/12 | G5/6 B5/6 D6/6 G6/6 F#6/24 | E6/12 C#6/12 A5/6 B5/6 C#6/12 | D6/36 r/12 |
[A.bass]
D3/12 A2/12 B2/12 F#2/12 | G2/12 D3/12 G2/12 D3/12 | A2/12 E3/12 A2/12 E3/12 | D3/12 A2/12 D3/12 A2/12 |
D3/12 A2/12 B2/12 F#2/12 | G2/12 D3/12 D3/12 A2/12 | A2/12 E3/12 A2/12 A2/12 | D3/12 A2/12 D3/24 |
[A.chords]
D/24 Bm/24 | G/48 | A/48 | D/48 |
D/24 Bm/24 | G/24 D/24 | A7/48 | D/48 |

[B.lead]
F#5/12 B5/12 D6/12 B5/12 | E5/12 A5/12 C#6/24 | D5/12 G5/12 B5/12 G5/12 | C#5/12 E5/12 A5/24 |
B5/6 C#6/6 D6/6 B5/6 G5/12 B5/12 | A5/6 B5/6 C#6/6 A5/6 F#5/12 A5/12 | G5/12 B5/12 E6/12 D6/12 | C#6/12 A5/12 E6/24 |
[B.bass]
B2/12 F#2/12 B2/12 F#2/12 | A2/12 E3/12 A2/12 E3/12 | G2/12 D3/12 G2/12 D3/12 | A2/12 E3/12 A2/12 E3/12 |
G2/12 D3/12 G2/12 D3/12 | F#2/12 C#3/12 F#2/12 C#3/12 | E2/12 B2/12 E2/12 B2/12 | A2/12 E3/12 A2/12 C#3/12 |
[B.chords]
Bm/48 | A/48 | G/48 | A/48 |
G/48 | F#m/48 | Em7/48 | A7/48 |
`,
    win: `
key: E
meter: 36
bpm8: 168

[A.lead]
B4/6 E5/6 G#5/6 B5/6 E6/12 | C#6/6 A5/6 C#6/6 E6/18 | B5/6 G#5/6 F#5/6 E5/6 G#5/6 B5/6 | [G#5 B5 E6]/36 |
[A.bass]
E3/36 | A2/36 | E3/18 B2/18 | E2/36 |
[A.chords]
E/36 | A/36 | E/18 B7/18 | E/36 |
`,
    over: `
key: Am
meter: 36
bpm8: 108

[A.lead]
E5/12 D5/6 C5/12 B4/6 | A4/12 F4/6 E4/18 | D4/12 E4/6 F4/12 D4/6 | E4/36 |
[A.bass]
A2/36 | D3/18 E3/18 | D3/36 | A2/36 |
[A.chords]
Am/36 | Dm/18 E/18 | Dm/36 | Am/36 |
`,
  },
  plan: {
    menu: { score: 'sarabande', vol: 1.45, loop: 1, form: [
      { s: 'A', lead: [['lute', 0, 0.85]], bass: [['pizz', 0, 0.55]], grid: [['harp', '135', 0.3]] },
      { s: 'B', lead: [['lute', 0, 0.85]], counter: [['violins', 0, 0.25]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135531', 0.25]] },
      { s: 'C', lead: [['flute', 0, 0.65]], counter: [['clarinet', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['lute', '135', 0.3]] },
    ] },
    farm: { score: 'lullaby', vol: 1.45, form: [
      { s: 'A', lead: [['flute', 0, 0.8]], bass: [['cellos', 0, 0.35]], grid: [['harp', '13531353', 0.3]] },
      { s: 'B', lead: [['oboe', -12, 0.7]], counter: [['clarinet', -12, 0.4]], bass: [['pizz', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.28]] },
      { s: 'A', lead: [['clarinet', -12, 0.7], ['celesta', 0, 0.25]], counter: [['bassoon', -24, 0.45]], bass: [['cellos', 0, 0.45]], grid: [['pizz', 'x.x.x.x.', 0.22], ['triangle', 'x.......', 0.25]] },
      { s: 'B', lead: [['violins', 0, 0.6], ['flute', 0, 0.3]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123456', 0.3]] },
    ] },
    vine: { vol: 1.45, form: [
      { s: 'A', lead: [['flute', 0, 0.65], ['pizz', -12, 0.5]], bass: [['bassoon', 0, 0.55, 's']], grid: [['lute', '135135', 0.3]] },
      { s: 'B', lead: [['clarinet', -12, 0.75]], bass: [['pizz', 0, 0.7]], grid: [['harp', '135135', 0.3], ['tambourine', 'x,,x,,', 0.35]] },
      { s: 'A', lead: [['violins', 0, 0.7], ['glock', 0, 0.2]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['lute', '135135', 0.3], ['triangle', 'x..x..', 0.3]] },
      { s: 'B', lead: [['oboe', -12, 0.6], ['flute', 0, 0.3]], bass: [['bassoon', 0, 0.6, 's']], grid: [['pizz', '.x..x.', 0.4], ['harp', '135135', 0.3]] },
    ] },
    cloud: { score: 'lullaby', vol: 1.3, loop: 1, fresh: true, form: [
      { s: 'A', lead: [['violins', 0, 0.95], ['flute', 0, 0.3]], counter: [['horn', -12, 0.65]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345654', 0.45], ['cymbal', 'x.......|........|........|........|........|........', 0.35], ['timpani', 'o...,...', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.9], ['trumpet', -12, 0.35]], counter: [['horn', -12, 0.6]], bass: [['cellos', 0, 0.7]], grid: [['harp', '13531353', 0.35], ['glock', 'x...x...', 0.2, 12], ['timpani', 'o.......', 0.35]] },
      { s: 'A', lead: [['flute', 0, 0.6], ['celesta', 0, 0.45]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.4]] },
      { s: 'B', lead: [['oboe', -12, 0.6], ['violins', -12, 0.5]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.6]], grid: [['lute', '1.3.5.3.', 0.35], ['triangle', 'x.......', 0.3]] },
    ] },
    giant: { score: 'king', vol: 1.45, form: [
      { s: 'A', slow: 1.14, lead: [['bassoon', 0, 0.85, 's']], bass: [['pizz', 0, 0.7]], grid: [['giant', step, 0.55]] },
      { s: 'A', slow: 1.06, lead: [['clarinet', 12, 0.6, 's'], ['bassoon', 0, 0.55, 's']], bass: [['pizz', 0, 0.8]], grid: [['giant', 'x...,...', 0.6], ['pizz', '.x.x.x.x', 0.3]] },
      { s: 'B', lead: [['violins', 12, 0.7, 's'], ['oboe', 12, 0.35, 's']], bass: [['cellos', 0, 0.75, 's']], grid: [['giant', 'x...x...', 0.65], ['timpani', 'o.o.o.o.', 0.35]] },
      { s: 'A', slow: 0.94, lead: [['violins', 24, 0.55, 's'], ['trumpet', 12, 0.55, 's'], ['bassoon', 0, 0.6, 's']], bass: [['trombone', 12, 0.55, 's']], grid: [['giant', 'x.x.x.x.', 0.6], ['cymbal', 'x.......', 0.3], ['snare', '..x...xx', 0.3]] },
      { s: 'B', slow: 0.94, lead: [['horn', 0, 0.8, 's'], ['flute', 24, 0.3, 's']], bass: [['cellos', 0, 0.75, 's']], grid: [['giant', 'x...x...', 0.65], ['timpani', 'o.o.o.oo', 0.35]] },
    ] },
    harp: { score: 'sarabande', vol: 1.5, loop: 1, form: [
      { s: 'A', lead: [['goldharp', 0, 0.9]], bass: [['pizz', 0, 0.4]], grid: [['harp', '135', 0.35]] },
      { s: 'B', lead: [['goldharp', 0, 0.95]], bass: [['cellos', 0, 0.4]], grid: [['harp', '135531', 0.35, -12], ['giant', 'x.....|......', 0.2]] },
      { s: 'C', lead: [['goldharp', 0, 0.8], ['flute', 0, 0.45]], counter: [['violins', -12, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123456', 0.3], ['celesta', 'x.....', 0.25]] },
      { s: 'B', lead: [['oboe', 0, 0.55], ['goldharp', 12, 0.35]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['lute', '135', 0.3], ['box', '1..3..', 0.25, 12]] },
      { s: 'A', lead: [['violins', 0, 0.65], ['goldharp', 0, 0.55]], counter: [['bassoon', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135531', 0.35], ['timpani', 'o.....', 0.25]] },
    ] },
    slide: { vol: 1.3, form: [
      { s: 'A', lead: [['violins', 0, 0.75, 's'], ['flute', 0, 0.35]], bass: [['pizz', 0, 0.75]], grid: [['lute', '.x.x.x.x', 0.3], ['tambourine', 'x,x,x,x,', 0.4]] },
      { s: 'B', lead: [['trumpet', -12, 0.6], ['clarinet', -12, 0.4]], bass: [['cellos', 0, 0.65, 's']], grid: [['pizz', '.x.x.x.x', 0.35], ['snare', 'x.,,x.,,', 0.3], ['sleigh', 'x.x.x.x.', 0.3]] },
      { s: 'A', lead: [['flute', 0, 0.55], ['glock', 0, 0.3]], bass: [['bassoon', 0, 0.65, 's']], grid: [['harp', '13531353', 0.3], ['wood', 'x.x.x.x.', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.8], ['horn', -12, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['lute', '.x.x.x.x', 0.3], ['timpani', 'o...o...', 0.35], ['tambourine', 'x,x,x,x,', 0.4]] },
    ] },
    win: { fresh: true, last: true, vol: 1.05, form: [{ s: 'A', lead: [['violins', 0, 0.8], ['goldharp', 0, 0.8], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123456', 0.45], ['horn', 'x.....', 0.35], ['cymbal', 'x.....|......|......|x.....', 0.35], ['giant', '......|......|......|x.....', 0.5]] }] },
    over: { fresh: true, last: true, vol: 1.4, form: [{ s: 'A', lead: [['bassoon', -12, 0.8]], bass: [['cellos', 0, 0.55]], grid: [['lute', '1..3..', 0.3], ['giant', 'x.....|......|......|x.....', 0.35]] }] },
  },
  band: {
    // 吟遊詩人のリュート
    lute: { short: { lo: 36, hi: 93, sec: 1.6, tap: 0.1, parts: [[1, 1, 1.1], [2, 0.55, 0.7], [3, 0.35, 0.45], [4, 0.18, 0.3], [5, 0.1, 0.2]] }, seat: [-0.3, 0.5, 0.4], centre: 64 },
    // 金の竪琴: 澄んで長く光る
    goldharp: { short: { lo: 48, hi: 100, sec: 3, tap: 0.05, parts: [[1, 1, 2.4], [2, 0.4, 1.6], [3, 0.18, 1], [4.02, 0.12, 0.8], [6.01, 0.07, 0.5]] }, seat: [0.2, 0.55, 0.6], centre: 74 },
    // 巨人の足音
    giant: { drum: { sec: 1.4, noise: [0.3, 0.12, 0, 0.06], parts: [[0.11, 1, 1.1], [0.17, 0.6, 0.7], [0.29, 0.2, 0.2]] }, seat: [0, 0.6, 0.45] },
  },
  bridge: { run: 'harp', hold: [['horn', 0.25]], roll: 'timpani', swell: 'swell' },
  world: { air: ['wind', 'birds'], space: 0.32 },
  sounds: {
    goal: (s, t) => [659, 831, 988, 1319, 1661].forEach((f, i) => s.voice('harp', f, t + i * 0.09, 1.6, 0.8)),
    timeup: (s, t) => { [220, 208, 175].forEach((f, i) => s.voice('deep', f, t + i * 0.3, 0.6, 0.6)); s.tone(70, t + 0.9, 0.8, 0.45, 'sine', 35); },
    // 豆のつるがぐんと伸びる
    ride: (s, t) => { s.tone(120, t, 1.1, 0.14, 'triangle', 620); s.burst(t, 0.5, 0.12, 900); [0, 2, 4, 7, 9, 12].forEach((n, i) => s.voice('pluck', 392 * 2 ** (n / 12), t + i * 0.09, 0.35, 0.45)); },
    spring: (s, t) => { s.tone(160, t, 0.35, 0.3, 'triangle', 760); s.voice('pluck', 392, t, 0.4, 0.5); },
    hop: (s, t) => { s.tone(392, t, 0.12, 0.14, 'sine', 660); },
    // 巨人の寝息
    gust: (s, t) => { s.burst(t, 1.1, 0.35, 420); s.tone(85, t, 0.9, 0.2, 'sine', 55); },
    // 食器と竪琴
    ding: (s, t) => { s.voice('harp', 1319, t, 1.2, 0.6); s.voice('harp', 1976, t + 0.07, 1, 0.35); },
    tip: (s, t) => { s.tone(2100, t, 0.25, 0.07, 'sine'); s.tone(2840, t, 0.18, 0.05, 'sine'); s.tone(190, t, 0.2, 0.2, 'triangle', 120); },
    bump: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(140, t, 0.16, 0.36 * k, 'sine', 65); s.burst(t, 0.08, 0.14 * k, 800); },
    check: (s, t) => [784, 988, 1175].forEach((f, i) => s.voice('box', f, t + i * 0.08, 0.7, 0.55)),
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'menu' || mode === 'level') return 'menu';
    if (mode !== 'play') return null;
    const { x, y, z } = ball;
    // さやの滑り台は落ちる速さのまま鳴らし始める
    if (x > 25.5 && z > 6) return 'slide';
    if (ball.vy < -6) return null;
    if (y < 4) return 'farm';
    if (y < 11.8) return 'vine';
    if (y > 17) return 'harp';
    return z > 12 ? 'cloud' : 'giant';
  },
};
