// モンク「日暮れて四方は暗く」(L)、民謡「ラ・クカラチャ」(H)、霊歌「聖者の行進」(F)。旋律は記憶から書き、楽譜と照合していない
export default {
  score: {
    main: `
key: G
meter: 48
bpm: 84

[F.lead]
r/12 G4/12 B4/12 C5/12 | D5/48 | r/12 G4/12 B4/12 C5/12 | D5/48 | r/12 G4/12 B4/12 C5/12 | D5/24 B4/24 | G4/24 B4/24 | A4/48 |
r/12 B4/12 B4/12 A4/12 | G4/36 G4/12 | B4/24 D5/24 | D5/12 C5/36 | r/24 B4/12 C5/12 | D5/24 B4/24 | G4/24 A4/24 | G4/48 |
[F.counter]
D4/48 | B4/24 G4/24 | D4/48 | B4/24 G4/24 | D4/48 | B4/24 G4/24 | D4/24 G4/24 | F#4/48 |
F#4/48 | D4/48 | G4/24 B4/24 | G4/48 | E4/48 | B4/24 G4/24 | D4/24 F#4/24 | B3/48 |
[F.bass]
G2/24 D3/24 | G2/24 D3/24 | G2/24 D3/24 | G2/24 D3/24 | G2/24 D3/24 | G2/24 D3/24 | E3/24 D3/24 | D3/24 A2/24 |
D3/24 A2/24 | G2/24 D3/24 | G2/24 B2/24 | C3/24 G2/24 | C3/24 A2/24 | D3/24 B2/24 | D3/24 D2/24 | G2/48 |
[F.chords]
G/48 | G/48 | G/48 | G/48 | G/48 | G/48 | Em/24 G/24 | D/48 |
D7/48 | G/48 | G/48 | C/48 | C/48 | G/48 | G/24 D7/24 | G/48 |

[H.lead]
r/30 D4/6 D4/6 D4/6 | G4/18 B4/12 D4/6 D4/6 D4/6 | G4/18 B4/18 r/12 | G4/6 G4/6 F#4/6 F#4/6 E4/6 E4/6 D4/12 |
r/30 D4/6 D4/6 D4/6 | F#4/18 A4/12 D4/6 D4/6 D4/6 | F#4/18 A4/18 r/12 | D5/6 E5/6 D5/6 C5/6 B4/6 A4/6 G4/12 |
[H.counter]
r/48 | D4/24 D4/24 | D4/36 r/12 | B3/24 C4/24 |
r/48 | C4/24 C4/24 | C4/36 r/12 | F#4/24 D4/24 |
[H.bass]
D3/24 D2/24 | G2/24 D3/24 | G2/24 D3/24 | G2/24 D3/24 |
D3/24 A2/24 | D3/24 A2/24 | D3/24 A2/24 | D3/24 G2/24 |
[H.chords]
G/48 | G/48 | G/48 | G/24 D7/24 |
D7/48 | D7/48 | D7/48 | D7/24 G/24 |

[L.lead]
B4/24 B4/12 A4/12 | G4/24 D5/24 | E5/12 D5/12 D5/12 C5/12 | B4/48 |
B4/24 C5/12 D5/12 | E5/24 D5/24 | C5/12 A4/12 B4/12 C#5/12 | D5/48 |
[L.counter]
D4/48 | D4/24 G4/24 | G4/24 F#4/24 | G4/48 |
G4/24 F#4/12 G4/12 | G4/48 | E4/24 D4/12 G4/12 | F#4/48 |
[L.bass]
G2/24 D3/24 | E3/24 B2/24 | C3/12 B2/12 D3/24 | G2/48 |
G2/24 A2/12 B2/12 | C3/24 B2/24 | A2/12 D3/12 G2/12 A2/12 | D3/48 |
[L.chords]
G/48 | G/48 | C/12 G/12 D/12 D7/12 | G/48 |
G/24 Am/12 G/12 | C/24 G/24 | Am/12 D/12 G/12 A7/12 | D/48 |
`,
    win: `
key: G
meter: 48
bpm: 60

[L.lead]
B4/24 B4/12 A4/12 | G4/24 D5/24 | E5/12 D5/12 D5/12 C5/12 | B4/48 |
[L.bass]
G2/24 D3/24 | E3/24 B2/24 | C3/12 B2/12 D3/24 | G2/48 |
[L.chords]
G/48 | G/48 | C/12 G/12 D/12 D7/12 | G/48 |
`,
  },
  band: {
    charango: { short: { lo: 52, hi: 96, sec: 0.9, tap: 0.14, parts: [[1, 1, 0.7], [2, 0.75, 0.5], [3, 0.45, 0.35], [4, 0.3, 0.25], [6, 0.15, 0.15]] }, seat: [0.3, 0.42, 0.3], centre: 72 },
    quena: { long: { lo: 57, hi: 93, sec: 3, voices: 1, spread: 0, vib: 16, attack: 0.07, hiss: 0.1, amp: (k) => [0, 1, 0.2, 0.14, 0.05, 0.03][k] || 0 }, seat: [-0.1, 0.55, 0.55], centre: 79 },
    bombo: { drum: { sec: 0.6, noise: [0.14, 0.05, 0, 0.14], parts: [[0.15, 1, 0.45], [0.26, 0.35, 0.2]] }, seat: [-0.2, 0.5, 0.3] },
  },
  plan: {
    main: { vol: 1.35, // 霜の朝。賛美歌を笛ひとつと、まばらな弦で
      form: [
        { s: 'L', lead: [['quena', 0, 0.85]], bass: [['cellos', 0, 0.35]], grid: [['harp', '1...3...', 0.45]] },
        { s: 'L', lead: [['oboe', 0, 0.7]], counter: [['flute', 0, 0.3]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.45]] },
      ],
    },
    village: { // クカラチャの刻みを機織りに
      score: 'main', speed: 1.1, vol: 1.45,
      form: [
        { s: 'H', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.8]], grid: [['charango', 'x.xxx.xx', 0.4], ['bombo', 'X..xX...', 0.5], ['wood', '..x...x.', 0.4]] },
        { s: 'H', lead: [['flute', 12, 0.7], ['box', 12, 0.3]], counter: [['bassoon', -12, 0.5]], bass: [['pizz', 0, 0.8]], grid: [['charango', '1353x.xx', 0.45], ['bombo', 'X..xX.x.', 0.5], ['tambourine', ',,x,,,x,', 0.3]] },
      ],
    },
    terrace: { // 段々畑から橋のたもと。夕日のゆっくりした歌
      score: 'main', speed: 0.72,
      form: [
        { s: 'L', lead: [['oboe', 0, 0.8]], bass: [['cellos', 0, 0.55]], grid: [['horn', 'x---x---', 0.25]] },
        { s: 'L', lead: [['violins', 0, 0.75]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.4]] },
      ],
    },
    bridge: { // 行進の歌。橋が編まれるにつれて、楽器が増える
      score: 'main', fresh: true,
      form: [
        { s: 'F', lead: [['horn', -12, 0.7], ['quena', 0, 0.55]], counter: [['cellos', -24, 0.45]], bass: [['cellos', 0, 0.5]], grid: [['charango', 'xxxxxxxx', 0.3], ['bombo', 'X.......', 0.5]], grow: true },
        { s: 'F', lead: [['violins', 0, 0.85], ['trumpet', -12, 0.45]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['charango', 'x.xxx.xx', 0.35], ['bombo', 'X..xX...', 0.55], ['harp', '12345432', 0.35]] },
      ],
    },
    flight: { // 雲の上。打楽器をやめて、賛美歌を大きく広く
      score: 'main', speed: 0.92, fresh: true,
      form: [{ s: 'L', lead: [['violins', 0, 0.95], ['horn', -12, 0.5]], counter: [['flute', 12, 0.35]], bass: [['cellos', 0, 0.75]], grid: [['harp', '12345678', 0.45], ['timpani', 'o-------', 0.35], ['swell', 'x.......', 0.3]] }],
    },
    summit: { // 星の祭り
      score: 'main', speed: 1.3,
      form: [{ s: 'H', lead: [['trumpet', 0, 0.55], ['quena', 12, 0.5], ['glock', 24, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['charango', 'x.xxx.xx', 0.45], ['bombo', 'X..xX.x.', 0.65], ['snare', ',.,x,.,x', 0.35], ['triangle', 'x...x...', 0.4]] }],
    },
    win: { fresh: true, last: true, form: [{ s: 'L', lead: [['violins', 0, 0.8], ['quena', 12, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345678', 0.45], ['glock', 'x...x...', 0.25]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.z > 37) return 'main';
    if (ball.z > 21.5) return 'village';
    if (ball.x > 8 || ball.z > 15) return 'terrace';
    if (ball.z > -9) return 'bridge';
    return ball.y < 16.6 ? 'flight' : 'summit';
  },
  world: { air: ['wind', 'birds'], space: 0.35 },
  bridge: { run: 'charango', hold: [['cellos', 0.25]], roll: 'bombo', swell: 'swell' },
};
