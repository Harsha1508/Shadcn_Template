import { useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import {
  ArrowUpRight, Check, ChevronLeft, LayoutGrid, SlidersHorizontal, Star, Workflow, X,
} from 'lucide-react';
import { AGENTS, APPS, CUSTOMER_NAMES } from './data';
import { BorderBtn, GhostBtn } from './components/Chrome';
import { SlideDrawer } from './components/Overlays';
import { Petal } from './components/primitives';
import { AppGlyph } from './pages/AskRune';
import { useAppUI, type CreatedTaskPayload, type TaskDraft } from './uiContext';

export type ThemeState = {
  appearance: 'light' | 'dark' | 'system';
  accent: string;
  density: 'comfortable' | 'compact';
  layout?: 'classic' | 'rail';
};

const DEFAULT_THEME: ThemeState = { appearance: 'light', accent: 'neutral', density: 'comfortable', layout: 'classic' };

/* Shared modal overlay: dim backdrop, click + Escape to close, lg-in card entrance */
function Overlay({ open, onClose, cardClassName, backdrop = 'bg-black/30', children }: {
  open: boolean; onClose: () => void; cardClassName: string; backdrop?: string; children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center ${backdrop}`} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        onClick={e => e.stopPropagation()}
        className={cardClassName}
        style={{ animation: 'lg-in .28s cubic-bezier(.16,1,.3,1) both' }}
      >
        {children}
      </div>
    </div>
  );
}

function CloseBtn({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Close"
      className="flex size-7 shrink-0 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary"
    >
      <X className="size-4" />
    </button>
  );
}

/* Agent flower — 8 ellipses rotated 45° apart in the palette colours */
export function Flower({ colors, size }: { colors: readonly string[]; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
      {colors.map((c, i) => (
        <ellipse key={i} cx="8" cy="3.1" rx="2.05" ry="3.1" fill={c} transform={`rotate(${i * 45} 8 8)`} />
      ))}
    </svg>
  );
}

export type ColourKey = 'rainbow' | 'pink' | 'mint' | 'blue' | 'purple' | 'orange' | 'green' | 'grey';

export const PALETTES: { key: ColourKey; label: string; colors: readonly string[] }[] = [
  { key: 'rainbow', label: 'Rainbow', colors: AGENTS[0].colors },
  { key: 'pink', label: 'Pink', colors: AGENTS[1].colors },
  { key: 'mint', label: 'Mint', colors: AGENTS[2].colors },
  { key: 'blue', label: 'Blue', colors: AGENTS[3].colors },
  { key: 'purple', label: 'Purple', colors: AGENTS[4].colors },
  { key: 'orange', label: 'Orange', colors: ['#F97316', '#FB923C', '#FACC15', '#F59E0B', '#EA580C', '#FDBA74', '#FDE68A', '#C2410C'] },
  { key: 'green', label: 'Green', colors: ['#22C55E', '#86EFAC', '#4ADE80', '#16A34A', '#A3E635', '#D9F99D', '#65A30D', '#34D399'] },
  { key: 'grey', label: 'Grey', colors: ['#A1A1AA', '#D4D4D8', '#71717A', '#E4E4E7', '#52525B', '#F4F4F5', '#8E8E93', '#3F3F46'] },
];

/* ---------------- Themes dialog ---------------- */

const APPEARANCES: { id: ThemeState['appearance']; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'System' },
];

const ACCENTS: { id: string; label: string; color: string }[] = [
  { id: 'neutral', label: 'Neutral', color: '#09090b' },
  { id: 'blue', label: 'Blue', color: '#2563eb' },
  { id: 'violet', label: 'Violet', color: '#7c3aed' },
  { id: 'rose', label: 'Rose', color: '#e11d48' },
  { id: 'orange', label: 'Orange', color: '#ea580c' },
  { id: 'green', label: 'Green', color: '#16a34a' },
  { id: 'teal', label: 'Teal', color: '#0d9488' },
];

function AppearanceSkeleton({ dark }: { dark: boolean }) {
  return (
    <div className={`flex h-16 w-full gap-2 p-2 ${dark ? 'bg-[#111]' : 'bg-white'}`}>
      <span className={`w-3.5 shrink-0 rounded-[3px] ${dark ? 'bg-white/10' : 'bg-black/[0.08]'}`} />
      <span className="flex flex-1 flex-col gap-1.5">
        <span className={`h-1.5 w-3/4 rounded-full ${dark ? 'bg-white/25' : 'bg-black/15'}`} />
        <span className={`h-1.5 w-1/2 rounded-full ${dark ? 'bg-white/15' : 'bg-black/10'}`} />
        <span className={`mt-auto h-4 rounded-md border ${dark ? 'border-white/15 bg-white/[0.06]' : 'border-black/10 bg-black/[0.04]'}`} />
      </span>
    </div>
  );
}

function AppearancePreview({ kind }: { kind: ThemeState['appearance'] }) {
  if (kind === 'system') {
    return (
      <div className="flex h-16 w-full">
        <div className="flex w-1/2 gap-1.5 bg-white p-2">
          <span className="w-2.5 shrink-0 rounded-[3px] bg-black/[0.08]" />
          <span className="flex flex-1 flex-col gap-1.5">
            <span className="h-1.5 w-4/5 rounded-full bg-black/15" />
            <span className="h-1.5 w-3/5 rounded-full bg-black/10" />
            <span className="mt-auto h-3 rounded border border-black/10 bg-black/[0.04]" />
          </span>
        </div>
        <div className="flex w-1/2 gap-1.5 bg-[#111] p-2">
          <span className="w-2.5 shrink-0 rounded-[3px] bg-white/10" />
          <span className="flex flex-1 flex-col gap-1.5">
            <span className="h-1.5 w-4/5 rounded-full bg-white/25" />
            <span className="h-1.5 w-3/5 rounded-full bg-white/15" />
            <span className="mt-auto h-3 rounded border border-white/15 bg-white/[0.06]" />
          </span>
        </div>
      </div>
    );
  }
  return <AppearanceSkeleton dark={kind === 'dark'} />;
}

function DensityPreview({ rows }: { rows: number }) {
  return (
    <div className="flex h-full flex-col justify-center gap-1.5">
      {Array.from({ length: rows }).map((_, i) => (
        <span key={i} className="flex items-center gap-1.5">
          <span className="size-1.5 shrink-0 rounded-full bg-black/25 dark:bg-white/25" />
          <span className="h-1.5 flex-1 rounded-full bg-black/10 dark:bg-white/10" />
        </span>
      ))}
    </div>
  );
}

export function ThemesDialog({ open, theme, onChange, onClose }: {
  open: boolean; theme: ThemeState; onChange: (t: ThemeState) => void; onClose: () => void;
}) {
  return (
    <Overlay open={open} onClose={onClose} backdrop="bg-transparent" cardClassName="w-[480px] max-w-[94vw] rounded-2xl border border-border bg-appBg p-6 shadow-2xl">
      <div className="flex items-start justify-between">
        <h2 className="text-title font-medium text-textPrimary">Themes</h2>
        <CloseBtn onClick={onClose} />
      </div>
      <p className="mt-1 text-caption text-textMuted">Changes apply straight away.</p>

      <div className="mt-5 text-label font-medium text-textPrimary">Appearance</div>
      <div className="mt-3 flex gap-3">
        {APPEARANCES.map(a => {
          const selected = theme.appearance === a.id;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => onChange({ ...theme, appearance: a.id })}
              aria-pressed={selected}
              className="w-[128px] text-left"
            >
              <span className={`relative flex h-16 w-full overflow-hidden rounded-lg border border-border ${selected ? 'ring-2 ring-textPrimary' : ''}`}>
                <AppearancePreview kind={a.id} />
              </span>
              <span className={`mt-1.5 block text-center text-caption ${selected ? 'font-medium text-textPrimary' : 'text-textMuted'}`}>
                {a.label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 text-label font-medium text-textPrimary">Theme colour</div>
      <div className="mt-3 flex gap-3">
        {ACCENTS.map(a => {
          const selected = theme.accent === a.id;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => onChange({ ...theme, accent: a.id })}
              aria-pressed={selected}
              className="flex flex-col items-center"
            >
              <span
                className={`flex size-7 items-center justify-center rounded-md ${selected ? 'ring-2 ring-textPrimary ring-offset-2 ring-offset-appBg' : ''} ${a.id === 'neutral' ? 'bg-black' : ''}`}
                style={a.id === 'neutral' ? undefined : { background: a.color }}
              >
                {selected && <Check className="size-4 text-white" />}
              </span>
              <span className="mt-1.5 text-[11px] text-textMuted">{a.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 text-label font-medium text-textPrimary">Density</div>
      <div className="mt-3 flex gap-3">
        {([
          { id: 'comfortable' as const, label: 'Comfortable', rows: 3 },
          { id: 'compact' as const, label: 'Compact', rows: 4 },
        ]).map(d => {
          const selected = theme.density === d.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onChange({ ...theme, density: d.id })}
              aria-pressed={selected}
              className="w-[144px] text-left"
            >
              <span className={`block h-[72px] rounded-lg border border-border p-2.5 ${selected ? 'ring-2 ring-textPrimary' : ''}`}>
                <DensityPreview rows={d.rows} />
              </span>
              <span className={`mt-1.5 block text-center text-caption ${selected ? 'font-medium text-textPrimary' : 'text-textMuted'}`}>
                {d.label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex items-baseline gap-2">
        <span className="text-label font-medium text-textPrimary">Layout style</span>
        <span className="text-caption text-textMuted">Phones always use Classic.</span>
      </div>
      <div className="mt-2.5 flex gap-2">
        {([
          { id: 'classic' as const, label: 'Classic sidebar' },
          { id: 'rail' as const, label: 'Compact rail' },
        ]).map(l => {
          const selected = (theme.layout ?? 'classic') === l.id;
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => onChange({ ...theme, layout: l.id })}
              className={`inline-flex h-8 items-center rounded-md border px-3 text-caption ${
                selected ? 'border-textPrimary bg-panelBg font-medium text-textPrimary' : 'border-border text-textSecondary hover:bg-panelBg'
              }`}
            >
              {l.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
        <button
          type="button"
          onClick={() => onChange({ ...DEFAULT_THEME })}
          className="text-label text-textMuted hover:text-textPrimary"
        >
          Reset to defaults
        </button>
        <button
          type="button"
          onClick={onClose}
          className="flex h-control items-center rounded-md bg-brand px-3.5 text-label font-medium text-brandFg hover:opacity-90"
        >
          Done
        </button>
      </div>
    </Overlay>
  );
}

/* ---------------- Add Agent wizard ---------------- */

const MODELS: { title: string; desc: string }[] = [
  { title: 'Auto', desc: 'Picks the right model for each request' },
  { title: 'Fast', desc: 'Quick answers and simple lookups' },
  { title: 'Balanced', desc: 'Good for most drafting and summaries' },
  { title: 'Deep reasoning', desc: 'Slower; for analysis and multi-step work' },
];

const SKILLS = [
  'Summarise contracts', 'Draft emails', 'Create tasks', 'Chase invoices',
  'Research the web', 'Analyse data & charts', 'Update records', 'Book meetings',
];

const CONTEXT_ITEMS = [
  'Customers & people', 'Contracts & tasks', 'Balances & transactions', 'Messages & notes',
];

const TONES = ['Friendly', 'Concise', 'Formal'];

function ToggleSwitch({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onToggle}
      className={`relative h-5 w-8 shrink-0 rounded-full ${on ? 'bg-brand' : 'bg-black/15 dark:bg-white/20'}`}
    >
      <span className={`absolute left-0.5 top-0.5 size-4 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-3' : 'translate-x-0'}`} />
    </button>
  );
}

export function AddAgentDialog({ open, onClose, onCreated }: {
  open: boolean;
  onClose: () => void;
  onCreated: (agent: { name: string; role: string; colors: readonly string[]; model: string; tone: string }) => void;
}) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [colourKey, setColourKey] = useState<ColourKey>('orange');
  const [model, setModel] = useState('Auto');
  const [skills, setSkills] = useState<boolean[]>([true, true, true, false, false, false, false, false]);
  const [context, setContext] = useState<boolean[]>([true, true, true, true]);
  const [tone, setTone] = useState('Friendly');
  const [instructions, setInstructions] = useState('');

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setName('');
    setRole('');
    setColourKey('orange');
    setModel('Auto');
    setSkills([true, true, true, false, false, false, false, false]);
    setContext([true, true, true, true]);
    setTone('Friendly');
    setInstructions('');
  }, [open]);

  const active = PALETTES.find(p => p.key === colourKey) ?? PALETTES[5];
  const continueDisabled = step === 1 && !name.trim();

  const handleContinue = () => {
    if (step < 5) {
      setStep(s => s + 1);
    } else {
      onCreated({
        name: name.trim() || 'Untitled agent',
        role: role.trim() || 'Custom assistant',
        colors: active.colors,
        model,
        tone,
      });
    }
  };

  const toggleList = (setter: Dispatch<SetStateAction<boolean[]>>, idx: number) =>
    setter(prev => prev.map((v, i) => (i === idx ? !v : v)));

  return (
    <Overlay open={open} onClose={onClose} backdrop="bg-white/60 dark:bg-black/50" cardClassName="shadow-[0_30px_80px_-20px_#00000040] flex h-[700px] max-h-[93vh] w-[1090px] max-w-[95vw] overflow-hidden rounded-2xl bg-appBg">
      {/* Left live preview */}
      <div
        className="relative w-[51%] shrink-0 overflow-hidden border-r border-border bg-panelBg"
        style={{ background: 'radial-gradient(55% 45% at 0% 0%, #fdeed3, transparent 70%)' }}
      >
        <div className="dot-grid absolute inset-0 opacity-20" />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="relative flex items-center justify-center">
            {[240, 320, 400].map(s => (
              <span
                key={s}
                aria-hidden="true"
                className="absolute rounded-full border border-black/[0.07]"
                style={{ width: s, height: s }}
              />
            ))}
            <div className="relative flex size-[128px] items-center justify-center rounded-2xl bg-white shadow-[0_16px_40px_-12px_#00000030]">
              <Flower colors={active.colors} size={64} />
            </div>
          </div>
          <div className="relative z-10 mt-10 min-w-[180px] rounded-xl bg-white px-6 py-3.5 text-center shadow-[0_16px_40px_-16px_#00000030]">
            <div className="text-label font-medium text-[#09090b]">{name.trim() || 'Your agent'}</div>
            <div className="mt-0.5 text-caption text-[#71717a]">{role.trim() || 'What it helps with'}</div>
          </div>
        </div>
      </div>

      {/* Right wizard steps */}
      <div className="flex min-w-0 flex-1 flex-col p-8">
        <div className="flex shrink-0 items-center gap-3">
          <div className="ml-2 flex gap-2">
            {[1, 2, 3, 4, 5].map(i => (
              <span key={i} className={`h-1 w-[62px] rounded-full ${i <= step ? 'bg-brand' : 'bg-panelBg'}`} />
            ))}
          </div>
          <span className="text-caption text-textMuted">{step}/5</span>
          <div className="flex-1" />
          <CloseBtn onClick={onClose} />
        </div>

        <div className="nice-scroll min-h-0 flex-1 overflow-y-auto pt-10">
          {step === 1 && (
            <div>
              <h2 className="text-heading font-medium text-textPrimary">Create your agent</h2>
              <p className="mt-1 text-caption text-textMuted">Give it a name, a job and a colour. You can change them later.</p>

              <div className="mt-7 flex items-center gap-3">
                <div className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-border bg-panelBg/60">
                  <Flower colors={active.colors} size={34} />
                </div>
                <div>
                  <div className="text-caption font-medium text-textSecondary">Colour</div>
                  <div className="mt-2 flex items-center gap-2">
                    {PALETTES.map(p => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => setColourKey(p.key)}
                        aria-label={p.label}
                        aria-pressed={p.key === colourKey}
                        className={`rounded-full p-0.5 ${p.key === colourKey ? 'ring-2 ring-textPrimary' : ''}`}
                      >
                        <Flower colors={p.colors} size={28} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label htmlFor="agent-name" className="mt-6 block text-caption font-medium text-textSecondary">
                Name
                <input
                  id="agent-name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. Nova"
                  className="mt-1.5 h-control-lg w-full rounded-md border border-border bg-appBg px-3 text-label text-textPrimary outline-none placeholder:text-textMuted focus:border-textMuted/50"
                />
              </label>
              <label htmlFor="agent-role" className="mt-6 block text-caption font-medium text-textSecondary">
                Role
                <input
                  id="agent-role"
                  value={role}
                  onChange={e => setRole(e.target.value)}
                  placeholder="e.g. Renewals & upsell"
                  className="mt-1.5 h-control-lg w-full rounded-md border border-border bg-appBg px-3 text-label text-textPrimary outline-none placeholder:text-textMuted focus:border-textMuted/50"
                />
              </label>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="text-heading font-medium text-textPrimary">How smart should it be?</h2>
              <p className="mt-1 text-caption text-textMuted">Pick the right balance of speed and reasoning for this agent.</p>
              <div className="mt-5 space-y-2">
                {MODELS.map(m => {
                  const selected = model === m.title;
                  return (
                    <button
                      key={m.title}
                      type="button"
                      onClick={() => setModel(m.title)}
                      aria-pressed={selected}
                      className={`flex w-full items-center justify-between rounded-panel border p-4 text-left ${selected ? 'border-textPrimary bg-panelBg/60' : 'border-border hover:border-textMuted/40'}`}
                    >
                      <span>
                        <span className="block text-label font-medium text-textPrimary">{m.title}</span>
                        <span className="mt-0.5 block text-caption text-textMuted">{m.desc}</span>
                      </span>
                      {selected && <Check className="size-4 shrink-0 text-textPrimary" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {step === 3 && (
            <div>
              <div className="flex items-baseline justify-between">
                <h2 className="text-heading font-medium text-textPrimary">What can it do?</h2>
                <span className="text-caption text-textMuted">{skills.filter(Boolean).length} on</span>
              </div>
              <div className="mt-4 divide-y divide-border">
                {SKILLS.map((s, i) => (
                  <div key={s} className="flex items-center justify-between py-3">
                    <span className="text-label text-textPrimary">{s}</span>
                    <ToggleSwitch on={skills[i]} label={s} onToggle={() => toggleList(setSkills, i)} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h2 className="text-heading font-medium text-textPrimary">What it can read in the workspace</h2>
              <p className="mt-1 text-caption text-textMuted">Choose which workspace records this agent can read. You can change this later.</p>
              <div className="mt-4 divide-y divide-border">
                {CONTEXT_ITEMS.map((s, i) => (
                  <div key={s} className="flex items-center justify-between py-3">
                    <span className="text-label text-textPrimary">{s}</span>
                    <ToggleSwitch on={context[i]} label={s} onToggle={() => toggleList(setContext, i)} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 5 && (
            <div>
              <h2 className="text-heading font-medium text-textPrimary">How should it sound?</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {TONES.map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTone(t)}
                    aria-pressed={tone === t}
                    className={`flex h-8 items-center rounded-full border px-3 text-label ${tone === t ? 'border-brand bg-brand font-medium text-brandFg' : 'border-border text-textSecondary hover:text-textPrimary'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="mt-6 text-caption font-medium text-textMuted">INSTRUCTIONS</div>
              <textarea
                value={instructions}
                onChange={e => setInstructions(e.target.value)}
                placeholder="Any house rules, tone notes, or formatting preferences…"
                aria-label="Instructions"
                className="mt-1.5 h-28 w-full resize-none rounded-md border border-border bg-appBg p-3 text-label text-textPrimary outline-none placeholder:text-textMuted focus:border-textMuted/50"
              />
            </div>
          )}
        </div>

        <div className="mt-auto flex shrink-0 items-center pt-6">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep(s => Math.max(1, s - 1))}
              className="inline-flex h-control items-center gap-1 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
            >
              <ChevronLeft className="size-4" /> Back
            </button>
          )}
          {step > 1 && <div className="flex-1" />}
          <button
            type="button"
            disabled={continueDisabled}
            onClick={handleContinue}
            className={`flex h-10 items-center justify-center rounded-lg px-6 ${step === 1 ? 'flex-1' : ''} text-label font-medium ${continueDisabled ? 'cursor-not-allowed bg-sendIdle text-white' : 'bg-brand text-brandFg hover:opacity-90'}`}
          >
            {step === 5 ? 'Create agent' : 'Continue'}
          </button>
        </div>
      </div>
    </Overlay>
  );
}

/* ---------------- New Task drawer (matches tasks_new.png) ---------------- */

const LINKED_OPTIONS = [
  'Quarterly check-in',
  'Contract CT-1001 · Scale plan subscription',
  'Invoice INV-00150',
  'Onboarding kickoff',
];

const DUE_OPTIONS = ['Today', 'Tomorrow', 'In 3 days', 'Next week'];
const DUE_DATES = ['2026-10-27', '2026-10-28', '2026-10-30', '2026-11-03'];

const OWNERS = ['Jane Moore', 'Veronica Han', 'John Harry', 'Lily Sinh Katty'];

const FIELD_LABEL = 'text-[11px] font-medium uppercase tracking-wide text-textMuted';
const FIELD_CONTROL = 'mt-1.5 h-9 w-full rounded-md border border-border bg-appBg px-3 text-label text-textPrimary outline-none focus:border-textMuted/50';

export function NewTaskDialog({ open, preset, onClose, onCreated }: {
  open: boolean;
  preset?: TaskDraft | null;
  onClose: () => void;
  onCreated: (task: CreatedTaskPayload) => void;
}) {
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [linked, setLinked] = useState('');
  const [dueIdx, setDueIdx] = useState(1);
  const [dateVal, setDateVal] = useState(DUE_DATES[1]);
  const [owner, setOwner] = useState('Jane Moore');

  useEffect(() => {
    if (!open) return;
    setTitle(preset?.title ?? '');
    setCompany(preset?.company ?? '');
    setLinked(preset?.linked ?? '');
    const di = preset?.dueIdx ?? 1;
    setDueIdx(di);
    setDateVal(DUE_DATES[di] ?? DUE_DATES[1]);
    setOwner('Jane Moore');
  }, [open, preset]);

  const canAdd = Boolean(title.trim() && company);

  const submit = () => {
    if (!canAdd) return;
    const dueLabel = DUE_OPTIONS[dueIdx] ?? dateVal;
    onCreated({
      title: title.trim(),
      company,
      linked: linked || company,
      due: dueLabel,
      dueTone: dueIdx === 0 ? 'orange' : 'grey',
      owner,
      group: dueIdx === 0 ? 'Today' : 'Upcoming',
    });
  };

  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      title="New task"
      icon={<SlidersHorizontal className="size-4" />}
      widthClass="w-[440px]"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-control items-center rounded-md px-3 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canAdd}
            onClick={submit}
            className={`inline-flex h-control items-center rounded-md px-3.5 text-label font-medium ${canAdd ? 'bg-brand text-brandFg hover:opacity-90' : 'cursor-not-allowed bg-sendIdle text-white'}`}
          >
            Add task
          </button>
        </>
      }
    >
      <div className="space-y-5 p-5">
        <label htmlFor="task-title" className="block">
          <span className={FIELD_LABEL}>Task</span>
          <input
            id="task-title"
            autoFocus
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g. Send renewal pricing"
            className={FIELD_CONTROL}
          />
        </label>

        <label htmlFor="task-company" className="block">
          <span className={FIELD_LABEL}>Company</span>
          <select
            id="task-company"
            value={company}
            onChange={e => { setCompany(e.target.value); setLinked(''); }}
            className={FIELD_CONTROL}
          >
            <option value="" disabled>Choose a company</option>
            {CUSTOMER_NAMES.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>

        <label htmlFor="task-linked" className="block">
          <span className={FIELD_LABEL}>Linked to</span>
          <select
            id="task-linked"
            value={linked}
            onChange={e => setLinked(e.target.value)}
            disabled={!company}
            className={`${FIELD_CONTROL} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <option value="">{company ? 'Optional — choose a record' : 'Pick a company first'}</option>
            {LINKED_OPTIONS.map(o => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>

        <div>
          <span className={FIELD_LABEL}>Due</span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {DUE_OPTIONS.map((d, i) => (
              <button
                key={d}
                type="button"
                onClick={() => { setDueIdx(i); setDateVal(DUE_DATES[i]); }}
                aria-pressed={dueIdx === i}
                className={`inline-flex h-7 items-center rounded-md border px-2.5 text-caption transition-colors ${
                  dueIdx === i
                    ? 'border-brand bg-brand font-medium text-brandFg'
                    : 'border-border bg-appBg text-textSecondary hover:bg-panelBg hover:text-textPrimary'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <input
            type="date"
            value={dateVal}
            onChange={e => setDateVal(e.target.value)}
            className={`${FIELD_CONTROL} mt-2`}
          />
        </div>

        <label htmlFor="task-owner" className="block">
          <span className={FIELD_LABEL}>Owner</span>
          <select
            id="task-owner"
            value={owner}
            onChange={e => setOwner(e.target.value)}
            className={FIELD_CONTROL}
          >
            {OWNERS.map(o => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>
      </div>
    </SlideDrawer>
  );
}

/* ---------------- App detail drawer (all 4 tabs interactive) ---------------- */

const STRIPE_PARAS = [
  'Enhance the efficiency of your Stripe integrations with AI-powered support integrated directly into our CRM through Stripe MCP (Model Context Protocol).',
  'By connecting to the Stripe MCP (Model Context Protocol) server, you will elevate our CRM’s agent functionalities, enabling seamless access to your Stripe data and the ability to execute actions on your Stripe account from within our CRM.',
];

const STRIPE_FEATURES: { lead: string; rest: string }[] = [
  { lead: 'Read Stripe Data', rest: 'Explore your Stripe data thoroughly to uncover vital insights that can shape your business strategies.' },
  { lead: 'Analyze Recent Events', rest: 'Regularly reviewing this information allows you to adapt swiftly and maintain your industry edge.' },
  { lead: 'Suggest Possible Actions', rest: 'Identify practical steps you can take based on your recent Stripe activities.' },
  { lead: 'Perform Actions On Your Behalf', rest: 'Take advantage of automated tasks that can optimize your Stripe operations.' },
];

export function AppDetailDrawer({ appName, onClose }: { appName: string | null; onClose: () => void }) {
  const ui = useAppUI();
  const [tab, setTab] = useState<'Overview' | 'Automation' | 'Configuration' | 'Resources'>('Overview');
  const [autoSync, setAutoSync] = useState(true);
  const [agentWrite, setAgentWrite] = useState(false);

  useEffect(() => {
    setTab('Overview');
  }, [appName]);

  useEffect(() => {
    if (!appName) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [appName, onClose]);

  if (!appName) return null;
  const app = APPS.find(a => a.name === appName);
  if (!app) return null;

  const isStripe = app.name === 'Stripe MCP';
  const connected = ui.connectedApps.has(app.name);
  const isFav = ui.favoriteApps.has(app.name);
  const url = isStripe ? 'stripe.com/apps/mcp' : `${app.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}.com/apps`;
  const tags = isStripe
    ? ['Accounting', 'Finance', 'Payment', 'Payout', 'Customer', 'Subscription']
    : [app.category === 'Recommended' ? 'Productivity' : app.category, 'CRM', 'Automation'];
  const paras = isStripe
    ? STRIPE_PARAS
    : [app.desc, 'Connect once and your team can use it from records, messages and workflows without leaving Accordee.'];
  const features: { lead: string; rest: string }[] = isStripe
    ? STRIPE_FEATURES
    : [
        { lead: app.headline, rest: app.desc },
        { lead: `${app.name} in workflows`, rest: 'Trigger actions from CRM events and see results on the record.' },
        { lead: 'Works with agents', rest: 'Agents can read and write through this connection with your permission.' },
      ];

  return (
    <>
      <div className="fixed inset-0 z-30" onClick={onClose} />
      <div
        className="fixed inset-y-0 right-0 z-40 flex w-[640px] max-w-full flex-col border-l border-border bg-appBg shadow-2xl"
        style={{ animation: 'mv-from-right .28s cubic-bezier(.16,1,.3,1) both' }}
      >
        <header className="flex h-toolbar shrink-0 items-center gap-2 border-b border-border px-4">
          <LayoutGrid className="size-4 shrink-0 text-textMuted" />
          <span className="text-body text-textMuted">Applications</span>
          <span className="text-textMuted">/</span>
          <span className="truncate text-body font-medium text-textPrimary">{app.name}</span>
          <div className="flex-1" />
          <GhostBtn onClick={() => ui.toggleFavoriteApp(app.name)}>
            <Star className={`size-4 ${isFav ? 'fill-[#f79009] text-[#f79009]' : ''}`} /> Favorite
          </GhostBtn>
          <span className="h-5 w-px bg-border" />
          <GhostBtn onClick={() => { onClose(); ui.openQuickChat('rune', `How can I use ${app.name} with my CRM data?`); }}>
            <Petal agent="rune" size={12} /> Ask AI
          </GhostBtn>
          <CloseBtn onClick={onClose} />
        </header>

        <div className="nice-scroll min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <div className="flex items-start gap-3">
            {app.icon ? (
              <img src={app.icon} alt="" className="size-10 shrink-0 rounded-lg object-cover" />
            ) : (
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-lg text-white"
                style={{ background: `hsl(${app.hue} 65% 55%)` }}
              >
                <AppGlyph name={app.name} />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="text-heading font-medium text-textPrimary">{app.name} on CRM</h2>
              <p className="mt-0.5 truncate text-caption text-textMuted">{url}</p>
            </div>
            <div className="ml-auto shrink-0">
              {connected ? (
                <button
                  type="button"
                  onClick={() => ui.toggleConnectedApp(app.name)}
                  className="flex h-7 items-center gap-1 rounded-md border border-border bg-panelBg px-2.5 text-caption font-medium text-textPrimary hover:bg-kbdBg"
                >
                  <Check className="size-3" /> Connected
                </button>
              ) : (
                <BorderBtn onClick={() => ui.toggleConnectedApp(app.name)}>Connect</BorderBtn>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {tags.map(t => (
              <span key={t} className="flex h-6 items-center rounded-full border border-border px-2.5 text-caption text-textSecondary">
                {t}
              </span>
            ))}
          </div>

          <div className="mt-5 flex gap-4 border-b border-border">
            {(['Overview', 'Automation', 'Configuration', 'Resources'] as const).map(t => {
              const active = tab === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`relative pb-2 text-label transition-colors ${
                    active
                      ? "font-medium text-textPrimary after:absolute after:inset-x-0 after:-bottom-px after:h-[2px] after:bg-brand after:content-['']"
                      : 'text-textSecondary hover:text-textPrimary'
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>

          {tab === 'Overview' && (
            <>
              <h3 className="mt-6 text-[11px] font-medium tracking-wide text-textMuted">DETAILS</h3>
              <div className="mt-2 space-y-3 text-label leading-5 text-textSecondary">
                {paras.map((p, i) => <p key={i}>{p}</p>)}
              </div>

              <h3 className="mt-7 text-[11px] font-medium tracking-wide text-textMuted">FEATURES</h3>
              <div className="mt-2 space-y-3.5">
                {features.map(f => (
                  <div key={f.lead} className="text-label leading-5">
                    <span className="font-medium text-textPrimary">{f.lead}</span>{' '}
                    <span className="text-textSecondary">{f.rest}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'Automation' && (
            <div className="mt-5 space-y-3">
              <div className="text-caption text-textMuted">Ready-made workflow triggers & actions using {app.name}.</div>
              {[
                { title: `Sync new ${app.name} events to Inbox`, desc: 'Posts alerts to team Inbox and updates customer timeline.' },
                { title: `Notify ${app.name} when a contract renews`, desc: 'Sends renewal amount, seat count and owner automatically.' },
                { title: `Let Rune query ${app.name} live`, desc: 'Agents can look up recent activity during chat or meeting prep.' },
              ].map(w => (
                <div key={w.title} className="flex items-center gap-3 rounded-xl border border-border p-3.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-panelBg text-textMuted">
                    <Workflow className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-label font-medium text-textPrimary">{w.title}</div>
                    <div className="mt-0.5 text-caption text-textMuted">{w.desc}</div>
                  </div>
                  <BorderBtn onClick={() => ui.toast(`Enabled automation: ${w.title}`)}>Use</BorderBtn>
                </div>
              ))}
            </div>
          )}

          {tab === 'Configuration' && (
            <div className="mt-5 divide-y divide-border rounded-xl border border-border">
              <div className="flex items-center justify-between gap-4 p-4">
                <div>
                  <div className="text-label font-medium text-textPrimary">Real-time background sync</div>
                  <div className="mt-0.5 text-caption text-textMuted">Keep records updated every 5 minutes automatically.</div>
                </div>
                <ToggleSwitch on={autoSync} onToggle={() => setAutoSync(v => !v)} label="Background sync" />
              </div>
              <div className="flex items-center justify-between gap-4 p-4">
                <div>
                  <div className="text-label font-medium text-textPrimary">Allow AI agents to execute actions</div>
                  <div className="mt-0.5 text-caption text-textMuted">Agents ask for confirmation before writing external changes.</div>
                </div>
                <ToggleSwitch on={agentWrite} onToggle={() => setAgentWrite(v => !v)} label="Agent actions" />
              </div>
              <div className="flex items-center justify-between gap-4 p-4">
                <div>
                  <div className="text-label font-medium text-textPrimary">Workspace endpoint</div>
                  <div className="mt-0.5 font-mono text-caption text-textMuted">https://{url}/v2/webhook</div>
                </div>
                <BorderBtn onClick={() => ui.toast('Webhook URL copied')}>Copy</BorderBtn>
              </div>
            </div>
          )}

          {tab === 'Resources' && (
            <div className="mt-5 divide-y divide-border rounded-xl border border-border">
              {[
                `${app.name} setup guide`,
                'Permissions & security whitepaper',
                'MCP tool schema reference',
                'Troubleshooting connection issues',
              ].map(doc => (
                <button
                  key={doc}
                  type="button"
                  onClick={() => ui.toast(`Opened ${doc}`)}
                  className="flex h-11 w-full items-center justify-between px-4 text-label text-textPrimary hover:bg-panelBg"
                >
                  <span>{doc}</span>
                  <ArrowUpRight className="size-4 text-textMuted" />
                </button>
              ))}
            </div>
          )}
        </div>

        <footer className="flex shrink-0 items-center gap-2 border-t border-border p-4">
          <span className="text-caption text-textMuted">Connected apps can be disconnected in Settings → App Library.</span>
          <div className="flex-1" />
          <BorderBtn onClick={() => { onClose(); ui.openQuickChat('rune', `Explain what ${app.name} unlocks for our team`); }}>
            <Petal agent="rune" size={12} /> Ask AI
          </BorderBtn>
          <button
            type="button"
            onClick={() => {
              if (connected) {
                ui.toast(`Opened ${app.name} dashboard`);
              } else {
                ui.toggleConnectedApp(app.name);
              }
            }}
            className="inline-flex h-control items-center rounded-md bg-brand px-3 text-label font-medium text-brandFg hover:opacity-90"
          >
            {connected ? 'Open app' : 'Connect'}
          </button>
        </footer>
      </div>
    </>
  );
}
