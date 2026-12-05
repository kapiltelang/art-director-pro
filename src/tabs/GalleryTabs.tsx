import { useState } from 'react';
import { useStudio, toggleIn } from '../store';
import { ARTISTS } from '../data/artists';
import { STYLES } from '../data/styles';
import { MATERIALS, MATERIAL_GROUPS } from '../data/materials';
import { PALETTES } from '../data/colours';
import { Card, Gallery, Section, CustomAdder, RemovableChip, SearchBox, matches, Chip } from '../components/ui';
import { uid } from '../lib/state';
import { addFusionItem, FUSION_MAX } from '../lib/fusion';
import { paletteSentenceFromHex } from '../lib/colorNames';
import type { StudioState } from '../types';

type ListKey = 'artists' | 'styles' | 'materials' | 'colours';
type CustomKey = 'customArtists' | 'customStyles' | 'customMaterials' | 'customColours';

function CustomList({ k }: { k: CustomKey }) {
  const { state, update } = useStudio();
  const list = state[k];
  if (!list.length) return null;
  return (
    <div className="chips">
      {list.map((c) => (
        <RemovableChip key={c.id} testid={`${k}-chip`} onRemove={() => update((d) => { d[k] = d[k].filter((x) => x.id !== c.id); })}>{c.text}</RemovableChip>
      ))}
    </div>
  );
}

function useToggle(key: ListKey) {
  const { state, update } = useStudio();
  return {
    selected: state[key],
    toggle: (id: string) => update((d: StudioState) => { d[key] = toggleIn(d[key], id); }),
  };
}

export function ArtistsTab() {
  const [q, setQ] = useState('');
  const { selected, toggle } = useToggle('artists');
  const { update } = useStudio();
  const list = ARTISTS.filter((a) => matches(a, q));
  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 3 · Influences</p>
        <h2>Artists</h2>
        <p className="muted">Artist influences are kept separate from art movements. Tiles are original motifs “in the manner of” each artist, not reproductions.</p>
      </div>
      <SearchBox value={q} onChange={setQ} placeholder="Search artists, eras, techniques" testid="artist-search" />
      <Section title={`${selected.length} selected`} sub="Tap to add or remove">
        <Gallery>{list.map((o) => <Card key={o.id} option={o} selected={selected.includes(o.id)} onToggle={() => toggle(o.id)} />)}</Gallery>
      </Section>
      <Section title="Custom artist" sub="Any name or reference not in the gallery">
        <CustomList k="customArtists" />
        <CustomAdder placeholder="e.g. S. H. Raza" testid="custom-artist" onAdd={(t) => update((d) => { d.customArtists.push({ id: uid('a'), text: t }); })} />
      </Section>
    </div>
  );
}

export function StylesTab({ goFusion }: { goFusion: () => void }) {
  const [q, setQ] = useState('');
  const { selected, toggle } = useToggle('styles');
  const { state, update, toast } = useStudio();
  const list = STYLES.filter((a) => matches(a, q));
  const sendToFusion = () => {
    update((d) => {
      let f = d.fusion;
      for (const id of d.styles) {
        const st = STYLES.find((s) => s.id === id);
        if (st) f = addFusionItem(f, { id: st.id, name: st.label, custom: false });
      }
      for (const c of d.customStyles) f = addFusionItem(f, { id: `custom:${c.id}`, name: c.text, custom: true });
      d.fusion = f;
    });
    toast(`Sent to Multi-Style Fusion (max ${FUSION_MAX})`);
    goFusion();
  };
  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 4 · Movements</p>
        <h2>Styles</h2>
        <p className="muted">Distinct art movements and visual languages. Pick one or more, or send them to Multi-Style Fusion to weight them precisely.</p>
      </div>
      {state.fusion.finalized && <p className="notice" data-testid="fusion-active-note">A finalized fusion is active: it replaces these individual styles in the prompt.</p>}
      <SearchBox value={q} onChange={setQ} placeholder="Search movements, eras, regions" testid="style-search" />
      <Section title={`${selected.length} selected`} right={<button type="button" className="btn gold" disabled={selected.length + state.customStyles.length < 1} onClick={sendToFusion} data-testid="send-to-fusion">Send to Fusion →</button>}>
        <Gallery>{list.map((o) => <Card key={o.id} option={o} selected={selected.includes(o.id)} onToggle={() => toggle(o.id)} />)}</Gallery>
      </Section>
      <Section title="Custom style" sub="Name any movement or aesthetic">
        <CustomList k="customStyles" />
        <CustomAdder placeholder="e.g. Kerala mural painting" testid="custom-style" onAdd={(t) => update((d) => { d.customStyles.push({ id: uid('s'), text: t }); })} />
      </Section>
    </div>
  );
}

export function MaterialsTab() {
  const [group, setGroup] = useState('All');
  const { selected, toggle } = useToggle('materials');
  const { update } = useStudio();
  const list = MATERIALS.filter((m) => group === 'All' || m.hint === group);
  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 5 · Medium</p>
        <h2>Materials &amp; Techniques</h2>
        <p className="muted">Paint, paper, ink, charcoal, photography, 3D and craft. Each tile shows the surface it produces.</p>
      </div>
      <div className="filter-row">
        {['All', ...MATERIAL_GROUPS].map((g) => <Chip key={g} active={group === g} onClick={() => setGroup(g)} testid={`matgroup-${g}`}>{g}</Chip>)}
      </div>
      <Section title={`${selected.length} selected`}>
        <Gallery>{list.map((o) => <Card key={o.id} option={o} selected={selected.includes(o.id)} onToggle={() => toggle(o.id)} />)}</Gallery>
      </Section>
      <Section title="Custom material">
        <CustomList k="customMaterials" />
        <CustomAdder placeholder="e.g. gold-thread zardozi embroidery" testid="custom-material" onAdd={(t) => update((d) => { d.customMaterials.push({ id: uid('m'), text: t }); })} />
      </Section>
    </div>
  );
}

export function ColoursTab() {
  const { selected, toggle } = useToggle('colours');
  const { update } = useStudio();
  const [hexes, setHexes] = useState<string[]>(['#0f3b4a', '#d9b26f', '#c8553d']);
  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 6 · Colour</p>
        <h2>Colours</h2>
        <p className="muted">Curated palettes with swatches, or build your own. Hex values are converted to colour names so the prompt stays natural.</p>
      </div>
      <Section title={`${selected.length} selected`}>
        <Gallery>
          {PALETTES.map((o) => (
            <Card key={o.id} option={o} selected={selected.includes(o.id)} onToggle={() => toggle(o.id)} />
          ))}
        </Gallery>
      </Section>
      <Section title="Build a palette" sub="Pick up to five colours">
        <div className="swatch-builder">
          {hexes.map((h, i) => (
            <label key={i} className="swatch" style={{ background: h }}>
              <input type="color" value={h} aria-label={`Colour ${i + 1}`} onChange={(e) => setHexes(hexes.map((x, j) => (j === i ? e.target.value : x)))} data-testid={`swatch-${i}`} />
            </label>
          ))}
          {hexes.length < 5 && <button type="button" className="swatch add" onClick={() => setHexes([...hexes, '#ffffff'])} aria-label="Add colour">+</button>}
          {hexes.length > 1 && <button type="button" className="swatch add" onClick={() => setHexes(hexes.slice(0, -1))} aria-label="Remove colour">−</button>}
        </div>
        <p className="muted small" data-testid="palette-preview">{paletteSentenceFromHex(hexes)}</p>
        <button type="button" className="btn" data-testid="add-custom-palette" onClick={() => update((d) => { d.customColours.push({ id: uid('p'), text: paletteSentenceFromHex(hexes) }); })}>Add this palette</button>
      </Section>
      <Section title="Describe colours in words">
        <CustomList k="customColours" />
        <CustomAdder placeholder="e.g. peacock blue and marigold" testid="custom-colour" onAdd={(t) => update((d) => { d.customColours.push({ id: uid('p'), text: t }); })} />
      </Section>
    </div>
  );
}
