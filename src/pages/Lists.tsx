import React, { useEffect, useRef, useState } from 'react';
import {
  AlarmClock, Archive, ArrowDownWideNarrow, ArrowLeft, ArrowUpNarrowWide, ArrowUpDown, ArrowUpRight, AtSign, Bell, BellOff,
  Building2, CalendarClock, Check, CheckCheck, ChevronDown, CircleHelp, Copy, FileSignature, FileSpreadsheet, FileText, Forward,
  History, Inbox as InboxIcon, LayoutGrid, LifeBuoy, Link2, ListChecks, Lock, Mail, MailOpen, Maximize2, MessageSquare, Mic,
  Minimize2, MoreHorizontal, Paperclip, PenLine, Phone, Plus, Presentation, ReceiptText, RefreshCw, Reply, ReplyAll, Search, SendHorizontal,
  Settings, SlidersHorizontal, Sparkles, SquareCheck, Star, StickyNote, Target, Timer, Trash2, UserPlus, X,
} from 'lucide-react';
import { BorderBtn, GhostBtn, PageHeader, PrimaryBtn, QuickChatBtn, TabStrip, type TabDef } from '../components/Chrome';
import { CompanyMark, HeaderAvatarStack, PersonAvatar, Petal, Pill } from '../components/primitives';
import { ModalOverlay, Popover, SlideDrawer } from '../components/Overlays';
import { TeamOnlinePopoverContent } from '../components/GlobalOverlays';
import { useAppUI, type TaskDraft } from '../uiContext';
import {
  CONTRACTS, CONVERSATIONS, CUSTOMER_NAMES, DOCUMENTS, EMAILS, INBOX, INVOICES, LEADS, MEMORY, TASKS, TICKETS, money,
  type AgentId, type Doc, type EmailRow, type InboxItem,
} from '../data';

const fadeStyle: React.CSSProperties = { animation: 'fade-in .28s cubic-bezier(.16,1,.3,1) both' };
const popStyle: React.CSSProperties = { animation: 'fade-in-up .22s cubic-bezier(.16,1,.3,1) both' };
const ME = 'Jane Moore';
const YOU = 'You';
const ICON_BTN = 'flex size-7 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary';
const FIELD_LABEL = 'text-[11px] font-medium uppercase tracking-wide text-textMuted';
const FIELD_CONTROL = 'mt-1.5 h-9 w-full rounded-md border border-border bg-appBg px-3 text-label text-textPrimary outline-none placeholder:text-textMuted focus:border-textMuted/50';
type Tone = NonNullable<React.ComponentProps<typeof Pill>['tone']>;

/** Current time, formatted like the sample data ("2:14 PM"). */
const nowTime = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

function UnreadDot() {
  return <span className="size-2 shrink-0 rounded-full bg-[#2a78d6]" aria-label="Unread" />;
}

function CompanyChip({ name, className = '' }: { name: string; className?: string }) {
  return (
    <span className={`inline-flex h-5 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-appBg px-1.5 text-caption text-textPrimary ${className}`}>
      <CompanyMark name={name} size={16} />
      {name}
    </span>
  );
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return <div className="px-4 pb-1.5 pt-3.5 text-[11px] leading-4 tracking-[0.04em] text-textMuted">{children}</div>;
}

/* ---------------- Shared popover building blocks ---------------- */
function MenuItem({ icon, children, onClick, danger, active, trailing }: {
  icon?: React.ReactNode; children: React.ReactNode; onClick?: () => void; danger?: boolean; active?: boolean; trailing?: React.ReactNode;
}) {
  return (
    <button type="button" onClick={onClick}
      className={`flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-label hover:bg-panelBg ${danger ? 'text-destructive' : 'text-textPrimary'}`}>
      {icon && <span className="flex size-4 shrink-0 items-center justify-center [&>svg]:size-4">{icon}</span>}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {active ? <Check className="size-3.5 shrink-0" /> : trailing}
    </button>
  );
}
function MenuSep() {
  return <div className="my-1 h-px bg-border" />;
}
function MenuLabel({ children }: { children: React.ReactNode }) {
  return <div className="px-2 pb-1 pt-1.5 text-[10px] font-medium uppercase tracking-wider text-textMuted">{children}</div>;
}
function Switch({ on }: { on: boolean }) {
  return (
    <span className={`flex h-5 w-8 shrink-0 items-center rounded-full px-0.5 transition-colors duration-200 ${on ? 'bg-brand' : 'bg-black/15 dark:bg-white/20'}`}>
      <span className={`size-4 rounded-full bg-white shadow transition-transform duration-200 ${on ? 'translate-x-3' : 'translate-x-0'}`} />
    </span>
  );
}
function ToggleRow({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle} aria-pressed={on}
      className="flex h-9 w-full items-center gap-2.5 rounded-md px-2 text-left text-label text-textPrimary hover:bg-panelBg">
      <span className="flex-1">{label}</span>
      <Switch on={on} />
    </button>
  );
}
function DocTypeIcon({ type, className = '' }: { type: string; className?: string }) {
  const color = type === 'PDF' ? '#f04438' : type === 'DOCX' ? '#2e90fa' : type === 'PPTX' ? '#f79009' : '#12b76a';
  const icon = type === 'CSV' || type === 'XLSX' ? <FileSpreadsheet strokeWidth={1.8} />
    : type === 'PPTX' ? <Presentation strokeWidth={1.8} /> : <FileText strokeWidth={1.8} />;
  return <span aria-hidden="true" className={`shrink-0 text-[0px] [&>svg]:size-4 ${className}`} style={{ color }}>{icon}</span>;
}

/**
 * Tab strip whose right-hand tools sit in an overlay beside the strip instead of inside it.
 * TabStrip is a scroll container, so a Popover placed in its `right` slot would be clipped.
 */
export function ToolbarTabs({ tabs, active, onTab, children }: {
  tabs: TabDef[]; active: number; onTab: (i: number) => void; children: React.ReactNode;
}) {
  return (
    <div className="relative z-30 shrink-0">
      <TabStrip tabs={tabs} active={active} onTab={onTab} />
      <div className="absolute inset-y-0 right-2 flex items-center gap-1 pl-2">{children}</div>
    </div>
  );
}

/* ---------------- Inbox ---------------- */
const INBOX_ICONS = { user: LifeBuoy, clock: Timer, alarm: AlarmClock, refresh: RefreshCw, check: SquareCheck, message: MessageSquare, lead: Target } as const;
const INBOX_TONES: Record<string, string> = {
  grey: 'text-textMuted',
  orange: 'text-[#dc6803]',
  red: 'text-[#f04438]',
};

type InboxCat = 'messages' | 'money' | 'leads' | 'contracts' | 'tasks' | 'helpdesk';
interface InboxRow extends Omit<InboxItem, 'icon'> {
  idx: number;
  icon: InboxItem['icon'] | 'message' | 'lead';
  cat: InboxCat;
  day: 'Today' | 'Yesterday';
}
const CAT_TABS: InboxCat[] = ['messages', 'money', 'leads', 'contracts', 'tasks', 'helpdesk'];
const CAT_META: Record<InboxCat, { tab: string; record: string; open: string; path: string; page: string; tone: Tone }> = {
  messages: { tab: 'Messages', record: 'thread', open: 'Open in Messages', path: '/messages', page: 'Messages', tone: 'blue' },
  money: { tab: 'Money', record: 'invoice', open: 'Open in Invoices', path: '/invoices', page: 'Invoices', tone: 'amber' },
  leads: { tab: 'Leads', record: 'lead', open: 'Open in Leads', path: '/leads', page: 'Leads', tone: 'violet' },
  contracts: { tab: 'Contracts', record: 'contract', open: 'Open in Contracts', path: '/contracts', page: 'Contracts', tone: 'green' },
  tasks: { tab: 'Tasks', record: 'task', open: 'Open in Tasks', path: '/tasks', page: 'Tasks', tone: 'grey' },
  helpdesk: { tab: 'Helpdesk', record: 'ticket', open: 'Open in Helpdesk', path: '/helpdesk', page: 'Helpdesk', tone: 'red' },
};

/** Routes a notification to its tab. Order matters: a "Due today" task about an invoice is still a task. */
function classifyInbox(r: InboxItem): InboxCat {
  const text = `${r.title} ${r.detail}`;
  if (/^Due today:/.test(r.title)) return 'tasks';
  if (/\bTK-\d+/.test(text)) return 'helpdesk';
  if (/\bCT-\d+/.test(text)) return 'contracts';
  if (/\bINV-\d+/.test(text)) return 'money';
  if (/messag|check-in|replied|comment/i.test(text)) return 'messages';
  return 'leads';
}

const INBOX_EXTRA: Omit<InboxRow, 'idx'>[] = [
  { icon: 'message', tone: 'grey', title: 'Veronica Han sent you a message', detail: 'Quarterly check-in · Heritage Manufacturing', chip: 'Heritage Manufacturing', time: '4:12 PM', cat: 'messages', day: 'Yesterday' },
  { icon: 'message', tone: 'grey', title: 'Sarah Silva replied in Quarterly check-in', detail: 'Security review is done on our side · Alpine Secure', chip: 'Alpine Secure', time: '3:40 PM', cat: 'messages', day: 'Yesterday' },
  { icon: 'message', tone: 'grey', title: 'John Harry sent you a message', detail: 'Quarterly check-in · Summit Software Systems', chip: 'Summit Software Systems', time: '2:05 PM', cat: 'messages', day: 'Yesterday' },
  { icon: 'lead', tone: 'orange', title: 'New lead: Kite Mobility', detail: 'Nadia Kowalski · Head of Operations · $15,480', chip: 'Kite Mobility', time: '1:30 PM', cat: 'leads', day: 'Yesterday' },
  { icon: 'lead', tone: 'red', title: 'Lead closing soon: Juniper Legal', detail: 'Expected Dec 15, 2026 · $7,920 · Qualified', chip: 'Juniper Legal', time: '11:15 AM', cat: 'leads', day: 'Yesterday' },
  { icon: 'lead', tone: 'orange', title: 'Lead gone quiet: Nimbus Weather', detail: 'No contact for 7 days · Kenji Costa', chip: 'Nimbus Weather', time: '9:00 AM', cat: 'leads', day: 'Yesterday' },
  { icon: 'lead', tone: 'orange', title: 'New lead: Foxglove Health', detail: 'Mateo Rossi · COO · $22,680', chip: 'Foxglove Health', time: '8:20 AM', cat: 'leads', day: 'Yesterday' },
  { icon: 'check', tone: 'orange', title: 'Due today: Send renewal proposal to Matrix Networks', detail: 'CT-1031 · Scale plan · owner Jane Moore', chip: 'Matrix Networks', time: '5:00 PM', cat: 'tasks', day: 'Yesterday' },
  { icon: 'check', tone: 'grey', title: 'Due today: Prepare QBR deck for Quantum Innovations', detail: 'Quarterly business review · owner Jane Moore', chip: 'Quantum Innovations', time: '4:30 PM', cat: 'tasks', day: 'Yesterday' },
  { icon: 'check', tone: 'grey', title: 'Due today: Review security questionnaire from Dynamo', detail: 'Dynamo Systems · DOCX · owner John Harry', chip: 'Dynamo Systems', time: '4:00 PM', cat: 'tasks', day: 'Yesterday' },
  { icon: 'check', tone: 'red', title: 'Due today: Chase payment for INV-00010', detail: 'Quantum Innovations · owner John Harry', chip: 'INV-00010', chipKind: 'invoice', time: '9:00 AM', cat: 'tasks', day: 'Yesterday' },
  { icon: 'alarm', tone: 'red', title: 'TK-1151 missed its first reply target', detail: 'API returns 429 too many requests · Bosphorus Systems', chip: 'Bosphorus Systems', time: '8:45 AM', cat: 'helpdesk', day: 'Yesterday' },
];

const INBOX_ROWS: InboxRow[] = [
  ...INBOX.map((r, i) => ({ ...r, idx: i, cat: classifyInbox(r), day: 'Today' as const })),
  ...INBOX_EXTRA.map((r, i) => ({ ...r, idx: INBOX.length + i })),
];

/** Facts shown in the drawer for the record a notification points at. */
function inboxFacts(r: InboxRow): { label: string; node: React.ReactNode }[] {
  const code = r.title.match(/\b(?:TK|CT|INV)-\d+/)?.[0];
  const parts = r.detail.split(' · ');
  const chip = r.chipKind === 'invoice' && r.chip
    ? (
      <span className="inline-flex h-5 items-center gap-1.5 rounded-md border border-border bg-appBg px-1.5 text-caption tabular-nums text-textPrimary">
        <ReceiptText className="size-3.5 text-textMuted" /> {r.chip}
      </span>
    )
    : r.chip ? <CompanyChip name={r.chip} /> : <span className="text-textMuted">—</span>;
  const out: { label: string; node: React.ReactNode }[] = [];

  if (r.cat === 'helpdesk') {
    const t = code ? TICKETS.find(x => x.code === code) : undefined;
    out.push({ label: 'Ticket', node: <span className="tabular-nums">{code ?? '—'}</span> });
    out.push({ label: 'Subject', node: t?.subject ?? parts[0] });
    out.push({ label: 'Customer', node: chip });
    if (t) {
      out.push({ label: 'Requester', node: t.requester });
      out.push({ label: 'Priority', node: `${t.priority} · ${t.status}` });
      out.push({
        label: 'Target',
        node: <span className={t.targetTone === 'red' ? 'text-destructive' : t.targetTone === 'orange' ? 'text-[#dc6803]' : ''}>{t.target}</span>,
      });
    }
  } else if (r.cat === 'money') {
    const t = code ? INVOICES.find(x => x.code === code) : undefined;
    out.push({ label: 'Invoice', node: <span className="tabular-nums">{code ?? r.chip ?? '—'}</span> });
    out.push({ label: 'Customer', node: t ? <CompanyChip name={t.customer} /> : chip });
    if (t) {
      out.push({ label: 'Outstanding', node: <span className="tabular-nums">{money(t.amount)}</span> });
      out.push({ label: 'Status', node: <span className="text-destructive">{t.dueLabel}</span> });
      out.push({ label: 'Contract', node: <span className="tabular-nums">{t.contract}</span> });
    } else {
      out.push({ label: 'Detail', node: r.detail });
    }
  } else if (r.cat === 'contracts') {
    const t = code ? CONTRACTS.find(x => x.code === code) : undefined;
    out.push({ label: 'Contract', node: <span className="tabular-nums">{code ?? '—'}</span> });
    out.push({ label: 'Customer', node: t ? <CompanyChip name={t.customer} /> : chip });
    if (t) {
      out.push({ label: 'Plan', node: t.name });
      out.push({ label: 'Annual value', node: <span className="tabular-nums">{money(t.value)}</span> });
      out.push({ label: 'Status', node: t.status });
      out.push({ label: 'Renewal', node: t.renewal });
    } else {
      out.push({ label: 'Detail', node: r.detail });
    }
  } else if (r.cat === 'tasks') {
    const title = r.title.replace(/^Due today: /, '');
    const t = TASKS.find(x => x.title === title);
    const inv = title.match(/\bINV-\d+/)?.[0];
    out.push({ label: 'Task', node: title });
    out.push({ label: 'Customer', node: chip });
    if (t) {
      out.push({ label: 'Owner', node: t.owner });
      out.push({ label: 'Due', node: <span className={t.dueTone === 'red' ? 'text-destructive' : t.dueTone === 'orange' ? 'text-[#dc6803]' : ''}>{t.due}</span> });
    }
    if (inv) out.push({ label: 'Invoice', node: <span className="tabular-nums">{inv}</span> });
  } else if (r.cat === 'messages') {
    const person = r.title.replace(/\s+(sent you a message|messaged you|replied in.*)$/, '');
    out.push({ label: 'Thread', node: parts[0] });
    out.push({ label: 'From', node: person || r.title });
    out.push({ label: 'Customer', node: chip });
  } else {
    const t = LEADS.find(x => x.company === r.chip);
    out.push({ label: 'Lead', node: r.chip ?? r.title });
    if (t) {
      out.push({ label: 'Contact', node: `${t.contact} · ${t.role}` });
      out.push({ label: 'Stage', node: t.stage });
      out.push({ label: 'Value', node: <span className="tabular-nums">{money(t.value)} / yr</span> });
      out.push({ label: 'Expected close', node: t.close });
    } else {
      out.push({ label: 'Detail', node: r.detail });
    }
  }
  return out;
}

export function InboxPage() {
  const ui = useAppUI();
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState('');
  const [readSet, setReadSet] = useState<Set<number>>(() => new Set());
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  const isUnread = (r: InboxRow) => !readSet.has(r.idx);
  const inTab = (r: InboxRow) => {
    if (tab === 0) return true;
    if (tab === 1) return isUnread(r);
    return r.cat === CAT_TABS[tab - 2];
  };
  const rows = INBOX_ROWS.filter(r => inTab(r) && (!q || `${r.title} ${r.detail} ${r.chip ?? ''}`.toLowerCase().includes(q.toLowerCase())));
  const days = (['Today', 'Yesterday'] as const).map(d => ({ d, rows: rows.filter(r => r.day === d) })).filter(g => g.rows.length > 0);

  const tabs: TabDef[] = [
    { label: 'All' },
    { label: 'Unread', count: INBOX_ROWS.filter(isUnread).length },
    ...CAT_TABS.map(cat => ({ label: CAT_META[cat].tab, count: INBOX_ROWS.filter(r => r.cat === cat).length })),
  ];

  const openRow = INBOX_ROWS.find(r => r.idx === openIdx) ?? null;

  const markRead = (idx: number) => setReadSet(prev => (prev.has(idx) ? prev : new Set(prev).add(idx)));
  const toggleRead = (idx: number) => setReadSet(prev => {
    const next = new Set(prev);
    if (next.has(idx)) next.delete(idx); else next.add(idx);
    return next;
  });
  const markAll = () => {
    setReadSet(new Set(INBOX_ROWS.map(r => r.idx)));
    ui.toast('All notifications marked as read');
  };
  const jump = (r: InboxRow) => {
    setOpenIdx(null);
    ui.navigate(CAT_META[r.cat].path);
    ui.toast(`Opened in ${CAT_META[r.cat].page}`);
  };
  const taskPreset = (r: InboxRow): TaskDraft => {
    const inv = r.title.match(/\bINV-\d+/)?.[0];
    const ct = r.title.match(/\bCT-\d+/)?.[0];
    const tk = r.title.match(/\bTK-\d+/)?.[0];
    const linked = inv ? `Invoice ${inv}`
      : ct ? `Contract ${ct}${CONTRACTS.find(c => c.code === ct) ? ` · ${CONTRACTS.find(c => c.code === ct)?.name}` : ''}`
        : tk ? `${tk} · ${r.detail.split(' · ')[0]}`
          : r.detail.split(' · ')[0];
    return { title: r.title.replace(/^Due today: /, ''), company: r.chipKind === 'invoice' ? '' : r.chip ?? '', linked };
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col" style={fadeStyle}>
        <PageHeader
          icon={<InboxIcon className="size-4 text-textMuted" strokeWidth={1.8} />}
          title={<span className="font-medium">Inbox</span>}
          searchPlaceholder="Search notifications"
          searchValue={q}
          onSearch={setQ}
        />
        <TabStrip tabs={tabs} active={tab} onTab={setTab}
          right={<GhostBtn onClick={markAll} title="Mark every notification as read"><CheckCheck className="size-3.5" /> Mark all as read</GhostBtn>}
        />
        <div className="nice-scroll min-h-0 flex-1 overflow-y-auto px-12 py-4">
          {days.length === 0 && (
            <div className="flex flex-col items-center rounded-panel border border-dashed border-border px-6 py-14 text-center">
              <span className="flex size-10 items-center justify-center rounded-full bg-panelBg text-textMuted"><CheckCheck className="size-5" /></span>
              <div className="mt-3 text-label font-medium text-textPrimary">{tab === 1 && !q ? 'You’re all caught up' : 'No notifications here'}</div>
              <div className="mt-1 text-caption text-textMuted">{q ? `Nothing matches “${q}”` : 'New notifications will show up in this list'}</div>
            </div>
          )}
          {days.map(gr => (
            <div key={gr.d} className="mb-5 last:mb-0">
              <div className="px-4 text-label text-textMuted">{gr.d}</div>
              <div className="mt-2 overflow-hidden rounded-panel border border-border bg-appBg">
                <div className="divide-y divide-border">
                  {gr.rows.map(r => {
                    const Icon = INBOX_ICONS[r.icon];
                    const unread = isUnread(r);
                    return (
                      <button key={r.idx} type="button" onClick={() => { markRead(r.idx); setOpenIdx(r.idx); }}
                        className="flex h-[52px] w-full cursor-pointer items-center gap-3 px-4 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
                        <Icon className={`size-4 shrink-0 ${INBOX_TONES[r.tone]}`} strokeWidth={1.9} />
                        <span className={`w-[310px] shrink-0 truncate text-label text-textPrimary ${unread ? 'font-medium' : 'font-normal'}`}>{r.title}</span>
                        <span className="min-w-0 flex-1 truncate text-label text-textMuted">{r.detail}</span>
                        {r.chip && (
                          <span className="flex w-[180px] shrink-0 justify-end">
                            {r.chipKind === 'invoice' ? (
                              <span className="inline-flex h-5 items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-appBg px-1.5 text-caption tabular-nums text-textPrimary">
                                <ReceiptText className="size-3.5 text-textMuted" /> {r.chip}
                              </span>
                            ) : (
                              <CompanyChip name={r.chip} />
                            )}
                          </span>
                        )}
                        <span className="flex w-2 shrink-0 justify-center">{unread && <UnreadDot />}</span>
                        <span className="w-[58px] shrink-0 whitespace-nowrap text-right text-caption tabular-nums text-textMuted">{r.time}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <SlideDrawer
        open={openIdx !== null}
        onClose={() => setOpenIdx(null)}
        title="Notification"
        icon={<Bell className="size-4" />}
        widthClass="w-[420px]"
        footer={openRow && (
          <>
            <BorderBtn onClick={() => toggleRead(openRow.idx)} className="justify-center">
              {isUnread(openRow) ? <MailOpen className="size-3.5" /> : <Mail className="size-3.5" />} {isUnread(openRow) ? 'Mark as read' : 'Mark unread'}
            </BorderBtn>
            <PrimaryBtn onClick={() => jump(openRow)}><ArrowUpRight className="size-3.5" /> {CAT_META[openRow.cat].open}</PrimaryBtn>
          </>
        )}
      >
        {openRow && (() => {
          const Icon = INBOX_ICONS[openRow.icon];
          const meta = CAT_META[openRow.cat];
          const facts = inboxFacts(openRow);
          return (
            <div className="p-5">
              <div className="flex items-start gap-3">
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-appBg ${INBOX_TONES[openRow.tone]}`}>
                  <Icon className="size-5" strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-title font-medium leading-6 text-textPrimary">{openRow.title}</h2>
                  <div className="mt-1 flex items-center gap-1.5 text-caption text-textMuted">
                    <span>{openRow.day} · {openRow.time}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      {isUnread(openRow) && <UnreadDot />}
                      {isUnread(openRow) ? 'Unread' : 'Read'}
                    </span>
                  </div>
                </div>
              </div>
              <p className="mt-4 text-body leading-6 text-textSecondary">{openRow.detail}</p>

              <div className="mt-5 overflow-hidden rounded-panel border border-border">
                <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
                  <span className="text-caption font-medium uppercase tracking-wide text-textMuted">Related {meta.record}</span>
                  <Pill tone={meta.tone} dot className="capitalize">{meta.tab.replace(/s$/, '')}</Pill>
                </div>
                <div className="divide-y divide-border">
                  {facts.map(f => (
                    <div key={f.label} className="flex items-center gap-3 px-3 py-2.5">
                      <span className="w-[104px] shrink-0 text-caption text-textMuted">{f.label}</span>
                      <span className="min-w-0 flex-1 truncate text-label text-textPrimary">{f.node}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button type="button" onClick={() => { setOpenIdx(null); ui.openNewTask(taskPreset(openRow)); }}
                className="mt-5 inline-flex h-control w-full items-center justify-center gap-1.5 rounded-md border border-border bg-appBg px-2.5 text-label text-textPrimary hover:bg-panelBg">
                <ListChecks className="size-3.5" /> Create task
              </button>
            </div>
          );
        })()}
      </SlideDrawer>
    </div>
  );
}

/* ---------------- Messages ---------------- */
const displayName = (name: string) => name.replace(/\s*…\s*$/, '').trim();

function DatePill({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-5 flex items-center gap-3">
      <span className="h-px flex-1 bg-border" />
      <span className="inline-flex h-5 items-center rounded-full border border-border bg-appBg px-2.5 text-caption text-textMuted">{children}</span>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

function Bubble({ name, time, text, tag, amber }: { name: string; time: string; text: string; tag?: React.ReactNode; amber?: boolean }) {
  return (
    <div className="mb-5 flex gap-3">
      <PersonAvatar name={name} size={32} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="text-label font-medium text-textPrimary">{name}</span>
          {tag}
          <span className="text-caption text-textMuted">{time}</span>
        </div>
        {amber ? (
          <p className="mt-1 rounded-lg border border-[#fedf89] bg-[#fffaeb] px-3 py-2 text-body leading-6 text-textPrimary dark:border-amber-500/20 dark:bg-amber-500/10">{text}</p>
        ) : (
          <p className="mt-0.5 text-body leading-6 text-textPrimary">{text}</p>
        )}
      </div>
    </div>
  );
}

type Channel = 'Message' | 'Internal note' | 'Email';
type SortMode = 'newest' | 'oldest' | 'unread' | 'company';
type MsgKind = 'text' | 'note' | 'email' | 'doc' | 'call';
interface Msg { id: number; kind: MsgKind; from: string; text: string; time: string; day: string; doc?: Doc }
interface Conv {
  id: string; name: string; company: string; group: string; subject: string; preview: string; time: string;
  unread?: boolean; muted?: boolean; archived?: boolean; seed: number;
}

const INITIAL_CONVS: Conv[] = CONVERSATIONS.map((c, i) => ({ ...c, id: `c${i}`, seed: i }));
const GROUP_RANK: Record<string, number> = { TODAY: 0, YESTERDAY: 1, 'THIS WEEK': 2 };
const SORT_OPTIONS: { id: SortMode; label: string; icon: React.ReactNode }[] = [
  { id: 'newest', label: 'Newest first', icon: <ArrowDownWideNarrow className="size-4" /> },
  { id: 'oldest', label: 'Oldest first', icon: <ArrowUpNarrowWide className="size-4" /> },
  { id: 'unread', label: 'Unread first', icon: <Mail className="size-4" /> },
  { id: 'company', label: 'Company A–Z', icon: <Building2 className="size-4" /> },
];
const CHANNELS: { id: Channel; icon: React.ReactNode }[] = [
  { id: 'Message', icon: <MessageSquare className="size-4" /> },
  { id: 'Internal note', icon: <StickyNote className="size-4" /> },
  { id: 'Email', icon: <Mail className="size-4" /> },
];
const COMPOSER_TEMPLATES: { label: string; text: (first: string) => string }[] = [
  { label: 'Quick follow-up', text: first => `Hi ${first}, just following up on our thread. Do you have 15 minutes this week to pick this up again?` },
  { label: 'Share availability', text: first => `Hi ${first}, I'm free Tuesday and Thursday afternoon if either works for a quick call.` },
  { label: 'Send a recap', text: first => `Hi ${first}, quick recap of where we landed, plus the two things I'll send over by Friday.` },
];

/** One opening exchange per sample conversation, in CONVERSATIONS order. */
const SEED_THREADS: [day: string, time: string, from: 'me' | 'them', text: string][][] = [
  [['Yesterday', '8:41 AM', 'them', 'Hi Jane, could we find 30 minutes next week to go over adoption? A few teams aren\'t using the workflows yet.'],
    ['Yesterday', '1:18 PM', 'me', 'Of course, Veronica. Tuesday or Thursday afternoon both work on my side. I\'ll bring usage numbers per team.'],
    ['Today', '5:00 AM', 'them', 'Thursday at 2pm is perfect. Thanks!']],
  [['Yesterday', '9:05 AM', 'them', 'Hi Jane, the new AP inbox is live from Monday. Please route invoices there from now on.'],
    ['Yesterday', '11:32 AM', 'me', 'Noted. I\'ll update billing and send this month\'s invoice to the new address.'],
    ['Yesterday', '4:10 PM', 'them', 'Perfect, thank you.']],
  [['Yesterday', '10:14 AM', 'them', 'The security review is done on our side. The data processing addendum was the last open item.'],
    ['Yesterday', '12:40 PM', 'me', 'Great news. I\'ll get the countersigned copy over to legal today.'],
    ['Yesterday', '3:02 PM', 'them', 'Thanks Jane. Looking forward to the kickoff.']],
  [['Yesterday', '8:20 AM', 'them', 'Usage is up again this month. The weekly report has been really useful for our ops team.'],
    ['Yesterday', '9:47 AM', 'me', 'Glad to hear it. Want me to add a monthly roll-up for your leadership team?'],
    ['Yesterday', '1:05 PM', 'them', 'Yes please. Send it on the first Monday of each month.']],
  [['Yesterday', '7:58 AM', 'them', 'Our card expired, so the last payment didn\'t go through. Updating it today.'],
    ['Yesterday', '9:30 AM', 'me', 'No problem, John. I\'ll keep the invoice open until it clears.'],
    ['Yesterday', '2:12 PM', 'them', 'All sorted on our end.']],
  [['Yesterday', '11:00 AM', 'them', 'Can we add two more seats before the renewal?'],
    ['Yesterday', '1:45 PM', 'me', 'Of course. Seats are prorated, so you only pay for the remaining months.'],
    ['Yesterday', '5:20 PM', 'them', 'Let\'s do it.']],
  [['Sunday', '9:12 AM', 'them', 'The API started returning 429s again this morning after the sync job ran.'],
    ['Sunday', '10:03 AM', 'me', 'Thanks for flagging it. I\'ve raised the rate limit and opened TK-1151 to track it.'],
    ['Sunday', '11:26 AM', 'them', 'Appreciate the quick fix.']],
  [['Sunday', '1:10 PM', 'them', 'Do you have a template for the quarterly business review deck?'],
    ['Sunday', '2:33 PM', 'me', 'I do. I\'ll share the one we used with Quantum in this thread.'],
    ['Sunday', '4:00 PM', 'them', 'That would be great, thanks.']],
];

function seedThread(c: Conv): Msg[] {
  const rows = SEED_THREADS[c.seed] ?? [
    ['Today', '9:00 AM', 'them', `Hi Jane, thanks for reaching out about “${c.subject}”. What works best for you this week?`],
  ];
  return rows.map((m, i) => ({
    id: i, kind: 'text' as const, from: m[2] === 'me' ? ME : displayName(c.name), text: m[3], time: m[1], day: m[0],
  }));
}

function sortConvs(list: Conv[], mode: SortMode): Conv[] {
  if (mode === 'oldest') return [...list].reverse();
  if (mode === 'unread') return [...list].sort((a, b) => Number(Boolean(b.unread)) - Number(Boolean(a.unread)));
  if (mode === 'company') return [...list].sort((a, b) => a.company.localeCompare(b.company) || a.name.localeCompare(b.name));
  return [...list].sort((a, b) => (GROUP_RANK[a.group] ?? 3) - (GROUP_RANK[b.group] ?? 3));
}

function ActionCard({ tile, card, icon, title, sub, onClick }: {
  tile: string; card: string; icon: React.ReactNode; title: string; sub: string; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left ${card} hover:brightness-[0.98] dark:hover:brightness-150`}>
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${tile}`}>{icon}</span>
      <span className="min-w-0">
        <span className="block text-label font-medium text-textPrimary">{title}</span>
        <span className="mt-0.5 block truncate text-caption text-textMuted">{sub}</span>
      </span>
    </button>
  );
}

function NewMessageModal({ open, onClose, onCreate }: {
  open: boolean; onClose: () => void;
  onCreate: (v: { person: string; company: string; subject: string; body: string }) => void;
}) {
  const [person, setPerson] = useState('');
  const [company, setCompany] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  useEffect(() => {
    if (!open) return;
    setPerson(''); setCompany(''); setSubject(''); setBody('');
  }, [open]);
  const canStart = Boolean((person.trim() || company) && body.trim());
  return (
    <ModalOverlay open={open} onClose={onClose} backdrop="bg-white/60 backdrop-blur-[2px] dark:bg-black/55"
      cardClassName="flex max-h-[90vh] w-[520px] max-w-[94vw] flex-col overflow-hidden rounded-2xl border border-border bg-appBg shadow-[0_30px_80px_-20px_#00000040]">
      <div className="flex shrink-0 items-start justify-between gap-3 px-6 pb-4 pt-6">
        <div>
          <h2 className="text-heading font-medium text-textPrimary">New message</h2>
          <p className="mt-1 text-label text-textMuted">Pick a person or company, then write the first message.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className={ICON_BTN}><X className="size-4" /></button>
      </div>
      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto px-6">
        <div>
          <span className={FIELD_LABEL}>To</span>
          <input value={person} onChange={e => setPerson(e.target.value)} placeholder="Person, e.g. Veronica Han" className={FIELD_CONTROL} />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {['Veronica Han', 'John Harry', 'Sarah Silva', 'Priya Lindqvist'].map(p => (
              <button key={p} type="button" onClick={() => setPerson(p)} aria-pressed={person === p}
                className={`inline-flex h-6 items-center gap-1.5 rounded-full border pl-0.5 pr-2 text-caption transition-colors ${person === p ? 'border-textPrimary bg-panelBg font-medium text-textPrimary' : 'border-border bg-appBg text-textSecondary hover:bg-panelBg hover:text-textPrimary'}`}>
                <PersonAvatar name={p} size={18} /> {p}
              </button>
            ))}
          </div>
        </div>
        <label className="mt-5 block">
          <span className={FIELD_LABEL}>Company</span>
          <select value={company} onChange={e => setCompany(e.target.value)} className={FIELD_CONTROL}>
            <option value="">No company</option>
            {CUSTOMER_NAMES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="mt-5 block">
          <span className={FIELD_LABEL}>Subject</span>
          <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="What is this about?" className={FIELD_CONTROL} />
        </label>
        <label className="mt-5 block pb-6">
          <span className={FIELD_LABEL}>Message</span>
          <textarea value={body} onChange={e => setBody(e.target.value)} rows={5} placeholder={`Hi ${person.trim().split(' ')[0] || 'there'},`}
            className={`${FIELD_CONTROL} h-auto resize-none py-2 leading-5`} />
        </label>
      </div>
      <div className="flex shrink-0 justify-end gap-2 border-t border-border px-6 py-4">
        <button type="button" onClick={onClose}
          className="inline-flex h-control items-center rounded-md px-3 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">Cancel</button>
        <button type="button" disabled={!canStart} onClick={() => onCreate({ person: person.trim(), company, subject: subject.trim(), body })}
          className={`inline-flex h-control items-center gap-1.5 rounded-md px-3.5 text-label font-medium ${canStart ? 'bg-brand text-brandFg hover:opacity-90' : 'cursor-not-allowed bg-sendIdle text-white'}`}>
          <SendHorizontal className="size-3.5" /> Start conversation
        </button>
      </div>
    </ModalOverlay>
  );
}

function DocumentPickerModal({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (d: Doc) => void }) {
  const [dq, setDq] = useState('');
  useEffect(() => { if (open) setDq(''); }, [open]);
  const list = DOCUMENTS.filter(d => !dq || `${d.title} ${d.company} ${d.type}`.toLowerCase().includes(dq.toLowerCase()));
  return (
    <ModalOverlay open={open} onClose={onClose} backdrop="bg-white/60 backdrop-blur-[2px] dark:bg-black/55"
      cardClassName="flex h-[560px] max-h-[88vh] w-[560px] max-w-[94vw] flex-col overflow-hidden rounded-2xl border border-border bg-appBg shadow-[0_30px_80px_-20px_#00000040]">
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-4">
        <span className="text-title font-medium text-textPrimary">Share a document</span>
        <span className="text-caption text-textMuted">From their files</span>
        <div className="flex-1" />
        <button type="button" onClick={onClose} aria-label="Close" className={ICON_BTN}><X className="size-4" /></button>
      </div>
      <label className="mx-4 mt-3 flex h-control shrink-0 items-center gap-2 rounded-md border border-border bg-appBg px-2 text-textMuted focus-within:border-textMuted/50">
        <Search className="size-4 shrink-0" />
        <input value={dq} onChange={e => setDq(e.target.value)} placeholder="Search documents" autoFocus
          className="w-full bg-transparent text-label text-textPrimary outline-none placeholder:text-textMuted" />
      </label>
      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-3">
        {list.map(d => (
          <button key={`${d.title}-${d.company}`} type="button" onClick={() => onPick(d)}
            className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-panelBg">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#f2f4f7] dark:bg-white/5"><DocTypeIcon type={d.type} /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-label font-medium text-textPrimary">{d.title}</span>
              <span className="block truncate text-caption text-textMuted">{d.company} · {d.type}</span>
            </span>
            <span className="shrink-0 text-caption text-textMuted">{d.when}</span>
          </button>
        ))}
        {list.length === 0 && <div className="py-10 text-center text-label text-textMuted">No documents match</div>}
      </div>
    </ModalOverlay>
  );
}

export function MessagesPage() {
  const ui = useAppUI();
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<SortMode>('newest');
  const [convs, setConvs] = useState<Conv[]>(INITIAL_CONVS);
  const [threads, setThreads] = useState<Record<string, Msg[]>>({});
  const [sel, setSel] = useState<string>(INITIAL_CONVS[0].id);
  const [draft, setDraft] = useState('');
  const [channel, setChannel] = useState<Channel>('Message');
  const [recording, setRecording] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [docOpen, setDocOpen] = useState(false);
  const [emailNote, setEmailNote] = useState<{ subject: string; body: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1000);
  const dictateTimer = useRef<number | null>(null);

  const live = convs.filter(c => !c.archived);
  const selected = live.find(c => c.id === sel) ?? live[0] ?? convs[0];
  const selName = displayName(selected.name);
  const firstName = selName.split(' ')[0];
  const thread = threads[selected.id] ?? seedThread(selected);
  const matches = (c: Conv) => (tab === 0 || c.unread) && (!q || `${c.name} ${c.company} ${c.subject} ${c.preview}`.toLowerCase().includes(q.toLowerCase()));
  const sorted = sortConvs(live.filter(matches), sort);
  const groupOrder = sort === 'oldest' ? ['THIS WEEK', 'YESTERDAY', 'TODAY'] : ['TODAY', 'YESTERDAY', 'THIS WEEK'];
  const groups = sort === 'company'
    ? sorted.length ? [{ g: '', rows: sorted }] : []
    : groupOrder.map(g => ({ g, rows: sorted.filter(c => c.group === g) })).filter(gr => gr.rows.length > 0);

  const patchConv = (id: string, patch: Partial<Conv>) => setConvs(prev => prev.map(c => (c.id === id ? { ...c, ...patch } : c)));
  const pushMsg = (conv: Conv, msg: Msg) => {
    setThreads(prev => ({ ...prev, [conv.id]: [...(prev[conv.id] ?? seedThread(conv)), msg] }));
    patchConv(conv.id, {
      preview: msg.kind === 'doc' ? `Shared “${msg.doc?.title ?? 'a document'}”` : msg.text.slice(0, 64),
      time: nowTime(), group: 'TODAY', unread: false,
    });
  };
  const stopDictation = () => {
    if (dictateTimer.current !== null) {
      window.clearInterval(dictateTimer.current);
      dictateTimer.current = null;
    }
    setRecording(false);
  };
  const openConversation = (id: string) => {
    stopDictation();
    setSel(id);
    setDraft('');
    setEmailNote(null);
    patchConv(id, { unread: false });
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [sel, thread.length]);
  useEffect(() => () => { if (dictateTimer.current !== null) window.clearInterval(dictateTimer.current); }, []);

  /* ---- composer ---- */
  const send = () => {
    const text = draft.trim();
    if (!text) return;
    stopDictation();
    pushMsg(selected, {
      id: nextId.current++, kind: channel === 'Internal note' ? 'note' : channel === 'Email' ? 'email' : 'text',
      from: ME, text, time: nowTime(), day: 'Today',
    });
    setDraft('');
  };
  const insert = (snippet: string) => setDraft(d => `${d}${d && !d.endsWith(' ') ? ' ' : ''}${snippet}`);
  const mention = (name: string) => insert(`@${name} `);
  const applyDraft = () => {
    const last = [...thread].reverse().find(m => m.from !== ME && m.kind === 'text');
    const t = (last?.text ?? '').toLowerCase();
    let text = `Thanks ${firstName}. I'll follow up on “${selected.subject}” with everything you need before our next call.`;
    if (/invoice|payment|card|pay/.test(t)) text = `Thanks ${firstName}, I've kept the invoice open until the payment clears. I'll confirm as soon as it lands.`;
    else if (/seat/.test(t)) text = `Absolutely, ${firstName}. I'll add the seats today and send over the updated order form.`;
    else if (/429|api|error|bug/.test(t)) text = `Thanks for the update, ${firstName}. I've raised the rate limit and will keep an eye on it. TK-1151 tracks the fix.`;
    else if (/report|usage|roll-up/.test(t)) text = `Happy to set that up, ${firstName}. I'll schedule the roll-up for the first Monday of each month and add your leadership team.`;
    else if (/call|minutes|meeting|time|week/.test(t)) text = `Thanks ${firstName}, Thursday at 2pm works on my side too. I'll bring the ${selected.company} usage numbers per team.`;
    else if (/draft|proposal|paperwork|renew/.test(t)) text = `Thanks ${firstName}. I'll send the renewal paperwork this week with the same seat count and the annual billing terms.`;
    stopDictation();
    setDraft(channel === 'Internal note' ? `Note to self: ${text.charAt(0).toLowerCase()}${text.slice(1)}` : text);
    ui.toast('Draft added. Review it before sending');
  };
  const toggleMic = () => {
    if (recording) { stopDictation(); return; }
    const words = `Quick voice note, ${firstName}. I'll confirm the details with the ${selected.company} team tomorrow and update this thread.`.split(' ');
    let pos = 0;
    setRecording(true);
    dictateTimer.current = window.setInterval(() => {
      if (pos >= words.length) { stopDictation(); return; }
      const chunk = words.slice(pos, pos + 2).join(' ');
      pos += 2;
      setDraft(d => `${d}${d && !d.endsWith(' ') ? ' ' : ''}${chunk}${pos < words.length ? ' ' : ''}`);
    }, 190);
  };

  /* ---- thread actions ---- */
  const trackTask = () => ui.openNewTask({ title: `Follow up: ${selected.subject}`, company: selected.company, linked: selected.subject });
  const shareDoc = (d: Doc) => {
    pushMsg(selected, { id: nextId.current++, kind: 'doc', from: ME, text: d.title, time: nowTime(), day: 'Today', doc: d });
    setDocOpen(false);
    ui.toast(`Shared “${d.title}” with ${firstName}`);
  };
  const attachFile = () => {
    pushMsg(selected, { id: nextId.current++, kind: 'doc', from: ME, text: 'usage-report-Q4.pdf', time: nowTime(), day: 'Today', doc: { title: 'Usage report · Q4', company: selected.company, type: 'PDF', desc: 'Attached from this device.', by: ME, when: 'Today' } });
    ui.toast('Attached usage-report-Q4.pdf');
  };
  const scheduleCall = () => {
    pushMsg(selected, { id: nextId.current++, kind: 'call', from: ME, text: `Call scheduled for tomorrow at 2:00 PM with ${firstName}`, time: nowTime(), day: 'Today' });
    ui.toast('Call scheduled for tomorrow');
  };
  const sendEmailNote = () => {
    if (!emailNote) return;
    const body = emailNote.body.trim();
    const subject = emailNote.subject.trim() || `${selected.subject}`;
    pushMsg(selected, { id: nextId.current++, kind: 'email', from: ME, text: subject, time: nowTime(), day: 'Today' });
    setEmailNote(null);
    ui.toast(body ? `Email sent to ${firstName}` : `Email to ${firstName} needs a message`);
  };
  const archiveThread = (c: Conv) => {
    patchConv(c.id, { archived: true });
    const rest = live.filter(x => x.id !== c.id && matches(x));
    if (c.id === sel) openConversation((rest[0] ?? live.find(x => x.id !== c.id) ?? c).id);
    ui.toast('Conversation archived');
  };
  const createConversation = (v: { person: string; company: string; subject: string; body: string }) => {
    const id = `c-new-${nextId.current++}`;
    const conv: Conv = {
      id, name: v.person || v.company || 'New conversation', company: v.company || 'No company', group: 'TODAY',
      subject: v.subject || 'New conversation', preview: v.body.slice(0, 64), time: nowTime(), unread: false, seed: -1,
    };
    setConvs(prev => [conv, ...prev]);
    setThreads(prev => ({ ...prev, [id]: [{ id: nextId.current++, kind: 'text', from: ME, text: v.body, time: nowTime(), day: 'Today' }] }));
    setNewOpen(false);
    setTab(0);
    setQ('');
    stopDictation();
    setSel(id);
    setDraft('');
    setEmailNote(null);
    ui.toast(`Conversation with ${conv.name} started`);
  };

  const placeholder = recording ? 'Listening…'
    : channel === 'Internal note' ? 'Add an internal note, visible to your team only…'
      : channel === 'Email' ? `Email ${firstName}…` : `Write to ${firstName}…`;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col" style={fadeStyle}>
        <PageHeader
          icon={<MessageSquare className="size-4 text-textMuted" strokeWidth={1.8} />}
          title={<span className="font-medium">Messages</span>}
          searchPlaceholder="Search people, companies, messages"
          searchValue={q}
          onSearch={setQ}
        />
        <div className="flex min-h-0 flex-1">
          <aside className="flex w-[352px] shrink-0 flex-col border-r border-border">
            <ToolbarTabs
              tabs={[{ label: 'All', count: live.length }, { label: 'Unread', count: live.filter(c => c.unread).length }]}
              active={tab}
              onTab={setTab}
            >
              <Popover align="left" panelClassName="w-[208px] p-1"
                trigger={({ toggle }) => <BorderBtn onClick={toggle}><ArrowUpDown className="size-3.5" /> Sort</BorderBtn>}>
                {close => (
                  <div>
                    <MenuLabel>Sort by</MenuLabel>
                    {SORT_OPTIONS.map(o => (
                      <MenuItem key={o.id} icon={o.icon} active={sort === o.id} onClick={() => { setSort(o.id); close(); }}>{o.label}</MenuItem>
                    ))}
                  </div>
                )}
              </Popover>
              <PrimaryBtn onClick={() => setNewOpen(true)}><PenLine className="size-3.5" /> Message</PrimaryBtn>
            </ToolbarTabs>
            <div className="nice-scroll min-h-0 flex-1 overflow-y-auto">
              {groups.length === 0 && (
                <div className="px-6 py-12 text-center">
                  <div className="text-label font-medium text-textPrimary">{tab === 1 && !q ? 'Inbox zero' : 'No conversations'}</div>
                  <div className="mt-1 text-caption text-textMuted">{q ? `Nothing matches “${q}”` : 'You have no unread messages'}</div>
                </div>
              )}
              {groups.map(gr => (
                <div key={gr.g || 'all'} className="border-b border-border last:border-b-0">
                  {gr.g && <GroupLabel>{gr.g}</GroupLabel>}
                  <div className="divide-y divide-border">
                    {gr.rows.map(c => (
                      <button key={c.id} type="button" onClick={() => openConversation(c.id)}
                        className={`flex w-full gap-3 px-4 py-3 text-left ${c.id === sel ? 'bg-black/[0.04] dark:bg-white/[0.05]' : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.03]'}`}>
                        <span className="relative shrink-0 self-start">
                          <PersonAvatar name={c.name} size={36} className="block" />
                          <CompanyMark name={c.company} size={12} className="absolute -bottom-0.5 -right-0.5 ring-2 ring-appBg" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline gap-2">
                            <span className={`shrink-0 text-label text-textPrimary ${c.unread ? 'font-medium' : 'font-normal'}`}>{c.name}</span>
                            <span className="min-w-0 flex-1 truncate text-caption text-textMuted">{c.company}</span>
                            <span className="shrink-0 text-caption text-textMuted">{c.time}</span>
                          </span>
                          <span className="mt-0.5 block truncate text-label text-textPrimary">{c.subject}</span>
                          <span className="mt-0.5 flex items-center gap-2">
                            <span className="min-w-0 flex-1 truncate text-label text-textMuted">{c.preview}</span>
                            {c.muted && <BellOff className="size-3 shrink-0 text-textMuted" aria-label="Muted" />}
                            {c.unread && <UnreadDot />}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </aside>

          <section className="relative flex min-w-0 flex-1 flex-col">
            <div className="flex h-tabbar shrink-0 items-center gap-2.5 border-b border-border px-4">
              <PersonAvatar name={selected.name} size={28} />
              <span className="text-label font-medium text-textPrimary">{selName}</span>
              <span className="truncate text-label text-textMuted">{selected.subject}</span>
              <div className="flex-1" />
              <button type="button" onClick={() => ui.navigate('/customers')} title={`Open ${selected.company}`} aria-label={`Open ${selected.company}`}
                className="rounded-md hover:bg-panelBg">
                <CompanyChip name={selected.company} className="h-6 px-2" />
              </button>
              <button type="button" onClick={() => ui.navigate('/contracts')} title="Open contract CT-1002" aria-label="Open contract CT-1002"
                className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-appBg px-2 text-caption tabular-nums text-textPrimary hover:bg-panelBg">
                <FileSignature className="size-3.5 text-textMuted" /> CT-1002
              </button>
              <Popover align="right" panelClassName="w-[228px] p-1"
                trigger={({ toggle }) => (
                  <button type="button" onClick={toggle} className="flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-textPrimary" aria-label="More">
                    <MoreHorizontal className="size-4" />
                  </button>
                )}>
                {close => (
                  <div>
                    <MenuItem icon={selected.unread ? <Mail className="size-4" /> : <MailOpen className="size-4" />}
                      onClick={() => { close(); patchConv(selected.id, { unread: !selected.unread }); ui.toast(selected.unread ? 'Marked as read' : 'Marked as unread'); }}>
                      {selected.unread ? 'Mark as read' : 'Mark as unread'}
                    </MenuItem>
                    <MenuItem icon={<ListChecks className="size-4" />} onClick={() => { close(); trackTask(); }}>Create task</MenuItem>
                    <MenuItem icon={selected.muted ? <Bell className="size-4" /> : <BellOff className="size-4" />}
                      onClick={() => { close(); patchConv(selected.id, { muted: !selected.muted }); ui.toast(selected.muted ? 'Notifications unmuted' : 'Notifications muted'); }}>
                      {selected.muted ? 'Unmute notifications' : 'Mute notifications'}
                    </MenuItem>
                    <MenuSep />
                    <MenuItem icon={<Archive className="size-4" />} onClick={() => { close(); archiveThread(selected); }}>Archive thread</MenuItem>
                  </div>
                )}
              </Popover>
            </div>

            <div ref={scrollRef} className="nice-scroll min-h-0 flex-1 overflow-y-auto">
              <div className="mx-auto w-full max-w-[560px] px-4 pt-4">
                <button type="button" onClick={() => setEmailNote(emailNote ? null : { subject: '', body: '' })}
                  className="flex h-control w-full items-center justify-center gap-2 rounded-md border border-border bg-appBg text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
                  <Mail className="size-4 text-textMuted" /> Email {firstName} directly
                </button>
                <div className="mt-2 flex flex-col gap-2">
                  <ActionCard
                    tile="bg-[#fce4ee] text-[#d6336c] dark:bg-pink-500/20 dark:text-pink-300"
                    card="bg-[#fdf2f5] dark:bg-pink-500/10"
                    icon={<ListChecks className="size-[18px]" />}
                    title="Track a task"
                    sub={`Turn this conversation into a task for ${selected.company}`}
                    onClick={trackTask}
                  />
                  <ActionCard
                    tile="bg-[#dbeafe] text-[#2a78d6] dark:bg-blue-500/20 dark:text-blue-300"
                    card="bg-[#f0f6ff] dark:bg-blue-500/10"
                    icon={<FileText className="size-[18px]" />}
                    title="Share a document"
                    sub="Attach a proposal, contract or report from their files"
                    onClick={() => setDocOpen(true)}
                  />
                  <ActionCard
                    tile="bg-[#d3f4e2] text-[#12a15c] dark:bg-green-500/20 dark:text-green-300"
                    card="bg-[#eefaf3] dark:bg-green-500/10"
                    icon={<Phone className="size-[18px]" />}
                    title="Schedule a call"
                    sub={`Add a call with ${firstName} to tomorrow's tasks`}
                    onClick={scheduleCall}
                  />
                </div>
              </div>
              <div className="px-6 pb-6 pt-2">
                {thread.map((m, i) => (
                  <React.Fragment key={m.id}>
                    {(i === 0 || thread[i - 1].day !== m.day) && <DatePill>{m.day}</DatePill>}
                    {m.kind === 'doc' && m.doc ? (
                      <div className="mb-5 flex gap-3">
                        <PersonAvatar name={m.from} size={32} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2">
                            <span className="text-label font-medium text-textPrimary">{m.from}</span>
                            <span className="text-caption text-textMuted">{m.time}</span>
                          </div>
                          <button type="button" onClick={() => ui.navigate('/documents')} title="Open in Documents"
                            className="mt-1 flex w-full max-w-[380px] items-center gap-3 rounded-lg border border-border bg-appBg px-3 py-2.5 text-left hover:bg-panelBg"
                            style={popStyle}>
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#eff8ff] text-[#2e90fa] dark:bg-blue-500/20 dark:text-blue-300">
                              <DocTypeIcon type={m.doc.type} />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-label font-medium text-textPrimary">{m.doc.title}</span>
                              <span className="block truncate text-caption text-textMuted">{m.doc.type} · {m.doc.company}</span>
                            </span>
                            <ArrowUpRight className="ml-auto size-3.5 shrink-0 text-textMuted" />
                          </button>
                        </div>
                      </div>
                    ) : m.kind === 'call' ? (
                      <div className="mb-5 flex gap-3" style={popStyle}>
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#d3f4e2] text-[#12a15c] dark:bg-green-500/20 dark:text-green-300">
                          <Phone className="size-4" />
                        </span>
                        <span className="inline-flex items-center gap-2 self-center rounded-lg border border-border bg-appBg px-3 py-2 text-label text-textPrimary">
                          <CalendarClock className="size-3.5 shrink-0 text-textMuted" /> {m.text}
                        </span>
                      </div>
                    ) : m.kind === 'note' ? (
                      <Bubble name={m.from} time={m.time} text={m.text} amber
                        tag={<Pill tone="amber"><Lock className="size-3" />Internal note</Pill>} />
                    ) : (
                      <Bubble name={m.from} time={m.time} text={m.text}
                        tag={m.kind === 'email' ? <Pill tone="blue"><Mail className="size-3" />Emailed {firstName}</Pill> : undefined} />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* floating "New email" box for Email {firstName} directly */}
            {emailNote && (
              <div className="absolute right-4 top-[52px] z-20 w-[420px] max-w-[calc(100%-32px)] overflow-hidden rounded-2xl border border-border bg-appBg shadow-2xl"
                style={{ animation: 'lg-in .26s cubic-bezier(.16,1,.3,1) both' }}>
                <div className="flex h-11 items-center gap-2 border-b border-border px-4">
                  <Mail className="size-4 text-textMuted" />
                  <span className="text-label font-medium text-textPrimary">New email</span>
                  <span className="truncate text-caption text-textMuted">to {selName}</span>
                  <div className="flex-1" />
                  <button type="button" onClick={() => setEmailNote(null)} aria-label="Close" className={ICON_BTN}><X className="size-4" /></button>
                </div>
                <label className="flex h-10 items-center gap-3 border-b border-border px-4">
                  <span className="w-11 shrink-0 text-label text-textMuted">Subject</span>
                  <input value={emailNote.subject} onChange={e => setEmailNote({ ...emailNote, subject: e.target.value })} placeholder={`Re: ${selected.subject}`}
                    autoFocus className="w-full bg-transparent text-label text-textPrimary outline-none placeholder:text-textMuted" />
                </label>
                <textarea value={emailNote.body} onChange={e => setEmailNote({ ...emailNote, body: e.target.value })} rows={6} placeholder={`Hi ${firstName},`}
                  className="block w-full resize-none bg-transparent px-4 py-3 text-body leading-6 text-textPrimary outline-none placeholder:text-textMuted" />
                <div className="flex items-center gap-2 border-t border-border px-4 py-2.5">
                  <button type="button" onClick={sendEmailNote} disabled={!emailNote.body.trim()}
                    className={`inline-flex h-control items-center gap-1.5 rounded-md px-3 text-label font-medium ${emailNote.body.trim() ? 'bg-brand text-brandFg hover:opacity-90' : 'cursor-not-allowed bg-sendIdle text-white'}`}>
                    <SendHorizontal className="size-3.5" /> Send
                  </button>
                  <span className="truncate text-caption text-textMuted">From jane@locally.inc</span>
                  <button type="button" onClick={() => setEmailNote(null)} aria-label="Discard email" title="Discard" className={`${ICON_BTN} ml-auto`}>
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            )}

            <div className="shrink-0 px-4 pb-4 pt-2">
              <div className={`rounded-panel border p-3 shadow-[0_1px_2px_#00000008] ${channel === 'Internal note' ? 'border-[#fedf89] bg-[#fffaeb]/60 dark:border-amber-500/30 dark:bg-amber-500/10' : 'border-border bg-appBg'}`}>
                <input
                  type="text"
                  value={draft}
                  onChange={e => setDraft(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
                  placeholder={placeholder}
                  aria-label="Message"
                  className="w-full bg-transparent text-body text-textPrimary outline-none placeholder:text-textMuted"
                />
                <div className="mt-4 flex items-center gap-1">
                  <Popover side="top" panelClassName="w-[232px] p-1"
                    trigger={({ toggle }) => (
                      <button type="button" onClick={toggle} className="flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-textPrimary" aria-label="Add">
                        <Plus className="size-4" />
                      </button>
                    )}>
                    {close => (
                      <div>
                        <MenuItem icon={<FileText className="size-4" />} onClick={() => { close(); setDocOpen(true); }}>Share a document</MenuItem>
                        <MenuItem icon={<Paperclip className="size-4" />} onClick={() => { close(); attachFile(); }}>Attach file</MenuItem>
                        <MenuSep />
                        <MenuLabel>Insert template</MenuLabel>
                        {COMPOSER_TEMPLATES.map(t => (
                          <MenuItem key={t.label} onClick={() => { close(); setDraft(d => `${d}${d && !d.endsWith(' ') ? ' ' : ''}${t.text(firstName)}`); }}>{t.label}</MenuItem>
                        ))}
                      </div>
                    )}
                  </Popover>
                  <Popover side="top" panelClassName="w-[224px] p-1"
                    trigger={({ toggle }) => (
                      <button type="button" onClick={toggle} className="flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-textPrimary" aria-label="Mention">
                        <AtSign className="size-4" />
                      </button>
                    )}>
                    {close => (
                      <div>
                        <MenuLabel>Mention a teammate</MenuLabel>
                        {['Jane Moore', 'Veronica Han', 'John Harry', 'Lily Sinh Katty'].map(name => (
                          <MenuItem key={name} onClick={() => { close(); mention(name); }}
                            icon={<PersonAvatar name={name} size={18} className="rounded-full" />}>
                            {name}
                          </MenuItem>
                        ))}
                      </div>
                    )}
                  </Popover>
                  <span className="mx-1 h-4 w-px bg-border" />
                  <Popover side="top" panelClassName="w-[184px] p-1"
                    trigger={({ toggle }) => (
                      <button type="button" onClick={toggle} className="flex h-7 items-center gap-1.5 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary" aria-label="Composer channel">
                        {CHANNELS.find(c => c.id === channel)?.icon} {channel} <ChevronDown className="size-3 text-textMuted" />
                      </button>
                    )}>
                    {close => CHANNELS.map(c => (
                      <MenuItem key={c.id} icon={c.icon} active={channel === c.id} onClick={() => { setChannel(c.id); close(); }}>{c.id}</MenuItem>
                    ))}
                  </Popover>
                  <button type="button" onClick={applyDraft} title="Draft a contextual reply with Rune"
                    className="flex h-7 items-center gap-1.5 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
                    <Petal agent="rune" size={14} /> Draft
                  </button>
                  {recording && (
                    <span className="ml-1 inline-flex items-center gap-1.5 text-caption text-[#f04438]" role="status">
                      <span className="size-1.5 animate-pulse rounded-full bg-current" /> Listening…
                    </span>
                  )}
                  <div className="flex-1" />
                  <button type="button" onClick={toggleMic} aria-label={recording ? 'Stop dictation' : 'Dictate'} aria-pressed={recording}
                    className={`flex size-7 items-center justify-center rounded-md ${recording ? 'text-[#f04438]' : 'text-textMuted hover:bg-panelBg hover:text-textPrimary'}`}>
                    <Mic className={`size-4 ${recording ? 'animate-[dictate-pulse_1.1s_ease-in-out_infinite]' : ''}`} />
                  </button>
                  <button type="button" onClick={send} aria-label="Send"
                    className={`flex size-7 items-center justify-center rounded-md text-white ${draft.trim() ? 'bg-brand hover:opacity-90' : 'bg-textMuted/60 hover:bg-textSecondary'}`}>
                    <SendHorizontal className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <NewMessageModal open={newOpen} onClose={() => setNewOpen(false)} onCreate={createConversation} />
      <DocumentPickerModal open={docOpen} onClose={() => setDocOpen(false)} onPick={shareDoc} />
    </div>
  );
}

/* ---------------- Emails ---------------- */
type Folder = 'inbox' | 'sent' | 'drafts' | 'archive';
type ReplyMode = 'reply' | 'reply-all' | 'forward';
interface ThreadMsg { id: string; from: string; email?: string; to: string; preview: string; body: string[]; when: string; attachment?: string }
interface EmailItem extends EmailRow {
  id: string; folder: Folder; archived?: boolean; email?: string; participants: string[]; thread: ThreadMsg[];
  lead?: { label: string; stage: string }; summary?: string; actions?: string[];
}
interface ComposeState { editingId: string | null; wide: boolean; to: string; cc: string; bcc: string; showCc: boolean; subject: string; body: string; attachments: string[] }

let seq = 0;
const tm = (from: string, preview: string, body: string[], when: string, extra: Partial<ThreadMsg> = {}): ThreadMsg =>
  ({ id: `t${seq++}`, from, preview, body, when, to: 'me', ...extra });

const [b0, b1, b2, b3, b4, b5] = EMAILS;
const INBOX_EMAILS: EmailItem[] = [
  {
    ...b0, id: 'e1', folder: 'inbox', email: 'john.harry@summit.com', participants: ['John Harry', 'Marta Kowalska', 'You'],
    lead: { label: 'Upsell lead', stage: 'Qualified' },
    thread: [
      tm(YOU, 'Hi John, As promised, here are the two ways we could extend CT-101…',
        ['Hi John,', 'As promised, here are the two ways we could extend CT-1013. Option 1 adds 14 seats on the Starter plan for 2027. Option 2 moves you to the Growth plan with annual billing and a 12% multi-year discount.', 'Happy to walk through either on the call.'],
        'Thu', { to: 'John Harry, Marta Kowalska' }),
      tm('John Harry', 'Thanks Jane, this is clear. Option 2 looks closer to what we need, but …',
        ['Thanks Jane, this is clear. Option 2 looks closer to what we need, but Marta wants to check the liability cap before we sign.', 'Can she join the call tomorrow?'],
        'Fri'),
      tm(YOU, 'Of course. Seats can go up at any time and are prorated; they can co…',
        ['Of course. Seats can go up at any time and are prorated, so they can come down at renewal if your plans change.', 'I\'ll send the redlined agreement over this afternoon so Marta has it before the call.'],
        'Sat', { to: 'John Harry, Marta Kowalska' }),
      tm('John Harry', '',
        ['Morning Jane, Marta has gone through the terms and is happy with them. We\'ll come to tomorrow\'s call ready to agree on 14 seats and a signing date. See you at 10:20.', 'John'],
        'Tue, Oct 27, 8:12 AM', { email: 'john.harry@summit.com', attachment: 'Contract extension options.pdf' }),
    ],
    summary: 'John is ready to agree on 14 seats and a signing date at tomorrow\'s 10:20 call, once Marta confirms the liability cap. You shared two ways to extend CT-1013. Option 2 (Growth plan, annual billing) is the one they prefer.',
    actions: ['Confirm 14 seats and the signing date on tomorrow\'s 10:20 call', 'Send Marta the final agreement with the liability cap', 'Update CT-1013 to Awaiting signature once sent'],
  },
  {
    ...b1, id: 'e2', folder: 'inbox', email: 'veronica.han@matrix.io', participants: ['Veronica Han', 'You'],
    thread: [tm('Veronica Han', '',
      ['Our Scale plan ends on November 1 and I haven\'t seen the renewal paperwork yet.', 'Can you send over the terms this week? We\'d like to keep the same seat count and move to annual billing if the discount still applies.', 'Thanks, Veronica'],
      'Today, 7:55 AM', { email: 'veronica.han@matrix.io' })],
  },
  {
    ...b2, id: 'e3', folder: 'inbox', email: 'oliver.okafor@summit.com', participants: ['Oliver Okafor', 'You'],
    thread: [
      tm('Oliver Okafor', 'Could we get single sign-on set up before the kickoff? We use Okta and need…',
        ['Could we get single sign-on set up before the kickoff? We use Okta and need SAML plus SCIM provisioning for about 200 seats.'],
        'Mon'),
      tm(YOU, '',
        ['Good idea, Oliver. Have an Okta admin on the call and the list of groups you want provisioned.', 'I\'ll enable the SAML connection on our side ahead of time so we can test it live.'],
        'Today, 7:30 AM', { to: 'Oliver Okafor' }),
    ],
  },
  {
    ...b3, id: 'e4', folder: 'inbox', email: 'priya@northpeak.io', participants: ['Priya Raman', 'You'], lead: { label: 'New lead', stage: 'Qualified' },
    thread: [tm('Priya Raman', '',
      ['Lucas Kim at Quantum suggested I reach out. We\'re a 60-person operations team and we\'re replacing three spreadsheets with something our agents can work in.', 'Could we see a 20-minute demo this week or next?', 'Priya Raman · Head of Operations, Northpeak Labs'],
      'Yesterday, 11:40 AM', { email: 'priya@northpeak.io' })],
  },
  {
    ...b4, id: 'e5', folder: 'inbox', email: 'mei@hyperionlabs.com', participants: ['Mei Lindqvist', 'You'],
    thread: [tm('Mei Lindqvist', '',
      ['Signed copy attached. We\'re excited to get started.', 'When can the automation for the renewal reminders be switched on?', 'Mei'],
      'Yesterday, 4:22 PM', { email: 'mei@hyperionlabs.com', attachment: 'Workflow automation add-on · signed.pdf' })],
  },
  {
    ...b5, id: 'e6', folder: 'inbox', email: 'john.harry@summit.com', participants: ['John Harry', 'You'],
    thread: [
      tm(YOU, 'A friendly reminder that invoice INV-00007 was due on September 1. You can settle it…',
        ['A friendly reminder that invoice INV-00007 for $420 was due on September 1. You can settle it from the billing portal link below.'],
        'Yesterday', { to: 'John Harry' }),
      tm('John Harry', '',
        ['Sorry about this. Our card expired and the payments team missed the notice.', 'I\'ve updated the card and scheduled the payment for tomorrow, thanks for the nudge.'],
        'Yesterday, 3:15 PM', { email: 'john.harry@summit.com' }),
    ],
  },
];

const OTHER_EMAILS: EmailItem[] = [
  {
    id: 's1', name: 'Veronica Han', folder: 'sent', subject: 'Renewal options for CT-1006', preview: 'Two ways to renew the Enterprise plan, with pricing for…',
    company: 'NexGen Solutions', time: 'Yesterday', clip: true, group: 'YESTERDAY', participants: ['You', 'Veronica Han'],
    thread: [tm(YOU, '',
      ['Hi Veronica,', 'Ahead of the March renewal, here are two ways to keep CT-1006 going: renew the Enterprise plan at the current seat count, or add the workflow automation add-on at 15% off for the first year.', 'I\'ve attached a one-page summary with pricing for each option. Happy to walk through it on Thursday.'],
      'Yesterday, 9:40 AM', { to: 'Veronica Han', attachment: 'Renewal options · CT-1006.pdf' })],
  },
  {
    id: 's2', name: 'Mei Lindqvist', folder: 'sent', subject: 'Welcome to the automation add-on', preview: 'Great to have you on board. Here is what happens next…',
    company: 'Hyperion Labs', time: 'Yesterday', group: 'YESTERDAY', participants: ['You', 'Mei Lindqvist'],
    thread: [tm(YOU, '',
      ['Hi Mei,', 'Great to have you on board. Here is what happens next: I\'ll switch on the renewal reminders this week, then we review the first runs together on Friday.', 'Reply here if anything looks off before then.'],
      'Yesterday, 8:15 AM', { to: 'Mei Lindqvist' })],
  },
  {
    id: 's3', name: 'Oliver Whitfield', folder: 'sent', subject: 'Security questionnaire, returned', preview: 'Every answer is in the attached document, including the data…',
    company: 'Dynamo Systems', time: 'Yesterday', clip: true, group: 'YESTERDAY', participants: ['You', 'Oliver Whitfield'],
    thread: [tm(YOU, '',
      ['Hi Oliver,', 'Every answer is in the attached document, including the data retention and SSO sections your security team asked about.', 'Let me know if they need anything else to close the review.'],
      'Yesterday', { to: 'Oliver Whitfield', attachment: 'Security questionnaire · answers.docx' })],
  },
  {
    id: 's4', name: 'Sarah Silva', folder: 'sent', subject: 'Countersigned DPA', preview: 'The countersigned data processing addendum is attached…',
    company: 'Alpine Secure', time: 'Oct 23', group: 'YESTERDAY', participants: ['You', 'Sarah Silva'],
    thread: [tm(YOU, '',
      ['Hi Sarah,', 'The countersigned data processing addendum is attached. That closes the last item from the security review.', 'Looking forward to the kickoff.'],
      'Oct 23', { to: 'Sarah Silva', attachment: 'Data processing addendum · signed.pdf' })],
  },
  {
    id: 'd1', name: 'Priya Raman', folder: 'drafts', subject: 'Re: Intro: Accordee for Northpeak Labs?', preview: 'Thanks for reaching out, Priya. Lucas speaks highly of your team…',
    time: 'Yesterday', group: 'YESTERDAY', participants: ['You', 'Priya Raman'],
    thread: [tm(YOU, '',
      ['Hi Priya,', 'Thanks for reaching out. Lucas speaks highly of your team, so I\'d be glad to show you around.', 'Would Thursday at 11am work for a 20-minute demo? I\'ll tailor it to an operations team moving off spreadsheets.'],
      'Draft', { to: 'Priya Raman' })],
  },
  {
    id: 'd2', name: 'Veronica Han', folder: 'drafts', subject: 'Re: Renewal before November 1', preview: 'Thanks for flagging this, Veronica. The renewal terms are on their way…',
    company: 'Matrix Networks', time: 'Yesterday', group: 'YESTERDAY', participants: ['You', 'Veronica Han'],
    thread: [tm(YOU, '',
      ['Hi Veronica,', 'Thanks for flagging this. The renewal terms are on their way, with the same seat count and annual billing at the discount you had.', 'I\'ll send the summary over tomorrow morning.'],
      'Draft', { to: 'Veronica Han' })],
  },
  {
    id: 'd3', name: 'Sarah Silva', folder: 'drafts', subject: 'QBR agenda', preview: 'Ahead of Thursday, here is the agenda for the quarterly business review…',
    company: 'Quantum Innovations', time: 'Today', group: 'TODAY', participants: ['You', 'Sarah Silva'],
    thread: [tm(YOU, '',
      ['Hi Sarah,', 'Ahead of Thursday, here is the agenda for the quarterly business review: usage by team, the two expansion opportunities, and the support roadmap.', 'Add anything you would like us to cover.'],
      'Draft', { to: 'Sarah Silva' })],
  },
  {
    id: 'd4', name: 'Kenji Costa', folder: 'drafts', subject: 'Proposal next steps', preview: 'Good to meet you earlier. Here is what I suggest as a next step…',
    company: 'Nimbus Weather', time: 'Oct 24', group: 'YESTERDAY', participants: ['You', 'Kenji Costa'],
    thread: [tm(YOU, '',
      ['Hi Kenji,', 'Good to meet you earlier. Here is what I suggest as a next step: a two-week trial for your forecasting team, with a check-in at the end.', 'I can have the workspace ready on Monday.'],
      'Draft', { to: 'Kenji Costa' })],
  },
  {
    id: 'a1', name: 'John Harry', folder: 'archive', archived: true, starred: true, subject: 'Security review scheduled', preview: 'Marta has booked the review for Thursday morning. Nothing…',
    company: 'Pinnacle Software', time: 'Oct 20', group: 'YESTERDAY', participants: ['John Harry', 'You'],
    thread: [tm('John Harry', '',
      ['Marta has booked the review for Thursday morning. Nothing special is needed from your side, she has the documents.', 'I\'ll let you know how it goes.'],
      'Oct 20, 10:05 AM', { email: 'john.harry@summit.com' })],
  },
  {
    id: 'a2', name: 'Lily Sinh Katty', folder: 'archive', archived: true, subject: 'Invoice format request', preview: 'Could invoices arrive as PDF attachments instead of links? Our finance…',
    company: 'Crescent Hotels', time: 'Oct 19', group: 'YESTERDAY', participants: ['Lily Sinh Katty', 'You'],
    thread: [tm('Lily Sinh Katty', '',
      ['Could invoices arrive as PDF attachments instead of links? Our finance team files them straight into the monthly folder.', 'No rush, the next one is a few weeks away.'],
      'Oct 19, 2:30 PM', { email: 'lily@crescenthotels.com' })],
  },
  {
    id: 'a3', name: 'Tariq Silva', folder: 'archive', archived: true, subject: 'Contract questions', preview: 'Two quick questions on the renewal terms before we sign…',
    company: 'Juniper Legal', time: 'Oct 18', group: 'YESTERDAY', participants: ['Tariq Silva', 'You'],
    thread: [tm('Tariq Silva', '',
      ['Two quick questions on the renewal terms before we sign: is the notice period 30 or 60 days, and can we pay quarterly?', 'Thanks for sorting the rest so quickly.'],
      'Oct 18, 9:12 AM', { email: 'tariq@juniperlegal.com' })],
  },
  {
    id: 'a4', name: 'Kenji Costa', folder: 'archive', archived: true, subject: 'Thanks for the demo', preview: 'That answered most of our questions. I\'ll speak to the team…',
    company: 'Nimbus Weather', time: 'Oct 16', group: 'YESTERDAY', participants: ['Kenji Costa', 'You'],
    thread: [tm('Kenji Costa', '',
      ['That answered most of our questions. I\'ll speak to the team and come back with a decision early next week.', 'Kenji'],
      'Oct 16, 4:45 PM', { email: 'kenji@nimbus.weather' })],
  },
];

const INITIAL_EMAILS: EmailItem[] = [...INBOX_EMAILS, ...OTHER_EMAILS];
const EMAIL_TAB_LABELS = ['Inbox', 'Starred', 'Sent', 'Drafts', 'Archive'];
const EMPTY_COMPOSE = (): ComposeState => ({ editingId: null, wide: false, to: '', cc: '', bcc: '', showCc: false, subject: '', body: '', attachments: [] });
const EMAIL_TEMPLATES: { label: string; subject: string; body: string }[] = [
  { label: 'Renewal follow-up', subject: 'Following up on your renewal', body: 'Hi there,\n\nI wanted to reach out ahead of your renewal next month. Nothing changes on your side unless you want it to: the plan, seats and pricing all carry over.\n\nIf you would like to add seats or move to annual billing, reply here and I will send an updated summary the same day.\n\nBest,\nJane' },
  { label: 'Payment reminder', subject: 'Payment reminder', body: 'Hi there,\n\nA quick note that invoice is still open and is now past its due date. You can settle it from the billing link in the invoice, or by bank transfer using the details at the bottom.\n\nIf it is already paid or you need a little more time, just let me know and I will update our records.\n\nBest,\nJane' },
  { label: 'Intro / Demo', subject: 'A quick intro to Accordee', body: 'Hi there,\n\nThanks for your interest in Accordee. It is a CRM your team shares with AI agents: they keep records up to date, chase invoices and draft the follow-ups, while you stay in control.\n\nWould a 20-minute demo this week or next suit you? I will tailor it to your team.\n\nBest,\nJane' },
];
const SUGGESTIONS = [
  { id: 'sg1', kind: 'contact' as const, title: 'Marta Kowalska', line: 'New contact at Pinnacle Software · Legal counsel', email: 'marta.kowalska@summit.com', found: 'Contract extension: two options for 2027', approve: 'Approve', toast: 'Marta Kowalska added as a contact' },
  { id: 'sg2', kind: 'lead' as const, title: 'Northpeak Labs', line: 'New lead · Priya Raman · Head of Operations', email: 'priya@northpeak.io', found: 'Intro: Accordee for Northpeak Labs?', approve: 'Add as lead', toast: 'Northpeak Labs added as a lead' },
  { id: 'sg3', kind: 'lead' as const, title: 'Brightline Health', line: 'New lead · Dev Anand', email: 'dev@brightline.health', found: 'Demo request from Brightline Health', approve: 'Add as lead', toast: 'Brightline Health added as a lead' },
];

function inEmailTab(e: EmailItem, tab: number): boolean {
  if (tab === 1) return Boolean(e.starred);
  if (tab === 2) return e.folder === 'sent';
  if (tab === 3) return e.folder === 'drafts';
  if (tab === 4) return e.folder === 'archive' || Boolean(e.archived);
  return e.folder === 'inbox';
}
const lastOpen = (e: EmailItem | null | undefined) => new Set(e?.thread.slice(-1).map(m => m.id) ?? []);
const splitParas = (text: string) => text.split(/\n+/).map(s => s.trim()).filter(Boolean);

function defaultSummary(e: EmailItem): string {
  const inbound = e.thread.filter(m => m.from !== YOU);
  if (inbound.length === 0) {
    return `You wrote to ${e.name} about “${e.subject}”. ${e.folder === 'drafts' ? 'The draft has not been sent yet.' : 'There is no reply yet, so it is worth following up later this week.'}`;
  }
  const asks = inbound.map(m => m.body.join(' ').match(/[^.!?]+[.!?]/)?.[0]?.trim()).filter(Boolean);
  const last = e.thread[e.thread.length - 1];
  return `${e.thread.length > 1 ? `${e.name} and you exchanged ${e.thread.length} messages` : `${e.name} wrote`} about “${e.subject}”. ${asks.join(' ')} The last message ${last?.from === YOU ? `is yours, so ${e.name} owes the reply` : `came from ${e.name}, so the thread is waiting on you`}.`;
}
function aiReply(e: EmailItem): string {
  if (e.id === 'e1') {
    return 'Hi John,\n\nGreat to hear Marta is happy with the terms. Tomorrow at 10:20 works on my side, and I\'ll bring a signature-ready copy so we can agree on 14 seats and the signing date.\n\nBest,\nJane';
  }
  const first = e.name.split(' ')[0];
  if (e.thread[e.thread.length - 1]?.from === YOU) {
    return `Hi ${first},\n\nJust bumping this in case it slipped past. Let me know if you have any questions, or if there is a better time to pick it up this week.\n\nBest,\nJane`;
  }
  return `Hi ${first},\n\nThanks for the note, and for the detail. That all works on my side. I\'ll send over the updated paperwork by Thursday so you have everything before the end of the week.\n\nBest,\nJane`;
}

function IconBtn({ label, children, onClick, active }: { label: string; children: React.ReactNode; onClick?: () => void; active?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={active} onClick={onClick}
      className={`flex size-7 items-center justify-center rounded-md hover:bg-panelBg hover:text-textPrimary ${active ? 'text-textPrimary' : 'text-textSecondary'}`}>
      {children}
    </button>
  );
}

function ReplyComposer({ mode, to, toInput, wide, text, onMode, onTo, onToggleWide, onText, onDraft, onSend, onClose }: {
  mode: ReplyMode; to: string; toInput: boolean; wide: boolean; text: string;
  onMode: (m: ReplyMode) => void; onTo: (v: string) => void; onToggleWide: () => void; onText: (v: string) => void;
  onDraft: () => void; onSend: () => void; onClose: () => void;
}) {
  const label = mode === 'reply' ? 'Reply' : mode === 'reply-all' ? 'Reply all' : 'Forward';
  return (
    <div className="mt-4 rounded-panel border border-border bg-appBg shadow-[0_1px_2px_#00000008]" style={popStyle}>
      <div className="flex items-center gap-2 px-3 pt-2">
        <Popover side="top" panelClassName="w-[160px] p-1"
          trigger={({ toggle }) => (
            <button type="button" onClick={toggle} aria-label="Change reply type"
              className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-border bg-appBg px-2 text-label text-textPrimary hover:bg-panelBg">
              {mode === 'forward' ? <Forward className="size-3.5" /> : <ArrowLeft className="size-3.5" />} {label} <ChevronDown className="size-3 text-textMuted" />
            </button>
          )}>
          {close => (
            <div>
              <MenuItem icon={<ArrowLeft className="size-4" />} active={mode === 'reply'} onClick={() => { onMode('reply'); close(); }}>Reply</MenuItem>
              <MenuItem icon={<ReplyAll className="size-4" />} active={mode === 'reply-all'} onClick={() => { onMode('reply-all'); close(); }}>Reply all</MenuItem>
              <MenuItem icon={<Forward className="size-4" />} active={mode === 'forward'} onClick={() => { onMode('forward'); close(); }}>Forward</MenuItem>
            </div>
          )}
        </Popover>
        {toInput ? (
          <input value={to} onChange={e => onTo(e.target.value)} placeholder="Recipients, e.g. Oliver Okafor" aria-label="To"
            className="h-7 min-w-0 flex-1 rounded-md border border-border bg-appBg px-2 text-caption text-textPrimary outline-none placeholder:text-textMuted focus:border-textMuted/50" />
        ) : (
          <span className="inline-flex h-7 min-w-0 items-center gap-1.5 rounded-md border border-border bg-appBg pl-1 pr-2 text-caption text-textPrimary">
            <PersonAvatar name={to || 'Recipients'} size={18} />
            <span className="truncate">{to || 'Recipients'}</span>
          </span>
        )}
        <div className="flex-1" />
        <button type="button" onClick={onToggleWide} aria-label={wide ? 'Collapse reply' : 'Expand reply'} title={wide ? 'Collapse' : 'Expand'} className={ICON_BTN}>
          {wide ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
        </button>
        <button type="button" onClick={onClose} aria-label="Discard reply" title="Discard" className={ICON_BTN}><X className="size-4" /></button>
      </div>
      <textarea value={text} onChange={e => onText(e.target.value)} rows={wide ? 12 : 5}
        placeholder={mode === 'forward' ? 'Add a note before the forwarded message…' : `Reply to ${to.split(',')[0].split(' ')[0] || 'recipient'}…`}
        aria-label="Reply text"
        className="mt-1 block w-full resize-none bg-transparent px-4 pb-2 pt-2 text-body leading-6 text-textPrimary outline-none placeholder:text-textMuted" />
      <div className="flex items-center gap-1 px-3 pb-3">
        <button type="button" onClick={onDraft} className="flex h-7 items-center gap-1.5 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
          <Petal agent="rune" size={14} /> Draft
        </button>
        <div className="flex-1" />
        <button type="button" onClick={onSend} disabled={!text.trim()}
          className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-label font-medium ${text.trim() ? 'bg-brand text-brandFg hover:opacity-90' : 'cursor-not-allowed bg-sendIdle text-white'}`}>
          <SendHorizontal className="size-3.5" /> Send
        </button>
      </div>
    </div>
  );
}

function ComposeCard({ state, onChange, onClose, onSend, onDraftAi }: {
  state: ComposeState; onChange: (patch: Partial<ComposeState>) => void;
  onClose: (mode: 'close' | 'discard') => void; onSend: () => void; onDraftAi: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose('close'); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const row = 'flex items-center gap-3 border-b border-border px-4';
  const field = 'w-full bg-transparent text-label text-textPrimary outline-none placeholder:text-textMuted';
  const label = 'w-11 shrink-0 text-label text-textMuted';
  return (
    <div data-compose="email"
      className={`fixed z-40 flex flex-col rounded-2xl border border-border bg-appBg shadow-2xl ${state.wide ? 'bottom-4 right-4 h-[calc(100vh-96px)] w-[760px] max-w-[calc(100vw-32px)]' : 'bottom-4 right-4 h-[560px] w-[520px] max-w-[calc(100vw-32px)]'}`}
      style={{ animation: 'mv-from-right .26s cubic-bezier(.16,1,.3,1) both' }}>
      <div className="flex h-12 shrink-0 items-center gap-1 border-b border-border pl-4 pr-2">
        <span className="text-title font-medium text-textPrimary">New email</span>
        <div className="flex-1" />
        <button type="button" onClick={() => onChange({ wide: !state.wide })} aria-label={state.wide ? 'Collapse' : 'Expand'} title={state.wide ? 'Collapse' : 'Expand'} className={ICON_BTN}>
          {state.wide ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
        </button>
        <span className="mx-0.5 h-4 w-px bg-border" />
        <button type="button" onClick={() => onClose('close')} aria-label="Close" title="Close and save draft" className={ICON_BTN}><X className="size-4" /></button>
      </div>
      <div className={`${row} h-11`}>
        <span className={label}>To</span>
        <input value={state.to} onChange={e => onChange({ to: e.target.value })} placeholder="Name or email" aria-label="To" className={field} />
        {!state.showCc && (
          <button type="button" onClick={() => onChange({ showCc: true })} className="shrink-0 text-caption text-textSecondary hover:text-textPrimary">Cc/Bcc</button>
        )}
      </div>
      {state.showCc && (
        <div className={`${row} h-10`}>
          <span className={label}>Cc</span>
          <input value={state.cc} onChange={e => onChange({ cc: e.target.value })} placeholder="Name or email" aria-label="Cc" className={field} />
        </div>
      )}
      {state.showCc && (
        <div className={`${row} h-10`}>
          <span className={label}>Bcc</span>
          <input value={state.bcc} onChange={e => onChange({ bcc: e.target.value })} placeholder="Name or email" aria-label="Bcc" className={field} />
        </div>
      )}
      <div className={`${row} h-11`}>
        <span className={label}>Subject</span>
        <input value={state.subject} onChange={e => onChange({ subject: e.target.value })} placeholder="What's it about?" aria-label="Subject" className={field} />
      </div>
      <textarea value={state.body} onChange={e => onChange({ body: e.target.value })} placeholder="Write your email..." aria-label="Email body"
        className="nice-scroll block min-h-0 w-full flex-1 resize-none bg-transparent px-4 py-3 text-body leading-6 text-textPrimary outline-none placeholder:text-textMuted" />
      {state.attachments.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-4 pb-2">
          {state.attachments.map(a => (
            <span key={a} className="inline-flex h-6 items-center gap-1.5 rounded-md border border-border bg-appBg px-2 text-caption text-textPrimary">
              <Paperclip className="size-3 text-textMuted" /> {a}
            </span>
          ))}
        </div>
      )}
      <div className="flex h-14 shrink-0 items-center gap-1.5 border-t border-border px-3">
        <button type="button" onClick={onSend}
          className={`inline-flex h-control items-center gap-1.5 rounded-md px-3 text-label font-medium ${state.to.trim() ? 'bg-brand text-brandFg hover:opacity-90' : 'bg-sendIdle text-white'}`}>
          <SendHorizontal className="size-3.5" /> Send
        </button>
        <button type="button" onClick={onDraftAi}
          className="inline-flex h-control items-center gap-1.5 rounded-md border border-border bg-appBg px-2.5 text-label text-textPrimary hover:bg-panelBg">
          <Petal agent="rune" size={14} /> Draft with AI
        </button>
        <Popover side="top" align="left" panelClassName="w-[228px] p-1"
          trigger={({ toggle }) => (
            <button type="button" onClick={toggle} aria-label="Templates"
              className="inline-flex h-control items-center gap-1.5 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
              <FileText className="size-3.5" /> Templates
            </button>
          )}>
          {close => (
            <div>
              <MenuLabel>Templates</MenuLabel>
              {EMAIL_TEMPLATES.map(t => (
                <MenuItem key={t.label} icon={<FileText className="size-4" />} onClick={() => { onChange({ subject: t.subject, body: t.body }); close(); }}>{t.label}</MenuItem>
              ))}
            </div>
          )}
        </Popover>
        <button type="button" aria-label="Attach file" title="Attach file"
          onClick={() => onChange({ attachments: [...state.attachments, ['Renewal proposal.pdf', 'Usage export.csv', 'Q3 business review.pptx'][state.attachments.length % 3]] })}
          className="flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-textPrimary">
          <Paperclip className="size-4" />
        </button>
        <div className="flex-1" />
        <button type="button" onClick={() => onClose('discard')} aria-label="Discard" title="Discard"
          className="flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-destructive">
          <Trash2 className="size-4" />
        </button>
      </div>
    </div>
  );
}

export function EmailsPage() {
  const ui = useAppUI();
  const [emails, setEmails] = useState<EmailItem[]>(INITIAL_EMAILS);
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(INITIAL_EMAILS[0].id);
  const [filters, setFilters] = useState({ unread: false, attachments: false, starred: false });
  const [openSet, setOpenSet] = useState<Set<string>>(() => lastOpen(INITIAL_EMAILS[0]));
  const [composer, setComposer] = useState<{ mode: ReplyMode; to: string; text: string; wide: boolean } | null>(null);
  const [aiBox, setAiBox] = useState<'summary' | 'actions' | null>(null);
  const [doneActions, setDoneActions] = useState<Set<number>>(() => new Set());
  const [recordsOpen, setRecordsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState(SUGGESTIONS);
  const [compose, setCompose] = useState<ComposeState | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const skipScroll = useRef(false);

  const current = emails.find(e => e.id === sel) ?? null;
  const activeFilters = Object.values(filters).filter(Boolean).length;
  const visible = emails
    .filter(e => inEmailTab(e, tab))
    .filter(e => !filters.unread || e.unread)
    .filter(e => !filters.attachments || e.clip || e.thread.some(m => m.attachment))
    .filter(e => !filters.starred || e.starred)
    .filter(e => !q || `${e.name} ${e.subject} ${e.preview} ${e.company ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  const groups = ['TODAY', 'YESTERDAY'].map(g => ({ g, rows: visible.filter(e => e.group === g) })).filter(gr => gr.rows.length > 0);

  /* reset the reading pane whenever another email is opened */
  useEffect(() => {
    setOpenSet(lastOpen(current));
    setComposer(null);
    setAiBox(null);
    setDoneActions(new Set());
    skipScroll.current = true;
    if (sectionRef.current) sectionRef.current.scrollTop = 0;
    // only re-run when the open email changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel]);

  useEffect(() => {
    if (skipScroll.current) { skipScroll.current = false; return; }
    const el = sectionRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [current?.thread.length]);

  const patchEmail = (id: string, patch: Partial<EmailItem>) => setEmails(prev => prev.map(e => (e.id === id ? { ...e, ...patch } : e)));
  const openEmail = (id: string) => {
    setSel(id);
    patchEmail(id, { unread: false });
  };
  const changeTab = (next: number) => {
    setTab(next);
    const first = emails.filter(e => inEmailTab(e, next))[0];
    if (first) setSel(first.id);
  };
  const pickNext = (withoutId: string) => {
    const rest = visible.filter(e => e.id !== withoutId);
    const i = visible.findIndex(e => e.id === withoutId);
    return (rest[i] ?? rest[i - 1] ?? null)?.id ?? null;
  };
  const toggleOpen = (id: string) => setOpenSet(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  /* ---- thread actions ---- */
  const archive = () => {
    if (!current) return;
    const archivedItem: EmailItem = { ...current, folder: 'archive', archived: true, unread: false };
    patchEmail(current.id, { folder: 'archive', archived: true, unread: false });
    ui.toast(`“${current.subject}” archived`);
    if (!inEmailTab(archivedItem, tab)) setSel(pickNext(current.id));
  };
  const remove = () => {
    if (!current) return;
    const next = pickNext(current.id);
    setEmails(prev => prev.filter(e => e.id !== current.id));
    setSel(next);
    ui.toast('Email deleted');
  };
  const helpdesk = () => ui.toast('Created Helpdesk ticket from email thread');

  /* ---- inline reply ---- */
  const openReply = (mode: ReplyMode, text = '') => {
    if (!current) return;
    const to = mode === 'reply' ? current.name
      : mode === 'reply-all' ? (current.participants.filter(p => p !== 'You').join(', ') || current.name)
        : '';
    setComposer({ mode, to: text && mode !== 'forward' ? to : to, text, wide: false });
  };
  const sendReply = () => {
    if (!composer || !current) return;
    if (!composer.to.trim()) { ui.toast('Add at least one recipient'); return; }
    const text = composer.text.trim();
    if (!text) return;
    const m = tm(YOU, text.slice(0, 72), splitParas(text), `Today, ${nowTime()}`, { to: composer.to.trim() });
    patchEmail(current.id, {
      thread: [...current.thread, m], preview: `${text.slice(0, 68)}${text.length > 68 ? '…' : ''}`,
      time: nowTime(), group: 'TODAY', unread: false, count: current.thread.length + 1,
    });
    setOpenSet(prev => new Set(prev).add(m.id));
    setComposer(null);
    ui.toast(composer.mode === 'forward' ? 'Email forwarded' : 'Reply sent');
  };

  /* ---- floating compose ---- */
  const setComposeField = (patch: Partial<ComposeState>) => setCompose(c => (c ? { ...c, ...patch } : c));
  const closeCompose = (mode: 'close' | 'discard') => {
    if (!compose) return;
    const hasContent = Boolean(compose.to.trim() || compose.subject.trim() || compose.body.trim());
    if (mode === 'discard') {
      if (compose.editingId) setEmails(prev => prev.filter(e => e.id !== compose.editingId));
      setCompose(null);
      ui.toast(hasContent ? 'Draft discarded' : 'Email discarded');
      return;
    }
    if (hasContent) {
      const to = compose.to.trim();
      const draft: EmailItem = {
        id: compose.editingId ?? `new-${Date.now().toString(36)}`, name: to.split(',')[0].trim() || 'No recipient', folder: 'drafts',
        subject: compose.subject.trim() || '(No subject)', preview: compose.body.trim().split(/\n/)[0].slice(0, 72) || 'Empty draft',
        time: 'Draft', group: 'TODAY', participants: ['You', to.split(',')[0].trim()], clip: compose.attachments.length > 0,
        thread: [tm(YOU, '', splitParas(compose.body), 'Draft', { to: to || 'No recipient', attachment: compose.attachments[0] })],
      };
      setEmails(prev => [draft, ...prev.filter(e => e.id !== draft.id)]);
      ui.toast('Draft saved');
    }
    setCompose(null);
  };
  const sendCompose = () => {
    if (!compose) return;
    const to = compose.to.trim();
    if (!to) { ui.toast('Add at least one recipient'); return; }
    const name = to.split(',')[0].trim();
    const body = compose.body.trim() || '(No message)';
    const sent: EmailItem = {
      id: `new-${Date.now().toString(36)}`, name, folder: 'sent', email: to.includes('@') ? to : undefined,
      subject: compose.subject.trim() || '(No subject)', preview: `${body.split(/\n/)[0].slice(0, 72)}${body.length > 72 ? '…' : ''}`,
      company: emails.find(e => e.name === name && e.company)?.company, time: nowTime(), group: 'TODAY', clip: compose.attachments.length > 0,
      participants: ['You', name],
      thread: [tm(YOU, '', splitParas(body), `Today, ${nowTime()}`, { to, attachment: compose.attachments[0] })],
    };
    setEmails(prev => [sent, ...prev.filter(e => e.id !== compose.editingId)]);
    setCompose(null);
    setTab(2);
    setSel(sent.id);
    ui.toast(`Email sent to ${name}`);
  };
  const draftWithAi = () => {
    if (!compose) return;
    const base = current && current.folder === 'inbox' ? current : null;
    const first = (compose.to.split(',')[0].trim().split(' ')[0]) || (base?.name.split(' ')[0] ?? 'there');
    const subject = compose.subject.trim() || (base ? `Re: ${base.subject}` : 'Following up on your renewal');
    const body = base
      ? `Hi ${base.name.split(' ')[0]},\n\nThank you for the update. It is good to see the progress on ${base.subject.replace(/^Re:\s*/i, '').toLowerCase()}.\n\nEverything works on our side, so the final version is attached for ${base.company ?? 'your team'} to review. Could we lock in a short call this week to confirm the next steps? Tuesday and Thursday afternoon both work for me.\n\nBest,\nJane`
      : `Hi ${first},\n\nI wanted to reach out ahead of your renewal next month. Your plan, seats and pricing all carry over, so there is nothing you need to do.\n\nIf you would like to add seats or move to annual billing, reply here and I will send an updated summary the same day.\n\nBest,\nJane`;
    setComposeField({ to: compose.to || base?.name || '', subject, body });
    ui.toast('Draft written by Rune');
  };
  const resolveSuggestion = (s: typeof SUGGESTIONS[number], approve: boolean) => {
    setSuggestions(prev => prev.filter(x => x.id !== s.id));
    ui.toast(approve ? s.toast : `Dismissed “${s.title}”`);
  };

  const tabs: TabDef[] = EMAIL_TAB_LABELS.map((label, i) => ({ label, count: emails.filter(e => inEmailTab(e, i)).length }));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col" style={fadeStyle}>
        <PageHeader
          icon={<Mail className="size-4 text-textMuted" strokeWidth={1.8} />}
          title={<span className="font-medium">Emails</span>}
          searchPlaceholder="Search mail"
          searchValue={q}
          onSearch={setQ}
        />
        <ToolbarTabs tabs={tabs} active={tab} onTab={changeTab}>
          <GhostBtn onClick={() => setRecordsOpen(true)} title="People and companies Rune found in your emails">
            <Sparkles className="size-4 text-[#7c3aed]" /> Suggested records <span className="text-textMuted">{suggestions.length}</span>
          </GhostBtn>
          <Popover align="right" panelClassName="w-[240px] p-1"
            trigger={({ toggle }) => (
              <BorderBtn onClick={toggle}>
                <SlidersHorizontal className="size-3.5" /> Filters
                {activeFilters > 0 && <span className="ml-0.5 rounded-full bg-brand px-1.5 text-[10px] font-medium leading-4 text-brandFg">{activeFilters}</span>}
              </BorderBtn>
            )}>
            {close => (
              <div>
                <MenuLabel>Show emails</MenuLabel>
                <ToggleRow label="Unread only" on={filters.unread} onToggle={() => setFilters(f => ({ ...f, unread: !f.unread }))} />
                <ToggleRow label="Has attachments" on={filters.attachments} onToggle={() => setFilters(f => ({ ...f, attachments: !f.attachments }))} />
                <ToggleRow label="Starred only" on={filters.starred} onToggle={() => setFilters(f => ({ ...f, starred: !f.starred }))} />
                <MenuSep />
                <MenuItem icon={<X className="size-4" />} onClick={() => { setFilters({ unread: false, attachments: false, starred: false }); close(); }}>Clear filters</MenuItem>
              </div>
            )}
          </Popover>
          <PrimaryBtn onClick={() => setCompose(EMPTY_COMPOSE())}><PenLine className="size-3.5" /> Email</PrimaryBtn>
        </ToolbarTabs>
        <div className="flex min-h-0 flex-1">
          <aside className="flex w-[440px] shrink-0 flex-col border-r border-border">
            <div className="nice-scroll min-h-0 flex-1 overflow-y-auto">
              {visible.length === 0 && (
                <div className="px-6 py-12 text-center">
                  <div className="text-label font-medium text-textPrimary">No emails here</div>
                  <div className="mt-1 text-caption text-textMuted">{q ? `Nothing matches “${q}”` : activeFilters ? 'Try clearing the filters' : 'This folder is empty'}</div>
                </div>
              )}
              {groups.map(gr => (
                <div key={gr.g}>
                  <GroupLabel>{gr.g}</GroupLabel>
                  {gr.rows.map(e => (
                    <button key={e.id} type="button" onClick={() => openEmail(e.id)}
                      className={`flex w-full gap-3 border-b border-border px-4 py-3 text-left ${e.id === sel ? 'bg-black/[0.04] dark:bg-white/[0.05]' : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.03]'}`}>
                      <PersonAvatar name={e.name} size={36} className="block" />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className={`text-label text-textPrimary ${e.unread ? 'font-medium' : 'font-normal'}`}>
                            {(e.folder === 'sent' || e.folder === 'drafts') && <span className="text-textMuted">To&nbsp;</span>}
                            {e.name}
                          </span>
                          {e.thread.length > 1 && <span className="text-caption text-textMuted">{e.thread.length}</span>}
                          {e.starred && <Star className="size-3.5 fill-[#f79009] text-[#f79009]" />}
                          <span className="flex-1" />
                          {e.folder === 'drafts'
                            ? <span className="shrink-0 rounded bg-panelBg px-1.5 text-[11px] font-medium leading-[18px] text-textSecondary">Draft</span>
                            : <span className="shrink-0 text-caption text-textMuted">{e.time}</span>}
                        </span>
                        <span className="mt-0.5 block truncate text-label text-textPrimary">{e.subject}</span>
                        <span className="mt-0.5 flex items-center gap-1.5">
                          <span className="min-w-0 flex-1 truncate text-label text-textMuted">{e.preview}</span>
                          {(e.clip || e.thread.some(m => m.attachment)) && <Paperclip className="size-3.5 shrink-0 text-textMuted" />}
                          {e.unread && <UnreadDot />}
                        </span>
                        {e.company && <span className="mt-1.5 block"><CompanyChip name={e.company} className="rounded-full" /></span>}
                      </span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
            <div className="flex shrink-0 items-center gap-2.5 border-t border-border bg-appBg px-4 py-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-appBg text-[15px] font-bold leading-none"
                style={{ background: 'linear-gradient(90deg,#4285f4,#ea4335,#fbbc05,#34a853)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>
                G
              </span>
              <span className="min-w-0">
                <span className="block truncate text-label leading-4 text-textPrimary">jane@locally.inc</span>
                <span className="mt-0.5 flex items-center gap-1.5 text-caption leading-4 text-textMuted">
                  <span className="size-1.5 shrink-0 rounded-full bg-[#12b76a]" /> Gmail · synced
                </span>
              </span>
              <button type="button" onClick={() => ui.navigate('/settings/email')} className="ml-auto flex size-7 shrink-0 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary" aria-label="Gmail settings" title="Gmail settings">
                <Settings className="size-4" />
              </button>
            </div>
          </aside>

          <section ref={sectionRef} className="nice-scroll min-h-0 min-w-0 flex-1 overflow-y-auto">
            {!current ? (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                <span className="flex size-11 items-center justify-center rounded-full bg-panelBg text-textMuted"><Mail className="size-5" /></span>
                <div className="mt-3 text-label font-medium text-textPrimary">No email selected</div>
                <div className="mt-1 text-caption text-textMuted">Choose an email from the list, or start a new one.</div>
              </div>
            ) : (
              <div className="px-10 py-5">
                <div className="flex items-start justify-between gap-4">
                  <h1 className="text-[20px] font-medium leading-6 text-textPrimary">{current.subject}</h1>
                  <div className="flex shrink-0 items-center gap-0.5 pt-0.5">
                    <IconBtn label="Helpdesk" onClick={helpdesk}><LifeBuoy className="size-4" /></IconBtn>
                    <IconBtn label="Archive" onClick={archive}><Archive className="size-4" /></IconBtn>
                    <IconBtn label="Mark unread" onClick={() => patchEmail(current.id, { unread: !current.unread })}>
                      {current.unread ? <MailOpen className="size-4" /> : <Mail className="size-4" />}
                    </IconBtn>
                    <IconBtn label="Star" active={Boolean(current.starred)} onClick={() => patchEmail(current.id, { starred: !current.starred })}>
                      <Star className={`size-4 ${current.starred ? 'fill-[#f79009] text-[#f79009]' : ''}`} />
                    </IconBtn>
                    <IconBtn label="Delete" onClick={remove}><Trash2 className="size-4" /></IconBtn>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <span className="flex items-center -space-x-1.5">
                    {current.participants.map(n => (
                      <PersonAvatar key={n} name={n} size={24} className="block ring-2 ring-appBg" />
                    ))}
                  </span>
                  <span className="text-label text-textSecondary">{current.participants.join(', ')}</span>
                  <span className="flex flex-1 items-center justify-end gap-1.5">
                    {current.lead && (
                      <button type="button" onClick={() => ui.navigate('/leads')} title="Open in Leads"
                        className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-appBg pl-1.5 pr-1 text-caption text-textPrimary hover:bg-panelBg">
                        <CompanyMark name={current.lead.label} size={14} className="shrink-0" />
                        {current.lead.label}
                        <Pill tone="blue" dot>{current.lead.stage}</Pill>
                      </button>
                    )}
                    {current.company && (
                      <button type="button" onClick={() => ui.navigate('/customers')} title={`Open ${current.company}`} aria-label={`Open ${current.company}`} className="rounded-full hover:bg-panelBg">
                        <CompanyChip name={current.company} className="h-6 rounded-full px-2" />
                      </button>
                    )}
                  </span>
                </div>

                {aiBox === 'summary' && (
                  <div className="mt-4 rounded-panel border border-border bg-appBg p-4" style={popStyle}>
                    <div className="flex items-center gap-2">
                      <Petal agent="rune" size={14} />
                      <span className="text-label font-medium text-textPrimary">Summary</span>
                      <div className="flex-1" />
                      <button type="button" onClick={() => setAiBox(null)} aria-label="Close summary" className={ICON_BTN}><X className="size-4" /></button>
                    </div>
                    <p className="mt-2 text-body leading-6 text-textSecondary">{current.summary ?? defaultSummary(current)}</p>
                  </div>
                )}
                {aiBox === 'actions' && (
                  <div className="mt-4 rounded-panel border border-border bg-appBg p-4" style={popStyle}>
                    <div className="flex items-center gap-2">
                      <Petal agent="rune" size={14} />
                      <span className="text-label font-medium text-textPrimary">Action items</span>
                      <div className="flex-1" />
                      <button type="button" onClick={() => setAiBox(null)} aria-label="Close action items" className={ICON_BTN}><X className="size-4" /></button>
                    </div>
                    <div className="mt-3 space-y-1.5">
                      {(current.actions ?? [
                        `Reply to ${current.name} about “${current.subject}”`,
                        current.company ? `Update the ${current.company} record with the outcome` : 'File the outcome on the customer record',
                        'Set a follow-up reminder for next week',
                      ]).map((a, i) => (
                        <button key={a} type="button" onClick={() => setDoneActions(prev => {
                          const next = new Set(prev);
                          if (next.has(i)) next.delete(i); else next.add(i);
                          return next;
                        })} className="flex w-full items-center gap-2.5 rounded-md px-1 py-1 text-left text-label text-textPrimary hover:bg-panelBg">
                          <span className={`flex size-4 shrink-0 items-center justify-center rounded-[4px] border ${doneActions.has(i) ? 'border-brand bg-brand text-brandFg' : 'border-black/25 dark:border-white/30'}`}>
                            {doneActions.has(i) && <Check className="size-3" strokeWidth={3} />}
                          </span>
                          <span className={doneActions.has(i) ? 'text-textMuted line-through' : ''}>{a}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-4 overflow-hidden rounded-panel border border-border bg-appBg">
                  <div className="divide-y divide-border">
                    {current.thread.map(m => {
                      const isOpen = openSet.has(m.id);
                      const who = m.from === YOU ? ME : m.from;
                      if (!isOpen) {
                        return (
                          <button key={m.id} type="button" onClick={() => toggleOpen(m.id)} aria-expanded={false}
                            className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                            <PersonAvatar name={who} size={28} className="block" />
                            <span className="w-[110px] shrink-0 truncate text-label text-textPrimary">{m.from}</span>
                            <span className="min-w-0 flex-1 truncate text-label text-textMuted">{m.preview || m.body[0]}</span>
                            <ChevronDown className="size-3.5 shrink-0 text-textMuted" />
                            <span className="w-[40px] shrink-0 whitespace-nowrap text-right text-caption tabular-nums text-textMuted">{m.when}</span>
                          </button>
                        );
                      }
                      return (
                        <div key={m.id} className="px-4 py-4">
                          <button type="button" onClick={() => toggleOpen(m.id)} aria-expanded={true}
                            className="-mx-1 flex w-[calc(100%+8px)] cursor-pointer items-start gap-3 rounded-md px-1 py-0.5 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                            <PersonAvatar name={who} size={32} />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-baseline gap-2">
                                <span className="text-label font-medium text-textPrimary">{m.from}</span>
                                {m.email && <span className="truncate text-caption text-textMuted">{m.email}</span>}
                              </span>
                              <span className="block text-caption text-textMuted">{m.from === YOU ? `to ${m.to}` : 'to me'}</span>
                            </span>
                            <span className="shrink-0 text-caption tabular-nums text-textMuted">{m.when}</span>
                          </button>
                          <div className="mt-3 pl-11">
                            {m.body.map((p, i) => (
                              <p key={i} className={`${i > 0 ? 'mt-4' : ''} whitespace-pre-line text-body leading-6 text-textPrimary`}>{p}</p>
                            ))}
                            {m.attachment && (
                              <button type="button" onClick={() => ui.toast(`Downloading ${m.attachment}`)}
                                className="mt-3 inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-appBg px-2.5 text-caption text-textPrimary hover:bg-panelBg">
                                <Paperclip className="size-3.5 text-textMuted" /> {m.attachment}
                              </button>
                            )}
                            <Popover side="top" panelClassName="w-[200px] p-1"
                              trigger={({ toggle }) => (
                                <button type="button" onClick={toggle} aria-label="Message options"
                                  className="mt-3 inline-flex h-5 items-center rounded-full bg-panelBg px-2 text-textMuted hover:text-textPrimary">
                                  <MoreHorizontal className="size-3.5" />
                                </button>
                              )}
                            >
                              {close => (
                                <div>
                                  <MenuItem icon={<Reply className="size-4" />} onClick={() => { close(); openReply('reply'); }}>Reply</MenuItem>
                                  <MenuItem icon={<Forward className="size-4" />} onClick={() => { close(); openReply('forward'); }}>Forward</MenuItem>
                                  <MenuItem icon={<Copy className="size-4" />} onClick={() => {
                                    navigator.clipboard?.writeText(m.body.join('\n\n')).catch(() => {});
                                    close(); ui.toast('Message copied');
                                  }}>Copy text</MenuItem>
                                </div>
                              )}
                            </Popover>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 pb-6">
                  <BorderBtn onClick={() => openReply('reply')}><Reply className="size-3.5" /> Reply</BorderBtn>
                  <BorderBtn onClick={() => openReply('reply-all')}><ReplyAll className="size-3.5" /> Reply all</BorderBtn>
                  <BorderBtn onClick={() => openReply('forward')}><Forward className="size-3.5" /> Forward</BorderBtn>
                  <Popover panelClassName="w-[224px]"
                    trigger={({ toggle }) => (
                      <BorderBtn onClick={toggle}><Petal agent="rune" size={14} /> Ask AI <ChevronDown className="size-3.5 text-textMuted" /></BorderBtn>
                    )}>
                      {close => (
                        <div className="p-1">
                          <div className="flex items-center gap-2 px-2 py-1.5 text-[10px] font-medium uppercase tracking-wider text-textMuted"><Petal agent="rune" size={12} /> Rune</div>
                          <MenuItem icon={<Sparkles className="size-4" />} onClick={() => { setAiBox('summary'); close(); ui.toast('Thread summarised'); }}>Summarise thread</MenuItem>
                          <MenuItem icon={<Reply className="size-4" />} onClick={() => { openReply('reply', aiReply(current)); close(); }}>Draft a reply</MenuItem>
                          <MenuItem icon={<ListChecks className="size-4" />} onClick={() => { setAiBox('actions'); close(); ui.toast('Action items extracted'); }}>Extract action items</MenuItem>
                          <MenuItem icon={<MessageSquare className="size-4" />} onClick={() => { close(); ui.openQuickChat('rune', `Help me with "${current.subject}" from ${current.name}`); }}>Open in Quick Chat</MenuItem>
                        </div>
                      )}
                    </Popover>
                  {current.folder === 'drafts' && (
                    <BorderBtn onClick={() => setCompose({
                      editingId: current.id, wide: false, to: current.name === 'No recipient' ? '' : current.name, cc: '', bcc: '', showCc: false,
                      subject: current.subject.replace(/^\(No subject\)$/, ''), body: current.thread[0]?.body.join('\n\n') ?? '', attachments: [],
                    })}><PenLine className="size-3.5" /> Edit draft</BorderBtn>
                  )}
                </div>

                {composer && current && (
                  <ReplyComposer
                    mode={composer.mode}
                    to={composer.to}
                    toInput={composer.mode === 'forward'}
                    wide={composer.wide}
                    text={composer.text}
                    onMode={mode => setComposer(c => (c ? { ...c, mode, to: mode === 'reply' ? current.name : mode === 'reply-all' ? current.participants.filter(p => p !== 'You').join(', ') || current.name : c.text ? c.to : '', text: c.mode === 'forward' && mode !== 'forward' ? '' : c.text } : c))}
                    onTo={v => setComposer(c => (c ? { ...c, to: v } : c))}
                    onToggleWide={() => setComposer(c => (c ? { ...c, wide: !c.wide } : c))}
                    onText={v => setComposer(c => (c ? { ...c, text: v } : c))}
                    onDraft={() => setComposer(c => (c ? { ...c, text: aiReply(current) } : c))}
                    onSend={sendReply}
                    onClose={() => setComposer(null)}
                  />
                )}
              </div>
            )}
          </section>
        </div>
      </div>

      <SlideDrawer open={recordsOpen} onClose={() => setRecordsOpen(false)} title="Suggested records" icon={<Sparkles className="size-4 text-[#7c3aed]" />} widthClass="w-[400px]">
        <div className="space-y-3 p-4">
          <p className="text-label leading-5 text-textSecondary">Rune found these in your emails. Approve to add people as contacts and new companies as leads, or dismiss to hide them.</p>
          {suggestions.length === 0 && (
            <div className="rounded-panel border border-dashed border-border px-4 py-8 text-center">
              <span className="mx-auto flex size-9 items-center justify-center rounded-full bg-panelBg text-textMuted"><CheckCheck className="size-4" /></span>
              <div className="mt-2 text-label font-medium text-textPrimary">All suggestions handled</div>
              <div className="mt-0.5 text-caption text-textMuted">Rune adds more as new emails arrive.</div>
              <button type="button" onClick={() => setSuggestions(SUGGESTIONS)}
                className="mt-3 inline-flex h-control items-center rounded-md border border-border px-2.5 text-label text-textPrimary hover:bg-panelBg">Show suggestions again</button>
            </div>
          )}
          {suggestions.map(s => (
            <div key={s.id} className="rounded-panel border border-border bg-appBg p-4" style={popStyle}>
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-appBg text-textMuted">
                  {s.kind === 'contact' ? <UserPlus className="size-4" /> : <Building2 className="size-4" />}
                </span>
                <div className="min-w-0">
                  <div className="text-label font-medium text-textPrimary">{s.title}</div>
                  <div className="mt-0.5 text-label leading-5 text-textSecondary">{s.line}</div>
                  <div className="text-label leading-5 text-textSecondary">{s.email}</div>
                  <div className="mt-1.5 text-caption text-textMuted">Found in “{s.found}”</div>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button type="button" onClick={() => resolveSuggestion(s, true)}
                  className="inline-flex h-control items-center gap-1.5 rounded-md bg-brand px-3 text-label font-medium text-brandFg hover:opacity-90">
                  <Check className="size-3.5" /> {s.approve}
                </button>
                <button type="button" onClick={() => resolveSuggestion(s, false)}
                  className="inline-flex h-control items-center rounded-md px-2.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">Dismiss</button>
              </div>
            </div>
          ))}
        </div>
      </SlideDrawer>

      {compose && (
        <ComposeCard state={compose} onChange={setComposeField} onClose={closeCompose} onSend={sendCompose} onDraftAi={draftWithAi} />
      )}
    </div>
  );
}

/* ---------------- Memory ---------------- */
const MEMORY_TABS: { id: AgentId | 'all'; label: string; count: number }[] = [
  { id: 'all', label: 'All', count: 15 },
  { id: 'rune', label: 'Rune', count: 13 },
  { id: 'aether', label: 'Aether', count: 4 },
  { id: 'syntax', label: 'Syntax', count: 3 },
  { id: 'theo', label: 'Theo', count: 3 },
  { id: 'clara', label: 'Clara', count: 5 },
];

export function MemoryPage() {
  const ui = useAppUI();
  const [agent, setAgent] = useState<AgentId | 'all'>('all');
  const [q, setQ] = useState('');
  const filtered = MEMORY.filter(r =>
    (agent === 'all' || r.agents.includes(agent)) &&
    (!q || `${r.title} ${r.excerpt}`.toLowerCase().includes(q.toLowerCase())));
  const groups = ['Today', 'Yesterday', 'Previous 7 days']
    .map(g => ({ g, rows: filtered.filter(r => r.group === g) }))
    .filter(gr => gr.rows.length > 0);
  return (
    <div className="flex min-h-0 flex-1 flex-col" style={fadeStyle}>
      <PageHeader
        icon={<History className="size-4 text-textMuted" strokeWidth={1.8} />}
        title={<span className="font-medium">Memory</span>}
        searchPlaceholder="Search conversations"
        searchValue={q}
        onSearch={setQ}
        right={<>
          <QuickChatBtn />
          <button type="button" onClick={() => ui.navigate('/')} title="Back to Ask Rune"
            className="flex h-control items-center gap-1.5 whitespace-nowrap rounded-md bg-panelBg px-2.5 text-label font-medium text-textPrimary hover:opacity-90">
            <History className="size-3.5" /> Memory
          </button>
          <span className="h-5 w-px bg-border" />
          <Popover
            align="right"
            panelClassName="w-[264px]"
            trigger={({ toggle }) => (
              <button type="button" onClick={toggle} aria-label="Team online" className="rounded-full hover:opacity-85">
                <HeaderAvatarStack />
              </button>
            )}
          >
            {close => <TeamOnlinePopoverContent onClose={close} />}
          </Popover>
          <button type="button" onClick={() => ui.openHelp()} className="text-textMuted hover:text-textPrimary" aria-label="Help">
            <CircleHelp className="size-4" />
          </button>
        </>}
      />
      <div className="flex h-tabbar shrink-0 items-center gap-1 overflow-x-auto no-scrollbar border-b border-border px-3">
        {MEMORY_TABS.map(t => (
          <button key={t.id} type="button" onClick={() => setAgent(t.id)}
            className={`flex h-control shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-label transition-colors duration-200 ${agent === t.id ? 'bg-panelBg font-medium text-textPrimary' : 'text-textSecondary hover:text-textPrimary'}`}>
            {t.id !== 'all' && <Petal agent={t.id} size={14} />}
            {t.label}
            <span className="text-tiny text-textMuted">{t.count}</span>
          </button>
        ))}
      </div>
      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto px-7 py-4">
        {groups.length === 0 && (
          <div className="py-14 text-center text-label text-textMuted">No conversations match “{q}”</div>
        )}
        {groups.map((gr, gi) => (
          <div key={gr.g} className={gi === 0 ? '' : 'mt-6'}>
            <div className="flex items-center justify-between">
              <span className="text-label text-textMuted">{gr.g}</span>
              <span className="text-caption text-textMuted">{gr.rows.length}</span>
            </div>
            <div className="mt-2 overflow-hidden rounded-panel border border-border bg-appBg">
              <div className="divide-y divide-border">
                {gr.rows.map(r => (
                  <button key={r.title} type="button"
                    onClick={() => ui.openChat({ title: r.title, agent: r.agents[0], userText: r.title, reply: r.excerpt, tools: Math.max(1, r.agents.length) })}
                    className="flex w-full cursor-pointer items-center gap-4 px-4 py-3.5 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.03]">
                    <span className="flex w-[88px] shrink-0 items-center gap-1">
                      {r.agents.map(a => <Petal key={a} agent={a} size={14} />)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-medium leading-5 text-textPrimary">{r.title}</span>
                      <span className="mt-0.5 block truncate text-label text-textMuted">{r.excerpt}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 text-caption text-textMuted">
                      <MessageSquare className="size-3.5" /> {r.msgs}
                    </span>
                    <span className="w-[68px] shrink-0 whitespace-nowrap text-right text-caption tabular-nums text-textMuted">{r.when}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
