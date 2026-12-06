import { useState } from 'react';
import { useStudio, toggleIn } from '../store';
import { ARTISTS, ARTIST_INDEX } from '../data/artists';
import { STYLES, STYLE_INDEX } from '../data/styles';
import { MATERIALS, MATERIAL_GROUPS, MATERIAL_INDEX } from '../data/materials';
import { PALETTES, PALETTE_INDEX } from '../data/colours';
import { CARE_NOTE } from '../data/regions';
import { OnlineResults, OnlineEntryCard } from '../components/OnlineResults';
import { toEntry, type OnlineKind, type OnlineResult } from '../lib/onlineSearch';
import { Card, Gallery, Section, CustomAdder, RemovableChip, SearchBox, matches, Chip, RegionFilter, RecentRow } from '../components/ui';
import { uid } from '../lib/state';
import { addFusionItem, FUSION_MAX } from '../lib/fusion';
import { paletteSentenceFromHex } from '../lib/colorNames';
import { pushRecent, type Library } from '../lib/library';
import { SuggestBar } from '../components/SuggestBar';
import type { Option, StudioState } from '../types';

type ListKey = 'artists' | 'styles' | 'materials' | 'colours';
type CustomKey = 'customArtists' | 'customStyles' | 'customMaterials' | 'customColours';

function CustomList({ k }: { k: CustomKey }) {
  const { state, update } = useStudio();
  const list = state[k];
  if (!list.length) return null;
  const remove = (id: string) => update((d) => { d[k] = d[k].filter((x) => x.id !== id); });
  const online = list.filter((c) => c.src);
  const plain = list.filter((c) => !c.src);
  return (
    <>
      {online.length > 0 && (
        <div className="gallery dense online-entries" data-testid={`${k}-online`}>
          {online.map((c) => <OnlineEntryCard key={c.id} entry={c} testid={`${k}-online-card`} onRemove={() => remove(c.id)} />)}
        </div>
      )}
      {plain.length > 0 && (
        <div className="chips">
          {plain.map((c) => (
            <RemovableChip key={c.id} testid={`${k}-chip`} onRemove={() => remove(c.id)}>{c.text}</RemovableChip>
          ))}
        </div>
      )}
    </>
  );
}

/** Online search wiring for one custom list: tapping a result adds it as a selected custom card in that tab. */
function OnlineFor({ q, k, kind }: { q: string; k: CustomKey; kind: OnlineKind }) {
  const { state, update, toast } = useStudio();
  const prefix = { customArtists: 'a', customStyles: 's', customMaterials: 'm', customColours: 'p' }[k];
  if (kind === 'colour' && /^#?[0-9a-f]{3,8}$/i.test(q.trim())) return null;
  return (
    <OnlineResults
      q={q}
      kind={kind}
      testid={`online-${k}`}
      isPicked={(r) => state[k].some((c) => c.ref === r.id)}
      onPick={(r: OnlineResult) => {
        if (state[k].some((c) => c.ref === r.id)) return toast(`${r.title} is already added`);
        update((d) => { d[k].push(toEntry(r, kind, uid(prefix))); });
        toast(`Added ${r.title}`);
      }}
    />
  );
}

function useToggle(key: ListKey) {
  const { state, update, setLib, lib } = useStudio();
  return {
    selected: state[key],
    recent: lib.recent[key as keyof Library['recent']] || [],
    toggle: (id: string) => {
      const on = !state[key].includes(id);
      update((d: StudioState) => { d[key] = toggleIn(d[key], id); });
      if (on) setLib((l) => pushRecent(l, key as keyof Library['recent'], id));
    },
  };
}

const regionsOf = (opts: Option[]) => Array.from(new Set(opts.map((o) => o.region).filter(Boolean) as string[]));

export function ArtistsTab() {
  const [q, setQ] = useState('');
  const { selected, toggle, recent } = useToggle('artists');
  const { update } = useStudio();
  const list = ARTISTS.filter((a) => matches(a, q));
  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 3 · Influences</p>
        <h2>Artists</h2>
        <p className="muted">Artist influences are kept separate from art movements. Tiles are original motifs “in the manner of” each artist, not reproductions.</p>
      </div>
      <SuggestBar kind="artists" />
      <RecentRow ids={recent} index={ARTIST_INDEX} selected={selected} onToggle={toggle} testid="recent-artists" />
      <SearchBox value={q} onChange={setQ} placeholder="Search artists, eras, techniques" testid="artist-search" />
      <Section title={`${selected.length} selected`} sub="Tap to add or remove">
        <Gallery>{list.map((o) => <Card key={o.id} option={o} selected={selected.includes(o.id)} onToggle={() => toggle(o.id)} />)}</Gallery>
        <OnlineFor q={q} k="customArtists" kind="artist" />
      </Section>
      <Section title="Custom artist" sub="Any name or reference not in the gallery">
        <CustomList k="customArtists" />
        <CustomAdder placeholder="e.g. Yayoi Kusama" testid="custom-artist" onAdd={(t) => update((d) => { d.customArtists.push({ id: uid('a'), text: t }); })} />
      </Section>
    </div>
  );
}

export function StylesTab({ goFusion }: { goFusion: () => void }) {
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('all');
  const { selected, toggle, recent } = useToggle('styles');
  const { state, update, toast } = useStudio();
  const list = STYLES.filter((a) => (region === 'all' || a.region === region) && matches(a, q));
  const careSel = selected.map((id) => STYLE_INDEX[id]).filter((s) => s?.care);
  const sendToFusion = () => {
    update((d) => {
      let f = d.fusion;
      for (const id of d.styles) {
        const st = STYLE_INDEX[id];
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
        <p className="eyebrow">Step 4 · Movements & traditions</p>
        <h2>Styles</h2>
        <p className="muted">{STYLES.length} art movements and world traditions, grouped into regional packs with equal billing. Pick one or more, or weight them precisely in Multi-Style Fusion.</p>
      </div>
      <SuggestBar kind="styles" />
      {state.fusion.finalized && <p className="notice" data-testid="fusion-active-note">A finalized fusion is active: it replaces these individual styles in the prompt.</p>}
      <RecentRow ids={recent} index={STYLE_INDEX} selected={selected} onToggle={toggle} testid="recent-styles" />
      <SearchBox value={q} onChange={setQ} placeholder="Search movements, regions, techniques" testid="style-search" />
      <RegionFilter value={region} onChange={setRegion} available={regionsOf(STYLES)} testid="style-region" />
      {careSel.length > 0 && <p className="notice care-note" data-testid="care-note">❖ {careSel.map((s) => s!.label).join(', ')}: {CARE_NOTE}</p>}
      <Section title={`${selected.length} selected`} right={<button type="button" className="btn gold" disabled={selected.length + state.customStyles.length < 1} onClick={sendToFusion} data-testid="send-to-fusion">Send to Fusion →</button>}>
        <Gallery>{list.map((o) => <Card key={o.id} option={o} selected={selected.includes(o.id)} onToggle={() => toggle(o.id)} />)}</Gallery>
        {!list.length && <p className="muted">No styles match.</p>}
        <OnlineFor q={q} k="customStyles" kind="style" />
      </Section>
      <Section title="Custom style" sub="Name any movement or aesthetic">
        <CustomList k="customStyles" />
        <CustomAdder placeholder="e.g. Haitian naïve painting" testid="custom-style" onAdd={(t) => update((d) => { d.customStyles.push({ id: uid('s'), text: t }); })} />
      </Section>
    </div>
  );
}

export function MaterialsTab() {
  const [group, setGroup] = useState('All');
  const [q, setQ] = useState('');
  const { selected, toggle, recent } = useToggle('materials');
  const { update } = useStudio();
  const list = MATERIALS.filter((m) => (group === 'All' || m.hint === group) && matches(m, q));
  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 5 · Medium</p>
        <h2>Materials &amp; Techniques</h2>
        <p className="muted">Paint, paper, ink, photography, 3D, craft and heritage materials from around the world. Each tile shows the surface it produces.</p>
      </div>
      <SuggestBar kind="materials" />
      <RecentRow ids={recent} index={MATERIAL_INDEX} selected={selected} onToggle={toggle} testid="recent-materials" />
      <SearchBox value={q} onChange={setQ} placeholder="Search materials, e.g. gold leaf, silk, film" testid="material-search" />
      <div className="filter-row">
        {['All', ...MATERIAL_GROUPS].map((g) => <Chip key={g} active={group === g} onClick={() => setGroup(g)} testid={`matgroup-${g}`}>{g}</Chip>)}
      </div>
      <Section title={`${selected.length} selected`}>
        <Gallery>{list.map((o) => <Card key={o.id} option={o} selected={selected.includes(o.id)} onToggle={() => toggle(o.id)} />)}</Gallery>
        {!list.length && <p className="muted">No materials match.</p>}
        <OnlineFor q={q} k="customMaterials" kind="material" />
      </Section>
      <Section title="Custom material">
        <CustomList k="customMaterials" />
        <CustomAdder placeholder="e.g. gold-thread embroidery" testid="custom-material" onAdd={(t) => update((d) => { d.customMaterials.push({ id: uid('m'), text: t }); })} />
      </Section>
    </div>
  );
}

export function ColoursTab() {
  const { selected, toggle, recent } = useToggle('colours');
  const { update } = useStudio();
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('all');
  const [hexes, setHexes] = useState<string[]>(['#0f3b4a', '#d9b26f', '#c8553d']);
  const list = PALETTES.filter((p) => (region === 'all' || p.region === region) && (matches(p, q) || p.colors.some((c) => q.trim() && c.includes(q.trim().toLowerCase()))));
  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 6 · Colour</p>
        <h2>Colours</h2>
        <p className="muted">Curated palettes from many cultures, or build your own. Hex values become colour names (and exact hex for Flux) so the prompt stays natural.</p>
      </div>
      <SuggestBar kind="colours" />
      <RecentRow ids={recent} index={PALETTE_INDEX} selected={selected} onToggle={toggle} testid="recent-colours" />
      <SearchBox value={q} onChange={setQ} placeholder="Search palettes, moods or a hex like #d4a537" testid="colour-search" />
      <RegionFilter value={region} onChange={setRegion} available={regionsOf(PALETTES)} testid="colour-region" />
      <Section title={`${selected.length} selected`}>
        <Gallery>
          {list.map((o) => (
            <Card key={o.id} option={o} selected={selected.includes(o.id)} onToggle={() => toggle(o.id)} />
          ))}
        </Gallery>
        {!list.length && <p className="muted">No palettes match.</p>}
        <OnlineFor q={q} k="customColours" kind="colour" />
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
        <p className="muted small" data-testid="palette-preview">{paletteSentenceFromHex(hexes)} · {hexes.join(' ')}</p>
        <button type="button" className="btn" data-testid="add-custom-palette" onClick={() => update((d) => { d.customColours.push({ id: uid('p'), text: paletteSentenceFromHex(hexes), hexes: [...hexes] }); })}>Add this palette</button>
      </Section>
      <Section title="Describe colours in words">
        <CustomList k="customColours" />
        <CustomAdder placeholder="e.g. peacock blue and marigold" testid="custom-colour" onAdd={(t) => update((d) => { d.customColours.push({ id: uid('p'), text: t }); })} />
      </Section>
    </div>
  );
}
