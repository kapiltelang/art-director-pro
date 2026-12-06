// Curated affinity data for the offline Suggest engine (no network, no AI service).
// Everything here is plain ids from the catalogues; tests check every id exists and artists never appear as styles.
// Lists are ordered best-first and split on spaces to stay compact.

const L = (s: string) => s.split(/\s+/).filter(Boolean);

export interface Theme {
  id: string;
  label: string;
  /** Word stems matched at a word boundary in the subject text. */
  kw: string[];
  styles: string[]; // ids without the `style.` prefix
  artists: string[]; // without `artist.`
  materials: string[]; // without `mat.`
  palettes: string[]; // without `pal.`
  lighting: string[]; // full AD ids
  composition: string[];
  perspective: string[];
  texture: string[];
  moods: string[];
  motion: { moves: string[]; camera: string[]; pace: string[]; ending: string[] };
  tags: string[];
}

const T = (
  id: string, label: string, kw: string,
  styles: string, artists: string, materials: string, palettes: string,
  lighting: string, composition: string, perspective: string, texture: string, moods: string,
  moves: string, camera: string, pace: string, ending: string, tags: string,
): Theme => ({
  id, label, kw: L(kw), styles: L(styles), artists: L(artists), materials: L(materials), palettes: L(palettes),
  lighting: L(lighting), composition: L(composition), perspective: L(perspective), texture: L(texture), moods: L(moods),
  motion: { moves: L(moves), camera: L(camera), pace: L(pace), ending: L(ending) }, tags: tags.split('|').map((x) => x.trim()).filter(Boolean),
});

export const THEMES: Theme[] = [
  T('portrait', 'portrait', 'portrait face woman man girl boy queen king child person dancer warrior eyes bride lady monk emperor princess',
    'renaissance artnouveau preraphaelite expressionism baroque realism postimpressionism', 'klimt mucha vermeer rembrandt sargent lempicka schiele kahlo caravaggio raviverma',
    'oil gessopanel charcoal graphite pastel tempera', 'goldnoir earth jewel sepia blush',
    'light.rembrandt light.soft light.chiaroscuro light.rim light.candle', 'comp.centered comp.thirds comp.frame comp.golden', 'persp.eye persp.closeup', 'tex.canvas tex.velvet tex.grain', 'tender contemplative majestic romantic',
    'blink hair turn smile', 'pushin static', 'slow natural', 'eyes look hold', 'Portrait|PortraitArt'),
  T('landscape', 'landscape', 'landscape mountain valley hill meadow field horizon vista countryside canyon ridge forest woods trees tree',
    'romanticism impressionism shanshui postimpressionism realism nihonga pahari', 'turner monet vangogh adams hiroshige okeeffe hopper',
    'oil watercolor ink gouache xuan', 'earth forest sunset mutedsage nordic',
    'light.golden light.volumetric light.blue', 'comp.thirds comp.leading comp.golden', 'persp.eye persp.high', 'tex.paper tex.canvas', 'serene majestic contemplative epic',
    'clouds leaves water', 'pullout panr parallax crane', 'slow timelapse', 'reveal hold', 'Landscape|LandscapeArt'),
  T('animal', 'animal', 'cat dog bird owl fox tiger lion horse horses animal wolf elephant peacock heron whale deer leopard butterfl bee bees crane stag',
    'watercolorillo ukiyoe gongbi impressionism madhubani warli realism rinpa', 'hokusai hiroshige monet vangogh kahlo escher',
    'watercolor gouache ink colpencil linocut', 'forest pastel earth autumn ocean',
    'light.golden light.soft light.rim', 'comp.thirds comp.negative comp.centered', 'persp.eye persp.low', 'tex.grain tex.paper', 'playful whimsical serene tender',
    'blink hair leaves water', 'static pushin dolly', 'natural slow', 'look hold', 'WildlifeArt|AnimalArt'),
  T('festival', 'festival', 'diwali holi festival wedding celebration mela lantern lanterns carnival christmas eid parade fireworks rangoli puja navratri garba durga',
    'madhubani pichwai tanjore kalamkari mughal rajput popart muralism otomi', 'raviverma shergil kahlo matisse',
    'pigments goldleaf gouache clothscroll acrylic', 'diwali holi rajasthan jewel candy',
    'light.candle light.golden light.neon light.volumetric', 'comp.radial comp.centered comp.triangle', 'persp.overhead persp.eye', 'tex.metal tex.canvas', 'festive euphoric sacred triumphant',
    'lights flicker petals particles', 'orbit pushin crane', 'natural energetic', 'fadeglow reveal', 'Festival|Celebration'),
  T('cyber', 'cyberpunk', 'cyberpunk neon robot cyborg android futuristic megacity hologram dystopia dystopian sci-fi scifi techno synth mecha drone laser',
    'cyberpunk synthwave vaporwave glitch afrofuturism futurism lowpoly', 'moebius escher beksinski',
    'digital render3d spray risograph', 'neon cyber tealorange afrofuturist',
    'light.neon light.volumetric light.rim light.blue', 'comp.leading comp.diagonal comp.radial', 'persp.low persp.threepoint persp.dutch', 'tex.glass tex.metal', 'energetic mysterious dramatic ominous',
    'rain lights smoke colour', 'dolly handheld orbit', 'energetic natural', 'reveal look', 'Cyberpunk|NeonArt'),
  T('serene', 'serene', 'serene calm quiet peaceful still tranquil gentle zen meditate meditation pond mist dawn silent sunrise',
    'sumie shanshui impressionism nihonga newink minimalism colorfield', 'monet hiroshige okeeffe rothko hopper',
    'sumi watercolor washi xuan ink pastel', 'mutedsage wabisabi pastel nordic forest aizome',
    'light.soft light.golden light.blue', 'comp.negative comp.thirds comp.centered', 'persp.eye', 'tex.paper tex.smooth', 'serene contemplative dreamy',
    'water clouds smoke leaves', 'static pushin', 'slow slowmo', 'hold reveal', 'Serene|Zen'),
  T('fantasy', 'fantasy', 'dragon castle wizard fantasy myth mythic goddess god fairy elf unicorn phoenix angel spirit legend enchanted magic knight sorcerer',
    'preraphaelite romanticism baroque artnouveau gothic byzantine surrealism watercolorillo', 'bosch blake mucha dali beksinski afklint',
    'oil tempera goldleaf watercolor gessopanel', 'jewel goldnoir stormy aurora',
    'light.volumetric light.moon light.rim light.chiaroscuro', 'comp.diagonal comp.triangle comp.golden', 'persp.low persp.high', 'tex.crackle tex.canvas', 'epic mysterious majestic dreamy',
    'smoke particles clouds hair', 'crane pullout orbit', 'slowmo slow', 'reveal hold', 'Fantasy|FantasyArt'),
  T('architecture', 'architecture', 'temple cathedral mosque shrine palace monastery fort architecture building tower bridge ruins haveli pagoda arch courtyard',
    'gothic byzantine islamicgeo mughal persianmini baroque artdeco keralamural rajput dancheong', 'hopper escher turner sargent',
    'stainedglass mosaic goldleaf pigments', 'byzantine lapis rajasthan goldnoir desert',
    'light.golden light.volumetric light.candle light.chiaroscuro', 'comp.centered comp.frame comp.radial comp.leading', 'persp.low persp.onepoint persp.twopoint', 'tex.stone tex.metal', 'sacred majestic contemplative',
    'particles clouds flicker smoke', 'pullout crane pushin', 'slow natural', 'reveal hold', 'Architecture|Heritage'),
  T('urban', 'city', 'city street alley metropolis tokyo mumbai skyline urban market bazaar train station taxi cafe bookshop rooftop crowd',
    'cyberpunk realism popart expressionism ukiyoe streetart synthwave', 'hopper vangogh magritte hiroshige',
    'oil digital film35 acrylic spray', 'tealorange neon goldnoir stormy sunset',
    'light.neon light.moon light.golden light.soft', 'comp.leading comp.thirds comp.frame', 'persp.onepoint persp.eye persp.low', 'tex.grain tex.glass', 'melancholic nostalgic mysterious energetic',
    'rain lights walk smoke', 'dolly handheld pushin', 'natural slow', 'hold reveal', 'CityArt|Urban'),
  T('night', 'night', 'night dusk twilight moon moonlight stars starry midnight evening lamp lamplight nocturne',
    'romanticism postimpressionism ukiyoe synthwave expressionism surrealism', 'vangogh hopper magritte hiroshige turner',
    'oil ink watercolor cyanotype digital', 'stormy lapis aurora sunset nordic',
    'light.moon light.candle light.blue light.neon light.silhouette', 'comp.thirds comp.negative comp.frame', 'persp.eye persp.high', 'tex.grain tex.smooth', 'mysterious dreamy contemplative melancholic',
    'lights flicker clouds particles', 'static pushin pullout', 'slow slowmo', 'hold fadeglow', 'Night|Moonlight'),
  T('water', 'water', 'ocean sea wave waves water river lake boat fish coast beach harbour harbor surf lighthouse monsoon waterfall koi sail ship',
    'ukiyoe romanticism impressionism sumie shanshui postimpressionism', 'hokusai hiroshige turner monet vangogh',
    'woodblock watercolor ink oil cyanotype', 'ocean aizome stormy nordic sunset',
    'light.golden light.blue light.volumetric light.moon', 'comp.diagonal comp.thirds comp.leading', 'persp.low persp.eye persp.high', 'tex.paper tex.grain', 'epic serene dramatic',
    'water clouds rain particles', 'pullout panr dolly', 'slow slowmo', 'reveal hold', 'Ocean|Seascape'),
  T('floral', 'botanical', 'flower flowers lotus rose garden botanical leaf blossom petal sakura peony tulip marigold orchid bloom jasmine bouquet',
    'gongbi artnouveau impressionism rinpa pichwai nihonga madhubani fauvism postimpressionism', 'okeeffe monet matisse mucha vangogh kahlo',
    'watercolor gouache silk ink colpencil pastel', 'blush pastel sakura forest candy holi',
    'light.soft light.golden light.rim', 'comp.centered comp.radial comp.negative', 'persp.closeup persp.overhead', 'tex.paper tex.velvet', 'serene tender romantic whimsical',
    'petals leaves hair water', 'pushin static orbit', 'slow slowmo', 'hold fadeglow', 'Botanical|FloralArt'),
  T('food', 'food & market', 'food dish tea coffee cake fruit fruits vendor spice spices kitchen bread chai feast sweets bakery',
    'popart impressionism postimpressionism fauvism realism kalighat tingatinga', 'matisse vangogh hopper kahlo',
    'oil gouache acrylic film35 pastel macro', 'autumn earth rajasthan candy sunset',
    'light.soft light.golden light.studio light.candle', 'comp.centered comp.triangle comp.thirds', 'persp.overhead persp.closeup persp.eye', 'tex.grain tex.smooth', 'festive nostalgic playful',
    'smoke lights particles', 'pushin dolly static', 'natural slow', 'reveal hold', 'FoodArt|Market'),
  T('science', 'science & mind', 'brain neuron neurons synapse mind consciousness dna cell science cosmos quantum molecule dream memory neural',
    'artnouveau surrealism psychedelic glitch futurism abstractexp solarpunk', 'afklint escher dali kandinsky beksinski pollock',
    'digital ink render3d acrylic cyanotype', 'neon cyber aurora ocean jewel',
    'light.biolum light.volumetric light.rim light.neon', 'comp.radial comp.centered comp.negative', 'persp.closeup persp.overhead', 'tex.glass tex.smooth', 'contemplative mysterious majestic',
    'particles lights colour smoke', 'orbit pushin zoomin', 'slow slowmo', 'fadeglow reveal', 'Neuroart|ScienceArt'),
  T('space', 'space', 'astronaut space planet galaxy nebula cosmic spaceship starship rocket alien universe orbit comet stellar',
    'synthwave afrofuturism futurism surrealism lowpoly solarpunk abstractexp', 'moebius escher kandinsky afklint',
    'digital render3d acrylic spray', 'aurora neon cyber afrofuturist stormy',
    'light.rim light.volumetric light.moon light.biolum', 'comp.negative comp.centered comp.diagonal', 'persp.low persp.fisheye persp.high', 'tex.metal tex.glass', 'epic dreamy mysterious contemplative',
    'particles lights clouds', 'orbit pullout crane', 'slowmo slow', 'reveal hold', 'SpaceArt|SciFi'),
  T('dance', 'dance & motion', 'dancer dance leap running motion jump spin flamenco ballet swirl race gallop cyclist skater twirl',
    'futurism expressionism fauvism popart abstractexp ukiyoe', 'matisse pollock kandinsky picasso schiele',
    'acrylic gouache charcoal pastel ink', 'primary sunset candy holi jewel',
    'light.rim light.golden light.silhouette light.studio', 'comp.diagonal comp.radial comp.leading', 'persp.low persp.eye', 'tex.grain tex.impasto', 'energetic euphoric playful dramatic',
    'hair dance colour particles', 'orbit dolly handheld', 'energetic slowmo', 'hold look', 'Dance|Movement'),
  T('tender', 'family & tenderness', 'child grandmother family mother father friends baby hug couple lovers kids together home sisters brothers',
    'impressionism postimpressionism watercolorillo realism bengal romanticism kalighat', 'sargent monet matisse vermeer shergil kahlo',
    'watercolor oil pastel gouache colpencil', 'blush pastel earth autumn sepia',
    'light.golden light.soft light.candle', 'comp.thirds comp.triangle comp.frame', 'persp.eye', 'tex.paper tex.grain', 'tender nostalgic romantic serene',
    'hair smile blink leaves', 'static pushin', 'slow natural', 'hold look', 'Family|Tender'),
  T('winter', 'winter', 'snow winter ice frost blizzard glacier arctic polar fog cold snowy icy',
    'sumie romanticism shanshui norse rosemaling impressionism realism minimalism', 'turner hopper adams monet hiroshige',
    'watercolor ink oil charcoal film35', 'nordic monochrome stormy aurora mutedsage',
    'light.blue light.soft light.volumetric light.moon', 'comp.negative comp.thirds comp.leading', 'persp.eye persp.high', 'tex.grain tex.smooth', 'serene melancholic eerie',
    'snow smoke clouds particles', 'static pushin pullout', 'slow slowmo', 'hold reveal', 'Winter|Snow'),
  T('desert', 'journey & desert', 'desert caravan camel dune oasis sahara journey travel road nomad savanna safari village rural wanderer',
    'realism tingatinga aboriginaldot romanticism impressionism madhubani pahari postimpressionism', 'okeeffe turner adams shergil hopper sargent',
    'oil watercolor acrylic gouache pigments film35', 'desert earth sunset rajasthan redcentre',
    'light.golden light.volumetric light.silhouette', 'comp.thirds comp.leading comp.negative', 'persp.eye persp.high persp.low', 'tex.stone tex.grain', 'contemplative epic nostalgic',
    'clouds particles walk leaves', 'panr dolly pullout', 'slow natural', 'reveal hold', 'Travel|Desert'),
  T('dark', 'dark & eerie', 'horror dark skull ghost haunted demon nightmare eerie ominous vampire witch shadow cemetery death skeleton',
    'gothic expressionism baroque surrealism romanticism glitch', 'beksinski bosch caravaggio schiele dali',
    'charcoal oil ink graphite linocut', 'stormy monochrome goldnoir sepia muertos',
    'light.chiaroscuro light.moon light.candle light.rim light.silhouette', 'comp.negative comp.diagonal comp.centered', 'persp.dutch persp.low persp.high', 'tex.crackle tex.grain', 'ominous eerie mysterious dramatic',
    'smoke flicker rain', 'pushin handheld static', 'slow slowmo', 'eyes hold', 'DarkArt|Gothic'),
  T('product', 'product & design', 'product bottle watch shoe perfume logo packaging poster brand advert minimal',
    'minimalism bauhaus artdeco popart destijl lowpoly colorfield', 'mondrian matisse lempicka',
    'render3d digital film35 macro medium', 'monochrome goldnoir pastel primary tealorange',
    'light.studio light.soft light.rim', 'comp.centered comp.negative comp.thirds', 'persp.eye persp.closeup persp.iso', 'tex.smooth tex.glass tex.metal', 'serene majestic',
    'particles colour lights', 'orbit pushin static', 'slow natural', 'reveal hold', 'ProductDesign|Minimal'),
  T('drama', 'drama', 'storm battle war lightning thunder fire volcano explosion epic hero fight tempest flood cliff chase',
    'baroque romanticism expressionism futurism abstractexp gothic', 'turner caravaggio rembrandt vangogh beksinski pollock',
    'oil charcoal acrylic ink', 'stormy sunset goldnoir monochrome jewel',
    'light.chiaroscuro light.volumetric light.rim light.golden', 'comp.diagonal comp.triangle comp.leading comp.radial', 'persp.low persp.dutch persp.high', 'tex.impasto tex.canvas', 'dramatic epic ominous triumphant',
    'clouds rain smoke particles', 'crane pushin handheld', 'slowmo energetic', 'reveal hold', 'Dramatic|EpicArt'),
  T('vintage', 'vintage', 'vintage retro old nostalgia nostalgic memory antique sepia heritage polaroid classic bygone',
    'realism popart artdeco impressionism postimpressionism vaporwave synthwave', 'hopper vermeer sargent rembrandt shergil',
    'film35 oil cyanotype pastel graphite medium', 'sepia autumn earth wabisabi tealorange',
    'light.golden light.candle light.soft', 'comp.thirds comp.frame comp.centered', 'persp.eye', 'tex.grain tex.paper', 'nostalgic melancholic tender',
    'particles flicker smoke', 'static pushin', 'slow natural', 'hold reveal', 'Vintage|Nostalgia'),
  T('dreamy', 'dreamy', 'dream dreamy whimsical surreal floating magical fairytale storybook cloud clouds balloon bubble pastel wonder',
    'surrealism watercolorillo superflat vaporwave impressionism rinpa neofolk', 'magritte dali kahlo afklint blake',
    'watercolor gouache pastel digital papercut', 'pastel blush candy aurora mutedsage',
    'light.soft light.golden light.volumetric light.moon', 'comp.negative comp.centered comp.thirds', 'persp.eye persp.high', 'tex.smooth tex.paper', 'dreamy whimsical playful serene',
    'clouds particles petals water', 'static pushin parallax', 'slowmo slow', 'fadeglow hold', 'Dreamy|Surreal'),
];

/** Popular, widely loved picks used when the subject is empty or nothing in it is recognised. */
export const POPULAR: Theme = T('popular', 'popular picks', '',
  'impressionism ukiyoe artnouveau surrealism watercolorillo postimpressionism', 'monet vangogh klimt hokusai',
  'oil watercolor ink digital', 'goldnoir pastel sunset tealorange',
  'light.golden light.soft light.volumetric', 'comp.thirds comp.centered comp.golden', 'persp.eye persp.low', 'tex.paper tex.canvas', 'serene dreamy majestic',
  'clouds particles leaves', 'pushin pullout', 'slow natural', 'hold reveal', 'AIArt|DigitalArt');

export interface StyleLink { artists: string[]; materials: string[]; palettes: string[]; lighting: string[]; composition: string[] }
const SL = (a = '', m = '', p = '', l = '', c = ''): StyleLink => ({ artists: L(a), materials: L(m), palettes: L(p), lighting: L(l), composition: L(c) });

/** style ↔ artist, style ↔ material, style ↔ palette (+ lighting/composition) pairings. Styles without an entry fall back to region matching. */
export const STYLE_LINKS: Record<string, StyleLink> = {
  renaissance: SL('rembrandt vermeer', 'tempera oil gessopanel', 'earth goldnoir', 'light.rembrandt light.soft', 'comp.golden comp.triangle'),
  baroque: SL('caravaggio rembrandt', 'oil', 'goldnoir sepia', 'light.chiaroscuro light.candle', 'comp.diagonal comp.triangle'),
  rococo: SL('sargent', 'oil pastel', 'blush pastel', 'light.soft'),
  romanticism: SL('turner blake', 'oil watercolor', 'stormy sunset', 'light.golden light.volumetric', 'comp.diagonal'),
  realism: SL('hopper sargent', 'oil charcoal', 'earth sepia', 'light.soft'),
  impressionism: SL('monet sargent', 'oil watercolor pastel', 'pastel sunset', 'light.golden light.soft', 'comp.thirds'),
  postimpressionism: SL('vangogh', 'oil', 'sunset primary', 'light.golden'),
  pointillism: SL('', 'oil acrylic', 'primary pastel', 'light.golden'),
  artnouveau: SL('mucha klimt', 'gouache watercolor goldleaf', 'goldnoir blush mutedsage', 'light.soft', 'comp.centered comp.frame'),
  fauvism: SL('matisse', 'oil gouache', 'primary candy', 'light.golden'),
  expressionism: SL('schiele kandinsky', 'oil charcoal', 'stormy primary', 'light.chiaroscuro', 'comp.diagonal'),
  cubism: SL('picasso', 'oil acrylic', 'earth monochrome', 'light.soft', 'comp.triangle'),
  futurism: SL('kandinsky', 'oil acrylic', 'primary neon', 'light.rim', 'comp.diagonal comp.radial'),
  surrealism: SL('dali magritte', 'oil', 'sunset goldnoir', 'light.moon light.golden', 'comp.negative comp.centered'),
  artdeco: SL('lempicka', 'goldleaf acrylic', 'goldnoir tealorange', 'light.studio light.rim', 'comp.centered comp.radial'),
  bauhaus: SL('mondrian kandinsky', 'digital acrylic', 'primary monochrome', 'light.studio', 'comp.thirds comp.diagonal'),
  destijl: SL('mondrian', 'acrylic', 'primary', 'light.studio', 'comp.thirds'),
  abstractexp: SL('pollock rothko', 'acrylic oil', 'monochrome primary', 'light.soft', 'comp.negative'),
  colorfield: SL('rothko', 'acrylic oil', 'sunset jewel', 'light.soft', 'comp.negative comp.centered'),
  popart: SL('matisse', 'acrylic spray risograph', 'primary candy neon', 'light.studio', 'comp.centered'),
  minimalism: SL('mondrian', 'acrylic digital', 'monochrome nordic', 'light.soft', 'comp.negative'),
  gothic: SL('bosch beksinski', 'stainedglass oil', 'stormy goldnoir', 'light.candle light.chiaroscuro', 'comp.centered comp.frame'),
  preraphaelite: SL('blake', 'oil tempera', 'jewel forest', 'light.soft light.golden', 'comp.frame'),
  ukiyoe: SL('hokusai hiroshige', 'woodblock washi ink', 'aizome ocean', 'light.soft light.golden', 'comp.diagonal comp.negative'),
  sumie: SL('hokusai hiroshige', 'sumi xuan washi', 'monochrome wabisabi', 'light.soft light.blue', 'comp.negative'),
  nihonga: SL('hiroshige', 'silk pigments goldleaf', 'sakura aizome', 'light.soft', 'comp.negative comp.thirds'),
  rinpa: SL('', 'goldleaf silk pigments', 'sakura aizome', 'light.golden', 'comp.negative'),
  shanshui: SL('hiroshige', 'xuan ink silk', 'monochrome mutedsage', 'light.soft light.blue', 'comp.negative comp.thirds'),
  gongbi: SL('', 'silk pigments xuan', 'cinnabarjade blush', 'light.soft', 'comp.centered'),
  mughal: SL('raviverma', 'pigments goldleaf', 'jewel rajasthan', 'light.golden light.candle', 'comp.frame comp.centered'),
  rajput: SL('raviverma', 'pigments goldleaf', 'rajasthan jewel', 'light.golden', 'comp.frame'),
  pahari: SL('raviverma', 'pigments goldleaf', 'jewel forest', 'light.soft', 'comp.frame'),
  persianmini: SL('', 'pigments goldleaf', 'lapis jewel', 'light.soft', 'comp.frame'),
  madhubani: SL('shergil', 'pigments ink', 'holi rajasthan', 'light.soft', 'comp.radial comp.centered'),
  bengal: SL('shergil raviverma', 'watercolor gouache', 'earth wabisabi', 'light.soft', 'comp.thirds'),
  tanjore: SL('raviverma', 'goldleaf pigments', 'jewel diwali', 'light.candle', 'comp.centered'),
  byzantine: SL('klimt', 'goldleaf tempera mosaic gessopanel', 'byzantine goldnoir', 'light.candle', 'comp.centered'),
  synthwave: SL('moebius', 'digital', 'neon cyber', 'light.neon', 'comp.leading comp.centered'),
  vaporwave: SL('', 'digital', 'candy neon pastel', 'light.neon light.soft', 'comp.centered'),
  cyberpunk: SL('moebius', 'digital render3d', 'neon cyber tealorange', 'light.neon light.volumetric', 'comp.leading comp.diagonal'),
  glitch: SL('', 'digital', 'cyber neon', 'light.neon', 'comp.diagonal'),
  afrofuturism: SL('moebius', 'digital render3d', 'afrofuturist neon', 'light.rim light.volumetric', 'comp.centered'),
  watercolorillo: SL('monet', 'watercolor gouache colpencil', 'pastel blush forest', 'light.soft light.golden', 'comp.thirds comp.negative'),
  animecel: SL('', 'digital gouache', 'pastel candy sunset', 'light.golden light.rim', 'comp.thirds'),
  psychedelic: SL('afklint', 'acrylic digital', 'neon candy', 'light.neon', 'comp.radial'),
  solarpunk: SL('', 'digital watercolor', 'forest sunset', 'light.golden', 'comp.thirds'),
  muralism: SL('kahlo', 'acrylic oil', 'earth sunset', 'light.golden', 'comp.triangle'),
  aboriginaldot: SL('', 'acrylic pigments', 'redcentre earth', 'light.golden', 'comp.radial'),
  streetart: SL('', 'spray acrylic', 'primary neon', 'light.neon', 'comp.centered'),
};

/** Per-engine nudges (kept small): which looks each engine renders best. Score bonus only, never a rule. */
export const ENGINE_FIT: Record<string, { styles: string[]; materials: string[]; palettes: string[] }> = {
  midjourney: { styles: L('ukiyoe artnouveau surrealism watercolorillo cyberpunk synthwave solarpunk afrofuturism impressionism'), materials: L('oil watercolor ink digital gouache'), palettes: L('goldnoir pastel aurora jewel') },
  flux: { styles: L('realism cyberpunk minimalism surrealism impressionism'), materials: L('film35 medium macro longexp render3d digital'), palettes: L('tealorange monochrome goldnoir nordic') },
  chatgpt: { styles: L('watercolorillo animecel popart minimalism impressionism'), materials: L('gouache digital watercolor pastel'), palettes: L('pastel primary candy blush') },
  grok: { styles: L('cyberpunk synthwave psychedelic afrofuturism surrealism'), materials: L('digital render3d spray'), palettes: L('neon cyber aurora sunset') },
  universal: { styles: [], materials: [], palettes: [] },
};

/** Words that read as a mood: they add a mood (and its theme lean) even when no scene keyword matches. */
export const MOOD_WORDS: Record<string, string> = {
  serene: 'serene calm quiet peaceful tranquil gentle still', mysterious: 'mysterious enigmatic secret hidden', euphoric: 'euphoric joyful joy ecstatic', melancholic: 'melancholic lonely sad wistful lonesome',
  dramatic: 'dramatic intense storm', whimsical: 'whimsical quirky playful', ominous: 'ominous menacing sinister', nostalgic: 'nostalgic vintage retro memory', romantic: 'romantic love lovers',
  epic: 'epic grand heroic', dreamy: 'dreamy dream floating', energetic: 'energetic lively vibrant', contemplative: 'contemplative pensive thoughtful', playful: 'playful fun', eerie: 'eerie haunted spooky',
  majestic: 'majestic regal royal', festive: 'festive celebration party', sacred: 'sacred holy divine', tender: 'tender gentle loving', triumphant: 'triumphant victory victorious',
};
