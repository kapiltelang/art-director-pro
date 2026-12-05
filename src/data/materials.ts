import type { Option } from '../types';
import { svg, BONE, INK, defs, lin, rad, blur, turb, circle, rect, line, path, poly, dots, strokes, rng, r1 } from '../thumbs/svg';

const m = (id: string, label: string, group: string, phrase: string, inner: string, bg?: string): Option => ({
  id: `mat.${id}`,
  label,
  phrase,
  hint: group,
  tags: [group.toLowerCase()],
  thumb: svg(`mt${id}`, inner, bg),
});

const paperNoise = (id: string, r: number, g: number, b: number, freq = 0.05, a = 0.5) =>
  turb(id, freq, 4, 'fractalNoise', `<feColorMatrix values="0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  0 0 0 ${a} 0"/>`);

export const MATERIALS: Option[] = [
  // Paint
  m('oil', 'Oil Paint', 'Paint', 'rich, buttery oil paint with luminous glazes',
    rect(0, 0, 100, 100, '#2a3a4a') + strokes('oil', 60, ['#c8553d', '#e8a24a', '#f2e2b8', '#3a6a8a', '#8a2a2a'], 22, 8, (x, y) => Math.sin(y / 18) * 0.8, [0, 0, 100, 100], 0.95) + strokes('oilh', 40, ['rgba(255,255,255,0.35)'], 14, 1.2, (x, y) => Math.sin(y / 18) * 0.8)),
  m('acrylic', 'Acrylic', 'Paint', 'bold, opaque acrylic paint with crisp edges',
    rect(0, 0, 100, 100, '#f2f0ea') + rect(8, 10, 50, 36, '#ff5a5f') + rect(40, 34, 52, 30, '#087e8b', 'opacity="0.95"') + rect(16, 60, 40, 30, '#ffc857') + strokes('acr', 12, ['#3c3c3c'], 30, 1.4, () => 0.2), '#f2f0ea'),
  m('watercolor', 'Watercolour', 'Paint', 'translucent watercolour washes with soft blooms and granulation',
    defs(blur('wb', 4), paperNoise('wp', 0.95, 0.93, 0.88, 0.06, 0.35)) + rect(0, 0, 100, 100, '#fbf8f1') + `<g filter="url(#wb)" opacity="0.75">${circle(36, 40, 22, '#6aa8d8')}${circle(62, 52, 20, '#e88aa8')}${circle(46, 68, 16, '#f2c96a')}</g>` + circle(36, 40, 22, 'none', 'stroke="rgba(60,110,160,0.35)" stroke-width="1"') + rect(0, 0, 100, 100, '#000', 'filter="url(#wp)"'), '#fbf8f1'),
  m('gouache', 'Gouache', 'Paint', 'matte, velvety gouache with flat chalky colour',
    rect(0, 0, 100, 100, '#e9dfcd') + path('M0 60 Q30 44 60 58 T100 50 V100 H0Z', '#5a8a7a') + path('M0 76 Q40 64 100 74 V100 H0Z', '#d9875a') + circle(70, 28, 12, '#f2c14e') + path('M14 58 V40 L22 30 L30 40 V58Z', '#3a4a6a'), '#e9dfcd'),
  m('tempera', 'Egg Tempera', 'Paint', 'fine hatched egg tempera with luminous, jewel-like layers',
    rect(0, 0, 100, 100, '#d9c49a') + Array.from({ length: 40 }, (_, i) => line(10 + i * 2, 20, 6 + i * 2, 80, ['#a8322d', '#c8553d', '#8a2a2a'][i % 3], 0.8)).join('') + circle(50, 50, 14, '#e8d6b0', 'opacity="0.6"'), '#d9c49a'),
  m('spray', 'Spray Paint', 'Paint', 'urban spray paint with soft overspray and drips',
    defs(blur('sp', 3)) + rect(0, 0, 100, 100, '#3a3a40') + `<g filter="url(#sp)">${path('M10 60 Q40 20 60 50 T94 34', 'none', '#ff2fb3', 12)}${path('M14 80 Q50 60 90 74', 'none', '#22e0ff', 10)}</g>` + dots('spd', 80, ['#ff2fb3', '#22e0ff'], 0.3, 0.9) + line(58, 52, 58, 76, '#ff2fb3', 1.4) + line(40, 66, 40, 90, '#22e0ff', 1.2)),
  m('digital', 'Digital Painting', 'Digital', 'polished digital painting with painterly brush textures',
    defs(lin('dp', ['#1a1f3a', '#4a3a7a', '#e87a6a'])) + rect(0, 0, 100, 100, 'url(#dp)') + strokes('dig', 30, ['rgba(255,220,200,0.45)', 'rgba(140,120,255,0.4)'], 24, 5, () => -0.4) + Array.from({ length: 5 }, (_, i) => rect(70 + (i % 2) * 6, 70 + i * 5, 4, 4, ['#fff', '#e87a6a', '#4a3a7a', '#f2c14e', '#7ad8e8'][i])).join('')),
  // Drawing media
  m('ink', 'Pen & Ink', 'Ink', 'precise pen-and-ink linework with cross-hatching',
    rect(0, 0, 100, 100, '#f4efe4') + circle(50, 50, 28, 'none', 'stroke="#111" stroke-width="1.4"') + Array.from({ length: 14 }, (_, i) => line(26 + i * 3, 30 + Math.abs(7 - i) * 1.4, 26 + i * 3, 74 - Math.abs(7 - i) * 1.4, '#111', 0.6)).join('') + Array.from({ length: 8 }, (_, i) => line(40 + i * 3, 48, 52 + i * 3, 76, '#111', 0.6)).join(''), '#f4efe4'),
  m('sumi', 'Sumi-e Ink Wash', 'Ink', 'expressive sumi-e ink wash with graded tones and dry-brush strokes',
    defs(blur('sb', 1.5)) + rect(0, 0, 100, 100, '#f2ede2') + `<g filter="url(#sb)">${path('M10 90 Q30 40 50 30 T90 14', 'none', 'rgba(20,20,20,0.85)', 7)}${path('M30 70 Q50 64 70 50', 'none', 'rgba(20,20,20,0.35)', 12)}</g>` + path('M50 30 Q56 22 64 24 M58 34 Q66 30 72 34', 'none', '#111', 2) + circle(82, 20, 3, '#c8202f'), '#f2ede2'),
  m('charcoal', 'Charcoal', 'Drawing', 'smudgy charcoal with deep velvety blacks and soft blending',
    defs(turb('cn', 0.5, 3, 'fractalNoise', '<feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="0.35"/></feComponentTransfer>'), blur('cb', 2.5)) + rect(0, 0, 100, 100, '#d8d4cc') + `<g filter="url(#cb)">${circle(50, 46, 26, '#2a2a2a', 'opacity="0.8"')}${path('M10 90 Q50 70 90 90', 'none', '#1a1a1a', 10)}</g>` + strokes('chs', 30, ['rgba(20,20,20,0.6)'], 18, 2.2, () => 0.9) + rect(0, 0, 100, 100, '#000', 'filter="url(#cn)"'), '#d8d4cc'),
  m('graphite', 'Graphite Pencil', 'Drawing', 'finely rendered graphite pencil with subtle tonal gradation',
    rect(0, 0, 100, 100, '#f2f0ec') + Array.from({ length: 30 }, (_, i) => line(20 + i * 2, 76, 34 + i * 2, 24, `rgba(70,70,80,${0.2 + (i % 5) * 0.08})`, 0.5)).join('') + circle(56, 50, 20, 'none', 'stroke="#555" stroke-width="0.7"') + rect(66, 84, 30, 5, '#3a3a40', 'transform="rotate(-30 81 86)"') + poly([[92, 70], [98, 74], [96, 66]], '#e8c48a'), '#f2f0ec'),
  m('pastel', 'Soft Pastel', 'Drawing', 'powdery soft pastel with chalky blended colour',
    defs(turb('pn', 0.8, 2, 'fractalNoise', '<feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="0.25"/></feComponentTransfer>')) + rect(0, 0, 100, 100, '#4a4a5a') + strokes('pas', 90, ['#f2b8c8', '#b8d8f2', '#f2e2a8', '#c8f2d8'], 14, 5, () => 0.5, [0, 0, 100, 100], 0.6) + rect(0, 0, 100, 100, '#fff', 'filter="url(#pn)"')),
  m('colpencil', 'Coloured Pencil', 'Drawing', 'layered coloured pencil with visible directional strokes',
    rect(0, 0, 100, 100, '#faf7f0') + strokes('cp1', 120, ['#e05a4a'], 10, 0.6, () => 0.8, [10, 10, 50, 50], 0.8) + strokes('cp2', 120, ['#3a8ad8'], 10, 0.6, () => -0.8, [40, 30, 50, 50], 0.8) + strokes('cp3', 100, ['#f2b84a'], 10, 0.6, () => 0.1, [20, 50, 50, 40], 0.8), '#faf7f0'),
  // Paper & surfaces
  m('coldpress', 'Cold-Press Paper', 'Paper', 'textured cold-press paper grain',
    defs(`<filter id="cp" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.18" numOctaves="3" result="t"/><feDiffuseLighting in="t" lighting-color="#f6f1e6" surfaceScale="1.6"><feDistantLight azimuth="60" elevation="55"/></feDiffuseLighting></filter>`) + rect(0, 0, 100, 100, '#fff', 'filter="url(#cp)"') + rect(60, 0, 40, 100, 'rgba(110,160,200,0.25)'), '#f6f1e6'),
  m('washi', 'Washi Paper', 'Paper', 'delicate handmade washi paper with visible fibres',
    defs(paperNoise('wn', 0.9, 0.86, 0.78, 0.03, 0.5)) + rect(0, 0, 100, 100, '#f4ede0') + rect(0, 0, 100, 100, '#000', 'filter="url(#wn)"') + strokes('wf', 60, ['rgba(150,120,80,0.5)', 'rgba(255,255,255,0.8)'], 14, 0.5, (x, y) => (x * y) % 6) + path('M0 92 L10 88 L18 94 L30 89 L44 95 L58 88 L70 94 L84 89 L100 93 V100 H0Z', '#2a2a2a'), '#f4ede0'),
  m('toned', 'Toned Paper', 'Paper', 'mid-tone toned paper with white chalk highlights',
    rect(0, 0, 100, 100, '#9a8a74') + circle(50, 50, 24, 'none', 'stroke="#2a2420" stroke-width="1.2"') + path('M36 38 Q44 30 54 32', 'none', '#fff', 3) + strokes('tc', 20, ['#2a2420'], 12, 0.6, () => 0.8, [50, 50, 24, 24]), '#9a8a74'),
  m('canvas', 'Linen Canvas', 'Paper', 'primed linen canvas with a subtle weave',
    rect(0, 0, 100, 100, '#d8c8a8') + Array.from({ length: 34 }, (_, i) => line(0, i * 3, 100, i * 3, 'rgba(120,100,70,0.35)', 1.2) + line(i * 3, 0, i * 3, 100, 'rgba(255,255,255,0.25)', 1)).join('') + rect(0, 0, 100, 6, '#6b5a3a') + rect(0, 0, 6, 100, '#6b5a3a'), '#d8c8a8'),
  // Photography
  m('film35', '35mm Film', 'Photography', 'analogue 35mm film photography with natural grain and halation',
    rect(0, 0, 100, 100, '#111') + rect(0, 16, 100, 68, '#d9874a') + defs(lin('fp', ['#e8a86a', '#5a3a4a'])) + rect(0, 16, 100, 68, 'url(#fp)') + circle(64, 44, 10, '#fff2c8') + circle(64, 44, 16, 'none', 'stroke="rgba(255,120,80,0.5)" stroke-width="3"') + Array.from({ length: 10 }, (_, i) => rect(4 + i * 10, 4, 5, 7, '#e8e2d6', 'rx="1"') + rect(4 + i * 10, 89, 5, 7, '#e8e2d6', 'rx="1"')).join('')),
  m('medium', 'Medium Format', 'Photography', 'medium-format photography with creamy shallow depth of field',
    defs(blur('mb', 3), lin('mf', ['#c8d8c8', '#8aa89a'])) + rect(0, 0, 100, 100, 'url(#mf)') + `<g filter="url(#mb)">${dots('bok', 12, ['#fff', '#f2e2b8'], 4, 9)}</g>` + circle(50, 54, 18, '#d9a07a') + rect(4, 4, 92, 92, 'none', 'stroke="#111" stroke-width="3"') + [[4, 4], [96, 4], [4, 96], [96, 96]].map(([x, y]) => circle(x, y, 2, '#111')).join('')),
  m('longexp', 'Long Exposure', 'Photography', 'long-exposure photography with silky motion trails',
    rect(0, 0, 100, 100, '#0a0e1e') + Array.from({ length: 8 }, (_, i) => path(`M-10 ${70 - i * 2} Q50 ${40 - i * 4} 110 ${60 - i * 3}`, 'none', i % 2 ? '#ff4a3a' : '#fff2c8', 1.2, 'opacity="0.85"')).join('') + Array.from({ length: 6 }, (_, i) => path(`M50 50 m${-10 - i * 6} 0 a${10 + i * 6} ${10 + i * 6} 0 0 1 ${20 + i * 12} 0`, 'none', 'rgba(200,220,255,0.5)', 0.6)).join('')),
  m('macro', 'Macro Photography', 'Photography', 'extreme macro photography with microscopic detail',
    defs(blur('mc', 2.5)) + rect(0, 0, 100, 100, '#1f3a1f') + `<g filter="url(#mc)">${circle(20, 20, 16, '#3a6a2a')}${circle(84, 80, 20, '#2a5a2a')}</g>` + path('M0 70 Q50 40 100 56', 'none', '#6aa84a', 10) + circle(48, 48, 9, 'rgba(220,240,255,0.6)', 'stroke="#fff" stroke-width="0.8"') + circle(45, 45, 2.4, '#fff')),
  m('cyanotype', 'Cyanotype', 'Photography', 'Prussian-blue cyanotype print with ghostly botanical silhouettes',
    rect(0, 0, 100, 100, '#1a3f7a') + path('M50 96 V30 M50 70 Q34 60 26 44 M50 56 Q66 48 74 32 M50 42 Q40 30 42 18', 'none', '#e8eef8', 2) + [[26, 44], [74, 32], [42, 18], [60, 80]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="4" fill="#e8eef8" opacity="0.9" transform="rotate(${x - 50} ${x} ${y})"/>`).join('')),
  // 3D & craft
  m('render3d', '3D Render', '3D', 'physically based 3D render with global illumination and subsurface detail',
    defs(rad('r3', ['#ffffff', '#8ab8ff', '#1a2a6a'], 0.35, 0.3, 0.7), lin('fl', ['#2a2a3a', '#0e0e16'])) + rect(0, 0, 100, 100, 'url(#fl)') + `<ellipse cx="50" cy="80" rx="28" ry="5" fill="rgba(0,0,0,0.6)"/>` + circle(50, 52, 26, 'url(#r3)') + poly([[76, 58], [92, 66], [92, 84], [76, 76]], '#e86a5a') + poly([[76, 58], [86, 52], [100, 60], [92, 66]], '#ff9a8a')),
  m('clay', 'Claymation', '3D', 'handmade claymation with fingerprint-textured plasticine',
    rect(0, 0, 100, 100, '#f2d8a8') + `<ellipse cx="50" cy="60" rx="26" ry="24" fill="#e8743a"/>` + circle(40, 54, 6, '#fff') + circle(60, 54, 6, '#fff') + circle(41, 55, 3, '#111') + circle(61, 55, 3, '#111') + path('M42 70 Q50 76 58 70', 'none', '#7a2a1a', 2.4) + strokes('fp', 14, ['rgba(120,40,10,0.25)'], 6, 0.8, (x) => x / 7, [30, 40, 40, 40]), '#f2d8a8'),
  m('papercut', 'Layered Papercut', 'Craft', 'layered papercut craft with soft drop shadows',
    rect(0, 0, 100, 100, '#1f3a5a') + ['#2a5a7a', '#3a7a8a', '#5aa09a', '#9ac8a8', '#e8e2c8'].map((c, i) => path(`M0 ${40 + i * 12} Q25 ${30 + i * 12} 50 ${40 + i * 12} T100 ${38 + i * 12} V100 H0Z`, c, '', 0, 'style="filter:drop-shadow(0 -1.5px 1.5px rgba(0,0,0,.45))"')).join('') + circle(72, 22, 8, '#f2e2b8')),
  m('linocut', 'Linocut Print', 'Print', 'bold carved linocut printmaking with rough ink texture',
    rect(0, 0, 100, 100, '#f2ead8') + rect(8, 8, 84, 84, '#111') + path('M8 70 Q30 56 50 66 T92 60 V92 H8Z', '#f2ead8') + Array.from({ length: 10 }, (_, i) => path(`M${12 + i * 8} 80 q4 -6 8 0`, 'none', '#111', 1.6)).join('') + circle(66, 32, 10, '#c8202f') + Array.from({ length: 8 }, (_, i) => line(20 + i * 3, 20, 26 + i * 3, 46, '#f2ead8', 0.8)).join(''), '#f2ead8'),
  m('woodblock', 'Woodblock Print', 'Print', 'Japanese woodblock printing with visible wood grain and flat registered colour',
    rect(0, 0, 100, 100, '#e9d9b8') + Array.from({ length: 18 }, (_, i) => path(`M0 ${i * 6} Q30 ${i * 6 + 3} 60 ${i * 6 - 2} T100 ${i * 6 + 1}`, 'none', 'rgba(120,80,40,0.18)', 1)).join('') + rect(10, 50, 80, 40, '#3a6a8a', 'opacity="0.9"') + poly([[20, 50], [50, 18], [80, 50]], '#6a8a5a', 'opacity="0.9"') + poly([[42, 26], [50, 18], [58, 26]], '#fff'), '#e9d9b8'),
  m('risograph', 'Risograph', 'Print', 'grainy risograph print with misregistered fluorescent inks',
    rect(0, 0, 100, 100, '#f6f2ea') + circle(44, 46, 24, '#ff48b0', 'opacity="0.85" style="mix-blend-mode:multiply"') + circle(56, 54, 24, '#0078bf', 'opacity="0.85" style="mix-blend-mode:multiply"') + dots('rg', 160, ['rgba(255,255,255,0.6)'], 0.3, 0.7, [20, 22, 60, 56]), '#f6f2ea'),
  m('mosaic', 'Mosaic', 'Craft', 'glittering mosaic tesserae with grout lines',
    rect(0, 0, 100, 100, '#5a5246') + Array.from({ length: 100 }, (_, i) => { const r = rng('mos' + i); const x = (i % 10) * 10, y = Math.floor(i / 10) * 10; const d = Math.hypot(x - 45, y - 45); const c = d < 22 ? ['#f2c14e', '#e8a23a', '#fff0b0'][i % 3] : ['#2a6a8a', '#3a8aa8', '#1a4a6a'][i % 3]; return rect(x + 1 + r() * 0.8, y + 1 + r() * 0.8, 8, 8, c, 'rx="1"'); }).join('')),
  m('stainedglass', 'Stained Glass', 'Craft', 'luminous stained glass with bold lead came outlines',
    rect(0, 0, 100, 100, '#111') + [[[0, 0], [50, 0], [40, 40], [0, 30]], [[50, 0], [100, 0], [100, 36], [40, 40]], [[0, 30], [40, 40], [30, 100], [0, 100]], [[40, 40], [100, 36], [100, 100], [70, 70]], [[40, 40], [70, 70], [100, 100], [30, 100]]].map((p, i) => poly(p, ['#c0392b', '#2e86c1', '#f1c40f', '#27ae60', '#8e44ad'][i], 'stroke="#111" stroke-width="3" opacity="0.92"')).join('') + circle(48, 52, 10, '#f39c12', 'stroke="#111" stroke-width="3"')),
  m('embroidery', 'Embroidery', 'Craft', 'hand embroidery with satin-stitch thread texture',
    rect(0, 0, 100, 100, '#e8e0d0') + circle(50, 50, 40, 'none', 'stroke="#a8784a" stroke-width="5"') + Array.from({ length: 22 }, (_, i) => line(36 + i * 1.3, 34 + Math.abs(11 - i) * 0.9, 36 + i * 1.3, 66 - Math.abs(11 - i) * 0.9, i % 2 ? '#c0392b' : '#e05a4a', 1.2)).join('') + Array.from({ length: 10 }, (_, i) => line(50 + i * 2, 66, 54 + i * 2, 82, '#2a7a4a', 1.2)).join(''), '#e8e0d0'),
];

export const MATERIAL_INDEX: Record<string, Option> = Object.fromEntries(MATERIALS.map((x) => [x.id, x]));
export const MATERIAL_GROUPS = Array.from(new Set(MATERIALS.map((x) => x.hint as string)));
