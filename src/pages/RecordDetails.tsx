/* ============================================================================
 * Record detail views & drawers for the CRM/Finance tables.
 * Leads, customers, quotes, contracts and tickets open as full-panel record
 * pages (× ‹ › + breadcrumb); invoices, people, documents, workflows, balances
 * and transactions open as slide drawers.
 * ========================================================================== */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowRight, ArrowUpRight, Bell, Building2, Calendar, CalendarClock, ChartColumn, Check,
  ChevronDown, ChevronLeft, ChevronRight, CircleCheck, CircleX, Clock, Copy, Download, Ellipsis, Eye,
  FilePen, FileSignature, FileText, GitFork, Hash, History, Inbox, LifeBuoy, Link2, Lock, Mail,
  Maximize2, MessageSquare, MessageSquareQuote, Minus, NotebookPen, PanelRight, Pen, Phone, Play, Plus,
  ReceiptText, RefreshCw, Reply, RotateCcw, Send, SendHorizontal, SlidersHorizontal, Sparkles, SquareCheck,
  Star, Tag, Timer, Trash2, UserRound, Users, Video, X, Zap,
} from 'lucide-react';
import { PageHeader } from '../components/Chrome';
import { ConfirmDialog, SlideDrawer } from '../components/Overlays';
import { CompanyMark, PersonAvatar, Petal, Pill, TagPill } from '../components/primitives';
import { CONTRACTS, CUSTOMERS, DOCUMENTS, INVOICES, QUOTES, money, type Balance, type Person, type Tx } from '../data';
import { useAppUI } from '../uiContext';
import {
  AnchoredPopover, PLANS, QUEUES, TEAM, type ContractRow, type CustomerRow, type DocRow, type InvoiceRow,
  Tile, type LeadRow, type LeadStage, type QuoteRow, type TicketRow, type WorkflowRow, LEAD_STAGES, STAGE_PROB, STEP_OPTIONS,
} from './TableWizards';

/* ============================================================================
 * Navigation hook — keeps "which record is open" for a table page.
 * ========================================================================== */
export function useRecordNav<T>(items: T[], idOf: (t: T) => string) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const idx = items.findIndex(x => idOf(x) === activeId);
  const current = idx >= 0 ? items[idx] : null;
  const go = useCallback((d: number) => {
    if (!items.length) return;
    setActiveId(prev => {
      const at = items.findIndex(x => idOf(x) === prev);
      const n = at < 0 ? 0 : (at + d + items.length) % items.length;
      return idOf(items[n]);
    });
  }, [items, idOf]);
  return {
    activeId,
    open: setActiveId,
    close: useCallback(() => setActiveId(null), []),
    current,
    prev: useCallback(() => go(-1), [go]),
    next: useCallback(() => go(1), [go]),
  };
}

/* ============================================================================
 * Shared atoms
 * ========================================================================== */
const hashOf = (s: string) => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const parseDate = (s: string) => { const t = Date.parse(s); return Number.isNaN(t) ? null : new Date(t); };
const TODAY = parseDate('Oct 27, 2026 00:00:00')!;
export const daysUntil = (s: string) => { const d = parseDate(s); return d ? Math.round((d.getTime() - TODAY.getTime()) / 86400000) : null; };
const monthsSince = (s: string) => { const d = parseDate(s); return d ? (TODAY.getFullYear() - d.getFullYear()) * 12 + (TODAY.getMonth() - d.getMonth()) : 0; };
const EMAILS_BY_NAME: Record<string, string> = {
  'Veronica Han': 'veronica.han', 'John Harry': 'john.harry', 'Lily Sinh Katty': 'lily.katty', 'Jane Moore': 'jane.moore',
};
const emailFor = (name: string, website: string) => `${EMAILS_BY_NAME[name] ?? name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')}@${website}`;

const navBtn = 'flex size-7 shrink-0 items-center justify-center rounded-md text-textMuted transition-colors hover:bg-panelBg hover:text-textPrimary disabled:opacity-30 disabled:hover:bg-transparent';
const chipBtn = 'inline-flex h-control items-center gap-1.5 whitespace-nowrap rounded-md border border-borderDark bg-appBg px-2.5 text-label text-textPrimary transition-colors hover:bg-panelBg [&>svg]:size-3.5 [&>svg]:text-textMuted';

export function RecBtn({ children, onClick, active, title, className = '', disabled }: {
  children: ReactNode; onClick?: () => void; active?: boolean; title?: string; className?: string; disabled?: boolean;
}) {
  return (
    <button type="button" title={title} disabled={disabled} onClick={onClick} aria-pressed={active}
      className={`${chipBtn} ${active ? 'border-textPrimary bg-panelBg font-medium' : ''} ${className}`}>
      {children}
    </button>
  );
}
export function RecChip({ name, children, onClick }: { name?: string; children?: ReactNode; onClick?: () => void }) {
  const inner = (
    <>
      {name && <CompanyMark name={name} size={14} />}
      <span className="truncate">{children ?? name}</span>
    </>
  );
  const cls = 'inline-flex h-6 max-w-full items-center gap-1.5 rounded-md border border-borderDark bg-appBg pl-1 pr-2 text-caption text-textPrimary';
  return onClick
    ? <button type="button" onClick={onClick} className={`${cls} hover:bg-panelBg`}>{inner}</button>
    : <span className={cls}>{inner}</span>;
}
function PropRow({ icon, label, children, className = '' }: { icon: ReactNode; label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`flex min-h-9 items-center gap-3 py-1.5 text-label ${className}`}>
      <span className="flex w-4 shrink-0 justify-center text-textMuted [&>svg]:size-3.5">{icon}</span>
      <span className="w-[108px] shrink-0 truncate text-textMuted">{label}</span>
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 text-textPrimary">{children}</span>
    </div>
  );
}
function InlineSelect({ value, options, onChange, ariaLabel }: { value: string; options: readonly string[]; onChange: (v: string) => void; ariaLabel: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md px-1 -ml-1 hover:bg-panelBg focus-within:bg-panelBg">
      <select aria-label={ariaLabel} value={value} onChange={e => onChange(e.target.value)}
        className="cursor-pointer appearance-none bg-transparent text-label text-textPrimary outline-none">
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown className="size-3 text-textMuted" />
    </span>
  );
}
function Badge({ children, tone }: { children: ReactNode; tone?: 'green' | 'blue' | 'amber' | 'red' }) {
  const toneCls = tone === 'green' ? 'border-[#a6f4c5] bg-[#ecfdf3] text-[#067647] dark:bg-green-500/10 dark:text-green-400' : 'border-borderDark bg-panelBg text-textMuted';
  return <span className={`inline-flex h-5 shrink-0 items-center rounded-md border px-1.5 text-micro whitespace-nowrap ${toneCls}`}>{children}</span>;
}
function MetricCard({ label, value, badge, desc, children, className = '' }: {
  label: ReactNode; value: ReactNode; badge?: ReactNode; desc?: ReactNode; children?: ReactNode; className?: string;
}) {
  return (
    <div className={`flex min-w-0 flex-col rounded-panel border border-borderDark bg-appBg p-4 ${className}`}>
      <div className="truncate text-label text-textSecondary">{label}</div>
      <div className="mt-2 flex min-w-0 items-center gap-2">
        <span className="truncate text-[22px] leading-7 text-textPrimary">{value}</span>
        {badge}
      </div>
      {desc && <p className="mt-2 line-clamp-2 text-label leading-5 text-textMuted">{desc}</p>}
      {children}
    </div>
  );
}
type TabDef2 = { id: string; label: string; icon: ReactNode; count?: number };
function UnderTabs({ tabs, value, onChange }: { tabs: TabDef2[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="flex h-12 shrink-0 items-center overflow-x-auto border-b border-borderDark px-3 no-scrollbar">
      {tabs.map(t => {
        const on = value === t.id;
        return (
          <button key={t.id} type="button" onClick={() => onChange(t.id)}
            className={`relative flex h-12 shrink-0 items-center gap-1.5 px-2.5 text-label whitespace-nowrap transition-colors ${on ? 'font-medium text-textPrimary after:absolute after:inset-x-2 after:bottom-0 after:h-[2px] after:bg-brand after:content-[""]' : 'text-textSecondary hover:text-textPrimary'}`}>
            <span className="text-textMuted [&>svg]:size-3.5">{t.icon}</span>
            {t.label}
            {t.count !== undefined && <span className="text-caption text-textMuted tabular-nums">{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
function SideTabs({ tabs, value, onChange }: { tabs: { id: string; label: string; icon: ReactNode; count?: number }[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="-mx-4 mt-4 flex shrink-0 border-b border-borderDark px-4">
      {tabs.map(t => {
        const on = value === t.id;
        return (
          <button key={t.id} type="button" onClick={() => onChange(t.id)}
            className={`relative flex h-10 items-center gap-1.5 px-2 text-label whitespace-nowrap ${on ? 'font-medium text-textPrimary after:absolute after:inset-x-0 after:-bottom-px after:h-[2px] after:bg-brand after:content-[""]' : 'text-textSecondary hover:text-textPrimary'}`}>
            <span className="text-textMuted [&>svg]:size-3.5">{t.icon}</span>
            {t.label}
            {t.count !== undefined && <span className="text-caption text-textMuted">{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
type Dot = 'blue' | 'green' | 'red' | 'grey' | 'redOpen' | 'blueOpen';
const DOT: Record<Dot, string> = {
  blue: 'bg-[#2a78d6]', green: 'bg-[#12b76a]', red: 'bg-[#f04438]', grey: 'bg-[#d0d5dd] dark:bg-white/25',
  redOpen: 'border-2 border-[#f04438] bg-appBg', blueOpen: 'border-2 border-[#2a78d6] bg-appBg',
};
function Timeline({ items }: { items: { title: ReactNode; sub?: ReactNode; right?: ReactNode; dot?: Dot; muted?: boolean }[] }) {
  return (
    <div>
      {items.map((it, i) => (
        <div key={i} className={`relative flex gap-3 pb-4 last:pb-0 ${it.muted ? 'opacity-60' : ''}`}>
          {i < items.length - 1 && <span className="absolute top-4 bottom-0 left-[3.5px] w-px bg-borderDark" />}
          <span className={`relative mt-1 size-2 shrink-0 rounded-full ${DOT[it.dot ?? 'grey']}`} />
          <div className="min-w-0 flex-1">
            <div className="text-label text-textPrimary">{it.title}</div>
            {it.sub && <div className="mt-0.5 text-caption text-textMuted">{it.sub}</div>}
          </div>
          {it.right && <span className="shrink-0 text-caption text-textMuted">{it.right}</span>}
        </div>
      ))}
    </div>
  );
}

/** Full-panel record page: header (× ‹ › breadcrumb) + bordered two-pane body. */
function RecShell({ section, name, icon, onClose, onPrev, onNext, sidebar, children }:
  { section: string; name: string; icon: ReactNode; onClose: () => void; onPrev: () => void; onNext: () => void; sidebar: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col" style={{ animation: 'fade-in .28s cubic-bezier(.16,1,.3,1) both' }}>
      <PageHeader
        icon={
          <>
            <button type="button" onClick={onClose} aria-label="Close record" title="Close" className={navBtn}><X className="size-4" /></button>
            <button type="button" onClick={onPrev} aria-label="Previous record" title="Previous record" className={navBtn}><ChevronLeft className="size-4" /></button>
            <button type="button" onClick={onNext} aria-label="Next record" title="Next record" className={navBtn}><ChevronRight className="size-4" /></button>
          </>
        }
        title={
          <>
            <span className="text-textMuted [&>svg]:size-4">{icon}</span>
            <span className="text-textSecondary">{section}</span>
            <span className="text-textMuted">/</span>
            <span className="truncate font-medium text-textPrimary">{name}</span>
          </>
        }
      />
      <div className="m-2 ml-0 flex min-h-0 flex-1 overflow-hidden rounded-panel border border-borderDark bg-appBg">
        {sidebar}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden border-l border-borderDark">{children}</div>
      </div>
    </div>
  );
}
const asideCls = 'nice-scroll flex w-[342px] shrink-0 flex-col overflow-y-auto p-4';
const scrollCls = 'nice-scroll min-h-0 flex-1 overflow-y-auto p-4';

/* ---------- feeds (activities, emails, tasks, meetings, notes) ---------- */
type FeedItem = { icon: ReactNode; title: string; sub?: string; right?: string; unread?: boolean };
function feedFor(kind: string, c: { company: string; contact: string; owner: string; stage?: string }): FeedItem[] {
  const first = c.contact.split(' ')[0];
  switch (kind) {
    case 'Activities':
      return [
        { icon: <Phone />, title: `Called ${first}`, sub: '14 min · notes added to the record', right: '2:00 PM' },
        { icon: <Mail />, title: `Emailed ${first}`, sub: c.stage ? `Followed up on the ${c.stage.toLowerCase()} stage` : 'Shared the latest summary', right: 'Yesterday' },
        { icon: <GitFork />, title: c.stage ? `Moved to ${c.stage}` : 'Pipeline updated', sub: c.owner, right: 'Oct 24, 2026' },
        { icon: <FileText />, title: 'Note added', sub: 'Jane Moore', right: 'Oct 21, 2026' },
      ];
    case 'Emails':
      return [
        { icon: <Mail />, title: 'Renewal before November 1', sub: `Re: ${c.company} · pricing for next year`, right: '7:55 AM', unread: true },
        { icon: <Mail />, title: 'SSO setup before the kickoff', sub: 'Good idea — have an Okta admin on the call and the list ready…', right: 'Yesterday' },
        { icon: <Mail />, title: 'Contract extension: two options', sub: `${first} has gone through the terms and is happy with them…`, right: 'Oct 24, 2026' },
      ];
    case 'Tasks':
      return [
        { icon: <SquareCheck />, title: 'Send the order form', sub: 'Due tomorrow', right: 'Open' },
        { icon: <SquareCheck />, title: 'Prepare the QBR deck', sub: 'Due Friday', right: 'Open' },
        { icon: <SquareCheck />, title: 'Confirm seats and billing', sub: 'Done yesterday', right: 'Done' },
      ];
    case 'Meetings':
      return [
        { icon: <Video />, title: 'Quarterly check-in', sub: 'Thu · 2:00 PM – 2:30 PM', right: 'Upcoming' },
        { icon: <Video />, title: 'Product demo', sub: 'Oct 20 · 4:00 PM – 4:45 PM', right: 'Done' },
      ];
    case 'Notes':
      return [
        { icon: <Sparkles />, title: 'Discovery call · notes', sub: `${c.company} confirmed their priorities for the next quarter and asked for two admin seats.`, right: 'Rune' },
        { icon: <FileText />, title: 'How they like to work', sub: `${first} prefers short emails and a call for anything about a small change.`, right: 'Jane Moore' },
      ];
    default:
      return [];
  }
}
function FeedList({ kind, ctx, empty }: { kind: string; ctx: { company: string; contact: string; owner: string; stage?: string }; empty?: ReactNode }) {
  const items = useMemo(() => feedFor(kind, ctx), [kind, ctx.company, ctx.contact, ctx.owner, ctx.stage]);
  const [done, setDone] = useState<Set<number>>(new Set());
  if (kind === 'Tasks') {
    return (
      <div className="overflow-hidden rounded-panel border border-borderDark">
        {items.map((it, i) => {
          const on = done.has(i);
          return (
            <button key={i} type="button" onClick={() => setDone(prev => { const n = new Set(prev); if (n.has(i)) n.delete(i); else n.add(i); return n; })}
              className="flex h-11 w-full items-center gap-3 border-b border-borderDark px-4 text-left last:border-b-0 hover:bg-panelBg/60">
              <input type="checkbox" readOnly className="crm-check pointer-events-none" checked={on} />
              <span className={`flex-1 truncate text-label text-textPrimary ${on ? 'text-textMuted line-through' : ''}`}>{it.title}</span>
              <span className="text-caption text-textMuted">{it.sub}</span>
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-panel border border-borderDark">
      {items.length === 0 && (empty ?? <div className="px-4 py-8 text-center text-label text-textMuted">Nothing here yet</div>)}
      {items.map((it, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-borderDark px-4 py-2.5 last:border-b-0 hover:bg-panelBg/60">
          <span className="relative text-textMuted [&>svg]:size-4">{it.icon}{it.unread && <span className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-[#2a78d6]" />}</span>
          <span className="min-w-0 flex-1 truncate text-label text-textPrimary">{it.title}<span className="text-textMuted"> · {it.sub}</span></span>
          <span className="shrink-0 text-caption text-textMuted">{it.right}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- dot-grid canvas with zoom (quotes + invoices) ---------- */
function ZoomPaper({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const [zoom, setZoom] = useState(1);
  const btn = 'flex size-8 items-center justify-center rounded-lg border border-borderDark bg-appBg text-textSecondary shadow-sm transition-colors hover:bg-panelBg hover:text-textPrimary';
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <div aria-hidden="true" className="dot-grid absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_85%)]" />
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-1.5">
        <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => setZoom(z => Math.min(1.6, +(z + 0.1).toFixed(2)))} className={btn}><Plus className="size-4" /></button>
        <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => setZoom(z => Math.max(0.5, +(z - 0.1).toFixed(2)))} className={btn}><Minus className="size-4" /></button>
        <button type="button" aria-label="Fit to screen" title="Fit" onClick={() => setZoom(1)} className={btn}><Maximize2 className="size-3.5" /></button>
      </div>
      <div className="nice-scroll relative min-h-0 flex-1 overflow-auto p-10">
        <div className="mx-auto w-fit transition-[zoom] duration-200" style={{ zoom }}>{children}</div>
      </div>
      {footer}
    </div>
  );
}
const paperCls = 'w-[660px] max-w-full rounded-md border border-borderDark bg-appBg p-10 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.35)] dark:shadow-[0_30px_70px_-30px_rgba(0,0,0,0.9)]';
const kLabel = 'text-caption text-textMuted';
const kValue = 'text-label text-textPrimary';

/* ---------- quote maths (sample rows carry only a total) ---------- */
export function solveQuote(total: number, title: string): { plan: string; seats: number; price: number; discount: number } {
  const plan = PLANS.find(p => title.startsWith(p.name))?.name ?? 'Growth';
  const price = PLANS.find(p => p.name === plan)!.price;
  for (const d of [0, 0.05, 0.1, 0.12, 0.15, 0.2]) {
    const seats = total / (1 - d) / price;
    if (Math.abs(seats - Math.round(seats)) < 0.02 && seats >= 1) return { plan, seats: Math.round(seats), price, discount: Math.round(d * 100) };
  }
  return { plan, seats: 1, price: total, discount: 0 };
}
export function QuotePaper({ quote, version }: { quote: QuoteRow; version?: string }) {
  const gross = quote.seats * quote.price;
  const discountAmt = Math.round(gross * quote.discount / 100);
  const contact = CUSTOMERS.find(c => c.name === quote.customer);
  const signer = contact?.founder ?? quote.customer;
  return (
    <div className={paperCls}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[26px] leading-8 font-medium text-textPrimary">Quote</div>
          <div className="mt-0.5 text-label text-textMuted">{quote.title}</div>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-label text-textSecondary">Locally inc. <Tile name="Locally inc." size={32} /></div>
      </div>
      <div className="mt-7 grid grid-cols-2 gap-6">
        <div>
          <div className={kLabel}>Prepared for</div>
          <div className="mt-1.5 font-medium text-textPrimary">{quote.customer}</div>
          <div className={`${kLabel} mt-0.5`}>{signer} · Procurement Lead</div>
          <div className={kLabel}>{emailFor(signer, contact?.website ?? 'summit.com')}</div>
        </div>
        <div className="grid grid-cols-[88px_1fr] gap-x-3 gap-y-1">
          <span className={kLabel}>Quote no.</span><span className={kValue}>{quote.code}{version ? ` · ${version}` : ''}</span>
          <span className={kLabel}>Issued</span><span className={kValue}>{quote.sent === 'Not sent' ? 'Not sent yet' : quote.sent}</span>
          <span className={kLabel}>Valid until</span><span className={kValue}>{quote.valid}</span>
          <span className={kLabel}>Billing</span><span className={kValue}>Billed yearly</span>
        </div>
      </div>
      <div className="mt-7 text-[19px] leading-7 text-textPrimary">{money(quote.total)}.00 USD, valid until {quote.valid}</div>
      <div className="mt-5 border-t border-borderDark">
        <div className="grid grid-cols-[1fr_72px_96px_110px] border-b border-borderDark py-2 text-caption text-textMuted">
          <span>Description</span><span className="text-right">Qty</span><span className="text-right">Price</span><span className="text-right">Amount</span>
        </div>
        <div className="grid grid-cols-[1fr_72px_96px_110px] items-center py-3">
          <span><span className="font-medium text-textPrimary">{quote.plan} plan</span><span className={`${kLabel} block mt-0.5`}>{quote.seats} seats · 12 months</span></span>
          <span className="text-right text-textPrimary tabular-nums">{quote.seats}</span>
          <span className="text-right text-textPrimary tabular-nums">{quote.price}</span>
          <span className="text-right text-textPrimary tabular-nums">${gross.toLocaleString('en-US')}.00</span>
        </div>
      </div>
      <div className="mt-3 flex flex-col items-end gap-1.5 text-label">
        <span className="flex w-[260px] justify-between"><span className={kLabel}>Subtotal</span><span className="text-textPrimary tabular-nums">${gross.toLocaleString('en-US')}.00</span></span>
        {quote.discount > 0 && <span className="flex w-[260px] justify-between"><span className={kLabel}>Discount {quote.discount}%</span><span className="text-textPrimary tabular-nums">−${discountAmt.toLocaleString('en-US')}.00</span></span>}
        <span className="flex w-[260px] justify-between border-t border-borderDark pt-1.5"><span className="font-medium text-textPrimary">Total</span><span className="font-medium text-textPrimary tabular-nums">${quote.total.toLocaleString('en-US')}.00</span></span>
      </div>
      <div className="mt-6 border-t border-borderDark pt-4">
        <div className={kLabel}>Terms</div>
        <p className="mt-1 text-label leading-5 text-textSecondary">Prices are in US dollars and exclude any tax that applies. Seats are billed for the full term from the start date. This quote is valid until the date shown and becomes a binding order once accepted and signed.</p>
      </div>
      <div className="mt-8 flex items-end justify-between border-t border-borderDark pt-4">
        <div><div className={kLabel}>Accepted by</div><div className="mt-6 w-56 border-t border-borderDark" /></div>
        <div className="text-right"><div className={kLabel}>For Locally inc.</div><div className="mt-1 text-label font-medium text-textPrimary">{quote.owner}</div></div>
      </div>
    </div>
  );
}

/* ---------- invoice maths ---------- */
const BANK = { name: 'First Republic', account: '0042 1188', routing: '321081569' };
function invoiceItems(inv: InvoiceRow): InvoiceRow['items'] {
  if (inv.items?.length) return inv.items;
  const plan = /CT-1013|CT-1020|CT-1003/.test(inv.contract) ? 'Starter' : 'Growth';
  return [{ desc: `${plan} plan · 7 seats`, qty: 1, rate: inv.amount, note: `Quarterly billing for ${plan.toLowerCase()} plan subscription` }];
}
export function InvoicePaper({ inv }: { inv: InvoiceRow }) {
  const customer = CUSTOMERS.find(c => c.name === inv.customer);
  const contact = inv.contact ?? customer?.founder ?? 'John Harry';
  const items = invoiceItems(inv);
  const city = customer?.location ?? 'San Francisco, United States';
  const sub = inv.items?.length ? 'One-off invoice' : /Starter/.test(items[0]?.desc ?? '') ? 'Quarterly invoice · Starter plan' : 'Quarterly invoice · Growth plan';
  const dueDate = inv.due || inv.issued;
  return (
    <div className="w-[492px] max-w-full rounded-md border border-borderDark bg-appBg p-7 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.35)] dark:shadow-[0_30px_70px_-30px_rgba(0,0,0,0.9)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-[24px] leading-7 font-medium text-textPrimary">Invoice</div>
          <div className="mt-0.5 text-label text-textMuted">{sub}</div>
          <div className="mt-5 grid grid-cols-[80px_1fr] gap-x-3 gap-y-1">
            <span className={kLabel}>Invoice no.</span><span className={kValue}>{inv.code}</span>
            <span className={kLabel}>Issued</span><span className={kValue}>{inv.issued}</span>
            <span className={kLabel}>Due</span><span className={kValue}>{numTerms(inv.terms)} days · {dueDate}</span>
          </div>
        </div>
        <Tile name={inv.customer} size={36} />
      </div>
      <div className="mt-6 grid grid-cols-2 gap-5">
        <div>
          <div className={kLabel}>From</div>
          <div className="mt-1 font-medium text-textPrimary">Locally inc.</div>
          <div className={`${kLabel} mt-0.5 leading-5`}>billing@locally.com<br />548 Market Street<br />San Francisco, CA 94104<br />United States</div>
        </div>
        <div>
          <div className={kLabel}>Bill to</div>
          <div className="mt-1 font-medium text-textPrimary">{inv.customer}</div>
          <div className={`${kLabel} mt-0.5 leading-5`}>{emailFor(contact, customer?.website ?? 'summit.com')}<br />{city}</div>
        </div>
      </div>
      <div className="mt-6 text-[18px] leading-7 text-textPrimary">{money(inv.amount)}.00 USD due {dueDate}</div>
      <div className="mt-4 border-t border-borderDark">
        <div className="grid grid-cols-[1fr_44px_64px_84px] border-b border-borderDark py-2 text-caption text-textMuted">
          <span>Description</span><span className="text-right">Qty</span><span className="text-right">Rate</span><span className="text-right">Amount</span>
        </div>
        {items.map((l, i) => (
          <div key={i} className="grid grid-cols-[1fr_44px_64px_84px] items-center border-b border-borderDark py-2.5 last:border-b-0">
            <span><span className="font-medium text-textPrimary">{l.desc}</span>{l.note && <span className={`${kLabel} block mt-0.5`}>{l.note}</span>}</span>
            <span className="text-right text-textPrimary tabular-nums">{l.qty}</span>
            <span className="text-right text-textPrimary tabular-nums">{l.rate.toLocaleString('en-US')}</span>
            <span className="text-right text-textPrimary tabular-nums">${(l.qty * l.rate).toLocaleString('en-US')}.00</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-col items-end gap-1.5 text-label">
        <span className="flex w-[210px] justify-between"><span className={kLabel}>Subtotal</span><span className="text-textPrimary tabular-nums">${inv.amount.toLocaleString('en-US')}.00</span></span>
        <span className="flex w-[210px] justify-between border-t border-borderDark pt-1.5"><span className="font-medium text-textPrimary">Total</span><span className="font-medium text-textPrimary tabular-nums">${inv.amount.toLocaleString('en-US')}.00</span></span>
      </div>
      <div className="mt-6 border-t border-borderDark pt-4">
        <div className={kLabel}>Payment details</div>
        <div className="mt-1 text-label leading-5 text-textSecondary">
          Bank: {BANK.name} · Account {BANK.account} · Routing {BANK.routing}<br />Reference: {inv.contract}
        </div>
      </div>
    </div>
  );
}
const numTerms = (t?: string) => Number((t ?? 'Net 30').replace(/\D/g, '')) || 30;

/* ============================================================================
 * 1. Lead detail
 * ========================================================================== */
const stageTone: Record<LeadStage, 'blue' | 'amber' | 'violet' | 'grey'> = { Qualified: 'blue', Negotiation: 'amber', Proposal: 'violet', New: 'grey' };
export function LeadDetailView({ lead, quotes, onPatch, onDelete, onClose, onPrev, onNext, onQuote }:
  { lead: LeadRow; quotes: QuoteRow[]; onPatch: (p: Partial<LeadRow>) => void; onDelete: () => void; onClose: () => void; onPrev: () => void; onNext: () => void; onQuote: () => void }) {
  const ui = useAppUI();
  const [side, setSide] = useState('details');
  const [tab, setTab] = useState('Overview');
  const [confirm, setConfirm] = useState(false);
  const stageIdx = LEAD_STAGES.indexOf(lead.stage);
  const plan = lead.value >= 60000 ? 'Enterprise' : lead.value >= 20000 ? 'Scale' : lead.value >= 5000 ? 'Growth' : 'Starter';
  const seats = Math.max(1, Math.round(lead.value / (PLANS.find(p => p.name === plan)!.price)));
  const weighted = Math.round(lead.value * lead.prob / 100);
  const code = `LD-${1010 + (hashOf(lead.company) % 980)}`;
  const status = lead.won ? <Pill tone="green" dot>Won</Pill> : lead.lost ? <Pill tone="red" dot>Lost</Pill> : <Pill tone={stageTone[lead.stage]} dot>{lead.stage}</Pill>;
  const ctx = { company: lead.company, contact: lead.contact, owner: lead.owner, stage: lead.stage };
  const moveStage = (st: LeadStage) => {
    if (st === lead.stage) return;
    onPatch({ stage: st, prob: STAGE_PROB[st], won: false, lost: false, last: 'Just now', history: [...lead.history, { stage: st, by: 'Jane Moore', on: 'Just now' }] });
    ui.toast(`${lead.company} moved to ${st}`);
  };
  const reopen = () => {
    onPatch({ won: false, lost: false, prob: STAGE_PROB[lead.stage], history: [...lead.history, { stage: `Reopened in ${lead.stage}`, by: 'Jane Moore', on: 'Just now' }] });
    ui.toast(`${lead.company} reopened`);
  };
  const sidebar = (
    <aside className={asideCls}>
      <Tile name={lead.company} size={48} />
      <h1 className="mt-4 text-heading leading-6 font-medium text-textPrimary">{lead.company}</h1>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        <span className="text-caption text-textMuted">{code}</span>{status}{lead.upsell && <TagPill>Upsell</TagPill>}
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        <RecBtn onClick={() => ui.navigate('/emails')}><Mail /> Email</RecBtn>
        <RecBtn onClick={onQuote}><FilePen /> Quote</RecBtn>
        <RecBtn onClick={() => ui.openNewTask({ title: lead.next, company: lead.company, linked: `Lead · ${lead.company}` })}><Plus /> Task</RecBtn>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        <RecBtn onClick={() => ui.openQuickChat('rune', `Summarise the ${lead.company} lead before my call`)}><Sparkles /> Summarise</RecBtn>
        <RecBtn active={Boolean(lead.favorite)} onClick={() => { onPatch({ favorite: !lead.favorite }); ui.toast(lead.favorite ? 'Removed from favorites' : 'Added to favorites'); }}>
          <Star className={lead.favorite ? 'fill-[#f79009] text-[#f79009]' : ''} /> Favorite
        </RecBtn>
      </div>
      <SideTabs value={side} onChange={setSide} tabs={[
        { id: 'details', label: 'Details', icon: <RowsGlyph /> },
        { id: 'contacts', label: 'Contacts', icon: <UserRound /> },
      ]} />
      {side === 'details' ? (
        <div className="mt-3">
          <PropRow icon={<Building2 />} label="Customer"><RecChip name={lead.company} /></PropRow>
          <PropRow icon={<CircleDollarSignIcon />} label="Value">{money(lead.value)} <span className="text-textMuted">/ yr</span></PropRow>
          <PropRow icon={<LayersGlyph />} label="Plan">{plan} · {seats} seats</PropRow>
          <PropRow icon={<GaugeGlyph />} label="Probability">
            <span className="h-[3px] w-12 overflow-hidden rounded-full bg-[#eaecf0] dark:bg-white/10"><span className="block h-full bg-series1 transition-[width] duration-300" style={{ width: `${lead.prob}%` }} /></span>
            <span className="text-textSecondary tabular-nums">{lead.prob}%</span>
          </PropRow>
          <PropRow icon={<Calendar />} label="Expected close"><span className="tabular-nums">{lead.close}</span></PropRow>
          <PropRow icon={<TargetGlyph />} label="Source">{lead.source}</PropRow>
          <PropRow icon={<UserRound />} label="Owner"><PersonAvatar name={lead.owner} size={18} />{lead.owner}</PropRow>
          <PropRow icon={<Clock />} label="Created"><span className="tabular-nums">{lead.created}</span></PropRow>
          <button type="button" onClick={() => setConfirm(true)} className="mt-3 flex h-8 items-center gap-1.5 rounded-md px-2 text-label text-textMuted transition-colors hover:bg-[#fef3f2] hover:text-destructive dark:hover:bg-red-500/10">
            <Trash2 className="size-3.5" /> Delete lead
          </button>
        </div>
      ) : (
        <div className="mt-3 overflow-hidden rounded-panel border border-borderDark">
          {[{ n: lead.contact, r: lead.role }, { n: 'Oliver Tanaka', r: 'IT Lead' }].map(p => (
            <div key={p.n} className="flex items-center gap-3 border-b border-borderDark px-3 py-2.5 last:border-b-0">
              <PersonAvatar name={p.n} size={28} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-label font-medium text-textPrimary">{p.n}</div>
                <div className="truncate text-caption text-textMuted">{p.r} · {lead.company}</div>
              </div>
              <button type="button" aria-label={`Email ${p.n}`} onClick={() => ui.toast(`Drafting an email to ${p.n}`)} className={navBtn}><Mail className="size-3.5" /></button>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
  const tabs: TabDef2[] = [
    { id: 'Overview', label: 'Overview', icon: <ChartColumn /> },
    { id: 'Quotes', label: 'Quotes', icon: <FileText />, count: quotes.length },
    { id: 'Activities', label: 'Activities', icon: <GitFork /> },
    { id: 'Emails', label: 'Emails', icon: <Mail />, count: feedFor('Emails', ctx).length },
    { id: 'Tasks', label: 'Tasks', icon: <SquareCheck />, count: feedFor('Tasks', ctx).length },
    { id: 'Meetings', label: 'Meetings', icon: <Video />, count: feedFor('Meetings', ctx).length },
    { id: 'Notes', label: 'Notes', icon: <NotebookPen />, count: feedFor('Notes', ctx).length },
  ];
  return (
    <>
      <RecShell section="Leads" name={lead.company} icon={<CircleDotGlyph />} onClose={onClose} onPrev={onPrev} onNext={onNext} sidebar={sidebar}>
        <UnderTabs tabs={tabs} value={tab} onChange={setTab} />
        <div className={scrollCls}>
          {tab === 'Overview' && (
            <>
              <div className="rounded-panel border border-borderDark p-4">
                <div className="grid grid-cols-5 gap-1.5">
                  {[...LEAD_STAGES, 'Won'].map((st, i) => {
                    const on = i <= stageIdx && !lead.lost;
                    return (
                      <button key={st} type="button" disabled={i === 4} onClick={() => moveStage(st as LeadStage)} aria-label={`Move to ${st}`}
                        className="group/st flex flex-col gap-2 text-left disabled:cursor-default">
                        <span className={`h-1 rounded-full transition-colors duration-300 ${i === 4 ? (lead.won ? 'bg-[#12b76a]' : 'bg-kbdBg') : on ? 'bg-textPrimary' : 'bg-kbdBg group-hover/st:bg-textMuted/50'}`} />
                        <span className={`text-caption whitespace-nowrap ${i === stageIdx ? 'text-textPrimary' : 'text-textMuted'}`}>{st}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { onPatch({ won: true, lost: false, prob: 100 }); ui.toast(`${lead.company} marked as won`); }} disabled={lead.won}
                      className={`inline-flex h-control items-center gap-1.5 rounded-md px-3 text-label font-medium transition-opacity ${lead.won ? 'border border-[#a6f4c5] bg-[#ecfdf3] text-[#067647] dark:bg-green-500/10 dark:text-green-400' : 'bg-brand text-brandFg hover:opacity-90'}`}>
                      <CircleCheck className="size-3.5" />{lead.won ? 'Won' : 'Mark won'}
                    </button>
                    <button type="button" onClick={() => { onPatch({ lost: true, won: false }); ui.toast(`${lead.company} marked as lost`); }} disabled={lead.lost}
                      className={`inline-flex h-control items-center gap-1.5 rounded-md px-3 text-label transition-colors ${lead.lost ? 'border border-[#fecdca] bg-[#fef3f2] text-[#b42318] dark:bg-red-500/10 dark:text-red-400' : 'text-textSecondary hover:bg-panelBg hover:text-textPrimary'}`}>
                      <CircleX className="size-3.5" />{lead.lost ? 'Lost' : 'Mark lost'}
                    </button>
                    {(lead.won || lead.lost) && <button type="button" onClick={reopen} className="inline-flex h-control items-center gap-1.5 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"><RotateCcw className="size-3.5" /> Reopen</button>}
                  </div>
                  <span className="text-caption text-textMuted">Click a stage to move the lead there</span>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4 xl:grid-cols-4">
                <MetricCard label="Value" value={<span className="tabular-nums">{money(lead.value)}</span>} desc={`${plan} · ${seats} seats`} />
                <MetricCard label="Weighted" value={<span className="tabular-nums">{money(weighted)}</span>} desc={`${lead.prob}% probability`} />
                <MetricCard label="Days open" value="16" desc={`Since ${lead.created}`} />
                <MetricCard label="Last activity" value={lead.last} desc={lead.last === 'Today' ? '2:00 PM' : 'Email · ' + lead.owner} />
              </div>
              <div className="mt-4 rounded-panel border border-borderDark p-4">
                <div className="flex items-center gap-2 text-label text-textSecondary"><GitFork className="size-3.5" /> Next step<span className="flex-1" /><button type="button" aria-label="Edit next step" onClick={() => ui.openNewTask({ title: lead.next, company: lead.company })} className={navBtn}><Pen className="size-3.5" /></button></div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-[15px] leading-6 text-textPrimary">{lead.next} <span className="text-label text-textMuted">Due Oct 28, 2026</span></div>
                  <RecBtn onClick={() => ui.openNewTask({ title: lead.next, company: lead.company, linked: `Lead · ${lead.company}` })}><SquareCheck /> Make it a task</RecBtn>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-label text-textSecondary">Stage history</span>
                <button type="button" onClick={() => setTab('Activities')} className="flex items-center gap-1 text-label text-textSecondary hover:text-textPrimary"><ArrowUpDownGlyph /> All activity</button>
              </div>
              <div className="mt-3 rounded-panel border border-borderDark p-4">
                <Timeline items={[...lead.history].reverse().map((h, i, arr) => ({
                  title: h.stage.startsWith('Reopened') ? 'Reopened' : `Moved to ${h.stage}`, sub: undefined, right: `${h.by} · ${h.on}`, dot: i === 0 ? 'blue' : 'grey', muted: i === arr.length - 1,
                }))} />
              </div>
            </>
          )}
          {tab === 'Quotes' && (quotes.length
            ? <div className="overflow-hidden rounded-panel border border-borderDark">{quotes.map(q => <QuoteRowLine key={q.code} q={q} onOpen={() => ui.toast(`Opening ${q.code}`)} />)}</div>
            : <EmptyState title="No quotes yet" sub="Write one from the Quote button above." action="New quote" onAction={onQuote} />)}
          {tab !== 'Overview' && tab !== 'Quotes' && <FeedList kind={tab} ctx={ctx} />}
        </div>
      </RecShell>
      <ConfirmDialog
        open={confirm} onClose={() => setConfirm(false)} title="Delete this lead?" destructive confirmLabel="Delete lead"
        description={`${lead.company} and its stage history will be removed from the pipeline.`}
        onConfirm={onDelete}
      />
    </>
  );
}
function QuoteRowLine({ q, onOpen }: { q: QuoteRow; onOpen: () => void }) {
  const tone = q.status === 'Draft' ? 'grey' as const : q.status === 'Sent' ? 'blue' as const : q.status === 'Accepted' ? 'green' as const : 'violet' as const;
  return (
    <button type="button" onClick={onOpen} className="flex h-11 w-full items-center gap-3 border-b border-borderDark px-4 text-left last:border-b-0 hover:bg-panelBg/60">
      <span className="w-24 shrink-0 text-label tabular-nums text-textSecondary">{q.code}</span>
      <span className="min-w-0 flex-1 truncate text-label text-textPrimary">{q.title}</span>
      <Pill tone={tone} dot>{q.status}</Pill>
      <span className="w-20 text-right text-label text-textPrimary tabular-nums">{money(q.total)}</span>
    </button>
  );
}
function EmptyState({ title, sub, action, onAction }: { title: string; sub: string; action?: string; onAction?: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-panel border border-dashed border-borderDark px-6 py-10 text-center">
      <span className="text-label font-medium text-textPrimary">{title}</span>
      <span className="mt-1 text-caption text-textMuted">{sub}</span>
      {action && <button type="button" onClick={onAction} className="mt-4 inline-flex h-control items-center gap-1.5 rounded-md border border-borderDark px-2.5 text-label text-textPrimary hover:bg-panelBg"><Plus className="size-3.5" />{action}</button>}
    </div>
  );
}
/* small glyphs that lucide 0.469 lacks */
function RowsGlyph() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><rect x="3.5" y="5" width="17" height="14" rx="2.5" /><path d="M3.5 10h17M3.5 14.5h17" /></svg>; }
function LayersGlyph() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="m12 3.5 8.5 4.7L12 12.9 3.5 8.2 12 3.5Z" /><path d="m4.2 12.3 7.8 4.3 7.8-4.3M4.2 16.2l7.8 4.3 7.8-4.3" /></svg>; }
function GaugeGlyph() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M4.3 17.5a8.5 8.5 0 1 1 15.4 0" /><path d="m12 13.5 3.6-4.6" /><circle cx="12" cy="14" r="1.3" /></svg>; }
function CircleDollarSignIcon() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="12" r="8.5" /><path d="M14.2 9.6c-.5-.7-1.3-1-2.2-1-1.2 0-2.1.6-2.1 1.6 0 2.4 4.6 1 4.6 3.5 0 1-1 1.7-2.3 1.7-1 0-1.9-.4-2.4-1.2M12 7.2v1.4M12 15.4v1.4" /></svg>; }
function TargetGlyph() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></svg>; }
function CircleDotGlyph() { return <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="2.2" fill="currentColor" /></svg>; }
function ArrowUpDownGlyph() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M7 4v14m0 0-3-3m3 3 3-3M17 20V6m0 0-3 3m3-3 3 3" /></svg>; }
function WorkflowGlyph({ className = 'size-3.5' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="5" r="2.2" /><circle cx="6" cy="19" r="2.2" /><circle cx="18" cy="19" r="2.2" /><path d="M12 7.2V12M12 12 7.2 16.8M12 12l4.8 4.8" /></svg>;
}

/* ============================================================================
 * 2. Customer detail
 * ========================================================================== */
export function CustomerDetailView({ c, onPatch, onClose, onPrev, onNext, onUpsell, onMessage, onEmail, onNote }:
  { c: CustomerRow; onPatch: (p: Partial<CustomerRow>) => void; onClose: () => void; onPrev: () => void; onNext: () => void; onUpsell: () => void; onMessage: () => void; onEmail: () => void; onNote: () => void }) {
  const ui = useAppUI();
  const [side, setSide] = useState('details');
  const [tab, setTab] = useState('Overview');
  const contracts = useMemo(() => CONTRACTS.filter(x => x.customer === c.name), [c.name]);
  const quotes = useMemo(() => QUOTES.filter(x => x.customer === c.name), [c.name]);
  const invoices = useMemo(() => INVOICES.filter(x => x.customer === c.name), [c.name]);
  const files = useMemo(() => DOCUMENTS.filter(d => d.company === c.name), [c.name]);
  const openTickets = c.name === 'Quantum Innovations' ? 4 : hashOf(c.name) % 4;
  const balance = invoices.reduce((a, i) => a + i.amount, 0);
  const paid = Math.round(9000 + (hashOf(c.name) % 9000));
  const ctx = { company: c.name, contact: c.founder, owner: c.owner };
  const foundedYear = Number(c.founded) || 2019;
  const age = 2026 - foundedYear;
  const [fav, setFav] = useState(false);
  const sidebar = (
    <aside className={asideCls}>
      <div className="flex items-start justify-between">
        <Tile name={c.name} size={48} />
        <div className="flex gap-1">
          <button type="button" aria-label="Copy link" title="Copy link" onClick={() => { navigator.clipboard?.writeText(window.location.href).catch(() => {}); ui.toast('Link copied'); }} className={navBtn}><Copy className="size-3.5" /></button>
          <button type="button" aria-label="Open record" title="Expand" onClick={() => ui.toast('Opening in a new tab')} className={navBtn}><ArrowUpRight className="size-3.5" /></button>
        </div>
      </div>
      <h1 className="mt-4 text-heading leading-6 font-medium text-textPrimary">{c.name}</h1>
      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-caption text-textMuted">
        <button type="button" onClick={() => ui.toast(`Opening ${c.website}`)} className="hover:text-textPrimary">{c.website}</button>
        <span className="inline-flex items-center gap-1"><LifeBuoy className="size-3" />{openTickets} open tickets</span>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        <RecBtn onClick={onMessage}><MessageSquare /> Message</RecBtn>
        <RecBtn onClick={onEmail}><Mail /> Email</RecBtn>
        <RecBtn onClick={onNote}><Plus /> Add Note</RecBtn>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        <RecBtn onClick={() => ui.navigate('/network')}><ShareGlyph /> Network</RecBtn>
        <RecBtn active={fav} onClick={() => { setFav(v => !v); ui.toast(fav ? 'Removed from favorites' : 'Added to favorites'); }}><Star className={fav ? 'fill-[#f79009] text-[#f79009]' : ''} /> Favorite</RecBtn>
      </div>
      <SideTabs value={side} onChange={setSide} tabs={[
        { id: 'details', label: 'Details', icon: <Pen /> },
        { id: 'messages', label: 'Messages', icon: <MessageSquare /> },
        { id: 'files', label: 'Files', icon: <FileText />, count: files.length },
      ]} />
      {side === 'details' && (
        <>
          <div className="mt-3">
            <PropRow icon={<Building2 />} label="Legal Name">{c.name}, Inc</PropRow>
            <PropRow icon={<Mail />} label="Email"><span className="truncate">{c.email}</span></PropRow>
            <PropRow icon={<Link2 />} label="Website">{c.website}</PropRow>
            <PropRow icon={<MapPinGlyph />} label="Location">{c.flag} {c.location}</PropRow>
            <PropRow icon={<Calendar />} label="Founded">{MONTHS[Number(c.founded.split('-')[1] ?? 2) - 1] || 'February'} {c.founded.split('-')[0]}</PropRow>
            <PropRow icon={<Users />} label="Founders"><PersonAvatar name={c.founder} size={18} />{c.founder}</PropRow>
            <PropRow icon={<AnchorGlyph />} label="Crunchbase">{c.name}</PropRow>
            <PropRow icon={<Users />} label="Employees">{c.employees}</PropRow>
          </div>
          <div className="-mx-4 mt-2 border-t border-borderDark px-4 pt-4">
            <div className="flex items-center justify-between text-label">
              <span className="flex items-center gap-2 text-textSecondary"><TargetGlyph /> Pipeline</span>
              <button type="button" onClick={onUpsell} className="flex items-center gap-1 text-textSecondary hover:text-textPrimary"><Plus className="size-3.5" /> Upsell lead</button>
            </div>
            <div className="mt-3 text-label text-textSecondary">Won from <RecChip name={c.name} /></div>
            <div className="mt-1 text-caption text-textMuted">Email · Jul 23, 2026</div>
          </div>
          <div className="-mx-4 mt-4 flex items-center justify-between border-t border-borderDark px-4 pt-4 text-label">
            <span className="text-textSecondary">Custom fields</span>
            <button type="button" onClick={() => ui.toast('Custom fields live in Settings → Custom fields')} className="flex items-center gap-1 text-textSecondary hover:text-textPrimary"><SlidersHorizontal className="size-3.5" /> Manage</button>
          </div>
        </>
      )}
      {side === 'messages' && <FeedList kind="Emails" ctx={ctx} empty={<div className="px-4 py-8 text-center text-label text-textMuted">No messages yet</div>} />}
      {side === 'files' && (files.length
        ? <div className="mt-3 overflow-hidden rounded-panel border border-borderDark">{files.map(f => <div key={f.title} className="flex items-center gap-2 border-b border-borderDark px-3 py-2.5 text-label last:border-b-0"><FileText className="size-3.5 text-textMuted" /><span className="truncate text-textPrimary">{f.title}</span><span className="ml-auto text-caption text-textMuted">{f.type}</span></div>)}</div>
        : <div className="mt-3 px-4 py-8 text-center text-label text-textMuted">No files yet</div>)}
    </aside>
  );
  const tabs: TabDef2[] = [
    { id: 'Overview', label: 'Overview', icon: <ChartColumn /> },
    { id: 'Contracts', label: 'Contracts', icon: <FileSignature />, count: contracts.length },
    { id: 'Quotes', label: 'Quotes', icon: <FileText />, count: quotes.length },
    { id: 'Billing', label: 'Billing', icon: <ReceiptText /> },
    { id: 'Tickets', label: 'Tickets', icon: <LifeBuoy />, count: openTickets },
    { id: 'Activities', label: 'Activities', icon: <GitFork /> },
    { id: 'Emails', label: 'Emails', icon: <Mail />, count: 3 },
    { id: 'Tasks', label: 'Tasks', icon: <SquareCheck />, count: 2 },
  ];
  const growthTxt = c.growth === null ? 'New' : `${c.growth > 0 ? '+' : ''}${c.growth.toFixed(2)}%`;
  return (
    <RecShell section="Customers" name={c.name} icon={<Users />} onClose={onClose} onPrev={onPrev} onNext={onNext} sidebar={sidebar}>
      <UnderTabs tabs={tabs} value={tab} onChange={setTab} />
      <div className={scrollCls}>
        {tab === 'Overview' && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-label font-medium text-textPrimary">Overview</span>
              <div className="flex gap-1">
                <RecBtn onClick={() => ui.toast('Cards refreshed')}><RefreshCw /> Refresh</RecBtn>
                <RecBtn onClick={() => ui.toast('Drag cards on the dashboard to reorder them')}><Pen /> Edit Cards</RecBtn>
                <RecBtn onClick={() => ui.toast('Pick a card in Dashboard → Add Card')}><Plus /> Add Card</RecBtn>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <MetricCard label="Response Rate" value="92%" badge={<Badge tone="green">Very Good</Badge>} desc="Response rate indicates the percentage of recipients who respond to emails or surveys, a vital metric for measuring engagement." />
              <MetricCard label="Email Exchange Rate" value="1,198" badge={<Badge>High</Badge>} desc="Email exchange rate reflects the percentage of emails that result in meaningful interactions, like replies, which helps evaluate relationship strength." />
              <MetricCard label="Invoice Amount Sent" value={<span className="tabular-nums">{money(balance || (c.name === 'Heritage Manufacturing' ? 12480 : paid))}</span>} badge={<Badge tone={balance ? undefined : 'green'}>{balance ? 'Balance due' : 'All paid'}</Badge>} desc={`Total of the ${invoices.length || 1} invoice${invoices.length === 1 ? '' : 's'} issued to ${c.name} under its contracts. See the Billing tab for what is still owed.`} />
              <MetricCard label="Growth Rate" value={c.growth === null ? 'New' : <span className={`tabular-nums ${c.growth > 0 ? 'text-[#067647] dark:text-green-400' : 'text-destructive'}`}>{growthTxt}</span>}
                badge={c.growth === null ? <Badge>New customer</Badge> : <Badge tone={c.growth > 0 ? 'green' : undefined}>{c.growth > 0 ? 'Growing' : 'Declining'}</Badge>}
                desc={c.growth === null ? `${c.name} started paying in the last 6 months, so there's nothing earlier to compare with yet.` : `Change in amount invoiced over the last 12 months, based in ${c.location}.`}>
                <SparkSeries seed={hashOf(c.name)} flat={c.growth === null} />
              </MetricCard>
              <MetricCard label="Team Size" value={c.employees} badge={<Badge>B2B</Badge>} desc={`With ${c.employees.replace('-', '–')} employees, ${c.name} is a mid-market account, tagged ${c.tags.length ? c.tags.join(', ') : 'B2B'}.`} />
              <MetricCard label="Company Age" value={<>{age} yrs</>} badge={<Badge>Since {MONTHS[Number(c.founded.split('-')[1] ?? 2) - 1] || 'February'} {c.founded.split('-')[0]}</Badge>} desc={`Founded in ${MONTHS[Number(c.founded.split('-')[1] ?? 2) - 1] || 'February'} ${foundedYear} by ${c.founder} and based in ${c.location}.`} />
            </div>
            <PaymentsChart seed={hashOf(c.name)} onBilling={() => setTab('Billing')} />
          </>
        )}
        {tab === 'Contracts' && (contracts.length
          ? <div className="overflow-hidden rounded-panel border border-borderDark">{contracts.map(x => <RecordLine key={x.code} left={x.code} title={x.name} pill={{ tone: x.status === 'Active' ? 'green' : x.status === 'Expiring' ? 'amber' : x.status === 'Awaiting signature' ? 'blue' : 'grey', label: x.status }} right={money(x.value)} />)}</div>
          : <EmptyState title="No contracts yet" sub="Quotes that get accepted turn up here." />)}
        {tab === 'Quotes' && (quotes.length
          ? <div className="overflow-hidden rounded-panel border border-borderDark">{quotes.map(q => <RecordLine key={q.code} left={q.code} title={q.title} pill={{ tone: q.status === 'Draft' ? 'grey' : q.status === 'Sent' ? 'blue' : 'violet', label: q.status }} right={money(q.total)} />)}</div>
          : <EmptyState title="No quotes yet" sub="Write one from the Quotes page." />)}
        {tab === 'Billing' && <BillingPane c={c} onOpenInvoices={() => ui.navigate('/invoices')} invoices={invoices.map(i => ({ code: i.code, amount: i.amount, due: 'Oct 1, 2026', late: i.dueLabel, status: 'Overdue' as const }))} />}
        {tab === 'Tickets' && <FeedList kind="Activities" ctx={ctx} empty={<div className="px-4 py-8 text-center text-label text-textMuted">No tickets</div>} />}
        {tab === 'Activities' && <FeedList kind="Activities" ctx={ctx} />}
        {tab === 'Emails' && <FeedList kind="Emails" ctx={ctx} />}
        {tab === 'Tasks' && <FeedList kind="Tasks" ctx={ctx} />}
      </div>
    </RecShell>
  );
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function MapPinGlyph() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11Z" /><circle cx="12" cy="10" r="2.2" /></svg>; }
function AnchorGlyph() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="5.5" r="2.2" /><path d="M12 7.7V20M5 13H3.5c0 4 3.8 7 8.5 7s8.5-3 8.5-7H19M8 11.5h8" /></svg>; }
function ShareGlyph() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="18" cy="5" r="2.6" /><circle cx="6" cy="12" r="2.6" /><circle cx="18" cy="19" r="2.6" /><path d="m8.3 10.7 7.4-4.3M8.3 13.3l7.4 4.3" /></svg>; }
function SparkSeries({ seed, flat }: { seed: number; flat?: boolean }) {
  const pts = useMemo(() => Array.from({ length: 14 }, (_, i) => flat ? 12 : 14 + Math.sin(seed + i * 0.9) * 6 + i * (seed % 3 + 1) * 0.9), [seed, flat]);
  const min = Math.min(...pts), max = Math.max(...pts), range = max - min || 1;
  const d = pts.map((p, i) => `${(i / (pts.length - 1)) * 100},${38 - ((p - min) / range) * 30}`).join(' ');
  return (
    <svg viewBox="0 0 104 44" className="mt-3 h-11 w-full" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={d} fill="none" stroke="#98a2b3" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={100} cy={38 - ((pts[pts.length - 1] - min) / range) * 30} r="2.2" fill="#2a78d6" />
    </svg>
  );
}
function PaymentsChart({ seed, onBilling }: { seed: number; onBilling: () => void }) {
  const data = useMemo(() => Array.from({ length: 12 }, (_, i) => 0.3 + 0.7 * Math.abs(Math.sin(seed * 0.37 + i * 1.31))), [seed]);
  const [hover, setHover] = useState<number | null>(null);
  const months = ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
  return (
    <div className="mt-4 rounded-panel border border-borderDark p-4">
      <div className="flex items-center justify-between">
        <span className="text-label font-medium text-textPrimary">Payments per month</span>
        <button type="button" onClick={onBilling} className="flex items-center gap-1 text-label text-textSecondary hover:text-textPrimary">Billing <ArrowRight className="size-3.5" /></button>
      </div>
      <div className="mt-4 flex h-48 gap-3">
        <div className="flex w-9 shrink-0 flex-col justify-between pb-5 text-right text-micro text-textMuted"><span>$20K</span><span>$10K</span><span>$0</span></div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-1 items-end gap-2 border-b border-borderDark pl-1" onMouseLeave={() => setHover(null)}>
            {data.map((v, i) => (
              <button key={i} type="button" aria-label={`${months[i]}: ${money(Math.round(v * 20000))}`} onMouseEnter={() => setHover(i)}
                className="group relative flex h-full flex-1 cursor-default items-end justify-center">
                {hover === i && <span className="absolute -top-7 rounded-md border border-borderDark bg-appBg px-1.5 py-0.5 text-micro text-textPrimary shadow-sm tabular-nums">{money(Math.round(v * 20000))}</span>}
                <span className={`block w-full max-w-10 rounded-t-[3px] bg-[#5b9fe9] transition-[height,opacity] duration-300 dark:bg-[#3987e5] ${hover !== null && hover !== i ? 'opacity-35' : ''}`} style={{ height: `${v * 100}%` }} />
              </button>
            ))}
          </div>
          <div className="flex gap-2 pl-1 pt-1.5">{months.map(m => <span key={m} className="flex-1 text-center text-micro text-textMuted">{m}</span>)}</div>
        </div>
      </div>
    </div>
  );
}
function RecordLine({ left, title, pill, right }: { left: string; title: string; pill: { tone: 'green' | 'amber' | 'blue' | 'grey' | 'violet' | 'red'; label: string }; right: string }) {
  return (
    <div className="flex h-11 items-center gap-3 border-b border-borderDark px-4 last:border-b-0">
      <span className="w-24 shrink-0 text-label text-textSecondary tabular-nums">{left}</span>
      <span className="min-w-0 flex-1 truncate text-label text-textPrimary">{title}</span>
      <Pill tone={pill.tone} dot>{pill.label}</Pill>
      <span className="w-20 text-right text-label text-textPrimary tabular-nums">{right}</span>
    </div>
  );
}
function BillingPane({ c, invoices, onOpenInvoices }: { c: CustomerRow; invoices: { code: string; amount: number; due: string; late: string; status: 'Overdue' | 'Paid' | 'Open' }[]; onOpenInvoices: () => void }) {
  const balance = invoices.reduce((a, i) => a + i.amount, 0);
  const overdue = invoices.filter(i => i.status === 'Overdue').reduce((a, i) => a + i.amount, 0);
  const collected = Math.round(balance * 6.9);
  return (
    <>
      <div className="grid grid-cols-3 gap-4">
        <MetricCard label="Balance" value={<span className="tabular-nums">{money(balance)}</span>} desc={`${invoices.length} unpaid invoice${invoices.length === 1 ? '' : 's'}`} />
        <MetricCard label="Overdue" value={<span className="tabular-nums text-destructive">{money(overdue)}</span>} desc="Oldest 88 days late" />
        <MetricCard label="Collected to Date" value={<span className="tabular-nums">{money(collected)}</span>} desc="Payments minus refunds" />
      </div>
      <div className="mt-4 rounded-panel border border-borderDark p-4">
        <div className="text-label font-medium text-textPrimary">Balance by age</div>
        <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-[#e4e7ec] dark:bg-white/10">
          <span className="bg-[#6da7ec]" style={{ width: `${(balance - overdue) / (balance || 1) * 100}%`}} /><span className="bg-[#256abf]" style={{ width: `${overdue / (balance || 1) * 100}%` }} />
        </div>
        <div className="mt-3 grid grid-cols-5 gap-3">
          {([['Current', balance - overdue, '#6da7ec'], ['1-30 days', 0, '#3987e5'], ['31-60 days', overdue, '#256abf'], ['61-90 days', 0, '#184f95'], ['90+ days', 0, '#0d3866']] as [string, number, string][]).map(([k, v, col]) => (
            <div key={k}><div className="flex items-center gap-1.5 text-caption text-textMuted"><span className="size-2 rounded-[2px]" style={{ background: col }} />{k}</div><div className="mt-0.5 text-label text-textPrimary tabular-nums">{money(v)}</div></div>
          ))}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-label font-medium text-textPrimary">{invoices.length || 8} invoices</span>
        <button type="button" onClick={onOpenInvoices} className="flex items-center gap-1 text-label text-textSecondary hover:text-textPrimary">Open in Invoices <ArrowUpRight className="size-3.5" /></button>
      </div>
      <div className="mt-2 overflow-hidden rounded-panel border border-borderDark">
        <div className="flex h-9 items-center gap-3 border-b border-borderDark px-4 text-caption text-textMuted"><span className="w-24">Invoice</span><span className="flex-1">Contract</span><span className="w-28">Issued</span><span className="w-32">Due</span><span className="w-24 text-right">Amount</span><span className="w-20 text-right">Status</span></div>
        {invoices.map(i => (
          <div key={i.code} className="flex h-10 items-center gap-3 border-b border-borderDark px-4 text-label last:border-b-0">
            <span className="w-24 text-textPrimary tabular-nums">{i.code}</span><span className="flex-1 text-textMuted">{c.name === 'Summit Software Systems' ? 'CT-1003' : c.name === 'Quantum Innovations' ? 'CT-1004' : 'CT-1008'}</span>
            <span className="w-28 text-textSecondary">{i.due}</span><span className="w-32 text-textSecondary">{i.due} <span className="text-textMuted">{i.late}</span></span>
            <span className="w-24 text-right text-textPrimary tabular-nums">{money(i.amount)}</span><span className="w-20 text-right"><Pill tone="red" dot>{i.status}</Pill></span>
          </div>
        ))}
      </div>
      <div className="mt-4 text-label font-medium text-textPrimary">{Math.max(2, invoices.length)} transactions</div>
      <div className="mt-2 overflow-hidden rounded-panel border border-borderDark">
        {invoices.slice(0, 2).map((i, k) => (
          <div key={i.code} className="flex h-10 items-center gap-3 border-b border-borderDark px-4 text-label last:border-b-0">
            <span className="w-24 text-textPrimary tabular-nums">TX-{String(174 - k * 29).padStart(5, '0')}</span><span className="flex-1 text-textSecondary">{k ? 'Aug 26, 2026' : 'Oct 24, 2026'}</span>
            <span className="w-28 text-textMuted tabular-nums">{i.code}</span><span className="w-32 text-textSecondary">{k ? 'ACH via Stripe' : 'Visa •••• 6354'}</span>
            <span className="w-24 text-right text-textPrimary tabular-nums">{money(i.amount)}</span><span className="w-20 text-right"><Pill tone="green">Succeeded</Pill></span>
          </div>
        ))}
      </div>
    </>
  );
}

/* ============================================================================
 * 3. Quote detail
 * ========================================================================== */
const quoteTone: Record<string, 'violet' | 'blue' | 'grey' | 'green' | 'red' | 'amber'> = {
  Viewed: 'violet', 'Viewed ×2': 'violet', Sent: 'blue', Draft: 'grey', Accepted: 'green', Declined: 'red', Expired: 'amber',
};
export function QuoteDetailView({ quote, onPatch, onNewVersion, onClose, onPrev, onNext }:
  { quote: QuoteRow; onPatch: (p: Partial<QuoteRow>) => void; onNewVersion: () => void; onClose: () => void; onPrev: () => void; onNext: () => void }) {
  const ui = useAppUI();
  const [side, setSide] = useState('details');
  const n = Number(quote.version?.slice(1) ?? 1);
  const versions = Array.from({ length: n }, (_, i) => ({ v: `v${i + 1}`, status: (i === n - 1 ? quote.status : (quote.status === 'Draft' ? 'Draft' : 'Viewed')) as QuoteRow['status'], total: Math.round(quote.total * (1 + (n - 1 - i) * 0.049)), on: i === n - 1 }));
  const [sel, setSel] = useState(n - 1);
  useEffect(() => { setSel(n - 1); }, [quote.code, n]);
  const contact = CUSTOMERS.find(c => c.name === quote.customer)?.founder ?? 'Tomás Lindqvist';
  const history = [
    ...(quote.status.startsWith('Viewed') ? [{ t: `Viewed by ${contact}`, d: 'Oct 31, 2026' }] : []),
    ...(quote.sent !== 'Not sent' ? [{ t: 'Sent to the customer', d: quote.sent }] : []),
    { t: `Version v${n} created`, d: quote.sent === 'Not sent' ? 'Today' : quote.sent },
    ...(n > 1 ? [{ t: 'Version v1 created', d: 'Oct 28, 2026' }] : []),
  ];
  const viewer = quote.status.startsWith('Viewed') ? quote.status === 'Viewed ×2' ? `Viewed twice, last on Oct 31, 2026 by ${contact}.` : `Viewed Oct 31, 2026 by ${contact}.` : quote.status === 'Draft' ? 'Not sent yet. Make a new version to change it.' : `Sent ${quote.sent}. Make a new version to change it.`;
  const sidebar = (
    <aside className={asideCls}>
      <span className="flex size-12 items-center justify-center rounded-xl border border-borderDark bg-panelBg/60 text-textMuted"><FilePen className="size-5" /></span>
      <h1 className="mt-4 text-heading leading-6 font-medium text-textPrimary">{quote.title}</h1>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        <span className="text-caption text-textMuted">{quote.code}{quote.version ? ` · ${quote.version}` : ''}</span>
        <Pill tone={quoteTone[quote.status]} dot>{quote.status}</Pill>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        <RecBtn onClick={() => ui.toast(`Reminder queued for ${quote.customer}`)}><Bell /> Remind</RecBtn>
        <RecBtn onClick={onNewVersion}><FilesGlyph /> New version</RecBtn>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        <RecBtn onClick={() => ui.toast(`Opening the proposal page for ${quote.code}`)}><Eye /> Proposal page</RecBtn>
        <RecBtn onClick={() => { navigator.clipboard?.writeText(`https://locally.accordee.app/q/${quote.code.toLowerCase()}`).catch(() => {}); ui.toast('Link copied'); }}><Copy /> Copy link</RecBtn>
      </div>
      <SideTabs value={side} onChange={setSide} tabs={[{ id: 'details', label: 'Details', icon: <RowsGlyph /> }, { id: 'history', label: 'History', icon: <History />, count: history.length }]} />
      {side === 'details' ? (
        <>
          <div className="mt-3">
            <PropRow icon={<TargetGlyph />} label="Lead"><RecChip name={quote.customer} /></PropRow>
            <PropRow icon={<Building2 />} label="Customer"><RecChip name={quote.customer} /></PropRow>
            <PropRow icon={<Mail />} label="Send to"><span className="flex flex-col"><span>{contact}</span><span className="text-caption text-textMuted">{emailFor(contact, 'summit.com')}</span></span></PropRow>
            <PropRow icon={<LayersGlyph />} label="Plan">{quote.plan} · {quote.seats} seats</PropRow>
            <PropRow icon={<CircleDollarSignIcon />} label="Total">{money(quote.total)}{quote.discount ? <><span className="text-textMuted"> · </span><span className="text-[#dc6803]">{money(quote.seats * quote.price)} a year</span></> : null}</PropRow>
            <PropRow icon={<RefreshCw />} label="Billing">Billed yearly</PropRow>
            <PropRow icon={quote.sent === 'Not sent' ? <PencilGlyph /> : <Send />} label={quote.sent === 'Not sent' ? 'Written' : 'Sent'}><span className="tabular-nums">{quote.sent}</span></PropRow>
            <PropRow icon={<CalendarClock />} label="Valid until"><span className={quote.validWarn ? 'text-[#dc6803]' : ''}>{quote.valid}</span></PropRow>
            <PropRow icon={<UserRound />} label="Owner"><PersonAvatar name={quote.owner} size={18} />{quote.owner}</PropRow>
          </div>
          <div className="mt-3 text-label text-textSecondary">Versions</div>
          <div className="mt-2 overflow-hidden rounded-lg border border-borderDark">
            {versions.map((v, i) => (
              <button key={v.v} type="button" onClick={() => setSel(i)} className={`flex h-9 w-full items-center gap-2 border-b border-borderDark px-2.5 text-label last:border-b-0 ${i === sel ? 'bg-panelBg' : 'hover:bg-panelBg/60'}`}>
                <span className="w-6 text-textSecondary">{v.v}</span><Pill tone={quoteTone[v.status]} dot>{v.status}</Pill><span className="ml-auto text-textPrimary tabular-nums">{money(v.total)}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => ui.toast('Quote deleted (undo in the next 30 days)')} className="mt-3 flex h-8 items-center gap-1.5 rounded-md px-2 text-label text-[#b42318] transition-colors hover:bg-[#fef3f2] dark:text-red-400 dark:hover:bg-red-500/10"><Trash2 className="size-3.5" /> Delete quote</button>
        </>
      ) : (
        <div className="mt-4"><Timeline items={history.map(h => ({ title: h.t, right: h.d, dot: 'grey' }))} /></div>
      )}
    </aside>
  );
  return (
    <RecShell section="Quotes" name={`${quote.code}${quote.version ? ` · ${quote.version}` : ''}`} icon={<FileText />} onClose={onClose} onPrev={onPrev} onNext={onNext} sidebar={sidebar}>
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-borderDark px-4">
        <span className="min-w-0 flex-1 truncate text-label text-textSecondary">{viewer}</span>
        <RecBtn onClick={onNewVersion}><FilesGlyph /> New version</RecBtn>
      </div>
      <ZoomPaper>
        <QuotePaper quote={{ ...quote, total: versions[sel].total, status: versions[sel].status }} version={versions[sel].v} />
      </ZoomPaper>
    </RecShell>
  );
}
function FilesGlyph() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M8 8V6.5A2.5 2.5 0 0 1 10.5 4H17a2 2 0 0 1 2 2v9.5" /><rect x="5" y="8" width="12" height="12" rx="2.5" /></svg>; }
function PencilGlyph() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M4 20h4.5L19.5 9a2 2 0 0 0-2.8-2.8L5.5 17 4 20Z" /><path d="m14.5 7.5 2.8 2.8" /></svg>; }

/* ============================================================================
 * 4. Contract detail
 * ========================================================================== */
export function ContractDetailView({ c, onPatch, onClose, onPrev, onNext }:
  { c: ContractRow; onPatch: (p: Partial<ContractRow>) => void; onClose: () => void; onPrev: () => void; onNext: () => void }) {
  const ui = useAppUI();
  const [side, setSide] = useState('details');
  const [tab, setTab] = useState('Overview');
  const [fav, setFav] = useState(false);
  const plan = PLANS.find(p => c.name.startsWith(p.name))?.name ?? 'Support';
  const price = PLANS.find(p => p.name === plan)?.price ?? 0;
  const seats = price ? Math.max(1, Math.round(c.value / price)) : 0;
  const per = c.billing === 'Annual' ? 12 : c.billing === 'Quarterly' ? 3 : 1;
  const periods = c.start === '—' ? 0 : Math.min(8, Math.floor(monthsSince(c.start) / per));
  const each = Math.round(c.value / (12 / per));
  const overdue = INVOICES.filter(i => i.contract === c.code);
  const invoices: { code: string; amount: number; due: string; status: 'Paid' | 'Open' | 'Overdue' }[] = [
    ...Array.from({ length: Math.max(periods - overdue.length, 0) }, (_, i) => ({ code: `INV-${String(3 + i).padStart(5, '0')}`, amount: each, due: shortDate(c.start, i * per), status: 'Paid' as const })),
    ...overdue.map(o => ({ code: o.code, amount: o.amount, due: 'Oct 1, 2026', status: 'Overdue' as const })),
  ];
  const paid = invoices.filter(i => i.status === 'Paid').reduce((a, i) => a + i.amount, 0);
  const open = invoices.filter(i => i.status === 'Open').reduce((a, i) => a + i.amount, 0);
  const late = invoices.filter(i => i.status === 'Overdue').reduce((a, i) => a + i.amount, 0);
  const invoiced = paid + open + late;
  const days = c.renewal === '—' ? null : daysUntil(c.renewal);
  const ctx = { company: c.customer, contact: c.signer ?? 'James Karen Baker', owner: c.owner };
  const lineItems = [
    { t: `${plan === 'Support' ? 'Premium support' : `${plan} plan seats`}${c.billing === 'Annual' ? ' (annual)' : ''}`, s: seats && price ? `${seats} × $${price}` : 'Priority support', v: c.value },
    { t: 'Guided onboarding', s: '1 × included', v: 0 },
    { t: 'Standard support', s: '1 × included', v: 0 },
  ];
  const total = invoiced || 1;
  const sidebar = (
    <aside className={asideCls}>
      <Tile name={c.customer} size={40} />
      <h1 className="mt-4 text-heading leading-6 font-medium text-textPrimary">{c.name}</h1>
      <div className="mt-1 text-caption text-textMuted">{c.code}</div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        <RecBtn onClick={() => ui.openQuickChat('rune', `Summarise contract ${c.code} · ${c.name} with ${c.customer}`)}><Sparkles /> Summarise</RecBtn>
        <RecBtn onClick={() => { ui.toast(`Signature request sent to ${c.signerEmail ?? 'the signer'}`); if (c.status === 'Draft') onPatch({ status: 'Awaiting signature' }); }}><Mail /> Email signer</RecBtn>
        <RecBtn onClick={() => ui.toast(`Downloaded ${c.code}.pdf`)}><Download /> Download</RecBtn>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        <RecBtn active={fav} onClick={() => { setFav(v => !v); ui.toast(fav ? 'Removed from favorites' : 'Added to favorites'); }}><Star className={fav ? 'fill-[#f79009] text-[#f79009]' : ''} /> Favorite</RecBtn>
      </div>
      <SideTabs value={side} onChange={setSide} tabs={[{ id: 'details', label: 'Details', icon: <FileText /> }, { id: 'terms', label: 'Terms', icon: <ScrollGlyph /> }]} />
      {side === 'details' ? (
        <div className="mt-3">
          <PropRow icon={<Building2 />} label="Customer"><RecChip name={c.customer} /></PropRow>
          <PropRow icon={<CircleDot />} label="Status"><Pill tone={c.status === 'Active' ? 'green' : c.status === 'Awaiting signature' ? 'blue' : c.status === 'Expiring' ? 'amber' : 'grey'} dot>{c.status}</Pill></PropRow>
          <PropRow icon={<Timer />} label="Support targets">Reply in 4h · solve in 24h</PropRow>
          <PropRow icon={<LayersGlyph />} label="Plan">{plan}</PropRow>
          <PropRow icon={<Users />} label="Seats">{seats || '—'}</PropRow>
          <PropRow icon={<CircleDollarSignIcon />} label="Annual value"><span className="tabular-nums">{money(c.value)}</span></PropRow>
          <PropRow icon={<RefreshCw />} label="Billing">{c.billing}</PropRow>
          <PropRow icon={<Calendar />} label="Start"><span className="tabular-nums">{c.start}</span></PropRow>
          <PropRow icon={<CalendarClock />} label="Renews"><span className="tabular-nums">{c.renewal}</span>{days !== null && <span className="text-textMuted">in {days} days</span>}</PropRow>
          <PropRow icon={<UserRound />} label="Owner"><PersonAvatar name={c.owner} size={18} />{c.owner}</PropRow>
          <PropRow icon={<Pen />} label="Signer"><RecChip>{c.signer ?? 'James Karen Baker'}</RecChip></PropRow>
        </div>
      ) : (
        <div className="mt-4 space-y-3 text-label leading-5 text-textSecondary">
          <p>This order form is governed by the master services agreement between Locally inc. and {c.customer}. It covers {seats || 'priority'} {plan === 'Support' ? 'support' : `${plan.toLowerCase()} plan seats`} for a term of 12 months from {c.start}.</p>
          <p>Invoices are issued {c.billing.toLowerCase()} in advance and are due within 30 days. {c.autoRenew === false ? 'The contract ends on the renewal date unless both sides agree to extend it.' : 'The contract renews automatically for another term unless either side cancels in writing 30 days before the renewal date.'}</p>
        </div>
      )}
    </aside>
  );
  const tabs: TabDef2[] = [
    { id: 'Overview', label: 'Overview', icon: <ChartColumn /> }, { id: 'Activities', label: 'Activities', icon: <GitFork /> },
    { id: 'Line items', label: 'Line items', icon: <ListGlyph /> }, { id: 'Invoices', label: 'Invoices', icon: <ReceiptText />, count: invoices.length },
    { id: 'Signers', label: 'Signers', icon: <Pen /> }, { id: 'Tickets', label: 'Tickets', icon: <LifeBuoy />, count: 2 },
    { id: 'Tasks', label: 'Tasks', icon: <SquareCheck />, count: 0 }, { id: 'Documents', label: 'Documents', icon: <FileText /> },
  ];
  return (
    <RecShell section="Contracts" name={`${c.code} · ${c.name}`} icon={<FileSignature />} onClose={onClose} onPrev={onPrev} onNext={onNext} sidebar={sidebar}>
      <UnderTabs tabs={tabs} value={tab} onChange={setTab} />
      <div className={scrollCls}>
        {(tab === 'Overview' || tab === 'Invoices' || tab === 'Line items') && (
          <div className="flex items-center justify-between">
            <span className="text-label font-medium text-textPrimary">{tab}</span>
            <div className="flex gap-1">
              <RecBtn onClick={() => ui.toast('Cards refreshed')}><RefreshCw /> Refresh</RecBtn>
              <RecBtn onClick={() => ui.toast('Drag cards on the dashboard to reorder them')}><Pen /> Edit Cards</RecBtn>
              <RecBtn onClick={() => ui.toast('Pick a card in Dashboard → Add Card')}><Plus /> Add Card</RecBtn>
            </div>
          </div>
        )}
        {tab === 'Overview' && (
          <>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <MetricCard label="Annual Value" value={<span className="tabular-nums">{money(c.value)}</span>} badge={<Badge>{plan}</Badge>} desc={`${seats || 'Priority'} ${plan === 'Support' ? 'support' : `seats on the ${plan} plan`}, billed ${c.billing.toLowerCase()}. Line items add up to this amount.`} />
              <MetricCard label="Renewal" value={days === null ? '—' : <>{days} days</>} badge={<Badge>{c.autoRenew === false ? 'Manual' : 'Auto-renew'}</Badge>} desc={days === null ? 'The term starts once the contract is signed.' : `The term ends on ${c.renewal}. Contracts within 60 days of renewal are flagged in amber.`} />
              <MetricCard label="Invoiced to Date" value={<span className="tabular-nums">{money(invoiced)}</span>} badge={<Badge>{invoices.length} invoice{invoices.length === 1 ? '' : 's'}</Badge>} desc="Total of every invoice issued under this contract so far." />
              <MetricCard label="Outstanding" value={<span className={`tabular-nums ${late ? 'text-destructive' : ''}`}>{money(open + late)}</span>} badge={open + late ? <Badge tone={late ? 'green' : undefined}>{late ? 'Overdue' : 'Open'}</Badge> : <Badge tone="green">All paid</Badge>} desc="Open and overdue invoices the customer still owes under this contract." />
            </div>
            <div className="mt-4 rounded-panel border border-borderDark p-4">
              <div className="flex items-center justify-between text-label"><span className="text-textSecondary">Invoices by status</span><span className="text-textPrimary tabular-nums">{money(invoiced)}</span></div>
              <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-kbdBg">
                <span className="bg-[#6ce9a6] transition-[width] duration-500 dark:bg-[#199e70]" style={{ width: `${paid / total * 100}%` }} />
                <span className="bg-[#98a2b3]" style={{ width: `${open / total * 100}%` }} />
                <span className="bg-[#f97066]" style={{ width: `${late / total * 100}%` }} />
              </div>
              <div className="mt-3 flex flex-wrap gap-5 text-caption">
                <span className="flex items-center gap-1.5 text-textMuted"><span className="size-2 rounded-full bg-[#6ce9a6] dark:bg-[#199e70]" />Paid <span className="text-textPrimary tabular-nums">{money(paid)}</span></span>
                <span className="flex items-center gap-1.5 text-textMuted"><span className="size-2 rounded-full bg-[#98a2b3]" />Open <span className="text-textPrimary tabular-nums">{money(open)}</span></span>
                <span className="flex items-center gap-1.5 text-textMuted"><span className="size-2 rounded-full bg-[#f97066]" />Overdue <span className={`tabular-nums ${late ? 'text-destructive' : 'text-textPrimary'}`}>{money(late)}</span></span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <Card title="Invoices" action="View all" onAction={() => setTab('Invoices')}>
                {invoices.slice(0, 3).map(i => (
                  <div key={i.code} className="flex items-start justify-between gap-3 border-b border-borderDark py-2.5 last:border-b-0">
                    <div><div className="text-label text-textPrimary tabular-nums">{money(i.amount)}</div><div className="text-caption text-textMuted tabular-nums">{i.code} · due {i.due}</div></div>
                    <Pill tone={i.status === 'Paid' ? 'green' : 'red'}>{i.status}</Pill>
                  </div>
                ))}
              </Card>
              <Card title="Line items" action="View all" onAction={() => setTab('Line items')}>
                {lineItems.map(l => (
                  <div key={l.t} className="flex items-start justify-between gap-3 border-b border-borderDark py-2.5 last:border-b-0">
                    <div className="min-w-0"><div className="truncate text-label text-textPrimary">{l.t}</div><div className="text-caption text-textMuted">{l.s}</div></div>
                    <span className="text-label text-textPrimary tabular-nums">{money(l.v)}</span>
                  </div>
                ))}
              </Card>
            </div>
          </>
        )}
        {tab === 'Activities' && <FeedList kind="Activities" ctx={ctx} />}
        {tab === 'Line items' && <Card>{lineItems.map(l => <div key={l.t} className="flex items-start justify-between gap-3 border-b border-borderDark py-3 last:border-b-0"><div className="min-w-0"><div className="text-label text-textPrimary">{l.t}</div><div className="text-caption text-textMuted">{l.s}</div></div><span className="text-label text-textPrimary tabular-nums">{money(l.v)}</span></div>)}<div className="flex items-center justify-between pt-3 text-label font-medium text-textPrimary"><span>Total per year</span><span className="tabular-nums">{money(lineItems.reduce((a, l) => a + l.v, 0))}</span></div></Card>}
        {tab === 'Invoices' && <div className="mt-4 overflow-hidden rounded-panel border border-borderDark">{invoices.map(i => <div key={i.code} className="flex h-10 items-center gap-3 border-b border-borderDark px-4 text-label last:border-b-0"><span className="w-24 text-textPrimary tabular-nums">{i.code}</span><span className="flex-1 text-textMuted">CT-… {c.code}</span><span className="w-28 text-textSecondary">Due {i.due}</span><span className="w-20 text-right text-textPrimary tabular-nums">{money(i.amount)}</span><span className="w-20 text-right"><Pill tone={i.status === 'Paid' ? 'green' : 'red'}>{i.status}</Pill></span></div>)}</div>}
        {tab === 'Signers' && <Card>
          <div className="flex items-center gap-3 py-2.5"><PersonAvatar name={c.signer ?? 'James Karen Baker'} size={32} /><div className="flex-1"><div className="text-label font-medium text-textPrimary">{c.signer ?? 'James Karen Baker'}</div><div className="text-caption text-textMuted">{c.signerEmail ?? `signer@${c.customer.split(' ')[0].toLowerCase()}.com`} · signs for {c.customer}</div></div><Pill tone={c.status === 'Active' ? 'green' : 'amber'} dot>{c.status === 'Active' ? 'Signed' : 'Pending'}</Pill></div>
          <div className="flex items-center gap-3 py-2.5"><PersonAvatar name={c.owner} size={32} /><div className="flex-1"><div className="text-label font-medium text-textPrimary">{c.owner}</div><div className="text-caption text-textMuted">Owner on your side</div></div><Pill tone="green">Signed</Pill></div>
        </Card>}
        {tab === 'Tickets' && <FeedList kind="Activities" ctx={ctx} />}
        {tab === 'Tasks' && <EmptyState title="No tasks yet" sub="Add one from the New task button in the sidebar." />}
        {tab === 'Documents' && <EmptyState title="No documents yet" sub="Upload the signed order form from the Documents page." />}
      </div>
    </RecShell>
  );
}
function CircleDot() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="2" fill="currentColor" /></svg>; }
function ScrollGlyph() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M7 4h11a2 2 0 0 1 2 2v13a2 2 0 0 0 2-2" /><path d="M7 4a2 2 0 0 0-2 2v13a2 2 0 0 1-2 2h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2" /><path d="M9 9h7M9 13h7M9 17h4" /></svg>; }
function ListGlyph() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.1M4.5 12h.1M4.5 18h.1" strokeLinecap="round" /></svg>; }
function shortDate(start: string, addMonths: number) {
  const d = parseDate(start);
  if (!d) return '—';
  d.setMonth(d.getMonth() + addMonths);
  return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}
function Card({ title, action, onAction, children }: { title?: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <div className="rounded-panel border border-borderDark p-4">
      {(title || action) && (
        <div className="mb-1 flex items-center justify-between">
          <span className="text-label font-medium text-textPrimary">{title}</span>
          {action && <button type="button" onClick={onAction} className="flex items-center gap-1 text-label text-textSecondary hover:text-textPrimary">{action} <ArrowRight className="size-3.5" /></button>}
        </div>
      )}
      {children}
    </div>
  );
}

/* ============================================================================
 * 5. Ticket detail
 * ========================================================================== */
const prioDot: Record<string, string> = { Urgent: '#f04438', High: '#f79009', Normal: '#2e90fa', Low: '#98a2b3' };
const statusDot: Record<string, string> = { New: '#2e90fa', Open: '#7c3aed', Pending: '#98a2b3', 'On hold': '#f79009', Solved: '#12b76a' };
const SAVED_REPLIES = [
  { t: 'Thanks — looking into it', b: "Thanks for flagging this. I'm looking into it now and will come back to you within the hour with an update." },
  { t: 'Steps to fix sign-in', b: "Sorry about the trouble. Please reset your password from the sign-in page, then wait for the two-factor code by text. If it still fails, reply here and we'll jump on a call." },
  { t: 'Payment plan', b: 'Happy to split the invoice into two payments. I have sent an updated schedule — the first half is due now and the second half in 30 days.' },
];
type Msg = { who: string; text: string; time: string; kind: 'in' | 'reply' | 'note' | 'event' };
function summaryFor(t: TicketRow): string[] {
  const s = t.subject.toLowerCase();
  const line = /429|rate/.test(s) ? `Our sync job started getting 429 errors from the API this week.`
    : /sign in|password|two-factor/.test(s) ? `Half the team can't get past two-factor since the admin turned it on.`
    : /dashboard|card/.test(s) ? 'Their dashboard cards disappeared after the latest release.'
    : /w-9|vendor/.test(s) ? 'They need a W-9 and a vendor form to finish procurement.'
    : /invoice|pay/.test(s) ? 'They want to split an invoice payment into two parts.'
    : /csv|import/.test(s) ? 'Their CSV import fails at row 214 every time they try.'
    : /slow/.test(s) ? 'The workspace has been slow all morning for the whole team.'
    : /teammate/.test(s) ? 'They want to invite a new teammate and cannot find the setting.'
    : t.subject;
  return [`${t.requester} asked: ${line}`, `Jane Moore took it ${t.updated} and asked for the workspace ID and a screenshot of the error.`, `Next step: ${t.status === 'Solved' ? 'resolved and waiting on a rating.' : 'confirm the fix on their side, then solve the ticket.'}`];
}
export function TicketDetailView({ t, onPatch, onDelete, onClose, onPrev, onNext }:
  { t: TicketRow; onPatch: (p: Partial<TicketRow>) => void; onDelete: () => void; onClose: () => void; onPrev: () => void; onNext: () => void }) {
  const ui = useAppUI();
  const [mode, setMode] = useState<'reply' | 'note'>('reply');
  const [draft, setDraft] = useState('');
  const [drafting, setDrafting] = useState(false);
  const firstMsg = (tk: TicketRow) => {
    const detail = summaryFor(tk)[0].replace(/^[^:]+: /, '');
    return detail === tk.subject ? `Hi team — we're running into "${tk.subject}" on our workspace. Could you take a look?` : `${tk.subject}. ${detail}`;
  };
  const [msgs, setMsgs] = useState<Msg[]>(() => [
    { who: t.requester, kind: 'in', text: firstMsg(t), time: t.updated },
    { who: t.assignee === 'Unassigned' ? 'Jane Moore' : t.assignee, kind: 'event', text: 'took it', time: t.updated },
  ]);
  useEffect(() => {
    setMsgs([
      { who: t.requester, kind: 'in', text: firstMsg(t), time: t.updated },
      { who: t.assignee === 'Unassigned' ? 'Jane Moore' : t.assignee, kind: 'event', text: 'took it', time: t.updated },
    ]);
    setDraft('');
  }, [t.code]);
  const [tasks, setTasks] = useState<{ text: string; done: boolean }[]>([{ text: 'Check the API rate limits for the workspace', done: false }]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const solved = t.status === 'Solved';
  const aiReply = () => {
    const s = t.subject.toLowerCase();
    if (/429|rate/.test(s)) return `Hi ${t.requester.split(' ')[0]},\n\nThanks for the details. We found the cause: your sync job was sending about 40 requests a second, which is above the plan limit. We have raised the limit for your workspace while you add a 2-second delay between calls.\n\nCan you re-run the job and confirm the 429s are gone?`;
    if (/sign in|password|two-factor/.test(s)) return `Hi ${t.requester.split(' ')[0]},\n\nSorry about this. Two-factor codes were being rate-limited by the SMS provider this morning. It is fixed now, so please request a fresh code and sign in again.\n\nIf a code still does not arrive, call us and we will verify you another way.`;
    return `Hi ${t.requester.split(' ')[0]},\n\nThanks for reaching out. I have reproduced "${t.subject}" on our side and I am working on a fix now. I will update this ticket within ${t.priority === 'Urgent' ? 'two hours' : 'the day'}.\n\nIn the meantime, tell me here if anything changes.`;
  };
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [msgs.length]);
  const send = () => {
    if (!draft.trim()) return;
    setMsgs(m => [...m, { who: mode === 'reply' ? 'You' : 'Jane Moore', kind: mode === 'reply' ? 'reply' : 'note', text: draft.trim(), time: 'Just now' }]);
    setDraft('');
    if (mode === 'reply') {
      ui.toast(`Reply sent to ${t.requester}`);
      if (t.status === 'New') onPatch({ status: 'Open' });
    } else ui.toast('Internal note added');
  };
  const sidebar = (
    <aside className={asideCls}>
      <span className="flex size-12 items-center justify-center rounded-xl border border-borderDark bg-panelBg/60 text-textMuted"><HelpGlyph /></span>
      <h1 className="mt-4 text-heading leading-6 font-medium text-textPrimary">{t.subject}</h1>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-caption">
        <span className="text-textMuted">{t.code}</span><span className="text-textMuted">·</span><span className="flex items-center gap-1 text-textMuted"><FilePen className="size-3" />{t.channel}</span>
        <span className="text-textMuted">·</span><span className="text-textMuted">Oct 27, 8:00 AM</span>
        <span className="text-textMuted">·</span><span className={t.targetTone === 'red' ? 'text-destructive' : t.targetTone === 'orange' ? 'text-[#dc6803]' : 'text-textMuted'}>{t.target}</span>
      </div>
      <div className="mt-3 flex items-center gap-2 text-label">
        <PersonAvatar name={t.requester} size={20} /><span className="text-textPrimary">{t.requester}</span><span className="text-textMuted">at</span><RecChip name={t.customer} />
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        <button type="button" onClick={() => { onPatch({ status: solved ? 'Open' : 'Solved', target: solved ? 'Solve in 24h' : 'Solved', targetTone: solved ? 'orange' : 'grey' }); ui.toast(solved ? `${t.code} reopened` : `${t.code} solved`); }}
          className={`inline-flex h-control items-center gap-1.5 rounded-md px-3 text-label font-medium transition-colors ${solved ? 'border border-[#a6f4c5] bg-[#ecfdf3] text-[#067647] dark:bg-green-500/10 dark:text-green-400' : 'bg-brand text-brandFg hover:opacity-90'}`}>
          <CircleCheck className="size-3.5" />{solved ? 'Solved' : 'Solve'}
        </button>
        <button type="button" onClick={() => { onPatch({ status: t.status === 'Pending' ? 'Open' : 'Pending', target: t.status === 'Pending' ? 'Solve in 24h' : 'Paused', targetTone: t.status === 'Pending' ? 'orange' : 'grey' }); }}
          className={`inline-flex h-control items-center gap-1.5 rounded-md border px-3 text-label transition-colors ${t.status === 'Pending' ? 'border-textPrimary bg-panelBg font-medium text-textPrimary' : 'border-borderDark text-textPrimary hover:bg-panelBg'}`}>
          <Clock className="size-3.5 text-textMuted" />{t.status === 'Pending' ? 'Pending' : 'Pending'}
        </button>
        <button type="button" onClick={() => { onPatch({ priority: 'Urgent', target: 'Solve in 2h', targetTone: 'orange' }); ui.toast(`${t.code} escalated to Urgent`); }} className={chipBtn}><Zap /> Escalate</button>
        <AnchoredPopover align="right" panelClassName="w-[200px] p-1" trigger={({ toggle }) => <button type="button" aria-label="More ticket actions" onClick={toggle} className={`${chipBtn} px-2`}><Ellipsis /></button>}>
          {close => (
            <>
              <button type="button" onClick={() => { onPatch({ status: t.status === 'On hold' ? 'Open' : 'On hold', target: t.status === 'On hold' ? 'Solve in 24h' : 'Paused', targetTone: t.status === 'On hold' ? 'orange' : 'grey' }); close(); }} className={menuBtn}>{t.status === 'On hold' ? 'Take off hold' : 'Put on hold'}</button>
              <button type="button" onClick={() => { close(); ui.openNewTask({ title: `Follow up on ${t.code}`, company: t.customer, linked: `${t.code} · ${t.subject}` }); }} className={menuBtn}>Create a task</button>
              <button type="button" onClick={() => { close(); onDelete(); }} className={`${menuBtn} text-destructive`}>Delete ticket</button>
            </>
          )}
        </AnchoredPopover>
      </div>
      <div className="-mx-4 mt-4 border-t border-borderDark px-4 pt-3">
        <div className="text-label text-textMuted">Targets · Enterprise plan</div>
        <div className="mt-2 flex items-center gap-3 py-1.5 text-label"><Timer className="size-3.5 text-textMuted" /><span className="w-[88px] shrink-0 text-textSecondary">First reply</span><span className={t.targetTone === 'red' ? 'text-destructive' : 'text-[#067647] dark:text-green-400'}>{t.targetTone === 'red' ? 'Missed' : 'Met'}</span></div>
        <div className="ml-6 text-caption text-textMuted">Due Oct 27, 10:00 AM</div>
        <div className="mt-2 flex items-center gap-3 py-1.5 text-label"><TargetGlyph2 className="size-3.5 text-textMuted" /><span className="w-[88px] shrink-0 text-textSecondary">Resolution</span><span className={solved ? 'text-[#067647] dark:text-green-400' : t.targetTone === 'red' ? 'text-destructive' : t.targetTone === 'orange' ? 'text-[#dc6803]' : 'text-textPrimary'}>{solved ? 'Solved' : t.targetTone === 'red' ? t.target : t.target}</span></div>
        <div className="ml-6 text-caption text-textMuted">Due Oct 27, 5:00 PM</div>
      </div>
      <div className="-mx-4 mt-3 border-t border-borderDark px-4 pt-3">
        <div className="text-label text-textMuted">Ticket</div>
        <PropRow icon={<CircleStatus />} label="Status"><span className="size-1.5 rounded-full" style={{ background: statusDot[t.status] }} /><InlineSelect ariaLabel="Status" value={t.status} options={['New', 'Open', 'Pending', 'On hold', 'Solved']} onChange={v => { onPatch({ status: v as TicketRow['status'], target: v === 'Solved' ? 'Solved' : v === 'Pending' || v === 'On hold' ? 'Paused' : t.targetTone === 'grey' ? 'Solve in 24h' : t.target, targetTone: v === 'Solved' ? 'grey' : v === 'Pending' || v === 'On hold' ? 'grey' : t.targetTone === 'grey' ? 'orange' : t.targetTone }); }} /></PropRow>
        <PropRow icon={<FlagGlyph />} label="Priority"><span className="size-1.5 rounded-full" style={{ background: prioDot[t.priority] }} /><InlineSelect ariaLabel="Priority" value={t.priority} options={['Urgent', 'High', 'Normal', 'Low']} onChange={v => onPatch({ priority: v as TicketRow['priority'] })} /></PropRow>
        <PropRow icon={<Inbox />} label="Queue"><InlineSelect ariaLabel="Queue" value={t.queue} options={[...QUEUES, 'Support']} onChange={v => onPatch({ queue: v as TicketRow['queue'] })} /></PropRow>
        <PropRow icon={<UserRound />} label="Assignee">
          <span className="flex items-center gap-2">
            {t.assignee !== 'Unassigned' && <PersonAvatar name={t.assignee} size={18} />}
            <InlineSelect ariaLabel="Assignee" value={t.assignee} options={['Unassigned', ...TEAM]} onChange={v => onPatch({ assignee: v })} />
          </span>
        </PropRow>
        <PropRow icon={<Hash />} label="ID"><span className="tabular-nums">{t.code}</span></PropRow>
        <PropRow icon={<FilePen />} label="Channel">{t.channel}</PropRow>
        <PropRow icon={<Calendar />} label="Created">Oct 22, 3:10 PM</PropRow>
        <PropRow icon={<Mail />} label="First reply">{msgs.some(m => m.kind === 'reply') ? 'Just now' : '—'}</PropRow>
        <div className="flex items-center gap-3 py-1.5 text-label"><span className="flex w-4 shrink-0 justify-center text-textMuted"><Tag className="size-3.5" /></span><span className="w-[92px] shrink-0 text-textMuted">Tags</span><span className="flex flex-wrap gap-1.5">{['API', t.priority === 'Urgent' ? 'Security' : 'Billing'].map(x => <span key={x} className="inline-flex h-5 items-center gap-1 rounded-md border border-borderDark px-1.5 text-caption text-textSecondary">{x}<X className="size-2.5" /></span>)}</span></div>
      </div>
    </aside>
  );
  return (
    <RecShell section="Helpdesk" name={t.code} icon={<HelpGlyph className="size-4" />} onClose={onClose} onPrev={onPrev} onNext={onNext} sidebar={sidebar}>
      <div ref={scrollRef} className={`${scrollCls} !p-5 flex flex-col gap-3`}>
        <div className="rounded-panel border border-borderDark px-4 py-3">
          <div className="flex items-center gap-2 text-label font-medium text-textPrimary"><Petal agent="rune" size={14} /> Summary</div>
          <div className="mt-1.5 flex flex-col gap-1 text-label leading-5 text-textSecondary">{summaryFor(t).map((l, i) => <p key={i}>{l}</p>)}</div>
        </div>
        {msgs.map((m, i) => m.kind === 'event' ? (
          <div key={i} className="flex items-center gap-2 px-1 text-caption text-textMuted"><UserRound className="size-3.5" /><span className="text-textPrimary">{m.who}</span> {m.text}<span className="flex-1" />{m.time}</div>
        ) : (
          <div key={i} className={`flex gap-3 ${m.kind === 'reply' ? 'flex-row-reverse' : ''}`} style={{ animation: 'msg-slide-up .3s cubic-bezier(.16,1,.3,1) both' }}>
            <PersonAvatar name={m.who} size={32} />
            <div className={`flex min-w-0 max-w-[78%] flex-col rounded-xl border px-4 py-3 ${m.kind === 'note' ? 'border-[#fedf89] bg-[#fffaeb] dark:border-amber-500/20 dark:bg-amber-500/10' : 'border-borderDark bg-appBg'}`}>
              <div className="flex items-center justify-between gap-6 text-label"><span className="font-medium text-textPrimary">{m.who}{m.kind === 'note' && <span className="ml-1.5 font-normal text-textMuted">· internal note</span>}</span><span className="text-caption font-normal text-textMuted">{m.time}</span></div>
              <div className="mt-1 whitespace-pre-wrap text-label leading-5 text-textPrimary">{m.text}</div>
            </div>
          </div>
        ))}
        {tasks.some(x => !x.done) && (
          <div className="ml-11 rounded-xl border border-borderDark bg-panelBg/50 px-4 py-2.5">
            {tasks.map((x, i) => (
              <label key={i} className="flex cursor-pointer items-center gap-2 text-label text-textPrimary">
                <input type="checkbox" className="crm-check" checked={x.done} onChange={() => setTasks(ts => ts.map((y, j) => (j === i ? { ...y, done: !y.done } : y)))} />{x.text}
              </label>
            ))}
          </div>
        )}
        <div className="flex-1" />
        <div className="sticky bottom-0 rounded-xl border border-borderDark bg-appBg p-3 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.2)]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => setMode('reply')} aria-pressed={mode === 'reply'} className={`flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-label ${mode === 'reply' ? 'border-borderDark bg-panelBg font-medium text-textPrimary' : 'border-transparent text-textSecondary hover:bg-panelBg'}`}><Reply className="size-3.5" /> Reply</button>
            <button type="button" onClick={() => setMode('note')} aria-pressed={mode === 'note'} className={`flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-label ${mode === 'note' ? 'border-borderDark bg-panelBg font-medium text-textPrimary' : 'border-transparent text-textSecondary hover:bg-panelBg'}`}><Lock className="size-3.5" /> Internal note</button>
            <span className="text-caption text-textMuted">{mode === 'reply' ? <>To {t.requester} · {t.requester.toLowerCase().replace(/[^a-z]+/g, '.')}@summit.com</> : 'Only your team can see this'}</span>
          </div>
          <textarea value={draft} onChange={e => setDraft(e.target.value)} rows={3} aria-label={mode === 'reply' ? `Reply to ${t.requester}` : 'Internal note'}
            onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') send(); }}
            placeholder={mode === 'reply' ? `Reply to ${t.requester.split(' ')[0]}…` : 'Add a note for the team…'}
            className="mt-2 w-full resize-none bg-transparent text-label leading-5 text-textPrimary outline-none placeholder:text-textMuted" />
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Attach a file" onClick={() => ui.toast('Attach a file from the Documents library')} className={navBtn}><Plus className="size-4" /></button>
            <AnchoredPopover align="left" side="top" panelClassName="w-[340px] p-1" trigger={({ toggle }) => <button type="button" onClick={toggle} className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"><AlignLeftGlyph /> Saved replies</button>}>
              {close => (
                <>
                  <div className="px-2 py-1 text-micro font-medium uppercase tracking-wider text-textMuted">Saved replies</div>
                  {SAVED_REPLIES.map(r => (
                    <button key={r.t} type="button" onClick={() => { setDraft(r.b); close(); }} className="block w-full rounded-md px-2 py-1.5 text-left hover:bg-panelBg">
                      <span className="block text-label text-textPrimary">{r.t}</span><span className="block truncate text-caption text-textMuted">{r.b}</span>
                    </button>
                  ))}
                </>
              )}
            </AnchoredPopover>
            <span className="mx-1 h-4 w-px bg-borderDark" />
            <button type="button" disabled={drafting} onClick={() => { setDrafting(true); window.setTimeout(() => { setDraft(aiReply()); setDrafting(false); ui.toast('Rune drafted a reply'); }, 900); }}
              className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary disabled:opacity-60">
              <Petal agent="rune" size={14} />{drafting ? 'Drafting…' : 'Draft'}
            </button>
            <span className="flex-1" />
            <button type="button" aria-label="Expand composer" onClick={() => ui.toast('Composer expanded')} className={navBtn}><Maximize2 className="size-3.5" /></button>
            <span className="inline-flex h-7 items-center overflow-hidden rounded-md border border-borderDark">
              <button type="button" disabled={!draft.trim()} onClick={send} aria-label="Send" className={`flex h-full items-center gap-1.5 px-2.5 text-label font-medium ${draft.trim() ? 'bg-brand text-brandFg hover:opacity-90' : 'bg-sendIdle text-white'}`}><SendHorizontal className="size-3.5" /> Send</button>
              <span className="h-4 w-px bg-borderDark" />
              <button type="button" aria-label="Send options" onClick={send} className="flex h-full items-center px-1.5 text-textMuted hover:bg-panelBg"><ChevronDown className="size-3.5" /></button>
            </span>
          </div>
        </div>
      </div>
    </RecShell>
  );
}
const menuBtn = 'flex h-8 w-full items-center rounded-md px-2 text-left text-label text-textPrimary hover:bg-panelBg';
function HelpGlyph({ className = 'size-5' }: { className?: string }) { return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="3.5" /><path d="m6.2 6.2 3.3 3.3M14.5 14.5l3.3 3.3M17.8 6.2l-3.3 3.3M9.5 14.5l-3.3 3.3" /></svg>; }
function CircleStatus() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="12" r="8.5" /></svg>; }
function FlagGlyph() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M5 20V4.5M5 4.5h11l-1.8 3.6L16 11.7H5" /></svg>; }
function TargetGlyph2({ className }: { className?: string }) { return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></svg>; }
function AlignLeftGlyph() { return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M4 6h16M4 10h16M4 14h11M4 18h7" /></svg>; }

/* ============================================================================
 * 6. Invoice detail (drawer)
 * ========================================================================== */
export function InvoiceDetailDrawer({ inv, onPatch, onClose }:
  { inv: InvoiceRow; onPatch: (p: Partial<InvoiceRow>) => void; onClose: () => void }) {
  const ui = useAppUI();
  const customer = CUSTOMERS.find(c => c.name === inv.customer);
  const contact = inv.contact ?? customer?.founder ?? 'John Harry';
  const email = emailFor(contact, customer?.website ?? 'summit.com');
  const tone = inv.status === 'Overdue' ? 'red' : inv.status === 'Paid' ? 'green' : inv.status === 'Draft' ? 'grey' : 'blue';
  const late = Number(inv.dueLabel.replace(/\D/g, '')) || null;
  const headerBtn = 'flex size-7 items-center justify-center rounded-md text-textMuted transition-colors hover:bg-panelBg hover:text-textPrimary';
  const act = 'inline-flex h-control items-center justify-center gap-1.5 rounded-md border border-borderDark bg-appBg px-2.5 text-label text-textPrimary transition-colors hover:bg-panelBg [&>svg]:size-3.5 [&>svg]:text-textMuted';
  const activity: { title: string; sub?: string; dot: Dot }[] = [
    { title: 'Invoice issued', sub: inv.issued, dot: 'green' },
    { title: `Sent to ${email}`, sub: inv.issued, dot: 'green' },
  ];
  if (inv.status === 'Overdue') activity.push({ title: `Overdue by ${inv.dueLabel.replace(/ late$/, '')}`, sub: `Was due ${inv.due}`, dot: 'redOpen' });
  else if (inv.status === 'Paid') activity.push({ title: `Paid${inv.paid ? ` on ${inv.paid}` : ''}`, sub: `Was due ${inv.due}`, dot: 'green' });
  else activity.push({ title: 'Waiting for payment', sub: `Due ${inv.due}`, dot: 'blueOpen' });
  const contractName = CONTRACTS.find(c => c.code === inv.contract)?.name.split(' ').slice(0, 2).join(' ') ?? 'Starter';
  return (
    <SlideDrawer
      open onClose={onClose} widthClass="w-[920px]"
      title={
        <span className="flex min-w-0 items-center gap-2">
          <ReceiptText className="size-4 shrink-0 text-textMuted" />
          <span className="shrink-0 tabular-nums">{inv.code}</span>
          <Pill tone={tone} dot>{inv.status}</Pill>
          <span className="shrink-0 text-textSecondary tabular-nums">${inv.amount.toFixed(2)}</span>
        </span>
      }
      headerRight={<>
        <button type="button" aria-label="More actions" title="More" onClick={() => ui.toast('Download, duplicate or credit this invoice')} className={headerBtn}><Ellipsis className="size-4" /></button>
        <button type="button" aria-label="Expand" title="Expand" onClick={() => ui.toast('Expanded view')} className={headerBtn}><Maximize2 className="size-3.5" /></button>
        <button type="button" aria-label="Toggle sidebar" title="Toggle sidebar" onClick={() => ui.toast('Sidebar pinned')} className={headerBtn}><PanelRight className="size-3.5" /></button>
        <span className="mx-1 h-4 w-px bg-borderDark" />
      </>}
    >
      <div className="flex h-full min-h-0">
        <ZoomPaper><InvoicePaper inv={inv} /></ZoomPaper>
        <div className="nice-scroll flex w-[38%] shrink-0 flex-col overflow-y-auto border-l border-borderDark p-6">
          <div className="text-[26px] leading-8 text-textPrimary tabular-nums">${inv.amount.toFixed(2)}</div>
          <div className="mt-2"><Pill tone={tone} dot>{inv.status}</Pill></div>
          <div className="mt-4 flex flex-wrap gap-2">
            {inv.status !== 'Paid' && <button type="button" className={act} onClick={() => ui.toast(`Reminder sent to ${email}`)}><Send /> Send reminder</button>}
            {inv.status !== 'Paid'
              ? <button type="button" className={act} onClick={() => { onPatch({ status: 'Paid', paid: 'Oct 27, 2026', dueLabel: 'Paid' }); ui.toast(`${inv.code} marked as paid`); }}><CircleCheck /> Mark as paid</button>
              : <button type="button" className={act} onClick={() => { onPatch({ status: inv.issued === 'Today' ? 'Open' : 'Overdue', dueLabel: late ? `${late} days late` : 'Due in 30 days' }); ui.toast(`${inv.code} reopened`); }}><RotateCcw /> Reopen</button>}
            <button type="button" className={act} onClick={() => ui.toast(`Downloaded ${inv.code}.pdf`)}><Download /> Download</button>
          </div>
          <div className="mt-6 text-label font-medium text-textPrimary">Details</div>
          <div className="mt-2">
            {([
              ['Status', <Pill key="s" tone={tone} dot>{inv.status}</Pill>],
              ['Invoice no.', inv.code],
              ['Issued', inv.issued],
              ['Due', `${inv.due} · ${inv.terms}`],
              ...(inv.status === 'Overdue' ? ([['Overdue', <span key="o">{inv.dueLabel}</span>]] as [string, ReactNode][]) : []),
              ...(inv.status === 'Paid' ? ([['Paid', inv.paid ?? 'Today']] as [string, ReactNode][]) : []),
              ['Billed to', inv.customer],
              ['Contact', contact],
              ['Email', <button key="e" type="button" onClick={() => ui.toast(`Drafting an email to ${email}`)} className="hover:underline">{email}</button>],
              ['Contract', `${inv.contract} · ${contractName}`],
              ['Currency', 'USD'],
            ] as [string, ReactNode][]).map(([k, v]) => (
              <div key={k} className="grid grid-cols-[104px_1fr] gap-3 py-1.5 text-label"><span className="text-textMuted">{k}</span><span className="min-w-0 truncate text-textPrimary">{v}</span></div>
            ))}
          </div>
          <div className="mt-5 text-label font-medium text-textPrimary">Activity</div>
          <div className="mt-3"><Timeline items={activity.map(a => ({ title: a.title, sub: a.sub, dot: a.dot }))} /></div>
        </div>
      </div>
    </SlideDrawer>
  );
}

/* ============================================================================
 * 7. Person detail (drawer)
 * ========================================================================== */
const personTags = (p: Person) => (p.strength === 'Strong' ? ['Champion', 'Decision maker', 'Signer'] : ['Technical']);
export function PersonDetailDrawer({ person, onClose, company }: { person: Person; onClose: () => void; company?: string }) {
  const ui = useAppUI();
  const headerBtn = 'flex size-7 items-center justify-center rounded-md text-textMuted transition-colors hover:bg-panelBg hover:text-textPrimary';
  const known = TEAM.filter(t => t !== 'Jane Moore').map((t, i) => ({ n: t, c: 6 - i * 2, closest: i === 0 }));
  return (
    <SlideDrawer open onClose={onClose} widthClass="w-[480px]" title={<span className="flex min-w-0 items-center gap-2"><UserRound className="size-4 shrink-0 text-textMuted" /><span className="truncate">{person.name}</span></span>}
      headerRight={<>
        <button type="button" aria-label="Expand" title="Expand" onClick={() => ui.toast('Expanded view')} className={headerBtn}><Maximize2 className="size-3.5" /></button>
        <button type="button" aria-label="More" title="More" onClick={() => ui.toast('Edit, merge or remove this person')} className={headerBtn}><Ellipsis className="size-4" /></button>
      </>}>
      <div className="p-5">
        <PersonAvatar name={person.name} size={40} className="!size-10" />
        <h2 className="mt-3 text-heading leading-6 font-medium text-textPrimary">{person.name}</h2>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-label">
          <span className="text-textSecondary">{person.role}</span><span className="text-textMuted">·</span><RecChip name={company ?? person.company} />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Pill tone="green" dot>{person.strength}</Pill>
          {personTags(person).map(t => <span key={t} className="inline-flex h-5 items-center rounded-full border border-borderDark px-2 text-tiny text-textSecondary">{t}</span>)}
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          <RecBtn onClick={() => ui.navigate('/emails')}><Mail /> Email</RecBtn>
          <RecBtn onClick={() => ui.navigate('/meetings')}><Video /> Meeting</RecBtn>
          <RecBtn onClick={() => ui.navigate('/notes')}><NotebookPen /> Note</RecBtn>
          <RecBtn onClick={() => ui.openNewTask({ title: `Catch up with ${person.name}`, company: person.company, linked: `Person · ${person.name}` })}><Plus /> Task</RecBtn>
        </div>
        <div className="mt-4 overflow-hidden rounded-panel border border-borderDark">
          <div className="flex items-center justify-between bg-panelBg/60 px-3 py-2"><Pill tone="green" dot>{person.strength}</Pill><span className="text-caption text-textMuted">Score 24.3</span></div>
          <div className="px-3 pt-2 text-label leading-5 text-textPrimary">{person.why.replace(/…$/, '… in the last 30 days')}</div>
          <div className="px-3 pt-1 text-caption text-textMuted">In regular, recent contact</div>
          <div className="mt-2 border-t border-borderDark px-3 py-2">
            {([['1 meeting in 90 days', '+6'], ['6 emails in 90 days', '+12'], ['3 messages in 90 days', '+6'], ['1 note in 90 days', '+0.3']] as [string, string][]).map(([k, v]) => (
              <div key={k} className="flex h-7 items-center justify-between text-label"><span className="flex items-center gap-2 text-textSecondary"><MessageSquareQuote className="size-3.5 text-textMuted" />{k}</span><span className="text-textSecondary tabular-nums">{v}</span></div>
            ))}
          </div>
          <div className="border-t border-borderDark px-3 py-2 text-caption leading-[18px] text-textMuted">Meetings count 3, emails and messages 1, notes and tasks ½. The last 7 days count double, 31–90 days half. Strong is 8 or more.</div>
        </div>
        <div className="mt-5 text-label font-medium text-textPrimary">Who knows them</div>
        <div className="mt-2">
          {known.map(k => (
            <button key={k.n} type="button" onClick={() => ui.toast(`Opening ${k.n}'s notes on ${person.name}`)} className="flex h-11 w-full items-center gap-3 rounded-md px-1 text-left hover:bg-panelBg/60">
              <PersonAvatar name={k.n} size={28} />
              <span className="flex-1 text-label text-textPrimary">{k.n}</span>
              <span className="text-caption text-textMuted">{k.c} contacts</span>
              {k.closest && <Badge>Closest</Badge>}
            </button>
          ))}
        </div>
        <div className="mt-4 text-label font-medium text-textPrimary">Linked records</div>
        <div className="mt-2 flex flex-col gap-2">
          <span className="flex items-center gap-2 text-label text-textSecondary"><Building2 className="size-3.5 text-textMuted" />Customer <RecChip name={person.company} /></span>
          <span className="flex items-center gap-2 text-label text-textSecondary"><FileSignature className="size-3.5 text-textMuted" />Contract <RecChip>{`CT-${String(1002 + (hashOf(person.company) % 60))}`}</RecChip></span>
        </div>
      </div>
    </SlideDrawer>
  );
}

/* ============================================================================
 * 8. Document preview (drawer)
 * ========================================================================== */
export function DocumentPreviewDrawer({ doc, onClose, onDelete }: { doc: DocRow; onClose: () => void; onDelete?: () => void }) {
  const ui = useAppUI();
  const headerBtn = 'flex size-7 items-center justify-center rounded-md text-textMuted transition-colors hover:bg-panelBg hover:text-textPrimary';
  const color = doc.type === 'PDF' ? 'text-[#f04438]' : doc.type === 'DOCX' ? 'text-[#2e90fa]' : doc.type === 'PPTX' ? 'text-[#f79009]' : 'text-[#12b76a]';
  const ext = doc.type.toLowerCase();
  const section = (n: number, title: string, body: string) => (
    <div key={n} className="mt-6">
      <div className="text-[17px] font-medium text-textPrimary">{n}. {title}</div>
      <p className="mt-2 text-[14px] leading-6 text-textSecondary">{body}</p>
    </div>
  );
  return (
    <SlideDrawer open onClose={onClose} widthClass="w-[1036px]"
      title={<span className="flex min-w-0 items-center gap-2"><FileText className={`size-4 shrink-0 ${color}`} /><span className="truncate">{doc.title}.{ext}</span><span className="min-w-0 truncate text-textMuted">{doc.company} · {doc.size} · {doc.when}</span></span>}
      headerRight={<>
        <button type="button" aria-label="Copy link" title="Copy link" onClick={() => { navigator.clipboard?.writeText(window.location.href).catch(() => {}); ui.toast('Link copied'); }} className={headerBtn}><Link2 className="size-4" /></button>
        <button type="button" aria-label="Download" title="Download" onClick={() => ui.toast(`Downloaded ${doc.title}.${ext}`)} className={headerBtn}><Download className="size-4" /></button>
        <button type="button" aria-label="Delete" title="Delete" onClick={() => { if (onDelete) onDelete(); else ui.toast('Only the uploader can delete this document'); }} className={`${headerBtn} hover:text-destructive`}><Trash2 className="size-4" /></button>
      </>}>
      <div className="flex justify-center bg-panelBg/60 py-10">
        <div className="w-[760px] max-w-full rounded-sm border border-borderDark bg-appBg px-24 py-20 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.35)] dark:bg-[#151515]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-borderDark px-2.5 py-1 text-caption text-textSecondary"><CompanyMark name={doc.company} size={14} />{doc.company}</span>
          <h1 className="mt-5 text-[32px] leading-10 font-medium text-textPrimary">{doc.title}</h1>
          {doc.type === 'XLSX' || doc.type === 'CSV' ? (
            <>
              <p className="mt-4 text-[14px] leading-6 text-textSecondary">{doc.desc}</p>
              <div className="mt-6 overflow-hidden rounded-lg border border-borderDark">
                <div className="grid grid-cols-4 bg-panelBg/60 text-caption text-textMuted">{['Month', 'Active users', 'API calls', 'Seats'].map(h => <span key={h} className="px-3 py-2">{h}</span>)}</div>
                {[['May', '412', '18,204', '36'], ['Jun', '468', '21,930', '38'], ['Jul', '503', '24,410', '41'], ['Aug', '571', '27,882', '44'], ['Sep', '618', '31,117', '48']].map(r => (
                  <div key={r[0]} className="grid grid-cols-4 border-t border-borderDark text-[14px] text-textPrimary tabular-nums">{r.map((c, i) => <span key={i} className="px-3 py-2">{c}</span>)}</div>
                ))}
              </div>
            </>
          ) : doc.type === 'PPTX' ? (
            <div className="mt-8 grid grid-cols-2 gap-4">
              {['Goals', 'Success metrics', 'Owners', 'Timeline'].map((t, i) => (
                <div key={t} className="rounded-lg border border-borderDark p-5"><div className="text-[17px] font-medium text-textPrimary">{t}</div><div className="mt-3 flex flex-col gap-2"><span className="block h-2 w-4/5 rounded-full bg-kbdBg" /><span className="block h-2 w-3/5 rounded-full bg-kbdBg" /><span className="block h-2 w-2/3 rounded-full bg-kbdBg" /></div><div className="mt-4 text-caption text-textMuted">Slide {i + 2}</div></div>
              ))}
            </div>
          ) : (
            <>
              <p className="mt-4 text-[14px] leading-6 text-textSecondary">This {doc.title.toLowerCase()} is made between Locally inc. ("Provider") and {doc.company} ("Customer"), together the "Parties". {doc.desc}</p>
              {section(1, 'Services', `Provider will make the subscription services described in each order form available to Customer for the subscription term. Customer may use the services for its internal business purposes, within the seat limits set out in the order form.`)}
              {section(2, 'Fees and payment', 'Customer will pay the fees in each order form. Invoices are due within thirty (30) days of the invoice date unless the order form says otherwise.')}
              <div className="mt-6 text-[17px] font-medium text-textPrimary">Order summary</div>
              <div className="mt-3 overflow-hidden rounded-lg border border-borderDark">
                <div className="grid grid-cols-[1fr_100px_140px_140px] bg-panelBg/60 text-caption text-textMuted">{['Item', 'Qty', 'Unit price', 'Total'].map(h => <span key={h} className="px-3 py-2 text-right first:text-left">{h}</span>)}</div>
                {[['Growth plan seats', '71', '$360', '$25,560'], ['Onboarding', '1', '$0', '$0'], ['Support add-on', '1', 'Included', '$0']].map(r => (
                  <div key={r[0]} className="grid grid-cols-[1fr_100px_140px_140px] border-t border-borderDark text-[14px] text-textPrimary tabular-nums">{r.map((c, i) => <span key={i} className="px-3 py-2 text-right first:text-left">{c}</span>)}</div>
                ))}
              </div>
              {section(3, 'Term and termination', 'Either party may end this agreement for convenience with thirty (30) days written notice. Fees already paid are not refundable.')}
            </>
          )}
        </div>
      </div>
    </SlideDrawer>
  );
}

/* ============================================================================
 * 9. Workflow detail (drawer)
 * ========================================================================== */
const STEP_LABEL: Record<string, string> = { task: 'Create task', mail: 'Send email', agent: 'Run AI agent', bell: 'Send notification', link: 'Post to Slack', doc: 'Create document' };
export function WorkflowDetailDrawer({ wf, onPatch, onClose }:
  { wf: WorkflowRow; onPatch: (p: Partial<WorkflowRow>) => void; onClose: () => void }) {
  const ui = useAppUI();
  const [running, setRunning] = useState(false);
  const [ran, setRan] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [published, setPublished] = useState(true);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  const runNow = () => {
    setRunning(true); setBusy(0); setPublished(true);
    wf.steps.forEach((_, i) => { timer.current = window.setTimeout(() => setBusy(i + 1), 420 * (i + 1)); });
    timer.current = window.setTimeout(() => { setRunning(false); setBusy(null); setRan('Just now'); onPatch({ last: 'Just now', runs: (wf.runs ?? 2) + 1 }); ui.toast(`"${wf.name}" ran through ${wf.steps.length} steps`); }, 420 * (wf.steps.length + 1));
  };
  const move = (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= wf.steps.length) return;
    const next = [...wf.steps]; [next[i], next[j]] = [next[j], next[i]]; onPatch({ steps: next });
  };
  return (
    <SlideDrawer open onClose={onClose} widthClass="w-[560px]"
      title={<span className="flex min-w-0 items-center gap-2"><WorkflowGlyph className="size-4" /><span className="truncate">{wf.name}</span></span>}>
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-2">
          <span className={`text-label ${wf.on ? 'text-[#067647] dark:text-green-400' : 'text-textSecondary'}`}>{wf.on ? 'Live' : 'Paused'}</span>
          <button type="button" role="switch" aria-checked={wf.on} aria-label={`${wf.on ? 'Pause' : 'Enable'} workflow`} onClick={() => { onPatch({ on: !wf.on }); ui.toast(`"${wf.name}" ${wf.on ? 'paused' : 'enabled'}`); }}
            className={`relative h-5 w-8 shrink-0 rounded-full transition-colors ${wf.on ? 'bg-brand' : 'bg-black/15 dark:bg-white/20'}`}>
            <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-transform dark:bg-[#18181b] ${wf.on ? 'translate-x-3' : 'translate-x-0'}`} />
          </button>
          <span className="flex-1" />
          <button type="button" onClick={() => ui.toast(wf.connect && !ui.connectedApps.has('Slack') ? 'Connect Slack to publish this workflow' : `Published "${wf.name}"`)} disabled={!published}
            className={`inline-flex h-control items-center gap-1.5 rounded-md px-2.5 text-label font-medium ${published ? 'bg-sendIdle text-white' : 'bg-brand text-brandFg hover:opacity-90'}`}><Check className="size-3.5" />{published ? 'Published' : 'Publish changes'}</button>
        </div>
        <div>
          <h2 className="text-heading font-medium text-textPrimary">{wf.name}</h2>
          <p className="mt-1 text-label leading-5 text-textSecondary">{wf.desc ?? `${wf.trigger}: ${wf.steps.length} steps run ${wf.schedule.toLowerCase()}.`}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {([['Trigger', <Zap key="z" className="size-3.5" />, wf.trigger], ['Schedule', <CalendarClock key="c" className="size-3.5" />, wf.schedule]] as [string, ReactNode, string][]).map(([k, ic, v]) => (
            <div key={k} className="rounded-panel border border-borderDark p-3"><div className="flex items-center gap-1.5 text-caption text-textMuted">{ic}{k}</div><div className="mt-1 text-label text-textPrimary">{v}</div></div>
          ))}
        </div>
        <div>
          <div className="flex items-center justify-between"><span className="text-label font-medium text-textPrimary">Steps</span><span className="text-caption text-textMuted">{running ? 'Running…' : published ? 'Ready to publish' : 'Draft'}</span></div>
          <div className="mt-2 flex flex-col gap-2">
            {wf.steps.map((s, i) => {
              const on = running && busy !== null && i < busy;
              return (
                <div key={`${s}-${i}`} className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 transition-colors ${on ? 'border-[#a6f4c5] bg-[#ecfdf3] dark:border-green-500/20 dark:bg-green-500/10' : 'border-borderDark bg-appBg'}`} style={{ animation: 'nw-rise 300ms var(--ease-smooth) both' }}>
                  <span className={`flex size-6 items-center justify-center rounded-md border ${on ? 'border-[#12b76a] bg-[#12b76a] text-white' : 'border-borderDark text-textMuted'}`}>
                    {on ? <Check className="size-3.5" /> : s === 'agent' ? <Petal agent="rune" size={12} /> : <StepGlyph kind={s} />}
                  </span>
                  <span className="flex-1 text-label text-textPrimary">{STEP_LABEL[s] ?? s}</span>
                  <span className="text-micro text-textMuted tabular-nums">{i + 1}</span>
                  <button type="button" aria-label="Move step up" disabled={i === 0} onClick={() => move(i, -1)} className={navBtn}><ChevronRight className="size-3.5 -rotate-90" /></button>
                  <button type="button" aria-label="Move step down" disabled={i === wf.steps.length - 1} onClick={() => move(i, 1)} className={navBtn}><ChevronLeft className="size-3.5 -rotate-90" /></button>
                  <button type="button" aria-label="Remove step" onClick={() => onPatch({ steps: wf.steps.filter((_, j) => j !== i) })} className={navBtn}><X className="size-3.5" /></button>
                </div>
              );
            })}
            {wf.steps.length === 0 && <div className="rounded-lg border border-dashed border-borderDark px-3 py-4 text-center text-label text-textMuted">No steps yet — add one below</div>}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {STEP_OPTIONS.filter(o => !wf.steps.includes(o.kind)).map(o => (
              <button key={o.kind} type="button" onClick={() => { onPatch({ steps: [...wf.steps, o.kind] }); setPublished(false); }} className={chipBtn}><Plus /> {o.label}</button>
            ))}
          </div>
          {wf.connect && <button type="button" onClick={() => ui.openAppDetail('Slack')} className="mt-3 flex w-full items-center gap-2 rounded-lg border border-[#fedf89] bg-[#fffaeb] px-3 py-2 text-left text-label text-[#b54708] hover:brightness-95 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400"><TriangleAlertGlyph /> Connect Slack to run the “Post to Slack” step</button>}
        </div>
        <div className="flex items-center justify-between rounded-panel border border-borderDark p-3">
          <div className="text-label text-textSecondary"><span className="text-textPrimary">{wf.runs ?? 2}</span> runs · last {ran ?? wf.last.toLowerCase()}</div>
          <button type="button" disabled={running || wf.steps.length === 0} onClick={runNow} className="inline-flex h-control items-center gap-1.5 rounded-md border border-borderDark px-2.5 text-label text-textPrimary hover:bg-panelBg disabled:opacity-50">
            {running ? <span className="size-3.5 animate-spin rounded-full border-[1.5px] border-current border-t-transparent" /> : <Play className="size-3.5" />} Run now
          </button>
        </div>
        <p className="text-caption leading-5 text-textMuted">Changes stay in a draft until you publish them. The switch turns the published version on or off.</p>
      </div>
    </SlideDrawer>
  );
}
function StepGlyph({ kind }: { kind: string }) {
  const p = { className: 'size-3.5', strokeWidth: 1.8 } as const;
  if (kind === 'mail') return <Mail {...p} />;
  if (kind === 'bell') return <Bell {...p} />;
  if (kind === 'link') return <Link2 {...p} />;
  if (kind === 'doc') return <FileText {...p} />;
  return <SquareCheck {...p} />;
}
function TriangleAlertGlyph() { return <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M12 4.5 21 19.5H3L12 4.5Z" /><path d="M12 10v4M12 16.6v.1" /></svg>; }

/* ============================================================================
 * 10. Balance detail (drawer)
 * ========================================================================== */
export function BalanceDetailDrawer({ b, invoices, onClose, onOpenInvoice }:
  { b: Balance; invoices: InvoiceRow[]; onClose: () => void; onOpenInvoice: (code: string) => void }) {
  const ui = useAppUI();
  const balance = b.outstanding;
  const overdue = b.overdue ?? 0;
  const collected = Math.round(balance * 6.9);
  const owed = invoices.filter(i => i.status !== 'Paid');
  const paid: [string, number, string][] = [['Current', b.current ?? 0, '#6da7ec'], ['1-30 days', b.d1 ?? 0, '#3987e5'], ['31-60 days', b.d31 ?? 0, '#256abf'], ['61-90 days', b.d61 ?? 0, '#184f95'], ['90+ days', b.d90 ?? 0, '#0d3866']];
  return (
    <SlideDrawer open onClose={onClose} widthClass="w-[480px]" title={<span className="flex min-w-0 items-center gap-2"><WalletGlyph /><span className="truncate">{b.customer}</span><span className="text-textMuted">· Balance</span></span>}>
      <div className="flex flex-col gap-4 p-5">
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-panel border border-borderDark p-3"><div className="text-caption text-textSecondary">Balance</div><div className="mt-1 text-[20px] leading-6 text-textPrimary tabular-nums">{money(balance)}</div><div className="mt-0.5 text-caption text-textMuted">{Math.max(1, owed.length)} unpaid invoice{owed.length === 1 ? '' : 's'}</div></div>
          <div className="rounded-panel border border-borderDark p-3"><div className="text-caption text-textSecondary">Overdue</div><div className={`mt-1 text-[20px] leading-6 tabular-nums ${overdue ? 'text-destructive' : 'text-textPrimary'}`}>{money(overdue)}</div><div className="mt-0.5 text-caption text-textMuted">{overdue ? 'Oldest 57 days late' : 'Nothing late'}</div></div>
          <div className="rounded-panel border border-borderDark p-3"><div className="text-caption text-textSecondary">Collected to Date</div><div className="mt-1 text-[20px] leading-6 text-textPrimary tabular-nums">{money(collected)}</div><div className="mt-0.5 text-caption text-textMuted">Payments minus refunds</div></div>
        </div>
        <div className="rounded-panel border border-borderDark p-4">
          <div className="text-label font-medium text-textPrimary">Balance by age</div>
          <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-[#e4e7ec] dark:bg-white/10">{paid.map(([k, v, c]) => v > 0 && <span key={k} style={{ width: `${v / (balance || 1) * 100}%`, background: c }} />)}</div>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {paid.map(([k, v, c]) => (<div key={k}><div className="flex items-center gap-1.5 text-caption text-textMuted"><span className="size-2 rounded-[2px]" style={{ background: c }} />{k}</div><div className="mt-0.5 text-label text-textPrimary tabular-nums">{money(v)}</div></div>))}
          </div>
        </div>
        <div className="flex items-center justify-between"><span className="text-label font-medium text-textPrimary">{Math.max(owed.length, 1)} invoice{owed.length === 1 ? '' : 's'}</span><button type="button" onClick={() => ui.navigate('/invoices')} className="flex items-center gap-1 text-label text-textSecondary hover:text-textPrimary">Open in Invoices <ArrowUpRight className="size-3.5" /></button></div>
        <div className="overflow-hidden rounded-panel border border-borderDark">
          {(owed.length ? owed : invoices.slice(0, 1)).map(i => (
            <button key={i.code} type="button" onClick={() => onOpenInvoice(i.code)} className="flex h-11 w-full items-center gap-3 border-b border-borderDark px-3 text-left last:border-b-0 hover:bg-panelBg/60">
              <span className="w-20 text-label text-textPrimary tabular-nums">{i.code}</span>
              <span className="flex-1 text-caption text-textMuted tabular-nums">due {i.due}</span>
              <span className="text-label text-textPrimary tabular-nums">{money(i.amount)}</span>
              <Pill tone={i.status === 'Paid' ? 'green' : 'red'}>{i.status}</Pill>
            </button>
          ))}
          {!owed.length && !invoices.length && <div className="px-3 py-6 text-center text-label text-textMuted">No invoices for this customer yet</div>}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => ui.toast(`Reminder sent to ${b.customer}`)} className="inline-flex h-control flex-1 items-center justify-center gap-1.5 rounded-md border border-borderDark bg-appBg text-label text-textPrimary hover:bg-panelBg"><Send className="size-3.5 text-textMuted" /> Send reminder</button>
          <button type="button" onClick={() => ui.toast(`Opening a new note on ${b.customer}`)} className="inline-flex h-control flex-1 items-center justify-center gap-1.5 rounded-md border border-borderDark bg-appBg text-label text-textPrimary hover:bg-panelBg"><NotebookPen className="size-3.5 text-textMuted" /> Add note</button>
        </div>
      </div>
    </SlideDrawer>
  );
}
function WalletGlyph() { return <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-textMuted" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2" /><path d="M3 7v10a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2Z" /><circle cx="16.5" cy="14.5" r="1" fill="currentColor" /></svg>; }

/* ============================================================================
 * 11. Transaction detail (drawer)
 * ========================================================================== */
export function TransactionDetailDrawer({ tx, amount, onClose, onOpenInvoice }:
  { tx: Tx; amount: number; onClose: () => void; onOpenInvoice: (code: string) => void }) {
  const ui = useAppUI();
  const fee = Math.round(Math.abs(amount) * 0.029 * 100) / 100;
  const sign = amount < 0 ? '−' : '';
  const abs = Math.abs(amount);
  const pending = tx.status === 'Pending';
  return (
    <SlideDrawer open onClose={onClose} widthClass="w-[440px]"
      title={<span className="flex min-w-0 items-center gap-2"><Hash className="size-4 shrink-0 text-textMuted" /><span className="shrink-0 tabular-nums">{tx.code}</span><Pill tone={pending ? 'grey' : 'green'}>{tx.status}</Pill><span className="shrink-0 text-textSecondary tabular-nums">{sign}${abs.toLocaleString('en-US')}.00</span></span>}
      headerRight={<button type="button" aria-label="More" title="More" onClick={() => ui.toast(pending ? 'This transfer is still clearing' : 'Refund or receipt options')} className="flex size-7 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary"><Ellipsis className="size-4" /></button>}>
      <div className="flex flex-col gap-4 p-5">
        <div className="rounded-panel border border-borderDark p-4">
          <div className="text-caption text-textSecondary">{tx.type === 'Refund' ? 'Refunded' : 'Collected'}</div>
          <div className={`mt-1 text-[26px] leading-8 text-textPrimary tabular-nums ${tx.type === 'Refund' ? 'text-destructive' : ''}`}>{sign}${abs.toLocaleString('en-US')}.00</div>
          <div className="mt-0.5 text-caption text-textMuted">{tx.date} · {tx.method}</div>
        </div>
        <div className="text-label font-medium text-textPrimary">Details</div>
        <div>
          {([
            ['Type', tx.type], ['Date', tx.date], ['Customer', <RecChip key="c" name={tx.customer} onClick={() => ui.navigate('/customers')} />],
            ['Invoice', <button key="i" type="button" onClick={() => onOpenInvoice(tx.invoice)} className="inline-flex items-center gap-1.5 text-textPrimary hover:underline"><ReceiptText className="size-3.5 text-textMuted" />{tx.invoice}</button>],
            ['Method', <span key="m" className="flex items-center gap-2">{tx.method}</span>], ['Status', <Pill key="s" tone={pending ? 'grey' : 'green'}>{pending ? 'Pending' : 'Succeeded'}</Pill>],
            ...(tx.type === 'Refund' ? [] : [['Fee', `$${fee.toFixed(2)}`], ['Net', `$${(abs - fee).toFixed(2)}`]]),
          ] as [string, ReactNode][]).map(([k, v]) => (
            <div key={k} className="grid grid-cols-[104px_1fr] items-center gap-3 py-1.5 text-label"><span className="text-textMuted">{k}</span><span className="min-w-0 truncate text-textPrimary">{v}</span></div>
          ))}
        </div>
        <div className="text-label font-medium text-textPrimary">Activity</div>
        <Timeline items={[
          { title: pending ? 'Waiting for the bank' : tx.type === 'Refund' ? 'Refund sent' : 'Payment settled', sub: tx.date, dot: pending ? 'blueOpen' : 'green' },
          { title: `Matched to ${tx.invoice}`, sub: tx.date, dot: 'grey' },
          ...(pending ? [{ title: 'Settles in 1–2 business days', sub: 'ACH via Stripe', dot: 'grey' as Dot }] : []),
        ]} />
      </div>
    </SlideDrawer>
  );
}
