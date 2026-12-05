import { useStudio } from '../store';
import { Section, Chip } from '../components/ui';

const STARTERS = [
  'A lone astronaut walking through a field of giant sunflowers',
  'A Rajasthani princess on a palace balcony at dusk',
  'A koi dragon rising from a misty lotus pond',
  'An old bookshop on a rainy Mumbai street at night',
  'A snow leopard on a Himalayan ridge',
  'A neuron forest glowing like a bioluminescent jungle',
];

export function SubjectTab() {
  const { state, update } = useStudio();
  const s = state.subject;
  const set = (k: keyof typeof s, v: string) => update((d) => { d.subject[k] = v; });
  return (
    <div className="tab-body">
      <div className="hero">
        <p className="eyebrow">Step 1 · The brief</p>
        <h2>What are we creating?</h2>
        <p className="muted">Describe the subject in plain words. Everything you pick in the other tabs is woven around it into one clean prompt.</p>
      </div>
      <Section title="Main subject" sub="Who or what is the image about?">
        <textarea data-testid="subject-main" rows={3} value={s.main} placeholder="e.g. A Kathakali dancer mid-spin, silk skirts flaring" onChange={(e) => set('main', e.target.value)} />
      </Section>
      <Section title="Key details" sub="Wardrobe, expression, action, props">
        <textarea data-testid="subject-details" rows={2} value={s.details} placeholder="e.g. eyes closed, holding a brass oil lamp" onChange={(e) => set('details', e.target.value)} />
      </Section>
      <Section title="Setting" sub="Where and when it happens">
        <input data-testid="subject-setting" value={s.setting} placeholder="e.g. an abandoned temple courtyard at dawn" onChange={(e) => set('setting', e.target.value)} />
      </Section>
      <Section title="Need a spark?" sub="Tap a starter to use it as your subject">
        <div className="chips">
          {STARTERS.map((t) => (
            <Chip key={t} active={s.main === t} onClick={() => set('main', t)} testid="starter">{t}</Chip>
          ))}
        </div>
      </Section>
    </div>
  );
}
