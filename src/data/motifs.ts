import { CARE_NOTE } from './regions';

export interface Motif {
  id: string;
  label: string;
  phrase: string;
  region: string;
  care?: string;
}

const m = (id: string, label: string, region: string, phrase: string, care = false): Motif => ({ id: `motif.${id}`, label, region, phrase, care: care ? CARE_NOTE : undefined });

/** Motifs and patterns from many traditions; phrased as original designs "inspired by", never literal sacred symbols. */
export const MOTIFS: Motif[] = [
  m('geometric', 'Geometric tessellation', 'contemporary', 'crisp repeating geometric tessellations'),
  m('botanical', 'Botanical ornament', 'contemporary', 'flowing botanical ornament'),
  m('celestial', 'Sun, moon & stars', 'contemporary', 'stylised suns, crescent moons and stars'),
  m('lotus', 'Lotus', 'southasia', 'blooming lotus flowers'),
  m('paisley', 'Paisley', 'southasia', 'curling paisley motifs'),
  m('peacock', 'Peacock', 'southasia', 'peacocks with fanned jewel-toned tails'),
  m('rangoli', 'Rangoli', 'southasia', 'symmetrical rangoli-style floor patterns in coloured powder'),
  m('kolam', 'Kolam lines', 'southasia', 'looping kolam-inspired dotted line patterns'),
  m('kathakali', 'Kathakali-inspired masks', 'southasia', 'Kathakali-inspired dramatic painted make-up and voluminous costumes', true),
  m('marigold', 'Marigold garlands', 'southasia', 'strings of marigold garlands'),
  m('diya', 'Oil lamps', 'southasia', 'rows of glowing clay oil lamps'),
  m('sakura', 'Cherry blossoms', 'japan', 'drifting cherry blossom petals'),
  m('waves', 'Crashing waves', 'japan', 'curling stylised waves with claw-like foam'),
  m('seigaiha', 'Seigaiha wave pattern', 'japan', 'overlapping seigaiha wave-scale patterns'),
  m('cranes', 'Cranes', 'japan', 'elegant cranes in flight'),
  m('koi', 'Koi', 'japan', 'koi fish circling in clear water'),
  m('clouds', 'Auspicious clouds', 'china', 'curling auspicious cloud scrolls'),
  m('dragon', 'Dragon', 'china', 'a sinuous dragon winding through clouds'),
  m('peony', 'Peonies', 'china', 'lush blooming peonies'),
  m('lanterns', 'Red lanterns', 'china', 'glowing red paper lanterns'),
  m('magpie', 'Tiger & magpie', 'korea', 'a playful tiger and magpie under a pine tree'),
  m('arabesque', 'Arabesque', 'persia', 'interlacing arabesque scrollwork'),
  m('star', 'Eight-point stars', 'persia', 'interlocking eight-point star patterns'),
  m('cypress', 'Cypress garden', 'persia', 'a walled garden of cypress trees and flowing water channels'),
  m('crescent', 'Crescent & lanterns', 'persia', 'a slender crescent moon and pierced metal lanterns'),
  m('zigzag', 'Bold zig-zag bands', 'africa', 'bold zig-zag and chevron bands'),
  m('adinkra', 'Stamped emblems', 'africa', 'original stamped emblem patterns inspired by Adinkra cloth', true),
  m('savanna', 'Savanna wildlife', 'africa', 'savanna wildlife beneath an acacia tree'),
  m('concentric', 'Concentric circles & tracks', 'oceania', 'original concentric circles and meandering dotted tracks', true),
  m('koru', 'Koru-like spirals', 'oceania', 'original unfurling fern-frond spirals inspired by the koru form', true),
  m('frangipani', 'Frangipani', 'seasia', 'fragrant frangipani blossoms'),
  m('marigoldmx', 'Cempasúchil marigolds', 'mexico', 'heaps of bright orange cempasúchil marigolds'),
  m('calavera', 'Decorated skulls', 'mexico', 'smiling decorated sugar-skull calaveras'),
  m('alebrije', 'Fantastical creatures', 'mexico', 'fantastical alebrije-style creatures covered in patterns'),
  m('banners', 'Paper banners', 'mexico', 'strings of cut-paper banners'),
  m('stepdiamond', 'Stepped diamonds', 'andes', 'stepped diamond and terrace motifs'),
  m('llama', 'Llamas', 'andes', 'woolly llamas on high mountain terraces'),
  m('knotwork', 'Knotwork', 'nordic', 'endless interlaced knotwork borders'),
  m('aurora', 'Aurora', 'nordic', 'ribbons of aurora across a polar sky'),
  m('firebird', 'Firebird', 'russia', 'a fairy-tale firebird with flaming tail feathers'),
  m('berries', 'Golden leaves & berries', 'russia', 'golden curling leaves and red berries'),
  m('almondeyes', 'Large expressive eyes', 'ethiopia', 'figures with large expressive almond-shaped eyes'),
  m('mountains', 'Cloud-wrapped peaks', 'himalaya', 'cloud-wrapped mountain peaks and swirling sky'),
  m('pine', 'Snowy pines', 'nordic', 'snow-laden pine trees'),
  m('pumpkins', 'Carved pumpkins', 'contemporary', 'glowing carved pumpkins'),
  m('confetti', 'Confetti & streamers', 'contemporary', 'bursts of confetti and streamers'),
  m('fireworks', 'Fireworks', 'contemporary', 'blooming fireworks across the night sky'),
];
export const MOTIF_INDEX: Record<string, Motif> = Object.fromEntries(MOTIFS.map((x) => [x.id, x]));
