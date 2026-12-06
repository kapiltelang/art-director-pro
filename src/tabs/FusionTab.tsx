import { useState } from 'react';
import { useStudio } from '../store';
import { STYLES } from '../data/styles';
import { Card, Gallery, Section, SearchBox, matches, CustomAdder, Thumb, Segmented } from '../components/ui';
import { customThumb } from '../thumbs/svg';
import { OnlineResults } from '../components/OnlineResults';
import { toEntry } from '../lib/onlineSearch';
import { uid } from '../lib/state';
import {
  FUSION_MAX, FUSION_MIN, addFusionItem, removeFusionItem, setFusionWeight, setFusionRole, distributeEqually,
  normalizeWeights, validateFusion, finalizeFusion, rolesByWeight, totalWeight,
} from '../lib/fusion';
import { slug } from '../lib/text';
import { SuggestBar } from '../components/SuggestBar';
import type { Option, Role } from '../types';

const ROLES: { id: Role; label: string }[] = [
  { id: 'primary', label: 'Primary' },
  { id: 'secondary', label: 'Secondary' },
  { id: 'accent', label: 'Accent' },
];

export function FusionTab() {
  const { state, update, toast } = useStudio();
  const [q, setQ] = useState('');
  const f = state.fusion;
  const v = validateFusion(f.items);
  const total = totalWeight(f.items);
  const full = f.items.length >= FUSION_MAX;

  const customOptions: Option[] = [
    ...state.customStyles.map((c) => ({ id: `custom:${c.id}`, label: c.text, name: c.text, phrase: '', hint: 'Custom', thumb: customThumb(`cs${c.id}`, c.text), img: c.thumb })),
    ...f.items.filter((x) => x.custom && !state.customStyles.some((c) => `custom:${c.id}` === x.id)).map((x) => ({ id: x.id, label: x.name, name: x.name, phrase: '', hint: 'Custom', thumb: customThumb(`cf${x.id}`, x.name) })),
  ];
  const catalogue = [...STYLES, ...customOptions].filter((o) => matches(o, q));
  const thumbOf = (id: string) => [...STYLES, ...customOptions].find((o) => o.id === id)?.thumb || '';

  const toggle = (o: Option) =>
    update((d) => {
      d.fusion = d.fusion.items.some((x) => x.id === o.id)
        ? removeFusionItem(d.fusion, o.id)
        : addFusionItem(d.fusion, { id: o.id, name: o.label, custom: o.id.startsWith('custom:') });
    });

  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 7 · Blend</p>
        <h2>Multi-Style Fusion</h2>
        <p className="muted">Blend {FUSION_MIN}–{FUSION_MAX} art movements with exact influence. Artists stay in their own tab and are never mixed into this fusion.</p>
      </div>
      <SuggestBar kind="fusion" hint="Blends 3 coherent styles as Primary 50% · Secondary 30% · Accent 20% and finalizes it. A fusion you built yourself is never replaced." />

      <Section
        id="fusion-mix"
        title="Your fusion"
        sub={f.items.length ? `${f.items.length} of ${FUSION_MAX} styles` : 'Pick styles from the catalogue below'}
        right={f.items.length > 0 ? <button type="button" className="btn ghost" onClick={() => update((d) => { d.fusion = { items: [], finalized: false, mode: 'equal' }; })} data-testid="fusion-clear">Clear</button> : undefined}
      >
        {f.items.length > 0 && (
          <>
            <div className={`meter${total === 100 ? ' ok' : total > 100 ? ' over' : ''}`} data-testid="fusion-meter">
              <div className="meter-bar">
                {[...f.items].map((x, i) => (
                  <span key={x.id} style={{ width: `${Math.min(100, x.weight)}%`, background: `hsl(${38 + i * 55},55%,${55 - i * 4}%)` }} title={`${x.name} ${x.weight}%`} />
                ))}
              </div>
              <div className="meter-label">
                <strong data-testid="fusion-total">{total}%</strong>
                <span>{total === 100 ? 'Balanced at 100%' : total < 100 ? `${100 - total}% left to assign` : `${total - 100}% over`}</span>
              </div>
            </div>

            <ul className="fusion-list">
              {f.items.map((x) => (
                <li key={x.id} className="fusion-row" data-testid="fusion-row" data-id={x.id}>
                  <div className="fusion-top">
                    <Thumb svg={thumbOf(x.id)} className="mini" />
                    <div className="fusion-name">
                      <strong>{x.name}</strong>
                      <span className={`role-tag ${x.role}`}>{x.role}</span>
                    </div>
                    <button type="button" className="icon-btn" aria-label={`Remove ${x.name}`} onClick={() => update((d) => { d.fusion = removeFusionItem(d.fusion, x.id); })} data-testid="fusion-remove">×</button>
                  </div>
                  <div className="fusion-weight">
                    <input
                      type="range" min={0} max={100} step={1} value={x.weight} aria-label={`${x.name} influence`}
                      data-testid="fusion-slider"
                      onChange={(e) => update((d) => { d.fusion = setFusionWeight(d.fusion, x.id, Number(e.target.value)); })}
                    />
                    <input
                      type="number" min={0} max={100} value={x.weight} aria-label={`${x.name} percent`} className="num"
                      data-testid="fusion-number"
                      onChange={(e) => update((d) => { d.fusion = setFusionWeight(d.fusion, x.id, Number(e.target.value)); })}
                    />
                    <span className="pct">%</span>
                  </div>
                  <Segmented value={x.role} options={ROLES} testid="fusion-role" onChange={(r) => update((d) => { d.fusion = setFusionRole(d.fusion, x.id, r); })} />
                </li>
              ))}
            </ul>

            <div className="btn-row">
              <button type="button" className={`btn${f.mode === 'equal' ? ' active' : ''}`} onClick={() => update((d) => { d.fusion = distributeEqually(d.fusion); })} data-testid="fusion-equal">Equal distribution</button>
              <button type="button" className="btn" onClick={() => update((d) => { d.fusion = normalizeWeights(d.fusion); })} data-testid="fusion-normalize" disabled={!f.items.length}>Scale to 100%</button>
              <button type="button" className="btn" onClick={() => update((d) => { d.fusion = { ...d.fusion, finalized: false, items: rolesByWeight(d.fusion.items) }; })} data-testid="fusion-autoroles">Roles by weight</button>
            </div>
            <p className="muted small">Mode: <span data-testid="fusion-mode">{f.mode === 'equal' ? 'Equal distribution' : 'Manual weighting'}</span></p>

            {!v.ok && (
              <ul className="errors" data-testid="fusion-errors">
                {v.errors.map((e) => <li key={e}>{e}</li>)}
              </ul>
            )}
            <button
              type="button"
              className={`btn gold wide${f.finalized ? ' done' : ''}`}
              disabled={!v.ok}
              data-testid="fusion-finalize"
              onClick={() => { update((d) => { d.fusion = finalizeFusion(d.fusion); }); toast('Fusion finalized and added to the prompt'); }}
            >
              {f.finalized ? '✓ Fusion finalized' : 'Finalize fusion'}
            </button>
            {f.finalized && <p className="muted small" data-testid="fusion-status">Finalized: this weighted blend now drives the style in the prompt. Any change re-opens it.</p>}
          </>
        )}
      </Section>

      <Section id="fusion-catalogue" title="Style catalogue" sub={full ? `Maximum of ${FUSION_MAX} reached: remove one to add another` : 'Tap to add or remove'}>
        <SearchBox value={q} onChange={setQ} placeholder="Search the catalogue" testid="fusion-search" />
        <Gallery dense>
          {catalogue.map((o) => {
            const sel = f.items.some((x) => x.id === o.id);
            const item = f.items.find((x) => x.id === o.id);
            return <Card key={o.id} option={o} testid="fusion-card" selected={sel} disabled={!sel && full} badge={item ? `${item.weight}%` : undefined} onToggle={() => toggle(o)} />;
          })}
        </Gallery>
        <OnlineResults
          q={q}
          kind="style"
          testid="online-fusion"
          isPicked={(r) => state.customStyles.some((c) => c.ref === r.id) && f.items.some((x) => x.id === `custom:${state.customStyles.find((c) => c.ref === r.id)!.id}`)}
          onPick={(r) => {
            const have = state.customStyles.find((c) => c.ref === r.id);
            if (!have && full) return toast(`Fusion is limited to ${FUSION_MAX} styles`);
            update((d) => {
              const entry = d.customStyles.find((c) => c.ref === r.id) || (() => { const e = toEntry(r, 'style', uid('s')); d.customStyles.push(e); return e; })();
              if (!d.fusion.items.some((x) => x.id === `custom:${entry.id}`) && d.fusion.items.length < FUSION_MAX) d.fusion = addFusionItem(d.fusion, { id: `custom:${entry.id}`, name: entry.text, custom: true });
            });
            toast(`Added ${r.title} to the fusion`);
          }}
        />
        <CustomAdder
          placeholder="Add a custom style to the fusion"
          testid="fusion-custom"
          onAdd={(t) => {
            if (full) return toast(`Fusion is limited to ${FUSION_MAX} styles`);
            update((d) => { d.fusion = addFusionItem(d.fusion, { id: `custom:${slug(t)}`, name: t, custom: true }); });
          }}
        />
      </Section>
    </div>
  );
}
