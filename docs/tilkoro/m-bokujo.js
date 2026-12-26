// 牧場の曲。ボッケリーニ「メヌエット」(弦楽五重奏 作品11-5 第3楽章)とバッハ「羊は安らかに草を食み」(BWV 208)。
// 旋律は記憶で書いた(楽譜との照合なし)。長調の移調と編曲は自前
export default {
  score: {
    main: `
key: A
meter: 36
bpm: 104

[A.lead]
E5/6 F#5/3 E5/3 D#5/6 E5/6 A5/6 r/6 | r/6 C#5/6 C#5/12 r/12 | r/6 D5/6 C#5/6 B4/6 A4/6 B4/6 | C#5/6 E5/6 E5/12 r/12 |
E5/6 F#5/3 E5/3 D#5/6 E5/6 A5/6 r/6 | r/6 C#5/6 C#5/12 r/12 | D5/6 F#5/6 E5/6 D5/6 C#5/6 B4/6 | A4/24 r/12 |
[A.bass]
A2/12 E3/12 C#3/12 | A2/12 E3/12 A3/12 | E2/12 B2/12 G#2/12 | A2/12 E3/12 C#3/12 | A2/12 E3/12 C#3/12 | A2/12 E3/12 A3/12 | E2/12 B2/12 E3/12 | A2/24 r/12 |
[A.counter]
C#4/24 E4/12 | C#4/24 E4/12 | D4/24 B3/12 | C#4/24 E4/12 | C#4/24 E4/12 | C#4/24 E4/12 | D4/24 B3/12 | C#4/24 E4/12 |
[A.chords]
A/36 | A/36 | E7/36 | A/36 | A/36 | A/36 | E7/36 | A/36 |

[B.lead]
B4/6 C#5/3 B4/3 A#4/6 B4/6 E5/6 r/6 | r/6 G#4/6 G#4/12 r/12 | r/6 A4/6 G#4/6 F#4/6 E4/6 F#4/6 | G#4/6 B4/6 B4/12 r/12 |
C#5/6 D5/3 C#5/3 C5/6 C#5/6 F#5/6 r/6 | r/6 D5/6 D5/12 r/12 | C#5/6 E5/6 D5/6 C#5/6 B4/6 G#4/6 | A4/24 r/12 |
[B.bass]
E2/12 B2/12 G#2/12 | E2/12 B2/12 E3/12 | B2/12 F#3/12 D#3/12 | E2/12 B2/12 G#2/12 | F#2/12 C#3/12 A2/12 | D3/12 A2/12 F#2/12 | E2/12 B2/12 E3/12 | A2/24 r/12 |
[B.counter]
B3/24 G#3/12 | B3/24 G#3/12 | A3/24 D#4/12 | B3/24 G#3/12 | A3/24 C#4/12 | F#4/24 D4/12 | D4/24 B3/12 | C#4/24 E4/12 |
[B.chords]
E/36 | E/36 | B7/36 | E/36 | F#m/36 | D/36 | E7/36 | A/36 |

[C.lead]
D5/6 F#5/6 E5/6 D5/6 C#5/6 B4/6 | C#5/6 E5/6 E5/12 r/12 | D5/6 F#5/6 E5/6 D5/6 C#5/6 B4/6 | [C#5 A5]/36 |
[C.bass]
E2/12 B2/12 E3/12 | A2/12 E3/12 C#3/12 | E2/12 B2/12 E3/12 | A2/36 |
[C.counter]
D4/24 B3/12 | C#4/24 E4/12 | D4/24 B3/12 | C#4/24 E4/12 |
[C.chords]
E7/36 | A/36 | E7/36 | A/36 |
`,
    sheep: `
key: F
meter: 48
bpm: 72

[A.lead]
[A4 C5]/9 [Bb4 D5]/3 [C5 E5]/12 [D5 F5]/24 | [C5 E5]/9 [D5 F5]/3 [E5 G5]/12 [C5 E5]/24 |
[A4 C5]/6 [Bb4 D5]/6 [C5 E5]/6 [D5 F5]/6 [E5 G5]/12 [F5 A5]/12 | [D5 F5]/6 [C5 E5]/6 [Bb4 D5]/12 [A4 C5]/24 |
[C5 A5]/9 [D5 Bb5]/3 [E5 C6]/12 [C5 A5]/24 | [Bb4 G5]/9 [C5 A5]/3 [D5 Bb5]/12 [Bb4 G5]/24 |
[A4 F5]/6 [Bb4 G5]/6 [C5 A5]/12 [D5 F5]/12 [C5 E5]/12 | [A4 F5]/48 |
[A.bass]
F3/12 F3/12 F3/12 F3/12 | F3/12 F3/12 F3/12 F3/12 | F3/12 F3/12 C3/12 A2/12 | Bb2/12 C3/12 F3/24 | F3/12 F3/12 F3/12 F3/12 | G3/12 G3/12 G3/12 G3/12 | A2/12 F3/12 Bb2/12 C3/12 | F2/48 |
[A.chords]
F/48 | C7/F/48 | F/24 C7/24 | Bb/12 C7/12 F/24 | F/48 | Gm/48 | F/24 Bb/12 C7/12 | F/48 |

[B.lead]
C5/18 D5/6 C5/12 A4/12 | Bb4/12 D5/12 C5/24 | A4/6 Bb4/6 C5/6 D5/6 E5/12 F5/12 | G4/12 Bb4/6 A4/6 A4/24 |
F5/18 E5/6 D5/12 F5/12 | E5/12 G5/12 C5/24 | A4/12 D5/12 C5/12 Bb4/12 | A4/12 G4/12 F4/24 |
[B.bass]
F3/24 A2/24 | Bb2/24 F3/24 | F3/24 C3/24 | C3/24 F3/24 | D3/24 Bb2/24 | C3/24 A2/24 | D3/24 E3/24 | C3/24 F2/24 |
[B.chords]
F/48 | Bb/24 F/24 | F/24 C7/24 | C7/24 F/24 | Dm/24 Bb/24 | C/24 F/24 | Dm/24 C7/24 | C7/24 F/24 |
`,
    win: `
key: A
meter: 36
bpm: 112

[A.lead]
E5/6 F#5/3 E5/3 D#5/6 E5/6 A5/6 r/6 | D5/6 F#5/6 E5/6 D5/6 C#5/6 B4/6 | [C#5 E5 A5]/36 | r/12 [C#5 A5]/24 |
[A.bass]
A2/12 E3/12 C#3/12 | E2/12 B2/12 E3/12 | A2/36 | r/12 A2/24 |
[A.chords]
A/36 | E7/36 | A/36 | A/36 |
`,
  },
  plan: {"asa": {"score": "main", "speed": 1.08, "form": [{"s": "A", "lead": [["flute", 0, 0.7]], "bass": [["pizz", 0, 0.6]], "grid": [["harp", "1.3.5.", 0.35]]}, {"s": "B", "lead": [["oboe", 0, 0.6]], "bass": [["cellos", 0, 0.45]], "counter": [["clarinet", 0, 0.35]], "grid": [["harp", "1.3.5.", 0.35]]}, {"s": "A", "lead": [["celesta", 12, 0.55], ["clarinet", 0, 0.45]], "bass": [["pizz", 0, 0.6]], "grid": [["pizz", ".xx", 0.3]]}, {"s": "C", "lead": [["flute", 0, 0.7]], "bass": [["cellos", 0, 0.5]], "grid": [["harp", "1.3.5.", 0.35]]}], "loop": 1}, "hatake": {"score": "main", "form": [{"s": "A", "lead": [["violins", 0, 0.75, "s"]], "bass": [["pizz", 0, 0.8]], "counter": [["horn", 0, 0.35]], "grid": [["pizz", ".xx", 0.3], ["triangle", "x..", 0.35]], "lift": true}, {"s": "B", "lead": [["violins", 0, 0.7], ["flute", 12, 0.3]], "bass": [["cellos", 0, 0.6]], "counter": [["clarinet", 0, 0.4]], "grid": [["harp", "1.3.5.", 0.35], ["tambourine", ".,,", 0.35]]}, {"s": "A", "lead": [["horn", -12, 0.6], ["oboe", 0, 0.4]], "bass": [["bassoon", 0, 0.6]], "grid": [["pizz", ".xx", 0.3]]}, {"s": "C", "lead": [["violins", 0, 0.8], ["glock", 12, 0.3]], "bass": [["cellos", 0, 0.7]], "counter": [["horn", 0, 0.35]], "grid": [["harp", "1.3.5.", 0.35], ["triangle", "x..", 0.4]]}]}, "yoru": {"score": "main", "speed": 0.94, "form": [{"s": "A", "lead": [["violins", 0, 0.85], ["trumpet", 0, 0.35]], "bass": [["cellos", 0, 0.8], ["pizz", 0, 0.5]], "counter": [["horn", 0, 0.45]], "grid": [["pizz", ".xx", 0.3], ["tambourine", "Xx,", 0.45], ["drum", "x..", 0.45]]}, {"s": "B", "lead": [["clarinet", 0, 0.7], ["glock", 12, 0.4]], "bass": [["pizz", 0, 0.8]], "counter": [["violins", 0, 0.35]], "grid": [["harp", "1.3.5.", 0.35], ["tambourine", ".x,", 0.35]]}, {"s": "A", "lead": [["violins", 0, 0.9], ["flute", 12, 0.45]], "bass": [["cellos", 0, 0.8]], "counter": [["trombone", -12, 0.3]], "grid": [["pizz", ".xx", 0.3], ["drum", "x..", 0.5], ["triangle", ".x.", 0.3]]}, {"s": "C", "lead": [["violins", 0, 0.9], ["trumpet", 0, 0.45]], "bass": [["cellos", 0, 0.8]], "grid": [["timpani", "o..", 0.5], ["cymbal", "x..|...|...|...", 0.3], ["harp", "1.3.5.", 0.35]]}]}, "naya": {"score": "main", "speed": 1.04, "form": [{"s": "B", "lead": [["bassoon", -12, 0.65], ["clarinet", 0, 0.3]], "bass": [["pizz", 0, 0.75]], "grid": [["wood", "x..", 0.3], ["pizz", ".xx", 0.3]]}, {"s": "A", "lead": [["clarinet", 0, 0.65]], "bass": [["pizz", 0, 0.7]], "counter": [["cellos", -12, 0.45]], "grid": [["pizz", ".xx", 0.3]]}, {"s": "B", "lead": [["violins", 0, 0.65, "s"], ["oboe", 0, 0.35]], "bass": [["cellos", 0, 0.6]], "counter": [["horn", 0, 0.35]], "grid": [["harp", "1.3.5.", 0.35]], "grow": true}, {"s": "C", "lead": [["horn", -12, 0.65], ["flute", 12, 0.35]], "bass": [["cellos", 0, 0.65]], "grid": [["harp", "1.3.5.", 0.35]]}]}, "hitsuji": {"score": "sheep", "form": [{"s": "A", "lead": [["flute", 0, 0.7]], "bass": [["cellos", 0, 0.5, "s"]], "grid": [["harp", "1.3.5.3.", 0.3]]}, {"s": "B", "lead": [["oboe", 0, 0.75]], "bass": [["cellos", 0, 0.5]], "grid": [["violins", "x---", 0.18], ["harp", "1.3.", 0.25]]}, {"s": "A", "lead": [["flute", 0, 0.55], ["violins", 0, 0.4]], "bass": [["cellos", 0, 0.6, "s"]], "grid": [["horn", "x---", 0.22], ["triangle", "x...", 0.25]]}, {"s": "B", "lead": [["clarinet", 0, 0.65], ["celesta", 12, 0.35]], "bass": [["pizz", 0, 0.7]], "grid": [["harp", "1.3.5.3.", 0.3]]}]}, "win": {"score": "win", "fresh": true, "last": true, "form": [{"s": "A", "lead": [["violins", 0, 0.9], ["trumpet", 0, 0.5], ["glock", 12, 0.45]], "bass": [["cellos", 0, 0.8]], "grid": [["timpani", "o..", 0.55], ["cymbal", "...|...|x..|...", 0.35], ["harp", "123", 0.4]]}]}},
  world: { air: ['wind', 'birds'], space: 0.3 },
  // 場所で曲を替える: 鶏小屋と牛小屋、畑、ひまわりと羊、わら山と納屋、収穫の庭
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'asa';
    if (ball.vy < -6) return null;
    const { x, z } = ball;
    if (x > 54 && z > 15) return 'yoru';
    if (x < 19 && z < 13) return 'asa';
    if (x < 17 && z < 30) return 'hatake';
    if (z > 18) return 'hitsuji';
    return 'naya';
  },
};
