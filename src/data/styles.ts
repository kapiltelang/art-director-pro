import { withImages } from '../thumbs/images';
import type { Option } from '../types';
import { WORLD_STYLES } from './worldStyles';
import { CARE_NOTE } from './regions';
import { svg, BONE, INK, defs, lin, rad, blur, turb, circle, rect, line, path, poly, dots, strokes, rng, r1 } from '../thumbs/svg';

const s = (id: string, name: string, era: string, phrase: string, inner: string, bg?: string, tags: string[] = []): Option => ({
  id: `style.${id}`,
  label: name,
  name,
  phrase,
  hint: era,
  tags,
  thumb: svg(`st${id}`, inner, bg),
});

function facets(seed: string, colors: string[], n = 14) {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = r() * 100, y = r() * 100;
    out += poly([[x, y], [x + 10 + r() * 30, y + (r() - 0.5) * 30], [x + (r() - 0.5) * 30, y + 10 + r() * 30]], colors[i % colors.length], 'opacity="0.9"');
  }
  return out;
}

const BASE_STYLES: Option[] = [
  s('renaissance', 'Renaissance', '15th–16th c.', 'balanced classical proportion, sfumato modelling and harmonious perspective',
    defs(lin('r', ['#6f8aa0', '#d8c9a3'])) + rect(0, 0, 100, 100, 'url(#r)') + path('M20 100 V40 A30 30 0 0 1 80 40 V100Z', '#5a3b2a', '#c9a35c', 2) + `<ellipse cx="50" cy="50" rx="11" ry="14" fill="#e3c4a0"/>` + path('M30 100 Q50 62 70 100Z', '#7a2b2b') + path('M38 40 A12 14 0 0 1 62 40', 'none', '#e8d38a', 1.5), undefined, ['classical']),
  s('baroque', 'Baroque', '17th c.', 'theatrical drama, rich chiaroscuro and dynamic swirling movement',
    defs(rad('b', ['#f2d6a0', '#7a4a20', '#120a06'], 0.35, 0.35, 0.6)) + rect(0, 0, 100, 100, 'url(#b)') + path('M10 90 C30 40 60 80 70 30 S90 20 95 10', 'none', '#a8322d', 9, 'opacity="0.85"') + path('M10 90 C30 40 60 80 70 30', 'none', '#f2d6a0', 1.5), '#120a06', ['drama']),
  s('rococo', 'Rococo', '18th c.', 'airy pastel ornament, playful curves and gilded flourishes',
    defs(lin('rc', ['#f6d6dd', '#d5e8e4'])) + rect(0, 0, 100, 100, 'url(#rc)') + path('M20 70 C20 40 50 40 50 60 C50 75 35 75 35 62 C35 54 45 54 45 60', 'none', '#c9a35c', 2.4) + path('M80 30 C80 60 50 60 50 40 C50 25 65 25 65 38 C65 46 55 46 55 40', 'none', '#c9a35c', 2.4) + dots('roc', 14, ['#e9a6b8', '#ffffff'], 1, 2.4)),
  s('romanticism', 'Romanticism', 'c. 1800–1850', 'sublime nature, stormy skies and emotional grandeur',
    defs(lin('ro', ['#2b2f3e', '#6b5a4a', '#e0b07a'])) + rect(0, 0, 100, 100, 'url(#ro)') + path('M0 46 Q20 30 40 44 Q60 26 100 40 V0 H0Z', '#1e2230', '', 0, 'opacity="0.8"') + poly([[0, 100], [0, 70], [30, 56], [46, 74], [60, 62], [100, 84], [100, 100]], '#1a1714') + circle(46, 70, 1.6, BONE) + line(46, 72, 46, 76, BONE, 1)),
  s('realism', 'Realism', 'c. 1840–1880', 'honest, observed everyday detail and natural tonality',
    rect(0, 0, 100, 60, '#9aa3a0') + rect(0, 60, 100, 40, '#6e6650') + rect(18, 34, 30, 30, '#8a7a62') + poly([[14, 36], [33, 22], [52, 36]], '#5c4636') + rect(28, 46, 8, 18, '#3b2f28') + `<ellipse cx="72" cy="78" rx="10" ry="3" fill="#3f3a2c"/>` + rect(70, 60, 4, 18, '#3b3a34') + circle(72, 56, 4, '#c9b49a')),
  s('impressionism', 'Impressionism', 'c. 1870–1890', 'shimmering broken-colour brushwork and fleeting natural light',
    rect(0, 0, 100, 100, '#8fb3c7') + strokes('imp', 220, ['#f2d38a', '#a8c8e0', '#e8b4a0', '#9cc49a', '#f7efe0', '#6f98b8'], 7, 3, () => -0.3, [0, 0, 100, 100], 0.85) + circle(70, 28, 9, '#ffe6a8', 'opacity="0.8"')),
  s('postimpressionism', 'Post-Impressionism', 'c. 1886–1905', 'vivid expressive colour and rhythmic, swirling brushstrokes',
    rect(0, 0, 100, 100, '#1f3b6e') + strokes('pi', 160, ['#3f6fb5', '#89b4e8', '#f2c14e', '#1b2c55'], 9, 2.6, (x, y) => Math.atan2(y - 40, x - 50) + Math.PI / 2) + circle(72, 24, 9, '#f2c14e') + circle(72, 24, 13, 'none', 'stroke="#f7dc84" stroke-width="2"') + poly([[20, 100], [26, 40], [32, 100]], '#122818')),
  s('pointillism', 'Pointillism', 'c. 1886', 'luminous fields of pure-colour dots that blend optically',
    rect(0, 0, 100, 100, '#f2eedf') + dots('pt1', 420, ['#3a7ca5', '#81c3d7', '#f2c14e', '#e76f51', '#2a9d8f', '#e9c46a'], 1.1, 1.8) , '#f2eedf'),
  s('artnouveau', 'Art Nouveau', 'c. 1890–1910', 'flowing organic linework, whiplash curves and ornamental floral borders',
    rect(0, 0, 100, 100, '#e8dcc0') + circle(50, 44, 30, '#d9b26f') + circle(50, 44, 30, 'none', 'stroke="#5a4a2a" stroke-width="2"') + path('M50 100 C30 80 70 60 50 40 C35 25 60 15 50 4', 'none', '#3f5a3a', 3) + path('M50 70 C30 64 24 52 30 44 M50 60 C70 54 76 42 70 34', 'none', '#3f5a3a', 2) + circle(30, 44, 5, '#c26a5a') + circle(70, 34, 5, '#c26a5a') + rect(4, 4, 92, 92, 'none', 'stroke="#5a4a2a" stroke-width="1.5"'), '#e8dcc0', ['ornament']),
  s('fauvism', 'Fauvism', 'c. 1905', 'wild, unnatural pure colour and bold simplified forms',
    rect(0, 0, 100, 50, '#ff5a36') + rect(0, 50, 100, 50, '#2bb24c') + path('M0 50 Q30 30 50 50 T100 44 V60 H0Z', '#8a2be2') + circle(30, 30, 12, '#ffd400') + path('M60 100 Q70 50 84 100Z', '#1e5bff')),
  s('expressionism', 'Expressionism', 'c. 1905–1925', 'distorted, emotionally charged forms and jarring colour',
    defs(lin('ex', ['#e8572a', '#5a1e4a', '#1a1a3a'])) + rect(0, 0, 100, 100, 'url(#ex)') + path('M10 100 L30 40 L44 100', '#0f0f1f') + path('M44 100 L60 20 L68 60 L80 30 L92 100', '#24123a') + path('M0 30 Q30 10 50 34 T100 18', 'none', '#ffd166', 3)),
  s('cubism', 'Cubism', 'c. 1907–1920', 'fractured geometric planes showing multiple viewpoints at once',
    rect(0, 0, 100, 100, '#8a7a5e') + facets('cub', ['#b59a6a', '#6b5a40', '#d9c49a', '#4a3e2c', '#9a8a6a', '#cbb88e'], 18) + path('M40 20 L60 30 L58 60 L42 70 Z', 'none', '#2a2218', 1.2) + circle(52, 40, 3, '#2a2218')),
  s('futurism', 'Futurism', 'c. 1909–1920', 'speed, motion lines and mechanical dynamism',
    rect(0, 0, 100, 100, '#1a1a22') + Array.from({ length: 9 }, (_, i) => poly([[0, 20 + i * 8], [100, 40 + i * 3], [100, 44 + i * 3], [0, 26 + i * 8]], ['#e63946', '#f1faee', '#a8dadc', '#457b9d'][i % 4], `opacity="${0.4 + (i % 3) * 0.2}"`)).join('') + [0, 1, 2, 3].map((i) => circle(30 + i * 12, 60 - i * 4, 8, 'none', `stroke="#f1faee" stroke-width="1.2" opacity="${0.3 + i * 0.2}"`)).join('')),
  s('dada', 'Dada', 'c. 1916–1924', 'absurdist collage, found imagery and anti-art irreverence',
    rect(0, 0, 100, 100, '#e9e2d0') + rect(8, 12, 40, 30, '#1a1a1a', 'transform="rotate(-8 28 27)"') + rect(44, 30, 46, 22, '#c0392b', 'transform="rotate(6 67 41)"') + circle(30, 72, 16, '#f2c14e') + rect(56, 62, 34, 30, '#3a6ea5') + line(10, 92, 90, 50, '#1a1a1a', 2) + circle(74, 20, 6, 'none', 'stroke="#1a1a1a" stroke-width="2"'), '#e9e2d0'),
  s('surrealism', 'Surrealism', 'c. 1924–1950', 'dreamlike, illogical juxtapositions rendered with uncanny precision',
    defs(lin('su', ['#7ab0d8', '#f2d9a8'])) + rect(0, 0, 100, 70, 'url(#su)') + rect(0, 70, 100, 30, '#c9a26a') + path('M30 40 Q50 36 52 50 Q54 64 50 76 L46 76 Q50 60 44 50 Q38 44 30 46Z', '#e8e2cf') + circle(42, 46, 8, 'none', 'stroke="#3a2a1a" stroke-width="1.2"') + line(42, 46, 42, 41, '#3a2a1a', 1) + `<ellipse cx="78" cy="30" rx="8" ry="10" fill="#e9eef2"/>` + `<ellipse cx="60" cy="86" rx="22" ry="3" fill="#7a5a36"/>`),
  s('artdeco', 'Art Deco', 'c. 1920–1940', 'glamorous geometric symmetry, sunburst fans and metallic luxury',
    rect(0, 0, 100, 100, '#0f1a1f') + Array.from({ length: 9 }, (_, i) => { const a = Math.PI + (i / 8) * Math.PI; return line(50, 80, 50 + Math.cos(a) * 60, 80 + Math.sin(a) * 60, '#d9b26f', 2); }).join('') + [18, 28, 38].map((r) => path(`M${50 - r} 80 A${r} ${r} 0 0 1 ${50 + r} 80`, 'none', '#d9b26f', 2)).join('') + rect(0, 80, 100, 20, '#d9b26f') + rect(0, 84, 100, 2, '#0f1a1f') + rect(0, 90, 100, 2, '#0f1a1f'), '#0f1a1f', ['geometric', 'luxury']),
  s('bauhaus', 'Bauhaus', 'c. 1919–1933', 'functional primary geometry, clean grids and modernist restraint',
    rect(0, 0, 100, 100, '#efe9dc') + circle(34, 36, 20, '#e63b2e') + rect(52, 16, 34, 34, '#1d3f8c') + poly([[20, 90], [50, 54], [80, 90]], '#f2c230') + line(0, 50, 100, 50, '#111', 1.5), '#efe9dc'),
  s('destijl', 'De Stijl', 'c. 1917–1931', 'strict orthogonal grids with primary colour blocks',
    rect(0, 0, 100, 100, '#f4f1e8') + rect(0, 0, 62, 58, '#d4282c') + rect(62, 78, 38, 22, '#1d3f8c') + rect(0, 80, 22, 20, '#f2c230') + line(62, 0, 62, 100, '#111', 5) + line(0, 58, 100, 58, '#111', 5) + line(22, 58, 22, 100, '#111', 5) + line(62, 78, 100, 78, '#111', 5) + line(84, 0, 84, 58, '#111', 5), '#f4f1e8'),
  s('abstractexp', 'Abstract Expressionism', 'c. 1943–1965', 'gestural, energetic paint application and raw emotional abstraction',
    rect(0, 0, 100, 100, '#ece4d4') + (() => { const r = rng('drip'); let o = ''; for (let i = 0; i < 18; i++) { const c = ['#111', '#c0392b', '#f2c14e', '#2c3e50', '#fff'][i % 5]; let d = `M${r1(r() * 100)} ${r1(r() * 100)}`; for (let k = 0; k < 4; k++) d += ` Q${r1(r() * 100)} ${r1(r() * 100)} ${r1(r() * 100)} ${r1(r() * 100)}`; o += path(d, 'none', c, 0.6 + r() * 1.8); } return o; })() + dots('ae', 30, ['#111', '#c0392b'], 0.6, 1.8), '#ece4d4'),
  s('colorfield', 'Colour Field', 'c. 1950s', 'vast, softly glowing fields of stacked colour',
    defs(blur('cf', 2.4)) + rect(0, 0, 100, 100, '#1b2a4a') + `<g filter="url(#cf)">${rect(6, 0, 34, 100, '#3a6ea5')}${rect(46, 0, 22, 100, '#7fb3a8')}${rect(74, 0, 22, 100, '#2a3f6e')}</g>` + line(43, 0, 43, 100, '#f2e6c8', 1.2), '#1b2a4a'),
  s('popart', 'Pop Art', 'c. 1955–1970', 'bold flat colour, Ben-Day dots and graphic comic-book outlines',
    rect(0, 0, 100, 100, '#ffd400') + Array.from({ length: 64 }, (_, i) => circle((i % 8) * 12.5 + 6, Math.floor(i / 8) * 12.5 + 6, 3, '#ff3d7f')).join('') + poly([[50, 14], [60, 38], [86, 40], [64, 56], [72, 84], [50, 68], [28, 84], [36, 56], [14, 40], [40, 38]], '#00a8e8', 'stroke="#111" stroke-width="3"'), '#ffd400'),
  s('opart', 'Op Art', 'c. 1960s', 'mind-bending optical illusions with precise high-contrast patterns',
    Array.from({ length: 12 }, (_, i) => circle(50, 50, 50 - i * 4.2, i % 2 ? '#fff' : '#111')).join('') + Array.from({ length: 10 }, (_, i) => rect(i * 10, 0, 5, 100, '#111', 'opacity="0.0"')).join('') + path('M0 50 Q50 20 100 50 Q50 80 0 50', 'none', '#e63946', 0)),
  s('minimalism', 'Minimalism', 'c. 1960s–', 'radical simplicity, clean space and essential forms',
    rect(0, 0, 100, 100, '#f1eee7') + rect(40, 30, 20, 40, '#1a1a1a'), '#f1eee7'),
  s('ukiyoe', 'Ukiyo-e', 'Edo Japan', 'flat woodblock colour, elegant outlines and stylised waves',
    rect(0, 0, 100, 100, '#efe2c4') + rect(0, 0, 100, 30, '#c2d4d8') + path('M0 70 C20 40 40 30 56 44 C64 50 60 60 52 58 C46 56 48 48 54 48', 'none', '#1f3a5f', 4) + path('M0 70 C20 40 40 30 56 44 Q70 60 100 56 V100 H0Z', '#2a4d7a') + dots('uk', 20, ['#fff'], 0.8, 1.6, [20, 36, 40, 16]) + circle(80, 20, 8, '#d24a3a'), '#efe2c4', ['japanese']),
  s('mughal', 'Mughal Miniature', '16th–19th c. India', 'jewel-toned miniature painting with fine detail and ornate gilded borders',
    rect(0, 0, 100, 100, '#7a1f2b') + rect(8, 8, 84, 84, '#c9a35c') + rect(14, 14, 72, 72, '#2f6b4f') + rect(14, 60, 72, 26, '#d9c49a') + path('M36 60 V40 A14 14 0 0 1 64 40 V60Z', '#efe6d6') + circle(50, 34, 4, '#c9a35c') + circle(30, 72, 3, '#7a1f2b') + circle(70, 72, 3, '#1d3f8c') + dots('mg', 30, ['#e8d38a'], 0.5, 0.9, [8, 8, 84, 6]), '#7a1f2b', ['indian']),
  s('madhubani', 'Madhubani Folk', 'Mithila, India', 'bold Madhubani folk outlines, double-line borders and intricate patterning',
    rect(0, 0, 100, 100, '#f3e2b8') + rect(5, 5, 90, 90, 'none', 'stroke="#b8261d" stroke-width="2"') + rect(9, 9, 82, 82, 'none', 'stroke="#111" stroke-width="1.2"') + path('M24 60 Q40 30 70 44 Q84 50 76 62 Q60 72 24 60Z', '#1d6b4a', '#111', 1.5) + circle(68, 50, 3, '#fff', 'stroke="#111" stroke-width="1"') + Array.from({ length: 8 }, (_, i) => path(`M${30 + i * 5} 60 L${32 + i * 5} 70`, 'none', '#111', 1)).join('') + Array.from({ length: 6 }, (_, i) => circle(20 + i * 12, 82, 3, '#d9a21b', 'stroke="#111" stroke-width="0.8"')).join(''), '#f3e2b8', ['indian', 'folk']),
  s('bengal', 'Bengal School', 'early 20th c. India', 'soft wash-painted Bengal School lyricism with misty, muted tones',
    defs(lin('bs', ['#e9dcc4', '#c9b796', '#9fae9a'])) + rect(0, 0, 100, 100, 'url(#bs)') + `<ellipse cx="50" cy="48" rx="10" ry="12" fill="#c9a07a" opacity="0.8"/>` + path('M32 100 Q50 54 68 100Z', '#a65a4a', '', 0, 'opacity="0.7"') + path('M20 30 Q50 20 80 32', 'none', 'rgba(255,255,255,0.6)', 6), undefined, ['indian']),
  s('byzantine', 'Byzantine Icon', '4th–15th c.', 'Byzantine-icon-inspired gilded flatness and mosaic splendour, with original figures rather than copies of venerated icons',
    rect(0, 0, 100, 100, '#c9a35c') + dots('bz', 60, ['#e9cf8a', '#a8823e'], 0.8, 1.6) + circle(50, 38, 18, '#f0d68a', 'stroke="#7a5a1e" stroke-width="2"') + `<ellipse cx="50" cy="40" rx="9" ry="11" fill="#c89a6a"/>` + path('M28 100 Q30 58 50 54 Q70 58 72 100Z', '#7a1f2b') + path('M44 60 L50 100 L56 60', 'none', '#1d3f8c', 4)),
  s('gothic', 'Gothic', '12th–16th c.', 'soaring pointed arches, stained-glass colour and solemn verticality',
    rect(0, 0, 100, 100, '#141220') + path('M30 96 V40 Q50 0 70 40 V96Z', '#2a2448', '#8a7ab8', 1.5) + path('M36 90 V44 Q50 14 64 44 V90Z', '#3a2f6e') + [['#c0392b', 40, 50], ['#2e86c1', 56, 56], ['#f1c40f', 48, 70], ['#27ae60', 42, 80], ['#8e44ad', 58, 76]].map(([c, x, y]) => circle(x as number, y as number, 4, c as string, 'opacity="0.85"')).join('') + line(50, 20, 50, 90, '#8a7ab8', 1)),
  s('preraphaelite', 'Pre-Raphaelite', 'c. 1848–1900', 'lush medieval romance, botanical detail and jewel-bright colour',
    rect(0, 0, 100, 100, '#1f3b2a') + dots('prf', 40, ['#3f6b45', '#5a8a4a', '#2a4a30'], 2, 5) + `<ellipse cx="50" cy="40" rx="10" ry="12" fill="#efd6c0"/>` + path('M36 30 Q50 10 64 30 Q70 60 60 76 L58 44 Q50 36 42 44 L40 76 Q30 60 36 30Z', '#b24a1e') + path('M34 100 Q50 60 66 100Z', '#3a6b8a') + dots('flw', 10, ['#e8c2d0', '#fff2b0'], 1.5, 2.6, [0, 70, 100, 30])),
  s('constructivism', 'Constructivism', 'c. 1915–1930', 'bold diagonal propaganda-poster geometry in red, black and cream',
    rect(0, 0, 100, 100, '#efe3c8') + poly([[0, 100], [100, 20], [100, 40], [20, 100]], '#c8202f') + circle(36, 36, 18, '#111') + rect(56, 8, 8, 50, '#111', 'transform="rotate(30 60 33)"') + line(0, 60, 60, 0, '#111', 2), '#efe3c8'),
  s('lowpoly', 'Low Poly', 'digital', 'faceted low-poly geometry with crisp triangular planes',
    (() => { const pts: number[][] = []; const r = rng('lp'); for (let y = 0; y <= 4; y++) for (let x = 0; x <= 4; x++) pts.push([x * 25 + (x % 4 ? (r() - 0.5) * 10 : 0), y * 25 + (y % 4 ? (r() - 0.5) * 10 : 0)]); let o = ''; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const a = pts[y * 5 + x], b = pts[y * 5 + x + 1], c = pts[(y + 1) * 5 + x], d = pts[(y + 1) * 5 + x + 1]; const l = 30 + y * 8 + x * 4; o += poly([a, b, c], `hsl(${190 + x * 8},45%,${l}%)`) + poly([b, d, c], `hsl(${200 + y * 10},45%,${l - 8}%)`); } return o; })()),
  s('synthwave', 'Synthwave', '1980s retro-futurism', 'retro-futurist neon sunsets, chrome and glowing grid horizons',
    defs(lin('sw', ['#1a0638', '#5a0f6e', '#ff2a6d']), lin('sun', ['#ffd319', '#ff2975'])) + rect(0, 0, 100, 60, 'url(#sw)') + circle(50, 50, 22, 'url(#sun)') + [42, 47, 52, 56].map((y) => rect(28, y, 44, 1.6 + (y - 40) * 0.08, '#5a0f6e')).join('') + rect(0, 60, 100, 40, '#120326') + [0, 15, 30, 45, 55, 70, 85, 100].map((x) => line(50 + (x - 50) * 0.3, 60, x + (x - 50) * 0.6, 100, '#ff2a6d', 0.8)).join('') + [64, 70, 78, 90].map((y) => line(0, y, 100, y, '#ff2a6d', 0.8)).join('')),
  s('vaporwave', 'Vaporwave', '2010s internet', 'pastel glitch nostalgia, marble busts and dreamy pink-teal gradients',
    defs(lin('vw', ['#ff9ad5', '#9ad8ff'])) + rect(0, 0, 100, 100, 'url(#vw)') + rect(0, 70, 100, 30, '#7b5cff', 'opacity="0.5"') + `<ellipse cx="50" cy="42" rx="14" ry="18" fill="#f3f0ec"/>` + rect(40, 58, 20, 16, '#e3ded8') + rect(20, 18, 24, 18, 'none', 'stroke="#fff" stroke-width="1.5"') + rect(58, 62, 30, 4, '#00e5c4')),
  s('cyberpunk', 'Cyberpunk', 'sci-fi', 'rain-slick neon megacity grit with high-tech, low-life atmosphere',
    rect(0, 0, 100, 100, '#070b16') + [[6, 30, 16], [24, 14, 20], [46, 40, 14], [62, 8, 18], [82, 26, 16]].map(([x, y, w]) => rect(x, y, w, 100 - y, '#121a2e')).join('') + dots('cpw', 40, ['#ffd166', '#22e0ff', '#ff2fb3'], 0.5, 1, [6, 10, 90, 80]) + rect(24, 40, 20, 5, '#ff2fb3') + rect(62, 30, 18, 4, '#22e0ff') + strokes('rain', 40, ['rgba(160,200,255,0.35)'], 8, 0.5, () => 1.4)),
  s('solarpunk', 'Solarpunk', 'speculative', 'optimistic eco-futurism with lush greenery, solar glass and organic architecture',
    defs(lin('sp', ['#bfe8f2', '#f2f0c2'])) + rect(0, 0, 100, 100, 'url(#sp)') + path('M20 100 V50 Q35 30 50 50 V100Z', '#e8e2cf') + path('M50 100 V36 Q66 16 82 36 V100Z', '#f4efe0') + poly([[52, 36], [80, 36], [66, 22]], '#4ab0d9', 'opacity="0.7"') + dots('spg', 40, ['#3a9a4a', '#5ac05a', '#2a7a3a'], 2, 5, [10, 40, 80, 30]) + circle(84, 14, 7, '#ffd84a')),
  s('psychedelic', 'Psychedelic', '1960s', 'swirling saturated psychedelic patterns and melting forms',
    Array.from({ length: 10 }, (_, i) => path(Array.from({ length: 40 }, (_, k) => { const a = (k / 39) * Math.PI * 2; const rr = 46 - i * 4.4 + Math.sin(a * 6 + i) * 3; return `${k ? 'L' : 'M'}${r1(50 + Math.cos(a) * rr)} ${r1(50 + Math.sin(a) * rr)}`; }).join(' ') + 'Z', ['#ff006e', '#ffbe0b', '#3a86ff', '#8338ec', '#fb5607'][i % 5])).join('')),
  s('glitch', 'Glitch Art', 'digital', 'datamoshed glitch artefacts, RGB channel splits and pixel sorting',
    rect(0, 0, 100, 100, '#101014') + circle(46, 50, 22, '#ff0040', 'opacity="0.7"') + circle(54, 50, 22, '#00e5ff', 'opacity="0.7"') + circle(50, 50, 22, '#f2f2f2', 'opacity="0.6"') + [12, 30, 48, 63, 80].map((y, i) => rect(i % 2 ? 20 : 0, y, 60 + i * 8, 3 + (i % 3), ['#00e5ff', '#ff0040', '#f2f2f2'][i % 3], 'opacity="0.8"')).join('')),
  s('animecel', 'Anime Cel', 'contemporary', 'clean anime cel shading, crisp line art and luminous painted skies',
    defs(lin('an', ['#4aa3e8', '#bfe3ff'])) + rect(0, 0, 100, 100, 'url(#an)') + path('M10 50 Q20 36 34 44 Q44 30 60 40 Q76 34 82 48 Q92 50 88 58 H14 Q6 56 10 50Z', '#fff', '#c8dff2', 1) + rect(0, 78, 100, 22, '#3f9a52') + path('M0 78 Q50 70 100 78', 'none', '#2d7a3e', 2)),
  s('watercolorillo', 'Storybook Illustration', 'contemporary', 'whimsical storybook illustration with soft textures and gentle charm',
    defs(turb('wb', 0.04, 3, 'fractalNoise', '<feColorMatrix values="0 0 0 0 0.98  0 0 0 0 0.95  0 0 0 0 0.88  0 0 0 0.35 0"/>')) + rect(0, 0, 100, 100, '#f6efe0') + rect(0, 0, 100, 100, '#000', 'filter="url(#wb)"') + path('M30 80 V54 L50 38 L70 54 V80Z', '#e0a46a', '#5a3b2a', 1.2) + poly([[26, 56], [50, 34], [74, 56]], '#c0533a') + rect(46, 64, 8, 16, '#6b4a33') + circle(78, 24, 6, '#f2c14e') + path('M0 82 Q50 74 100 84 V100 H0Z', '#9cc48a'), '#f6efe0'),
];

const REGION_OF: Record<string, string> = {
  ukiyoe: 'japan', mughal: 'southasia', madhubani: 'southasia', bengal: 'southasia', byzantine: 'byzantine',
  lowpoly: 'contemporary', synthwave: 'contemporary', vaporwave: 'contemporary', cyberpunk: 'contemporary', solarpunk: 'contemporary',
  psychedelic: 'contemporary', glitch: 'contemporary', animecel: 'contemporary', watercolorillo: 'contemporary',
};
for (const st of BASE_STYLES) {
  const k = st.id.replace('style.', '');
  st.region = REGION_OF[k] || 'western';
  st.tags = [...(st.tags || []), st.region];
  if (k === 'byzantine') st.care = CARE_NOTE;
}

export const STYLES: Option[] = withImages('style', [...BASE_STYLES, ...WORLD_STYLES]);

export const STYLE_INDEX: Record<string, Option> = Object.fromEntries(STYLES.map((x) => [x.id, x]));
