import React, { useState } from 'react';
import {
  ArrowLeft, Bell, Blocks, Calendar, Check, ChevronDown, ChevronLeft, ChevronRight,
  CodeXml, CreditCard, FileText, History, LayoutGrid, LayoutTemplate, LifeBuoy, Lock,
  LogOut, Mail, MoreVertical, PanelLeft, PenLine, Plus, Presentation, Rows3, ScrollText,
  Search, Settings, ShieldCheck, SlidersHorizontal, Sparkles, SquareCheck, Tag, Target,
  Trash2, Upload, UserRound, Users, Video, Workflow,
  Table2,
} from 'lucide-react';
import { BorderBtn, GhostBtn, PageHeader, PrimaryBtn, Segmented, TabStrip, ViewToggles } from '../components/Chrome';
import { CompanyMark, Kbd, PersonAvatar, Petal, TagPill } from '../components/primitives';
import { APPS, BOARDS, MEETINGS, TASKS, UP_NEXT } from '../data';
import { AppGlyph } from './AskRune';

const DUE_CLS: Record<string, string> = {
  red: 'text-destructive',
  orange: 'text-[#dc6803]',
  grey: 'text-textMuted',
};
const GROUP_TONE: Record<string, string> = {
  Overdue: 'text-destructive',
  Today: 'text-textSecondary',
  Upcoming: 'text-textSecondary',
  Done: 'text-textSecondary',
};

/* ---------------- Tasks ---------------- */
export function TasksPage() {
  const [tab, setTab] = useState(0);
  const [ownerFilter, setOwnerFilter] = useState(0);
  const [view, setView] = useState(0);
  const [q, setQ] = useState('');
  const [done, setDone] = useState<Set<number>>(new Set());
  const toggleDone = (i: number) => setDone(prev => {
    const next = new Set(prev);
    if (next.has(i)) next.delete(i); else next.add(i);
    return next;
  });
  const searched = TASKS.map((t, i) => ({ t, i })).filter(({ t }) => {
    if (ownerFilter === 1 && t.owner !== 'Jane Moore') return false;
    if (q && !`${t.title} ${t.sub} ${t.owner}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });
  const groupNames = tab === 3 ? ['Done'] : tab === 1 ? ['Overdue', 'Today'] : tab === 2 ? ['Upcoming'] : ['Overdue', 'Today', 'Upcoming'];
  const groups = groupNames.map(name => ({
    name,
    items: searched.filter(({ t, i }) => (tab === 3 ? done.has(i) : t.group === name)),
  })).filter(g => g.items.length > 0);
  return (
    <div className="flex min-h-0 flex-1 flex-col" style={{ animation: 'fade-in .28s cubic-bezier(.16,1,.3,1) both' }}>
      <PageHeader
        icon={<SquareCheck className="size-4 text-textMuted" />}
        title={<span className="font-medium">Tasks</span>}
        searchPlaceholder="Search tasks" searchValue={q} onSearch={setQ}
      />
      <TabStrip
        tabs={[{ label: 'Open', count: 41 }, { label: 'Due now', count: 15 }, { label: 'Upcoming', count: 26 }, { label: 'Done', count: 8 }]}
        active={tab} onTab={setTab}
        right={<>
          <Segmented options={['Everyone', 'Mine']} active={ownerFilter} onChange={setOwnerFilter} />
          <ViewToggles mode={view} onMode={setView} />
          <GhostBtn><SlidersHorizontal className="size-4" /> Edit View</GhostBtn>
          <PrimaryBtn><Plus className="size-3.5" /> New task</PrimaryBtn>
        </>}
      />
      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto bg-appBg p-4">
        {groups.map(g => (
          <div key={g.name} className="mb-6 last:mb-0">
            <div className="mb-3 flex items-baseline gap-1.5 text-caption font-medium">
              <span className={GROUP_TONE[g.name]}>{g.name}</span>
              <span className="font-normal text-textMuted">{g.items.length}</span>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {g.items.map(({ t, i }) => {
                const isDone = done.has(i);
                return (
                  <div key={i} className="rounded-panel border border-border bg-appBg p-4">
                    <div className="flex items-start gap-2.5">
                      <input type="checkbox" className="crm-check mt-0.5 shrink-0" checked={isDone} onChange={() => toggleDone(i)} aria-label={t.title} />
                      <div className={`min-w-0 flex-1 truncate text-[13px] font-medium leading-5 ${isDone ? 'text-textMuted line-through' : 'text-textPrimary'}`}>{t.title}</div>
                      <button className="shrink-0 text-textMuted hover:text-textPrimary" aria-label="Task options"><MoreVertical className="size-4" /></button>
                    </div>
                    <div className="mt-4 truncate text-caption text-textMuted">{t.sub}</div>
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-caption">
                        <Calendar className="size-3.5 shrink-0 text-textMuted" />
                        <span className={isDone ? 'text-textMuted' : DUE_CLS[t.dueTone]}>{t.due}</span>
                      </span>
                      <span className="inline-flex h-5 items-center rounded-full bg-[#fef3f2] px-2 text-[11px] font-medium text-[#b42318] dark:bg-red-500/10 dark:text-red-400">High</span>
                    </div>
                    <div className="mt-4 flex items-center gap-2">
                      <PersonAvatar name={t.owner} size={20} />
                      <span className="truncate text-caption text-textSecondary">{t.owner}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {groups.length === 0 && (
          <div className="py-16 text-center text-label text-textMuted">{tab === 3 ? 'No completed tasks yet' : 'No tasks match'}</div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Meetings ---------------- */
const HOURS = ['8 AM', '9 AM', '10 AM', '11 AM', '12 PM', '1 PM', '2 PM', '3 PM', '4 PM', '5 PM', '6 PM'];
const WEEK_DAYS = [
  { wd: 'Mon', num: '26' }, { wd: 'Tue', num: '27', today: true }, { wd: 'Wed', num: '28' },
  { wd: 'Thu', num: '29' }, { wd: 'Fri', num: '30' }, { wd: 'Sat', num: '31' }, { wd: 'Sun', num: '1' },
];
const MINI_CAL_OCT_DOTS = new Set([15, 19, 21, 22, 26, 28, 29, 30, 31]);
const MINI_CAL_NOV_DOTS = new Set([3, 4, 5, 6]);
function octoberGrid() {
  const cells: { label: number; inMonth: boolean; meetingDay: number | null; hasDot: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    if (i < 3) cells.push({ label: 28 + i, inMonth: false, meetingDay: null, hasDot: false });
    else if (i < 34) {
      const d = i - 2;
      cells.push({ label: d, inMonth: true, meetingDay: d >= 26 ? d - 26 : null, hasDot: MINI_CAL_OCT_DOTS.has(d) });
    } else {
      const d = i - 33;
      cells.push({ label: d, inMonth: false, meetingDay: d === 1 ? 6 : null, hasDot: MINI_CAL_NOV_DOTS.has(d) });
    }
  }
  return cells;
}

export function MeetingsPage() {
  const [mode, setMode] = useState(0);
  const cells = octoberGrid();
  const arrowBtn = 'flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-textPrimary';
  return (
    <div className="flex min-h-0 flex-1 flex-col" style={{ animation: 'fade-in .28s cubic-bezier(.16,1,.3,1) both' }}>
      <PageHeader
        icon={<Video className="size-4 text-textMuted" />}
        title={<span className="font-medium">Meetings</span>}
      />
      <div className="flex h-tabbar shrink-0 items-center gap-1 border-b border-border px-3">
        <BorderBtn>Today</BorderBtn>
        <button className={arrowBtn} aria-label="Previous week"><ChevronLeft className="size-4" /></button>
        <button className={arrowBtn} aria-label="Next week"><ChevronRight className="size-4" /></button>
        <span className="ml-1 text-body font-medium text-textPrimary">October 26 – November 1, 2026</span>
        <div className="flex-1" />
        <Segmented options={['Week', 'Month']} active={mode} onChange={setMode} />
        <PrimaryBtn><Plus className="size-3.5" /> New meeting</PrimaryBtn>
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          {mode === 0 ? (
            <div className="nice-scroll min-h-0 flex-1 overflow-y-auto">
              <div className="flex border-b border-border">
                <div className="w-12 shrink-0" />
                {WEEK_DAYS.map(d => (
                  <div key={d.wd} className="flex h-11 flex-1 items-center justify-center gap-1.5 border-l border-border">
                    <span className={`text-caption ${d.today ? 'text-destructive' : 'text-textMuted'}`}>{d.wd}</span>
                    {d.today ? (
                      <span className="flex size-6 items-center justify-center rounded-full bg-destructive text-[13px] font-medium leading-none text-white">{d.num}</span>
                    ) : (
                      <span className="text-label tabular-nums text-textPrimary">{d.num}</span>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex">
                <div className="w-12 shrink-0">
                  {HOURS.map((h, i) => (
                    <div key={h} className="relative h-16">
                      <span className="absolute right-2 text-[11px] leading-4 text-textMuted" style={{ top: i === 0 ? 6 : -7 }}>{h}</span>
                    </div>
                  ))}
                </div>
                {WEEK_DAYS.map((d, di) => (
                  <div key={d.wd} className="relative flex-1 border-l border-border">
                    {HOURS.map(h => <div key={h} className="h-16 border-t border-border first:border-t-0" />)}
                    {MEETINGS.filter(m => m.day === di).map(m => (
                      <div key={m.title + m.start} className="absolute left-1 right-1 z-10 overflow-hidden rounded-lg border-l-[3px] p-1.5"
                        style={{ top: (m.start - 8) * 64, height: m.dur * 64, backgroundColor: `${m.color}14`, borderLeftColor: m.color }}>
                        <Petal agent={m.agent} size={12} className="absolute right-1.5 top-1.5" />
                        <div className="truncate pr-4 text-[12px] font-medium leading-4 text-textPrimary">{m.title}</div>
                        {m.time && <div className="truncate text-[11px] leading-4 text-textMuted">{m.time}</div>}
                        {m.company && (
                          <div className="mt-0.5 flex items-center gap-1 text-[11px] leading-4 text-textMuted">
                            <CompanyMark name={m.company} size={12} />
                            <span className="truncate">{m.company}</span>
                          </div>
                        )}
                      </div>
                    ))}
                    {di === 1 && (
                      <div className="absolute left-0 right-0 top-[192px] z-20 h-px bg-[#e7000b]">
                        <span className="absolute left-0 top-1/2 size-2 -translate-y-1/2 rounded-full bg-[#e7000b]" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-4">
              <div className="mb-3 text-label font-medium text-textPrimary">October 2026</div>
              <div className="grid grid-cols-7 border-l border-t border-border">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(w => (
                  <div key={w} className="flex h-8 items-center justify-center border-b border-r border-border text-tiny text-textMuted">{w}</div>
                ))}
                {cells.map((c, i) => {
                  const dots = c.meetingDay === null ? [] : MEETINGS.filter(m => m.day === c.meetingDay);
                  const today = c.inMonth && c.label === 27;
                  return (
                    <div key={i} className="relative h-24 border-b border-r border-border p-2">
                      {today ? (
                        <span className="flex size-6 items-center justify-center rounded-full bg-brand text-caption font-medium leading-none text-brandFg">{c.label}</span>
                      ) : (
                        <span className={`text-caption tabular-nums ${c.inMonth ? 'text-textPrimary' : 'text-textMuted'}`}>{c.label}</span>
                      )}
                      {dots.length > 0 && (
                        <div className="absolute bottom-2 left-2 flex items-center gap-1">
                          {dots.map((m, j) => <span key={j} className="size-1.5 rounded-full" style={{ background: m.color }} />)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <aside className="nice-scroll w-[260px] shrink-0 overflow-y-auto border-l border-border p-4">
          <div className="flex items-center justify-between">
            <span className="text-label font-medium text-textPrimary">October 2026</span>
            <span className="flex items-center gap-0.5 text-textMuted">
              <button className="flex size-6 items-center justify-center rounded-md hover:bg-panelBg hover:text-textPrimary" aria-label="Previous month"><ChevronLeft className="size-3.5" /></button>
              <button className="flex size-6 items-center justify-center rounded-md hover:bg-panelBg hover:text-textPrimary" aria-label="Next month"><ChevronRight className="size-3.5" /></button>
            </span>
          </div>
          <div className="mt-2 grid grid-cols-7">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((w, i) => (
              <div key={i} className="flex h-6 items-center justify-center text-[11px] text-textMuted">{w}</div>
            ))}
            {cells.map((c, i) => {
              const today = c.inMonth && c.label === 27;
              return (
                <div key={i} className="relative flex h-8 flex-col items-center justify-center">
                  {today ? (
                    <span className="flex size-6 items-center justify-center rounded-full bg-brand text-[11px] font-medium leading-none text-brandFg">{c.label}</span>
                  ) : (
                    <span className={`text-[11px] leading-4 tabular-nums ${c.inMonth ? 'text-textPrimary' : 'text-textMuted'}`}>{c.label}</span>
                  )}
                  {c.hasDot && (
                    <span className="absolute bottom-[3px] size-[3px] rounded-full bg-textSecondary" />
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-5 text-caption text-textMuted">Up next</div>
          <div className="mt-2 flex flex-col gap-2">
            {UP_NEXT.map(u => (
              <div key={u.title} className="flex gap-2.5 rounded-panel border border-border bg-appBg p-3">
                <span className="w-[3px] shrink-0 rounded-full" style={{ background: u.color }} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-label font-medium text-textPrimary">{u.title}</div>
                  <div className="mt-0.5 truncate text-caption text-textMuted">{u.when}</div>
                  <div className="mt-1.5 flex items-center gap-1.5 text-caption text-textSecondary">
                    <CompanyMark name={u.company} size={12} />
                    <span className="min-w-0 flex-1 truncate">{u.company}</span>
                    <Petal agent={u.agent} size={14} className="shrink-0" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ---------------- Whiteboards ---------------- */
export function WhiteboardsPage() {
  const [view, setView] = useState(0);
  const [q, setQ] = useState('');
  const boards = BOARDS.filter(b => !q || `${b.title} ${b.company}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="flex min-h-0 flex-1 flex-col" style={{ animation: 'fade-in .28s cubic-bezier(.16,1,.3,1) both' }}>
      <PageHeader
        icon={<Presentation className="size-4 text-textMuted" />}
        title={<span className="font-medium">Whiteboards</span>}
        searchPlaceholder="Search boards" searchValue={q} onSearch={setQ}
      />
      <div className="flex h-tabbar shrink-0 items-center gap-1 border-b border-border px-3">
        <ViewToggles mode={view} onMode={setView} options={[<LayoutGrid key="g" className="size-3.5" />, <Table2 key="t" className="size-3.5" />]} />
        <div className="flex-1" />
        <BorderBtn><LayoutTemplate className="size-3.5" /> Templates</BorderBtn>
        <PrimaryBtn><Plus className="size-3.5" /> New board</PrimaryBtn>
      </div>
      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-3 gap-4">
          {boards.map(b => (
            <div key={b.title} className="overflow-hidden rounded-panel border border-border bg-appBg">
              <div className="dot-grid relative h-[190px] overflow-hidden border-b border-border">
                <div className="absolute left-0 right-0 top-2 truncate px-10 text-center text-[9px] leading-3 text-textMuted">{b.title}</div>
                {b.notes.map((n, i) => (
                  <div key={i} className="absolute rounded-[4px] p-1.5"
                    style={{ left: `${n.x / 2.6}%`, top: n.y + 18, width: Math.min(n.w * 1.35, 110), height: 36, background: n.c }}>
                    <span className="block h-[3px] w-4/5 rounded-full bg-black/25" />
                    <span className="mt-[3px] block h-[3px] w-3/5 rounded-full bg-black/20" />
                    <span className="mt-[3px] block h-[3px] w-2/3 rounded-full bg-black/20" />
                  </div>
                ))}
              </div>
              <div className="flex items-end justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="truncate text-body font-medium text-textPrimary">{b.title}</div>
                  <div className="mt-1 flex items-center gap-1.5 text-caption text-textMuted">
                    {b.company !== 'No customer' && <CompanyMark name={b.company} size={12} />}
                    <span className="truncate">{b.company}</span>
                    <span>·</span>
                    <span className="shrink-0">{b.when}</span>
                  </div>
                </div>
                <PersonAvatar name={b.owner} size={24} className="block" />
              </div>
            </div>
          ))}
        </div>
        {boards.length === 0 && (
          <div className="py-16 text-center text-label text-textMuted">No boards match “{q}”</div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Apps ---------------- */
const APP_SECTIONS = ['Recommended', 'Collaboration', 'Development', 'CRM', 'Emails', 'Finance', 'Communication'];
const APP_PILLS = ['All', 'Collaboration', 'Development', 'CRM', 'Emails', 'Finance', 'Communication', 'Others'];

export function AppsPage({ onOpenApp }: { onOpenApp: (name: string) => void }) {
  const [tab, setTab] = useState(0);
  const [view, setView] = useState(0);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [connected, setConnected] = useState<Set<string>>(() => new Set(APPS.filter(a => a.connected).map(a => a.name)));
  const toggleConnected = (name: string) => setConnected(prev => {
    const next = new Set(prev);
    if (next.has(name)) next.delete(name); else next.add(name);
    return next;
  });
  const matches = (name: string, headline: string, desc: string) =>
    !q || `${name} ${headline} ${desc}`.toLowerCase().includes(q.toLowerCase());
  const sections = APP_SECTIONS
    .filter(s => cat === 'All' || s === cat)
    .map(s => ({
      name: s,
      apps: APPS.filter(a => a.category === s && matches(a.name, a.headline, a.desc) && (tab === 0 || connected.has(a.name))),
    }))
    .filter(s => s.apps.length > 0);
  return (
    <div className="flex min-h-0 flex-1 flex-col" style={{ animation: 'fade-in .28s cubic-bezier(.16,1,.3,1) both' }}>
      <PageHeader
        icon={<LayoutGrid className="size-4 text-textMuted" />}
        title={<span className="font-medium">App Library</span>}
        searchPlaceholder="Search apps" searchValue={q} onSearch={setQ}
      />
      <TabStrip
        tabs={[{ label: 'All apps', count: 64 }, { label: 'Connected', count: 7 }]}
        active={tab} onTab={setTab}
        right={<>
          <ViewToggles mode={view} onMode={setView} options={[<LayoutGrid key="g" className="size-3.5" />, <Table2 key="t" className="size-3.5" />]} />
          <GhostBtn><SlidersHorizontal className="size-4" /> Edit View</GhostBtn>
        </>}
      />
      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6">
        <div className="flex flex-wrap gap-2 pt-3">
          {APP_PILLS.map(p => (
            <button key={p} onClick={() => setCat(p)}
              className={`inline-flex h-8 items-center rounded-full border px-3.5 text-label ${cat === p ? 'border-transparent bg-panelBg font-medium text-textPrimary' : 'border-border bg-appBg text-textSecondary hover:bg-panelBg hover:text-textPrimary'}`}>
              {p}
            </button>
          ))}
        </div>
        {sections.map(s => (
          <div key={s.name}>
            <div className="mb-3 mt-6 text-label text-textMuted">{s.name}</div>
            <div className="grid grid-cols-3 gap-4">
              {s.apps.map(a => {
                const isConnected = connected.has(a.name);
                return (
                  <div key={a.name} onClick={() => onOpenApp(a.name)}
                    className="cursor-pointer rounded-panel border border-border bg-appBg p-4 text-left hover:border-textMuted/40">
                    <div className="flex items-center gap-2">
                      {a.icon ? (
                        <img src={a.icon} alt="" className="size-8 shrink-0 rounded-lg object-cover" />
                      ) : a.name === 'Email inbox' ? (
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-appBg text-textPrimary">
                          <Mail className="size-4" />
                        </span>
                      ) : (
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: `hsl(${a.hue} 65% 55%)` }}>
                          <AppGlyph name={a.name} />
                        </span>
                      )}
                      <span className="min-w-0 truncate text-label font-medium text-textPrimary">{a.name}</span>
                      {a.tag && <TagPill>{a.tag}</TagPill>}
                      <span className="flex-1" />
                      {isConnected ? (
                        <button onClick={e => { e.stopPropagation(); toggleConnected(a.name); }}
                          className="inline-flex h-control shrink-0 items-center gap-1.5 rounded-md bg-panelBg px-2.5 text-caption font-medium text-textPrimary hover:bg-kbdBg">
                          <Check className="size-3.5" /> Connected
                        </button>
                      ) : (
                        <span className="shrink-0" onClick={e => e.stopPropagation()}>
                          <BorderBtn onClick={() => toggleConnected(a.name)}>Connect</BorderBtn>
                        </span>
                      )}
                    </div>
                    <div className="mt-3 text-label text-textPrimary">{a.headline}</div>
                    <p className="mt-1 line-clamp-2 text-caption leading-4 text-textMuted">{a.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {sections.length === 0 && (
          <div className="py-16 text-center text-label text-textMuted">No apps match</div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Settings ---------------- */
const LOGO_GRADIENTS = [
  'radial-gradient(120% 120% at 20% 15%, #e7e5e4, #f9a8d4 55%, #d4d4d8)',
  'radial-gradient(120% 120% at 20% 15%, #fecdd3, #fdba74)',
  'radial-gradient(120% 120% at 20% 15%, #bfdbfe, #60a5fa)',
  'radial-gradient(120% 120% at 20% 15%, #fbcfe8, #a78bfa)',
  'radial-gradient(120% 120% at 20% 15%, #ddd6fe, #f9a8d4)',
  'radial-gradient(120% 120% at 20% 15%, #fef3c7, #f9a8d4)',
];
const SCHEME_SWATCHES = ['#d4d4d8', '#c4b5fd', '#93c5fd', '#f9a8d4', '#ddd6fe', '#a5b4fc', '#fdba74', '#5eead4', '#e7e5e4', '#86efac'];
const SETTINGS_GROUPS: { group: string; items: { label: string; icon: React.ReactNode }[] }[] = [
  {
    group: 'My Settings', items: [
      { label: 'Profile', icon: <UserRound /> },
      { label: 'Preferences', icon: <SlidersHorizontal /> },
      { label: 'Notifications', icon: <Bell /> },
    ],
  },
  {
    group: 'Admin', items: [
      { label: 'General', icon: <Settings /> },
      { label: 'People', icon: <Users /> },
      { label: 'Plans', icon: <Sparkles /> },
      { label: 'Billing', icon: <CreditCard /> },
      { label: 'AI Usage', icon: <History /> },
      { label: 'Security & Permissions', icon: <ShieldCheck /> },
      { label: 'Audit Log', icon: <ScrollText /> },
      { label: 'Trash', icon: <Trash2 /> },
    ],
  },
  {
    group: 'Features', items: [
      { label: 'Sidebar', icon: <PanelLeft /> },
      { label: 'Custom Fields', icon: <PenLine /> },
      { label: 'Tags', icon: <Tag /> },
      { label: 'Pipeline', icon: <Target /> },
      { label: 'Quotes', icon: <FileText /> },
      { label: 'Helpdesk', icon: <LifeBuoy /> },
      { label: 'Contract Stages', icon: <Rows3 /> },
      { label: 'Workflows', icon: <Workflow /> },
      { label: 'AI Agents', icon: <Petal agent="rune" size={14} /> },
      { label: 'Integrations', icon: <Blocks /> },
      { label: 'App Library', icon: <LayoutGrid /> },
      { label: 'Imports / Exports', icon: <Upload /> },
      { label: 'API', icon: <CodeXml /> },
      { label: 'Email', icon: <Mail /> },
    ],
  },
];

function SettingsRow({ label, desc, children }: { label: string; desc?: string; children: React.ReactNode }) {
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

function SelectCtrl({ value }: { value: string }) {
  return (
    <button className="flex h-control-lg w-full items-center rounded-md border border-border bg-appBg px-3 text-label text-textPrimary hover:bg-panelBg">
      <span className="flex-1 truncate text-left">{value}</span>
      <ChevronDown className="ml-auto size-3.5 shrink-0 text-textMuted" />
    </button>
  );
}

function SwitchCtl({ on }: { on: boolean }) {
  return (
    <span className={`flex h-5 w-8 shrink-0 items-center rounded-full px-0.5 ${on ? 'bg-brand' : 'bg-[#e4e4e7] dark:bg-white/15'}`}>
      <span className={`size-4 rounded-full bg-white shadow ${on ? 'translate-x-3' : ''}`} />
    </span>
  );
}

function TextInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input value={value} onChange={e => onChange(e.target.value)}
      className="h-control-lg w-full rounded-md border border-border bg-appBg px-3 text-label text-textPrimary outline-none focus:border-textMuted/50" />
  );
}

export function SettingsPage({ onBack, initialSection }: { onBack: () => void; initialSection?: string }) {
  const [active, setActive] = useState(initialSection ? 'General' : 'General');
  const [navQ, setNavQ] = useState('');
  const [wsName, setWsName] = useState('Locally inc.');
  const [wsUrl, setWsUrl] = useState('locally');
  const [logoIdx, setLogoIdx] = useState(0);
  const groups = SETTINGS_GROUPS
    .map(g => ({ ...g, items: g.items.filter(it => !navQ || it.label.toLowerCase().includes(navQ.toLowerCase())) }))
    .filter(g => g.items.length > 0);
  return (
    <div className="flex min-h-0 flex-1 bg-sidebarBg">
      <aside className="flex w-[260px] shrink-0 flex-col px-3 py-3">
        <button onClick={onBack} className="flex items-center gap-1.5 px-1 py-1 text-left text-label text-textSecondary hover:text-textPrimary">
          <ArrowLeft className="size-3.5" /> Back to app
        </button>
        <div className="mt-3 px-1 text-title font-medium text-textPrimary">All settings</div>
        <label className="mt-3 flex h-control-lg items-center gap-2 rounded-md border border-border bg-appBg px-2.5 text-textMuted focus-within:border-textMuted/50">
          <Search className="size-4 shrink-0" />
          <input value={navQ} onChange={e => setNavQ(e.target.value)} placeholder="Quick search"
            className="min-w-0 flex-1 bg-transparent text-label text-textPrimary outline-none placeholder:text-textMuted" />
          <Kbd>/</Kbd>
        </label>
        <nav className="nice-scroll mt-1 min-h-0 flex-1 overflow-y-auto">
          {groups.map(g => (
            <div key={g.group}>
              <div className="mb-1 mt-5 px-2 text-caption text-textMuted">{g.group}</div>
              <div className="flex flex-col gap-0.5">
                {g.items.map(it => {
                  const isActive = it.label === active;
                  return (
                    <button key={it.label} onClick={() => setActive(it.label)}
                      className={`flex h-8 items-center gap-2 rounded-md px-2.5 text-left text-label [&_svg]:size-4 ${isActive ? 'bg-panelBg font-medium text-textPrimary' : 'text-textSecondary hover:bg-panelBg hover:text-textPrimary'}`}>
                      <span className="flex shrink-0 items-center">{it.icon}</span>{it.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="mt-auto shrink-0 border-t border-border pt-2">
          <button className="flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
            <LogOut className="size-4" /> Log out
          </button>
        </div>
      </aside>
      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-2">
        <div className="min-h-full rounded-panel border border-border bg-appBg px-10 py-10 shadow-sm">
          <div className="mx-auto max-w-[740px]">
            {active === 'General' ? (
              <SettingsGeneralForm wsName={wsName} onWsName={setWsName} wsUrl={wsUrl} onWsUrl={setWsUrl} logoIdx={logoIdx} onLogoIdx={setLogoIdx} />
            ) : (
              <>
                <h1 className="text-metric font-medium text-textPrimary">{active}</h1>
                <div className="mt-8 divide-y divide-border rounded-panel border border-border">
                  <SettingsRow label="Workspace name"><TextInput value={wsName} onChange={setWsName} /></SettingsRow>
                  <SettingsRow label="Enabled"><SwitchCtl on /></SettingsRow>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingsGeneralForm({ wsName, onWsName, wsUrl, onWsUrl, logoIdx, onLogoIdx }: {
  wsName: string; onWsName: (v: string) => void;
  wsUrl: string; onWsUrl: (v: string) => void;
  logoIdx: number; onLogoIdx: (i: number) => void;
}) {
  return (
    <>
      <h1 className="text-metric font-medium text-textPrimary">Workspace settings</h1>
      <div className="mt-8">
        <div className="text-label font-medium text-textPrimary">General</div>
        <div className="mt-3 divide-y divide-border rounded-panel border border-border">
          <SettingsRow label="Logo" desc="Shown in the workspace switcher and on shared links.">
            <div className="flex items-center gap-1.5">
              {LOGO_GRADIENTS.map((g, i) => (
                <button key={i} onClick={() => onLogoIdx(i)} aria-label={`Logo ${i + 1}`}
                  className={`size-6 shrink-0 rounded-md ${i === logoIdx ? 'ring-2 ring-textPrimary ring-offset-2 ring-offset-appBg' : ''}`}
                  style={{ background: g }} />
              ))}
              <span className="ml-1 flex size-10 shrink-0 items-center justify-center rounded-[10px] text-label font-medium text-white"
                style={{ background: LOGO_GRADIENTS[logoIdx] }}>L</span>
            </div>
          </SettingsRow>
          <SettingsRow label="Workspace name">
            <TextInput value={wsName} onChange={onWsName} />
          </SettingsRow>
          <SettingsRow label="Workspace URL" desc="Changing it breaks old links to this workspace.">
            <label className="flex h-control-lg w-full items-center rounded-md border border-border bg-appBg px-3 text-label focus-within:border-textMuted/50">
              <input value={wsUrl} onChange={e => onWsUrl(e.target.value)} aria-label="Workspace URL"
                className="min-w-0 flex-1 bg-transparent text-textPrimary outline-none" />
              <span className="ml-auto shrink-0 text-textMuted">.accordee.app</span>
            </label>
          </SettingsRow>
        </div>
      </div>
      <div className="mt-8">
        <div className="text-label font-medium text-textPrimary">Money & contracts</div>
        <div className="mt-0.5 text-caption text-textMuted">Defaults for new contracts and invoices.</div>
        <div className="mt-3 divide-y divide-border rounded-panel border border-border">
          <SettingsRow label="Currency"><SelectCtrl value="US dollar (USD)" /></SettingsRow>
          <SettingsRow label="Fiscal year starts in"><SelectCtrl value="January" /></SettingsRow>
          <SettingsRow label="Payment terms" desc="When new invoices are due."><SelectCtrl value="Net 30" /></SettingsRow>
          <SettingsRow label="Renewal window" desc="How far ahead Home lists renewals and contracts turn amber."><SelectCtrl value="60 days" /></SettingsRow>
        </div>
      </div>
      <div className="mt-8">
        <div className="flex items-center gap-2">
          <span className="text-label font-medium text-textPrimary">Custom branding</span>
          <span className="inline-flex h-5 items-center gap-1 rounded-full bg-[#f4f3ff] px-2 text-[11px] font-medium text-[#6941c6] dark:bg-violet-500/10 dark:text-violet-400">
            <Lock className="size-3" /> Enterprise
          </span>
          <span className="flex-1" />
          <BorderBtn>See plans</BorderBtn>
        </div>
        <div className="mt-3 opacity-45">
          <div className="pointer-events-none divide-y divide-border rounded-panel border border-border">
            <SettingsRow label="Enable custom branding"><SwitchCtl on={false} /></SettingsRow>
            <SettingsRow label="Round logo" desc="We recommend a 72 × 72 px PNG. Used in the app as your workspace avatar.">
              <BorderBtn>Add</BorderBtn>
            </SettingsRow>
            <SettingsRow label="Rectangle logo" desc="We recommend a 232 × 48 px PNG. Shown on emails, the sign-in screen and shared links.">
              <BorderBtn>Add</BorderBtn>
            </SettingsRow>
            <SettingsRow label="Social media graphic" desc="We recommend a 500 × 260 px PNG. The preview image when Accordee links are shared.">
              <BorderBtn>Add</BorderBtn>
            </SettingsRow>
            <SettingsRow label="Colour scheme">
              <div className="flex items-center gap-1.5">
                {SCHEME_SWATCHES.map((c, i) => (
                  <span key={c} className={`size-[18px] shrink-0 rounded-full ${i === 1 ? 'ring-2 ring-[#a78bfa] ring-offset-2 ring-offset-appBg' : ''}`} style={{ background: c }} />
                ))}
                <Plus className="size-4 text-textMuted" />
              </div>
            </SettingsRow>
          </div>
        </div>
      </div>
      <div className="mt-10">
        <div className="text-label font-medium text-textPrimary">Danger zone</div>
        <div className="mt-3 divide-y divide-[#fecdca]/60 rounded-panel border border-[#fecdca] dark:border-red-500/25">
          <div className="flex items-center justify-between gap-6 px-4 py-3.5">
            <div className="min-w-0">
              <div className="text-label text-textPrimary">Transfer ownership</div>
              <div className="mt-0.5 text-caption text-textMuted">Jane Moore is the owner. The new owner can manage billing and delete the workspace.</div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button className="flex h-control-lg w-[180px] items-center rounded-md border border-border bg-appBg px-3 text-label text-textPrimary hover:bg-panelBg">
                <span className="flex-1 truncate text-left">Veronica Han</span>
                <ChevronDown className="ml-auto size-3.5 shrink-0 text-textMuted" />
              </button>
              <BorderBtn>Transfer</BorderBtn>
            </div>
          </div>
          <div className="flex items-center justify-between gap-6 px-4 py-3.5">
            <div className="min-w-0">
              <div className="text-label text-textPrimary">Delete workspace</div>
              <div className="mt-0.5 text-caption text-textMuted">Permanently deletes every customer, contract, invoice and message. This can't be undone.</div>
            </div>
            <button className="inline-flex h-control shrink-0 items-center rounded-md border border-[#fecdca] px-2.5 text-label text-destructive hover:bg-[#fef3f2] dark:hover:bg-red-500/10">Delete workspace</button>
          </div>
        </div>
      </div>
    </>
  );
}
