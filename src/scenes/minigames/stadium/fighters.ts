// The fifteen fighters of the martial arts game, and their pictures: every one is the same figure in its own gi, with
// its own head, built as SVG text (no Phaser in here; Karate loads them as textures).

export type Power = 'fire' | 'ice' | 'heal' | 'bolt' | 'shield';
export const POWER_ICON: Record<Power, string> = { fire: '🔥', ice: '❄️', heal: '💚', bolt: '⚡', shield: '✨' };

export const POSES = ['ready', 'punch', 'kick', 'chop', 'guard', 'windup'] as const;
export type Pose = typeof POSES[number];

const INK = '#2b2f38';
const circle = (x: number, y: number, r: number, fill: string): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string): string => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const shape = (d: string, fill: string): string => `<path d="${d}" fill="${fill}"/>`;
const dot = (x: number, y: number, r = 7): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}" stroke="none"/>`;
const eyes = dot(162, 82) + dot(194, 82);
const smile = shape('M160 116 Q178 130 194 114', 'none');
/** A head facing right: round, with whatever is behind it, then the face. */
const head = (fill: string, behind: string, face: string): string => behind + circle(150, 86, 62, fill) + face;

const human = (skin: string, hair: string, band: string): string => head(skin, '',
  shape('M90 74 Q94 16 150 18 Q210 18 212 78 Q170 44 90 74Z', hair) + `<path d="M89 68 Q150 48 212 68" fill="none" stroke="${band}" stroke-width="16"/>` + eyes + smile);

export interface Fighter { id: string; power: Power; gi: string; belt: string; skin: string; head: string }

export const FIGHTERS = [
  { id: 'hero', power: 'fire', gi: '#ffffff', belt: INK, skin: '#ffd9b0', head: human('#ffd9b0', '#7a4a1e', '#e8453c') },
  { id: 'tiger', power: 'fire', gi: '#ff9f43', belt: INK, skin: '#ff9f43', head: head('#ff9f43', circle(100, 36, 22, '#ff9f43') + circle(200, 36, 22, '#ff9f43'),
    oval(176, 108, 40, 28, '#fff1d6') + shape('M142 28 L150 52 L160 28 M92 70 L118 78 M92 100 L116 98', INK) + eyes + dot(184, 100, 9) + smile) },
  { id: 'panda', power: 'ice', gi: '#4fbf6a', belt: '#ffffff', skin: '#3a3f4a', head: head('#ffffff', circle(100, 38, 26, INK) + circle(200, 38, 26, INK),
    oval(160, 82, 18, 22, '#3a3f4a') + oval(196, 82, 16, 22, '#3a3f4a') + circle(162, 82, 6, '#ffffff') + circle(194, 82, 6, '#ffffff') + dot(182, 108, 10) + smile) },
  { id: 'fox', power: 'bolt', gi: '#5b6ee1', belt: '#ffd23f', skin: '#f2762e', head: head('#f2762e', shape('M92 66 L86 6 L140 32Z M160 32 L214 6 L208 66Z', '#f2762e'),
    shape('M110 108 Q170 90 224 104 Q190 150 150 146Z', '#fff6e0') + eyes + dot(218, 104, 10) + smile) },
  { id: 'frog', power: 'heal', gi: '#ffd23f', belt: '#e8453c', skin: '#6fce5a', head: head('#6fce5a', circle(116, 30, 26, '#6fce5a') + circle(188, 30, 26, '#6fce5a'),
    circle(120, 30, 12, '#ffffff') + circle(190, 30, 12, '#ffffff') + dot(123, 30) + dot(193, 30) + shape('M110 100 Q160 140 208 98', 'none')) },
  { id: 'bear', power: 'shield', gi: '#e8453c', belt: INK, skin: '#a9713f', head: head('#a9713f', circle(98, 40, 26, '#a9713f') + circle(202, 40, 26, '#a9713f'),
    oval(178, 110, 34, 26, '#e8c9a0') + eyes + dot(188, 100, 10) + smile) },
  { id: 'rabbit', power: 'bolt', gi: '#ff8fb8', belt: '#ffffff', skin: '#f4f0ea', head: head('#f4f0ea', oval(118, 14, 18, 56, '#f4f0ea') + oval(174, 14, 18, 56, '#f4f0ea'),
    oval(174, 16, 7, 34, '#ffb3c8') + eyes + dot(188, 104, 8) + shape('M178 118 H196 V136 H178Z', '#ffffff')) },
  { id: 'cat', power: 'ice', gi: '#8b5cf6', belt: '#ffd23f', skin: '#8f96a8', head: head('#8f96a8', shape('M92 70 L96 8 L144 30Z M156 30 L206 8 L208 70Z', '#8f96a8'),
    eyes + dot(182, 104, 8) + smile + shape('M196 104 L232 96 M196 114 L230 120 M160 108 L128 104', 'none')) },
  { id: 'robot', power: 'shield', gi: '#8b8fa3', belt: '#3fa7ff', skin: '#cfd4dd', head: shape('M150 24 V6', 'none') + circle(150, 6, 12, '#e8453c') +
    shape('M92 26 H210 V148 H92Z', '#cfd4dd') + shape('M118 62 H206 V100 H118Z', INK) + circle(146, 81, 10, '#6ef0ff') + circle(184, 81, 10, '#6ef0ff') + shape('M140 126 H190', 'none') },
  { id: 'ninja', power: 'bolt', gi: '#3a3f4a', belt: '#e8453c', skin: '#ffd9b0', head: head('#3a3f4a', shape('M96 70 L40 50 L62 82 L36 100 L96 92Z', '#e8453c'),
    shape('M122 66 H211 Q214 82 209 98 H122Z', '#ffd9b0') + eyes) },
  { id: 'dragon', power: 'fire', gi: '#c0392b', belt: '#ffd23f', skin: '#35b597', head: head('#35b597', shape('M104 44 L84 0 L134 28Z M168 26 L204 0 L200 50Z', '#ffd23f') + shape('M96 60 L62 74 L94 92 L66 116 L104 118Z', '#ffd23f'),
    oval(196, 108, 40, 28, '#35b597') + eyes + dot(206, 98, 5) + dot(222, 100, 5) + shape('M176 122 Q198 134 222 120', 'none')) },
  { id: 'alien', power: 'heal', gi: '#22b8cf', belt: '#8b5cf6', skin: '#b6f36a', head: head('#b6f36a', shape('M120 34 L104 4 M180 34 L196 4', 'none') + circle(104, 4, 12, '#ff5dd0') + circle(196, 4, 12, '#ff5dd0'),
    oval(154, 80, 18, 26, INK) + oval(196, 80, 14, 24, INK) + circle(160, 72, 6, '#ffffff') + circle(199, 72, 5, '#ffffff') + smile) },
  { id: 'penguin', power: 'ice', gi: '#3a3f4a', belt: '#ff9f1c', skin: '#3a3f4a', head: head('#3a3f4a', '',
    oval(172, 96, 40, 46, '#ffffff') + eyes + shape('M178 98 L232 110 L178 124Z', '#ff9f1c')) },
  { id: 'lion', power: 'shield', gi: '#d99a3d', belt: '#7a4a1e', skin: '#ffd166', head: head('#ffd166', [[84, 50], [120, 20], [172, 16], [214, 46], [74, 96], [92, 138], [134, 156]].map(([x, y]) => circle(x, y, 30, '#b5651d')).join(''),
    oval(178, 110, 34, 26, '#fff1d6') + eyes + dot(188, 100, 10) + smile) },
  { id: 'unicorn', power: 'heal', gi: '#c9a7ff', belt: '#ff8fb8', skin: '#fdf4ff', head: head('#fdf4ff', shape('M150 30 L186 -2 L184 42Z', '#ffd23f') + circle(96, 56, 26, '#ff8fb8') + circle(84, 96, 24, '#8bd3ff') + circle(92, 132, 22, '#c9a7ff') + shape('M110 38 L104 6 L136 26Z', '#fdf4ff'),
    eyes + oval(190, 112, 28, 22, '#ffd6e8') + dot(198, 108, 5) + smile) },
] as const satisfies readonly Fighter[];

export type FighterId = typeof FIGHTERS[number]['id'];

export function fighterSvg(f: Fighter, pose: Pose): string {
  const fist = (x: number, y: number): string => circle(x, y, 24, f.skin);
  const limb = (d: string, width: number): string =>
    `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${width + 16}"/><path d="${d}" fill="none" stroke="${f.gi}" stroke-width="${width}"/>`;
  const arm = (d: string, x: number, y: number): string => limb(d, 28) + fist(x, y);

  const legs = pose === 'kick'
    ? shape('M118 270 L122 392 L164 392 L158 270Z', f.gi) + limb('M160 272 L282 232', 38) + oval(292, 228, 18, 30, f.skin)
    : shape('M116 270 L84 392 L126 392 L150 310 L176 392 L218 392 L184 270Z', f.gi);
  const arms: Record<Pose, string> = {
    ready: arm('M112 178 L98 226 L140 232', 146, 232) + arm('M188 178 L226 218 L250 180', 252, 174),
    punch: arm('M112 178 L100 230 L134 236', 138, 236) + arm('M188 180 L282 180', 288, 180),
    kick: arm('M112 178 L62 206 L50 164', 48, 158) + arm('M188 178 L222 224 L250 190', 252, 184),
    chop: arm('M112 178 L98 226 L140 232', 146, 232) + limb('M188 178 L240 146 L276 176', 28) + `<ellipse cx="290" cy="190" rx="16" ry="38" fill="${f.skin}" transform="rotate(-42 290 190)"/>`,
    guard: arm('M112 178 L190 226 L232 140', 234, 134) + arm('M188 178 L240 232 L258 160', 260, 154),
    windup: arm('M112 178 L56 190 L44 134', 42, 128) + arm('M188 178 L234 204 L272 190', 278, 188),
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="400" viewBox="0 0 320 400"><g stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round">`
    + legs + shape('M100 160 Q150 130 200 160 L188 280 H112Z', f.gi) + shape('M124 150 L150 214 L176 150', 'none')
    + shape('M108 248 H192 V274 H108Z M146 270 L130 320 M156 270 L172 318', f.belt) + f.head + arms[pose] + '</g></svg>';
}
