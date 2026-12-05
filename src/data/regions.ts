/** Regional packs. Every region gets equal billing in the UI; none is the default. */
export interface Region {
  id: string;
  label: string;
}

export const REGIONS: Region[] = [
  { id: 'western', label: 'Western movements' },
  { id: 'contemporary', label: 'Global contemporary' },
  { id: 'southasia', label: 'South Asia' },
  { id: 'japan', label: 'Japan' },
  { id: 'china', label: 'China' },
  { id: 'korea', label: 'Korea' },
  { id: 'persia', label: 'Persian & Islamic' },
  { id: 'africa', label: 'Africa' },
  { id: 'ethiopia', label: 'Ethiopia' },
  { id: 'oceania', label: 'Aboriginal Australia & Pacific' },
  { id: 'mexico', label: 'Mexico' },
  { id: 'andes', label: 'Andes' },
  { id: 'native', label: 'Native North America' },
  { id: 'nordic', label: 'Nordic & Celtic' },
  { id: 'byzantine', label: 'Byzantine & Orthodox' },
  { id: 'russia', label: 'Russia & Eastern Europe' },
  { id: 'seasia', label: 'Southeast Asia' },
  { id: 'himalaya', label: 'Himalaya & Tibet' },
];
export const REGION_INDEX: Record<string, Region> = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

/** Standard respect note shown (UI only) on sacred or culturally sensitive traditions. */
export const CARE_NOTE =
  'Sacred or community-held tradition: the prompt describes the visual style “in the manner of” it, with original motifs, and avoids copying sacred symbols, deities or ceremonial designs literally. Credit the tradition when you post.';
