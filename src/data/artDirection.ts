import { withImages } from '../thumbs/images';
import type { Option } from '../types';
import { svg, GOLD, BONE, INK, defs, lin, rad, blur, turb, circle, rect, line, path, poly, text, dots, strokes, rng, r1 } from '../thumbs/svg';

const G = GOLD;
const DIM = 'rgba(217,178,111,0.35)';
const dash = 'stroke-dasharray="3 3"';

export interface ADCategory {
  id: string;
  label: string;
  blurb: string;
  /** Prompt sentence group: structure | narrative | surface | constraint */
  group: 'structure' | 'narrative' | 'surface' | 'constraint';
  single?: boolean;
  options: Option[];
}

const o = (cat: string, id: string, label: string, phrase: string, inner: string, bg?: string, hint?: string): Option => ({
  id: `${cat}.${id}`,
  label,
  phrase,
  hint,
  thumb: svg(`ad${cat}${id}`, inner, bg),
});

// ---------- Composition ----------
const grid3 = [33.3, 66.6].map((v) => line(v, 0, v, 100, DIM, 0.8, dash) + line(0, v, 100, v, DIM, 0.8, dash)).join('');
const composition: Option[] = [
  o('comp', 'thirds', 'Rule of Thirds', 'composed on the rule of thirds with the subject on a strong intersection',
    grid3 + line(0, 72, 100, 72, BONE, 0.8, 'opacity="0.4"') + circle(66.6, 33.3, 9, G) + circle(66.6, 33.3, 14, 'none', `stroke="${G}" stroke-width="0.8"`)),
  o('comp', 'golden', 'Golden Spiral', 'arranged along a golden-ratio spiral',
    rect(6, 19, 88, 54.4, 'none', `stroke="${DIM}"`) + line(60.4, 19, 60.4, 73.4, DIM) + line(60.4, 52.6, 94, 52.6, DIM) + line(73.2, 52.6, 73.2, 73.4, DIM) +
      path('M6 73.4 A54.4 54.4 0 0 1 60.4 19 A33.6 33.6 0 0 1 94 52.6 A20.8 20.8 0 0 1 73.2 73.4 A12.8 12.8 0 0 1 60.4 60.6 A8 8 0 0 1 68.4 52.6', 'none', G, 1.6) + circle(68, 60, 3.5, BONE)),
  o('comp', 'centered', 'Centered Symmetry', 'with a centred, perfectly symmetrical composition',
    line(50, 0, 50, 100, DIM, 0.8, dash) + poly([[50, 18], [72, 80], [28, 80]], 'none', `stroke="${G}" stroke-width="1.2"`) + circle(50, 50, 10, G) + rect(10, 30, 10, 40, BONE, 'opacity="0.5"') + rect(80, 30, 10, 40, BONE, 'opacity="0.5"')),
  o('comp', 'diagonal', 'Dynamic Diagonal', 'built on a dynamic diagonal composition',
    line(0, 100, 100, 0, DIM, 0.8, dash) + poly([[0, 88], [88, 0], [100, 0], [100, 12], [12, 100], [0, 100]], G, 'opacity="0.25"') + circle(28, 72, 7, BONE) + circle(50, 50, 5, G) + circle(72, 28, 9, G)),
  o('comp', 'triangle', 'Triangular', 'with a stable triangular composition',
    poly([[50, 14], [86, 84], [14, 84]], 'rgba(217,178,111,0.12)', `stroke="${G}" stroke-width="1.2"`) + circle(50, 18, 7, BONE) + circle(20, 80, 7, G) + circle(80, 80, 7, G)),
  o('comp', 'frame', 'Frame within Frame', 'using a frame-within-a-frame to enclose the subject',
    rect(8, 8, 84, 84, '#2a2433') + path('M28 92 V45 A22 22 0 0 1 72 45 V92 Z', '#0b0a0e', G, 1.2) + circle(50, 66, 7, BONE) + rect(46, 72, 8, 18, BONE)),
  o('comp', 'negative', 'Negative Space', 'with generous negative space around a small subject',
    rect(0, 0, 100, 100, '#1d1a22') + circle(78, 80, 4, G) + line(78, 84, 78, 92, G, 1.2) + line(6, 92, 94, 92, DIM, 0.8)),
  o('comp', 'radial', 'Radial Burst', 'with a radial composition bursting outward from the centre',
    Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return line(50, 50, 50 + Math.cos(a) * 60, 50 + Math.sin(a) * 60, i % 2 ? DIM : G, i % 2 ? 0.8 : 1.4); }).join('') + circle(50, 50, 10, BONE)),
  o('comp', 'leading', 'Leading Lines', 'with strong leading lines drawing the eye to the subject',
    [0, 20, 80, 100].map((x) => line(x, 100, 50, 45, G, 1.2)).join('') + line(0, 45, 100, 45, DIM) + circle(50, 40, 5, BONE)),
];

// ---------- Focal point ----------
const focal: Option[] = [
  o('focal', 'dominant', 'Single Dominant', 'with a single dominant focal point',
    dots('fdom', 24, ['#4a4452', '#5b5463'], 1.5, 3) + circle(50, 50, 16, G) + circle(50, 50, 22, 'none', `stroke="${G}" stroke-width="0.6" opacity="0.6"`)),
  o('focal', 'offcenter', 'Off-Centre Target', 'with an intriguing off-centre focal point',
    [24, 16, 9].map((r, i) => circle(32, 64, r, 'none', `stroke="${i === 2 ? G : DIM}" stroke-width="1.2"`)).join('') + circle(32, 64, 4, G) + line(32, 30, 32, 98, DIM, 0.6, dash) + line(0, 64, 100, 64, DIM, 0.6, dash)),
  o('focal', 'light', 'Pool of Light', 'with the focal point isolated by a pool of light',
    defs(rad('p', ['#f5e1b0', '#6b5636', '#0b0a0e'], 0.5, 0.55, 0.45)) + rect(0, 0, 100, 100, 'url(#p)') + path('M44 70 Q50 40 56 70 Z', INK) + circle(50, 42, 5, INK), '#0b0a0e'),
  o('focal', 'colour', 'Accent Colour', 'with the focal point singled out by a vivid accent colour',
    Array.from({ length: 16 }, (_, i) => circle(17 + (i % 4) * 22, 17 + Math.floor(i / 4) * 22, 7, i === 9 ? '#d8452f' : '#5d5864')).join('')),
  o('focal', 'hierarchy', 'Visual Hierarchy', 'with a clear hierarchy of primary and secondary focal points',
    circle(36, 42, 18, G) + circle(72, 30, 10, BONE, 'opacity="0.8"') + circle(70, 74, 6, BONE, 'opacity="0.5"') + text(36, 46, '1', INK, 12) + text(72, 34, '2', INK, 9)),
  o('focal', 'selective', 'Selective Focus', 'with shallow depth of field isolating a razor-sharp subject',
    defs(blur('b', 3.5)) + `<g filter="url(#b)">${dots('fsel', 14, ['#8a7a63', '#5b6b7a', '#9b6b5a'], 5, 11)}</g>` + circle(50, 50, 12, BONE) + circle(50, 50, 12, 'none', `stroke="${G}" stroke-width="1.5"`)),
  o('focal', 'gaze', 'Directed Gaze', "with the subject's gaze directing attention across the frame",
    circle(24, 50, 12, BONE) + circle(30, 48, 2, INK) + line(36, 48, 78, 40, G, 1, dash) + poly([[82, 34], [85, 41], [92, 42], [86, 46], [88, 53], [82, 49], [76, 53], [78, 46], [72, 42], [79, 41]], G)),
];

// ---------- Visual flow ----------
const flow: Option[] = [
  o('flow', 'scurve', 'S-Curve', 'guided through the frame by a graceful S-curve',
    path('M20 96 C 90 80, 10 50, 60 34 S 70 8, 84 4', 'none', G, 2.2) + [[30, 88], [48, 56], [70, 22]].map(([x, y]) => circle(x, y, 2.5, BONE)).join('')),
  o('flow', 'z', 'Z-Pattern', 'following a Z-pattern reading path',
    path('M14 18 H86 L14 82 H86', 'none', G, 2) + [[14, 18], [86, 18], [14, 82], [86, 82]].map(([x, y]) => circle(x, y, 5, BONE)).join('')),
  o('flow', 'circular', 'Circular Flow', 'with circular flow that keeps the eye moving around the frame',
    path('M50 16 A34 34 0 1 1 22 30', 'none', G, 2) + poly([[16, 26], [28, 24], [24, 36]], G) + [0, 1, 2, 3].map((i) => circle(50 + Math.cos(i * 1.57) * 34, 50 + Math.sin(i * 1.57) * 34, 3, BONE)).join('')),
  o('flow', 'zigzag', 'Zig-Zag Energy', 'with energetic zig-zag movement',
    path('M8 80 L24 26 L40 74 L56 22 L72 70 L92 18', 'none', G, 2.4) + path('M8 92 L24 38 L40 86 L56 34 L72 82 L92 30', 'none', DIM, 1)),
  o('flow', 'spiral', 'Inward Spiral', 'spiralling inward toward the subject',
    path(Array.from({ length: 90 }, (_, i) => { const t = i / 89, a = t * Math.PI * 6, rr = 42 * (1 - t) + 3; return `${i ? 'L' : 'M'}${r1(50 + Math.cos(a) * rr)} ${r1(50 + Math.sin(a) * rr)}`; }).join(' '), 'none', G, 1.6) + circle(50, 50, 4, BONE)),
  o('flow', 'rhythm', 'Rhythm & Repetition', 'with rhythmic repetition of shapes',
    [20, 34, 48, 34, 20, 34, 48].map((h, i) => rect(8 + i * 12.5, 80 - h, 7, h, i % 3 === 2 ? G : BONE, i % 3 === 2 ? '' : 'opacity="0.6"')).join('') + line(4, 82, 96, 82, DIM)),
  o('flow', 'sweep', 'Diagonal Sweep', 'with a sweeping diagonal movement across the frame',
    [0, 10, 20, 30].map((d) => path(`M${-10 + d} 100 Q ${40 + d} ${60 - d / 2}, ${110} ${10 + d}`, 'none', d === 10 ? G : DIM, d === 10 ? 2.2 : 1)).join('')),
];

// ---------- Spatial design ----------
const space: Option[] = [
  o('space', 'layered', 'Layered Depth', 'with layered foreground, midground and background depth',
    rect(0, 0, 100, 100, '#3a3448') + path('M0 50 Q30 30 60 46 T100 40 V100 H0Z', '#6f6580') + path('M0 66 Q40 50 70 64 T100 60 V100 H0Z', '#9c8a6a') + path('M0 82 Q30 70 55 82 T100 78 V100 H0Z', G)),
  o('space', 'atmospheric', 'Atmospheric Haze', 'with deep atmospheric perspective fading into haze',
    defs(lin('s', ['#c9c3cf', '#8d8a9e'])) + rect(0, 0, 100, 100, 'url(#s)') + ['#aaa6b8', '#8c879e', '#6b6680', '#45405a'].map((c, i) => path(`M0 ${44 + i * 13} L${15 + i * 9} ${36 + i * 13} L${40 + i * 5} ${46 + i * 13} L${70 - i * 4} ${34 + i * 13} L100 ${44 + i * 13} V100 H0Z`, c)).join('')),
  o('space', 'flat', 'Flat Planes', 'with flat, graphic planes and minimal depth',
    rect(0, 0, 100, 55, '#2f5d62') + rect(0, 55, 100, 45, '#d9b26f') + circle(64, 40, 18, '#c8553d') + rect(14, 30, 24, 50, BONE)),
  o('space', 'shallow', 'Shallow Stage', 'staged within a shallow, intimate space',
    poly([[0, 0], [100, 0], [82, 20], [18, 20]], '#24202c') + poly([[0, 100], [100, 100], [82, 76], [18, 76]], '#3b3445') + rect(18, 20, 64, 56, '#2e2836') + circle(50, 48, 10, G) + rect(42, 56, 16, 20, G)),
  o('space', 'vast', 'Vast Scale', 'conveying a vast, open sense of scale',
    defs(lin('v', ['#1b2440', '#5a4a6e', '#d99b6c'])) + rect(0, 0, 100, 100, 'url(#v)') + rect(0, 82, 100, 18, '#1a1720') + line(51, 76, 51, 82, BONE, 1.2) + circle(51, 75, 1.4, BONE)),
  o('space', 'compressed', 'Telephoto Compression', 'with compressed, telephoto-flattened layers',
    ['#e8c48a', '#c99a5e', '#a5733f', '#7b4f2c', '#4e3220'].map((c, i) => path(`M0 ${30 + i * 9} Q25 ${22 + i * 9} 50 ${30 + i * 9} T100 ${28 + i * 9} V100 H0Z`, c)).join('') + circle(70, 24, 12, '#f4e3c0')),
  o('space', 'overlap', 'Overlapping Forms', 'with overlapping translucent forms that build depth',
    circle(38, 44, 24, '#5b8fa8', 'opacity="0.7"') + circle(60, 44, 24, '#d9b26f', 'opacity="0.7"') + circle(49, 64, 24, '#b5546a', 'opacity="0.7"')),
];

// ---------- Perspective ----------
const perspective: Option[] = [
  o('persp', 'eye', 'Eye Level', 'seen at natural eye level',
    rect(0, 50, 100, 50, '#2b2632') + line(0, 50, 100, 50, G, 1) + circle(50, 38, 6, BONE) + rect(45, 44, 10, 24, BONE) + path('M8 46 L14 50 L8 54', 'none', G, 1.2)),
  o('persp', 'low', "Worm's-Eye", "from a low worm's-eye angle looking up",
    poly([[20, 100], [80, 100], [62, 10], [38, 10]], '#4a4258', `stroke="${G}" stroke-width="0.8"`) + [30, 50, 70].map((y) => line(20 + (100 - y) * 0.2, y, 80 - (100 - y) * 0.2, y, DIM, 0.8)).join('') + path('M50 96 L50 80 M44 86 L50 80 L56 86', 'none', G, 1.6)),
  o('persp', 'high', "Bird's-Eye", "from a high bird's-eye view looking down",
    rect(0, 0, 100, 100, '#2a3a2e') + [20, 40, 60, 80].map((v) => line(v, 0, v, 100, DIM, 0.6) + line(0, v, 100, v, DIM, 0.6)).join('') + circle(50, 50, 5, BONE) + circle(53, 53, 5, 'rgba(0,0,0,0.5)') + circle(50, 50, 5, BONE)),
  o('persp', 'onepoint', 'One-Point', 'in one-point perspective',
    rect(36, 36, 28, 28, '#1b1820', `stroke="${G}" stroke-width="0.8"`) + [[0, 0, 36, 36], [100, 0, 64, 36], [0, 100, 36, 64], [100, 100, 64, 64]].map(([a, b, c, d]) => line(a, b, c, d, G, 1)).join('') + [12, 24].map((d) => rect(d, d, 100 - 2 * d, 100 - 2 * d, 'none', `stroke="${DIM}" stroke-width="0.6"`)).join('') + circle(50, 50, 1.6, BONE)),
  o('persp', 'twopoint', 'Two-Point', 'in two-point perspective',
    line(0, 46, 100, 46, DIM, 0.8) + poly([[50, 20], [80, 34], [80, 72], [50, 86]], '#5a5066') + poly([[50, 20], [20, 34], [20, 72], [50, 86]], '#3b3445') + [[50, 20, 100, 46], [50, 20, 0, 46], [50, 86, 100, 46], [50, 86, 0, 46]].map(([a, b, c, d]) => line(a, b, c, d, G, 0.6, dash)).join('')),
  o('persp', 'threepoint', 'Three-Point', 'in dramatic three-point perspective',
    poly([[50, 2], [86, 70], [50, 96], [14, 70]], 'none', '') + poly([[50, 4], [50, 96], [14, 72]], '#3b3445') + poly([[50, 4], [50, 96], [86, 72]], '#5a5066') + line(50, 4, 50, 96, G, 1) + [40, 60, 80].map((y) => line(14 + (y - 4) * 0, y * 0.95, 86, y * 0.95, 'none')).join('') + line(14, 72, 50, 4, G, 0.8) + line(86, 72, 50, 4, G, 0.8)),
  o('persp', 'iso', 'Isometric', 'in clean isometric projection',
    poly([[50, 20], [80, 37], [50, 54], [20, 37]], G) + poly([[20, 37], [50, 54], [50, 88], [20, 71]], '#8a6e42') + poly([[80, 37], [50, 54], [50, 88], [80, 71]], '#5e4a2c')),
  o('persp', 'fisheye', 'Fisheye', 'through an ultra-wide fisheye lens',
    circle(50, 50, 46, '#221e29', `stroke="${G}" stroke-width="1"`) + [-30, -15, 0, 15, 30].map((d) => path(`M${50 + d} 4 Q${50 + d * 1.9} 50 ${50 + d} 96`, 'none', DIM, 0.8) + path(`M4 ${50 + d} Q50 ${50 + d * 1.9} 96 ${50 + d}`, 'none', DIM, 0.8)).join('') + circle(50, 50, 6, BONE)),
  o('persp', 'dutch', 'Dutch Angle', 'with a tilted Dutch angle',
    `<g transform="rotate(-16 50 50)">${rect(10, 18, 80, 64, '#2b2632', `stroke="${G}" stroke-width="1"`)}${line(10, 58, 90, 58, G, 1)}${rect(44, 34, 12, 24, BONE)}${circle(50, 30, 5, BONE)}</g>`),
  o('persp', 'overhead', 'Top-Down Flat Lay', 'as a top-down flat lay',
    rect(0, 0, 100, 100, '#3a2f2a') + circle(32, 34, 14, BONE) + circle(32, 34, 9, '#6b4a33') + rect(56, 18, 28, 36, '#d9cdb5', 'transform="rotate(8 70 36)"') + rect(20, 62, 40, 6, G, 'transform="rotate(-12 40 65)"') + circle(74, 74, 9, '#7a9a6a')),
  o('persp', 'closeup', 'Extreme Close-Up', 'as an intimate extreme close-up',
    path('M-10 52 Q50 0 110 52 Q50 104 -10 52Z', BONE) + circle(50, 52, 24, '#5b7f8f') + circle(50, 52, 11, INK) + circle(56, 45, 4, '#fff')),
];

// ---------- Storytelling ----------
const story: Option[] = [
  o('story', 'before', 'The Moment Before', 'capturing the charged moment just before something happens',
    rect(0, 64, 74, 36, '#4a3a2c') + `<g transform="rotate(28 72 52)">${path('M64 30 L80 30 L77 62 L67 62 Z', 'rgba(239,230,214,0.25)', BONE, 1)}${rect(66, 44, 12, 17, '#5b8fa8', 'opacity="0.7"')}</g>` + circle(86, 82, 1.6, '#5b8fa8') + circle(90, 90, 1.2, '#5b8fa8')),
  o('story', 'aftermath', 'Quiet Aftermath', 'showing the quiet aftermath of an event',
    rect(0, 70, 100, 30, '#2b2632') + Array.from({ length: 9 }, (_, i) => { const r = rng('aft' + i); const x = 10 + r() * 80, y = 72 + r() * 22; return poly([[x, y], [x + 4 + r() * 6, y + 1], [x + 2, y + 4 + r() * 3]], i % 3 ? BONE : G, 'opacity="0.8"'); }).join('') + path('M30 70 Q34 40 30 20 M40 70 Q46 46 52 30', 'none', DIM, 1.2)),
  o('story', 'journey', 'Epic Journey', 'suggesting an epic journey toward a distant goal',
    rect(0, 0, 100, 60, '#1f2338') + poly([[50, 22], [66, 60], [34, 60]], '#5a5f7a') + poly([[70, 34], [90, 60], [52, 60]], '#454a64') + rect(0, 60, 100, 40, '#2b2a24') + path('M20 100 Q60 86 40 76 T52 62', 'none', G, 2) + circle(50, 16, 2.5, BONE) + circle(26, 92, 2, BONE)),
  o('story', 'mystery', 'Unseen Mystery', 'hinting at an unseen mystery just out of frame',
    rect(0, 0, 100, 100, '#0d0c10') + rect(30, 14, 40, 76, '#1f1b26') + poly([[54, 14], [70, 14], [70, 90], [54, 90]], '#2b2633') + poly([[52, 14], [56, 14], [100, 100], [60, 100]], 'rgba(245,225,176,0.35)') + rect(52, 14, 3, 76, '#f5e1b0')),
  o('story', 'juxta', 'Juxtaposition', 'built on a striking juxtaposition of opposites',
    rect(0, 0, 50, 100, '#0b0a0e') + rect(50, 0, 50, 100, BONE) + circle(25, 50, 14, BONE) + rect(62, 36, 26, 28, '#0b0a0e')),
  o('story', 'symbol', 'Layered Symbolism', 'rich with layered symbolism',
    circle(50, 40, 22, 'none', `stroke="${G}" stroke-width="1.5"`) + circle(50, 36, 7, G) + poly([[46, 42], [54, 42], [57, 64], [43, 64]], G) + [0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return circle(50 + Math.cos(a) * 32, 40 + Math.sin(a) * 32, 2, BONE); }).join('') + line(20, 86, 80, 86, DIM)),
  o('story', 'solitude', 'Solitude', 'telling a story of solitude and introspection',
    defs(lin('n', ['#0f1428', '#2a2f4a'])) + rect(0, 0, 100, 100, 'url(#n)') + circle(72, 24, 9, '#e8e2cf') + rect(0, 80, 100, 20, '#0b0a12') + circle(40, 70, 3, BONE) + rect(38.5, 73, 3, 8, BONE)),
  o('story', 'connection', 'Human Connection', 'centred on an emotional connection between characters',
    circle(30, 40, 9, BONE) + path('M18 90 Q30 54 42 90', BONE) + circle(70, 40, 9, G) + path('M58 90 Q70 54 82 90', G) + path('M40 62 Q50 52 60 62', 'none', '#d8452f', 2) + path('M47 30 C47 26 53 26 53 30 C53 34 50 36 50 38 C50 36 47 34 47 30Z', '#d8452f')),
];

// ---------- Style integration ----------
const integration: Option[] = [
  o('integ', 'seamless', 'Seamless Blend', 'with every stylistic influence blended seamlessly into one cohesive visual language',
    defs(lin('m', ['#5b8fa8', '#d9b26f', '#b5546a'], 1, 0)) + rect(0, 0, 100, 100, 'url(#m)') + dots('seam', 40, ['rgba(255,255,255,0.35)'], 1, 2.4, [0, 0, 40, 100]) + Array.from({ length: 6 }, (_, i) => line(64 + i * 6, 0, 64 + i * 6, 100, 'rgba(0,0,0,0.25)', 2)).join('')),
  o('integ', 'collage', 'Mixed-Media Collage', 'with styles layered as a mixed-media collage',
    rect(8, 10, 46, 40, '#c9b38a', 'transform="rotate(-6 31 30)"') + rect(40, 24, 50, 36, '#5b8fa8', 'transform="rotate(5 65 42)"') + rect(18, 52, 44, 38, '#b5546a', 'transform="rotate(3 40 71)"') + dots('col', 18, [INK], 1, 1.6, [22, 56, 36, 30]) + Array.from({ length: 5 }, (_, i) => line(46, 30 + i * 6, 84, 34 + i * 6, 'rgba(255,255,255,0.5)', 1)).join('')),
  o('integ', 'split', 'Split Treatment', 'with a deliberate split between two stylistic treatments',
    defs(lin('sp', ['#2f5d62', '#89b0ae'])) + rect(0, 0, 50, 100, 'url(#sp)') + circle(50, 50, 26, '#d9b26f', 'clip-path="none"') + rect(50, 0, 50, 100, '#1b1820') + poly([[50, 24], [76, 40], [70, 70], [50, 76]], '#c8553d') + poly([[50, 24], [76, 40], [60, 50]], '#e08a5f') + poly([[60, 50], [76, 40], [70, 70]], '#8f3a2a') + line(50, 0, 50, 100, BONE, 1)),
  o('integ', 'double', 'Double Exposure', 'using a double-exposure overlay of styles',
    circle(42, 40, 18, '#5b8fa8', 'opacity="0.75"') + path('M18 100 Q42 50 66 100Z', '#5b8fa8', 'none', 1, 'opacity="0.75"') + poly([[44, 70], [62, 34], [80, 70]], '#d9b26f', 'opacity="0.7"') + poly([[60, 70], [76, 44], [96, 70]], '#b5546a', 'opacity="0.6"')),
  o('integ', 'accent', 'Decorative Accents', 'with the secondary style used only as decorative accents',
    rect(10, 10, 80, 80, '#2a2433') + rect(10, 10, 80, 80, 'none', `stroke="${G}" stroke-width="3" stroke-dasharray="1 4"`) + [[10, 10], [90, 10], [10, 90], [90, 90]].map(([x, y]) => circle(x, y, 6, G)).join('') + circle(50, 50, 14, BONE, 'opacity="0.7"')),
  o('integ', 'subjectbg', 'Subject vs Background', 'with the subject and background rendered in contrasting styles',
    Array.from({ length: 10 }, (_, i) => line(0, i * 10 + 5, 100, i * 10 + 5, i % 2 ? '#c8553d' : '#2f5d62', 6)).join('') + circle(50, 40, 14, BONE) + path('M28 100 Q50 50 72 100Z', BONE)),
];

// ---------- Creative intention ----------
const intention: Option[] = [
  o('intent', 'awe', 'Awe & Wonder', 'intended to evoke awe and wonder',
    defs(rad('a', ['#fff3d0', '#d9b26f', '#1a1426'], 0.5, 0.35, 0.6)) + rect(0, 0, 100, 100, 'url(#a)') + rect(0, 86, 100, 14, '#0e0c12') + circle(50, 82, 1.6, '#0e0c12') + line(50, 83, 50, 87, '#0e0c12', 1.2)),
  o('intent', 'tender', 'Tender Intimacy', 'with a feeling of tender intimacy',
    defs(rad('t', ['#f2b8a0', '#6b3a3a'], 0.5, 0.5, 0.6)) + rect(0, 0, 100, 100, 'url(#t)') + circle(42, 50, 16, '#f7e4d4', 'opacity="0.9"') + circle(60, 52, 14, '#f7e4d4', 'opacity="0.7"')),
  o('intent', 'provoke', 'Provoke Thought', 'designed to provoke thought and unsettle expectations',
    rect(20, 20, 60, 60, BONE) + path('M50 20 L44 38 L56 50 L46 64 L54 80', 'none', INK, 2) + circle(72, 28, 3, '#d8452f')),
  o('intent', 'celebrate', 'Celebrate Joy', 'made to celebrate beauty and joy',
    dots('cel', 50, ['#f2c14e', '#e86a92', '#5bc0be', '#f7f7f2'], 1, 3) + Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return line(50 + Math.cos(a) * 10, 50 + Math.sin(a) * 10, 50 + Math.cos(a) * 26, 50 + Math.sin(a) * 26, G, 2); }).join('')),
  o('intent', 'editorial', 'Editorial Clarity', 'with the clarity of a high-end editorial image',
    rect(0, 0, 100, 100, '#e9e4da') + rect(10, 10, 48, 80, '#3d3a44') + circle(34, 40, 10, '#e9e4da') + rect(64, 14, 26, 4, INK) + [24, 30, 36, 42].map((y) => rect(64, y, 26, 2, '#8a8580')).join(''), '#e9e4da'),
  o('intent', 'dream', 'Surreal Dream', 'with the logic of a surreal dream',
    defs(lin('d', ['#3b2f63', '#e09fb2'])) + rect(0, 0, 100, 100, 'url(#d)') + path('M22 50 Q36 40 50 50 L44 64 Q36 70 30 62Z', '#6c5a8e') + circle(36, 44, 8, '#bfe0c8') + path('M60 30 Q74 22 86 30 L80 42 Q72 46 66 40Z', '#6c5a8e') + rect(48, 70, 18, 3, BONE, 'transform="rotate(-20 57 71)"')),
  o('intent', 'minimal', 'Minimal Essence', 'pared back to a minimalist essence',
    rect(0, 0, 100, 100, '#e7e2d8') + line(14, 64, 86, 64, INK, 1) + circle(66, 44, 6, '#c8553d'), '#e7e2d8'),
  o('intent', 'cinematic', 'Cinematic Still', 'with the gravitas of a cinematic film still',
    defs(lin('c', ['#1e3a4a', '#c97b4a'])) + rect(0, 0, 100, 100, 'url(#c)') + rect(0, 0, 100, 18, '#000') + rect(0, 82, 100, 18, '#000') + rect(0, 64, 100, 18, '#141217') + rect(60, 46, 4, 18, '#141217') + circle(62, 44, 2.5, '#141217')),
];

// ---------- Lighting (sphere lighting diagrams) ----------
function sphere(id: string, bg: string[], lightStops: string[], cx: number, cy: number, extra = '', shadow = 'rgba(0,0,0,0.45)', sx = 0) {
  return (
    defs(lin('bg', bg), rad('sp', lightStops, cx, cy, 0.75)) +
    rect(0, 0, 100, 100, 'url(#bg)') +
    `<ellipse cx="${50 + sx}" cy="82" rx="26" ry="5" fill="${shadow}"/>` +
    circle(50, 52, 26, 'url(#sp)') +
    extra
  );
}
const lighting: Option[] = [
  o('light', 'golden', 'Golden Hour', 'bathed in warm golden-hour sunlight', sphere('g', ['#f7c27a', '#c46a3c', '#3b2230'], ['#fff1cf', '#e7a35c', '#5b2c22'], 0.25, 0.4, circle(12, 70, 7, '#fff1cf'), 'rgba(40,10,10,0.5)', 12)),
  o('light', 'blue', 'Blue Hour', 'in cool blue-hour twilight', sphere('b', ['#2e4a7a', '#7a8fb8', '#d9a7a0'], ['#c8d6f0', '#4c6a9e', '#121a33'], 0.4, 0.3)),
  o('light', 'chiaroscuro', 'Chiaroscuro', 'with dramatic chiaroscuro contrast', sphere('c', ['#050407', '#0b0a0e'], ['#fff8e6', '#9a7a52', '#050407', '#050407'], 0.25, 0.22, '', 'rgba(0,0,0,0)'), '#050407'),
  o('light', 'rim', 'Rim Light', 'with glowing rim light outlining the subject', defs(lin('bg', ['#0d0c14', '#151322'])) + rect(0, 0, 100, 100, 'url(#bg)') + circle(50, 52, 27.5, '#ffd9a0') + circle(51.5, 53.5, 26.5, '#0f0d16') + circle(50, 52, 31, 'none', 'stroke="rgba(255,217,160,0.25)" stroke-width="3"')),
  o('light', 'soft', 'Soft Diffused', 'under soft, diffused overcast light', sphere('s', ['#bdbcc2', '#9a99a2'], ['#efeef2', '#c4c2ca', '#8d8b96'], 0.5, 0.35, '', 'rgba(60,60,70,0.25)')),
  o('light', 'neon', 'Neon Glow', 'lit by vivid neon magenta and cyan', defs(lin('bg', ['#12051f', '#05121f'], 1, 0), lin('nn', ['#ff2fb3', '#28324a', '#22e0ff'], 1, 0)) + rect(0, 0, 100, 100, 'url(#bg)') + rect(4, 10, 3, 80, '#ff2fb3') + rect(93, 10, 3, 80, '#22e0ff') + circle(50, 52, 26, 'url(#nn)')),
  o('light', 'volumetric', 'Volumetric Rays', 'with volumetric god rays cutting through haze', defs(lin('bg', ['#2a2a36', '#151519'])) + rect(0, 0, 100, 100, 'url(#bg)') + [10, 26, 42, 58].map((x, i) => poly([[x, 0], [x + 8, 0], [x + 40, 100], [x + 22, 100]], `rgba(255,236,190,${0.12 + i * 0.05})`)).join('') + circle(50, 70, 12, '#3b3a46')),
  o('light', 'rembrandt', 'Rembrandt', 'with classic Rembrandt lighting', rect(0, 0, 100, 100, '#1a120c') + `<ellipse cx="50" cy="50" rx="22" ry="30" fill="#3a2516"/>` + path('M28 50 A22 30 0 0 1 50 20 L50 80 A22 30 0 0 1 28 50Z', '#d9a876') + poly([[56, 50], [66, 56], [58, 64]], '#d9a876'), '#1a120c'),
  o('light', 'candle', 'Candlelight', 'lit by flickering candlelight', defs(rad('cg', ['#ffd27a', '#a14d1a', '#140b06'], 0.5, 0.6, 0.55)) + rect(0, 0, 100, 100, 'url(#cg)') + rect(46, 64, 8, 26, BONE) + path('M50 46 Q56 56 50 62 Q44 56 50 46Z', '#fff2b0'), '#140b06'),
  o('light', 'moon', 'Moonlight', 'under pale silver moonlight', defs(lin('bg', ['#0b1226', '#1f2b48'])) + rect(0, 0, 100, 100, 'url(#bg)') + circle(68, 30, 14, '#e6ecf5') + circle(74, 26, 13, '#121b33') + rect(0, 80, 100, 20, '#0a0f1e') + path('M0 80 L100 80', 'none', 'rgba(230,236,245,0.4)', 1)),
  o('light', 'studio', 'Three-Point Studio', 'with clean three-point studio lighting', sphere('st', ['#2c2c30', '#1c1c20'], ['#ffffff', '#a8a8b0', '#3a3a42'], 0.38, 0.32, [[10, 18], [90, 18], [50, 6]].map(([x, y]) => rect(x - 5, y - 3, 10, 6, BONE, `transform="rotate(${x < 50 ? 30 : x > 50 ? -30 : 0} ${x} ${y})"`)).join(''))),
  o('light', 'biolum', 'Bioluminescent', 'with an eerie bioluminescent glow', defs(blur('bl', 1.8)) + rect(0, 0, 100, 100, '#03100f') + `<g filter="url(#bl)">${dots('bio', 26, ['#36f5d0', '#2bb5ff', '#9bff6a'], 1, 3.4)}</g>` + dots('bio2', 26, ['#c9fff2'], 0.5, 1.1), '#03100f'),
  o('light', 'silhouette', 'Backlit Silhouette', 'in high-contrast backlit silhouette', defs(rad('sl', ['#fff6e0', '#f2a65a', '#7a2f3a'], 0.5, 0.55, 0.6)) + rect(0, 0, 100, 100, 'url(#sl)') + circle(50, 40, 10, '#0b0a0e') + path('M30 100 Q50 46 70 100Z', '#0b0a0e')),
];

// ---------- Texture ----------
const texture: Option[] = [
  o('tex', 'impasto', 'Thick Impasto', 'with thick, sculptural impasto brushwork',
    rect(0, 0, 100, 100, '#6b3f2a') + strokes('imp', 70, ['#e2a24c', '#c8553d', '#f3d9a4', '#8f2d1f', '#f0b85e'], 16, 6, (x, y) => Math.sin(x / 15) + y / 60) + strokes('imp2', 40, ['rgba(255,255,255,0.45)'], 9, 1.2, (x, y) => Math.sin(x / 15) + y / 60)),
  o('tex', 'smooth', 'Silky Smooth', 'with silky-smooth, seamless surfaces',
    defs(lin('sm', ['#3e6f8a', '#a7c7d6', '#e7eff3', '#5d8aa1'], 1, 1)) + rect(0, 0, 100, 100, 'url(#sm)') + path('M0 70 Q50 30 100 60', 'none', 'rgba(255,255,255,0.5)', 6)),
  o('tex', 'grain', 'Film Grain', 'with fine analogue film grain',
    defs(turb('n', 1.4, 2, 'fractalNoise', '<feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="0.55"/></feComponentTransfer>'), lin('fg', ['#6a5a4a', '#2a2622'])) + rect(0, 0, 100, 100, 'url(#fg)') + rect(0, 0, 100, 100, '#fff', 'filter="url(#n)"')),
  o('tex', 'canvas', 'Canvas Weave', 'with visible canvas weave',
    rect(0, 0, 100, 100, '#cbb994') + Array.from({ length: 25 }, (_, i) => line(0, i * 4 + 1, 100, i * 4 + 1, '#a8956e', 1.4) + line(i * 4 + 3, 0, i * 4 + 3, 100, 'rgba(120,100,70,0.55)', 1.2)).join(''), '#cbb994'),
  o('tex', 'crackle', 'Craquelure', 'with aged craquelure cracks',
    rect(0, 0, 100, 100, '#b89a62') + (() => { const r = rng('crk'); let d = ''; for (let i = 0; i < 26; i++) { let x = r() * 100, y = r() * 100; d += `M${r1(x)} ${r1(y)}`; for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 22; y += (r() - 0.5) * 22; d += ` L${r1(x)} ${r1(y)}`; } } return path(d, 'none', '#4a3620', 0.7); })(), '#b89a62'),
  o('tex', 'paper', 'Handmade Paper', 'with soft handmade paper fibres',
    defs(turb('pf', 0.06, 4, 'fractalNoise', '<feColorMatrix values="0 0 0 0 0.93  0 0 0 0 0.89  0 0 0 0 0.80  0 0 0 0.9 0"/>', 3)) + rect(0, 0, 100, 100, '#e9e1cf') + rect(0, 0, 100, 100, '#000', 'filter="url(#pf)"') + strokes('fib', 50, ['rgba(140,120,90,0.45)'], 7, 0.5, (x) => x), '#e9e1cf'),
  o('tex', 'metal', 'Brushed Metal', 'with a brushed metallic sheen',
    defs(lin('mt', ['#5a5d66', '#d9dce3', '#7d808a', '#eef0f4', '#55585f'], 1, 0)) + rect(0, 0, 100, 100, 'url(#mt)') + Array.from({ length: 50 }, (_, i) => line(0, i * 2, 100, i * 2, `rgba(0,0,0,${0.04 + (i % 3) * 0.03})`, 0.6)).join('')),
  o('tex', 'velvet', 'Plush Velvet', 'with plush, velvety softness',
    defs(rad('vv', ['#c2185b', '#6a0d3b', '#2a0518'], 0.4, 0.4, 0.7), turb('vn', 0.9, 1, 'fractalNoise', '<feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="0.18"/></feComponentTransfer>')) + rect(0, 0, 100, 100, 'url(#vv)') + rect(0, 0, 100, 100, '#fff', 'filter="url(#vn)"')),
  o('tex', 'stone', 'Weathered Stone', 'with rough, weathered stone texture',
    defs(`<filter id="st" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="4" seed="7" result="t"/><feDiffuseLighting in="t" lighting-color="#cfc6b8" surfaceScale="3.5"><feDistantLight azimuth="45" elevation="50"/></feDiffuseLighting></filter>`) + rect(0, 0, 100, 100, '#888', 'filter="url(#st)"')),
  o('tex', 'glass', 'Crystalline Glass', 'with crystalline, glass-like translucency',
    rect(0, 0, 100, 100, '#0e1a26') + poly([[20, 10], [60, 4], [80, 40], [40, 50]], 'rgba(140,220,255,0.35)', 'stroke="rgba(220,250,255,0.8)" stroke-width="0.8"') + poly([[40, 50], [80, 40], [90, 86], [30, 92]], 'rgba(120,180,255,0.25)', 'stroke="rgba(220,250,255,0.7)" stroke-width="0.8"') + poly([[6, 40], [40, 50], [30, 92], [4, 80]], 'rgba(200,160,255,0.25)', 'stroke="rgba(220,250,255,0.6)" stroke-width="0.8"') + line(24, 14, 56, 8, '#fff', 1.4)),
];

// ---------- Finish ----------
const finish: Option[] = [
  o('finish', 'matte', 'Soft Matte', 'with a soft matte finish', rect(14, 14, 72, 72, '#7f8c7a') + circle(50, 50, 18, '#a9b3a0'), '#2b2a2e'),
  o('finish', 'gloss', 'Glossy Varnish', 'with a glossy varnished finish', defs(lin('gl', [['0', 'rgba(255,255,255,0.75)'], ['0.4', 'rgba(255,255,255,0.05)'], ['1', 'rgba(255,255,255,0)']], 1, 1)) + rect(14, 14, 72, 72, '#1d4f6e') + circle(50, 50, 18, '#d9b26f') + poly([[14, 14], [60, 14], [14, 60]], 'url(#gl)')),
  o('finish', 'gold', 'Gold Leaf', 'with gilded gold-leaf accents', defs(lin('gd', ['#8a6424', '#f6dc8e', '#b0832f', '#fff0b8', '#8a6424'], 1, 1)) + Array.from({ length: 16 }, (_, i) => rect((i % 4) * 25, Math.floor(i / 4) * 25, 25, 25, 'url(#gd)', `opacity="${0.75 + (i % 3) * 0.1}" stroke="#6b4a18" stroke-width="0.4"`)).join('') + circle(50, 50, 16, '#1a1420')),
  o('finish', 'weathered', 'Weathered Patina', 'with a weathered, distressed patina', defs(turb('wp', 0.035, 3, 'fractalNoise', '<feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.55  0 0 0 0 0.5  0 0 0 1.4 -0.5"/>', 5)) + rect(0, 0, 100, 100, '#8a6a4a') + rect(0, 0, 100, 100, '#000', 'filter="url(#wp)"') + strokes('scr', 20, ['rgba(255,240,220,0.5)'], 18, 0.5, () => 0.3)),
  o('finish', 'polish', 'Hyper-Polished', 'with a hyper-polished, high-resolution finish', rect(0, 0, 100, 100, '#0b0d14') + poly([[50, 12], [82, 40], [50, 90], [18, 40]], '#6fd3ff') + poly([[50, 12], [82, 40], [50, 40]], '#c9f1ff') + poly([[18, 40], [50, 40], [50, 90]], '#2b8bd1') + poly([[50, 40], [82, 40], [50, 90]], '#4fb4ec') + line(30, 22, 36, 28, '#fff', 1.6) + circle(70, 20, 1.6, '#fff')),
  o('finish', 'halftone', 'Halftone Print', 'with a vintage halftone print finish', rect(0, 0, 100, 100, '#efe3c8') + Array.from({ length: 100 }, (_, i) => { const x = (i % 10) * 10 + 5, y = Math.floor(i / 10) * 10 + 5; const d = Math.hypot(x - 40, y - 45); return circle(x, y, Math.max(0.6, 4.6 - d / 12), '#c8303b'); }).join(''), '#efe3c8'),
  o('finish', 'pearl', 'Satin Pearlescent', 'with a satin pearlescent sheen', defs(lin('pr', ['#f4e9f2', '#cfe6f2', '#f2e6cf', '#e3d2f2'], 1, 1)) + rect(0, 0, 100, 100, 'url(#pr)') + path('M-10 60 Q50 20 110 50', 'none', 'rgba(255,255,255,0.7)', 10)),
];

// ---------- Constraints ----------
const constraints: Option[] = [
  o('cons', 'notext', 'No Text or Logos', 'Keep the image free of text, lettering and logos.', text(50, 66, 'T', BONE, 54) + circle(50, 50, 34, 'none', 'stroke="#d8452f" stroke-width="5"') + line(26, 74, 74, 26, '#d8452f', 5)),
  o('cons', 'cleanbg', 'Clean Background', 'Keep the background clean and uncluttered.', rect(0, 0, 100, 100, '#2e2a36') + circle(50, 46, 12, G) + path('M30 92 Q50 52 70 92Z', G) + path('M80 14 L90 24 M90 14 L80 24', 'none', BONE, 1.6, 'opacity="0.6"')),
  o('cons', 'single', 'Single Subject', 'Feature one clear, single subject.', circle(50, 50, 18, BONE) + text(50, 56, '1', INK, 18) + [[14, 14], [86, 14], [14, 86], [86, 86]].map(([x, y]) => path(`M${x - 6} ${y} H${x + 6} M${x} ${y - 6} V${y + 6}`, 'none', DIM, 1)).join('')),
  o('cons', 'safezone', 'Reels Safe Zone', 'Keep key elements within the central safe zone of a vertical frame.', rect(30, 4, 40, 92, '#2b2632', `stroke="${G}" stroke-width="1.2"`) + rect(34, 22, 32, 56, 'none', `stroke="${BONE}" stroke-width="1" ${dash}`) + circle(50, 48, 7, G)),
  o('cons', 'copyspace', 'Copy Space', 'Leave open negative space at the top for typography.', rect(10, 10, 80, 80, '#2b2632') + rect(18, 18, 64, 26, 'none', `stroke="${DIM}" stroke-width="1" ${dash}`) + rect(24, 24, 40, 4, DIM) + rect(24, 32, 28, 3, DIM) + path('M10 90 L36 58 L52 74 L66 62 L90 90Z', G)),
  o('cons', 'limited', 'Limited Palette', 'Limit the palette to three harmonious colours.', circle(30, 50, 14, '#2f5d62') + circle(50, 50, 14, '#d9b26f') + circle(70, 50, 14, '#c8553d') + text(50, 86, '3', BONE, 12)),
  o('cons', 'anatomy', 'Accurate Anatomy', 'Render hands and anatomy accurately and naturally.', path('M36 90 V54 M36 54 V30 M46 54 V22 M56 54 V24 M66 56 V32 M36 60 Q30 50 24 46', 'none', BONE, 6) + path('M32 60 Q34 92 50 92 Q70 92 70 60', BONE)),
  o('cons', 'detail', 'Crisp Fine Detail', 'Render crisp, high fine detail throughout.', circle(42, 42, 22, 'none', `stroke="${G}" stroke-width="4"`) + line(58, 58, 84, 84, G, 7) + Array.from({ length: 5 }, (_, i) => line(30, 34 + i * 4, 54, 34 + i * 4, BONE, 0.8)).join('')),
  o('cons', 'fullbody', 'Full-Length, Uncropped', 'Show the subject full-length without cropping.', circle(50, 22, 7, BONE) + path('M50 30 V62 M50 62 L40 88 M50 62 L60 88 M50 38 L36 54 M50 38 L64 54', 'none', BONE, 3) + path('M24 8 H16 V16 M76 8 H84 V16 M24 94 H16 V86 M76 94 H84 V86', 'none', G, 1.6)),
];

export const AD_CATEGORIES: ADCategory[] = [
  { id: 'composition', label: 'Composition', blurb: 'How the frame is structured', group: 'structure', single: true, options: composition },
  { id: 'focal', label: 'Focal Point', blurb: 'Where the eye lands first', group: 'structure', options: focal },
  { id: 'flow', label: 'Visual Flow', blurb: 'How the eye travels', group: 'structure', options: flow },
  { id: 'space', label: 'Spatial Design', blurb: 'Depth, scale and layering', group: 'structure', options: space },
  { id: 'perspective', label: 'Perspective', blurb: 'Camera angle and projection', group: 'structure', single: true, options: perspective },
  { id: 'storytelling', label: 'Storytelling', blurb: 'The narrative the image implies', group: 'narrative', options: story },
  { id: 'integration', label: 'Style Integration', blurb: 'How multiple styles combine', group: 'narrative', single: true, options: integration },
  { id: 'intention', label: 'Creative Intention', blurb: 'What the image should do to the viewer', group: 'narrative', options: intention },
  { id: 'lighting', label: 'Lighting', blurb: 'Quality, direction and colour of light', group: 'surface', options: lighting },
  { id: 'texture', label: 'Texture', blurb: 'Surface character', group: 'surface', options: texture },
  { id: 'finish', label: 'Finish', blurb: 'Final surface treatment', group: 'surface', single: true, options: finish },
  { id: 'constraints', label: 'Constraints', blurb: 'Hard rules for the render', group: 'constraint', options: constraints },
];

for (const c of AD_CATEGORIES) withImages('ad', c.options);

export const AD_OPTION_INDEX: Record<string, { cat: ADCategory; opt: Option }> = Object.fromEntries(
  AD_CATEGORIES.flatMap((cat) => cat.options.map((opt) => [opt.id, { cat, opt }])),
);
