/* ============================================================================
 * CRM & Finance creation wizards — Accordee split-wizard language.
 * Every dialog is built from the shared overlays (WizardModal, SlideDrawer,
 * ModalOverlay) and returns a real row that the owning table page adds to state.
 * ========================================================================== */
import React, { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeftRight, ArrowRight, ArrowUp, Bell, CalendarDays, ChevronDown, Clock, Droplets, Eye, FilePen,
  FileText, Flame, GitFork, Hash, Hourglass, ListFilter, Mail, MessageSquare, Minus, Phone, Plus, Search,
  Sparkles, SquareCheck, Star, Tag, Trash2, Upload, UserPlus, Users, X,
} from 'lucide-react';
import { ModalOverlay, SlideDrawer, WizardModal } from '../components/Overlays';
import { CompanyMark, PersonAvatar, Petal } from '../components/primitives';
import { CUSTOMER_NAMES, money, meshFor } from '../data';

/* ---------------- row types shared with the table pages ---------------- */
export const TEAM = ['Jane Moore', 'Veronica Han', 'John Harry', 'Lily Sinh Katty'];
export type LeadStage = 'New' | 'Qualified' | 'Proposal' | 'Negotiation';
export const LEAD_STAGES: LeadStage[] = ['New', 'Qualified', 'Proposal', 'Negotiation'];
export const STAGE_PROB: Record<LeadStage, number> = { New: 10, Qualified: 25, Proposal: 50, Negotiation: 75 };
export type Rating = 'Excellent' | 'Good' | 'Normal' | 'Bad' | 'Very Bad';
export const RATINGS: Rating[] = ['Excellent', 'Good', 'Normal', 'Bad', 'Very Bad'];
export type CustomerTag = 'B2B' | 'B2C' | 'Enterprise' | 'Mid-market' | 'SaaS' | 'Animation' | 'Education' | 'Pre-seed' | 'Seed';
export interface CustomerRow {
  name: string; location: string; flag: string; founder: string; employees: string; website: string; mesh: number;
  rating: Rating; tags: CustomerTag[]; growth: number | null; owner: string; founded: string; email: string;
}
export type TicketQueue = 'Technical' | 'Billing' | 'Onboarding' | 'Account' | 'Support';
export const QUEUES: TicketQueue[] = ['Technical', 'Billing', 'Onboarding', 'Account'];
export type TicketStatus = 'New' | 'Open' | 'Pending' | 'On hold' | 'Solved';
export type TicketPriority = 'Urgent' | 'High' | 'Normal' | 'Low';
export interface TicketRow {
  code: string; subject: string; customer: string; requester: string; status: TicketStatus; priority: TicketPriority;
  target: string; targetTone: 'red' | 'orange' | 'grey'; queue: TicketQueue; assignee: string; updated: string; channel: string;
}
export type Billing = 'Annual' | 'Quarterly' | 'Monthly';
export interface ContractRow {
  name: string; code: string; customer: string; status: 'Active' | 'Expiring' | 'Awaiting signature' | 'Draft' | 'Ended';
  value: number; start: string; renewal: string; billing: Billing; owner: string;
  signer?: string; signerEmail?: string; autoRenew?: boolean;
}
export type Plan = 'Starter' | 'Growth' | 'Scale' | 'Enterprise';
export const PLANS: { name: Plan; price: number; sub: string }[] = [
  { name: 'Starter', price: 240, sub: 'Small teams getting started' },
  { name: 'Growth', price: 360, sub: 'Most customers pick this' },
  { name: 'Scale', price: 480, sub: 'Larger teams, priority support' },
  { name: 'Enterprise', price: 600, sub: 'Custom terms, SSO and a DPA' },
];
export interface QuoteRow {
  code: string; version?: string; title: string; customer: string;
  status: 'Viewed' | 'Viewed ×2' | 'Sent' | 'Draft' | 'Accepted' | 'Declined' | 'Expired';
  total: number; sent: string; valid: string; validWarn?: string; owner: string; plan: string; seats: number; price: number; discount: number;
}
export interface LeadRow {
  company: string; upsell?: boolean; stage: LeadStage; value: number; prob: number; close: string; contact: string; role: string;
  next: string; source: string; owner: string; last: string; created: string;
  favorite?: boolean; won?: boolean; lost?: boolean; history: { stage: string; by: string; on: string }[];
}
export type InvoiceStatus = 'Draft' | 'Overdue' | 'Open' | 'Paid' | 'Upcoming';
export interface InvoiceLine { desc: string; qty: number; rate: number; note?: string }
export interface InvoiceRow {
  code: string; customer: string; amount: number; issued: string; dueLabel: string; contract: string;
  status: InvoiceStatus; items: InvoiceLine[]; terms: string; due: string; paid?: string; method?: string; contact?: string;
}
export interface DocRow { title: string; company: string; type: string; desc: string; by: string; when: string; size: string }
export type StepKind = 'task' | 'mail' | 'doc' | 'bell' | 'agent' | 'link';
export const STEP_OPTIONS: { kind: StepKind; label: string }[] = [
  { kind: 'task', label: 'Create task' }, { kind: 'mail', label: 'Send email' }, { kind: 'agent', label: 'Run AI agent' },
  { kind: 'bell', label: 'Send notification' }, { kind: 'link', label: 'Post to Slack' },
];
export interface WorkflowRow {
  id: string; name: string; on: boolean; trigger: string; schedule: string; steps: StepKind[]; connect?: boolean; last: string;
  desc?: string; owner?: string; runs?: number;
}

/* ---------------- helpers + form atoms ---------------- */
export const num = (v: string | number) => Number(String(v).replace(/[^0-9.]/g, '')) || 0;
export const fmtDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};
export const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const TODAY_ISO = '2026-10-27';

/** Wizard body control (32px, focus darkens the border). */
export const INPUT = 'h-control-lg w-full min-w-0 rounded-md border border-borderDark bg-appBg px-3 text-label text-textPrimary outline-none transition-colors placeholder:text-textMuted focus:border-textMuted';
/** Drawer body control (28px) — same vocabulary as the New task drawer. */
export const DLABEL = 'text-[11px] font-medium uppercase tracking-wide text-textMuted';
export const DINPUT = 'mt-1.5 h-9 w-full rounded-md border border-border bg-appBg px-3 text-label text-textPrimary outline-none focus:border-textMuted/50';

export function WTitle({ title, sub }: { title: ReactNode; sub: ReactNode }) {
  return (
    <>
      <h2 className="text-heading leading-8 font-medium text-textPrimary">{title}</h2>
      <p className="mt-1.5 text-label text-textMuted">{sub}</p>
    </>
  );
}
export function WField({ label, className = '', children }: { label: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <span className="text-caption text-textMuted">{label}</span>
      {children}
    </div>
  );
}
export function WInput({ value, onChange, placeholder, type = 'text', icon, prefix, suffix, min, max, step, autoFocus, onKeyDown, ariaLabel }:
  { value: string; onChange: (v: string) => void; placeholder?: string; type?: string; icon?: ReactNode; prefix?: ReactNode; suffix?: ReactNode; min?: number; max?: number; step?: number; autoFocus?: boolean; onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void; ariaLabel?: string }) {
  const input = (
    <input
      type={type} value={value} placeholder={placeholder} min={min} max={max} step={step} autoFocus={autoFocus} onKeyDown={onKeyDown}
      aria-label={ariaLabel ?? (typeof placeholder === 'string' ? placeholder : undefined)}
      onChange={e => onChange(e.target.value)}
      className={icon || prefix || suffix ? 'min-w-0 flex-1 bg-transparent text-label text-textPrimary outline-none placeholder:text-textMuted' : INPUT}
    />
  );
  if (!icon && !prefix && !suffix) return input;
  return (
    <span className={`${INPUT} flex items-center gap-2 focus-within:border-textMuted`}>
      {icon && <span className="shrink-0 text-textMuted [&>svg]:size-3.5">{icon}</span>}
      {prefix && <span className="shrink-0 text-textMuted">{prefix}</span>}
      {input}
      {suffix && <span className="shrink-0 text-textMuted">{suffix}</span>}
    </span>
  );
}
export function WTextarea({ value, onChange, placeholder, rows = 4, autoFocus, ariaLabel }: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number; autoFocus?: boolean; ariaLabel?: string }) {
  return (
    <textarea
      value={value} rows={rows} placeholder={placeholder} autoFocus={autoFocus} aria-label={ariaLabel}
      onChange={e => onChange(e.target.value)}
      className="w-full resize-none rounded-md border border-borderDark bg-appBg p-3 text-label leading-5 text-textPrimary outline-none transition-colors placeholder:text-textMuted focus:border-textMuted"
    />
  );
}
export function WSelect({ value, onChange, options, placeholder, icon, ariaLabel }:
  { value: string; onChange: (v: string) => void; options: readonly (string | { value: string; label: string })[]; placeholder?: string; icon?: ReactNode; ariaLabel?: string }) {
  const opts = options.map(o => (typeof o === 'string' ? { value: o, label: o } : o));
  return (
    <span className={`${INPUT} flex items-center gap-2 focus-within:border-textMuted`} data-selected={Boolean(value)}>
      {icon && <span className="shrink-0 text-textMuted [&>svg]:size-3.5">{icon}</span>}
      <select
        value={value} aria-label={ariaLabel ?? placeholder} onChange={e => onChange(e.target.value)}
        className={`h-full min-w-0 flex-1 cursor-pointer appearance-none bg-transparent text-label outline-none ${value ? 'text-textPrimary' : 'text-textMuted'}`}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {opts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown className="size-4 shrink-0 text-textMuted" />
    </span>
  );
}
/** Radio cards (kind of lead, plan tier, headcount, owner…). */
export function WChoice<T extends string>({ options, value, onChange, cols = 2 }:
  { options: { value: T; label: ReactNode; sub?: ReactNode; icon?: ReactNode; right?: ReactNode; leading?: ReactNode }[]; value: T; onChange: (v: T) => void; cols?: number }) {
  return (
    <div role="radiogroup" className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {options.map(o => {
        const on = o.value === value;
        return (
          <button
            key={o.value} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)}
            className={`flex gap-3 rounded-lg border p-3 text-left transition-colors ${on ? 'border-textPrimary bg-panelBg/60 shadow-sm' : 'border-borderDark hover:bg-panelBg/40'}`}
          >
            {o.leading && <span className="flex shrink-0 items-center">{o.leading}</span>}
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              {o.icon && <span className="mb-1 text-textMuted [&>svg]:size-4">{o.icon}</span>}
              <span className="flex w-full items-center justify-between gap-2 text-label text-textPrimary">
                <span className="min-w-0 truncate">{o.label}</span>
                {o.right}
              </span>
              {o.sub && <span className="text-caption text-textMuted">{o.sub}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
/** Pill chips — single or multi select. */
export function WChips<T extends string>({ options, value, onChange, multi, dot }:
  { options: readonly T[]; value: T | T[]; onChange: (v: T | T[]) => void; multi?: boolean; dot?: (o: T) => string | undefined }) {
  const sel = Array.isArray(value) ? value : [value];
  const click = (o: T) => {
    if (multi) onChange(sel.includes(o) ? sel.filter(x => x !== o) : [...sel, o]);
    else onChange(o);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o, i) => {
        const on = sel.includes(o);
        return (
          <button
            key={o} type="button" aria-pressed={on} onClick={() => click(o)}
            style={{ animation: `nw-rise 400ms var(--ease-smooth) ${i * 25}ms both` }}
            className={`flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-label transition-colors ${
              on ? 'border-brand bg-brand font-medium text-brandFg' : 'border-borderDark text-textSecondary hover:border-textMuted/60 hover:text-textPrimary'}`}
          >
            {dot && <span className="size-1.5 rounded-full" style={{ background: on ? 'currentColor' : dot(o) }} />}
            {o}
          </button>
        );
      })}
    </div>
  );
}
export function WToggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-5 w-8 shrink-0 rounded-full transition-colors ${on ? 'bg-brand' : 'bg-black/15 dark:bg-white/20'}`}>
      <span className={`absolute left-0.5 top-0.5 size-4 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-3' : 'translate-x-0'}`} />
    </button>
  );
}
export function WStepper({ value, onChange, min = 1, max = 100000 }:
  { value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  const btn = 'flex size-8 shrink-0 items-center justify-center rounded-md border border-borderDark bg-appBg text-textSecondary transition-colors hover:bg-panelBg hover:text-textPrimary disabled:opacity-40';
  return (
    <span className="inline-flex items-center gap-1.5">
      <button type="button" aria-label="Decrease" disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))} className={btn}><Minus className="size-3.5" /></button>
      <input
        type="number" aria-label="Seats" value={value} min={min} max={max}
        onChange={e => onChange(Math.min(max, Math.max(min, Math.round(num(e.target.value)) || min)))}
        className="h-8 w-[72px] rounded-md border border-borderDark bg-appBg text-center text-label text-textPrimary tabular-nums outline-none focus:border-textMuted"
      />
      <button type="button" aria-label="Increase" disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))} className={btn}><Plus className="size-3.5" /></button>
    </span>
  );
}
/**
 * Popover anchored to a toolbar trigger. Rendered in a body portal with fixed
 * positioning, so it is never clipped by the tab strip's horizontal scroller
 * or a sidebar's vertical one (unlike an absolutely-positioned panel).
 */
export function AnchoredPopover({ trigger, open: controlled, onOpenChange, align = 'right', side = 'bottom', panelClassName = 'w-[240px]', children }:
  { trigger: (p: { open: boolean; toggle: () => void }) => ReactNode; open?: boolean; onOpenChange?: (v: boolean) => void; align?: 'left' | 'right'; side?: 'top' | 'bottom'; panelClassName?: string; children: (close: () => void) => ReactNode }) {
  const [internal, setInternal] = useState(false);
  const isOpen = controlled ?? internal;
  const setOpen = (v: boolean) => { setInternal(v); onOpenChange?.(v); };
  const btnRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  useLayoutEffect(() => {
    if (!isOpen) { setRect(null); return; }
    setRect(btnRef.current?.getBoundingClientRect() ?? null);
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (btnRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const onScroll = (e: Event) => { if (panelRef.current?.contains(e.target as Node)) return; setOpen(false); };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);
  return (
    <>
      <div ref={btnRef} className="inline-flex shrink-0">{trigger({ open: isOpen, toggle: () => setOpen(!isOpen) })}</div>
      {isOpen && rect && createPortal(
        <div
          ref={panelRef} role="dialog"
          className={`fixed z-[70] flex flex-col overflow-hidden rounded-popover border border-borderDark bg-appBg shadow-[0_12px_36px_-8px_#0000002b,0_2px_8px_#00000010] dark:shadow-[0_12px_36px_-8px_#00000080,0_2px_8px_#00000060] ${panelClassName}`}
          style={{
            top: side === 'bottom' ? rect.bottom + 6 : undefined,
            bottom: side === 'top' ? Math.max(12, window.innerHeight - rect.top + 6) : undefined,
            left: align === 'left' ? rect.left : undefined,
            right: align === 'right' ? Math.max(12, window.innerWidth - rect.right) : undefined,
            maxWidth: align === 'left' ? `calc(100vw - ${rect.left + 12}px)` : 'calc(100vw - 24px)',
            maxHeight: 'min(620px, calc(100vh - 140px))',
            animation: side === 'bottom' ? 'fade-in-up .2s cubic-bezier(.16,1,.3,1) both' : 'fade-in .18s cubic-bezier(.16,1,.3,1) both',
          }}
        >
          {children(() => setOpen(false))}
        </div>,
        document.body,
      )}
    </>
  );
}
export function Skel({ w = 'w-28', className = '' }: { w?: string; className?: string }) {
  return <span className={`block h-2 shrink-0 rounded-full bg-kbdBg ${w} ${className}`} />;
}
export function PreviewCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`w-full max-w-[380px] animate-[nw-float_6s_ease-in-out_infinite] rounded-2xl border border-borderDark bg-appBg p-6 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.25)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)] ${className}`}>
      {children}
    </div>
  );
}
const GhostChip = 'inline-flex h-control items-center gap-1.5 rounded-md px-3 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary';
const PrimaryChip = 'inline-flex h-control items-center justify-center gap-1.5 rounded-md px-3.5 text-label font-medium bg-brand text-brandFg hover:opacity-90 disabled:cursor-not-allowed disabled:bg-sendIdle disabled:text-white disabled:opacity-100';
export function DrawerFooter({ onCancel, onSubmit, label, disabled }: { onCancel: () => void; onSubmit: () => void; label: string; disabled?: boolean }) {
  return (
    <>
      <button type="button" onClick={onCancel} className={GhostChip}>Cancel</button>
      <button type="button" disabled={disabled} onClick={onSubmit} className={PrimaryChip}>{label}</button>
    </>
  );
}
function CloseBtn({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Close"
      className="flex size-8 shrink-0 items-center justify-center rounded-md text-textMuted transition-colors hover:bg-panelBg hover:text-textPrimary">
      <X className="size-4" />
    </button>
  );
}
function ModalHead({ title, sub, onClose, padded = true }: { title: string; sub: string; onClose: () => void; padded?: boolean }) {
  return (
    <div className={`flex shrink-0 items-start justify-between gap-4 ${padded ? 'px-6 pb-4 pt-5' : 'pb-4'}`}>
      <div className="min-w-0">
        <h2 className="text-heading font-medium leading-7 text-textPrimary">{title}</h2>
        <p className="mt-1 text-label text-textMuted">{sub}</p>
      </div>
      <CloseBtn onClick={onClose} />
    </div>
  );
}
export const ratingDot: Record<Rating, string> = { Excellent: '#12b76a', Good: '#2e90fa', Normal: '#98a2b3', Bad: '#f79009', 'Very Bad': '#f04438' };
/** Company logo at any size — overrides the 16px chip radius so bigger tiles read as app icons. */
export function Tile({ name, size = 48, className = '' }: { name: string; size?: number; className?: string }) {
  return <CompanyMark name={name} size={size} className={`!rounded-[10px] ${className}`} />;
}

/* ============================================================================
 * 1. New lead
 * ========================================================================== */
export interface NewLead {
  kind: 'new' | 'existing'; company: string; stage: LeadStage; value: number; prob: number; close: string;
  contact: string; role: string; next: string; website: string; location: string; employees: string;
}
const EMP_RANGES = ['1-10', '11-100', '100-199', '200-500', '500-1000'];

export function NewLeadWizard({ open, onClose, onCreated, presetCompany }: {
  open: boolean; onClose: () => void; onCreated: (l: NewLead) => void; presetCompany?: string;
}) {
  const initial = () => ({
    step: 1, kind: 'new' as 'new' | 'existing', company: '', website: '', location: '', employees: '11-100',
    stage: 'New' as LeadStage, value: '', prob: '10', close: addDays(TODAY_ISO, 60), contact: '', role: '', next: '',
  });
  const [s, setS] = useState(initial);
  useEffect(() => {
    if (open) setS({ ...initial(), kind: presetCompany ? 'existing' : 'new', company: presetCompany ?? '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, presetCompany]);
  const up = (p: Partial<typeof s>) => setS(prev => ({ ...prev, ...p }));

  const name = s.company.trim();
  const disabled = s.step === 1 ? !name : s.step === 2 ? !(num(s.value) > 0) : !s.contact.trim();
  const next = () => {
    if (s.step < 3) return up({ step: (s.step + 1) as 1 | 2 | 3 });
    onCreated({
      kind: s.kind, company: name, stage: s.stage, value: num(s.value), prob: Math.min(100, num(s.prob)), close: fmtDate(s.close),
      contact: s.contact.trim(), role: s.role.trim() || 'Contact', next: s.next.trim() || 'Qualify on a first call',
      website: s.website.trim(), location: s.location.trim(), employees: s.employees,
    });
    onClose();
  };
  const stageIdx = LEAD_STAGES.indexOf(s.stage);

  const preview = (
    <div className="flex w-full max-w-[380px] flex-col gap-3">
      <PreviewCard>
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span key={name} className={`size-12 animate-[nw-pop_450ms_var(--ease-smooth)_both] rounded-xl shadow-md mesh-g${name ? meshFor(name) : 4}`} />
            <span className="flex min-w-0 flex-col gap-1">
              <span className="truncate text-[20px] leading-6 font-medium text-textPrimary">{name || 'New company'}</span>
              <span className="flex flex-wrap gap-1.5">
                <span className="inline-flex h-5 shrink-0 items-center gap-1.5 rounded-full border border-borderDark bg-panelBg px-2 text-caption whitespace-nowrap text-textMuted">
                  <span className="size-1.5 rounded-full bg-textMuted" />{s.stage}
                </span>
                {s.kind === 'existing' && (
                  <span className="inline-flex h-5 items-center rounded-chip border border-borderDark px-1.5 text-caption text-textMuted">Upsell</span>
                )}
              </span>
            </span>
          </div>
          <div className="flex flex-col gap-3 border-t border-borderDark pt-4">
            <div className="flex items-center gap-3">
              {s.contact.trim() ? <PersonAvatar name={s.contact.trim()} size={28} /> : <span className="size-7 shrink-0 rounded-full bg-kbdBg" />}
              {s.contact.trim()
                ? <span className="truncate text-label text-textPrimary">{s.contact.trim()} <span className="text-textMuted">· {s.role.trim() || 'Role'}</span></span>
                : <Skel w="w-28" />}
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-caption text-textMuted">Value</span>
              {num(s.value) > 0
                ? <span className="text-label font-medium text-textPrimary tabular-nums">{money(num(s.value))} <span className="font-normal text-textMuted">/ yr</span></span>
                : <Skel w="w-16" />}
            </div>
          </div>
        </div>
      </PreviewCard>
      <div className="flex items-end gap-1.5 px-2" aria-hidden="true">
        {[...LEAD_STAGES, 'Won'].map((st, i) => {
          const on = i === stageIdx;
          return (
            <span key={st} className="flex flex-1 flex-col items-center gap-1.5">
              <span
                key={on ? `${st}-on` : st}
                className={`w-full origin-bottom rounded-md transition-colors duration-300 ${on ? 'animate-[nw-grow_450ms_var(--ease-smooth)_both] bg-brand' : i < stageIdx ? 'bg-brand/30' : 'bg-kbdBg'}`}
                style={{ height: 40 - i * 6 }}
              />
              <span className={`text-micro whitespace-nowrap ${on ? 'text-textPrimary' : 'text-textMuted'}`}>{st}</span>
            </span>
          );
        })}
      </div>
    </div>
  );

  return (
    <WizardModal
      open={open} onClose={onClose} step={s.step} totalSteps={3} onBack={() => up({ step: (s.step - 1) as 1 | 2 })}
      onContinue={next} continueLabel={s.step === 3 ? 'Create lead' : 'Continue'} continueDisabled={disabled}
      glow="radial-gradient(60% 50% at 0% 0%, #d9d6fe, transparent 70%), radial-gradient(45% 40% at 100% 0%, #dbeafe, transparent 70%), radial-gradient(40% 40% at 80% 100%, #fce7f3, transparent 70%)"
      preview={preview}
    >
      <div key={s.step} className="animate-fade-in">
        {s.step === 1 && (
          <>
            <WTitle title="Who's the lead?" sub="A new company, or more business from a customer you already have." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <WChoice
                value={s.kind}
                onChange={k => up({ kind: k, company: '' })}
                options={[
                  { value: 'new', label: 'New company', sub: "Someone who isn't a customer yet", icon: <TargetGlyph /> },
                  { value: 'existing', label: 'Existing customer', sub: 'More seats, a bigger plan, an add-on', icon: <StoreGlyph /> },
                ]}
              />
              {s.kind === 'new' ? (
                <WField label="Company name"><WInput autoFocus placeholder="Northwind Trading" value={s.company} onChange={v => up({ company: v })} /></WField>
              ) : (
                <WField label="Customer">
                  <WSelect value={s.company} onChange={v => up({ company: v })} placeholder="Choose a customer" options={CUSTOMER_NAMES} />
                </WField>
              )}
              <WField label="Website">
                <WInput placeholder="northwind.com" value={s.website} onChange={v => up({ website: v })} icon={<span className="flex size-3.5 items-center justify-center rounded-full border-[1.5px] border-current"><span className="size-1.5 rounded-full border border-current" /></span>} />
              </WField>
              <div className="grid grid-cols-2 gap-3">
                <WField label="Location"><WInput placeholder="Amsterdam, Netherlands" value={s.location} onChange={v => up({ location: v })} /></WField>
                <WField label="Employees">
                  <WSelect ariaLabel="Employees" value={s.employees} onChange={v => up({ employees: v })} options={EMP_RANGES} />
                </WField>
              </div>
            </div>
          </>
        )}
        {s.step === 2 && (
          <>
            <WTitle title="Deal details" sub="Where it sits in the pipeline, what it's worth and when it should close." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <WField label="Stage">
                <WSelect ariaLabel="Stage" value={s.stage} onChange={v => up({ stage: v as LeadStage, prob: String(STAGE_PROB[v as LeadStage]) })} options={LEAD_STAGES} />
              </WField>
              <div className="grid grid-cols-2 gap-3">
                <WField label="Annual value">
                  <WInput type="number" min={0} prefix="$" placeholder="12,000" value={s.value} onChange={v => up({ value: v })} />
                </WField>
                <WField label="Probability">
                  <WInput type="number" min={0} max={100} suffix="%" value={s.prob} onChange={v => up({ prob: v })} />
                </WField>
              </div>
              <WField label="Expected close date">
                <WInput type="date" value={s.close} onChange={v => up({ close: v })} />
              </WField>
            </div>
          </>
        )}
        {s.step === 3 && (
          <>
            <WTitle title="Primary contact" sub="The main contact. You can add more people on the lead page." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <WField label="Contact name"><WInput autoFocus placeholder="Priya Raman" value={s.contact} onChange={v => up({ contact: v })} /></WField>
              <WField label="Role"><WInput placeholder="Head of Operations" value={s.role} onChange={v => up({ role: v })} /></WField>
              <WField label="Next step"><WInput placeholder="Book a discovery call" value={s.next} onChange={v => up({ next: v })} /></WField>
            </div>
          </>
        )}
      </div>
    </WizardModal>
  );
}
function TargetGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.2" fill="currentColor" />
    </svg>
  );
}
function StoreGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path d="M4 9.5 5.6 4h12.8L20 9.5M4 9.5v10h16v-10M4 9.5h16M9.5 19.5v-5h5v5" />
    </svg>
  );
}

/* ============================================================================
 * 2. Add a company
 * ========================================================================== */
export interface NewCompany {
  name: string; website: string; location: string; flag: string; employees: string; founder: string;
  owner: string; tags: CustomerTag[]; rating: Rating; mesh: number; founded: string;
}
const FLAGS: [string, string][] = [
  ['🇺🇸', 'United States'], ['🇬🇧', 'United Kingdom'], ['🇩🇪', 'Germany'], ['🇫🇷', 'France'], ['🇳🇱', 'Netherlands'],
  ['🇪🇸', 'Spain'], ['🇮🇹', 'Italy'], ['🇸🇪', 'Sweden'], ['🇵🇱', 'Poland'], ['🇯🇵', 'Japan'], ['🇸🇬', 'Singapore'],
  ['🇦🇺', 'Australia'], ['🇧🇷', 'Brazil'], ['🇨🇦', 'Canada'], ['🇮🇳', 'India'], ['🇿🇦', 'South Africa'], ['🇦🇪', 'United Arab Emirates'],
];
const HEADCOUNT = [
  { value: '1-10', label: '1 - 10 people', sub: 'Just getting started' },
  { value: '11-100', label: '11 - 100 people', sub: 'Small team' },
  { value: '100-199', label: '100 - 199 people', sub: 'Growing company' },
  { value: '200-500', label: '200 - 500 people', sub: 'Mid-sized' },
  { value: '500-1000', label: '500 - 1,000 people', sub: 'Large organisation' },
];
const COMMERCIAL_TAGS: CustomerTag[] = ['B2B', 'Enterprise', 'SaaS', 'Mid-market'];
const OWNER_ROLES: Record<string, string> = { 'Jane Moore': 'You', 'Veronica Han': 'Account executive', 'John Harry': 'Customer success', 'Lily Sinh Katty': 'Enterprise sales' };

export function AddCompanyWizard({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (c: NewCompany) => void }) {
  const initial = () => ({
    step: 1, mesh: 1 + Math.floor(Math.random() * 6), name: '', website: '', city: '', flag: '🇳🇱', employees: '11-100',
    founder: '', owner: 'Jane Moore', tags: ['B2B'] as CustomerTag[], rating: 'Normal' as Rating, founded: '2019',
  });
  const [s, setS] = useState(initial);
  useEffect(() => { if (open) setS(initial()); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [open]);
  const up = (p: Partial<typeof s>) => setS(prev => ({ ...prev, ...p }));
  const country = FLAGS.find(f => f[0] === s.flag)?.[1] ?? '';
  const location = s.city.trim() ? (/,/.test(s.city.trim()) ? s.city.trim() : `${s.city.trim()}, ${country}`) : '';
  const disabled = s.step === 1 ? !s.name.trim() : s.step === 2 ? !s.city.trim() : s.step === 3 ? !s.founder.trim() : false;
  const next = () => {
    if (s.step < 5) return up({ step: (s.step + 1) as 1 | 2 | 3 | 4 });
    onCreated({
      name: s.name.trim(), website: s.website.trim() || 'company.com', location, flag: s.flag, employees: s.employees, founder: s.founder.trim(),
      owner: s.owner, tags: s.tags, rating: s.rating, mesh: s.mesh, founded: s.founded,
    });
    onClose();
  };
  const meshTile = (cls: string) => <span className={`shrink-0 ${cls} mesh-g${s.mesh}`} />;

  const preview = (
    <PreviewCard>
      <div className="flex items-start justify-between">
        {meshTile('size-16 rounded-xl shadow-xs')}
        {s.rating !== 'Normal' && <span className="rounded-md border px-2 py-0.5 text-caption" style={{ borderColor: '#a6f4c5', background: '#ecfdf3', color: '#067647' }}>{s.rating}</span>}
      </div>
      <div className="mt-5 text-[20px] leading-6 font-medium text-textPrimary">{s.name.trim() || 'Your company'}</div>
      <div className="mt-1 flex items-center gap-1.5 text-caption text-textMuted">
        <span className="flex size-3.5 items-center justify-center rounded-full border-[1.5px] border-current"><span className="size-1.5 rounded-full border border-current" /></span>
        {s.website.trim() || 'website.com'}
      </div>
      <div className="mt-4 flex flex-col gap-3 border-t border-borderDark pt-4">
        {([['Location', location], ['Founder', s.founder.trim()], ['Employees', s.employees], ['Founded', s.founded]] as [string, string][]).map(([k, v], i) => (
          <div key={k} className="grid grid-cols-[84px_1fr] items-center gap-3 text-label" style={{ animation: `nw-rise 520ms var(--ease-smooth) ${120 + i * 70}ms both` }}>
            <span className="text-textMuted">{k}</span>
            {v ? <span className="text-textPrimary">{v}</span> : <Skel w={['w-40', 'w-32', 'w-24', 'w-28'][i]} />}
          </div>
        ))}
      </div>
    </PreviewCard>
  );

  return (
    <WizardModal
      open={open} onClose={onClose} step={s.step} totalSteps={5} onBack={() => up({ step: (s.step - 1) as 1 | 2 | 3 | 4 })}
      onContinue={next} continueLabel={s.step === 5 ? 'Add company' : 'Continue'} continueDisabled={disabled}
      glow="radial-gradient(60% 55% at 0% 0%, #f5d0fe, transparent 70%), radial-gradient(45% 40% at 100% 100%, #ddd6fe, transparent 70%)"
      preview={preview}
    >
      <div key={s.step} className="animate-fade-in">
        {s.step === 1 && (
          <>
            <WTitle title="Add a company" sub="Start with its name, website and a logo colour." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <div className="flex items-center gap-4">
                {meshTile('size-16 rounded-xl shadow-xs')}
                <div className="flex min-w-0 flex-col gap-2">
                  <span className="text-label font-medium text-textPrimary">Logo colour</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[1, 2, 3, 4, 5, 6].map(g => (
                      <button key={g} type="button" aria-label={`Logo colour g${g}`} aria-pressed={s.mesh === g} onClick={() => up({ mesh: g })}
                        className={`size-6 rounded-md ring-offset-2 ring-offset-appBg transition-shadow mesh-g${g} ${s.mesh === g ? 'ring-2 ring-textPrimary' : 'hover:ring-2 hover:ring-borderDark'}`} />
                    ))}
                  </div>
                </div>
              </div>
              <WField label="Company name"><WInput autoFocus placeholder="e.g. Northwind Analytics" value={s.name} onChange={v => up({ name: v })} /></WField>
              <WField label="Website"><WInput placeholder="northwind.com" value={s.website} onChange={v => up({ website: v })} icon={<GlobeGlyph />} /></WField>
            </div>
          </>
        )}
        {s.step === 2 && (
          <>
            <WTitle title="Location & size" sub="Their home city and roughly how many people work there." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <div className="grid grid-cols-[1fr_auto] gap-3">
                <WField label="Location"><WInput autoFocus placeholder="Amsterdam" value={s.city} onChange={v => up({ city: v })} /></WField>
                <WField label="Flag">
                  <WSelect ariaLabel="Flag" value={s.flag} onChange={v => up({ flag: v })} options={FLAGS.map(([e, n]) => ({ value: e, label: `${e}  ${n}` }))} />
                </WField>
              </div>
              <WField label="Employees">
                <WChoice cols={1} value={s.employees} onChange={v => up({ employees: v })}
                  options={HEADCOUNT.map(h => ({ value: h.value, label: h.label, sub: h.sub, right: <Radio on={s.employees === h.value} /> }))} />
              </WField>
            </div>
          </>
        )}
        {s.step === 3 && (
          <>
            <WTitle title="Founder & owner" sub="Who founded it, and who on your team looks after the account." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <WField label="Founder name"><WInput autoFocus placeholder="e.g. Veronica Han" value={s.founder} onChange={v => up({ founder: v })} /></WField>
              <WField label="Account owner">
                <WChoice cols={1} value={s.owner} onChange={v => up({ owner: v })}
                  options={TEAM.map(o => ({ value: o, label: o, sub: OWNER_ROLES[o], leading: <PersonAvatar name={o} size={32} />, right: <Radio on={s.owner === o} /> }))} />
              </WField>
            </div>
          </>
        )}
        {s.step === 4 && (
          <>
            <WTitle title="Commercial details" sub="Segment tags group companies in views; the rating shows account health." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <WField label="Segment tags">
                <WChips multi value={s.tags} onChange={v => up({ tags: v as CustomerTag[] })} options={COMMERCIAL_TAGS} />
              </WField>
              <WField label="Rating">
                <div role="radiogroup" aria-label="Rating" className="grid grid-cols-3 gap-1.5">
                  {(['Excellent', 'Good', 'Normal'] as Rating[]).map(r => {
                    const on = s.rating === r;
                    return (
                      <button key={r} type="button" role="radio" aria-checked={on} onClick={() => up({ rating: r })}
                        className={`flex h-16 flex-col items-center justify-center gap-1.5 rounded-lg border text-caption transition-colors ${on ? 'border-textPrimary bg-card text-textPrimary shadow-sm' : 'border-borderDark text-textSecondary hover:border-textMuted/50'}`}>
                        <span className="flex h-3.5 items-end gap-0.5" aria-hidden="true">
                          {BARS[r].map((c, i) => <span key={i} className="w-1 rounded-full" style={{ height: `${36 + i * 16}%`, background: c }} />)}
                        </span>
                        {r}
                      </button>
                    );
                  })}
                </div>
              </WField>
            </div>
          </>
        )}
        {s.step === 5 && (
          <>
            <WTitle title="Review & add" sub="Check the details. You can still edit everything after." />
            <div className="mt-8 overflow-hidden rounded-panel border border-borderDark pb-4">
              {([
                ['Company', s.name.trim()], ['Website', s.website.trim() || 'company.com'], ['Location', `${s.flag}  ${location}`], ['Employees', s.employees],
                ['Founder', s.founder.trim()], ['Account owner', s.owner], ['Rating', s.rating],
              ] as [string, string][]).map(([k, v], i) => (
                <div key={k} className="flex gap-6 border-b border-borderDark px-4 py-3 text-label last:border-b-0" style={{ animation: `nw-rise 400ms var(--ease-smooth) ${i * 40}ms both` }}>
                  <span className="w-24 shrink-0 text-textMuted">{k}</span>
                  <span className="text-textPrimary">{v}</span>
                </div>
              ))}
              <div className="flex gap-6 px-4 pt-3 text-label">
                <span className="w-24 shrink-0 text-textMuted">Tags</span>
                <span className="flex flex-wrap gap-1.5">
                  {s.tags.length ? s.tags.map(t => <span key={t} className="rounded-md border border-[#b2ddff] bg-[#eff8ff] px-1.5 py-0.5 text-caption text-[#175cd3] dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400">{t}</span>) : <span className="text-textMuted">None</span>}
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </WizardModal>
  );
}
const BARS: Record<Rating, string[]> = {
  Excellent: ['#22c55e', '#22c55e', '#22c55e', '#22c55e', '#22c55e'],
  Good: ['#4ade80', '#4ade80', '#4ade80', '#4ade80', '#e4e4e7'],
  Normal: ['#3b82f6', '#3b82f6', '#3b82f6', '#e4e4e7', '#e4e4e7'],
  Bad: ['#f87171', '#f87171', '#e4e4e7', '#e4e4e7', '#e4e4e7'],
  'Very Bad': ['#ef4444', '#e4e4e7', '#e4e4e7', '#e4e4e7', '#e4e4e7'],
};
function Radio({ on }: { on: boolean }) {
  return (
    <span className={`flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors ${on ? 'border-textPrimary' : 'border-textMuted/50'}`}>
      {on && <span className="size-2 rounded-full bg-textPrimary" />}
    </span>
  );
}
function GlobeGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </svg>
  );
}

/* ============================================================================
 * 3. New quote
 * ========================================================================== */
export interface NewQuote {
  title: string; customer: string; status: 'Draft' | 'Sent'; total: number; valid: string;
  plan: Plan; seats: number; price: number; discount: number; owner: string; kind: 'lead' | 'customer';
}
export function NewQuoteWizard({ open, onClose, onCreated, presetCompany, leads }:
  { open: boolean; onClose: () => void; onCreated: (q: NewQuote) => void; presetCompany?: string; leads: { company: string; stage: string }[] }) {
  const initial = () => ({
    step: 1, kind: 'lead' as 'lead' | 'customer', customer: '', customTitle: '', plan: 'Growth' as Plan, seats: 25, price: 360, discount: 0, valid: addDays(TODAY_ISO, 30), status: 'Draft' as 'Draft' | 'Sent',
  });
  const [s, setS] = useState(initial);
  useEffect(() => {
    if (open) setS({ ...initial(), kind: presetCompany && !leads.some(l => l.company === presetCompany) ? 'customer' : 'lead', customer: presetCompany ?? '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, presetCompany]);
  const up = (p: Partial<typeof s>) => setS(prev => ({ ...prev, ...p }));
  const defaultTitle = s.customer ? `${s.plan} plan for ${s.customer}` : '';
  const title = s.customTitle.trim() || defaultTitle;
  const gross = s.seats * s.price;
  const total = Math.round(gross * (1 - s.discount / 100));
  const disabled = s.step === 1 ? !s.customer : s.step === 2 ? !(s.seats > 0 && s.price > 0) : false;
  const next = () => {
    if (s.step < 3) return up({ step: (s.step + 1) as 1 | 2 });
    onCreated({ title, customer: s.customer, status: s.status, total, valid: fmtDate(s.valid), plan: s.plan, seats: s.seats, price: s.price, discount: s.discount, owner: 'Jane Moore', kind: s.kind });
    onClose();
  };
  const preview = (
    <div className="relative w-full max-w-[380px]">
      <PreviewCard>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[20px] leading-6 font-medium text-textPrimary">Quote</div>
            <div className="mt-0.5 truncate text-caption text-textMuted">{title || 'For…'}</div>
          </div>
          {s.customer ? <Tile name={s.customer} size={32} /> : <span className="size-8 shrink-0 rounded-lg border border-dashed border-borderDark" />}
        </div>
        <div className="mt-5 text-caption text-textMuted">Prepared for</div>
        {s.customer
          ? <div className="mt-1.5 flex items-center gap-2 text-label text-textPrimary"><CompanyMark name={s.customer} /><span className="truncate">{s.customer}</span></div>
          : <Skel w="w-40" className="mt-2" />}
        <div className="mt-4 flex flex-col gap-2 border-t border-borderDark pt-4">
          <div className="flex items-center justify-between gap-3 text-label">
            <span className="font-medium text-textPrimary">{s.plan} plan</span>
            <span className="text-textSecondary tabular-nums">${s.price} × {s.seats}</span>
          </div>
          <div className="text-caption text-textMuted">{s.seats} seats · 12 months{s.discount ? ` · −${s.discount}%` : ''}</div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-borderDark pt-4">
          <span className="text-label text-textSecondary">Total</span>
          <span className="text-[22px] leading-6 font-medium text-textPrimary tabular-nums">{money(total)}</span>
        </div>
      </PreviewCard>
      {s.status === 'Draft' && (
        <span className="absolute -top-2 right-6 -rotate-12 rounded-md border-2 border-[#2a78d6]/50 bg-appBg/80 px-2 py-0.5 text-[11px] font-semibold tracking-wider text-[#2a78d6]">DRAFT</span>
      )}
    </div>
  );
  return (
    <WizardModal
      open={open} onClose={onClose} step={s.step} totalSteps={3} onBack={() => up({ step: Math.max(1, s.step - 1) as 1 | 2 })}
      onContinue={next} continueLabel={s.step === 3 ? (s.status === 'Sent' ? 'Send quote' : 'Create quote') : 'Continue'} continueDisabled={disabled}
      glow="radial-gradient(60% 50% at 0% 0%, #fce7f3, transparent 70%), radial-gradient(45% 40% at 100% 100%, #fde8d7, transparent 70%)"
      preview={preview}
    >
      <div key={s.step} className="animate-fade-in">
        {s.step === 1 && (
          <>
            <WTitle title="Who is it for?" sub="An open lead or one of your customers, and who receives it." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <WChoice value={s.kind} onChange={k => up({ kind: k, customer: '' })} options={[
                { value: 'lead', label: 'An open lead', sub: 'A new deal', icon: <TargetGlyph /> },
                { value: 'customer', label: 'A customer', sub: 'An upgrade or more seats', icon: <StoreGlyph /> },
              ]} />
              <WField label={s.kind === 'lead' ? 'Lead' : 'Customer'}>
                {s.kind === 'lead' ? (
                  <WSelect ariaLabel="Lead" value={s.customer} onChange={v => up({ customer: v })} placeholder="Choose an open lead" options={leads.map(l => ({ value: l.company, label: `${l.company}  ·  ${l.stage}` }))} />
                ) : (
                  <WSelect ariaLabel="Customer" value={s.customer} onChange={v => up({ customer: v })} placeholder="Choose a customer" options={CUSTOMER_NAMES} />
                )}
              </WField>
            </div>
          </>
        )}
        {s.step === 2 && (
          <>
            <WTitle title="Plan & pricing" sub="You can add services, a discount and tax on the quote." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <WField label="Title"><WInput placeholder={defaultTitle || 'Growth plan for …'} value={s.customTitle} onChange={v => up({ customTitle: v })} /></WField>
              <WField label="Plan">
                <WChoice value={s.plan} onChange={v => { const p = PLANS.find(x => x.name === v)!; up({ plan: v, price: p.price }); }}
                  options={PLANS.map(p => ({ value: p.name, label: p.name, sub: `$${p.price} a seat a year` }))} />
              </WField>
              <div className="grid grid-cols-[1fr_1fr] gap-3">
                <WField label="Seats"><WStepper value={s.seats} onChange={v => up({ seats: v })} min={1} max={100000} /></WField>
                <WField label="Price / seat"><WInput type="number" min={0} prefix="$" value={String(s.price)} onChange={v => up({ price: num(v) })} /></WField>
              </div>
              <WField label="Discount">
                <WChips value={String(s.discount)} onChange={v => up({ discount: num(Array.isArray(v) ? v[0] : v) })} options={['0', '5', '10', '12', '15'] as const} />
              </WField>
            </div>
          </>
        )}
        {s.step === 3 && (
          <>
            <WTitle title="Validity & terms" sub="How long the price holds, and whether it goes out now." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <WField label="Valid until"><WInput type="date" value={s.valid} onChange={v => up({ valid: v })} /></WField>
              <WField label="Status">
                <WChoice value={s.status} onChange={v => up({ status: v })} options={[
                  { value: 'Draft', label: 'Draft', sub: 'Save it, nothing is sent yet' },
                  { value: 'Sent', label: 'Sent', sub: 'Email it to the customer now' },
                ]} />
              </WField>
            </div>
          </>
        )}
      </div>
    </WizardModal>
  );
}

/* ============================================================================
 * 4. New contract
 * ========================================================================== */
export interface NewContract {
  name: string; customer: string; value: number; billing: Billing; start: string; renewal: string; autoRenew: boolean;
  signer: string; signerEmail: string; ourSigner: string; plan: Plan;
}
export function NewContractWizard({ open, onClose, onCreated, presetCustomer }: {
  open: boolean; onClose: () => void; onCreated: (c: NewContract) => void; presetCustomer?: string;
}) {
  const initial = () => ({
    step: 1, customer: '', title: 'Growth plan subscription', plan: 'Growth' as Plan, value: '9000', billing: 'Quarterly' as Billing,
    start: TODAY_ISO, renewal: '2027-10-27', autoRenew: true, signer: '', signerEmail: '', ourSigner: 'Veronica Han',
  });
  const [s, setS] = useState(initial);
  useEffect(() => { if (open) setS({ ...initial(), customer: presetCustomer ?? '' }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [open, presetCustomer]);
  const up = (p: Partial<typeof s>) => setS(prev => ({ ...prev, ...p }));
  const disabled = s.step === 1 ? !s.customer || !s.title.trim() : s.step === 2 ? !(num(s.value) > 0) : s.step === 4 ? !(s.signer.trim() && s.signerEmail.trim()) : false;
  const next = () => {
    if (s.step < 5) return up({ step: (s.step + 1) as 1 | 2 | 3 | 4 });
    onCreated({
      name: s.title.trim(), customer: s.customer, value: num(s.value), billing: s.billing, start: fmtDate(s.start), renewal: fmtDate(s.renewal), autoRenew: s.autoRenew,
      signer: s.signer.trim(), signerEmail: s.signerEmail.trim(), ourSigner: s.ourSigner, plan: s.plan,
    });
    onClose();
  };
  const preview = (
    <div className="relative w-full max-w-[380px]">
      <PreviewCard>
        <div className="flex items-center gap-3">
          {s.customer ? <Tile name={s.customer} size={44} /> : <span className="size-11 shrink-0 rounded-lg border border-dashed border-borderDark" />}
          <div className="min-w-0">
            <div className="truncate text-label font-medium text-textPrimary">{s.customer || 'Choose a customer'}</div>
            <div className="text-caption text-textMuted">Order form · Draft</div>
          </div>
        </div>
        <div className="mt-5 text-[22px] leading-7 font-medium text-textPrimary">{s.title.trim() || 'Contract title'}</div>
        <div className="mt-4 flex flex-col gap-2.5">
          {([['Plan', `${s.plan} · ${s.customer ? '25' : '—'} seats`], ['Annual value', num(s.value) > 0 ? `${money(num(s.value))} / yr` : ''], ['Billing', s.billing]] as [string, string][]).map(([k, v], i) => (
            <div key={k} className="flex items-center justify-between gap-3 text-label">
              <span className="text-textMuted">{k}</span>
              {v ? <span className="text-textPrimary">{v}</span> : <Skel w={['w-28', 'w-20', 'w-16'][i]} />}
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 border-t border-borderDark pt-4">
          <div>
            <div className="text-caption text-textMuted">Term</div>
            <div className="text-label text-textPrimary">{fmtDate(s.start)} – {fmtDate(s.renewal)}</div>
          </div>
          <div>
            <div className="text-caption text-textMuted">Auto-renew</div>
            <div className="text-label text-textPrimary">{s.autoRenew ? 'On' : 'Off'}</div>
          </div>
        </div>
      </PreviewCard>
      <span className="absolute right-10 -top-1 rounded-md border-2 border-[#2a78d6]/50 bg-appBg/80 px-2 py-0.5 text-[11px] font-semibold tracking-wider text-[#2a78d6]">DRAFT</span>
    </div>
  );
  return (
    <WizardModal
      open={open} onClose={onClose} step={s.step} totalSteps={5} onBack={() => up({ step: (s.step - 1) as 1 | 2 | 3 | 4 })}
      onContinue={next} continueLabel={s.step === 5 ? 'Create contract' : 'Continue'} continueDisabled={disabled}
      glow="radial-gradient(60% 50% at 0% 0%, #dbeafe, transparent 70%), radial-gradient(45% 40% at 100% 0%, #e0e7ff, transparent 70%)"
      preview={preview}
    >
      <div key={s.step} className="animate-fade-in">
        {s.step === 1 && (
          <>
            <WTitle title="New contract" sub="Who it's for and what to call it." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <WField label="Customer"><WSelect ariaLabel="Customer" value={s.customer} onChange={v => up({ customer: v })} placeholder="Choose a customer" options={CUSTOMER_NAMES} /></WField>
              <WField label="Title"><WInput placeholder="Growth plan subscription" value={s.title} onChange={v => up({ title: v })} /></WField>
            </div>
          </>
        )}
        {s.step === 2 && (
          <>
            <WTitle title="Plan & pricing" sub="Pick a plan and how many people will use it." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <WField label="Plan tier">
                <WChoice value={s.plan} onChange={v => { const p = PLANS.find(x => x.name === v)!; up({ plan: v, value: String(p.price * 25) }); }}
                  options={PLANS.map(p => ({ value: p.name, label: p.name, sub: p.sub, right: <span className="text-right"><span className="block text-label text-textPrimary">${p.price}</span><span className="block text-micro text-textMuted">per seat / yr</span></span> }))} />
              </WField>
              <WField label="Annual value"><WInput type="number" min={0} prefix="$" value={s.value} onChange={v => up({ value: v })} /></WField>
              <WField label="Billing cycle">
                <WChips value={s.billing} onChange={v => up({ billing: v as Billing })} options={['Annual', 'Quarterly', 'Monthly'] as const} />
              </WField>
            </div>
          </>
        )}
        {s.step === 3 && (
          <>
            <WTitle title="Dates & renewal" sub="When it starts, how long it runs and how often you invoice." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <div className="grid grid-cols-2 gap-3">
                <WField label="Start date"><WInput type="date" value={s.start} onChange={v => up({ start: v, renewal: addYear(v) })} /></WField>
                <WField label="Renewal date"><WInput type="date" value={s.renewal} onChange={v => up({ renewal: v })} /></WField>
              </div>
              <div className="flex items-center justify-between gap-4 rounded-lg border border-borderDark p-4">
                <div className="min-w-0">
                  <div className="text-label font-medium text-textPrimary">Auto-renew</div>
                  <div className="mt-0.5 text-caption text-textMuted">{s.autoRenew ? `Renews on ${fmtDate(s.renewal)} unless cancelled` : 'Ends on the renewal date'}</div>
                </div>
                <WToggle on={s.autoRenew} onChange={v => up({ autoRenew: v })} label="Auto-renew" />
              </div>
            </div>
          </>
        )}
        {s.step === 4 && (
          <>
            <WTitle title="Signers" sub="The customer's signer and the owner on your side." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <div className="text-caption font-medium text-textMuted">Signer at {s.customer || 'the customer'}</div>
              <WField label="Signer name"><WInput placeholder="Full name" value={s.signer} onChange={v => up({ signer: v })} /></WField>
              <WField label="Signer email"><WInput type="email" placeholder="name@company.com" value={s.signerEmail} onChange={v => up({ signerEmail: v })} /></WField>
              <WField label="Our signer">
                <WChips value={s.ourSigner} onChange={v => up({ ourSigner: v as string })} options={TEAM as readonly string[]} />
              </WField>
            </div>
          </>
        )}
        {s.step === 5 && (
          <>
            <WTitle title="Review" sub="Check the details. You can still edit everything after." />
            <div className="mt-8 overflow-hidden rounded-panel border border-borderDark pb-4">
              {([
                ['Customer', s.customer], ['Title', s.title.trim()], ['Plan', `${s.plan} · 25 seats`], ['Value', `${money(num(s.value))} / yr`],
                ['Term', `${fmtDate(s.start)} – ${fmtDate(s.renewal)}`], ['Billing', `${s.billing}${s.autoRenew ? ' · auto-renews' : ''}`],
                ['Signer', `${s.signer.trim()}, ${s.signerEmail.trim()}`], ['Owner', s.ourSigner],
              ] as [string, string][]).map(([k, v], i) => (
                <div key={k} className="flex gap-6 border-b border-borderDark px-4 py-3 text-label last:border-b-0" style={{ animation: `nw-rise 400ms var(--ease-smooth) ${i * 40}ms both` }}>
                  <span className="w-16 shrink-0 text-textMuted">{k}</span>
                  <span className="text-textPrimary">{v}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </WizardModal>
  );
}
function addYear(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  d.setFullYear(d.getFullYear() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* ============================================================================
 * 5. Add person (drawer)
 * ========================================================================== */
export function AddPersonDrawer({ open, onClose, onCreated, presetCompany }:
  { open: boolean; onClose: () => void; onCreated: (p: { name: string; role: string; company: string; email: string; phone: string }) => void; presetCompany?: string }) {
  const [company, setCompany] = useState(presetCompany ?? '');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  useEffect(() => {
    if (!open) return;
    setCompany(presetCompany ?? ''); setName(''); setEmail(''); setRole(''); setPhone('');
  }, [open, presetCompany]);
  const can = Boolean(company && name.trim());
  const submit = () => {
    if (!can) return;
    onCreated({ name: name.trim(), role: role.trim() || 'Contact', company, email: email.trim(), phone: phone.trim() });
    onClose();
  };
  const selCls = 'mt-1.5 h-9 w-full appearance-none rounded-md border border-border bg-appBg px-3 text-label outline-none focus:border-textMuted/50';
  return (
    <SlideDrawer
      open={open} onClose={onClose} title="Add person" icon={<UserPlus className="size-4" />}
      footer={<DrawerFooter onCancel={onClose} onSubmit={submit} label="Add person" disabled={!can} />}
    >
      <div className="space-y-5 p-5">
        <label className="block">
          <span className={DLABEL}>Company</span>
          <select autoFocus value={company} onChange={e => setCompany(e.target.value)} className={`${selCls} ${company ? 'text-textPrimary' : 'text-textMuted'}`}>
            <option value="">Choose a customer</option>
            {CUSTOMER_NAMES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <p className="-mt-3 text-caption text-textMuted">They're added as a contact at this customer.</p>
        <label className="block">
          <span className={DLABEL}>Name</span>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Amara Whitfield" className={DINPUT} />
        </label>
        <label className="block">
          <span className={DLABEL}>Email</span>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@company.com" className={DINPUT} />
        </label>
        <label className="block">
          <span className={DLABEL}>Job title</span>
          <input value={role} onChange={e => setRole(e.target.value)} placeholder="e.g. Head of Operations" className={DINPUT} />
        </label>
        <label className="block">
          <span className={DLABEL}>Phone</span>
          <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+1 (555) 010-0100" className={DINPUT} />
        </label>
      </div>
    </SlideDrawer>
  );
}

/* ============================================================================
 * 6. New ticket
 * ========================================================================== */
export type TicketChannel = 'Email' | 'Phone' | 'Form' | 'Chat';
export interface NewTicket {
  subject: string; customer: string; requester: string; channel: TicketChannel; priority: TicketPriority; queue: TicketQueue; assignee: string; description: string;
}
const CHANNELS: { value: TicketChannel; icon: ReactNode }[] = [
  { value: 'Email', icon: <Mail /> }, { value: 'Phone', icon: <Phone /> }, { value: 'Form', icon: <FilePen /> }, { value: 'Chat', icon: <MessageSquare /> },
];
const PRIO_DOT: Record<TicketPriority, string> = { Urgent: '#f04438', High: '#f79009', Normal: '#2e90fa', Low: '#98a2b3' };

export function NewTicketWizard({ open, onClose, onCreated, presetCustomer }:
  { open: boolean; onClose: () => void; onCreated: (t: NewTicket) => void; presetCustomer?: string }) {
  const initial = () => ({ step: 1, customer: '', requester: '', channel: 'Phone' as TicketChannel, subject: '', description: '', priority: 'Normal' as TicketPriority, queue: 'Technical' as TicketQueue, assignee: 'Unassigned' });
  const [s, setS] = useState(initial);
  useEffect(() => { if (open) setS({ ...initial(), customer: presetCustomer ?? '' }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [open, presetCustomer]);
  const up = (p: Partial<typeof s>) => setS(prev => ({ ...prev, ...p }));
  const disabled = s.step === 1 ? !(s.customer && s.requester.trim()) : s.step === 2 ? !s.subject.trim() : false;
  const next = () => {
    if (s.step < 3) return up({ step: (s.step + 1) as 1 | 2 });
    onCreated({
      subject: s.subject.trim(), customer: s.customer, requester: s.requester.trim(), channel: s.channel, priority: s.priority,
      queue: s.queue, assignee: s.assignee, description: s.description.trim(),
    });
    onClose();
  };
  const Channel = CHANNELS.find(c => c.value === s.channel)!.icon;
  const preview = (
    <div className="flex w-full max-w-[380px] flex-col gap-3">
      <PreviewCard>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {s.customer ? <Tile name={s.customer} size={36} /> : <span className="size-9 shrink-0 rounded-lg border border-dashed border-borderDark" />}
            <div className="min-w-0">
              <div className="text-caption text-textMuted">New ticket</div>
              <div className="truncate text-label font-medium text-textPrimary">{s.customer || 'Choose a customer'}</div>
            </div>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 text-caption text-textMuted [&>svg]:size-3.5">{Channel}{s.channel}</span>
        </div>
        <div className="mt-5 text-label text-textPrimary">{s.subject.trim() || <span className="text-textMuted">What's it about?</span>}</div>
        <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-panelBg px-3 py-2">
          {s.requester.trim() ? <PersonAvatar name={s.requester.trim()} size={24} /> : <span className="size-6 rounded-full bg-kbdBg" />}
          <span className="min-w-0">
            <span className="block truncate text-label text-textPrimary">{s.requester.trim() || 'Who is asking?'}</span>
            <span className="block truncate text-caption text-textMuted">{s.description.trim() ? s.description.trim().slice(0, 40) + (s.description.trim().length > 40 ? '…' : '') : '…'}</span>
          </span>
        </div>
      </PreviewCard>
      <div className="flex items-center justify-between rounded-xl border border-borderDark bg-appBg px-4 py-3 shadow-[0_12px_30px_-16px_rgba(0,0,0,0.25)]">
        <span className="flex items-center gap-2 text-label text-textSecondary">
          <span className="size-1.5 rounded-full" style={{ background: PRIO_DOT[s.priority] }} />
          {s.priority}<span className="text-textMuted">·</span>{s.queue}
        </span>
        <span className="flex items-center gap-1.5 text-caption text-textMuted"><Clock className="size-3.5" />Reply in 24h</span>
      </div>
    </div>
  );
  return (
    <WizardModal
      open={open} onClose={onClose} step={s.step} totalSteps={3} onBack={() => up({ step: Math.max(1, s.step - 1) as 1 | 2 })}
      onContinue={next} continueLabel={s.step === 3 ? 'Create ticket' : 'Continue'} continueDisabled={disabled}
      glow="radial-gradient(60% 50% at 0% 0%, #ede9fe, transparent 70%), radial-gradient(45% 40% at 100% 0%, #fce7f3, transparent 70%)"
      preview={preview}
    >
      <div key={s.step} className="animate-fade-in">
        {s.step === 1 && (
          <>
            <WTitle title="Who needs help?" sub="The customer and the person asking." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <WField label="Customer"><WSelect ariaLabel="Customer" value={s.customer} onChange={v => up({ customer: v })} placeholder="Choose a customer" options={CUSTOMER_NAMES} /></WField>
              <WField label="Requester name"><WInput placeholder="Full name" value={s.requester} onChange={v => up({ requester: v })} /></WField>
              <WField label="Channel"><WChips value={s.channel} onChange={v => up({ channel: v as TicketChannel })} options={CHANNELS.map(c => c.value)} /></WField>
            </div>
          </>
        )}
        {s.step === 2 && (
          <>
            <WTitle title="What's the issue?" sub="In their words, or a summary of the call." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <WField label="Subject"><WInput autoFocus placeholder="e.g. Can't sign in after the password reset" value={s.subject} onChange={v => up({ subject: v })} /></WField>
              <WField label="Description"><WTextarea value={s.description} onChange={v => up({ description: v })} placeholder="In their words, or a summary of the call" /></WField>
            </div>
          </>
        )}
        {s.step === 3 && (
          <>
            <WTitle title="Triage" sub="Where it goes and how fast it needs an answer." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <div className="rounded-lg border border-borderDark bg-panelBg/60 px-4 py-3">
                <div className="flex items-center gap-2 text-label font-medium text-textPrimary"><Petal agent="rune" size={14} />Rune suggests {s.priority} · {s.queue}</div>
                <div className="mt-0.5 text-caption text-textMuted">Reads like a {/invoice|pay|bill/i.test(s.subject) ? 'billing' : 'support'} question · pick a queue and priority</div>
              </div>
              <WField label="Priority"><WChips value={s.priority} onChange={v => up({ priority: v as TicketPriority })} options={['Urgent', 'High', 'Normal', 'Low'] as const} dot={o => PRIO_DOT[o]} /></WField>
              <WField label="Queue"><WChips value={s.queue} onChange={v => up({ queue: (Array.isArray(v) ? v[0] : v) as TicketQueue })} options={QUEUES.filter(q => q !== 'Support')} /></WField>
              <WField label="Assignee">
                <div className="flex flex-wrap gap-2">
                  {['Unassigned', ...TEAM].map((a, i) => {
                    const on = s.assignee === a;
                    return (
                      <button key={a} type="button" aria-pressed={on} onClick={() => up({ assignee: a })}
                        style={{ animation: `nw-rise 400ms var(--ease-smooth) ${i * 25}ms both` }}
                        className={`flex h-9 items-center gap-2 rounded-full border pl-1.5 pr-3.5 text-label transition-colors ${on ? 'border-textPrimary bg-panelBg font-medium text-textPrimary' : 'border-borderDark text-textSecondary hover:border-textMuted/60 hover:text-textPrimary'}`}>
                        {a === 'Unassigned' ? <span className="flex size-6 items-center justify-center rounded-full border border-dashed border-textMuted/60"><CircleHelpGlyph /></span> : <PersonAvatar name={a} size={24} />}
                        {a}
                      </button>
                    );
                  })}
                </div>
              </WField>
            </div>
          </>
        )}
      </div>
    </WizardModal>
  );
}
function CircleHelpGlyph() {
  return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="12" r="9" /><path d="M9.6 9.2a2.5 2.5 0 1 1 3.3 2.6c-.7.3-.9.8-.9 1.6M12 16.6v.1" /></svg>;
}

/* ============================================================================
 * 7. Upload documents
 * ========================================================================== */
const EXT_TYPE: [RegExp, string][] = [[/^pdf$/i, 'PDF'], [/^docx?$/i, 'DOCX'], [/^xlsx?$/i, 'XLSX'], [/^csv$/i, 'CSV'], [/^pptx?$/i, 'PPTX'], [/^(png|jpe?g|gif|webp|svg)$/i, 'IMG']];
export function UploadDocumentModal({ open, onClose, onCreated, presetCompany }:
  { open: boolean; onClose: () => void; onCreated: (d: { title: string; company: string; type: string; desc: string; size: string }) => void; presetCompany?: string }) {
  const [files, setFiles] = useState<{ name: string; size: string }[]>([]);
  const [company, setCompany] = useState(presetCompany ?? '');
  const [desc, setDesc] = useState('');
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { setFiles([]); setCompany(presetCompany ?? ''); setDesc(''); } }, [open, presetCompany]);
  const take = (list: FileList | null) => {
    if (!list?.length) return;
    setFiles(Array.from(list).slice(0, 6).map(f => ({ name: f.name, size: f.size < 1024 * 1024 ? `${Math.max(1, Math.round(f.size / 1024))} KB` : `${(f.size / 1024 / 1024).toFixed(1)} MB` })));
  };
  const typeOf = (name: string) => { const ext = name.split('.').pop() ?? ''; return EXT_TYPE.find(([re]) => re.test(ext))?.[1] ?? (ext.toUpperCase() || 'FILE'); };
  const can = files.length > 0 && Boolean(company);
  const submit = () => {
    if (!can) return;
    onCreated({ title: files[0].name.replace(/\.[^.]+$/, ''), company, type: typeOf(files[0].name), desc: desc.trim() || `${typeOf(files[0].name)} uploaded from ${company}`, size: files[0].size });
    onClose();
  };
  return (
    <ModalOverlay open={open} onClose={onClose} backdrop="bg-black/25 backdrop-blur-[1px] dark:bg-black/55" cardClassName="w-[520px] max-w-[94vw] rounded-2xl border border-border bg-appBg p-6 shadow-[0_30px_80px_-20px_#00000040]">
      <ModalHead padded={false} title="Upload documents" sub="Every document is filed under a company." onClose={onClose} />
      <div
        role="button" tabIndex={0} aria-label="Drop files here or browse"
        onClick={() => inputRef.current?.click()} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
        onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={e => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files); }}
        className={`mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-colors ${drag ? 'border-textMuted bg-panelBg/60' : 'border-borderDark hover:border-textMuted/50 hover:bg-panelBg/30'}`}
      >
        <input ref={inputRef} type="file" multiple className="hidden" onChange={e => take(e.target.files)} />
        <span className="flex size-10 items-center justify-center rounded-lg border border-borderDark bg-appBg text-textSecondary shadow-xs"><Upload className="size-4" /></span>
        {files.length ? (
          <div className="mt-4 flex flex-col items-center gap-1.5">
            {files.map(f => (
              <span key={f.name} className="flex items-center gap-2 rounded-md border border-borderDark bg-appBg px-2.5 py-1 text-label text-textPrimary">
                <FileText className="size-3.5 text-textMuted" /><span className="max-w-[320px] truncate">{f.name}</span>
                <span className="rounded bg-panelBg px-1.5 text-micro font-medium text-textMuted">{typeOf(f.name)}</span>
                <span className="text-caption text-textMuted">{f.size}</span>
                <button type="button" aria-label={`Remove ${f.name}`} onClick={e => { e.stopPropagation(); setFiles(fs => fs.filter(x => x.name !== f.name)); }} className="rounded p-0.5 text-textMuted hover:bg-panelBg hover:text-textPrimary"><X className="size-3.5" /></button>
              </span>
            ))}
          </div>
        ) : (
          <>
            <div className="mt-3 text-label text-textPrimary">Drop files here or <span className="underline underline-offset-2">browse</span></div>
            <div className="mt-1 text-caption text-textMuted">PDF, Word, Excel, PowerPoint, CSV or images, up to 50 MB each</div>
          </>
        )}
      </div>
      <div className="mt-5 space-y-5">
        <WField label="Company">
          <WSelect ariaLabel="Company" value={company} onChange={setCompany} placeholder="Choose a company" options={CUSTOMER_NAMES} />
        </WField>
        <WField label="Description"><WTextarea rows={3} value={desc} onChange={setDesc} placeholder='What’s in it, e.g. “Signed renewal for 2027, 40 extra seats.”' /></WField>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} className={GhostChip}>Cancel</button>
        <button type="button" disabled={!can} onClick={submit} className={PrimaryChip}>Upload</button>
      </div>
    </ModalOverlay>
  );
}

/* ============================================================================
 * 8. Workflow templates + new workflow
 * ========================================================================== */
type TplIconKind = 'task' | 'mail' | 'doc' | 'docRed' | 'bell' | 'agent' | 'slack' | 'search' | 'fork' | 'clock' | 'eye' | 'hourglass' | 'tag' | 'filter' | 'drop' | 'flame' | 'star' | 'calendar' | 'user' | 'swap';
const TPL_ICON: Record<TplIconKind, { I: typeof Mail; c: string }> = {
  task: { I: SquareCheck, c: '#2a78d6' }, mail: { I: Mail, c: '#2a78d6' }, doc: { I: FileText, c: '#2a78d6' }, docRed: { I: FilePen, c: '#f04438' },
  bell: { I: Bell, c: '#12b76a' }, agent: { I: Sparkles, c: '#7c3aed' }, slack: { I: Hash, c: '#e01e5a' }, search: { I: Search, c: '#8b5cf6' },
  fork: { I: GitFork, c: '#a855f7' }, clock: { I: Clock, c: '#f79009' }, eye: { I: Eye, c: '#2a78d6' }, hourglass: { I: Hourglass, c: '#f79009' },
  tag: { I: Tag, c: '#ec4899' }, filter: { I: ListFilter, c: '#f97316' }, drop: { I: Droplets, c: '#f04438' }, flame: { I: Flame, c: '#f04438' },
  star: { I: Star, c: '#f79009' }, calendar: { I: CalendarDays, c: '#8b5cf6' }, user: { I: Users, c: '#8b5cf6' }, swap: { I: ArrowLeftRight, c: '#2a78d6' },
};
export type TplCategory = 'Sales' | 'Billing' | 'Support' | 'Customer success' | 'Team';
export interface WorkflowTemplate {
  id: string; name: string; desc: string; cat: TplCategory; chain: TplIconKind[]; steps: StepKind[]; trigger: string; schedule: string; connect?: boolean;
}
export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  { id: 'route-leads', name: 'Route and qualify new leads', cat: 'Sales', chain: ['task', 'search', 'mail', 'bell'], steps: ['task', 'mail', 'bell'], trigger: 'Lead is created', schedule: 'When it happens', desc: 'Shares new leads evenly across the sales team, gives the new owner a task to qualify it and tells them in the Inbox.' },
  { id: 'chase-quiet-leads', name: 'Chase leads that go quiet', cat: 'Sales', chain: ['hourglass', 'fork', 'mail', 'mail'], steps: ['task', 'mail', 'agent'], trigger: 'Lead quiet for 7 days', schedule: 'Every morning 08:00', desc: "When an open lead has had no activity for a week, big deals get a call from the owner and smaller ones a short email Rune writes." },
  { id: 'quote-opened-twice', name: 'Call when a quote is opened twice', cat: 'Sales', chain: ['eye', 'mail', 'slack'], steps: ['task', 'bell'], trigger: 'Quote viewed 2 times', schedule: 'When it happens', desc: 'A customer opening a proposal a second time is a buying signal: the owner gets a task for today and the team hears about it in Slack.' },
  { id: 'quotes-to-contracts', name: 'Turn accepted quotes into contracts', cat: 'Sales', chain: ['task', 'docRed', 'doc', 'bell'], steps: ['doc', 'mail', 'bell'], trigger: 'Quote is accepted', schedule: 'When it happens', desc: 'When a customer signs a quote, Accordee drafts the contract from it, notes it on the record and tells the owner.' },
  { id: 'overdue-reminders', name: 'Overdue invoice reminders', cat: 'Billing', chain: ['doc', 'mail', 'clock', 'fork', 'calendar', 'slack'], steps: ['mail', 'task', 'link'], connect: true, trigger: 'Invoice becomes overdue', schedule: 'Every morning 08:00', desc: "Sends a friendly reminder when an invoice goes overdue, then waits up to a week for payment. If it's still unpaid, the owner gets a call task and Finance hears in Slack." },
  { id: 'thank-payments', name: 'Thank customers when they pay', cat: 'Billing', chain: ['swap', 'mail'], steps: ['mail'], trigger: 'Invoice is paid', schedule: 'When it happens', desc: 'When an invoice changes to paid, the signer gets a short thank-you email.' },
  { id: 'receivables-digest', name: 'Weekly receivables digest', cat: 'Billing', chain: ['clock', 'slack', 'bell'], steps: ['agent', 'link', 'bell'], connect: true, trigger: 'Every Monday', schedule: 'Mon 08:00', desc: 'Every Monday morning, Finance gets the number of overdue invoices and renewals coming up, in Slack and the Inbox.' },
  { id: 'triage-tickets', name: 'Triage new tickets with Rune', cat: 'Support', chain: ['task', 'tag', 'filter', 'drop', 'flame', 'bell'], steps: ['task', 'agent', 'bell'], trigger: 'Ticket comes in', schedule: 'When it happens', desc: 'Rune reads each new ticket and picks Billing, Bug or Question. Billing goes to the Billing queue, bugs to Technical at high priority.' },
  { id: 'escalate-breach', name: 'Escalate tickets about to breach', cat: 'Support', chain: ['bell', 'fork', 'drop', 'slack', 'bell'], steps: ['task', 'agent', 'link'], connect: true, trigger: 'Ticket is due soon or late', schedule: 'Every hour', desc: "When a ticket nears or passes its target, Enterprise customers get urgent priority and a Slack alert; everyone else's assignee gets a nudge." },
  { id: 'low-ratings', name: 'Follow up on low ratings', cat: 'Support', chain: ['star', 'docRed', 'mail', 'task'], steps: ['agent', 'mail', 'task'], trigger: 'Ticket rated 1 or 2', schedule: 'When it happens', desc: 'When a customer rates a ticket 1 or 2, Rune drafts an apology and the account owner gets a task to call with the draft in hand.' },
  { id: 'renewal-playbook', name: 'Renewal playbook', cat: 'Customer success', chain: ['bell', 'agent', 'doc', 'clock', 'hourglass'], steps: ['task', 'agent', 'mail'], trigger: 'Renewal within 90 days', schedule: 'Every morning 08:00', desc: '90 days out, Rune sums up the account and the owner gets a task to prepare. A month later, Rune emails the signer to set up the renewal call.' },
  { id: 'welcome-customers', name: 'Welcome new customers', cat: 'Customer success', chain: ['doc', 'mail', 'hourglass', 'mail'], steps: ['task', 'mail', 'doc', 'bell'], trigger: 'Contract is signed', schedule: 'When it happens', desc: 'When a contract is signed: a welcome email, a kickoff task for the owner, and a check-in email two weeks later.' },
  { id: 'warm-cold', name: 'Warm up cold relationships', cat: 'Customer success', chain: ['task', 'user', 'mail', 'bell'], steps: ['task', 'bell'], trigger: 'No contact for 14 days', schedule: 'Every morning 08:00', desc: "When someone you used to talk to hasn't heard from you in two weeks, the teammate who knows them best gets a task to get in touch." },
  { id: 'pipeline-digest', name: 'Monday pipeline digest', cat: 'Team', chain: ['calendar', 'agent', 'user'], steps: ['agent', 'link'], connect: true, trigger: 'Every week', schedule: 'Mon 08:00', desc: 'Every Monday, finds the deals in negotiation and posts the count to Slack, with the number of open leads.' },
  { id: 'handoff-won', name: 'Hand off won deals', cat: 'Team', chain: ['task', 'swap', 'slack'], steps: ['task', 'link'], connect: true, trigger: 'Lead is marked won', schedule: 'When it happens', desc: 'When a lead is marked won, Customer success gets a task to take over and the team celebrates in Slack.' },
];
const TPL_CATS: TplCategory[] = ['Sales', 'Billing', 'Support', 'Customer success', 'Team'];

export function TplChain({ chain, max = 4 }: { chain: TplIconKind[]; max?: number }) {
  const shown = chain.length > max ? [...chain.slice(0, max - 1)] : chain;
  return (
    <span className="flex items-center gap-1.5">
      {shown.map((k, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span className="w-3 border-t border-dashed border-textMuted/40" />}
          {k === 'agent' ? <Petal agent="rune" size={16} /> : React.createElement(TPL_ICON[k].I, { className: 'size-4', strokeWidth: 1.8, style: { color: TPL_ICON[k].c } })}
        </React.Fragment>
      ))}
      {chain.length > max && <span className="text-micro text-textMuted">+{chain.length - max + 1}</span>}
    </span>
  );
}

export function WorkflowTemplatesModal({ open, onClose, onPick }:
  { open: boolean; onClose: () => void; onPick: (t: WorkflowTemplate) => void }) {
  const [cat, setCat] = useState<TplCategory | 'All'>('All');
  const [q, setQ] = useState('');
  useEffect(() => { if (open) { setCat('All'); setQ(''); } }, [open]);
  const list = WORKFLOW_TEMPLATES.filter(t => (cat === 'All' || t.cat === cat) && (!q || `${t.name} ${t.desc}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <ModalOverlay open={open} onClose={onClose} backdrop="bg-black/25 backdrop-blur-[1px] dark:bg-black/55" cardClassName="flex h-[660px] max-h-[92vh] w-[860px] max-w-[95vw] flex-col overflow-hidden rounded-2xl border border-border bg-appBg shadow-[0_32px_100px_-24px_rgba(0,0,0,0.35)]">
      <ModalHead title="Workflow templates" sub="Ready-made workflows. Each opens as a draft you can change before you publish it." onClose={onClose} />
      <div className="flex min-h-0 flex-1">
        <div className="nice-scroll w-[184px] shrink-0 overflow-y-auto border-r border-borderDark p-3">
          {(['All', ...TPL_CATS] as const).map(c => {
            const n = c === 'All' ? WORKFLOW_TEMPLATES.length : WORKFLOW_TEMPLATES.filter(t => t.cat === c).length;
            const on = cat === c;
            return (
              <button key={c} type="button" onClick={() => setCat(c)} aria-pressed={on}
                className={`flex h-9 w-full items-center justify-between rounded-md px-2.5 text-label transition-colors ${on ? 'bg-panelBg font-medium text-textPrimary' : 'text-textSecondary hover:bg-panelBg/60 hover:text-textPrimary'}`}>
                <span className="truncate">{c}</span><span className="text-caption text-textMuted">{n}</span>
              </button>
            );
          })}
        </div>
        <div className="flex min-w-0 flex-1 flex-col p-4">
          <label className="flex h-control-lg shrink-0 items-center gap-2 rounded-md border border-borderDark bg-appBg px-3 text-textMuted focus-within:border-textMuted">
            <Search className="size-4" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search templates" aria-label="Search templates" className="w-full bg-transparent text-label text-textPrimary outline-none placeholder:text-textMuted" />
          </label>
          <div className="nice-scroll mt-4 grid min-h-0 flex-1 grid-cols-3 gap-3 content-start overflow-y-auto pb-2 pr-1">
            {list.length === 0 && <div className="col-span-3 py-10 text-center text-label text-textMuted">No templates match “{q}”</div>}
            {list.map((t, i) => (
              <button key={t.id} type="button" onClick={() => onPick(t)}
                style={{ animation: `nw-rise 400ms var(--ease-smooth) ${Math.min(i, 8) * 35}ms both` }}
                className="flex flex-col rounded-panel border border-borderDark p-4 text-left transition-[border-color,box-shadow] hover:border-textMuted/40 hover:shadow-sm">
                <TplChain chain={t.chain} />
                <span className="mt-3 text-label font-medium text-textPrimary">{t.name}</span>
                <span className="mt-1 line-clamp-3 text-caption leading-[18px] text-textMuted">{t.desc}</span>
                <span className="mt-auto flex items-center gap-1 pt-3 text-caption text-textSecondary">Use template <ArrowRight className="size-3.5" /></span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </ModalOverlay>
  );
}

export interface NewWorkflow { name: string; trigger: string; schedule: string; steps: StepKind[] }
const TRIGGERS = ['Lead is created', 'Quote viewed 2 times', 'Invoice becomes overdue', 'Contract is signed', 'Ticket comes in', 'Every week', 'Every morning'];
const SCHEDULES = ['When it happens', 'Every morning 08:00', 'Every hour', 'Mon 08:00'];

export function NewWorkflowModal({ open, onClose, onCreated }:
  { open: boolean; onClose: () => void; onCreated: (w: NewWorkflow) => void }) {
  const [name, setName] = useState('');
  const [trigger, setTrigger] = useState('');
  const [schedule, setSchedule] = useState('When it happens');
  const [steps, setSteps] = useState<StepKind[]>(['task']);
  useEffect(() => { if (open) { setName(''); setTrigger(''); setSchedule('When it happens'); setSteps(['task']); } }, [open]);
  const can = Boolean(name.trim() && trigger && steps.length);
  const submit = () => {
    if (!can) return;
    onCreated({ name: name.trim(), trigger, schedule, steps });
    onClose();
  };
  return (
    <ModalOverlay open={open} onClose={onClose} backdrop="bg-black/25 backdrop-blur-[1px] dark:bg-black/55" cardClassName="w-[540px] max-w-[94vw] rounded-2xl border border-border bg-appBg p-6 shadow-[0_30px_80px_-20px_#00000040]">
      <ModalHead padded={false} title="New workflow" sub="Start from scratch, or pick a template for a head start." onClose={onClose} />
      <div className="mt-3 space-y-5">
        <WField label="Name"><WInput autoFocus placeholder="e.g. Renewal reminders" value={name} onChange={setName} /></WField>
        <div className="grid grid-cols-2 gap-3">
          <WField label="Trigger"><WSelect ariaLabel="Trigger" value={trigger} onChange={setTrigger} placeholder="Choose a trigger" options={TRIGGERS} /></WField>
          <WField label="Schedule"><WSelect ariaLabel="Schedule" value={schedule} onChange={setSchedule} options={SCHEDULES} /></WField>
        </div>
        <WField label="Steps">
          <div className="flex flex-wrap gap-2">
            {STEP_OPTIONS.map((opt, i) => {
              const on = steps.includes(opt.kind);
              return (
                <button
                  key={opt.kind}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSteps(prev => (prev.includes(opt.kind) ? prev.filter(x => x !== opt.kind) : [...prev, opt.kind]))}
                  style={{ animation: `nw-rise 400ms var(--ease-smooth) ${i * 25}ms both` }}
                  className={`flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-label transition-colors ${
                    on
                      ? 'border-brand bg-brand font-medium text-brandFg'
                      : 'border-borderDark text-textSecondary hover:border-textMuted/60 hover:text-textPrimary'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <span className="mt-2 text-caption text-textMuted">{steps.length ? `${steps.length} step${steps.length === 1 ? '' : 's'} · runs top to bottom when the trigger fires` : 'Pick at least one step'}</span>
        </WField>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} className={GhostChip}>Cancel</button>
        <button type="button" disabled={!can} onClick={submit} className={PrimaryChip}>Create workflow</button>
      </div>
    </ModalOverlay>
  );
}

/* ============================================================================
 * 9. New invoice
 * ========================================================================== */
export type DueTerms = 'Net 15' | 'Net 30' | 'Net 60';
const INVOICE_EXAMPLE = 'Pinnacle Software: 20 extra seats at $40, due in 30 days';

export function NewInvoiceWizard({ open, onClose, onCreated, presetCustomer }:
  { open: boolean; onClose: () => void; onCreated: (i: { customer: string; items: InvoiceLine[]; terms: DueTerms }) => void; presetCustomer?: string }) {
  const blank = (): InvoiceLine => ({ desc: '', qty: 1, rate: 0 });
  const initial = () => ({ step: 1, prompt: '', customer: '', items: [blank()] as InvoiceLine[], terms: 'Net 30' as DueTerms, filled: false });
  const [s, setS] = useState(initial);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (open) setS({ ...initial(), customer: presetCustomer ?? '' }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [open, presetCustomer]);
  const up = (p: Partial<typeof s>) => setS(prev => ({ ...prev, ...p }));
  const total = s.items.reduce((a, l) => a + l.qty * l.rate, 0);
  const patchLine = (i: number, p: Partial<InvoiceLine>) => up({ items: s.items.map((l, j) => (j === i ? { ...l, ...p } : l)) });

  /** Rune reads a plain-English prompt and fills customer, lines and terms. */
  const autoFill = () => {
    const text = s.prompt.trim() || INVOICE_EXAMPLE;
    const low = text.toLowerCase();
    const customer = CUSTOMER_NAMES.find(c => low.includes(c.toLowerCase())) ?? '';
    const qty = Number(text.match(/(\d+)\s+(?:extra\s+|more\s+|new\s+)?[a-z]+/i)?.[1] ?? 1);
    const rate = num(text.match(/(?:at|@|\$)\s*\$?\s*(\d[\d,]*(?:\.\d+)?)/i)?.[1] ?? '');
    const days = Number(text.match(/(\d+)\s*days?/i)?.[1] ?? 30);
    const terms: DueTerms = days <= 15 ? 'Net 15' : days <= 30 ? 'Net 30' : 'Net 60';
    const noun = text.match(/\d+\s+(?:extra\s+|more\s+|new\s+)?([a-z]+)/i)?.[1]?.toLowerCase() ?? '';
    const isExtra = /\bextra\b/i.test(text);
    const desc = noun ? `${isExtra ? 'Extra ' : ''}${noun}` : 'Add-on';
    up({ prompt: text, customer: customer || s.customer, items: [{ desc: desc.charAt(0).toUpperCase() + desc.slice(1), qty: Math.max(1, qty), rate, note: `${Math.max(1, qty)} × ${money(rate)} per seat` }], terms, filled: true, step: 2 });
  };
  const disabled = s.step === 1 ? !s.customer : !(total > 0);
  const next = () => {
    if (s.step === 1) return up({ step: 2 });
    if (s.step === 2) return up({ step: 3 });
    onCreated({ customer: s.customer, items: s.items.filter(l => l.desc || l.rate), terms: s.terms });
    onClose();
  };
  const preview = (
    <div className="relative w-full max-w-[380px]">
      <PreviewCard>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[20px] leading-6 font-medium text-textPrimary">Invoice</div>
            <div className="mt-0.5 text-caption text-textMuted">{s.customer ? `For ${s.customer}` : 'For…'}</div>
          </div>
          {s.customer ? <Tile name={s.customer} size={32} /> : <span className="size-8 shrink-0 rounded-lg border border-dashed border-borderDark" />}
        </div>
        <div className="mt-5 text-caption text-textMuted">Bill to</div>
        {s.customer
          ? <div className="mt-1.5 flex items-center gap-2 text-label font-medium text-textPrimary"><CompanyMark name={s.customer} /><span className="truncate">{s.customer}</span></div>
          : <Skel w="w-40" className="mt-2" />}
        <div className="mt-4 flex flex-col gap-2.5 border-t border-borderDark pt-4">
          {(s.items.length ? s.items : [blank()]).slice(0, 2).map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_auto] items-center gap-3 text-label">
              {l.desc ? <span className="truncate text-textPrimary">{l.desc} <span className="text-textMuted">× {l.qty}</span></span> : <Skel w="w-36" />}
              {l.rate > 0 ? <span className="text-textPrimary tabular-nums">{money(l.qty * l.rate)}</span> : <Skel w="w-14" />}
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-borderDark pt-4">
          <span className="text-label text-textSecondary">Total</span>
          <span className="text-[22px] leading-6 font-medium text-textPrimary tabular-nums">${total.toFixed(2)}</span>
        </div>
      </PreviewCard>
      <span className="absolute right-10 -top-1 rounded-md border-2 border-[#8b5cf6]/50 bg-appBg/80 px-2 py-0.5 text-[11px] font-semibold tracking-wider text-[#7c3aed]">DRAFT</span>
    </div>
  );
  return (
    <WizardModal
      open={open} onClose={onClose} step={s.step} totalSteps={3} onBack={() => up({ step: (s.step - 1) as 1 | 2 })}
      onContinue={next} continueLabel={s.step === 3 ? 'Issue invoice' : 'Continue'} continueDisabled={disabled}
      glow="radial-gradient(60% 50% at 0% 0%, #ede9fe, transparent 70%), radial-gradient(45% 40% at 100% 100%, #dbeafe, transparent 70%), radial-gradient(35% 35% at 100% 0%, #fce7f3, transparent 70%)"
      preview={preview}
    >
      <div key={s.step} className="animate-fade-in">
        {s.step === 1 && (
          <>
            <WTitle title="What's this invoice for?" sub="Describe it and Rune fills in the rest, or pick the customer yourself." />
            <div className="mt-8 flex flex-col gap-6 pb-4">
              <div className={`overflow-hidden rounded-xl border bg-appBg transition-shadow ${s.prompt.trim() ? 'border-borderDark shadow-[0_16px_40px_-18px_rgba(0,0,0,0.3)]' : 'border-borderDark'}`}>
                <textarea
                  ref={areaRef} rows={2} autoFocus value={s.prompt} aria-label="Describe the invoice"
                  onChange={e => up({ prompt: e.target.value, filled: false })}
                  onKeyDown={e => { if (e.key === 'Tab') { e.preventDefault(); autoFill(); } }}
                  placeholder={INVOICE_EXAMPLE}
                  className="w-full resize-none bg-transparent px-4 pt-3.5 text-label leading-5 text-textPrimary outline-none placeholder:text-textMuted"
                />
                <div className="flex items-center gap-1.5 px-3 pb-3 pt-2">
                  <Petal agent="rune" size={14} />
                  <span className="text-caption text-textMuted">{s.filled ? <span className="text-[#067647]">Filled it in — check the details</span> : 'Rune fills it in'}</span>
                  <span className="text-textMuted">·</span>
                  <button type="button" onClick={autoFill} className="rounded border border-borderDark bg-panelBg px-1.5 text-micro font-medium text-textSecondary hover:text-textPrimary">Tab</button>
                  <span className="text-caption text-textMuted">to use this example</span>
                  <span className="flex-1" />
                  <button type="button" aria-label="Fill it in with Rune" title="Fill it in" onClick={autoFill}
                    className={`flex size-8 items-center justify-center rounded-full transition-colors ${s.prompt.trim() ? 'bg-brand text-brandFg hover:opacity-90' : 'bg-sendIdle text-white hover:bg-textMuted'}`}>
                    <ArrowUp className="size-4" />
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-borderDark" />
                <span className="text-caption text-textMuted">or pick the customer yourself</span>
                <span className="h-px flex-1 bg-borderDark" />
              </div>
              <WField label="Customer">
                <WSelect ariaLabel="Customer" value={s.customer} onChange={v => up({ customer: v })} placeholder="Choose a customer" options={CUSTOMER_NAMES} />
              </WField>
            </div>
          </>
        )}
        {s.step === 2 && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div><WTitle title="Line items" sub="What you're billing for, and when it's due." /></div>
              <button type="button" onClick={() => up({ items: [...s.items, blank()] })} className={`${GhostChip} shrink-0`}><Plus className="size-3.5" /> Add line</button>
            </div>
            <div className="mt-6 flex flex-col gap-2 pb-4">
              {s.items.map((l, i) => (
                <div key={i} className="flex items-center gap-2">
                  <WInput ariaLabel="Description" placeholder="Description, e.g. Extra seats" value={l.desc} onChange={v => patchLine(i, { desc: v })} />
                  <WInput ariaLabel="Qty" type="number" min={0} placeholder="1" value={l.qty ? String(l.qty) : ''} onChange={v => patchLine(i, { qty: num(v) })} prefix="×" />
                  <WInput ariaLabel="Rate" type="number" min={0} placeholder="0" value={l.rate ? String(l.rate) : ''} onChange={v => patchLine(i, { rate: num(v) })} prefix="$" />
                  <button type="button" aria-label="Remove line" disabled={s.items.length === 1} onClick={() => up({ items: s.items.filter((_, j) => j !== i) })}
                    className="flex size-8 shrink-0 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-destructive disabled:opacity-30"><Trash2 className="size-3.5" /></button>
                </div>
              ))}
              <div className="mt-2 flex items-center justify-between rounded-lg border border-borderDark bg-panelBg/50 px-3 py-2.5">
                <span className="text-label text-textSecondary">Total</span>
                <span className="text-label font-medium text-textPrimary tabular-nums">${total.toFixed(2)}</span>
              </div>
              <WField label="Due terms" className="mt-3">
                <WChips value={s.terms} onChange={v => up({ terms: v as DueTerms })} options={['Net 15', 'Net 30', 'Net 60'] as const} />
              </WField>
            </div>
          </>
        )}
        {s.step === 3 && (
          <>
            <WTitle title="Review & issue" sub="It goes out as an open invoice. You can still edit it after." />
            <div className="mt-8 overflow-hidden rounded-panel border border-borderDark pb-3">
              <div className="flex gap-6 border-b border-borderDark px-4 py-3 text-label"><span className="w-16 shrink-0 text-textMuted">Bill to</span><span className="text-textPrimary">{s.customer}</span></div>
              {s.items.filter(l => l.desc || l.rate).map(l => (
                <div key={l.desc} className="flex items-center justify-between gap-4 border-b border-borderDark px-4 py-3 text-label">
                  <span className="min-w-0 truncate text-textPrimary">{l.desc} <span className="text-textMuted">× {l.qty}</span></span>
                  <span className="text-textSecondary tabular-nums">${l.rate.toFixed(2)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between px-4 pt-3 text-label"><span className="text-textMuted">Due</span><span className="text-textPrimary">{s.terms} · {fmtDate(addDays(TODAY_ISO, num(s.terms)))}</span></div>
              <div className="mt-3 flex items-center justify-between border-t border-borderDark px-4 pt-3">
                <span className="text-label font-medium text-textPrimary">Total</span>
                <span className="text-heading font-medium text-textPrimary tabular-nums">${total.toFixed(2)}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </WizardModal>
  );
}
