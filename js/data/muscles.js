// Muscle groups and the SVG geometry for the tappable body map.
// Coordinates are drawn for the viewer's RIGHT half of a 200 x 420 figure
// (x >= 100) and mirrored for the left half, so every muscle is symmetric.

export const MUSCLES = {
  neck:       { name: 'Neck',        group: 'Upper body', view: ['front'] },
  traps:      { name: 'Traps',       group: 'Back',       view: ['front', 'back'] },
  shoulders:  { name: 'Shoulders',   group: 'Upper body', view: ['front', 'back'] },
  chest:      { name: 'Chest',       group: 'Upper body', view: ['front'] },
  biceps:     { name: 'Biceps',      group: 'Arms',       view: ['front'] },
  triceps:    { name: 'Triceps',     group: 'Arms',       view: ['back'] },
  forearms:   { name: 'Forearms',    group: 'Arms',       view: ['front', 'back'] },
  abs:        { name: 'Abs',         group: 'Core',       view: ['front'] },
  obliques:   { name: 'Obliques',    group: 'Core',       view: ['front'] },
  lats:       { name: 'Lats',        group: 'Back',       view: ['back'] },
  upperBack:  { name: 'Upper back',  group: 'Back',       view: ['back'] },
  lowerBack:  { name: 'Lower back',  group: 'Core',       view: ['back'] },
  glutes:     { name: 'Glutes',      group: 'Legs',       view: ['back'] },
  quads:      { name: 'Quads',       group: 'Legs',       view: ['front'] },
  hamstrings: { name: 'Hamstrings',  group: 'Legs',       view: ['back'] },
  adductors:  { name: 'Inner thighs', group: 'Legs',      view: ['front'] },
  calves:     { name: 'Calves',      group: 'Legs',       view: ['front', 'back'] },
};

export const MUSCLE_IDS = Object.keys(MUSCLES);

// Silhouette pieces (not tappable). `full` shapes are drawn once, others mirrored.
const SILHOUETTE = {
  full: [
    '<ellipse cx="100" cy="28" rx="17" ry="21"/>',
    '<path d="M89,42 L111,42 L113,68 L87,68 Z"/>',
  ],
  half: [
    // torso
    '<path d="M100,60 L112,60 Q132,62 147,65 Q163,70 165,88 Q166,102 158,112 L150,114 Q146,142 141,168 Q147,188 152,208 Q142,220 128,222 L100,226 Z"/>',
    // upper arm
    '<path d="M146,70 Q162,70 166,90 Q170,114 170,140 Q168,152 158,153 Q149,150 147,138 Q144,112 146,90 Z"/>',
    // forearm
    '<path d="M150,140 Q166,138 172,148 Q180,172 178,204 Q172,210 164,207 Q156,180 150,152 Z"/>',
    // hand
    '<ellipse cx="172" cy="219" rx="7.5" ry="13" transform="rotate(-8 172 219)"/>',
    // leg
    '<path d="M100,204 L151,204 Q156,242 149,282 Q146,298 143,306 Q148,332 141,362 L138,374 L118,374 Q112,344 112,312 Q110,298 113,284 Q104,252 100,214 Z"/>',
    // foot
    '<ellipse cx="128" cy="384" rx="13" ry="8"/>',
  ],
};

// Tappable muscle paths per view (right half; mirrored automatically).
export const BODY_PATHS = {
  front: {
    neck: ['M103,47 Q108,56 112,65 L106,67 Q101,58 103,47 Z'],
    traps: ['M111,58 Q126,62 140,66 L113,67 Z'],
    shoulders: ['M139,66 Q157,64 164,81 Q167,95 162,109 Q154,104 148,96 Q145,82 139,66 Z'],
    chest: ['M101.5,69 L137,68 Q145,80 146,96 Q138,108 122,111 Q108,111 101.5,107 Z'],
    biceps: ['M149,103 Q160,104 166,113 Q169,128 165,143 Q157,147 152,141 Q147,124 149,103 Z'],
    forearms: ['M153,151 Q165,147 172,153 Q178,175 176,200 Q171,205 165,203 Q157,178 153,151 Z'],
    abs: [
      'M102.5,114 L115.5,114 Q117,114 117,116 L117,128 Q117,130 115,130 L102.5,130 Z',
      'M102.5,133 L115.5,133 Q117,133 117,135 L117,147 Q117,149 115,149 L102.5,149 Z',
      'M102.5,152 L115.5,152 Q117,152 117,154 L117,166 Q117,168 115,168 L102.5,168 Z',
      'M102.5,171 L116,171 Q117,171 116.6,174 Q114,192 104,204 L102.5,204 Z',
    ],
    obliques: ['M120,113 Q134,113 145,117 Q143,142 138,168 Q132,186 120,197 Q119,152 120,113 Z'],
    quads: ['M119,211 Q138,206 149,213 Q153,246 145,277 Q139,293 129,295 Q119,291 117,277 Q112,247 119,211 Z'],
    adductors: ['M102.5,212 Q112,210 116,217 Q114,246 116,270 Q108,258 104,238 Z'],
    calves: ['M118,309 Q127,302 139,309 Q143,329 139,351 Q133,363 127,367 Q119,351 117,331 Z'],
  },
  back: {
    traps: ['M101,46 L108,46 Q114,62 140,66 Q124,78 115,98 Q107,114 101,124 Z'],
    shoulders: ['M139,66 Q157,64 164,81 Q167,95 162,109 Q154,104 148,96 Q145,82 139,66 Z'],
    upperBack: ['M120,80 Q133,72 145,76 Q149,92 145,106 Q132,110 118,104 Q113,94 120,80 Z'],
    triceps: ['M149,102 Q161,103 166,113 Q169,129 165,143 Q157,147 152,141 Q147,123 149,102 Z'],
    forearms: ['M153,151 Q165,147 172,153 Q178,175 176,200 Q171,205 165,203 Q157,178 153,151 Z'],
    lats: ['M114,108 Q131,112 146,110 Q146,132 141,152 Q131,170 114,180 Q109,150 114,108 Z'],
    lowerBack: ['M101.5,130 L110,127 Q114,160 116,190 L101.5,197 Z'],
    glutes: ['M101.5,200 Q124,191 147,201 Q153,223 143,241 Q127,251 109,245 Q101.5,237 101.5,222 Z'],
    hamstrings: ['M110,252 Q129,247 147,252 Q151,277 143,297 Q133,303 121,299 Q112,281 110,252 Z'],
    calves: ['M116,307 Q129,298 141,307 Q147,327 141,349 Q133,361 127,365 Q118,351 114,331 Z'],
  },
};

const MIRROR = 'translate(200,0) scale(-1,1)';

/**
 * Build the SVG markup for one view of the body.
 * `levels` maps muscle id -> heat level 0-3 (styled by CSS classes lvl-N).
 */
export function bodySvg(view, { levels = {}, interactive = true, selected = null, label = '' } = {}) {
  const paths = BODY_PATHS[view];
  const sil = [
    ...SILHOUETTE.full,
    ...SILHOUETTE.half,
    `<g transform="${MIRROR}">${SILHOUETTE.half.join('')}</g>`,
  ].join('');

  const muscles = Object.entries(paths)
    .map(([id, ds]) => {
      const shapes = ds.map((d) => `<path d="${d}"/>`).join('');
      const name = MUSCLES[id].name;
      const attrs = interactive
        ? ` data-act="muscle" role="button" tabindex="0" aria-label="${name}"`
        : '';
      const sel = selected === id ? ' is-selected' : '';
      return `<g class="muscle lvl-${levels[id] || 0}${sel}" data-muscle="${id}"${attrs}>` +
        `<title>${name}</title>${shapes}<g transform="${MIRROR}">${shapes}</g></g>`;
    })
    .join('');

  return `<svg class="body-svg" viewBox="0 0 200 400" role="group" aria-label="${label || view + ' view'}">` +
    `<g class="silhouette">${sil}</g>${muscles}</svg>`;
}
