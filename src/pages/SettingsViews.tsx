/* ============================================================================
 * Settings sub-pages for the Accordee clone.
 * Every view owns its own state and is mounted by <SettingsPage /> (MorePages.tsx).
 * The primitives at the top are shared with the General workspace form.
 * ========================================================================== */
import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, BadgeCheck, Ban, Blocks, Braces, Building2, Check, ChevronDown, ChevronRight, CircleAlert,
  CircleCheck, CodeXml, Copy, CreditCard, Download, Eye, EyeOff, FileDown, FileJson, FileSpreadsheet, Hash,
  Inbox, KeyRound, LifeBuoy, Link2, ListChecks, Lock, LogOut, Mail, MessageSquare, Monitor, Moon, MoreVertical,
  Palette, PenLine, Play, Plug, Plus, ReceiptText, RefreshCw, RotateCcw, Search, Send, Server, Settings as SettingsIcon,
  Share2, Shield, ShieldCheck, Sparkles, SquareCheck, Sun, Smartphone, Target, Trash2, Upload, UserRound, UserRoundPlus,
  Users, Video, Webhook, Workflow, X, Zap,
} from 'lucide-react';
import { BorderBtn, GhostBtn, PrimaryBtn } from '../components/Chrome';
import { CountBadge, Kbd, PersonAvatar, Petal, Pill } from '../components/primitives';
import { ConfirmDialog, ModalOverlay, Popover, downloadCsv } from '../components/Overlays';
import { COMPANY_NAV, FINANCE_NAV, SPACE_NAV, TOP_NAV, type NavItemDef } from '../components/Sidebar';
import { AGENTS, APPS, BALANCES, CONTRACTS, CUSTOMERS, LEADS, TRANSACTIONS, WORKFLOWS, money, type AgentId } from '../data';
import { useAppUI } from '../uiContext';

/* ---------------- shared primitives ---------------- */

export const INPUT_CLS =
  'h-control-lg w-full rounded-md border border-border bg-appBg px-3 text-label text-textPrimary outline-none placeholder:text-textMuted focus:border-textMuted/50';
const FIELD_LABEL = 'text-[11px] font-medium uppercase tracking-wide text-textMuted';
const DOT_COLORS = ['#2a78d6', '#1baf7a', '#eda100', '#eb6834', '#8b5cf6', '#ec4899', '#14b8a6', '#71717a'];
const DANGER_BTN =
  'inline-flex h-control shrink-0 items-center gap-1.5 rounded-md border border-[#fecdca] px-2.5 text-label text-destructive hover:bg-[#fef3f2] dark:border-red-500/25 dark:hover:bg-red-500/10';
const OK_BTN = 'inline-flex h-control shrink-0 items-center rounded-md border border-border px-3 text-label text-textPrimary hover:bg-panelBg disabled:pointer-events-none disabled:opacity-50';

/** Copy to the clipboard. Resolves to false when the browser blocks it. */
export function copyText(text: string): Promise<boolean> {
  const fallback = () => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  };
  if (typeof navigator === 'undefined' || !navigator.clipboard) return Promise.resolve(fallback());
  return navigator.clipboard.writeText(text).then(() => true, fallback);
}

export function SettingTitle({ title, desc, right }: { title: string; desc?: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-metric font-medium leading-8 text-textPrimary">{title}</h1>
        {desc && <p className="mt-1 text-label leading-5 text-textMuted">{desc}</p>}
      </div>
      {right && <div className="flex shrink-0 items-center gap-2">{right}</div>}
    </div>
  );
}

export function SettingsSection({ title, desc, action, children }: {
  title: React.ReactNode; desc?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className="mt-8">
      <div className="flex items-center justify-between gap-3">
        <span className="text-label font-medium text-textPrimary">{title}</span>
        {action}
      </div>
      {desc && <div className="mt-0.5 text-caption text-textMuted">{desc}</div>}
      <div className="mt-3">{children}</div>
    </div>
  );
}

export function SettingsPanel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`divide-y divide-border rounded-panel border border-border ${className}`}>{children}</div>;
}

export function SettingsRow({ label, desc, children }: { label: React.ReactNode; desc?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 px-5 py-4">
      <div className="min-w-0">
        <div className="text-label text-textPrimary">{label}</div>
        {desc && <div className="mt-0.5 text-caption text-textMuted">{desc}</div>}
      </div>
      <div className="flex w-[280px] shrink-0 items-center justify-end">{children}</div>
    </div>
  );
}

/** Label on top, full-width control underneath (for text areas, previews and matrices). */
export function SettingsBlock({ label, desc, children }: { label: React.ReactNode; desc?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="px-5 py-4">
      <div className="text-label text-textPrimary">{label}</div>
      {desc && <div className="mt-0.5 text-caption text-textMuted">{desc}</div>}
      <div className="mt-3">{children}</div>
    </div>
  );
}

export function NativeSelect({ value, onChange, options, className = '', ariaLabel, disabled, small }: {
  value: string; onChange: (v: string) => void; options: string[]; className?: string; ariaLabel?: string; disabled?: boolean; small?: boolean;
}) {
  const opts = options.includes(value) ? options : [value, ...options];
  return (
    <span className={`relative inline-flex items-center ${small ? 'h-control' : 'h-control-lg'} ${className}`}>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        aria-label={ariaLabel}
        disabled={disabled}
        className={`w-full cursor-pointer appearance-none truncate rounded-md border border-border bg-appBg pl-2.5 pr-7 text-textPrimary outline-none focus:border-textMuted/50 disabled:cursor-not-allowed disabled:opacity-50 ${small ? 'h-control text-caption' : 'h-control-lg text-label'}`}
      >
        {opts.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 size-3.5 shrink-0 text-textMuted" />
    </span>
  );
}

export function Switch({ on, onToggle, label, disabled }: { on: boolean; onToggle: () => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className={`flex h-5 w-8 shrink-0 items-center rounded-full px-0.5 transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${on ? 'bg-brand' : 'bg-[#e4e4e7] dark:bg-white/15'}`}
    >
      <span className={`size-4 rounded-full bg-white shadow transition-transform duration-200 ${on ? 'translate-x-3' : ''}`} />
    </button>
  );
}

export function TextInput({ value, onChange, type = 'text', placeholder, disabled, className = '', ariaLabel }: {
  value: string; onChange: (v: string) => void; type?: string; placeholder?: string; disabled?: boolean; className?: string; ariaLabel?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`${INPUT_CLS} disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    />
  );
}

/** Small segmented tabs with counts (All 7 · Active 6 · Invited 1). */
export function SegTabs({ tabs, active, onChange }: { tabs: { label: string; count?: number }[]; active: number; onChange: (i: number) => void }) {
  return (
    <div className="inline-flex shrink-0 items-center rounded-md border border-border bg-appBg p-0.5">
      {tabs.map((t, i) => (
        <button
          key={t.label}
          type="button"
          onClick={() => onChange(i)}
          className={`flex h-6 items-center gap-1.5 whitespace-nowrap rounded-[5px] px-2.5 text-caption ${i === active ? 'bg-panelBg font-medium text-textPrimary shadow-[0_1px_2px_#0000000f]' : 'text-textSecondary hover:text-textPrimary'}`}
        >
          {t.label}
          {t.count !== undefined && <span className="text-tiny text-textMuted">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

function SearchInput({ value, onChange, placeholder, className = 'w-[220px]' }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <label className={`relative flex shrink-0 items-center ${className}`}>
      <Search className="pointer-events-none absolute left-2.5 size-3.5 text-textMuted" />
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={`${INPUT_CLS} pl-8`} />
    </label>
  );
}

function IconBtn({ onClick, label, children, className = '' }: { onClick: () => void; label: string; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label}
      className={`flex size-7 shrink-0 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary ${className}`}>
      {children}
    </button>
  );
}

function MenuItem({ onClick, icon, danger, children }: { onClick: () => void; icon?: React.ReactNode; danger?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" role="menuitem" onClick={onClick}
      className={`flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-label hover:bg-panelBg ${danger ? 'text-destructive' : 'text-textPrimary'}`}>
      {icon && <span className="flex shrink-0 items-center [&>svg]:size-4 [&>svg]:text-textMuted">{icon}</span>}
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </button>
  );
}

/** Form row used inside dialogs: tiny uppercase label above a full-width control. */
function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className={FIELD_LABEL}>{label}</span>
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

/** Discard / Save footer. `dirty` drives the hint and the disabled state. */
function SaveBar({ dirty, onDiscard, onSave, saveLabel = 'Save changes' }: { dirty: boolean; onDiscard: () => void; onSave: () => void; saveLabel?: string }) {
  return (
    <div className="mt-6 flex items-center justify-end gap-2 border-t border-border pt-4">
      <span className={`text-caption text-textMuted transition-opacity duration-200 ${dirty ? 'opacity-100' : 'opacity-0'}`}>You have unsaved changes</span>
      <button type="button" disabled={!dirty} onClick={onDiscard} className={OK_BTN}>Discard</button>
      <button type="button" disabled={!dirty} onClick={onSave}
        className={`inline-flex h-control items-center rounded-md px-3.5 text-label font-medium text-brandFg transition-opacity ${dirty ? 'bg-brand hover:opacity-90' : 'cursor-not-allowed bg-sendIdle'}`}>
        {saveLabel}
      </button>
    </div>
  );
}

/* ---------------- Profile ---------------- */
const AVATAR_CHOICES = ['avatar-03', 'avatar-08', 'avatar-12', 'avatar-17', 'avatar-06', 'avatar-25'];
const TIME_ZONES = [
  '(GMT-08:00) Pacific Time – Los Angeles', '(GMT-06:00) Central Time – Chicago', '(GMT-05:00) Eastern Time – New York',
  '(GMT+00:00) London', '(GMT+01:00) Central Europe – Berlin', '(GMT+05:30) India – Mumbai', '(GMT+08:00) Singapore',
  '(GMT+09:00) Tokyo', '(GMT+11:00) Sydney',
];
const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WORK_HOURS = ['7 AM', '8 AM', '9 AM', '10 AM', '11 AM', '12 PM', '1 PM', '2 PM', '3 PM', '4 PM', '5 PM', '6 PM', '7 PM'];
interface ProfileForm { avatar: string; name: string; jobTitle: string; email: string; phone: string; timezone: string; from: string; to: string; days: number[] }
const PROFILE_DEFAULT: ProfileForm = {
  avatar: 'avatar-03', name: 'Jane Moore', jobTitle: 'Head of Revenue', email: 'jane@locally.inc', phone: '+1 415 555 0134',
  timezone: TIME_ZONES[0], from: '9 AM', to: '5 PM', days: [1, 2, 3, 4, 5],
};

export function ProfileView() {
  const ui = useAppUI();
  const [form, setForm] = useState<ProfileForm>(PROFILE_DEFAULT);
  const [saved, setSaved] = useState<ProfileForm>(PROFILE_DEFAULT);
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  const set = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) => setForm(f => ({ ...f, [key]: value }));

  return (
    <>
      <SettingTitle title="Profile" desc="How you appear to your team and customers, and when you’re available." />
      <SettingsSection title="Personal details">
        <SettingsPanel>
          <SettingsRow label="Avatar" desc="Pick the picture next to your name.">
            <div className="flex items-center gap-1.5">
              {AVATAR_CHOICES.map(a => (
                <button key={a} type="button" onClick={() => set('avatar', a)} aria-label={`Avatar ${a}`} aria-pressed={form.avatar === a}
                  className={`${a} size-7 shrink-0 rounded-full transition-opacity ${form.avatar === a ? 'ring-2 ring-textPrimary ring-offset-2 ring-offset-appBg' : 'opacity-75 hover:opacity-100'}`} />
              ))}
              <span className={`${form.avatar} ml-1.5 size-10 shrink-0 rounded-full`} />
            </div>
          </SettingsRow>
          <SettingsRow label="Full name"><TextInput ariaLabel="Full name" value={form.name} onChange={v => set('name', v)} /></SettingsRow>
          <SettingsRow label="Job title" desc="Shown on emails Rune drafts for you."><TextInput ariaLabel="Job title" value={form.jobTitle} onChange={v => set('jobTitle', v)} /></SettingsRow>
          <SettingsRow label={<span className="inline-flex items-center gap-1.5">Email address <Pill tone="green"><BadgeCheck className="size-3" /> Verified</Pill></span>} desc="Used to sign in and for notifications.">
            <TextInput ariaLabel="Email address" type="email" value={form.email} onChange={v => set('email', v)} />
          </SettingsRow>
          <SettingsRow label="Phone number"><TextInput ariaLabel="Phone number" type="tel" value={form.phone} onChange={v => set('phone', v)} /></SettingsRow>
        </SettingsPanel>
      </SettingsSection>
      <SettingsSection title="Availability" desc="Rune suggests meeting times and holds reminders outside these hours.">
        <SettingsPanel>
          <SettingsRow label="Time zone"><NativeSelect ariaLabel="Time zone" className="w-full" value={form.timezone} onChange={v => set('timezone', v)} options={TIME_ZONES} /></SettingsRow>
          <SettingsRow label="Working hours">
            <div className="flex w-full items-center gap-1.5">
              <NativeSelect small ariaLabel="Working hours from" className="min-w-0 flex-1" value={form.from} onChange={v => set('from', v)} options={WORK_HOURS} />
              <span className="shrink-0 text-caption text-textMuted">to</span>
              <NativeSelect small ariaLabel="Working hours to" className="min-w-0 flex-1" value={form.to} onChange={v => set('to', v)} options={WORK_HOURS} />
            </div>
          </SettingsRow>
          <SettingsRow label="Working days">
            <div className="flex items-center gap-1">
              {WEEK_DAYS.map((d, i) => {
                const on = form.days.includes(i);
                return (
                  <button key={d} type="button" aria-pressed={on} aria-label={`${d} ${on ? 'working' : 'off'}`}
                    onClick={() => set('days', on ? form.days.filter(x => x !== i) : [...form.days, i].sort())}
                    className={`flex h-7 w-8 items-center justify-center rounded-md border text-caption transition-colors duration-150 ${on ? 'border-brand bg-brand font-medium text-brandFg' : 'border-border bg-appBg text-textSecondary hover:bg-panelBg hover:text-textPrimary'}`}>
                    {d}
                  </button>
                );
              })}
            </div>
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>
      <SaveBar
        dirty={dirty}
        onDiscard={() => { setForm(saved); ui.toast('Changes discarded'); }}
        onSave={() => {
          if (!form.name.trim()) { ui.toast('Full name can’t be empty'); return; }
          setSaved(form);
          ui.toast('Profile saved');
        }}
      />
    </>
  );
}

/* ---------------- Preferences (wired to ui.theme) ---------------- */
const ACCENT_OPTIONS = [
  { id: 'neutral', label: 'Neutral', color: '#09090b' },
  { id: 'blue', label: 'Blue', color: '#2563eb' },
  { id: 'violet', label: 'Violet', color: '#7c3aed' },
  { id: 'rose', label: 'Rose', color: '#e11d48' },
  { id: 'orange', label: 'Orange', color: '#ea580c' },
  { id: 'green', label: 'Green', color: '#16a34a' },
  { id: 'teal', label: 'Teal', color: '#0d9488' },
];
const START_PAGES = [
  { label: 'Dashboard', value: '/home' },
  { label: 'Agents', value: '/' },
  { label: 'Inbox', value: '/inbox' },
  { label: 'Pipeline (Leads)', value: '/leads' },
  { label: 'Tasks', value: '/tasks' },
];
const START_KEY = 'accordee.startPage';
function readStartPage(): string {
  try { return localStorage.getItem(START_KEY) ?? '/home'; } catch { return '/home'; }
}

function ThemePreview({ kind }: { kind: 'light' | 'dark' | 'system' }) {
  const skeleton = (dark: boolean) => (
    <span className={`flex h-16 w-full gap-2 p-2 ${dark ? 'bg-[#111]' : 'bg-white'}`}>
      <span className={`w-3.5 shrink-0 rounded-[3px] ${dark ? 'bg-white/10' : 'bg-black/[0.08]'}`} />
      <span className="flex flex-1 flex-col gap-1.5">
        <span className={`h-1.5 w-3/4 rounded-full ${dark ? 'bg-white/25' : 'bg-black/15'}`} />
        <span className={`h-1.5 w-1/2 rounded-full ${dark ? 'bg-white/15' : 'bg-black/10'}`} />
        <span className={`mt-auto h-4 rounded-md border ${dark ? 'border-white/15 bg-white/[0.06]' : 'border-black/10 bg-black/[0.04]'}`} />
      </span>
    </span>
  );
  return kind === 'system' ? <span className="flex h-16 w-full"><span className="w-1/2">{skeleton(false)}</span><span className="w-1/2">{skeleton(true)}</span></span> : skeleton(kind === 'dark');
}

function DensityPreview({ rows }: { rows: number }) {
  return (
    <span className="flex h-full flex-col justify-center gap-1.5">
      {Array.from({ length: rows }).map((_, i) => (
        <span key={i} className="flex items-center gap-1.5">
          <span className="size-1.5 shrink-0 rounded-full bg-black/25 dark:bg-white/25" />
          <span className="h-1.5 flex-1 rounded-full bg-black/10 dark:bg-white/10" />
        </span>
      ))}
    </span>
  );
}

export function PreferencesView() {
  const ui = useAppUI();
  const { theme, setTheme } = ui;
  const [startPage, setStartPage] = useState<string>(readStartPage);
  const choice = 'text-left transition-opacity hover:opacity-90';

  const startLabel = START_PAGES.find(p => p.value === startPage)?.label ?? START_PAGES[0].label;
  const pickStartPage = (label: string) => {
    const value = START_PAGES.find(p => p.label === label)?.value ?? START_PAGES[0].value;
    setStartPage(value);
    try { localStorage.setItem(START_KEY, value); } catch { /* storage unavailable: still applied for this visit */ }
    ui.toast(`Start page set to ${label}`);
  };

  return (
    <>
      <SettingTitle title="Preferences" desc="How Accordee looks and behaves for you on this device." />
      <SettingsSection title="Appearance" desc="System follows your device’s light or dark setting.">
        <SettingsPanel>
          <SettingsBlock label="Theme">
            <div className="flex gap-3">
              {([['light', 'Light'], ['dark', 'Dark'], ['system', 'System']] as const).map(([id, label]) => {
                const selected = theme.appearance === id;
                return (
                  <button key={id} type="button" onClick={() => setTheme({ appearance: id })} aria-pressed={selected} className={`w-[150px] ${choice}`}>
                    <span className={`flex h-16 w-full overflow-hidden rounded-lg border border-border ${selected ? 'ring-2 ring-textPrimary' : ''}`}>
                      <ThemePreview kind={id} />
                    </span>
                    <span className={`mt-1.5 block text-center text-caption ${selected ? 'font-medium text-textPrimary' : 'text-textMuted'}`}>{label}</span>
                  </button>
                );
              })}
            </div>
          </SettingsBlock>
          <SettingsRow label="Theme colour" desc="Colours primary buttons, links, selection, highlights and charts. Neutral keeps the classic ink look.">
            <div className="flex items-center gap-2.5">
              {ACCENT_OPTIONS.map(a => {
                const selected = theme.accent === a.id;
                return (
                  <button key={a.id} type="button" onClick={() => setTheme({ accent: a.id })} aria-label={a.label} aria-pressed={selected} title={a.label} className="flex flex-col items-center">
                    <span
                      className={`flex size-7 items-center justify-center rounded-md transition-transform duration-150 hover:scale-105 ${selected ? 'ring-2 ring-textPrimary ring-offset-2 ring-offset-appBg' : ''} ${a.id === 'neutral' ? 'bg-[#09090b] dark:bg-white' : ''}`}
                      style={a.id === 'neutral' ? undefined : { background: a.color }}
                    >
                      {selected && <Check className={`size-4 ${a.id === 'neutral' ? 'text-white dark:text-black' : 'text-white'}`} />}
                    </span>
                    <span className={`mt-1.5 text-[11px] ${selected ? 'font-medium text-textPrimary' : 'text-textMuted'}`}>{a.label}</span>
                  </button>
                );
              })}
            </div>
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>
      <SettingsSection title="Layout">
        <SettingsPanel>
          <SettingsRow label="Density" desc="Compact fits more rows on screen by tightening spacing across the app.">
            <div className="flex gap-3">
              {([['comfortable', 'Comfortable', 3], ['compact', 'Compact', 4]] as const).map(([id, label, rows]) => {
                const selected = theme.density === id;
                return (
                  <button key={id} type="button" onClick={() => setTheme({ density: id })} aria-pressed={selected} className={`w-[128px] ${choice}`}>
                    <span className={`block h-[68px] rounded-lg border border-border p-2.5 ${selected ? 'ring-2 ring-textPrimary' : ''}`}>
                      <DensityPreview rows={rows} />
                    </span>
                    <span className={`mt-1.5 block text-center text-caption ${selected ? 'font-medium text-textPrimary' : 'text-textMuted'}`}>{label}</span>
                  </button>
                );
              })}
            </div>
          </SettingsRow>
          <SettingsRow label="Layout style" desc="Compact rail collapses the sidebar to icons. Phones always use Classic.">
            <div className="flex items-center rounded-md border border-border bg-appBg p-0.5">
              {([['classic', 'Classic sidebar'], ['rail', 'Compact rail']] as const).map(([id, label]) => (
                <button key={id} type="button" onClick={() => setTheme({ layout: id })} aria-pressed={(theme.layout ?? 'classic') === id}
                  className={`h-control rounded-[5px] px-2.5 text-label whitespace-nowrap ${(theme.layout ?? 'classic') === id ? 'bg-panelBg font-medium text-textPrimary shadow-[0_1px_2px_#0000000f]' : 'text-textSecondary hover:text-textPrimary'}`}>
                  {label}
                </button>
              ))}
            </div>
          </SettingsRow>
          <SettingsRow label="Start page" desc="The page Accordee opens on.">
            <NativeSelect ariaLabel="Start page" className="w-full" value={startLabel} onChange={pickStartPage} options={START_PAGES.map(p => p.label)} />
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>
      <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
        <span className="text-caption text-textMuted">Changes apply straight away.</span>
        <button type="button" onClick={() => { setTheme({ appearance: 'light', accent: 'neutral', density: 'comfortable', layout: 'classic' }); ui.toast('Preferences reset to defaults'); }}
          className="inline-flex h-control items-center gap-1.5 rounded-md px-2.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
          <RotateCcw className="size-3.5" /> Reset to defaults
        </button>
      </div>
    </>
  );
}

/* ---------------- Notifications ---------------- */
const NOTIF_EVENTS = [
  { id: 'tickets', label: 'Assigned tickets', desc: 'Tickets assigned to you, customer replies and targets due or missed' },
  { id: 'invoices', label: 'Overdue invoices', desc: 'Invoices that pass their due date or cross 30 days late' },
  { id: 'renewals', label: 'Contract renewals', desc: 'Contracts inside the renewal window and signatures to chase' },
  { id: 'mentions', label: 'Mentions & replies', desc: 'When a teammate mentions you or answers your message' },
  { id: 'digest', label: 'Daily digest', desc: 'A morning summary of renewals, overdue money and tasks due' },
];
const NOTIF_CHANNELS = [
  { id: 'email', label: 'Email' },
  { id: 'push', label: 'Push' },
  { id: 'desktop', label: 'Desktop' },
];
type Channel = (typeof NOTIF_CHANNELS)[number]['id'];
type NotifMatrix = Record<string, Record<Channel, boolean>>;
const NOTIF_DEFAULT: NotifMatrix = {
  tickets: { email: true, push: true, desktop: true },
  invoices: { email: true, push: false, desktop: true },
  renewals: { email: true, push: true, desktop: false },
  mentions: { email: false, push: true, desktop: true },
  digest: { email: true, push: false, desktop: false },
};

export function NotificationsView() {
  const ui = useAppUI();
  const [matrix, setMatrix] = useState<NotifMatrix>(NOTIF_DEFAULT);
  const [digest, setDigest] = useState(true);
  const [digestTime, setDigestTime] = useState('08:00');
  const [quiet, setQuiet] = useState(false);
  const toggle = (event: string, channel: Channel) => {
    const next = !matrix[event][channel];
    setMatrix(m => ({ ...m, [event]: { ...m[event], [channel]: next } }));
    const label = `${NOTIF_EVENTS.find(e => e.id === event)?.label} · ${NOTIF_CHANNELS.find(c => c.id === channel)?.label}`;
    ui.toast(`${label}: ${next ? 'on' : 'off'}`);
  };
  const onCount = (channel: Channel) => NOTIF_EVENTS.filter(e => matrix[e.id][channel]).length;
  const enabledCount = NOTIF_EVENTS.flatMap(e => NOTIF_CHANNELS.map(c => matrix[e.id][c.id])).filter(Boolean).length;

  return (
    <>
      <SettingTitle title="Notifications" desc="Choose where you hear about replies, payments, renewals and tasks." />
      <SettingsSection title={`${enabledCount} of ${NOTIF_EVENTS.length * NOTIF_CHANNELS.length} notifications on`}>
        <SettingsPanel>
          {/* channel headers */}
          <div className="grid grid-cols-[1fr_64px_64px_64px] items-end gap-x-2 px-5 pb-2 pt-4">
            <div className="text-caption text-textMuted">Event</div>
            {NOTIF_CHANNELS.map(c => (
              <div key={c.id} className="flex flex-col items-center gap-1">
                <span className="text-caption font-medium text-textPrimary">{c.label}</span>
                <button type="button" onClick={() => ui.toast(`Test ${c.label.toLowerCase()} notification sent`)}
                  className="text-tiny text-textMuted underline-offset-2 hover:text-textPrimary hover:underline">
                  Send test
                </button>
              </div>
            ))}
          </div>
          {NOTIF_EVENTS.map(e => (
            <div key={e.id} className="grid grid-cols-[1fr_64px_64px_64px] items-center gap-x-2 px-5 py-3.5">
              <div className="min-w-0 pr-4">
                <div className="text-label text-textPrimary">{e.label}</div>
                <div className="mt-0.5 text-caption text-textMuted">{e.desc}</div>
              </div>
              {NOTIF_CHANNELS.map(c => (
                <div key={c.id} className="flex justify-center">
                  <Switch on={matrix[e.id][c.id]} onToggle={() => toggle(e.id, c.id)} label={`${e.label} · ${c.label}`} />
                </div>
              ))}
            </div>
          ))}
        </SettingsPanel>
      </SettingsSection>
      <SettingsSection title="General settings">
        <SettingsPanel>
          <SettingsRow label="Daily summary" desc="A morning email with renewals, overdue money and tasks due today.">
            <div className="flex items-center justify-end gap-2">
              <NativeSelect small ariaLabel="Daily summary time" className="w-[84px]" value={digestTime} onChange={setDigestTime} options={['07:00', '08:00', '09:00']} disabled={!digest} />
              <Switch on={digest} onToggle={() => { setDigest(v => !v); ui.toast(`Daily summary ${digest ? 'off' : 'on'}`); }} label="Daily summary" />
            </div>
          </SettingsRow>
          <SettingsRow label="Quiet hours" desc="Pause email, browser and Slack notifications overnight. Your Inbox still collects them.">
            <Switch on={quiet} onToggle={() => { setQuiet(v => !v); ui.toast(`Quiet hours ${quiet ? 'off' : 'on'}`); }} label="Quiet hours" />
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>
      <div className="mt-4 flex flex-wrap gap-4 text-caption text-textMuted">
        {NOTIF_CHANNELS.map(c => <span key={c.id}>{onCount(c.id)} events go to {c.label.toLowerCase()}</span>)}
      </div>
    </>
  );
}

/* ---------------- People ---------------- */
type Role = 'Owner' | 'Admin' | 'Member' | 'Guest';
interface Member { id: string; name: string; email: string; title: string; role: Role; pending: boolean; seen: string }
const ROLES: Role[] = ['Owner', 'Admin', 'Member', 'Guest'];
const ROLE_DESC: Record<Role, string> = {
  Owner: 'Full access, including billing and deleting the workspace',
  Admin: 'Manage people, settings and integrations',
  Member: 'Work with customers, contracts, money and tasks',
  Guest: 'View the records shared with them',
};
const INITIAL_MEMBERS: Member[] = [
  { id: 'jane', name: 'Jane Moore', email: 'jane@locally.inc', title: 'Workspace admin', role: 'Owner', pending: false, seen: 'Active 4:10 PM' },
  { id: 'veronica', name: 'Veronica Han', email: 'veronica@locally.inc', title: 'Sales lead', role: 'Admin', pending: false, seen: 'Active 2:10 PM' },
  { id: 'john', name: 'John Harry', email: 'john@locally.inc', title: 'Account manager', role: 'Member', pending: false, seen: 'Active 12:10 PM' },
  { id: 'lily', name: 'Lily Sinh Katty', email: 'lily@locally.inc', title: 'Customer success', role: 'Member', pending: false, seen: 'Active 10:10 AM' },
  { id: 'james', name: 'James Karen Baker', email: 'james@locally.inc', title: 'Finance', role: 'Member', pending: false, seen: 'Active 8:10 AM' },
  { id: 'priya', name: 'Priya Lindqvist', email: 'priya@northwind.studio', title: 'Agency partner', role: 'Guest', pending: false, seen: 'Active Oct 21' },
  { id: 'marco', name: '', email: 'marco@locally.inc', title: '', role: 'Member', pending: true, seen: 'Invited Oct 25' },
];

export function PeopleView({ onNavigate }: { onNavigate: (section: string) => void }) {
  const ui = useAppUI();
  const [members, setMembers] = useState<Member[]>(INITIAL_MEMBERS);
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState('');
  const [removing, setRemoving] = useState<Member | null>(null);

  const active = members.filter(m => !m.pending).length;
  const invited = members.length - active;
  const seats = members.filter(m => !m.pending && m.role !== 'Guest').length;

  const visible = members.filter(m => {
    if (tab === 1 && m.pending) return false;
    if (tab === 2 && !m.pending) return false;
    if (q && !`${m.name} ${m.email} ${m.title} ${m.role}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  const changeRole = (id: string, role: Role) => {
    const target = members.find(m => m.id === id);
    if (!target || target.role === role) return;
    let next = members.map((m): Member => (m.id === id ? { ...m, role } : m));
    let heir: Member | undefined;
    if (role === 'Owner') {
      next = next.map((m): Member => (m.id !== id && m.role === 'Owner' ? { ...m, role: 'Admin' } : m));
    } else if (target.role === 'Owner') {
      // The owner stepped down: the most senior admin takes over.
      heir = next.find(m => m.id !== id && !m.pending && m.role === 'Admin') ?? next.find(m => m.id !== id && !m.pending && m.role === 'Member');
      if (heir) next = next.map((m): Member => (m.id === heir!.id ? { ...m, role: 'Owner' } : m));
    }
    setMembers(next);
    const who = target.name || target.email;
    if (role === 'Owner') ui.toast(`${who} is now the workspace owner`);
    else if (heir) ui.toast(`${who} is now ${role.toLowerCase()} · ownership moved to ${heir.name}`);
    else ui.toast(`${who} is now ${role.toLowerCase()}`);
  };

  const removeMember = (m: Member) => {
    setMembers(prev => prev.filter(x => x.id !== m.id));
    setRemoving(null);
    ui.toast(m.pending ? `Invite to ${m.email} cancelled` : `${m.name} removed from the workspace`);
  };

  return (
    <>
      <SettingTitle
        title="People"
        desc={`${seats} paid seat${seats === 1 ? '' : 's'} · guests are free and only see the records shared with them.`}
      />
      <div className="mt-7 flex items-center justify-between gap-3">
        <div className="text-label font-medium text-textPrimary">Members</div>
        <PrimaryBtn onClick={() => ui.openInvite()}><UserRoundPlus className="size-4" /> Invite people</PrimaryBtn>
      </div>
      {/* No overflow clipping here: the row menus are absolutely positioned and must be allowed to extend past the list. */}
      <div className="mt-3 rounded-panel border border-border">
        <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2">
          <SegTabs tabs={[{ label: 'All', count: members.length }, { label: 'Active', count: active }, { label: 'Invited', count: invited }]} active={tab} onChange={setTab} />
          <SearchInput value={q} onChange={setQ} placeholder="Search people" className="w-[236px]" />
        </div>
        {visible.length === 0 ? (
          <div className="px-5 py-10 text-center text-label text-textMuted">No people match “{q}”</div>
        ) : visible.map((m, mi) => {
          const label = m.name || m.email;
          return (
            <div key={m.id} className="flex items-center gap-3 border-b border-border px-4 py-2.5 last:border-b-0">
              {m.name ? (
                <PersonAvatar name={m.name} size={32} />
              ) : (
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-dashed border-border text-textMuted">
                  <Mail className="size-3.5" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 truncate text-label font-medium text-textPrimary">
                  <span className="truncate">{label}</span>
                  {m.pending && <Pill tone="amber" dot>Pending</Pill>}
                </div>
                <div className="truncate text-caption text-textMuted">{m.name ? `${m.email} · ${m.title}` : m.seen}</div>
              </div>
              {m.name && <span className="w-[104px] shrink-0 truncate text-right text-caption text-textMuted">{m.seen}</span>}
              {m.role === 'Owner' ? (
                <span className="w-[136px] shrink-0 text-label text-textPrimary" title="Transfer ownership in General settings">Owner</span>
              ) : (
                <NativeSelect small ariaLabel={`Role for ${label}`} className="w-[136px]" value={m.role} onChange={v => changeRole(m.id, v as Role)} options={ROLES} />
              )}
              <Popover
                align="right"
                side={mi > 0 && mi >= visible.length - 2 ? 'top' : 'bottom'}
                panelClassName="w-[208px] p-1"
                trigger={({ toggle }) => (
                  <button type="button" onClick={toggle} aria-label={`Options for ${label}`}
                    className="flex size-7 shrink-0 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary">
                    <MoreVertical className="size-4" />
                  </button>
                )}
              >
                {close => (
                  <div role="menu">
                    <MenuItem icon={<Copy />} onClick={() => { close(); copyText(m.email).then(ok => ui.toast(ok ? 'Email copied' : 'Copy failed')); }}>Copy email</MenuItem>
                    {m.pending ? (
                      <MenuItem icon={<Mail />} onClick={() => { close(); ui.toast(`Invite resent to ${m.email}`); setMembers(prev => prev.map(x => x.id === m.id ? { ...x, seen: 'Invited just now' } : x)); }}>Resend invite</MenuItem>
                    ) : (
                      <MenuItem icon={<LogOut />} onClick={() => { close(); ui.toast(`Signed ${m.name} out of every device`); }}>Sign out all devices</MenuItem>
                    )}
                    <div className="my-1 h-px bg-border" />
                    <MenuItem danger icon={<Trash2 />} onClick={() => { close(); setRemoving(m); }}>{m.pending ? 'Cancel invite' : 'Remove from workspace'}</MenuItem>
                  </div>
                )}
              </Popover>
            </div>
          );
        })}
      </div>

      <SettingsSection
        title="Roles"
        desc={
          <button type="button" onClick={() => onNavigate('Security & Permissions')} className="text-left text-caption text-textMuted hover:text-textPrimary">
            What each role can do. Change the details in Security &amp; Permissions.
          </button>
        }
      >
        <SettingsPanel>
          {ROLES.map(r => {
            const n = members.filter(m => !m.pending && m.role === r).length;
            return <SettingsRow key={r} label={r} desc={ROLE_DESC[r]}><span className="text-label tabular-nums text-textMuted">{n}</span></SettingsRow>;
          })}
        </SettingsPanel>
      </SettingsSection>

      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={removing?.pending ? 'Cancel this invite?' : `Remove ${removing?.name}?`}
        description={removing?.pending
          ? `${removing.email} won’t be able to join with this invite.`
          : `${removing?.name} loses access to ${ui.activeWorkspace.name} right away. You can invite them again later.`}
        confirmLabel={removing?.pending ? 'Cancel invite' : 'Remove'}
        destructive
        onConfirm={() => removing && removeMember(removing)}
      />
    </>
  );
}

/* ---------------- Plans ---------------- */
type PlanId = 'Free' | 'Pro' | 'Enterprise';
const PLAN_DESC: Record<PlanId, string> = {
  Free: 'For trying Accordee with a small team',
  Pro: 'For revenue teams that run on automation',
  Enterprise: 'For companies that need control and scale',
};
const PLAN_FEATURES: Record<PlanId, string[]> = {
  Free: ['500 AI credits', 'Up to 3 seats', 'Customers and contracts', '1 workflow', 'Community support'],
  Pro: ['20,000 AI credits', 'Unlimited seats', 'Finance and messages', 'Unlimited workflows', 'All agents and Model Fusion', 'Audit log (90 days)'],
  Enterprise: ['Custom AI credits', 'Everything in Pro', 'SSO and SCIM', 'Custom branding', 'Unlimited audit log, dedicated support'],
};
const COMPARE_ROWS: [string, string, string, string][] = [
  ['Seats', 'Up to 3', 'Unlimited', 'Unlimited'],
  ['AI credits a month', '500', '20,000', 'Custom'],
  ['Workflows', '1', 'Unlimited', 'Unlimited'],
  ['Finance & messages', '—', '✓', '✓'],
  ['Model Fusion', '—', '✓', '✓'],
  ['Audit log', '—', '90 days', 'Unlimited'],
  ['SSO and custom branding', '—', '—', '✓'],
];
const SEATS = 6;

export function PlansView() {
  const ui = useAppUI();
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('yearly');
  const [plan, setPlan] = useState<PlanId>('Pro');
  const [pendingPlan, setPendingPlan] = useState<PlanId | null>(null);
  const yearly = billing === 'yearly';
  const proPrice = yearly ? 24 : 29;
  const est = yearly ? proPrice * SEATS * 12 : proPrice * SEATS;

  const cell = (v: string, i: number) => (v === '✓' ? <Check className={`mx-auto size-3.5 ${i === 1 ? 'text-textPrimary' : 'text-textMuted'}`} /> : <span className={v === '—' ? 'text-textMuted' : 'text-textSecondary'}>{v}</span>);

  const choosePlan = (id: PlanId) => {
    setPlan(id);
    ui.toast(id === 'Enterprise' ? 'Sales will contact you about Enterprise' : `You’re now on the ${id} plan`);
  };

  return (
    <>
      <SettingTitle
        title="Plans"
        desc="Prices are per seat. Guests are always free."
        right={
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-md border border-border bg-appBg p-0.5">
              {(['monthly', 'yearly'] as const).map(b => (
                <button key={b} type="button" onClick={() => setBilling(b)} aria-pressed={billing === b}
                  className={`flex h-control items-center gap-1.5 rounded-[5px] px-2.5 text-label capitalize first-letter:uppercase ${billing === b ? 'bg-panelBg font-medium text-textPrimary shadow-[0_1px_2px_#0000000f]' : 'text-textSecondary hover:text-textPrimary'}`}>
                  {b}
                </button>
              ))}
            </div>
            <span className="rounded-full bg-[#ecfdf3] px-2 py-0.5 text-tiny font-medium text-[#067647] dark:bg-green-500/10 dark:text-green-400">Save 17%</span>
          </div>
        }
      />
      <div className="mt-2 text-caption text-textMuted">
        {SEATS} seats · you’re on {plan}, billed {yearly ? 'yearly' : 'monthly'}
        {plan === 'Pro' && <span> · about {money(est)} {yearly ? '/ yr' : '/ mo'}</span>}
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        {(['Free', 'Pro', 'Enterprise'] as PlanId[]).map(id => {
          const current = plan === id;
          const price = id === 'Free' ? '$0' : id === 'Pro' ? `$${proPrice}` : 'Custom';
          return (
            <div key={id} className={`flex flex-col rounded-panel border p-4 ${current ? 'border-textPrimary' : 'border-border'}`}>
              <div className="flex items-center gap-2">
                <span className="text-label font-medium text-textPrimary">{id}</span>
                {current && <Pill tone="grey">Current</Pill>}
              </div>
              <div className="mt-1 min-h-[32px] text-caption leading-4 text-textMuted">{PLAN_DESC[id]}</div>
              <div className="mt-3 flex items-baseline gap-1">
                {id === 'Pro' && yearly && <span className="text-body text-textMuted line-through">$29</span>}
                <span className="text-title font-medium text-textPrimary">{price}</span>
                {id !== 'Enterprise' && <span className="text-caption text-textMuted">/ seat / mo</span>}
              </div>
              <ul className="mt-3 flex flex-1 flex-col gap-1.5">
                {PLAN_FEATURES[id].map(f => (
                  <li key={f} className="flex items-start gap-1.5 text-caption leading-4 text-textSecondary">
                    <Check className="mt-px size-3.5 shrink-0 text-textMuted" /> <span>{f}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4">
                {current ? (
                  <div className="flex h-control w-full cursor-default items-center justify-center rounded-md bg-panelBg text-label font-medium text-textSecondary">Current plan</div>
                ) : id === 'Enterprise' ? (
                  <button type="button" onClick={() => ui.toast('Thanks — sales@accordee.app will be in touch')}
                    className="flex h-control w-full items-center justify-center rounded-md border border-border bg-appBg text-label font-medium text-textPrimary hover:bg-panelBg">Contact sales</button>
                ) : (
                  <button type="button" onClick={() => setPendingPlan(id)}
                    className={`flex h-control w-full items-center justify-center rounded-md text-label font-medium transition-opacity ${id === 'Pro' ? 'bg-brand text-brandFg hover:opacity-90' : 'border border-border bg-appBg text-textPrimary hover:bg-panelBg'}`}>
                    {id === 'Free' ? 'Downgrade' : 'Upgrade'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <SettingsSection title="Compare plans">
        <div className="overflow-x-auto rounded-panel border border-border">
          <table className="w-full min-w-[560px] border-collapse text-label">
            <thead>
              <tr className="bg-panelBg/60">
                <th className="px-4 py-2.5 text-left text-caption font-medium text-textMuted">Feature</th>
                {(['Free', 'Pro', 'Enterprise'] as PlanId[]).map(id => (
                  <th key={id} className={`px-3 py-2.5 text-center text-caption font-medium ${plan === id ? 'text-textPrimary' : 'text-textMuted'}`}>{id}{plan === id ? ' · current' : ''}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map((row, ri) => (
                <tr key={row[0]} className="border-t border-border hover:bg-panelBg/40">
                  <td className="px-4 py-2.5 text-textPrimary">{row[0]}</td>
                  {row.slice(1).map((v, i) => <td key={i} className="px-3 py-2.5 text-center">{cell(v, i)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SettingsSection>

      <ConfirmDialog
        open={pendingPlan !== null}
        onClose={() => setPendingPlan(null)}
        title={`Switch to ${pendingPlan}?`}
        description={pendingPlan === 'Free'
          ? 'You lose finance, messages and unlimited workflows right away. Your records stay safe.'
          : `You’ll be billed ${yearly ? `${money(est)} a year` : `${money(est)} a month`} for ${SEATS} seats. The change is prorated on your next invoice.`}
        confirmLabel={`Switch to ${pendingPlan ?? ''}`}
        onConfirm={() => pendingPlan && choosePlan(pendingPlan)}
      />
    </>
  );
}

/* ---------------- Billing ---------------- */
type Brand = 'Visa' | 'Mastercard' | 'Amex';
interface Card { id: string; brand: Brand; last4: string; expiry: string; isDefault: boolean }
const INITIAL_CARDS: Card[] = [
  { id: 'visa', brand: 'Visa', last4: '4242', expiry: '01/31', isDefault: true },
  { id: 'mc', brand: 'Mastercard', last4: '9686', expiry: '09/30', isDefault: false },
  { id: 'amex', brand: 'Amex', last4: '1008', expiry: '08/30', isDefault: false },
];
const BILLING_HISTORY = [
  { code: 'ACC-2026-10', date: 'Oct 1, 2026', amount: 1440, status: 'Paid' },
  { code: 'ACC-2025-10', date: 'Oct 1, 2025', amount: 1152, status: 'Paid' },
  { code: 'ACC-2024-10', date: 'Oct 1, 2024', amount: 720, status: 'Paid' },
];

function BrandMark({ brand }: { brand: Brand }) {
  if (brand === 'Mastercard') {
    return (
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-[#22242e]">
        <span className="flex">
          <span className="size-3.5 rounded-full bg-[#eb001b]" />
          <span className="-ml-1.5 size-3.5 rounded-full bg-[#f79e1b]/90" />
        </span>
      </span>
    );
  }
  return (
    <span className={`flex size-9 shrink-0 items-center justify-center rounded-md text-[9px] font-extrabold italic tracking-tight text-white ${brand === 'Visa' ? 'bg-[#1a1f71]' : 'bg-[#016fd0]'}`}>
      {brand.toUpperCase()}
    </span>
  );
}

/** Add / update a payment card. Leaving the number blank in “update” keeps the stored one. */
function CardModal({ edit, onClose, onSave }: { edit: { mode: 'add' | 'update'; card: Card | null } | null; onClose: () => void; onSave: (c: Card) => void }) {
  const [number, setNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!edit) return;
    setNumber('');
    setExpiry(edit.card?.expiry ?? '');
    setCvc('');
    setError('');
  }, [edit]);

  const digits = number.replace(/\D/g, '');
  const submit = () => {
    if (digits && (digits.length < 12 || digits.length > 19)) { setError('Card number should have 12 to 19 digits.'); return; }
    if (!/^\d{2}\/\d{2}$/.test(expiry)) { setError('Expiry should look like 09/30.'); return; }
    if (!/^\d{3,4}$/.test(cvc)) { setError('CVC should be 3 or 4 digits.'); return; }
    const base = edit?.card ?? { id: `card-${Date.now().toString(36)}`, brand: 'Visa' as Brand, last4: '', expiry: '', isDefault: false };
    const brand: Brand = digits.startsWith('5') || digits.startsWith('2') ? 'Mastercard' : digits.startsWith('3') ? 'Amex' : base.brand;
    onSave({ ...base, brand: digits ? brand : base.brand, last4: digits.slice(-4) || base.last4, expiry });
  };

  return (
    <ModalOverlay open={edit !== null} onClose={onClose} cardClassName="w-[420px] max-w-[94vw] rounded-2xl border border-border bg-appBg p-6 shadow-2xl">
      <div className="flex items-center justify-between">
        <h2 className="text-title font-medium text-textPrimary">{edit?.mode === 'update' ? 'Update card' : 'Add a card'}</h2>
        <IconBtn onClick={onClose} label="Close"><X className="size-4" /></IconBtn>
      </div>
      <p className="mt-1 text-caption text-textMuted">
        {edit?.mode === 'update' ? 'Leave the number blank to keep the card you already have.' : 'Used for your yearly Pro subscription.'}
      </p>
      <div className="mt-5 space-y-4">
        <FormField label="Card number">
          <input value={number} onChange={e => setNumber(e.target.value.replace(/\D/g, '').slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 '))} inputMode="numeric" placeholder="1234 5678 9012 3456" className={INPUT_CLS} />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Expiry">
            <input value={expiry} onChange={e => { const v = e.target.value.replace(/\D/g, '').slice(0, 4); setExpiry(v.length > 2 ? `${v.slice(0, 2)}/${v.slice(2)}` : v); }} inputMode="numeric" placeholder="MM/YY" className={INPUT_CLS} />
          </FormField>
          <FormField label="CVC">
            <input value={cvc} onChange={e => setCvc(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" placeholder="123" className={INPUT_CLS} />
          </FormField>
        </div>
        {error && <div className="flex items-center gap-1.5 text-caption text-destructive"><CircleAlert className="size-3.5 shrink-0" /> {error}</div>}
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} className={OK_BTN}>Cancel</button>
        <button type="button" onClick={submit} className="inline-flex h-control items-center rounded-md bg-brand px-3.5 text-label font-medium text-brandFg hover:opacity-90">Save card</button>
      </div>
    </ModalOverlay>
  );
}

export function BillingView({ onNavigate }: { onNavigate: (section: string) => void }) {
  const ui = useAppUI();
  const [cards, setCards] = useState<Card[]>(INITIAL_CARDS);
  const [edit, setEdit] = useState<{ mode: 'add' | 'update'; card: Card | null } | null>(null);
  const [removingCard, setRemovingCard] = useState<Card | null>(null);
  const [emailInvoices, setEmailInvoices] = useState(true);
  const [billingEmail, setBillingEmail] = useState('billing@locally.inc');
  const [address, setAddress] = useState('548 Market St, San Francisco, CA 94104, United States');
  const [editAddress, setEditAddress] = useState(false);
  const [memo, setMemo] = useState('');
  const total = 1728;

  const saveCard = (c: Card) => {
    setCards(prev => {
      const exists = prev.some(x => x.id === c.id);
      const next = exists ? prev.map(x => (x.id === c.id ? c : x)) : [...prev, c];
      return next.some(x => x.isDefault) ? next : next.map(x => ({ ...x, isDefault: x.id === c.id }));
    });
    setEdit(null);
    ui.toast(edit?.mode === 'update' ? `${c.brand} •••• ${c.last4} updated` : `${c.brand} •••• ${c.last4} added`);
  };

  return (
    <>
      <SettingTitle title="Billing" />
      <div className="mt-4">
        <div className="text-label font-medium text-textPrimary">Upcoming bill</div>
        <div className="mt-3 overflow-hidden rounded-panel border border-border">
          <div className="px-5 py-4">
            <div className="text-heading font-medium text-textPrimary">{money(total)}</div>
            <div className="mt-0.5 text-caption text-textMuted">Next yearly billing date: Oct 1, 2027</div>
          </div>
          <div className="border-t border-border px-5 py-3 text-caption text-textMuted">Yearly billing saves you $360 compared with paying monthly.</div>
        </div>
      </div>

      <SettingsSection title="Current subscription" action={<BorderBtn onClick={() => onNavigate('Plans')}>Explore plans</BorderBtn>}>
        <div className="flex items-center gap-3 rounded-panel border border-border p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand text-label font-medium text-brandFg">P</span>
          <div className="min-w-0 flex-1">
            <div className="text-label font-medium text-textPrimary">Pro</div>
            <div className="text-caption text-textMuted">Yearly · 6 seats · <span className="line-through">$29</span> $24 / seat / mo</div>
          </div>
          <span className="text-caption text-textSecondary">$1,728 / yr</span>
          <BorderBtn onClick={() => onNavigate('Plans')}>Change plan</BorderBtn>
        </div>
      </SettingsSection>

      <SettingsSection title="Payment methods" action={<BorderBtn onClick={() => setEdit({ mode: 'add', card: null })}>Add card</BorderBtn>}>
        <SettingsPanel>
          {cards.map(c => (
            <div key={c.id} className="flex items-center gap-3 px-5 py-3">
              <BrandMark brand={c.brand} />
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span className="truncate text-label font-medium text-textPrimary">{c.brand} <span className="font-normal tracking-wide text-textMuted">•••• {c.last4}</span></span>
                {c.isDefault && <Pill tone="violet">Default</Pill>}
              </div>
              <span className="shrink-0 text-caption text-textMuted">Expires {c.expiry}</span>
              <GhostBtn onClick={() => setEdit({ mode: 'update', card: c })}>Update card</GhostBtn>
              <Popover
                align="right"
                panelClassName="w-[176px] p-1"
                trigger={({ toggle }) => (
                  <button type="button" onClick={toggle} aria-label={`Options for ${c.brand} ${c.last4}`}
                    className="flex size-7 shrink-0 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary">
                    <MoreVertical className="size-4" />
                  </button>
                )}
              >
                {close => (
                  <div role="menu">
                    {!c.isDefault && (
                      <MenuItem icon={<CircleCheck />} onClick={() => { close(); setCards(prev => prev.map(x => ({ ...x, isDefault: x.id === c.id }))); ui.toast(`${c.brand} •••• ${c.last4} is now the default card`); }}>
                        Make default
                      </MenuItem>
                    )}
                    <MenuItem danger icon={<Trash2 />} onClick={() => { close(); setRemovingCard(c); }}>Remove card</MenuItem>
                  </div>
                )}
              </Popover>
            </div>
          ))}
        </SettingsPanel>
      </SettingsSection>

      <SettingsSection title="Invoice information">
        <SettingsPanel>
          <SettingsRow label="Email me new invoices"><Switch on={emailInvoices} onToggle={() => { setEmailInvoices(v => !v); ui.toast(`Invoice emails ${emailInvoices ? 'off' : 'on'}`); }} label="Email me new invoices" /></SettingsRow>
          <SettingsRow label="Billing email"><TextInput ariaLabel="Billing email" type="email" value={billingEmail} onChange={setBillingEmail} /></SettingsRow>
          <SettingsRow label="Billing address">
            {editAddress ? (
              <div className="flex w-full items-center gap-1.5">
                <TextInput ariaLabel="Billing address" value={address} onChange={setAddress} className="min-w-0 flex-1" />
                <button type="button" onClick={() => { setEditAddress(false); ui.toast('Billing address saved'); }} className={OK_BTN}>Save</button>
              </div>
            ) : (
              <>
                <span className="min-w-0 flex-1 truncate text-right text-label text-textSecondary" title={address}>{address}</span>
                <BorderBtn onClick={() => setEditAddress(true)}>Edit</BorderBtn>
              </>
            )}
          </SettingsRow>
          <SettingsRow label="Invoice memo" desc="Added to every invoice, e.g. a PO number or VAT ID.">
            <TextInput ariaLabel="Invoice memo" value={memo} onChange={setMemo} placeholder="PO-2026-118" />
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>

      <SettingsSection title="Billing history">
        <div className="overflow-hidden rounded-panel border border-border">
          <table className="w-full border-collapse text-label">
            <thead>
              <tr className="bg-panelBg/60 text-caption font-medium text-textMuted">
                <th className="px-5 py-2.5 text-left">Invoice</th>
                <th className="px-3 py-2.5 text-left">Date</th>
                <th className="px-3 py-2.5 text-right">Amount</th>
                <th className="px-3 py-2.5 text-left">Status</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {BILLING_HISTORY.map(h => (
                <tr key={h.code} className="border-t border-border">
                  <td className="px-5 py-2 font-medium text-textPrimary">{h.code}</td>
                  <td className="px-3 py-2 text-textSecondary">{h.date}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-textSecondary">{money(h.amount)}</td>
                  <td className="px-3 py-2"><Pill tone="green">{h.status}</Pill></td>
                  <td className="whitespace-nowrap px-3 py-1.5 text-right">
                    <GhostBtn onClick={() => ui.toast(`Opened invoice ${h.code}`)}>View</GhostBtn>
                    <GhostBtn onClick={() => { downloadCsv(h.code, ['Invoice', 'Date', 'Amount', 'Status', 'Plan', 'Seats'], [[h.code, h.date, money(h.amount), h.status, 'Pro · yearly', 6]]); ui.toast(`Downloaded ${h.code}.csv`); }}>
                      <Download className="size-3.5" /> Download
                    </GhostBtn>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SettingsSection>

      <CardModal edit={edit} onClose={() => setEdit(null)} onSave={saveCard} />
      <ConfirmDialog
        open={removingCard !== null}
        onClose={() => setRemovingCard(null)}
        title="Remove this card?"
        description={`${removingCard?.brand} •••• ${removingCard?.last4 ?? ''} won’t be charged again.${removingCard?.isDefault ? ' Add another card before the next bill.' : ''}`}
        confirmLabel="Remove card"
        destructive
        onConfirm={() => {
          if (removingCard) setCards(prev => prev.filter(x => x.id !== removingCard.id));
          ui.toast('Card removed');
        }}
      />
    </>
  );
}

/* ---------------- AI Usage ---------------- */
const AI_USED = 12480;
const AI_LIMIT = 20000;
const AI_BY_AGENT: { id: AgentId; name: string; color: string; credits: number }[] = [
  { id: 'rune', name: 'Rune', color: '#f43f5e', credits: 5616 },
  { id: 'aether', name: 'Aether', color: '#ec4899', credits: 2870 },
  { id: 'syntax', name: 'Syntax', color: '#14b8a6', credits: 2122 },
  { id: 'theo', name: 'Theo', color: '#2a78d6', credits: 1248 },
  { id: 'clara', name: 'Clara', color: '#8b5cf6', credits: 624 },
];
const AI_BY_FEATURE: [string, number, number][] = [
  ['Chat with agents', 412, 5240],
  ['Contract summaries', 96, 2620],
  ['Email drafts', 188, 2120],
  ['Workflow runs', 61, 1620],
  ['Model Fusion', 34, 880],
];
const AI_RAW_DAILY = [833, 617, 60, 183, 643, 441, 489, 748, 733, 132, 245, 815, 610, 437, 588, 654, 60, 61, 764, 770, 583, 651, 788, 162, 60, 561, 672];
/** Daily credits, rescaled so the month adds up to exactly AI_USED. */
const AI_DAILY: number[] = (() => {
  const raw = AI_RAW_DAILY.reduce((a, b) => a + b, 0);
  const out = AI_RAW_DAILY.map(v => Math.round((v * AI_USED) / raw));
  out[out.length - 1] += AI_USED - out.reduce((a, b) => a + b, 0);
  return out;
})();

export function AiUsageView() {
  const ui = useAppUI();
  const [hover, setHover] = useState<number | null>(null);
  const [alert, setAlert] = useState(true);
  const [overage, setOverage] = useState('Pause agents until the next month');
  const remaining = AI_LIMIT - AI_USED;
  const pct = Math.round((AI_USED / AI_LIMIT) * 100);
  const projected = Math.round((AI_USED / AI_DAILY.length) * 31);
  const max = Math.max(...AI_DAILY);

  return (
    <>
      <SettingTitle title="AI usage" desc="Credits used by agents, summaries, drafts and workflow runs this month. Resets on Nov 1." />
      <div className="mt-6 grid grid-cols-3 gap-3">
        {[
          ['Used this month', AI_USED.toLocaleString('en-US'), `of ${AI_LIMIT.toLocaleString('en-US')} included`],
          ['Remaining', remaining.toLocaleString('en-US'), `${100 - pct}% left`],
          ['Projected by Oct 31', projected.toLocaleString('en-US'), 'Within your plan'],
        ].map(([label, value, sub]) => (
          <div key={label} className="rounded-panel border border-border p-4">
            <div className="text-caption text-textMuted">{label}</div>
            <div className="mt-1 text-title font-medium tabular-nums text-textPrimary">{value}</div>
            <div className="mt-0.5 text-caption text-textMuted">{sub}</div>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between text-label">
          <span className="font-medium text-textPrimary">Monthly allowance</span>
          <span className="text-textMuted">{pct}% used</span>
        </div>
        <div className="relative mt-2.5 h-2 rounded-full bg-panelBg">
          <div className="h-full rounded-full bg-series1 transition-[width] duration-300" style={{ width: `${pct}%` }} />
          <span className="absolute -top-1 h-4 w-px bg-textMuted" style={{ left: '80%' }} title="Alert at 80%" />
        </div>
      </div>

      <div className="mt-6">
        <div className="text-label font-medium text-textPrimary">Credits per day</div>
        <div className="mt-3 rounded-panel border border-border p-4">
          <div className="flex gap-3">
            <div className="flex h-[140px] w-7 shrink-0 flex-col justify-between pb-5 text-right text-tiny tabular-nums text-textMuted">
              <span>1K</span><span>0.5K</span><span>0</span>
            </div>
            <div className="relative h-[140px] min-w-0 flex-1">
              <div className="absolute inset-x-0 bottom-5 top-0 flex flex-col justify-between">
                {[0, 1, 2].map(i => <span key={i} className="border-t border-border" />)}
              </div>
              <div className="absolute inset-x-0 bottom-5 top-0 flex items-end gap-[3px]">
                {AI_DAILY.map((v, i) => (
                  <button key={i} type="button" aria-label={`Oct ${i + 1}: ${v.toLocaleString('en-US')} credits`}
                    onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
                    className="flex h-full flex-1 cursor-default items-end">
                    <span className={`block w-full rounded-[2px] transition-colors duration-150 ${hover === i ? 'bg-brand' : 'bg-series1'}`} style={{ height: `${(v / max) * 100}%` }} />
                  </button>
                ))}
              </div>
              {hover !== null && (
                <div className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border border-border bg-appBg px-2 py-1 text-caption shadow-lg"
                  style={{ left: `${((hover + 0.5) / AI_DAILY.length) * 100}%` }}>
                  <span className="font-medium tabular-nums text-textPrimary">{AI_DAILY[hover].toLocaleString('en-US')}</span>
                  <span className="text-textMuted"> · Oct {hover + 1}</span>
                </div>
              )}
            </div>
          </div>
          <div className="ml-10 mt-1.5 flex justify-between text-tiny text-textMuted">
            <span>Oct 1</span><span>Oct 14</span><span>Oct 27</span>
          </div>
        </div>
      </div>

      <SettingsSection title="By agent">
        <SettingsPanel>
          <div className="flex items-center gap-3 px-5 py-4">
            <div className="flex h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-panelBg">
              {AI_BY_AGENT.map(a => (
                <span key={a.id} className="h-full" style={{ width: `${(a.credits / AI_USED) * 100}%`, background: a.color }} title={`${a.name} ${a.credits.toLocaleString('en-US')}`} />
              ))}
            </div>
            <span className="shrink-0 text-caption tabular-nums text-textMuted">{AI_USED.toLocaleString('en-US')} credits</span>
          </div>
          {AI_BY_AGENT.map(a => (
            <div key={a.id} className="flex items-center gap-3 px-5 py-3">
              <Petal agent={a.id} size={16} />
              <span className="w-[72px] shrink-0 text-label text-textPrimary">{a.name}</span>
              <div className="h-2 min-w-0 flex-1 rounded-full bg-panelBg">
                <div className="h-full rounded-full" style={{ width: `${(a.credits / AI_USED) * 100}%`, background: a.color }} />
              </div>
              <span className="w-[96px] shrink-0 text-right text-caption tabular-nums text-textSecondary">
                {a.credits.toLocaleString('en-US')} ({Math.round((a.credits / AI_USED) * 100)}%)
              </span>
            </div>
          ))}
        </SettingsPanel>
      </SettingsSection>

      <SettingsSection title="By feature">
        <SettingsPanel>
          <div className="grid grid-cols-[1fr_64px_88px_64px] px-5 py-2 text-caption font-medium text-textMuted">
            <span>Feature</span><span className="text-right">Runs</span><span className="text-right">Credits</span><span className="text-right">Share</span>
          </div>
          {AI_BY_FEATURE.map(([name, runs, credits]) => (
            <div key={name} className="grid grid-cols-[1fr_64px_88px_64px] items-center px-5 py-2.5 text-label">
              <span className="truncate text-textPrimary">{name}</span>
              <span className="text-right tabular-nums text-textSecondary">{runs}</span>
              <span className="text-right tabular-nums text-textSecondary">{credits.toLocaleString('en-US')}</span>
              <span className="text-right tabular-nums text-textSecondary">{Math.round((credits / AI_USED) * 100)}%</span>
            </div>
          ))}
        </SettingsPanel>
      </SettingsSection>

      <SettingsSection title="Limits">
        <SettingsPanel>
          <SettingsRow label="Alert at 80%" desc="Admins get an Inbox update and an email when 80% of credits are used.">
            <Switch on={alert} onToggle={() => { setAlert(v => !v); ui.toast(`Credit alerts ${alert ? 'off' : 'on'}`); }} label="Alert at 80%" />
          </SettingsRow>
          <SettingsRow label="When credits run out" desc="Agents stop at the limit unless you allow overage.">
            <NativeSelect ariaLabel="When credits run out" className="w-full" value={overage} onChange={v => { setOverage(v); ui.toast('Overage setting saved'); }} options={['Pause agents until the next month', 'Keep going and bill overage at $0.01 a credit']} />
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>
    </>
  );
}

/* ---------------- Security & Permissions ---------------- */
const PERMISSIONS = [
  'View and edit customers, contracts and tasks',
  'See balances, transactions and invoices',
  'Export data to CSV',
  'Create and edit workflows',
  'Connect apps and manage API keys',
  'Invite people and change roles',
  'Manage plan and billing',
  'View records shared with them',
];
const DEFAULT_PERMS = [
  [true, true, true, false], [true, true, true, false], [true, true, false, false], [true, true, true, false],
  [true, true, false, false], [true, true, false, false], [true, false, false, false], [true, true, true, true],
];
const ROLE_COLS = ['Owner', 'Admin', 'Member', 'Guest'];
const SESSION_TIMEOUTS = ['After 15 minutes', 'After 1 hour', 'After 8 hours', 'After 7 days', 'After 30 days', 'Never'];
const ID_PROVIDERS = ['Okta', 'Google Workspace', 'Microsoft Entra ID', 'OneLogin', 'Other'];
const INITIAL_SESSIONS = [
  { id: 'chrome', name: 'Chrome on macOS', detail: 'San Francisco, US · Active now', current: true },
  { id: 'iphone', name: 'Accordee for iPhone', detail: 'San Francisco, US · Today, 8:12 AM', current: false },
  { id: 'ipad', name: 'Safari on iPad', detail: 'Oakland, US · Oct 24', current: false },
  { id: 'edge', name: 'Edge on Windows', detail: 'Ho Chi Minh City, VN · Oct 19', current: false },
];

export function SecurityView({ onNavigate }: { onNavigate: (section: string) => void }) {
  const ui = useAppUI();
  const [twoFactor, setTwoFactor] = useState(false);
  const [sessionTimeout, setSessionTimeout] = useState('After 7 days');
  const [sso, setSso] = useState(false);
  const [scim, setScim] = useState(false);
  const [provider, setProvider] = useState(ID_PROVIDERS[0]);
  const [ssoUrl, setSsoUrl] = useState('');
  const [domains, setDomains] = useState(['locally.inc']);
  const [domainDraft, setDomainDraft] = useState('');
  const [domainOnly, setDomainOnly] = useState(false);
  const [perms, setPerms] = useState<boolean[][]>(DEFAULT_PERMS);
  const [sessions, setSessions] = useState(INITIAL_SESSIONS);

  const addDomain = () => {
    const d = domainDraft.trim().toLowerCase().replace(/^@/, '');
    if (!d.includes('.')) { ui.toast('Enter a domain like company.com'); return; }
    if (domains.includes(d)) { ui.toast(`${d} is already allowed`); return; }
    setDomains(prev => [...prev, d]);
    setDomainDraft('');
    ui.toast(`${d} can now join with a link`);
  };

  return (
    <>
      <SettingTitle title="Security & permissions" />
      <SettingsSection title="Authentication">
        <SettingsPanel>
          <SettingsRow label="Require two-factor authentication" desc="Everyone must set up an authenticator app before their next sign-in.">
            <Switch on={twoFactor} onToggle={() => { setTwoFactor(v => !v); ui.toast(`Two-factor authentication ${twoFactor ? 'no longer required' : 'required'}`); }} label="Require two-factor authentication" />
          </SettingsRow>
          <SettingsRow label="Sign people out after" desc="Of inactivity, on every device.">
            <NativeSelect ariaLabel="Sign people out after" className="w-full" value={sessionTimeout} onChange={v => { setSessionTimeout(v); ui.toast(`Sessions end ${v.toLowerCase()} of inactivity`); }} options={SESSION_TIMEOUTS} />
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>

      <SettingsSection
        title={
          <span className="flex items-center gap-2">
            Single sign-on
            <span className="inline-flex h-5 items-center gap-1 rounded-full bg-[#f4f3ff] px-2 text-[11px] font-medium text-[#6941c6] dark:bg-violet-500/10 dark:text-violet-400"><Lock className="size-3" /> Enterprise</span>
          </span>
        }
        action={<BorderBtn onClick={() => onNavigate('Plans')}>See plans</BorderBtn>}
      >
        <SettingsPanel>
          <SettingsRow label="SAML single sign-on" desc="Sign in with Okta, Google Workspace or Microsoft Entra ID.">
            <Switch on={sso} onToggle={() => { setSso(v => !v); ui.toast(`SAML single sign-on ${sso ? 'off' : 'on'}`); }} label="SAML single sign-on" />
          </SettingsRow>
          {sso && (
            <div className="bg-panelBg/40 px-5 py-4">
              <div className="grid grid-cols-[150px_1fr] items-center gap-3">
                <span className="text-caption text-textSecondary">Identity provider</span>
                <NativeSelect small ariaLabel="Identity provider" className="w-full" value={provider} onChange={setProvider} options={ID_PROVIDERS} />
                <span className="text-caption text-textSecondary">Sign-in URL</span>
                <TextInput ariaLabel="Sign-in URL" value={ssoUrl} onChange={setSsoUrl} placeholder={`https://${provider.toLowerCase().replace(/\s+/g, '')}.example.com/sso/saml`} />
              </div>
              <div className="mt-3 flex justify-end">
                <PrimaryBtn onClick={() => ui.toast(ssoUrl.trim() ? `SAML saved for ${provider}` : 'Add your sign-in URL to finish')}><Check className="size-3.5" /> Save SAML</PrimaryBtn>
              </div>
            </div>
          )}
          <SettingsRow label="SCIM provisioning" desc="Add and remove people automatically from your identity provider.">
            <Switch on={scim} onToggle={() => { setScim(v => !v); ui.toast(`SCIM provisioning ${scim ? 'off' : 'on'}`); }} label="SCIM provisioning" />
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>

      <SettingsSection title="Who can join">
        <SettingsPanel>
          <SettingsBlock label="Allowed email domains" desc="People with these addresses can join with a link.">
            <div className="flex min-h-control-lg flex-wrap items-center gap-1.5 rounded-md border border-border bg-appBg px-2 py-1 focus-within:border-textMuted/50">
              {domains.map(d => (
                <span key={d} className="inline-flex h-6 items-center gap-1 rounded-md border border-border bg-panelBg pl-2 pr-0.5 text-caption text-textPrimary">
                  {d}
                  <button type="button" aria-label={`Remove ${d}`} onClick={() => { setDomains(prev => prev.filter(x => x !== d)); ui.toast(`${d} removed`); }} className="flex size-5 items-center justify-center rounded hover:bg-kbdBg">
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              <input value={domainDraft} onChange={e => setDomainDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addDomain(); }} placeholder="Add a domain, e.g. company.com" aria-label="Add a domain" className="h-6 min-w-[180px] flex-1 bg-transparent text-label text-textPrimary outline-none placeholder:text-textMuted" />
            </div>
          </SettingsBlock>
          <SettingsRow label="Only invite people from these domains" desc="Guests from other companies need an admin to add them.">
            <Switch on={domainOnly} onToggle={() => { setDomainOnly(v => !v); ui.toast(`Domain-only invites ${domainOnly ? 'off' : 'on'}`); }} label="Only invite people from these domains" />
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>

      <SettingsSection title="Role permissions" desc="Owners can always do everything.">
        <div className="overflow-x-auto rounded-panel border border-border">
          <table className="w-full min-w-[560px] border-collapse text-label">
            <thead>
              <tr className="bg-panelBg/60 text-caption font-medium text-textMuted">
                <th className="px-5 py-2.5 text-left">Permission</th>
                {ROLE_COLS.map(r => <th key={r} className="w-[76px] px-2 py-2.5 text-center font-medium">{r}</th>)}
              </tr>
            </thead>
            <tbody>
              {PERMISSIONS.map((p, pi) => (
                <tr key={p} className="border-t border-border hover:bg-panelBg/40">
                  <td className="px-5 py-1.5 text-textPrimary">{p}</td>
                  {ROLE_COLS.map((r, ci) => (
                    <td key={r} className="px-2 py-1.5 text-center">
                      <input
                        type="checkbox"
                        className="crm-check"
                        aria-label={`${r}: ${p}`}
                        checked={ci === 0 || perms[pi][ci]}
                        disabled={ci === 0}
                        onChange={() => setPerms(prev => prev.map((row, i) => (i === pi ? row.map((v, j) => (j === ci ? !v : v)) : row)))}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SettingsSection>

      <SettingsSection title="Active sessions" desc="Devices signed in to your account.">
        <SettingsPanel>
          {sessions.map(s => (
            <div key={s.id} className="flex items-center gap-3 px-5 py-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-panelBg text-textMuted">
                {s.id === 'iphone' ? <Smartphone className="size-4" /> : <Monitor className="size-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-label font-medium text-textPrimary">{s.name}{s.current && <Pill tone="green" dot>This device</Pill>}</div>
                <div className="text-caption text-textMuted">{s.detail}</div>
              </div>
              {!s.current && (
                <BorderBtn onClick={() => { setSessions(prev => prev.filter(x => x.id !== s.id)); ui.toast(`Signed out of ${s.name}`); }}>Sign out</BorderBtn>
              )}
            </div>
          ))}
        </SettingsPanel>
      </SettingsSection>
    </>
  );
}

/* ---------------- Audit Log ---------------- */
type AuditCat = 'People' | 'Settings' | 'Billing' | 'Security' | 'Records' | 'Apps';
const AUDIT_CATS: AuditCat[] = ['People', 'Settings', 'Billing', 'Security', 'Records', 'Apps'];
interface AuditEvent { id: string; day: string; who: string; action: string; detail: string; cat: AuditCat; ip: string; time: string }
const AUDIT_EVENTS: AuditEvent[] = [
  { id: 'a1', day: 'Today', who: 'Jane Moore', action: 'exported customers to CSV', detail: '52 customers', cat: 'Records', ip: '73.162.4.18', time: '3:02 PM' },
  { id: 'a2', day: 'Today', who: 'Workflow', action: 'ran Renewal reminders', detail: '8 contracts', cat: 'Records', ip: '—', time: '9:00 AM' },
  { id: 'a3', day: 'Yesterday', who: 'Veronica Han', action: 'connected Slack', detail: '#renewals', cat: 'Apps', ip: '73.162.4.22', time: '5:44 PM' },
  { id: 'a4', day: 'Yesterday', who: 'John Harry', action: 'signed contract CT-1005', detail: '', cat: 'Records', ip: '98.42.11.7', time: '11:10 AM' },
  { id: 'a5', day: 'Sunday, Oct 25', who: 'Jane Moore', action: 'invited marco@locally.inc', detail: '', cat: 'People', ip: '73.162.4.18', time: '9:30 AM' },
  { id: 'a6', day: 'Saturday, Oct 24', who: 'Jane Moore', action: 'changed role', detail: 'Veronica Han → Admin', cat: 'People', ip: '73.162.4.18', time: '2:20 PM' },
  { id: 'a7', day: 'Thursday, Oct 22', who: 'Jane Moore', action: 'turned on two-factor', detail: 'Own account', cat: 'Security', ip: '73.162.4.18', time: '8:55 AM' },
  { id: 'a8', day: 'Sunday, Oct 18', who: 'James Karen Baker', action: 'updated billing email', detail: 'billing@locally.inc', cat: 'Billing', ip: '24.5.88.140', time: '4:00 PM' },
  { id: 'a9', day: 'Thursday, Oct 15', who: 'Lily Sinh Katty', action: 'deleted task', detail: 'Send Q3 usage report', cat: 'Records', ip: '67.180.2.9', time: '10:31 AM' },
  { id: 'a10', day: 'Friday, Oct 9', who: 'Jane Moore', action: 'changed payment terms', detail: 'Net 15 → Net 30', cat: 'Settings', ip: '73.162.4.18', time: '12:12 PM' },
  { id: 'a11', day: 'Friday, Oct 2', who: 'Jane Moore', action: 'renewed plan', detail: 'Pro · yearly', cat: 'Billing', ip: '73.162.4.18', time: '9:00 AM' },
  { id: 'a12', day: 'Thursday, Oct 1', who: 'Veronica Han', action: 'signed in from a new device', detail: 'Edge on Windows', cat: 'Security', ip: '113.161.4.28', time: '8:00 AM' },
];

export function AuditLogView() {
  const ui = useAppUI();
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState('');

  const filtered = AUDIT_EVENTS.filter(e => {
    if (tab > 0 && e.cat !== AUDIT_CATS[tab - 1]) return false;
    if (q && !`${e.who} ${e.action} ${e.detail} ${e.cat} ${e.day} ${e.ip}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });
  const days: { day: string; events: AuditEvent[] }[] = [];
  filtered.forEach(e => {
    const last = days[days.length - 1];
    if (last && last.day === e.day) last.events.push(e);
    else days.push({ day: e.day, events: [e] });
  });

  const exportLog = () => {
    downloadCsv('audit-log', ['Day', 'Time', 'Actor', 'Event', 'Detail', 'Category', 'IP'], filtered.map(e => [e.day, e.time, e.who, e.action, e.detail, e.cat, e.ip]));
    ui.toast(`Exported ${filtered.length} event${filtered.length === 1 ? '' : 's'}`);
  };

  return (
    <>
      <SettingTitle title="Audit log" desc="Every change to people, settings, billing, security and records. Kept for 90 days on Pro." />
      <div className="mt-6 flex items-center justify-between gap-3">
        <SegTabs
          tabs={[{ label: 'All', count: AUDIT_EVENTS.length }, ...AUDIT_CATS.map(c => ({ label: c, count: AUDIT_EVENTS.filter(e => e.cat === c).length }))]}
          active={tab}
          onChange={setTab}
        />
      </div>
      <div className="mt-3 flex items-center gap-2">
        <SearchInput value={q} onChange={setQ} placeholder="Search events" />
        <div className="flex-1" />
        <BorderBtn onClick={exportLog}><Download className="size-3.5" /> Export</BorderBtn>
      </div>

      <div className="mt-4">
        {days.length === 0 && <div className="rounded-panel border border-border px-5 py-10 text-center text-label text-textMuted">No events match “{q}”</div>}
        {days.map(d => (
          <div key={d.day} className="mb-5 last:mb-0">
            <div className="flex items-center justify-between px-1 text-caption">
              <span className="text-textSecondary">{d.day}</span>
              <span className="text-textMuted">{d.events.length}</span>
            </div>
            <div className="mt-2 divide-y divide-border overflow-hidden rounded-panel border border-border">
              {d.events.map(e => (
                <div key={e.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-panelBg text-tiny font-medium text-textSecondary">
                    {e.who.split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-label text-textSecondary">
                      <span className="font-medium text-textPrimary">{e.who}</span> {e.action}{e.detail ? ` ${e.detail}` : ''}
                    </div>
                    <div className="truncate text-caption text-textMuted">{e.cat} · IP {e.ip}</div>
                  </div>
                  <span className="shrink-0 text-caption tabular-nums text-textMuted">{e.time}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------------- Trash ---------------- */
interface TrashItem { id: string; title: string; kind: string; by: string; on: string; left: number }
const INITIAL_TRASH: TrashItem[] = [
  { id: 't1', title: 'Send Q3 usage report', kind: 'Task', by: 'Lily Sinh Katty', on: 'Oct 15', left: 19 },
  { id: 't2', title: 'CT-1071 · Pilot extension (draft)', kind: 'Contract', by: 'John Harry', on: 'Oct 12', left: 16 },
  { id: 't3', title: 'Call notes – Fjord Robotics pricing', kind: 'Note', by: 'Veronica Han', on: 'Oct 8', left: 12 },
  { id: 't4', title: 'Old renewal nudge (v1)', kind: 'Workflow', by: 'Jane Moore', on: 'Oct 3', left: 7 },
  { id: 't5', title: 'Test Company Ltd', kind: 'Customer', by: 'Jane Moore', on: 'Sep 30', left: 4 },
];

export function TrashView() {
  const ui = useAppUI();
  const [items, setItems] = useState<TrashItem[]>(INITIAL_TRASH);
  const [keepFor, setKeepFor] = useState('30 days');
  const [confirm, setConfirm] = useState<{ kind: 'empty' | 'delete'; item?: TrashItem } | null>(null);

  const restore = (it: TrashItem) => {
    setItems(prev => prev.filter(x => x.id !== it.id));
    ui.toast(`Restored “${it.title}”`);
  };

  return (
    <>
      <SettingTitle title="Trash" desc="Deleted customers, contracts, tasks, notes and workflows wait here before they’re gone for good." />
      <SettingsSection title="Settings">
        <SettingsPanel>
          <SettingsRow label="Delete items forever after">
            <NativeSelect ariaLabel="Delete items forever after" className="w-full" value={keepFor} onChange={v => { setKeepFor(v); ui.toast(`Items are deleted after ${v}`); }} options={['14 days', '30 days', '60 days', '90 days']} />
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>

      <SettingsSection
        title={`In trash · ${items.length}`}
        action={
          <button type="button" disabled={items.length === 0} onClick={() => setConfirm({ kind: 'empty' })} className={DANGER_BTN}>
            <Trash2 className="size-3.5" /> Empty trash
          </button>
        }
      >
        {items.length === 0 ? (
          <div className="rounded-panel border border-border px-5 py-12 text-center">
            <div className="text-label font-medium text-textPrimary">Trash is empty</div>
            <div className="mt-1 text-caption text-textMuted">Deleted records wait here for {keepFor} before they’re removed.</div>
          </div>
        ) : (
          <SettingsPanel>
            {items.map(it => (
              <div key={it.id} className="flex items-center gap-4 px-5 py-3.5">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-label font-medium text-textPrimary">{it.title}</div>
                  <div className="mt-0.5 truncate text-caption text-textMuted">
                    {it.kind} · deleted by {it.by} on {it.on} · {it.left} days left
                  </div>
                </div>
                <BorderBtn onClick={() => restore(it)}><RotateCcw className="size-3.5" /> Restore</BorderBtn>
                <IconBtn onClick={() => setConfirm({ kind: 'delete', item: it })} label="Delete forever"><Trash2 className="size-4" /></IconBtn>
              </div>
            ))}
          </SettingsPanel>
        )}
      </SettingsSection>

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm?.kind === 'empty' ? 'Empty trash?' : 'Delete this forever?'}
        description={confirm?.kind === 'empty'
          ? `All ${items.length} item${items.length === 1 ? '' : 's'} in the trash are deleted for good. This can’t be undone.`
          : `“${confirm?.item?.title ?? ''}” is deleted for good. This can’t be undone.`}
        confirmLabel={confirm?.kind === 'empty' ? 'Empty trash' : 'Delete forever'}
        destructive
        onConfirm={() => {
          if (!confirm) return;
          if (confirm.kind === 'empty') { setItems([]); ui.toast('Trash emptied'); }
          else { setItems(prev => prev.filter(x => x.id !== confirm.item!.id)); ui.toast(`Deleted “${confirm.item!.title}” forever`); }
        }}
      />
    </>
  );
}

/* ---------------- Sidebar ---------------- */
const ICON_BTN_NAV = 'flex h-control w-full items-center gap-2 rounded-md px-2 text-left';

function PreviewRow({ item, showHints, showCounts, onOpen }: { item: NavItemDef; showHints: boolean; showCounts: boolean; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className={`${ICON_BTN_NAV} hover:bg-panelBg`}>
      <span className="text-textMuted">{item.icon}</span>
      <span className="grow truncate text-label leading-5 text-textSecondary">{item.label}</span>
      {showHints && item.kbd && (
        <span className="flex shrink-0 items-center gap-0.5">{item.kbd.map((k, i) => <Kbd key={i}>{k}</Kbd>)}</span>
      )}
      {showCounts && item.badge !== undefined && <CountBadge n={item.badge} />}
    </button>
  );
}

export function SidebarView() {
  const ui = useAppUI();
  const [showCounts, setShowCounts] = useState(true);
  const [showHints, setShowHints] = useState(true);
  const groups: { title: string; desc: string; items: NavItemDef[] }[] = [
    { title: 'Top', desc: 'Sits under Agents, with no header.', items: TOP_NAV },
    { title: 'Your Space', desc: 'Shown under its own header.', items: SPACE_NAV },
    { title: 'Company', desc: 'Shown under its own header.', items: COMPANY_NAV },
    { title: 'Finance', desc: 'Shown under its own header.', items: FINANCE_NAV },
  ];
  const all = groups.flatMap(g => g.items);
  const hiddenCount = all.filter(i => ui.sidebarHidden.has(i.id)).length;
  const openItem = (item: NavItemDef) => {
    if (item.action === 'themes') ui.openThemes();
    else if (item.route) ui.navigate(item.route);
  };

  return (
    <>
      <SettingTitle
        title="Sidebar"
        desc="Choose what the app sidebar shows. Hidden pages stay reachable from ⌘K."
        right={<BorderBtn onClick={ui.resetSidebarItems}><RotateCcw className="size-3.5" /> Reset</BorderBtn>}
      />
      <div className="mt-7 grid grid-cols-[minmax(0,1fr)_208px] items-start gap-6">
        <div className="min-w-0">
          {groups.map(g => (
            <div key={g.title} className="mb-6 last:mb-0">
              <div className="text-label font-medium text-textPrimary">{g.title}</div>
              <div className="mt-0.5 text-caption text-textMuted">{g.desc}</div>
              <div className="mt-3 divide-y divide-border overflow-hidden rounded-panel border border-border">
                {g.items.map(it => {
                  const visible = !ui.sidebarHidden.has(it.id);
                  return (
                    <div key={it.id} className="flex h-10 items-center gap-3 px-4">
                      <span className="flex shrink-0 items-center [&>svg]:size-4">{it.icon}</span>
                      <button type="button" onClick={() => openItem(it)} disabled={!it.route && !it.action}
                        className="min-w-0 flex-1 truncate text-left text-label text-textPrimary hover:underline disabled:pointer-events-none disabled:no-underline">
                        {it.label}
                      </button>
                      <Switch on={visible} onToggle={() => ui.toggleSidebarItem(it.id)} label={`Show ${it.label} in the sidebar`} />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          <SettingsSection title="Display" desc="Preview options for the counts and shortcut hints.">
            <SettingsPanel>
              <SettingsRow label="Show counts" desc="Unread, due and waiting numbers next to Inbox, Messages, Tasks, Leads and Invoices.">
                <Switch on={showCounts} onToggle={() => setShowCounts(v => !v)} label="Show counts" />
              </SettingsRow>
              <SettingsRow label="Shortcut hints" desc="Show ⌘K and ⌘Y next to Search and Agents.">
                <Switch on={showHints} onToggle={() => setShowHints(v => !v)} label="Shortcut hints" />
              </SettingsRow>
            </SettingsPanel>
          </SettingsSection>
        </div>

        {/* live mini sidebar preview */}
        <div className="sticky top-0">
          <div className="text-label font-medium text-textPrimary">Preview</div>
          <div className="mt-3 rounded-panel border border-border bg-sidebarBg p-2">
            <div className="flex h-control items-center gap-2 rounded-md border border-border bg-appBg px-2 text-textMuted">
              <Search className="size-3.5" strokeWidth={1.8} />
              <span className="grow truncate text-label">Search</span>
              {showHints && <span className="flex shrink-0 items-center gap-0.5"><Kbd>⌘</Kbd><Kbd>K</Kbd></span>}
            </div>
            <nav className="mt-2 flex flex-col gap-0.5">
              {TOP_NAV.filter(i => !ui.sidebarHidden.has(i.id)).map(it => (
                <PreviewRow key={it.id} item={it} showHints={showHints} showCounts={showCounts} onOpen={() => openItem(it)} />
              ))}
            </nav>
            {groups.slice(1).map(g => {
              const items = g.items.filter(i => !ui.sidebarHidden.has(i.id));
              if (items.length === 0) return null;
              return (
                <div key={g.title} className="mt-3">
                  <div className="px-2 text-caption text-textMuted">{g.title}</div>
                  <div className="mt-1 flex flex-col gap-0.5">
                    {items.map(it => <PreviewRow key={it.id} item={it} showHints={showHints} showCounts={showCounts} onOpen={() => openItem(it)} />)}
                  </div>
                </div>
              );
            })}
            {hiddenCount === all.length && <div className="mt-3 px-2 text-caption text-textMuted">Every page is hidden.</div>}
            <div className="my-2 h-px bg-border" />
            <div className={`${ICON_BTN_NAV} bg-sidebarActive`}>
              <span className="text-textPrimary"><SettingsIcon className="size-4" strokeWidth={1.8} /></span>
              <span className="grow truncate text-label font-medium text-textPrimary">Settings</span>
            </div>
          </div>
          <div className="mt-2 px-1 text-caption text-textMuted">{all.length - hiddenCount} of {all.length} pages shown</div>
        </div>
      </div>
    </>
  );
}

/* ---------------- AI Agents ---------------- */
const MODELS = ['Auto', 'Fast', 'Balanced', 'Deep reasoning'];
const TONES = ['friendly', 'concise', 'formal'];
const DATA_SOURCES = ['Customers & people', 'Contracts & tasks', 'Balances & transactions', 'Messages & notes'];
const AGENT_ROLE: Record<AgentId, string> = {
  rune: 'CRM assistant', aether: 'Research & market intel', syntax: 'Data & reporting', theo: 'Finance & billing', clara: 'Customer success',
};
interface AgentConfig { on: boolean; model: string; tone: string; instructions: string; sources: boolean[] }
const BUILTIN_CONFIG: Record<AgentId, AgentConfig> = {
  rune: { on: true, model: 'Auto', tone: 'friendly', instructions: 'Answer from the records first. Keep emails short and end with one question.', sources: [true, true, true, true] },
  aether: { on: true, model: 'Deep reasoning', tone: 'formal', instructions: 'Cite sources for market facts.', sources: [true, false, false, false] },
  syntax: { on: true, model: 'Balanced', tone: 'concise', instructions: 'Show numbers in tables; round to the nearest dollar.', sources: [true, true, true, false] },
  theo: { on: true, model: 'Balanced', tone: 'concise', instructions: 'Never promise payment-plan changes without a human.', sources: [true, true, false, false] },
  clara: { on: true, model: 'Fast', tone: 'friendly', instructions: 'Flag at-risk accounts with a reason.', sources: [true, false, true, true] },
};
const CUSTOM_CONFIG: AgentConfig = { on: true, model: 'Auto', tone: 'friendly', instructions: '', sources: [true, true, true, true] };

export function AgentsView() {
  const ui = useAppUI();
  const [configs, setConfigs] = useState<Record<string, AgentConfig>>(BUILTIN_CONFIG);
  const [openId, setOpenId] = useState<string | null>(null);
  const [keepFor, setKeepFor] = useState('90 days');
  const [confirmClear, setConfirmClear] = useState(false);

  const agents: { id: string; name: string; role: string; custom?: boolean; model?: string; tone?: string }[] = [
    ...AGENTS.map(a => ({ id: a.id as string, name: a.name, role: AGENT_ROLE[a.id] })),
    ...ui.customAgents.map(a => ({ id: a.id, name: a.name, role: a.role, custom: true, model: a.model, tone: a.tone })),
  ];
  const fallback = (a: { model?: string; tone?: string }) => ({ ...CUSTOM_CONFIG, model: a.model ?? 'Auto', tone: (a.tone ?? 'Friendly').toLowerCase() });
  const patch = (id: string, p: Partial<AgentConfig>) => setConfigs(prev => {
    const current = agents.find(x => x.id === id);
    return { ...prev, [id]: { ...(prev[id] ?? (current ? fallback(current) : CUSTOM_CONFIG)), ...p } };
  });

  return (
    <>
      <SettingTitle
        title="AI agents"
        desc="Agents answer from your records. Switch one off and it leaves the Agents page; Rune is the default and stays on."
        right={<PrimaryBtn onClick={ui.openAddAgent}><Plus className="size-3.5" /> Add Agent</PrimaryBtn>}
      />
      <div className="mt-6 overflow-hidden rounded-panel border border-border">
        {agents.map((a, idx) => {
          const cfg = configs[a.id] ?? fallback(a);
          const isRune = a.id === 'rune';
          const open = openId === a.id;
          const petalId = (AGENTS.find(g => g.id === a.id)?.id ?? 'rune') as AgentId;
          return (
            <div key={a.id} className={idx > 0 ? 'border-t border-border' : ''}>
              <div className="flex items-center gap-3 px-4 py-3">
                <button type="button" onClick={() => setOpenId(open ? null : a.id)} aria-expanded={open} aria-label={`${open ? 'Collapse' : 'Expand'} ${a.name}`}
                  className="flex size-7 shrink-0 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary">
                  <ChevronRight className={`size-4 transition-transform duration-200 ${open ? 'rotate-90' : ''}`} />
                </button>
                <Petal agent={petalId} size={18} />
                <button type="button" onClick={() => setOpenId(open ? null : a.id)} className="min-w-0 flex-1 text-left">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-label font-medium text-textPrimary">{a.name}</span>
                    {isRune && <Pill tone="grey">Default</Pill>}
                    {a.custom && <Pill tone="violet">Custom</Pill>}
                  </div>
                  <div className="truncate text-caption text-textMuted">
                    {a.role} · {cfg.model} · {cfg.sources.filter(Boolean).length} data source{cfg.sources.filter(Boolean).length === 1 ? '' : 's'}
                  </div>
                </button>
                <Switch on={cfg.on} onToggle={() => {
                  if (isRune) { ui.toast('Rune is the default agent and stays on'); return; }
                  patch(a.id, { on: !cfg.on });
                  ui.toast(`${a.name} ${cfg.on ? 'removed from the Agents page' : 'added to the Agents page'}`);
                }} label={isRune ? 'Rune is always on' : `${a.name} on the Agents page`} />
              </div>
              {open && (
                <div className="border-t border-border bg-panelBg/30 px-4 py-4">
                  <div className="grid grid-cols-[132px_minmax(0,1fr)] items-center gap-x-4 gap-y-3">
                    <span className="text-caption text-textSecondary">Model</span>
                    <NativeSelect small ariaLabel={`${a.name} model`} className="w-[220px]" value={cfg.model} onChange={v => { patch(a.id, { model: v }); ui.toast(`${a.name} uses ${v}`); }} options={MODELS} />
                    <span className="text-caption text-textSecondary">Tone</span>
                    <div className="flex items-center gap-1.5">
                      {TONES.map(t => (
                        <button key={t} type="button" aria-pressed={cfg.tone === t} onClick={() => { patch(a.id, { tone: t }); ui.toast(`${a.name} writes in a ${t} tone`); }}
                          className={`h-6 rounded-full border px-2.5 text-caption capitalize transition-colors duration-150 ${cfg.tone === t ? 'border-brand bg-brand font-medium text-brandFg' : 'border-border bg-appBg text-textSecondary hover:text-textPrimary'}`}>
                          {t}
                        </button>
                      ))}
                    </div>
                    <span className="self-start text-caption text-textSecondary">Instructions</span>
                    <textarea value={cfg.instructions} onChange={e => patch(a.id, { instructions: e.target.value })} rows={2} aria-label={`${a.name} instructions`}
                      placeholder="How this agent writes and what it should always or never do."
                      className="w-full resize-none rounded-md border border-border bg-appBg p-2.5 text-label leading-5 text-textPrimary outline-none placeholder:text-textMuted focus:border-textMuted/50" />
                    <span className="text-caption text-textSecondary">Can read</span>
                    <div className="flex flex-wrap gap-x-5 gap-y-2">
                      {DATA_SOURCES.map((s, i) => (
                        <label key={s} className="flex cursor-pointer items-center gap-2 text-label text-textPrimary">
                          <input type="checkbox" className="crm-check" checked={cfg.sources[i]} onChange={() => patch(a.id, { sources: cfg.sources.map((v, j) => (j === i ? !v : v)) })} />
                          {s}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <SettingsSection title="Memory" desc="Saved conversations on the Memory page.">
        <SettingsPanel>
          <SettingsRow label="Keep conversations for">
            <NativeSelect ariaLabel="Keep conversations for" className="w-full" value={keepFor} onChange={v => { setKeepFor(v); ui.toast(`Conversations are kept for ${v.toLowerCase()}`); }} options={['30 days', '90 days', '1 year', 'Forever']} />
          </SettingsRow>
          <SettingsRow label="Clear conversation history" desc="Deletes saved conversations for everyone in the workspace.">
            <button type="button" onClick={() => setConfirmClear(true)} className={DANGER_BTN}><Trash2 className="size-3.5" /> Clear history</button>
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear conversation history?"
        description="Every saved conversation on the Memory page is deleted for the whole workspace. This can’t be undone."
        confirmLabel="Clear history"
        destructive
        onConfirm={() => ui.toast('Conversation history cleared')}
      />
    </>
  );
}

/* ---------------- API ---------------- */
type Access = 'Read only' | 'Read and write';
interface ApiKey { id: string; name: string; access: Access; key: string; created: string; lastUsed: string }
interface Webhook { id: string; url: string; events: string[]; on: boolean }
const API_EVENTS = ['contract.signed', 'payment.received', 'invoice.overdue', 'lead.created', 'ticket.created'];
const INITIAL_KEYS: ApiKey[] = [
  { id: 'k2', name: 'Data warehouse sync', access: 'Read only', key: 'acc_live_4f2a', created: 'Aug 14, 2026', lastUsed: 'Oct 27, 2026' },
  { id: 'k3', name: 'Website signup form', access: 'Read and write', key: 'acc_live_9c1e', created: 'May 2, 2026', lastUsed: 'Oct 25, 2026' },
];
const INITIAL_WEBHOOKS: Webhook[] = [{ id: 'w1', url: 'https://hooks.locally.inc/accordion', events: ['contract.signed', 'payment.received'], on: true }];
const randomKey = () => 'ac_live_' + Array.from({ length: 14 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
const CURL = 'curl https://api.accordee.app/v1/customers \\\n  -H "Authorization: Bearer ac_live_…"';

export function ApiView() {
  const ui = useAppUI();
  const [primaryKey, setPrimaryKey] = useState('ac_live_9f8a7c31d2e4b6a8');
  const [reveal, setReveal] = useState(false);
  const [keys, setKeys] = useState<ApiKey[]>(INITIAL_KEYS);
  const [webhooks, setWebhooks] = useState<Webhook[]>(INITIAL_WEBHOOKS);
  const [creating, setCreating] = useState<'key' | 'webhook' | null>(null);
  const [keyName, setKeyName] = useState('');
  const [keyAccess, setKeyAccess] = useState<Access>('Read only');
  const [hookUrl, setHookUrl] = useState('');
  const [hookEvents, setHookEvents] = useState<string[]>(['contract.signed']);
  const [revoking, setRevoking] = useState<ApiKey | null>(null);
  const [regenerating, setRegenerating] = useState(false);

  const copyKey = (key: string) => copyText(key).then(ok => ui.toast(ok ? 'API key copied' : 'Copy failed'));

  return (
    <>
      <SettingTitle title="API" desc="Read and write customers, contracts, invoices and tasks from your own code. Keys act on behalf of the workspace." />
      <SettingsSection
        title="API keys"
        desc="Each key works with the access you choose."
        action={<PrimaryBtn onClick={() => { setKeyName(''); setKeyAccess('Read only'); setCreating('key'); }}><Plus className="size-3.5" /> Create key</PrimaryBtn>}
      >
        <div className="rounded-panel border border-border p-4">
          <div className="flex items-center gap-2">
            <span className="text-label font-medium text-textPrimary">Workspace key</span>
            <Pill tone="blue">Read and write</Pill>
          </div>
          <div className="mt-0.5 text-caption text-textMuted">Used by Rune, workflows and the Accordee CLI. Treat it like a password.</div>
          <div className="mt-3 flex items-center gap-2">
            <div className="flex h-control-lg min-w-0 flex-1 items-center gap-1 rounded-md border border-border bg-appBg pl-3">
              <KeyRound className="size-3.5 shrink-0 text-textMuted" />
              <span className="min-w-0 flex-1 truncate font-mono text-label text-textPrimary">{reveal ? primaryKey : `${primaryKey.slice(0, 11)}${'•'.repeat(12)}`}</span>
              <IconBtn onClick={() => setReveal(v => !v)} label={reveal ? 'Hide key' : 'Show key'}>{reveal ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</IconBtn>
              <IconBtn onClick={() => copyKey(primaryKey)} label="Copy key"><Copy className="size-4" /></IconBtn>
            </div>
            <BorderBtn onClick={() => setRegenerating(true)}><RefreshCw className="size-3.5" /> Generate new key</BorderBtn>
          </div>
        </div>
        {keys.length > 0 && (
          <div className="mt-3 divide-y divide-border overflow-hidden rounded-panel border border-border">
            {keys.map(k => (
              <div key={k.id} className="flex items-center gap-3 px-4 py-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-panelBg text-textMuted"><KeyRound className="size-4" /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-label font-medium text-textPrimary">{k.name}</span>
                    <Pill tone="grey">{k.access}</Pill>
                  </div>
                  <div className="truncate font-mono text-caption text-textMuted">{k.key}•••• · created {k.created} · last used {k.lastUsed}</div>
                </div>
                <BorderBtn onClick={() => setRevoking(k)}>Revoke</BorderBtn>
              </div>
            ))}
          </div>
        )}
      </SettingsSection>

      <SettingsSection
        title="Webhooks"
        desc="We POST JSON to your URL when these things happen."
        action={<BorderBtn onClick={() => { setHookUrl(''); setHookEvents(['contract.signed']); setCreating('webhook'); }}>Add endpoint</BorderBtn>}
      >
        {webhooks.length === 0 ? (
          <div className="rounded-panel border border-border px-5 py-8 text-center text-label text-textMuted">No webhook endpoints yet.</div>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-panel border border-border">
            {webhooks.map(w => (
              <div key={w.id} className="flex items-center gap-3 px-4 py-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-panelBg text-textMuted"><Webhook className="size-4" /></span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-mono text-label font-medium text-textPrimary">{w.url}</div>
                  <div className="truncate text-caption text-textMuted">{w.events.join(' · ')}</div>
                </div>
                <Switch on={w.on} onToggle={() => { setWebhooks(prev => prev.map(x => (x.id === w.id ? { ...x, on: !x.on } : x))); ui.toast(`Webhook ${w.on ? 'paused' : 'active'}`); }} label={`Webhook ${w.url}`} />
                <BorderBtn onClick={() => ui.toast(`Test event sent to ${w.url}`)}>Send test</BorderBtn>
                <IconBtn onClick={() => { setWebhooks(prev => prev.filter(x => x.id !== w.id)); ui.toast('Webhook endpoint removed'); }} label="Remove endpoint"><Trash2 className="size-4" /></IconBtn>
              </div>
            ))}
          </div>
        )}
      </SettingsSection>

      <SettingsSection title="Quick start">
        <div className="rounded-panel border border-border p-4">
          <div className="flex items-center justify-between">
            <span className="text-label text-textSecondary">List your customers</span>
            <GhostBtn onClick={() => copyText(CURL.replace('\\\n', '')).then(ok => ui.toast(ok ? 'Command copied' : 'Copy failed'))}><Copy className="size-3.5" /> Copy</GhostBtn>
          </div>
          <pre className="mt-2 overflow-x-auto rounded-md bg-panelBg p-3 font-mono text-caption leading-5 text-textPrimary">{CURL}</pre>
        </div>
      </SettingsSection>

      {/* create key */}
      <ModalOverlay open={creating === 'key'} onClose={() => setCreating(null)} cardClassName="w-[420px] max-w-[94vw] rounded-2xl border border-border bg-appBg p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-title font-medium text-textPrimary">Create API key</h2>
          <IconBtn onClick={() => setCreating(null)} label="Close"><X className="size-4" /></IconBtn>
        </div>
        <div className="mt-5 space-y-4">
          <FormField label="Name">
            <input value={keyName} onChange={e => setKeyName(e.target.value)} placeholder="e.g. Data warehouse sync" className={INPUT_CLS} />
          </FormField>
          <FormField label="Access">
            <NativeSelect ariaLabel="Access" className="w-full" value={keyAccess} onChange={v => setKeyAccess(v as Access)} options={['Read only', 'Read and write']} />
          </FormField>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => setCreating(null)} className={OK_BTN}>Cancel</button>
          <button type="button" disabled={!keyName.trim()} onClick={() => {
            const key: ApiKey = { id: `k-${Date.now().toString(36)}`, name: keyName.trim(), access: keyAccess, key: randomKey().slice(0, 13), created: 'Just now', lastUsed: 'Never' };
            setKeys(prev => [key, ...prev]);
            setCreating(null);
            ui.toast(`API key created for ${key.name}`);
          }} className={`inline-flex h-control items-center rounded-md px-3.5 text-label font-medium text-brandFg transition-opacity ${keyName.trim() ? 'bg-brand hover:opacity-90' : 'cursor-not-allowed bg-sendIdle'}`}>
            Create key
          </button>
        </div>
      </ModalOverlay>

      {/* add webhook */}
      <ModalOverlay open={creating === 'webhook'} onClose={() => setCreating(null)} cardClassName="w-[440px] max-w-[94vw] rounded-2xl border border-border bg-appBg p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-title font-medium text-textPrimary">Add webhook endpoint</h2>
          <IconBtn onClick={() => setCreating(null)} label="Close"><X className="size-4" /></IconBtn>
        </div>
        <div className="mt-5 space-y-4">
          <FormField label="Endpoint URL">
            <input value={hookUrl} onChange={e => setHookUrl(e.target.value)} placeholder="https://hooks.example.com/accordee" className={INPUT_CLS} />
          </FormField>
          <div>
            <span className={FIELD_LABEL}>Send these events</span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {API_EVENTS.map(ev => (
                <label key={ev} className="flex cursor-pointer items-center gap-2 font-mono text-caption text-textPrimary">
                  <input type="checkbox" className="crm-check" checked={hookEvents.includes(ev)} onChange={() => setHookEvents(prev => (prev.includes(ev) ? prev.filter(x => x !== ev) : [...prev, ev]))} />
                  {ev}
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => setCreating(null)} className={OK_BTN}>Cancel</button>
          <button type="button" disabled={!hookUrl.trim() || hookEvents.length === 0} onClick={() => {
            setWebhooks(prev => [...prev, { id: `w-${Date.now().toString(36)}`, url: hookUrl.trim(), events: hookEvents, on: true }]);
            setCreating(null);
            ui.toast(`Webhook added: ${hookUrl.trim()}`);
          }} className={`inline-flex h-control items-center rounded-md px-3.5 text-label font-medium text-brandFg transition-opacity ${hookUrl.trim() && hookEvents.length ? 'bg-brand hover:opacity-90' : 'cursor-not-allowed bg-sendIdle'}`}>
            Add endpoint
          </button>
        </div>
      </ModalOverlay>

      <ConfirmDialog
        open={regenerating}
        onClose={() => setRegenerating(false)}
        title="Generate a new API key?"
        description="The current workspace key stops working right away. Update anything that uses it before you continue."
        confirmLabel="Generate new key"
        onConfirm={() => { setPrimaryKey(randomKey()); setReveal(true); ui.toast('New API key generated'); }}
      />
      <ConfirmDialog
        open={revoking !== null}
        onClose={() => setRevoking(null)}
        title={`Revoke “${revoking?.name ?? ''}”?`}
        description="Anything using this key gets 401 responses from now on. You can’t undo this."
        confirmLabel="Revoke key"
        destructive
        onConfirm={() => { if (revoking) setKeys(prev => prev.filter(x => x.id !== revoking.id)); ui.toast('API key revoked'); }}
      />
    </>
  );
}

/* ---------------- Email ---------------- */
const SIGNATURE_DEFAULT = 'Jane Moore\nHead of Revenue, Locally inc.\njane@locally.inc';

export function EmailView() {
  const ui = useAppUI();
  const [enabled, setEnabled] = useState(true);
  const [connected, setConnected] = useState(true);
  const [autoSync, setAutoSync] = useState(true);
  const [syncEvery, setSyncEvery] = useState('Every 5 minutes');
  const [lastSync, setLastSync] = useState('2 minutes ago');
  const [postAs, setPostAs] = useState('Threads in Messages');
  const [trackOpens, setTrackOpens] = useState(false);
  const [visibility, setVisibility] = useState('Share with team');
  const [signature, setSignature] = useState(SIGNATURE_DEFAULT);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  return (
    <>
      <SettingTitle title="Email" desc="Send and receive customer email without leaving Accordee. Replies land in Messages and on the customer’s timeline." />
      <SettingsSection title="Email integration">
        <SettingsPanel>
          <SettingsRow label="Enable email integration" desc="Send and receive email in this workspace.">
            <Switch on={enabled} onToggle={() => { setEnabled(v => !v); ui.toast(`Email integration ${enabled ? 'disabled' : 'enabled'}`); }} label="Enable email integration" />
          </SettingsRow>
          <SettingsRow label="Post email replies as">
            <NativeSelect ariaLabel="Post email replies as" className="w-full" value={postAs} onChange={v => { setPostAs(v); ui.toast(`Replies post as ${v.toLowerCase()}`); }} options={['Threads in Messages', 'Notes on the customer']} disabled={!enabled} />
          </SettingsRow>
          <SettingsRow label="Track opens" desc="See when a customer opens an email you sent.">
            <Switch on={trackOpens} onToggle={() => { setTrackOpens(v => !v); ui.toast(`Open tracking ${trackOpens ? 'off' : 'on'}`); }} label="Track opens" disabled={!enabled} />
          </SettingsRow>
          <SettingsRow label="Log any email with BCC" desc="Add this address to emails sent from other tools and they’re filed on the right customer.">
            <div className="flex w-full items-center gap-1">
              <code className="min-w-0 flex-1 truncate rounded-md bg-panelBg px-2 py-1.5 font-mono text-caption text-textSecondary">log+locally@in.accordee.app</code>
              <IconBtn onClick={() => copyText('log+locally@in.accordee.app').then(ok => ui.toast(ok ? 'Address copied' : 'Copy failed'))} label="Copy address"><Copy className="size-4" /></IconBtn>
            </div>
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>

      <SettingsSection title="Your mailbox in Emails">
        <SettingsPanel>
          {connected ? (
            <>
              <div className="flex items-center gap-3 px-5 py-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-white text-body font-bold text-[#1a73e8]">G</span>
                <div className="min-w-0 flex-1">
                  <div className="text-label font-medium text-textPrimary">Gmail · jane@locally.inc</div>
                  <div className="flex items-center gap-1.5 text-caption text-textMuted">
                    <span className="size-1.5 rounded-full bg-[#12b76a]" /> synced · {lastSync}
                  </div>
                </div>
                <BorderBtn onClick={() => { setLastSync('Just now'); ui.toast('Inbox synced'); }}>Sync now</BorderBtn>
                <GhostBtn onClick={() => setConfirmDisconnect(true)}>Disconnect</GhostBtn>
              </div>
              <SettingsRow label="Sync automatically" desc="New mail shows up in Emails without a refresh.">
                <div className="flex items-center justify-end gap-2">
                  <NativeSelect small ariaLabel="Sync frequency" className="w-[152px]" value={syncEvery} onChange={v => { setSyncEvery(v); ui.toast(`Mailbox syncs ${v.toLowerCase()}`); }} options={['Every 5 minutes', 'Every 15 minutes', 'Every hour']} disabled={!autoSync} />
                  <Switch on={autoSync} onToggle={() => { setAutoSync(v => !v); ui.toast(`Automatic sync ${autoSync ? 'off' : 'on'}`); }} label="Sync automatically" />
                </div>
              </SettingsRow>
            </>
          ) : (
            <div className="flex items-center gap-3 px-5 py-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-panelBg text-textMuted"><Mail className="size-4" /></span>
              <div className="min-w-0 flex-1">
                <div className="text-label font-medium text-textPrimary">No mailbox connected</div>
                <div className="text-caption text-textMuted">Your Gmail or Outlook, read and answered from the Emails page.</div>
              </div>
              <PrimaryBtn onClick={() => { setConnected(true); setLastSync('Just now'); ui.toast('Gmail connected · jane@locally.inc synced'); }}><Zap className="size-3.5" /> Connect Gmail</PrimaryBtn>
            </div>
          )}
          <SettingsRow label="Who can see your synced emails" desc="Teammates see emails with customers, never personal ones.">
            <NativeSelect ariaLabel="Who can see your synced emails" className="w-full" value={visibility} onChange={setVisibility} options={['Share with team', 'Only me']} />
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>

      <SettingsSection title="Signature" desc="Added under emails you and Rune send.">
        <div className="grid grid-cols-2 gap-3">
          <textarea value={signature} onChange={e => setSignature(e.target.value)} rows={4} aria-label="Email signature"
            className="w-full resize-none rounded-panel border border-border bg-appBg p-3 text-label leading-5 text-textPrimary outline-none focus:border-textMuted/50" />
          <div className="min-h-[112px] rounded-panel border border-border bg-panelBg/50 p-3">
            <div className="text-tiny font-medium uppercase tracking-wide text-textMuted">Preview</div>
            <div className="mt-2 text-caption leading-5 text-textSecondary">
              <div>Hi Sarah, thanks for the quick reply!</div>
              <div className="mt-3 whitespace-pre-line border-t border-border pt-2 text-textPrimary">{signature || 'No signature'}</div>
            </div>
          </div>
        </div>
      </SettingsSection>

      <ConfirmDialog
        open={confirmDisconnect}
        onClose={() => setConfirmDisconnect(false)}
        title="Disconnect Gmail?"
        description="jane@locally.inc stops syncing. Emails already filed on customers stay where they are."
        confirmLabel="Disconnect"
        destructive
        onConfirm={() => { setConnected(false); ui.toast('Gmail disconnected'); }}
      />
    </>
  );
}

/* ---------------- Custom Fields ---------------- */
type FieldType = 'Text' | 'Number' | 'Dropdown' | 'Date' | 'Checkbox';
const FIELD_TYPES: FieldType[] = ['Text', 'Number', 'Dropdown', 'Date', 'Checkbox'];
const FIELD_TONE: Record<FieldType, 'green' | 'violet' | 'blue' | 'amber' | 'grey'> = { Text: 'green', Number: 'violet', Dropdown: 'blue', Date: 'amber', Checkbox: 'grey' };
interface FieldDef { id: string; scope: 'Customer' | 'Contract'; name: string; type: FieldType; options: string; desc: string; filled: number }
const INITIAL_FIELDS: FieldDef[] = [
  { id: 'f1', scope: 'Customer', name: 'Industry', type: 'Dropdown', options: 'SaaS · Manufacturing · Healthcare · Finance · Education', desc: '', filled: 3 },
  { id: 'f2', scope: 'Customer', name: 'Health score', type: 'Number', options: '', desc: '0–100, updated by Clara', filled: 3 },
  { id: 'f3', scope: 'Customer', name: 'Renewal risk', type: 'Dropdown', options: 'Low · Medium · High', desc: '', filled: 2 },
  { id: 'f4', scope: 'Contract', name: 'PO number', type: 'Text', options: '', desc: 'Customer’s purchase order reference', filled: 0 },
];

export function CustomFieldsView() {
  const ui = useAppUI();
  const [fields, setFields] = useState<FieldDef[]>(INITIAL_FIELDS);
  const [scope, setScope] = useState<'Customer' | 'Contract' | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<FieldType>('Text');
  const [options, setOptions] = useState('');
  const [desc, setDesc] = useState('');

  const openNew = (s: 'Customer' | 'Contract') => { setScope(s); setName(''); setType('Text'); setOptions(''); setDesc(''); };
  const canAdd = Boolean(name.trim()) && (type !== 'Dropdown' || Boolean(options.trim()));

  return (
    <>
      <SettingTitle title="Custom fields" desc="Add your own fields to customers and contracts. Customer fields appear on each profile’s Details tab, where anyone can fill them in." />
      {(['Customer', 'Contract'] as const).map(s => (
        <SettingsSection
          key={s}
          title={`${s} fields`}
          desc={s === 'Customer' ? 'Shown on the customer profile.' : 'Shown on the contract page.'}
          action={<BorderBtn onClick={() => openNew(s)}><Plus className="size-3.5" /> New field</BorderBtn>}
        >
          {fields.filter(f => f.scope === s).length === 0 ? (
            <div className="rounded-panel border border-border px-5 py-8 text-center text-label text-textMuted">No {s.toLowerCase()} fields yet.</div>
          ) : (
            <SettingsPanel>
              {fields.filter(f => f.scope === s).map(f => (
                <div key={f.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-panelBg text-textMuted"><PenLine className="size-4" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-label font-medium text-textPrimary">{f.name}</span>
                      <Pill tone={FIELD_TONE[f.type]}>{f.type}</Pill>
                    </div>
                    <div className="truncate text-caption text-textMuted">
                      {[f.options, f.desc].filter(Boolean).join(' · ') || 'No options yet'}
                      {f.filled > 0 ? ` · filled on ${f.filled} customer${f.filled === 1 ? '' : 's'}` : ' · not filled yet'}
                    </div>
                  </div>
                  <IconBtn onClick={() => { setFields(prev => prev.filter(x => x.id !== f.id)); ui.toast(`Removed “${f.name}”`); }} label={`Delete ${f.name}`}><Trash2 className="size-4" /></IconBtn>
                </div>
              ))}
            </SettingsPanel>
          )}
        </SettingsSection>
      ))}

      <ModalOverlay open={scope !== null} onClose={() => setScope(null)} cardClassName="w-[440px] max-w-[94vw] rounded-2xl border border-border bg-appBg p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-title font-medium text-textPrimary">New {scope?.toLowerCase()} field</h2>
          <IconBtn onClick={() => setScope(null)} label="Close"><X className="size-4" /></IconBtn>
        </div>
        <div className="mt-5 space-y-4">
          <FormField label="Name">
            <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Region" className={INPUT_CLS} />
          </FormField>
          <FormField label="Type">
            <NativeSelect ariaLabel="Field type" className="w-full" value={type} onChange={v => setType(v as FieldType)} options={FIELD_TYPES} />
          </FormField>
          {type === 'Dropdown' && (
            <FormField label="Options">
              <input value={options} onChange={e => setOptions(e.target.value)} placeholder="One · per · option" className={INPUT_CLS} />
            </FormField>
          )}
          <FormField label="Description">
            <input value={desc} onChange={e => setDesc(e.target.value)} placeholder="How to fill this in" className={INPUT_CLS} />
          </FormField>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => setScope(null)} className={OK_BTN}>Cancel</button>
          <button type="button" disabled={!canAdd} onClick={() => {
            if (!scope) return;
            setFields(prev => [...prev, { id: `f-${Date.now().toString(36)}`, scope, name: name.trim(), type, options: options.trim(), desc: desc.trim(), filled: 0 }]);
            ui.toast(`“${name.trim()}” added to ${scope.toLowerCase()} fields`);
            setScope(null);
          }} className={`inline-flex h-control items-center rounded-md px-3.5 text-label font-medium text-brandFg transition-opacity ${canAdd ? 'bg-brand hover:opacity-90' : 'cursor-not-allowed bg-sendIdle'}`}>
            Add field
          </button>
        </div>
      </ModalOverlay>
    </>
  );
}

/* ---------------- Tags ---------------- */
interface TagDef { id: string; name: string; color: string; count: number; hidden: boolean }
const INITIAL_TAGS: TagDef[] = [
  { id: 'g1', name: 'B2B', color: '#2a78d6', count: 25, hidden: false },
  { id: 'g2', name: 'B2C', color: '#1baf7a', count: 25, hidden: false },
  { id: 'g3', name: 'Animation', color: '#eda100', count: 25, hidden: false },
  { id: 'g4', name: 'Education', color: '#eb6834', count: 50, hidden: false },
  { id: 'g5', name: 'Enterprise', color: '#8b5cf6', count: 25, hidden: false },
  { id: 'g6', name: 'Pre-seed', color: '#ec4899', count: 13, hidden: false },
  { id: 'g7', name: 'Seed', color: '#14b8a6', count: 12, hidden: false },
];

export function TagsView() {
  const ui = useAppUI();
  const [tags, setTags] = useState<TagDef[]>(INITIAL_TAGS);
  const patch = (id: string, p: Partial<TagDef>) => setTags(prev => prev.map(t => (t.id === id ? { ...t, ...p } : t)));

  return (
    <>
      <SettingTitle
        title="Tags"
        desc="Tags group customers in the table, list and filters. Rename or recolour them here; hidden tags stay on records but aren’t shown."
        right={<PrimaryBtn onClick={() => { const id = `g-${Date.now().toString(36)}`; setTags(prev => [...prev, { id, name: `Tag ${prev.length + 1}`, color: DOT_COLORS[prev.length % DOT_COLORS.length], count: 0, hidden: false }]); ui.toast('Tag added'); }}><Plus className="size-3.5" /> New tag</PrimaryBtn>}
      />
      <SettingsSection title={`Customer tags · ${tags.length}`}>
        <SettingsPanel>
          {tags.map(t => (
            <div key={t.id} className="flex h-11 items-center gap-3 px-4">
              <button type="button" onClick={() => patch(t.id, { color: DOT_COLORS[(DOT_COLORS.indexOf(t.color) + 1) % DOT_COLORS.length] })}
                aria-label={`Colour for ${t.name}`} title="Change colour"
                className="size-4 shrink-0 rounded-full transition-transform duration-150 hover:scale-125 hover:ring-2 hover:ring-border hover:ring-offset-2 hover:ring-offset-appBg" style={{ background: t.color }} />
              <input value={t.name} onChange={e => patch(t.id, { name: e.target.value })} aria-label="Tag name"
                className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-1 text-label font-medium text-textPrimary outline-none hover:bg-panelBg focus:border-textMuted/50 focus:bg-appBg" />
              <span className="w-[96px] shrink-0 text-right text-caption text-textMuted">{t.count} customers</span>
              <Switch on={!t.hidden} onToggle={() => { patch(t.id, { hidden: !t.hidden }); ui.toast(`${t.name || 'Tag'} ${t.hidden ? 'shown' : 'hidden'} in the table and filters`); }} label={`Show ${t.name}`} />
              <IconBtn onClick={() => { setTags(prev => prev.filter(x => x.id !== t.id)); ui.toast(`Deleted “${t.name}”`); }} label={`Delete ${t.name}`}><Trash2 className="size-4" /></IconBtn>
            </div>
          ))}
        </SettingsPanel>
      </SettingsSection>
    </>
  );
}

/* ---------------- Pipeline ---------------- */
interface Stage { id: string; name: string; desc: string; prob: number; leads: number; color: string }
const STAGES_INIT: Stage[] = [
  { id: 's1', name: 'New', desc: 'Just came in, not qualified yet', prob: 10, leads: 8, color: '#71717a' },
  { id: 's2', name: 'Qualified', desc: 'Has a need, a budget and someone who decides', prob: 25, leads: 8, color: '#2a78d6' },
  { id: 's3', name: 'Proposal', desc: 'A proposal or quote is with them', prob: 50, leads: 6, color: '#8b5cf6' },
  { id: 's4', name: 'Negotiation', desc: 'Agreeing terms, price and a start date', prob: 75, leads: 6, color: '#eda100' },
  { id: 's5', name: 'Won', desc: 'Became a customer with a contract', prob: 100, leads: 45, color: '#1baf7a' },
  { id: 's6', name: 'Lost', desc: 'Didn’t go ahead; can be reopened', prob: 0, leads: 15, color: '#e7000b' },
];
const LOST_REASONS_INIT = ['Price', 'Timing', 'Chose a competitor', 'No budget', 'No response', 'Other'];
const SOURCES_INIT: [string, number][] = [['Website form', 29], ['Referral', 18], ['Email', 7], ['Event', 13], ['Outbound', 15], ['Partner', 6], ['Import', 0]];
/** Borderless input that only shows its field on hover/focus (inline rename). */
const BARE_INPUT =
  'h-control min-w-0 rounded-md border border-transparent bg-transparent px-2 text-label text-textPrimary outline-none hover:bg-panelBg focus:border-textMuted/50 focus:bg-appBg';

export function PipelineView() {
  const ui = useAppUI();
  const [stages, setStages] = useState<Stage[]>(STAGES_INIT);
  const [reasons, setReasons] = useState<string[]>(LOST_REASONS_INIT);
  const [reasonDraft, setReasonDraft] = useState('');
  const [sources, setSources] = useState<[string, number][]>(SOURCES_INIT);
  const [sourceDraft, setSourceDraft] = useState('');
  const patchStage = (id: string, p: Partial<Stage>) => setStages(prev => prev.map(s => (s.id === id ? { ...s, ...p } : s)));
  const addReason = () => {
    const r = reasonDraft.trim();
    if (!r) return;
    if (reasons.some(x => x.toLowerCase() === r.toLowerCase())) { ui.toast('That reason already exists'); return; }
    setReasons(prev => [...prev, r]);
    setReasonDraft('');
  };

  return (
    <>
      <SettingTitle title="Pipeline" desc="How leads move from first contact to a customer. Names and colours show on the Leads page, lead cards and ⌘K; probabilities weight the pipeline value." />
      <SettingsSection title="Stages" desc="New → Qualified → Proposal → Negotiation, then Won or Lost. The order is fixed so conversions, the funnel and workflows keep working.">
        <SettingsPanel>
          {stages.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2 px-4 py-2">
              <span className="w-4 shrink-0 text-right text-label tabular-nums text-textMuted">{i + 1}</span>
              <button type="button" onClick={() => patchStage(s.id, { color: DOT_COLORS[(DOT_COLORS.indexOf(s.color) + 1) % DOT_COLORS.length] })}
                aria-label={`Colour for ${s.name}`} title="Change colour"
                className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border transition-colors duration-150 hover:bg-panelBg">
                <span className="size-3.5 rounded-full" style={{ background: s.color }} />
              </button>
              <input value={s.name} onChange={e => patchStage(s.id, { name: e.target.value })} onBlur={() => { if (!s.name.trim()) patchStage(s.id, { name: STAGES_INIT[i]?.name ?? 'Stage' }); }}
                aria-label="Stage name" className={`${BARE_INPUT} w-[116px] shrink-0 font-medium`} />
              <input value={s.desc} onChange={e => patchStage(s.id, { desc: e.target.value })} aria-label="Stage description" className={`${BARE_INPUT} flex-1`} />
              <span className="flex h-control w-[62px] shrink-0 items-center gap-1 rounded-md border border-border bg-appBg px-2 text-textMuted focus-within:border-textMuted/50">
                <input type="number" min={0} max={100} value={s.prob} aria-label="Probability"
                  onChange={e => patchStage(s.id, { prob: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
                  className="w-full bg-transparent text-right text-label tabular-nums text-textPrimary outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
                <span className="text-caption">%</span>
              </span>
              <span className="flex h-6 w-[104px] shrink-0 items-center gap-1.5 rounded-full border px-2 text-tiny font-medium" style={{ color: s.color, borderColor: `${s.color}66`, background: `${s.color}14` }}>
                <span className="size-1.5 shrink-0 rounded-full" style={{ background: s.color }} />
                <span className="truncate">{s.name || 'Stage'}</span>
              </span>
              <span className="w-[60px] shrink-0 text-right text-caption text-textMuted">{s.leads} leads</span>
            </div>
          ))}
        </SettingsPanel>
      </SettingsSection>

      <SettingsSection title="Lost reasons" desc="Asked for when a lead is marked lost, and used to group lost leads.">
        <div className="rounded-panel border border-border p-4">
          <div className="flex flex-wrap gap-1.5">
            {reasons.map(r => (
              <span key={r} className="inline-flex h-6 items-center gap-1 rounded-full border border-border bg-panelBg pl-2.5 pr-1 text-caption text-textPrimary">
                {r}
                <button type="button" aria-label={`Remove ${r}`} onClick={() => { setReasons(prev => prev.filter(x => x !== r)); ui.toast(`Removed “${r}”`); }} className="flex size-4 items-center justify-center rounded-full hover:bg-kbdBg">
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <input value={reasonDraft} onChange={e => setReasonDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addReason(); }} placeholder="Add a reason" aria-label="Add a reason" className={INPUT_CLS} />
            <button type="button" onClick={addReason} disabled={!reasonDraft.trim()} className={OK_BTN}><Plus className="size-3.5" /> Add</button>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection title="Sources" desc="Where leads come from. Rename them to match how your team talks.">
        <SettingsPanel>
          {sources.map(([name, leads], i) => (
            <div key={i} className="flex h-10 items-center gap-2 px-4">
              <input value={name} onChange={e => setSources(prev => prev.map((s, j): [string, number] => (j === i ? [e.target.value, s[1]] : s)))} aria-label="Source name" className={`${BARE_INPUT} flex-1`} />
              <span className="w-[72px] shrink-0 text-right text-caption text-textMuted">{leads} leads</span>
              <IconBtn onClick={() => { setSources(prev => prev.filter((_, j) => j !== i)); ui.toast(`Removed source “${name}”`); }} label={`Remove ${name}`}><Trash2 className="size-4" /></IconBtn>
            </div>
          ))}
          <div className="flex items-center gap-2 px-4 py-2">
            <input value={sourceDraft} onChange={e => setSourceDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { if (sourceDraft.trim()) { setSources(prev => [...prev, [sourceDraft.trim(), 0]]); setSourceDraft(''); } } }} placeholder="New source" aria-label="New source" className={INPUT_CLS} />
            <BorderBtn onClick={() => { if (sourceDraft.trim()) { setSources(prev => [...prev, [sourceDraft.trim(), 0]]); setSourceDraft(''); } }}>Add source</BorderBtn>
          </div>
        </SettingsPanel>
      </SettingsSection>
    </>
  );
}

/* ---------------- Quotes ---------------- */
const TERMS_DEFAULT =
  'Prices are in US dollars and exclude any tax that applies. Seats are billed for the full term from the start date. This quote is valid until the date shown and becomes a binding order once accepted and signed.';
const VALID_FOR = ['14 days', '30 days', '45 days', '60 days', '90 days'];

export function QuotesView() {
  const ui = useAppUI();
  const [form, setForm] = useState({ prefix: 'QT', next: 1067, validFor: '30 days', signature: true, terms: TERMS_DEFAULT });
  const [saved, setSaved] = useState(form);
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm(f => ({ ...f, [k]: v }));

  return (
    <>
      <SettingTitle title="Quotes" desc="How quotes are numbered, how long they stay valid and what customers agree to when they accept. Changes apply to new quotes; quotes already sent keep what they were sent with." />
      <SettingsSection title="Numbers and dates">
        <SettingsPanel>
          <SettingsRow label="Number prefix" desc={`New quotes are numbered ${form.prefix || 'QT'}-${form.next}, ${form.prefix || 'QT'}-${form.next + 1} and so on.`}>
            <TextInput ariaLabel="Number prefix" value={form.prefix} onChange={v => set('prefix', v.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5))} />
          </SettingsRow>
          <SettingsRow label="Next number">
            <TextInput ariaLabel="Next number" type="number" value={String(form.next)} onChange={v => set('next', Math.max(1, Number(v) || 1))} />
          </SettingsRow>
          <SettingsRow label="Valid for" desc="How long a quote can be accepted after it’s sent. You can change it on each quote.">
            <NativeSelect ariaLabel="Valid for" className="w-full" value={form.validFor} onChange={v => set('validFor', v)} options={VALID_FOR} />
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>
      <SettingsSection title="Accepting">
        <SettingsPanel>
          <SettingsRow label="Ask for a signature" desc="Customers type or draw their signature on the proposal page to accept. Turn off to accept with a single click.">
            <Switch on={form.signature} onToggle={() => set('signature', !form.signature)} label="Ask for a signature" />
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>
      <SettingsSection title="Terms" desc="Printed at the end of every new quote, above the signature.">
        <textarea value={form.terms} onChange={e => set('terms', e.target.value)} rows={5} aria-label="Terms"
          className="w-full resize-y rounded-panel border border-border bg-appBg p-4 text-label leading-5 text-textPrimary outline-none focus:border-textMuted/50" />
      </SettingsSection>
      <SaveBar
        dirty={dirty}
        onDiscard={() => { setForm(saved); ui.toast('Changes discarded'); }}
        onSave={() => { setSaved(form); ui.toast('Quote settings saved'); }}
        saveLabel="Save changes"
      />
    </>
  );
}

/* ---------------- Helpdesk ---------------- */
const REPLY_OPTIONS = ['1 hour', '2 hours', '4 hours', '8 hours', '1 business day', '2 business days'];
const SOLVE_OPTIONS = ['4 hours', '8 hours', '1 business day', '2 business days', '5 business days'];
const SUPPORT_HOURS = ['6 AM', '7 AM', '8 AM', '9 AM', ...['10 AM', '11 AM', '12 PM', '1 PM', '2 PM', '3 PM', '4 PM', '5 PM', '6 PM', '7 PM', '8 PM']];
const BUSINESS_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
interface SavedReply { id: string; name: string; body: string }
const REPLIES_INIT: SavedReply[] = [
  { id: 'r1', name: 'Looking into it', body: 'Hi {first},\n\nThanks for reaching out. I’m looking into this now and will get back to you as soon as I know more.\n\nBest,\n{me}' },
  { id: 'r2', name: 'Password reset', body: 'Hi {first},\n\nYou can reset your password from the sign-in page with “Forgot password”. The link is valid for 30 minutes.\n\nBest,\n{me}' },
  { id: 'r3', name: 'Invoice copy', body: 'Hi {first},\n\nI’ve attached a copy of the invoice. Let me know if anything on it looks wrong.\n\nBest,\n{me}' },
];

export function HelpdeskView() {
  const ui = useAppUI();
  const [queues, setQueues] = useState<string[]>(['Support', 'Billing', 'Technical']);
  const [queueDraft, setQueueDraft] = useState('');
  const [targets, setTargets] = useState<Record<string, [string, string]>>({
    Starter: ['8 hours', '2 business days'], Growth: ['4 hours', '1 business day'], Scale: ['2 hours', '8 hours'], Enterprise: ['1 hour', '4 hours'], Custom: ['4 hours', '1 business day'],
  });
  const [hours, setHours] = useState<[string, string]>(['9 AM', '5 PM']);
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [replies, setReplies] = useState<SavedReply[]>(REPLIES_INIT);
  const [supportAddress, setSupportAddress] = useState('support@locally.inc');
  const [rating, setRating] = useState(true);

  const setTarget = (plan: string, i: 0 | 1, v: string) => setTargets(prev => ({ ...prev, [plan]: i === 0 ? [v, prev[plan][1]] : [prev[plan][0], v] }));

  return (
    <>
      <SettingTitle title="Helpdesk" desc="How support tickets are sorted, how fast your team promises to answer them and the replies you use most. Targets count business hours only." />
      <SettingsSection title="Queues" desc="Tickets are sorted into a queue. The first one is where new tickets go.">
        <SettingsPanel>
          {queues.map((q, i) => (
            <div key={q} className="flex items-center gap-3 px-5 py-2.5">
              <span className="truncate text-label font-medium text-textPrimary">{q}</span>
              {i === 0 && <span className="text-caption text-textMuted">· default</span>}
              <span className="flex-1" />
              {i > 0 && <GhostBtn onClick={() => { setQueues(prev => [q, ...prev.filter(x => x !== q)]); ui.toast(`New tickets now go to ${q}`); }}>Make default</GhostBtn>}
              <IconBtn onClick={() => { setQueues(prev => prev.filter(x => x !== q)); ui.toast(`Removed the ${q} queue`); }} label={`Remove ${q} queue`}><X className="size-4" /></IconBtn>
            </div>
          ))}
          <div className="flex items-center gap-2 px-5 py-2.5">
            <input value={queueDraft} onChange={e => setQueueDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && queueDraft.trim()) { setQueues(prev => [...prev, queueDraft.trim()]); setQueueDraft(''); } }} placeholder="Add a queue, like Onboarding" aria-label="New queue" className={INPUT_CLS} />
            <BorderBtn onClick={() => { if (queueDraft.trim()) { setQueues(prev => [...prev, queueDraft.trim()]); setQueueDraft(''); } }}>Add</BorderBtn>
          </div>
        </SettingsPanel>
      </SettingsSection>

      <SettingsSection title="Targets by plan" desc="How fast you promise a first reply and a solution, set by the customer’s contract plan.">
        <div className="overflow-x-auto rounded-panel border border-border">
          <table className="w-full min-w-[520px] border-collapse text-label">
            <thead>
              <tr className="bg-panelBg/60 text-caption font-medium text-textMuted">
                <th className="px-5 py-2.5 text-left">Plan</th>
                <th className="px-3 py-2.5 text-left">First reply within</th>
                <th className="px-3 py-2.5 text-left">Solved within</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(targets).map(([plan, [reply, solve]]) => (
                <tr key={plan} className="border-t border-border">
                  <td className="px-5 py-2 font-medium text-textPrimary">{plan}</td>
                  <td className="px-3 py-1.5"><NativeSelect small ariaLabel={`${plan} first reply target`} className="w-full" value={reply} onChange={v => setTarget(plan, 0, v)} options={REPLY_OPTIONS} /></td>
                  <td className="px-3 py-1.5"><NativeSelect small ariaLabel={`${plan} solved target`} className="w-full" value={solve} onChange={v => setTarget(plan, 1, v)} options={SOLVE_OPTIONS} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SettingsSection>

      <SettingsSection title="Business hours" desc="Targets only count time inside these hours, in the workspace’s time zone.">
        <SettingsPanel>
          <SettingsRow label="Hours">
            <div className="flex w-full items-center gap-1.5">
              <NativeSelect small ariaLabel="Business hours from" className="min-w-0 flex-1" value={hours[0]} onChange={v => setHours([v, hours[1]])} options={SUPPORT_HOURS} />
              <span className="shrink-0 text-caption text-textMuted">to</span>
              <NativeSelect small ariaLabel="Business hours to" className="min-w-0 flex-1" value={hours[1]} onChange={v => setHours([hours[0], v])} options={SUPPORT_HOURS} />
            </div>
          </SettingsRow>
          <SettingsRow label="Days">
            <div className="flex items-center gap-1">
              {BUSINESS_DAYS.map((d, i) => {
                const on = days.includes(i);
                return (
                  <button key={d} type="button" aria-pressed={on} onClick={() => setDays(on ? days.filter(x => x !== i) : [...days, i].sort())}
                    className={`flex h-7 w-9 items-center justify-center rounded-md border text-caption transition-colors duration-150 ${on ? 'border-brand bg-brand font-medium text-brandFg' : 'border-border bg-appBg text-textSecondary hover:bg-panelBg hover:text-textPrimary'}`}>
                    {d}
                  </button>
                );
              })}
            </div>
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>

      <SettingsSection
        title="Saved replies"
        desc="Answers you send often. {first} is the customer’s first name and {me} is yours."
        action={<BorderBtn onClick={() => { setReplies(prev => [...prev, { id: `r-${Date.now().toString(36)}`, name: 'New reply', body: 'Hi {first},\n\n' }]); ui.toast('Saved reply added'); }}><Plus className="size-3.5" /> New reply</BorderBtn>}
      >
        {replies.length === 0 ? (
          <div className="rounded-panel border border-border px-5 py-8 text-center text-label text-textMuted">No saved replies yet.</div>
        ) : (
          <SettingsPanel>
            {replies.map(r => (
              <div key={r.id} className="px-5 py-3">
                <div className="flex items-center gap-2">
                  <input value={r.name} onChange={e => setReplies(prev => prev.map(x => (x.id === r.id ? { ...x, name: e.target.value } : x)))} aria-label="Reply name" className={`${BARE_INPUT} -ml-2 flex-1 font-medium`} />
                  <IconBtn onClick={() => { setReplies(prev => prev.filter(x => x.id !== r.id)); ui.toast(`Deleted “${r.name}”`); }} label={`Delete ${r.name}`}><Trash2 className="size-4" /></IconBtn>
                </div>
                <textarea value={r.body} onChange={e => setReplies(prev => prev.map(x => (x.id === r.id ? { ...x, body: e.target.value } : x)))} rows={4} aria-label={`${r.name} body`}
                  placeholder="Hi {first},"
                  className="mt-1.5 w-full resize-y rounded-md border border-border bg-appBg p-3 font-mono text-caption leading-5 text-textSecondary outline-none focus:border-textMuted/50" />
              </div>
            ))}
          </SettingsPanel>
        )}
      </SettingsSection>

      <SettingsSection title="Email and ratings">
        <SettingsPanel>
          <SettingsRow label="Support address" desc="Emails sent to this address become tickets in the Support queue.">
            <TextInput ariaLabel="Support address" type="email" value={supportAddress} onChange={setSupportAddress} />
          </SettingsRow>
          <SettingsRow label="Ask for a rating" desc="When a ticket is solved, the customer can rate the help from 1 to 5 and leave a comment.">
            <Switch on={rating} onToggle={() => { setRating(v => !v); ui.toast(`Ratings ${rating ? 'off' : 'on'}`); }} label="Ask for a rating" />
          </SettingsRow>
        </SettingsPanel>
      </SettingsSection>
    </>
  );
}

/* ---------------- Contract Stages ---------------- */
interface CStage { id: string; name: string; desc: string; color: string; core: boolean }
const CSTAGES_INIT: CStage[] = [
  { id: 'c1', name: 'Draft', desc: 'Being written, not sent yet', color: '#71717a', core: true },
  { id: 'c2', name: 'Awaiting signature', desc: 'Sent to the signer', color: '#eda100', core: true },
  { id: 'c3', name: 'Active', desc: 'Signed and running', color: '#1baf7a', core: true },
  { id: 'c4', name: 'Expiring', desc: 'Inside the renewal window', color: '#eb6834', core: true },
  { id: 'c5', name: 'Ended', desc: 'Finished or cancelled', color: '#a1a1aa', core: true },
];

export function ContractStagesView() {
  const ui = useAppUI();
  const [stages, setStages] = useState<CStage[]>(CSTAGES_INIT);
  const patch = (id: string, p: Partial<CStage>) => setStages(prev => prev.map(s => (s.id === id ? { ...s, ...p } : s)));

  return (
    <>
      <SettingTitle
        title="Contract stages"
        desc="The steps a contract moves through. Names and colours show in the Contracts tabs, status pills and ⌘K."
        right={<PrimaryBtn onClick={() => { setStages(prev => [...prev, { id: `c-${Date.now().toString(36)}`, name: `Stage ${prev.length + 1}`, desc: '', color: DOT_COLORS[prev.length % DOT_COLORS.length], core: false }]); ui.toast('Stage added at the end'); }}><Plus className="size-3.5" /> Add stage</PrimaryBtn>}
      />
      <SettingsSection title="Stages" desc="Draft → Awaiting signature → Active → Expiring → Ended. The first five are fixed so renewals and workflows keep working.">
        <SettingsPanel>
          {stages.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2 px-4 py-2">
              <span className="w-4 shrink-0 text-right text-label tabular-nums text-textMuted">{i + 1}</span>
              <button type="button" onClick={() => patch(s.id, { color: DOT_COLORS[(DOT_COLORS.indexOf(s.color) + 1) % DOT_COLORS.length] })}
                aria-label={`Colour for ${s.name}`} title="Change colour"
                className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border transition-colors duration-150 hover:bg-panelBg">
                <span className="size-3.5 rounded-full" style={{ background: s.color }} />
              </button>
              <input value={s.name} onChange={e => patch(s.id, { name: e.target.value })} onBlur={() => { if (!s.name.trim()) patch(s.id, { name: CSTAGES_INIT[i]?.name ?? 'Stage' }); }}
                aria-label="Stage name" className={`${BARE_INPUT} w-[150px] shrink-0 font-medium`} />
              <input value={s.desc} onChange={e => patch(s.id, { desc: e.target.value })} aria-label="Stage description" className={`${BARE_INPUT} min-w-0 flex-1`} />
              <span className="flex h-6 w-[150px] shrink-0 items-center gap-1.5 rounded-full border px-2 text-tiny font-medium" style={{ color: s.color, borderColor: `${s.color}66`, background: `${s.color}14` }}>
                <span className="size-1.5 shrink-0 rounded-full" style={{ background: s.color }} />
                <span className="truncate">{s.name || 'Stage'}</span>
              </span>
              <span className="flex w-7 shrink-0 justify-center">
                {!s.core && <IconBtn onClick={() => { setStages(prev => prev.filter(x => x.id !== s.id)); ui.toast(`Removed “${s.name}”`); }} label={`Delete ${s.name}`}><Trash2 className="size-4" /></IconBtn>}
              </span>
            </div>
          ))}
        </SettingsPanel>
      </SettingsSection>
    </>
  );
}

/* ---------------- Workflows (settings) ---------------- */
interface WfRow { id: string; name: string; on: boolean; trigger: string; schedule: string; last: string }
const WF_TRIGGERS = ['Renewal within 60 days', 'Invoice becomes overdue', 'Contract is signed', 'Lead created', 'Ticket comes in', 'Every week'];
const WF_SCHEDULES = ['When it happens', 'Every morning 08:00', 'Every hour', 'Mon 08:00'];

export function WorkflowsView() {
  const ui = useAppUI();
  const [rows, setRows] = useState<WfRow[]>(() => WORKFLOWS.map((w, i) => ({ id: `w${i}`, name: w.name, on: w.on, trigger: w.trigger, schedule: w.schedule, last: w.last })));
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [trigger, setTrigger] = useState(WF_TRIGGERS[0]);
  const [schedule, setSchedule] = useState(WF_SCHEDULES[0]);

  const visible = rows.filter(r => !q || `${r.name} ${r.trigger}`.toLowerCase().includes(q.toLowerCase()));
  const patch = (id: string, p: Partial<WfRow>) => setRows(prev => prev.map(r => (r.id === id ? { ...r, ...p } : r)));

  return (
    <>
      <SettingTitle
        title="Workflows"
        desc="Automations that run on a schedule or when something happens in the workspace."
        right={<PrimaryBtn onClick={() => { setAdding(true); setName(''); }}><Plus className="size-3.5" /> New workflow</PrimaryBtn>}
      />
      <div className="mt-6 flex items-center justify-between gap-3">
        <SearchInput value={q} onChange={setQ} placeholder="Search workflows" className="w-[240px]" />
        <span className="text-caption text-textMuted">{rows.filter(r => r.on).length} of {rows.length} on</span>
      </div>
      {adding && (
        <div className="mt-3 rounded-panel border border-border bg-panelBg/40 p-4">
          <div className="flex flex-wrap items-end gap-2">
            <label className="block min-w-[180px] flex-1">
              <span className={FIELD_LABEL}>Name</span>
              <input value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && name.trim()) { setRows(prev => [{ id: `w-${Date.now().toString(36)}`, name: name.trim(), on: true, trigger, schedule, last: 'Never' }, ...prev]); setAdding(false); ui.toast(`Workflow “${name.trim()}” created`); } }} placeholder="e.g. Nudge quiet leads" className={`${INPUT_CLS} mt-1.5`} />
            </label>
            <label className="block min-w-[170px] flex-1">
              <span className={FIELD_LABEL}>Trigger</span>
              <span className="mt-1.5 block"><NativeSelect ariaLabel="Trigger" className="w-full" value={trigger} onChange={setTrigger} options={WF_TRIGGERS} /></span>
            </label>
            <label className="block min-w-[150px] flex-1">
              <span className={FIELD_LABEL}>Schedule</span>
              <span className="mt-1.5 block"><NativeSelect ariaLabel="Schedule" className="w-full" value={schedule} onChange={setSchedule} options={WF_SCHEDULES} /></span>
            </label>
            <button type="button" onClick={() => setAdding(false)} className={OK_BTN}>Cancel</button>
            <button type="button" disabled={!name.trim()} onClick={() => { setRows(prev => [{ id: `w-${Date.now().toString(36)}`, name: name.trim(), on: true, trigger, schedule, last: 'Never' }, ...prev]); setAdding(false); ui.toast(`Workflow “${name.trim()}” created`); }}
              className={`inline-flex h-control-lg items-center rounded-md px-3.5 text-label font-medium text-brandFg transition-opacity ${name.trim() ? 'bg-brand hover:opacity-90' : 'cursor-not-allowed bg-sendIdle'}`}>
              Create
            </button>
          </div>
        </div>
      )}
      <div className="mt-3">
        {visible.length === 0 ? (
          <div className="rounded-panel border border-border px-5 py-10 text-center text-label text-textMuted">No workflows match “{q}”</div>
        ) : visible.map(r => (
          <div key={r.id} className="flex h-11 items-center gap-3 border-b border-border px-1 last:border-b-0">
            <span className={`size-1.5 shrink-0 rounded-full ${r.on ? 'bg-[#12b76a]' : 'bg-border'}`} />
            <button type="button" onClick={() => ui.navigate('/workflows')} className="min-w-0 flex-1 text-left" title="Open the Workflows page">
              <div className={`truncate text-label font-medium ${r.on ? 'text-textPrimary' : 'text-textMuted'}`}>{r.name}</div>
              <div className="truncate text-caption text-textMuted">{r.trigger} · {r.schedule}</div>
            </button>
            <span className="w-[112px] shrink-0 text-right text-caption text-textMuted">Last run {r.last}</span>
            <BorderBtn onClick={() => { patch(r.id, { last: 'Just now' }); ui.toast(`Ran “${r.name}”`); }}><Play className="size-3" /> Run now</BorderBtn>
            <Switch on={r.on} onToggle={() => { patch(r.id, { on: !r.on }); ui.toast(`“${r.name}” turned ${r.on ? 'off' : 'on'}`); }} label={`${r.name} on`} />
            <IconBtn onClick={() => { setRows(prev => prev.filter(x => x.id !== r.id)); ui.toast(`Deleted “${r.name}”`); }} label={`Delete ${r.name}`}><Trash2 className="size-4" /></IconBtn>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------------- Integrations ---------------- */
const INTEGRATION_APPS = ['Stripe MCP', 'Slack', 'Google Calendar', 'Zoom', 'Google Meet', 'Microsoft Teams', 'Email inbox', 'Notion'];

/** Connect toggles here and in the App Library share ui.connectedApps, so they always agree. */
function AppIcon({ name, size = 32 }: { name: string; size?: number }) {
  const a = APPS.find(x => x.name === name);
  if (a?.icon) return <img src={a.icon} alt="" style={{ width: size, height: size }} className="shrink-0 rounded-lg object-cover" />;
  if (a?.name === 'Email inbox') {
    return <span className="flex shrink-0 items-center justify-center rounded-lg border border-border bg-appBg text-textPrimary" style={{ width: size, height: size }}><Mail className="size-4" /></span>;
  }
  const initial = (a?.name ?? '').replace(/^Microsoft /, 'M').replace(/^Google /, 'G')[0];
  return (
    <span className="flex shrink-0 items-center justify-center rounded-lg text-white" style={{ width: size, height: size, background: `hsl(${a?.hue ?? 220} 65% 55%)` }}>
      <span className="text-label font-semibold leading-none">{initial}</span>
    </span>
  );
}

function ConnectButton({ name }: { name: string }) {
  const ui = useAppUI();
  const connected = ui.connectedApps.has(name);
  return connected ? (
    <button type="button" onClick={() => ui.toggleConnectedApp(name)}
      className="inline-flex h-control shrink-0 items-center gap-1.5 rounded-md border border-border bg-panelBg px-2.5 text-label font-medium text-textPrimary hover:bg-kbdBg">
      <Check className="size-3.5" /> Connected
    </button>
  ) : (
    <button type="button" onClick={() => ui.toggleConnectedApp(name)} className={OK_BTN}>Connect</button>
  );
}

export function IntegrationsView({ onNavigate }: { onNavigate: (section: string) => void }) {
  const ui = useAppUI();
  return (
    <>
      <SettingTitle title="Integrations" desc="Apps that push and pull records. Connect once and the whole workspace can use them." />
      <SettingsSection
        title={`${ui.connectedApps.size} connected`}
        action={<BorderBtn onClick={() => onNavigate('App Library')}>Browse all apps <ChevronRight className="size-3" /></BorderBtn>}
      >
        <SettingsPanel>
          {INTEGRATION_APPS.map(name => (
            <div key={name} className="flex items-center gap-3 px-5 py-3">
              <AppIcon name={name} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-label font-medium text-textPrimary">{name}</div>
                <div className="truncate text-caption text-textMuted">{APPS.find(a => a.name === name)?.headline}</div>
              </div>
              <ConnectButton name={name} />
            </div>
          ))}
        </SettingsPanel>
      </SettingsSection>
    </>
  );
}

/* ---------------- App Library (settings) ---------------- */
const APP_CATEGORIES = ['All', 'Recommended', 'Collaboration', 'Development', 'CRM', 'Emails', 'Finance', 'Communication'];

export function AppLibraryView() {
  const ui = useAppUI();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [connectedOnly, setConnectedOnly] = useState(false);
  const visible = APPS.filter(a => {
    if (cat !== 'All' && a.category !== cat) return false;
    if (connectedOnly && !ui.connectedApps.has(a.name)) return false;
    if (q && !`${a.name} ${a.headline} ${a.desc}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  return (
    <>
      <SettingTitle
        title="App Library"
        desc="Connect the tools your team already uses. Connected apps can read and write records with your permission."
        right={<BorderBtn onClick={() => ui.navigate('/apps')}>Open App Library page <ArrowRight className="size-3.5" /></BorderBtn>}
      />
      <div className="mt-6 flex items-center justify-between gap-3">
        <SearchInput value={q} onChange={setQ} placeholder="Search apps" className="w-[240px]" />
        <NativeSelect small ariaLabel="Category" className="w-[160px]" value={cat} onChange={setCat} options={APP_CATEGORIES} />
        <Switch on={connectedOnly} onToggle={() => setConnectedOnly(v => !v)} label="Connected apps only" />
        <span className="text-caption text-textMuted">Connected only</span>
      </div>
      <div className="mt-3 overflow-hidden rounded-panel border border-border">
        {visible.length === 0 ? (
          <div className="px-5 py-10 text-center text-label text-textMuted">No apps match “{q}”</div>
        ) : visible.map((a, i) => (
          <div key={a.name} className={`flex items-center gap-3 px-4 py-2.5 ${i > 0 ? 'border-t border-border' : ''}`}>
            <AppIcon name={a.name} size={28} />
            <button type="button" onClick={() => ui.openAppDetail(a.name)} className="min-w-0 flex-1 text-left hover:underline">
              <span className="flex items-center gap-2">
                <span className="truncate text-label font-medium text-textPrimary">{a.name}</span>
                {a.tag && <Pill tone="grey">{a.tag}</Pill>}
                <span className="truncate text-caption text-textMuted">{a.category}</span>
              </span>
              <span className="block truncate text-caption text-textMuted no-underline">{a.headline}</span>
            </button>
            <ConnectButton name={a.name} />
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------------- Imports / Exports ---------------- */
interface ImportRun { id: string; file: string; rows: number; when: string }
const IMPORT_HISTORY: ImportRun[] = [{ id: 'i1', file: 'hubspot-export.csv', rows: 48, when: 'Sep 2' }];

function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function ImportsView() {
  const ui = useAppUI();
  const fileRef = useRef<HTMLInputElement>(null);
  const [history, setHistory] = useState<ImportRun[]>(IMPORT_HISTORY);

  const importFile = async (file: File | undefined, fallbackRows?: number) => {
    if (!file) return;
    let rows = fallbackRows ?? 0;
    if (fallbackRows === undefined) {
      try {
        const lines = (await file.text()).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        rows = Math.max(0, lines.length - 1);
      } catch {
        ui.toast(`Couldn’t read ${file.name}`);
        return;
      }
    }
    setHistory(prev => [{ id: `i-${Date.now().toString(36)}`, file: file.name, rows, when: 'Just now' }, ...prev]);
    ui.toast(rows > 0 ? `Imported ${rows} customers from ${file.name}` : `${file.name} has no rows to import`);
  };

  const exports: { label: string; desc: string; run: () => void }[] = [
    { label: 'Customers', desc: 'Every customer with location, founder, size and website', run: () => downloadCsv('customers', ['Customer', 'Location', 'Founder', 'Employees', 'Website'], CUSTOMERS.map(c => [c.name, c.location, c.founder, c.employees, c.website])) },
    { label: 'Leads', desc: 'Stage, value, close date and owner for every lead', run: () => downloadCsv('leads', ['Lead', 'Stage', 'Value', 'Close', 'Contact', 'Role'], LEADS.map(l => [l.company, l.stage, l.value, l.close, l.contact, l.role])) },
    { label: 'Contracts', desc: 'Status, value, dates and customer for every contract', run: () => downloadCsv('contracts', ['Code', 'Name', 'Customer', 'Status', 'Value', 'Start', 'Renewal'], CONTRACTS.map(c => [c.code, c.name, c.customer, c.status, c.value, c.start, c.renewal])) },
    { label: 'Balances', desc: 'What each customer owes, by age', run: () => downloadCsv('balances', ['Customer', 'Outstanding', 'Current', '1–30 days', '31–60 days', '61–90 days', '90+ days'], BALANCES.map(b => [b.customer, b.outstanding, b.current, b.d1, b.d31, b.d61, b.d90])) },
    { label: 'Transactions', desc: 'Payments and refunds matched to invoices', run: () => downloadCsv('transactions', ['Code', 'Date', 'Customer', 'Invoice', 'Type', 'Method', 'Status'], TRANSACTIONS.map(t => [t.code, t.date, t.customer, t.invoice, t.type, t.method, t.status])) },
    { label: 'Full backup', desc: 'Workspace settings, members and your preferences as JSON.', run: () => downloadJson('locally-backup.json', { workspace: ui.activeWorkspace.name, exportedAt: new Date().toISOString(), customers: CUSTOMERS.length, contracts: CONTRACTS.length, connectedApps: [...ui.connectedApps] }) },
  ];

  return (
    <>
      <SettingTitle title="Imports / Exports" desc="Bring customers or leads in from a spreadsheet or another CRM, and take your data with you any time." />
      <SettingsSection title="Import customers">
        <div className="rounded-panel border border-border p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-panelBg text-textMuted"><Upload className="size-4" /></span>
            <div className="min-w-0 flex-1">
              <div className="text-label font-medium text-textPrimary">Upload a CSV file</div>
              <div className="text-caption text-textMuted">One customer per row, with a header row. You’ll match columns next.</div>
            </div>
            <BorderBtn onClick={() => fileRef.current?.click()}>Choose file</BorderBtn>
            <GhostBtn onClick={() => importFile(new File([''], 'sample-customers.csv'), 12)}>Use a sample file</GhostBtn>
            <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={e => { void importFile(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
        </div>
      </SettingsSection>

      <SettingsSection title="Export">
        <SettingsPanel>
          {exports.map(x => (
            <div key={x.label} className="flex items-center gap-4 px-5 py-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-panelBg text-textMuted">
                {x.label === 'Full backup' ? <FileJson className="size-4" /> : <FileSpreadsheet className="size-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-label font-medium text-textPrimary">{x.label}</div>
                <div className="text-caption text-textMuted">{x.desc}</div>
              </div>
              <BorderBtn onClick={() => { x.run(); ui.toast(`Exported ${x.label.toLowerCase()}${x.label === 'Full backup' ? '' : ' to CSV'}`); }}>
                <Download className="size-3.5" /> {x.label === 'Full backup' ? 'JSON' : 'CSV'}
              </BorderBtn>
            </div>
          ))}
        </SettingsPanel>
      </SettingsSection>

      <SettingsSection title="History">
        {history.length === 0 ? (
          <div className="rounded-panel border border-border px-5 py-8 text-center text-label text-textMuted">No imports yet.</div>
        ) : (
          <SettingsPanel>
            {history.map(h => (
              <div key={h.id} className="flex items-center gap-3 px-5 py-3">
                <FileDown className="size-4 shrink-0 text-textMuted" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-mono text-label font-medium text-textPrimary">{h.file}</div>
                  <div className="text-caption text-textMuted">{h.rows} customers · {h.when}</div>
                </div>
                <GhostBtn onClick={() => ui.navigate('/customers')}>View customers</GhostBtn>
              </div>
            ))}
          </SettingsPanel>
        )}
      </SettingsSection>
    </>
  );
}

/* ---------------- dispatcher ---------------- */
function ComingSoon({ section }: { section: string }) {
  return (
    <>
      <SettingTitle title={section} desc="This setting hasn’t been built in the demo yet." />
      <div className="mt-8 rounded-panel border border-border px-5 py-12 text-center">
        <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-panelBg text-textMuted"><Blocks className="size-5" /></div>
        <div className="mt-3 text-label font-medium text-textPrimary">Nothing to configure here yet</div>
        <div className="mt-1 text-caption text-textMuted">Pick another section from the list, or search for a setting by name.</div>
      </div>
    </>
  );
}

export function SettingsView({ section, onNavigate }: { section: string; onNavigate: (section: string) => void }) {
  switch (section) {
    case 'Profile': return <ProfileView />;
    case 'Preferences': return <PreferencesView />;
    case 'Notifications': return <NotificationsView />;
    case 'People': return <PeopleView onNavigate={onNavigate} />;
    case 'Plans': return <PlansView />;
    case 'Billing': return <BillingView onNavigate={onNavigate} />;
    case 'AI Usage': return <AiUsageView />;
    case 'Security & Permissions': return <SecurityView onNavigate={onNavigate} />;
    case 'Audit Log': return <AuditLogView />;
    case 'Trash': return <TrashView />;
    case 'Sidebar': return <SidebarView />;
    case 'AI Agents': return <AgentsView />;
    case 'API': return <ApiView />;
    case 'Email': return <EmailView />;
    case 'Custom Fields': return <CustomFieldsView />;
    case 'Tags': return <TagsView />;
    case 'Pipeline': return <PipelineView />;
    case 'Quotes': return <QuotesView />;
    case 'Helpdesk': return <HelpdeskView />;
    case 'Contract Stages': return <ContractStagesView />;
    case 'Workflows': return <WorkflowsView />;
    case 'Integrations': return <IntegrationsView onNavigate={onNavigate} />;
    case 'App Library': return <AppLibraryView />;
    case 'Imports / Exports': return <ImportsView />;
    default: return <ComingSoon section={section} />;
  }
}
