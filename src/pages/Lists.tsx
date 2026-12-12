import React, { useState } from 'react';
import {
  AlarmClock, Archive, ArrowUpDown, AtSign, CheckCheck, ChevronDown, CircleHelp,
  FileSignature, FileText, Forward, History, Inbox as InboxIcon, LifeBuoy, ListChecks, Mail, MessageSquare,
  Mic, MoreHorizontal, Paperclip, PenLine, Phone, Plus, ReceiptText, RefreshCw, Reply, ReplyAll, SendHorizontal,
  Settings, SlidersHorizontal, Sparkles, SquareCheck, Star, Timer, Trash2,
} from 'lucide-react';
import { BorderBtn, GhostBtn, PageHeader, PrimaryBtn, QuickChatBtn, TabStrip } from '../components/Chrome';
import { CompanyMark, HeaderAvatarStack, Petal, PersonAvatar, Pill } from '../components/primitives';
import { CONVERSATIONS, EMAILS, INBOX, MEMORY, type AgentId } from '../data';

const fadeStyle: React.CSSProperties = { animation: 'fade-in .28s cubic-bezier(.16,1,.3,1) both' };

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

/* ---------------- Inbox ---------------- */
const INBOX_ICONS = { user: LifeBuoy, clock: Timer, alarm: AlarmClock, refresh: RefreshCw, check: SquareCheck } as const;
const INBOX_TONES: Record<string, string> = {
  grey: 'text-textMuted',
  orange: 'text-[#dc6803]',
  red: 'text-[#f04438]',
};

export function InboxPage() {
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState('');
  const rows = INBOX.filter(r => !q || `${r.title} ${r.detail} ${r.chip ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="flex min-h-0 flex-1 flex-col" style={fadeStyle}>
      <PageHeader
        icon={<InboxIcon className="size-4 text-textMuted" strokeWidth={1.8} />}
        title={<span className="font-medium">Inbox</span>}
        searchPlaceholder="Search notifications"
        searchValue={q}
        onSearch={setQ}
      />
      <TabStrip
        tabs={[
          { label: 'All' },
          { label: 'Unread', count: 39 },
          { label: 'Messages', count: 17 },
          { label: 'Money', count: 5 },
          { label: 'Leads', count: 4 },
          { label: 'Contracts', count: 1 },
          { label: 'Tasks', count: 7 },
          { label: 'Helpdesk', count: 5 },
        ]}
        active={tab}
        onTab={setTab}
        right={<GhostBtn><CheckCheck className="size-3.5" /> Mark all as read</GhostBtn>}
      />
      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto px-12 py-4">
        <div className="px-4 text-label text-textMuted">Today</div>
        <div className="mt-2 overflow-hidden rounded-panel border border-border bg-appBg">
          <div className="divide-y divide-border">
            {rows.map((r, i) => {
              const Icon = INBOX_ICONS[r.icon];
              return (
                <div key={i} className="flex h-[52px] cursor-pointer items-center gap-3 px-4 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
                  <Icon className={`size-4 shrink-0 ${INBOX_TONES[r.tone]}`} strokeWidth={1.9} />
                  <span className="w-[310px] shrink-0 truncate text-label font-medium text-textPrimary">{r.title}</span>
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
                  <UnreadDot />
                  <span className="w-[58px] shrink-0 text-right text-caption tabular-nums text-textMuted">{r.time}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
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

function Bubble({ name, time, text }: { name: string; time: string; text: string }) {
  return (
    <div className="mb-5 flex gap-3">
      <PersonAvatar name={name} size={32} />
      <div className="min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-label font-medium text-textPrimary">{name}</span>
          <span className="text-caption text-textMuted">{time}</span>
        </div>
        <p className="mt-0.5 text-body leading-6 text-textPrimary">{text}</p>
      </div>
    </div>
  );
}

export function MessagesPage() {
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const selected = CONVERSATIONS[sel] ?? CONVERSATIONS[0];
  const selName = displayName(selected.name);
  const firstName = selName.split(' ')[0];
  const visible = CONVERSATIONS
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => (tab === 0 || c.unread) && (!q || `${c.name} ${c.company} ${c.subject} ${c.preview}`.toLowerCase().includes(q.toLowerCase())));
  const groups = ['TODAY', 'YESTERDAY', 'THIS WEEK']
    .map(g => ({ g, rows: visible.filter(v => v.c.group === g) }))
    .filter(gr => gr.rows.length > 0);
  return (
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
          <TabStrip
            tabs={[{ label: 'All', count: 68 }, { label: 'Unread', count: 16 }]}
            active={tab}
            onTab={setTab}
            right={<>
              <BorderBtn><ArrowUpDown className="size-3.5" /> Sort</BorderBtn>
              <PrimaryBtn><PenLine className="size-3.5" /> Message</PrimaryBtn>
            </>}
          />
          <div className="nice-scroll min-h-0 flex-1 overflow-y-auto">
            {groups.map(gr => (
              <div key={gr.g} className="border-b border-border last:border-b-0">
                <GroupLabel>{gr.g}</GroupLabel>
                <div className="divide-y divide-border">
                  {gr.rows.map(({ c, i }) => (
                    <button key={i} onClick={() => setSel(i)}
                      className={`flex w-full gap-3 px-4 py-3 text-left ${i === sel ? 'bg-black/[0.04] dark:bg-white/[0.05]' : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.03]'}`}>
                      <span className="relative shrink-0 self-start">
                        <PersonAvatar name={c.name} size={36} className="block" />
                        <CompanyMark name={c.company} size={12} className="absolute -bottom-0.5 -right-0.5 ring-2 ring-appBg" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline gap-2">
                          <span className="shrink-0 text-label font-medium text-textPrimary">{c.name}</span>
                          <span className="min-w-0 flex-1 truncate text-caption text-textMuted">{c.company}</span>
                          <span className="shrink-0 text-caption text-textMuted">{c.time}</span>
                        </span>
                        <span className="mt-0.5 block truncate text-label text-textPrimary">{c.subject}</span>
                        <span className="mt-0.5 flex items-center gap-2">
                          <span className="min-w-0 flex-1 truncate text-label text-textMuted">{c.preview}</span>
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

        <section className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-tabbar shrink-0 items-center gap-2.5 border-b border-border px-4">
            <PersonAvatar name={selected.name} size={28} />
            <span className="text-label font-medium text-textPrimary">{selName}</span>
            <span className="truncate text-label text-textMuted">{selected.subject}</span>
            <div className="flex-1" />
            <CompanyChip name="Heritage Manufacturing" className="h-6 px-2" />
            <span className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-appBg px-2 text-caption tabular-nums text-textPrimary">
              <FileSignature className="size-3.5 text-textMuted" /> CT-1002
            </span>
            <button className="flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-textPrimary" aria-label="More">
              <MoreHorizontal className="size-4" />
            </button>
          </div>

          <div className="nice-scroll min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-[560px] px-4 pt-4">
              <button className="flex h-control w-full items-center justify-center gap-2 rounded-md border border-border bg-appBg text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
                <Mail className="size-4 text-textMuted" /> Email {firstName} directly
              </button>
              <div className="mt-2 flex flex-col gap-2">
                <ActionCard
                  tile="bg-[#fce4ee] text-[#d6336c] dark:bg-pink-500/20 dark:text-pink-300"
                  card="bg-[#fdf2f5] dark:bg-pink-500/10"
                  icon={<ListChecks className="size-[18px]" />}
                  title="Track a task"
                  sub={`Turn this conversation into a task for ${selected.company}`}
                />
                <ActionCard
                  tile="bg-[#dbeafe] text-[#2a78d6] dark:bg-blue-500/20 dark:text-blue-300"
                  card="bg-[#f0f6ff] dark:bg-blue-500/10"
                  icon={<FileText className="size-[18px]" />}
                  title="Share a document"
                  sub="Attach a proposal, contract or report from their files"
                />
                <ActionCard
                  tile="bg-[#d3f4e2] text-[#12a15c] dark:bg-green-500/20 dark:text-green-300"
                  card="bg-[#eefaf3] dark:bg-green-500/10"
                  icon={<Phone className="size-[18px]" />}
                  title="Schedule a call"
                  sub={`Add a call with ${firstName} to tomorrow's tasks`}
                />
              </div>
            </div>
            <div className="px-6 pb-6 pt-2">
              <DatePill>Yesterday</DatePill>
              <Bubble name={selName} time="8:41 AM" text="Hi Jane, could we find 30 minutes next week to go over adoption? A few teams aren't using the workflows yet." />
              <Bubble name="Jane Moore" time="1:18 PM" text="Of course, Veronica. Tuesday or Thursday afternoon both work on my side. I'll bring usage numbers per team." />
              <DatePill>Today</DatePill>
              <Bubble name={selName} time="5:00 AM" text="Thursday at 2pm is perfect. Thanks!" />
            </div>
          </div>

          <div className="shrink-0 px-4 pb-4 pt-2">
            <div className="rounded-panel border border-border bg-appBg p-3 shadow-[0_1px_2px_#00000008]">
              <input
                type="text"
                placeholder={`Write to ${firstName}…`}
                className="w-full bg-transparent text-body text-textPrimary outline-none placeholder:text-textMuted"
              />
              <div className="mt-4 flex items-center gap-1">
                <button className="flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-textPrimary" aria-label="Attach">
                  <Plus className="size-4" />
                </button>
                <button className="flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-textPrimary" aria-label="Mention">
                  <AtSign className="size-4" />
                </button>
                <span className="mx-1 h-4 w-px bg-border" />
                <button className="flex h-7 items-center gap-1.5 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
                  <MessageSquare className="size-3.5" /> Message <ChevronDown className="size-3 text-textMuted" />
                </button>
                <button className="flex h-7 items-center gap-1.5 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
                  <Petal agent="rune" size={14} /> Draft
                </button>
                <div className="flex-1" />
                <button className="flex size-7 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary" aria-label="Voice">
                  <Mic className="size-4" />
                </button>
                <button className="flex size-7 items-center justify-center rounded-md bg-textMuted/60 text-white hover:bg-textSecondary" aria-label="Send">
                  <SendHorizontal className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function ActionCard({ tile, card, icon, title, sub }: { tile: string; card: string; icon: React.ReactNode; title: string; sub: string }) {
  return (
    <button className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left ${card} hover:brightness-[0.98] dark:hover:brightness-150`}>
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${tile}`}>{icon}</span>
      <span className="min-w-0">
        <span className="block text-label font-medium text-textPrimary">{title}</span>
        <span className="mt-0.5 block truncate text-caption text-textMuted">{sub}</span>
      </span>
    </button>
  );
}

/* ---------------- Emails ---------------- */
const THREAD_COLLAPSED = [
  { name: 'You', preview: 'Hi John, As promised, here are the two ways we could extend CT-101…', day: 'Thu' },
  { name: 'John Harry', preview: 'Thanks Jane, this is clear. Option 2 looks closer to what we need, but …', day: 'Fri' },
  { name: 'You', preview: 'Of course. Seats can go up at any time and are prorated; they can co…', day: 'Sat' },
];

function IconBtn({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <button aria-label={label} title={label}
      className="flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-textPrimary">
      {children}
    </button>
  );
}

export function EmailsPage() {
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const rows = EMAILS
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => (tab !== 1 || e.starred) && (!q || `${e.name} ${e.subject} ${e.preview} ${e.company}`.toLowerCase().includes(q.toLowerCase())));
  const groups = ['TODAY', 'YESTERDAY']
    .map(g => ({ g, rows: rows.filter(r => r.e.group === g) }))
    .filter(gr => gr.rows.length > 0);
  return (
    <div className="flex min-h-0 flex-1 flex-col" style={fadeStyle}>
      <PageHeader
        icon={<Mail className="size-4 text-textMuted" strokeWidth={1.8} />}
        title={<span className="font-medium">Emails</span>}
        searchPlaceholder="Search mail"
        searchValue={q}
        onSearch={setQ}
      />
      <TabStrip
        tabs={[
          { label: 'Inbox', count: 5 },
          { label: 'Starred', count: 2 },
          { label: 'Sent', count: 4 },
          { label: 'Drafts', count: 4 },
          { label: 'Archive', count: 4 },
        ]}
        active={tab}
        onTab={setTab}
        right={<>
          <GhostBtn><Sparkles className="size-4 text-[#7c3aed]" /> Suggested records <span className="text-textMuted">3</span></GhostBtn>
          <BorderBtn><SlidersHorizontal className="size-3.5" /> Filters</BorderBtn>
          <PrimaryBtn><PenLine className="size-3.5" /> Email</PrimaryBtn>
        </>}
      />
      <div className="flex min-h-0 flex-1">
        <aside className="flex w-[440px] shrink-0 flex-col border-r border-border">
          <div className="nice-scroll min-h-0 flex-1 overflow-y-auto">
            {groups.map(gr => (
              <div key={gr.g}>
                <GroupLabel>{gr.g}</GroupLabel>
                {gr.rows.map(({ e, i }) => (
                  <button key={i} onClick={() => setSel(i)}
                    className={`flex w-full gap-3 border-b border-border px-4 py-3 text-left ${i === sel ? 'bg-black/[0.04] dark:bg-white/[0.05]' : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.03]'}`}>
                    <PersonAvatar name={e.name} size={36} className="block" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="text-label font-medium text-textPrimary">{e.name}</span>
                        {e.count !== undefined && <span className="text-caption text-textMuted">{e.count}</span>}
                        {e.starred && <Star className="size-3.5 fill-[#f79009] text-[#f79009]" />}
                        <span className="flex-1" />
                        <span className="shrink-0 text-caption text-textMuted">{e.time}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-label text-textPrimary">{e.subject}</span>
                      <span className="mt-0.5 flex items-center gap-1.5">
                        <span className="min-w-0 flex-1 truncate text-label text-textMuted">{e.preview}</span>
                        {e.clip && <Paperclip className="size-3.5 shrink-0 text-textMuted" />}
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
            <button className="ml-auto flex size-7 shrink-0 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary" aria-label="Settings">
              <Settings className="size-4" />
            </button>
          </div>
        </aside>

        <section className="nice-scroll min-h-0 min-w-0 flex-1 overflow-y-auto">
          <div className="px-10 py-5">
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-[20px] font-medium leading-6 text-textPrimary">Contract extension: two options for 2027</h1>
              <div className="flex shrink-0 items-center gap-0.5 pt-0.5">
                <IconBtn label="Helpdesk"><LifeBuoy className="size-4" /></IconBtn>
                <IconBtn label="Archive"><Archive className="size-4" /></IconBtn>
                <IconBtn label="Mark unread"><Mail className="size-4" /></IconBtn>
                <IconBtn label="Star"><Star className="size-4 fill-[#f79009] text-[#f79009]" /></IconBtn>
                <IconBtn label="Delete"><Trash2 className="size-4" /></IconBtn>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <span className="flex items-center -space-x-1.5">
                {['John Harry', 'Marta Kowalska', 'Jane Moore'].map(n => (
                  <PersonAvatar key={n} name={n} size={24} className="block ring-2 ring-appBg" />
                ))}
              </span>
              <span className="text-label text-textSecondary">John Harry, Marta Kowalska, You</span>
              <span className="flex flex-1 items-center justify-end gap-1.5">
                <span className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-appBg pl-1.5 pr-1 text-caption text-textPrimary">
                  <CompanyMark name="Upsell lead" size={14} className="shrink-0" />
                  Upsell lead
                  <Pill tone="blue" dot>Qualified</Pill>
                </span>
                <CompanyChip name="Pinnacle Software" className="h-6 rounded-full px-2" />
              </span>
            </div>

            <div className="mt-4 overflow-hidden rounded-panel border border-border bg-appBg">
              <div className="divide-y divide-border">
                {THREAD_COLLAPSED.map((m, i) => (
                  <div key={i} className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                    <PersonAvatar name={m.name === 'You' ? 'Jane Moore' : m.name} size={28} className="block" />
                    <span className="w-[110px] shrink-0 truncate text-label text-textPrimary">{m.name}</span>
                    <span className="min-w-0 flex-1 truncate text-label text-textMuted">{m.preview}</span>
                    <span className="shrink-0 text-caption text-textMuted">{m.day}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-border px-4 py-4">
                <div className="flex gap-3">
                  <PersonAvatar name="John Harry" size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-label font-medium text-textPrimary">John Harry</span>
                      <span className="truncate text-caption text-textMuted">john.harry@summit.com</span>
                    </div>
                    <div className="text-caption text-textMuted">to me</div>
                  </div>
                  <span className="shrink-0 text-caption text-textMuted">Tue, Oct 27, 8:12 AM</span>
                </div>
                <div className="mt-3 pl-11">
                  <p className="text-body leading-6 text-textPrimary">
                    Morning Jane, Marta has gone through the terms and is happy with them. We'll come to
                    tomorrow's call ready to agree on 14 seats and a signing date. See you at 10:20.
                  </p>
                  <p className="mt-4 text-body leading-6 text-textPrimary">John</p>
                  <span className="mt-3 inline-flex h-5 items-center rounded-full bg-panelBg px-2 text-textMuted">
                    <MoreHorizontal className="size-3.5" />
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 pb-6">
              <BorderBtn><Reply className="size-3.5" /> Reply</BorderBtn>
              <BorderBtn><ReplyAll className="size-3.5" /> Reply all</BorderBtn>
              <BorderBtn><Forward className="size-3.5" /> Forward</BorderBtn>
              <BorderBtn><Petal agent="rune" size={14} /> Ask AI <ChevronDown className="size-3.5 text-textMuted" /></BorderBtn>
            </div>
          </div>
        </section>
      </div>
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
          <button className="flex h-control items-center gap-1.5 whitespace-nowrap rounded-md bg-panelBg px-2.5 text-label font-medium text-textPrimary">
            <History className="size-3.5" /> Memory
          </button>
          <span className="h-5 w-px bg-border" />
          <HeaderAvatarStack />
          <button className="text-textMuted hover:text-textPrimary" aria-label="Help"><CircleHelp className="size-4" /></button>
        </>}
      />
      <div className="flex h-tabbar shrink-0 items-center gap-1 overflow-x-auto no-scrollbar border-b border-border px-3">
        {MEMORY_TABS.map(t => (
          <button key={t.id} onClick={() => setAgent(t.id)}
            className={`flex h-control shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-label transition-colors duration-200 ${agent === t.id ? 'bg-panelBg font-medium text-textPrimary' : 'text-textSecondary hover:text-textPrimary'}`}>
            {t.id !== 'all' && <Petal agent={t.id} size={14} />}
            {t.label}
            <span className="text-tiny text-textMuted">{t.count}</span>
          </button>
        ))}
      </div>
      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto px-7 py-4">
        {groups.map((gr, gi) => (
          <div key={gr.g} className={gi === 0 ? '' : 'mt-6'}>
            <div className="flex items-center justify-between">
              <span className="text-label text-textMuted">{gr.g}</span>
              <span className="text-caption text-textMuted">{gr.rows.length}</span>
            </div>
            <div className="mt-2 overflow-hidden rounded-panel border border-border bg-appBg">
              <div className="divide-y divide-border">
                {gr.rows.map((r, i) => (
                  <div key={i} className="flex cursor-pointer items-center gap-4 px-4 py-3.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.03]">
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
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
