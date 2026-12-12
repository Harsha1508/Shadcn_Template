import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, ArrowUpDown, Bell, Blocks, Calendar, Check, ChevronLeft, ChevronRight, Clock, CodeXml, Copy,
  CreditCard, FileText, Hand, History, LayoutGrid, LayoutTemplate, LifeBuoy, Lock, LogOut, Mail, Minus, MoreVertical,
  MousePointer2, PanelLeft, PanelRight, PenLine, Plus, Presentation, Redo2, RotateCcw, Rows3, ScrollText, Search, Settings,
  Share2, ShieldCheck, SlidersHorizontal, Sparkles, Square, SquareCheck, SquareKanban, Star, StickyNote, Table2, Tag,
  Target, Trash2, Type, Undo2, Upload, UserRound, Users, Video, Workflow, X,
} from 'lucide-react';
import { BorderBtn, GhostBtn, PageHeader, PrimaryBtn, Segmented, TabStrip, ViewToggles } from '../components/Chrome';
import { CompanyMark, Kbd, PersonAvatar, Petal, TagPill } from '../components/primitives';
import {
  ConfirmDialog, DEFAULT_VIEW_CONFIG, ManageViewDrawer, ModalOverlay, Popover, SlideDrawer, WizardModal,
  downloadCsv, type ViewConfig,
} from '../components/Overlays';
import {
  AGENTS, APPS, BOARDS, CONTRACTS, CUSTOMER_NAMES, CUSTOMERS, MEETINGS, NETWORK, TASKS, UP_NEXT,
  money, type AgentId, type Board, type Task,
} from '../data';
import { AppGlyph } from './AskRune';
import { useAppUI, type CreatedTaskPayload } from '../uiContext';
import { INPUT_CLS, NativeSelect, SettingsRow, SettingsView, Switch, TextInput, copyText } from './SettingsViews';

const PAGE_IN = { animation: 'fade-in .28s cubic-bezier(.16,1,.3,1) both' };
const ICON_BTN = 'flex size-7 shrink-0 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary';
const PANEL = 'rounded-panel border border-border bg-appBg';
const FIELD = 'text-[11px] font-medium uppercase tracking-wide text-textMuted';
const FIELD_CONTROL = 'mt-1.5 h-control-lg w-full rounded-md border border-border bg-appBg px-3 text-label text-textPrimary outline-none focus:border-textMuted/50';

/** Entry for the small dropdown menus used on cards and rows. */
function MenuBtn({ icon, children, value, danger, onClick }: {
  icon: React.ReactNode; children: React.ReactNode; value?: React.ReactNode; danger?: boolean; onClick: () => void;
}) {
  return (
    <button type="button" role="menuitem" onClick={onClick}
      className={`flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-label hover:bg-panelBg ${danger ? 'text-destructive' : 'text-textPrimary'}`}>
      <span className="flex shrink-0 items-center [&>svg]:size-4 [&>svg]:text-textMuted">{icon}</span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {value !== undefined && <span className="shrink-0 text-caption text-textMuted">{value}</span>}
    </button>
  );
}

function DrawerSection({ label, right, children }: { label: React.ReactNode; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <div className="flex h-6 items-center justify-between gap-2">
        <span className="text-caption font-medium text-textSecondary">{label}</span>
        {right}
      </div>
      <div className="mt-2">{children}</div>
    </div>
  );
}

/* ---------------- Tasks ---------------- */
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
const GROUP_ORDER = ['Overdue', 'Today', 'Upcoming', 'Done'];
type Priority = 'High' | 'Normal' | 'Low';
const PRIORITIES: Priority[] = ['High', 'Normal', 'Low'];
const PRIORITY_CLS: Record<Priority, string> = {
  High: 'bg-[#fef3f2] text-[#b42318] dark:bg-red-500/10 dark:text-red-400',
  Normal: 'bg-panelBg text-textSecondary dark:bg-white/10 dark:text-zinc-300',
  Low: 'border border-border bg-transparent text-textMuted',
};
const PRIORITY_PILL = 'inline-flex h-5 max-w-full items-center truncate rounded-full px-2 text-[11px] font-medium';
const DUE_OPTIONS: { label: string; tone: Task['dueTone']; group: string }[] = [
  { label: 'Today', tone: 'orange', group: 'Today' },
  { label: 'Tomorrow', tone: 'grey', group: 'Upcoming' },
  { label: 'In 3 days', tone: 'grey', group: 'Upcoming' },
  { label: 'Next week', tone: 'grey', group: 'Upcoming' },
];
const TASK_OWNERS = ['Jane Moore', 'Veronica Han', 'John Harry', 'Lily Sinh Katty'];
const TASK_COLUMNS = ['Title', 'Linked', 'Due', 'Priority', 'Owner'];
const SEED_SUBTASKS: Record<string, string[]> = {
  'Prepare QBR deck for Quantum Innovations': ['Pull usage and renewal data', 'Draft the wins and risks slides', 'Share the deck with Veronica'],
  'Send renewal proposal to Matrix Networks': ['Confirm the seat count with John Harry', 'Attach two-year pricing'],
  'Review security questionnaire from Dynamo': ['Check the SOC 2 report', 'Send answers to Oliver Whitfield'],
};
const SEED_COMMENTS: Record<string, { author: string; text: string }[]> = {
  'Chase payment for INV-00007': [{ author: 'John Harry', text: 'Their card expired – send the payment link again.' }],
  'Follow up on signature for CT-1019': [{ author: 'Lily Sinh Katty', text: 'Marta is reviewing the terms with legal this week.' }],
};

interface Subtask { id: string; title: string; done: boolean }
interface TaskComment { id: string; author: string; text: string; when: string }
interface TaskRow extends Task { id: string; done: boolean; priority: Priority; subtasks: Subtask[]; comments: TaskComment[] }
type TaskAction = 'details' | 'done' | 'priority' | 'reassign' | 'delete' | 'move';

/** Sample tasks plus everything created with the New task drawer, each with a stable id so edits and deletes stick. */
function baseTaskRows(created: CreatedTaskPayload[]): TaskRow[] {
  const seen: Record<string, number> = {};
  const withId = (prefix: string, row: Omit<TaskRow, 'id'>): TaskRow => {
    const base = `${prefix}:${row.title}\u0001${row.sub}\u0001${row.owner}`;
    const n = seen[base] ?? 0;
    seen[base] = n + 1;
    return { ...row, id: `${base}#${n}` };
  };
  const seeded: TaskRow[] = TASKS.map(t => withId('s', {
    title: t.title, sub: t.sub, due: t.due, dueTone: t.dueTone, owner: t.owner, group: t.group, done: false,
    priority: t.dueTone === 'grey' ? 'Normal' : 'High',
    subtasks: (SEED_SUBTASKS[t.title] ?? []).map((title, i) => ({ id: `st${i}`, title, done: false })),
    comments: (SEED_COMMENTS[t.title] ?? []).map((c, i) => ({ id: `cm${i}`, ...c, when: 'Yesterday' })),
  }));
  // Created tasks arrive newest first; walk them oldest → newest so ids don’t shift as more are added.
  const fresh: TaskRow[] = [];
  for (let i = created.length - 1; i >= 0; i--) {
    const c = created[i];
    fresh.unshift(withId('c', {
      title: c.title, sub: c.linked || c.company, due: c.due, dueTone: c.dueTone, owner: c.owner, group: c.group, done: false,
      priority: c.dueTone === 'grey' ? 'Normal' : 'High',
      subtasks: (SEED_SUBTASKS[c.title] ?? []).map((title, j) => ({ id: `st${j}`, title, done: false })),
      comments: [],
    }));
  }
  return [...fresh, ...seeded];
}

function TaskMenu({ task, side = 'bottom', onAction }: { task: TaskRow; side?: 'top' | 'bottom'; onAction: (a: TaskAction) => void }) {
  return (
    <span className="relative inline-flex shrink-0" onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
      <Popover
        align="right"
        side={side}
        panelClassName="w-[216px] p-1"
        trigger={({ toggle }) => (
          <button type="button" aria-label={`Options for ${task.title}`} aria-haspopup="menu" onClick={e => { e.stopPropagation(); toggle(); }}
            className={ICON_BTN}>
            <MoreVertical className="size-4" />
          </button>
        )}
      >
        {close => (
          <div role="menu">
            <MenuBtn icon={<PanelRight />} onClick={() => { close(); onAction('details'); }}>Open details</MenuBtn>
            <MenuBtn icon={task.done ? <RotateCcw /> : <Check />} value={task.done ? 'done' : 'open'} onClick={() => { close(); onAction('done'); }}>Toggle done</MenuBtn>
            <MenuBtn icon={<ArrowUpDown />} value={task.priority} onClick={() => { close(); onAction('priority'); }}>Cycle priority</MenuBtn>
            <MenuBtn icon={<UserRound />} onClick={() => { close(); onAction('reassign'); }}>Reassign to me</MenuBtn>
            <div className="my-1 h-px bg-border" />
            <MenuBtn danger icon={<Trash2 />} onClick={() => { close(); onAction('delete'); }}>Delete task</MenuBtn>
          </div>
        )}
      </Popover>
    </span>
  );
}

function PriorityPill({ priority }: { priority: Priority }) {
  return <span className={`${PRIORITY_PILL} ${PRIORITY_CLS[priority]}`}>{priority}</span>;
}

/** Task detail drawer body. Remounted per task (keyed by id) so drafts start empty. */
function TaskDetailBody({ task, onPatch, onAction }: { task: TaskRow; onPatch: (p: Partial<TaskRow>) => void; onAction: (a: TaskAction) => void }) {
  const ui = useAppUI();
  const [subDraft, setSubDraft] = useState('');
  const [comment, setComment] = useState('');
  const company = CUSTOMER_NAMES.find(c => task.sub === c || task.sub.startsWith(`${c} ·`));
  const code = task.sub.match(/\b((?:INV|CT|QT|TK)-\d+)/)?.[1];
  const doneSubtasks = task.subtasks.filter(s => s.done).length;

  const addSubtask = () => {
    const title = subDraft.trim();
    if (!title) return;
    onPatch({ subtasks: [...task.subtasks, { id: `st-${Date.now().toString(36)}`, title, done: false }] });
    setSubDraft('');
  };
  const addComment = () => {
    const text = comment.trim();
    if (!text) return;
    onPatch({ comments: [...task.comments, { id: `cm-${Date.now().toString(36)}`, author: 'Jane Moore', text, when: 'Just now' }] });
    setComment('');
    ui.toast('Comment added');
  };
  const escapeDraft = (e: React.KeyboardEvent, clear: () => void) => {
    if (e.key === 'Escape') { e.stopPropagation(); clear(); (e.target as HTMLInputElement).blur(); }
  };

  return (
    <div className="p-5">
      <div className="flex items-start gap-2.5">
        <input type="checkbox" className="crm-check mt-1.5 shrink-0" checked={task.done} onChange={() => onAction('done')} aria-label={task.done ? 'Reopen task' : 'Mark task done'} />
        <input value={task.title} onChange={e => onPatch({ title: e.target.value })} aria-label="Task title"
          className={`min-w-0 flex-1 border-none bg-transparent p-0 text-body font-medium leading-6 text-textPrimary outline-none ${task.done ? 'text-textMuted line-through' : ''}`} />
      </div>
      <div className="mt-1 pl-7 text-caption text-textMuted">{task.done ? 'Done' : task.group} · owned by {task.owner}</div>

      <DrawerSection label="Due">
        <div className="flex flex-wrap gap-1.5">
          {DUE_OPTIONS.map(d => {
            const selected = task.due === d.label;
            return (
              <button key={d.label} type="button" aria-pressed={selected} onClick={() => onPatch({ due: d.label, dueTone: d.tone, group: d.group })}
                className={`inline-flex h-7 items-center rounded-md border px-2.5 text-caption transition-colors duration-150 ${selected ? 'border-brand bg-brand font-medium text-brandFg' : 'border-border bg-appBg text-textSecondary hover:bg-panelBg hover:text-textPrimary'}`}>
                {d.label}
              </button>
            );
          })}
        </div>
      </DrawerSection>

      <DrawerSection label="Priority">
        <div className="flex items-center rounded-md border border-border bg-appBg p-0.5">
          {PRIORITIES.map(p => (
            <button key={p} type="button" aria-pressed={task.priority === p} onClick={() => { onPatch({ priority: p }); ui.toast(`Priority set to ${p}`); }}
              className={`h-control flex-1 rounded-[5px] text-label capitalize ${task.priority === p ? 'bg-panelBg font-medium text-textPrimary shadow-[0_1px_2px_#0000000f]' : 'text-textSecondary hover:text-textPrimary'}`}>
              {p}
            </button>
          ))}
        </div>
      </DrawerSection>

      <DrawerSection label="Owner">
        <NativeSelect ariaLabel="Owner" className="w-full" value={task.owner} onChange={v => { onPatch({ owner: v }); ui.toast(`Assigned to ${v}`); }} options={TASK_OWNERS} />
      </DrawerSection>

      <DrawerSection label="Linked record">
        <div className="flex flex-wrap gap-1.5">
          <span className="inline-flex h-7 max-w-full items-center gap-1.5 rounded-md border border-border bg-panelBg px-2 text-caption font-medium text-textPrimary" title={task.sub}>
            {code ? <FileText className="size-3.5 shrink-0 text-textMuted" /> : null}
            <span className="truncate">{task.sub}</span>
          </span>
          {company && (
            <span className="inline-flex h-7 max-w-full items-center gap-1.5 rounded-md border border-border bg-panelBg px-2 text-caption font-medium text-textPrimary" title={company}>
              <CompanyMark name={company} size={14} />
              <span className="truncate">{company}</span>
            </span>
          )}
        </div>
      </DrawerSection>

      <DrawerSection label="Subtasks" right={<span className="text-caption tabular-nums text-textMuted">{doneSubtasks}/{task.subtasks.length}</span>}>
        <div className="flex flex-col gap-0.5">
          {task.subtasks.map(s => (
            <label key={s.id} className="flex h-8 cursor-pointer items-center gap-2.5 rounded-md px-2 hover:bg-panelBg">
              <input type="checkbox" className="crm-check shrink-0" checked={s.done}
                onChange={() => onPatch({ subtasks: task.subtasks.map(x => (x.id === s.id ? { ...x, done: !x.done } : x)) })} />
              <span className={`min-w-0 flex-1 truncate text-label ${s.done ? 'text-textMuted line-through' : 'text-textPrimary'}`}>{s.title}</span>
              <button type="button" aria-label={`Remove subtask ${s.title}`} onClick={() => onPatch({ subtasks: task.subtasks.filter(x => x.id !== s.id) })}
                className={ICON_BTN}><X className="size-3.5" /></button>
            </label>
          ))}
          {task.subtasks.length === 0 && <div className="px-2 text-caption text-textMuted">No subtasks yet.</div>}
        </div>
        <div className="mt-1.5 flex gap-1.5">
          <input value={subDraft} onChange={e => setSubDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addSubtask(); else escapeDraft(e, () => setSubDraft('')); }}
            placeholder="Add a subtask" aria-label="New subtask" className={`${INPUT_CLS} h-control`} />
          <button type="button" onClick={addSubtask} disabled={!subDraft.trim()} aria-label="Add subtask"
            className={`flex size-control shrink-0 items-center justify-center rounded-md border border-border text-textPrimary transition-colors ${subDraft.trim() ? 'hover:bg-panelBg' : 'cursor-not-allowed opacity-40'}`}>
            <Plus className="size-4" />
          </button>
        </div>
      </DrawerSection>

      <DrawerSection label={task.comments.length > 0 ? `Comments · ${task.comments.length}` : 'Comments'}>
        <div className="flex flex-col gap-3">
          {task.comments.map(c => (
            <div key={c.id} className="flex gap-2.5">
              <PersonAvatar name={c.author} size={24} />
              <div className="min-w-0 flex-1">
                <div className="text-caption"><span className="font-medium text-textPrimary">{c.author}</span> <span className="text-textMuted">· {c.when}</span></div>
                <div className="mt-0.5 text-label leading-5 text-textSecondary">{c.text}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex gap-1.5">
          <input value={comment} onChange={e => setComment(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addComment(); else escapeDraft(e, () => setComment('')); }}
            placeholder="Write a comment" aria-label="Write a comment" className={`${INPUT_CLS} h-control`} />
          <button type="button" onClick={addComment} disabled={!comment.trim()} aria-label="Send comment"
            className={`flex size-control shrink-0 items-center justify-center rounded-md border border-border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${comment.trim() ? 'border-transparent bg-brand text-brandFg hover:opacity-90' : ''}`}>
            <ArrowRight className="size-4" />
          </button>
        </div>
      </DrawerSection>
    </div>
  );
}

export function TasksPage() {
  const ui = useAppUI();
  const [tab, setTab] = useState(0);
  const [ownerFilter, setOwnerFilter] = useState(0);
  const [view, setView] = useState(0);
  const [q, setQ] = useState('');
  const [overrides, setOverrides] = useState<Record<string, Partial<TaskRow>>>({});
  const [deleted, setDeleted] = useState<Set<string>>(() => new Set());
  const [detailId, setDetailId] = useState<string | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [config, setConfig] = useState<ViewConfig>(DEFAULT_VIEW_CONFIG);

  const rows = useMemo(
    () => baseTaskRows(ui.createdTasks).map(r => (overrides[r.id] ? { ...r, ...overrides[r.id] } : r)).filter(r => !deleted.has(r.id)),
    [ui.createdTasks, overrides, deleted],
  );

  const patch = (id: string, p: Partial<TaskRow>) => setOverrides(prev => ({ ...prev, [id]: { ...prev[id], ...p } }));
  const act = (t: TaskRow, a: TaskAction) => {
    if (a === 'details') setDetailId(t.id);
    else if (a === 'done') { patch(t.id, { done: !t.done }); ui.toast(t.done ? `“${t.title}” reopened` : `“${t.title}” marked done`); }
    else if (a === 'priority') { const p = PRIORITIES[(PRIORITIES.indexOf(t.priority) + 1) % PRIORITIES.length]; patch(t.id, { priority: p }); ui.toast(`Priority set to ${p}`); }
    else if (a === 'reassign') { patch(t.id, { owner: 'Jane Moore' }); ui.toast(`“${t.title}” assigned to Jane Moore`); }
    else if (a === 'delete') { setDeleted(prev => new Set(prev).add(t.id)); setDetailId(cur => (cur === t.id ? null : cur)); ui.toast(`Deleted “${t.title}”`); }
    else if (a === 'move') {
      const next = GROUP_ORDER[(GROUP_ORDER.indexOf(t.done ? 'Done' : t.group) + 1) % GROUP_ORDER.length];
      patch(t.id, { group: next, done: next === 'Done' });
      ui.toast(`Moved to ${next}`);
    }
  };

  const sortKey = (t: TaskRow): string | number => {
    if (config.sortCol === 'Due') return `${GROUP_ORDER.indexOf(t.done ? 'Done' : t.group)}|${t.dueTone}|${t.title}`;
    if (config.sortCol === 'Priority') return PRIORITIES.indexOf(t.priority);
    if (config.sortCol === 'Owner') return t.owner;
    if (config.sortCol === 'Linked') return t.sub;
    return t.title;
  };
  const searched = rows.filter(t => {
    if (ownerFilter === 1 && t.owner !== 'Jane Moore') return false;
    if (q && !`${t.title} ${t.sub} ${t.owner} ${t.priority}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  }).sort((a, b) => {
    if (!config.sortCol) return 0;
    const av = sortKey(a);
    const bv = sortKey(b);
    const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
    return config.sortDir === 'asc' ? cmp : -cmp;
  });

  // Cards keep completed tasks in their group (struck through); the board moves them to Done.
  const groupNames = tab === 3 ? ['Done'] : tab === 1 ? ['Overdue', 'Today'] : tab === 2 ? ['Upcoming'] : GROUP_ORDER.slice(0, 3);
  const groups = groupNames.map(name => ({
    name,
    items: searched.filter(t => (name === 'Done' ? t.done : t.group === name)),
    board: searched.filter(t => (name === 'Done' ? t.done : !t.done && t.group === name)),
  }));
  const boardGroups = tab === 3 ? groups : tab === 0 ? [...groups, { name: 'Done', items: [], board: searched.filter(t => t.done) }] : groups;
  const shown = groups.reduce((n, g) => n + g.items.length, 0);
  const visibleCols = TASK_COLUMNS.filter(c => !config.hiddenCols.includes(c));
  const detail = rows.find(r => r.id === detailId) ?? null;

  const exportCsv = () => {
    downloadCsv('tasks', ['Title', 'Linked', 'Due', 'Priority', 'Owner', 'Status', 'Group'],
      searched.map(t => [t.title, t.sub, t.due, t.priority, t.owner, t.done ? 'Done' : 'Open', t.group]));
    ui.toast(`Exported ${searched.length} task${searched.length === 1 ? '' : 's'} to CSV`);
  };
  const pad = config.colWidth === 'narrow' ? 'px-2' : config.colWidth === 'wide' ? 'px-5' : 'px-3';
  const rowH = config.rowHeight === 'compact' ? 32 : config.rowHeight === 'tall' ? 52 : 40;

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col" style={PAGE_IN}>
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
            <ViewToggles mode={view} onMode={setView} options={[<LayoutGrid key="g" className="size-3.5" />, <SquareKanban key="k" className="size-3.5" />, <Table2 key="t" className="size-3.5" />]} />
            <GhostBtn onClick={() => setManageOpen(true)}><SlidersHorizontal className="size-4" /> Edit View</GhostBtn>
            <PrimaryBtn onClick={() => ui.openNewTask()}><Plus className="size-3.5" /> New task</PrimaryBtn>
          </>}
        />

        {/* 0 · grouped cards */}
        {view === 0 && (
          <div className="nice-scroll min-h-0 flex-1 overflow-y-auto bg-appBg p-4">
            {groups.map(g => (
              <div key={g.name} className="mb-6 last:mb-0">
                <div className="mb-3 flex items-baseline gap-1.5 text-caption font-medium">
                  <span className={GROUP_TONE[g.name]}>{g.name}</span>
                  <span className="font-normal text-textMuted">{g.items.length}</span>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  {g.items.map((t, i) => {
                    // Menus on the last row (but never the first) open upwards so the scroll area doesn’t clip them.
                    const side = i >= 3 && i >= g.items.length - ((g.items.length - 1) % 3 + 1) ? 'top' : 'bottom';
                    return (
                      <div key={t.id} onClick={() => setDetailId(t.id)}
                        className="cursor-pointer rounded-panel border border-border bg-appBg p-4 transition-colors duration-150 hover:border-textMuted/40">
                        <div className="flex items-start gap-2.5">
                          <input type="checkbox" className="crm-check mt-0.5 shrink-0" checked={t.done} onClick={e => e.stopPropagation()} onChange={() => act(t, 'done')} aria-label={t.title} />
                          <button type="button" onClick={e => { e.stopPropagation(); setDetailId(t.id); }} aria-label={`Open ${t.title}`}
                            className={`min-w-0 flex-1 truncate text-left text-[13px] font-medium leading-5 outline-none ${t.done ? 'text-textMuted line-through' : 'text-textPrimary'}`}>{t.title}</button>
                          <TaskMenu task={t} side={side} onAction={a => act(t, a)} />
                        </div>
                        <div className="mt-4 truncate text-caption text-textMuted">{t.sub}</div>
                        <div className="mt-4 flex items-center justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-1.5 text-caption">
                            <Calendar className="size-3.5 shrink-0 text-textMuted" />
                            <span className={`truncate ${t.done ? 'text-textMuted' : DUE_CLS[t.dueTone]}`}>{t.due}</span>
                          </span>
                          <PriorityPill priority={t.priority} />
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
            {shown === 0 && (
              <div className="py-16 text-center text-label text-textMuted">{q ? `No tasks match “${q}”` : tab === 3 ? 'No completed tasks yet' : 'No tasks here'}</div>
            )}
          </div>
        )}

        {/* 1 · kanban board */}
        {view === 1 && (
          <div className="nice-scroll flex min-h-0 flex-1 gap-3 overflow-x-auto overflow-y-hidden bg-appBg p-4">
            {boardGroups.map(g => (
              <div key={g.name} className="flex min-h-0 w-[264px] shrink-0 flex-col rounded-panel border border-border bg-sidebarBg">
                <div className="flex h-10 shrink-0 items-center gap-1.5 px-3">
                  <span className={`text-caption font-medium ${GROUP_TONE[g.name]}`}>{g.name}</span>
                  <span className="text-caption text-textMuted">{g.board.length}</span>
                </div>
                <div className="nice-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
                  {g.board.map((t, i) => (
                    <div key={t.id} onClick={() => setDetailId(t.id)}
                      className="cursor-pointer rounded-lg border border-border bg-appBg p-2.5 shadow-[0_1px_2px_#0000000a] transition-shadow duration-150 hover:shadow-[0_4px_12px_-4px_#00000029]">
                      <div className="flex items-start gap-2">
                        <input type="checkbox" className="crm-check mt-0.5 shrink-0" checked={t.done} onClick={e => e.stopPropagation()} onChange={() => act(t, 'done')} aria-label={t.title} />
                        <button type="button" onClick={e => { e.stopPropagation(); setDetailId(t.id); }} aria-label={`Open ${t.title}`}
                          className={`min-w-0 flex-1 text-left text-[13px] font-medium leading-5 outline-none ${t.done ? 'text-textMuted line-through' : 'text-textPrimary'}`}>{t.title}</button>
                        <TaskMenu task={t} side={i > 0 && i >= Math.floor(g.board.length / 2) ? 'top' : 'bottom'} onAction={a => act(t, a)} />
                      </div>
                      <div className="mt-1.5 truncate pl-6 text-caption text-textMuted">{t.sub}</div>
                      <div className="mt-2 flex items-center justify-between gap-2 pl-6">
                        <span className={`truncate text-caption ${t.done ? 'text-textMuted' : DUE_CLS[t.dueTone]}`}>{t.due}</span>
                        <PriorityPill priority={t.priority} />
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border pt-2">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <PersonAvatar name={t.owner} size={18} />
                          <span className="truncate text-caption text-textSecondary">{t.owner}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-0.5">
                          <button type="button" onClick={e => { e.stopPropagation(); act(t, 'move'); }}
                            className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-caption text-textSecondary hover:bg-panelBg hover:text-textPrimary" title={`Move to ${GROUP_ORDER[(GROUP_ORDER.indexOf(t.done ? 'Done' : t.group) + 1) % GROUP_ORDER.length]}`}>
                            Move <ArrowRight className="size-3" />
                          </button>
                          <button type="button" aria-label={t.done ? `Reopen ${t.title}` : `Complete ${t.title}`} onClick={e => { e.stopPropagation(); act(t, 'done'); }}
                            className={`flex h-6 items-center gap-1 rounded-md px-1.5 text-caption ${t.done ? 'text-textSecondary hover:bg-panelBg hover:text-textPrimary' : 'bg-brand text-brandFg hover:opacity-90'}`}>
                            <Check className="size-3" />{t.done ? 'Reopen' : 'Done'}
                          </button>
                        </span>
                      </div>
                    </div>
                  ))}
                  {g.board.length === 0 && (
                    <div className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-caption text-textMuted">No tasks</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 2 · table */}
        {view === 2 && (
          <div className="nice-scroll min-h-0 flex-1 overflow-auto bg-appBg">
            <table className="w-full table-fixed border-collapse text-label">
              <thead className="sticky top-0 z-10 bg-appBg">
                <tr className="text-caption font-normal text-textMuted">
                  <th className="w-10 border-b border-r border-border px-3" aria-label="Done" />
                  {visibleCols.map((c, i) => (
                    <th key={c} className={`${pad} ${i === 0 ? 'w-[26%]' : c === 'Linked' ? 'w-[28%]' : c === 'Due' ? 'w-[13%]' : c === 'Priority' ? 'w-[11%]' : 'w-[18%]'} border-b border-r border-border py-2.5 text-left font-normal last:border-r-0`}>{c}</th>
                  ))}
                  <th className="w-10 border-b border-border" />
                </tr>
              </thead>
              <tbody>
                {groups.map(g => (
                  <React.Fragment key={g.name}>
                    {!config.sortCol && g.items.length > 0 && (
                      <tr className="bg-sidebarBg/70">
                        <td colSpan={visibleCols.length + 2} className="px-4 py-1.5 text-caption font-medium">
                          <span className={GROUP_TONE[g.name]}>{g.name}</span> <span className="font-normal text-textMuted">{g.items.length}</span>
                        </td>
                      </tr>
                    )}
                    {g.items.map((t, i) => (
                      <tr key={t.id} tabIndex={0} style={{ height: rowH }} onClick={() => setDetailId(t.id)} onKeyDown={e => { if (e.key === 'Enter') setDetailId(t.id); }}
                        className="cursor-pointer outline-none transition-colors duration-150 hover:bg-panelBg/60 focus-visible:bg-panelBg/60">
                        <td className="border-b border-r border-border px-3" onClick={e => e.stopPropagation()}>
                          <input type="checkbox" className="crm-check" checked={t.done} onChange={() => act(t, 'done')} aria-label={t.title} />
                        </td>
                        {visibleCols.map((c, ci) => (
                          <td key={c} className={`${pad} ${ci === 0 ? 'overflow-hidden text-ellipsis whitespace-nowrap' : ''} border-b border-r border-border last:border-r-0`}>
                            {c === 'Title' && <span className={`block truncate font-medium ${t.done ? 'text-textMuted line-through' : 'text-textPrimary'}`}>{t.title}</span>}
                            {c === 'Linked' && <span className="block truncate text-textMuted">{t.sub}</span>}
                            {c === 'Due' && <span className={t.done ? 'text-textMuted' : DUE_CLS[t.dueTone]}>{t.due}</span>}
                            {c === 'Priority' && <PriorityPill priority={t.priority} />}
                            {c === 'Owner' && (
                              <span className="flex min-w-0 items-center gap-2">
                                <PersonAvatar name={t.owner} size={20} />
                                <span className="truncate text-textSecondary">{t.owner}</span>
                              </span>
                            )}
                          </td>
                        ))}
                        <td className="border-b border-border px-2" onClick={e => e.stopPropagation()}>
                          <TaskMenu task={t} side={i >= 3 && i >= g.items.length - 3 ? 'top' : 'bottom'} onAction={a => act(t, a)} />
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
            {shown === 0 && <div className="py-16 text-center text-label text-textMuted">{q ? `No tasks match “${q}”` : 'No tasks here'}</div>}
          </div>
        )}
      </div>

      {/* task detail drawer */}
      <SlideDrawer
        open={detail !== null}
        onClose={() => setDetailId(null)}
        title="Task"
        icon={<SquareCheck className="size-4" />}
        widthClass="w-[420px]"
        footer={
          <>
            <button type="button" onClick={() => detail && act(detail, 'delete')} className="inline-flex h-control items-center gap-1.5 rounded-md px-2 text-label text-destructive hover:bg-[#fef3f2] dark:hover:bg-red-500/10">
              <Trash2 className="size-4" /> Delete task
            </button>
            <div className="flex-1" />
            <button type="button" onClick={() => setDetailId(null)} className="inline-flex h-control items-center rounded-md bg-brand px-3.5 text-label font-medium text-brandFg hover:opacity-90">Done</button>
          </>
        }
      >
        {detail && <TaskDetailBody key={detail.id} task={detail} onPatch={p => patch(detail.id, p)} onAction={a => act(detail, a)} />}
      </SlideDrawer>

      <ManageViewDrawer
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        layouts={['Cards', 'Board', 'Table']}
        activeLayout={view}
        onSelectLayout={setView}
        columns={TASK_COLUMNS}
        config={config}
        onChange={setConfig}
        hasStats={false}
        filterSummary={ownerFilter === 1 ? 'Mine' : q ? `“${q}”` : 'Everyone'}
        onOpenFilter={() => document.querySelector<HTMLInputElement>('header input[data-page-search="true"]')?.focus()}
        onExport={exportCsv}
        onCopyLink={() => ui.toast('View link copied')}
      />
    </>
  );
}

/* ---------------- Meetings ---------------- */
const HOUR_PX = 64;
const DAY_START = 8;                                   // the week grid starts at 8 AM
const HOURS = ['8 AM', '9 AM', '10 AM', '11 AM', '12 PM', '1 PM', '2 PM', '3 PM', '4 PM', '5 PM', '6 PM'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const BASE_WEEK = new Date(2026, 9, 26);               // Mon Oct 26 – Sun Nov 1, 2026 (weekOffset 0)
const TODAY = new Date(2026, 9, 27);                   // “today” in the sample data: Tue Oct 27, 11 AM
const NOW_HOUR = 11;
const DAY_MS = 86400000;

const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
/** Monday of the week `d` falls in. */
const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromIso = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const weekOffsetOf = (d: Date) => Math.round((mondayOf(d).getTime() - BASE_WEEK.getTime()) / (7 * DAY_MS));
const monthOffsetOf = (d: Date) => (d.getFullYear() - BASE_WEEK.getFullYear()) * 12 + (d.getMonth() - BASE_WEEK.getMonth());
const fmtTime = (h: number) => {
  const total = Math.round(h * 60) % 1440;
  const hr = Math.floor(total / 60);
  return `${hr % 12 || 12}:${String(total % 60).padStart(2, '0')} ${hr >= 12 ? 'PM' : 'AM'}`;
};
const timeRange = (m: { start: number; dur: number }) => `${fmtTime(m.start)} – ${fmtTime(m.start + m.dur)}`;
const longDate = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const shortDate = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
/** 42 cells (6 weeks) starting on the Monday on or before the 1st. */
const monthCells = (year: number, month: number) => {
  const first = mondayOf(new Date(year, month, 1));
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
};

/* The captured event titles are truncated; these are the full names used in the detail drawer and Up next. */
const FULL_TITLE: Record<string, string> = {
  'Implementation…': 'Implementation sync',
  'Onboarding …': 'Onboarding kickoff',
  'Contract ext…': 'Contract extension meeting',
  'Expansion pl…': 'Expansion planning',
  'Security revi…': 'Security review',
  'Quarterly bu…': 'Quarterly business review',
  'Support esc…': 'Support escalation',
  'Pricing disc…': 'Pricing discussion',
};
interface MeetingNote { id: string; text: string; by: string; when: string }
interface MeetingItem {
  id: string; title: string; date: string; start: number; dur: number; company?: string;
  assistant: AgentId | '';                 // '' = no AI assistant on the call
  color: string; link: string; attendees: string[];
  summarize: boolean; capture: boolean; assist: boolean; notes: MeetingNote[]; agenda: string;
}
const ZOOM_LINK = 'https://zoom.us/j/8000807738';
const AGENT_COLOR: Record<AgentId, string> = { rune: '#1baf7a', aether: '#2a78d6', syntax: '#1baf7a', theo: '#2a78d6', clara: '#8b5cf6' };
const VIDEO_PROVIDERS: { id: 'Zoom' | 'Google Meet' | 'Teams'; label: string; link: string }[] = [
  { id: 'Zoom', label: 'Zoom', link: ZOOM_LINK },
  { id: 'Google Meet', label: 'Google Meet', link: 'https://meet.google.com/locally-inc' },
  { id: 'Teams', label: 'Teams', link: 'https://teams.microsoft.com/l/meetup-join/locally' },
];
const QUICK_TITLES = ['Contract extension meeting', 'Quarterly business review', 'Renewal check-in', 'Product demo', 'Onboarding kickoff'];
const START_HOURS = [9, 10, 11, 12, 13, 14, 15, 16];
const DURATIONS = [{ h: 0.5, label: '30 min' }, { h: 0.75, label: '45 min' }, { h: 1, label: '60 min' }];
const TEAM = ['Jane Moore', 'Veronica Han', 'John Harry', 'Lily Sinh Katty'];
const CHIP = 'inline-flex h-7 items-center rounded-full border px-3 text-caption transition-colors duration-150';

function makeMeeting(title: string, date: string, start: number, dur: number, company: string | undefined, assistant: AgentId): MeetingItem {
  const founder = company ? CUSTOMERS.find(c => c.name === company)?.founder : undefined;
  const teammate = founder === 'Veronica Han' ? 'John Harry' : 'Veronica Han';   // the customer’s founder may share a name
  return {
    id: `m-${date}-${start}`, title, date, start, dur, company, assistant, color: AGENT_COLOR[assistant], link: ZOOM_LINK,
    attendees: founder ? [teammate, founder] : ['Veronica Han', 'John Harry'],
    summarize: true, capture: true, assist: false, notes: [], agenda: 'Usage trends, goals for next quarter and open support tickets.',
  };
}
/** Meetings in the weeks around the current one so paging the calendar shows real events. */
const NEARBY_MEETINGS: MeetingItem[] = [
  makeMeeting('Quarterly business review', '2026-10-15', 10, 1, 'Vistula Software', 'theo'),
  makeMeeting('Onboarding kickoff', '2026-10-19', 9.5, 0.75, 'InnovaTech Corp', 'aether'),
  makeMeeting('Renewal check-in', '2026-10-21', 11, 0.5, 'Cortex Technologies', 'clara'),
  makeMeeting('Pricing discussion', '2026-10-22', 15.5, 0.75, 'Harbor Logistics', 'theo'),
  makeMeeting('Contract extension meeting', '2026-11-03', 9, 1, 'NexGen Solutions', 'rune'),
  makeMeeting('Onboarding kickoff', '2026-11-04', 10, 1, 'InnovaTech Corp', 'aether'),
  makeMeeting('Security review', '2026-11-05', 13, 1, 'Dynamo Systems', 'rune'),
  makeMeeting('Product demo', '2026-11-06', 16, 0.75, 'ByteWave Technologies', 'rune'),
];

function seedMeetings(): MeetingItem[] {
  const current = MEETINGS.map((m, i): MeetingItem => {
    const title = FULL_TITLE[m.title] ?? m.title;
    // Up next knows the customer for a few events the grid captured without one.
    const company = m.company ?? UP_NEXT.find(u => u.title === title)?.company;
    return { ...makeMeeting(title, isoDate(addDays(BASE_WEEK, m.day)), m.start, m.dur, company, m.agent), id: `m${i}`, color: m.color };
  });
  return [...current, ...NEARBY_MEETINGS];
}

const isPast = (m: MeetingItem) => m.date < isoDate(TODAY) || (m.date === isoDate(TODAY) && m.start + m.dur <= NOW_HOUR);
const byTime = (a: MeetingItem, b: MeetingItem) => a.date.localeCompare(b.date) || a.start - b.start;

function MeetingDetailBody({ meeting, onPatch }: { meeting: MeetingItem; onPatch: (p: Partial<MeetingItem>) => void }) {
  const ui = useAppUI();
  const [noteDraft, setNoteDraft] = useState<string | null>(null);   // null = composer closed
  const [addingPeople, setAddingPeople] = useState(false);
  const date = fromIso(meeting.date);
  const customer = meeting.company ? CUSTOMERS.find(c => c.name === meeting.company) : undefined;
  const duration = meeting.dur >= 1 ? `${meeting.dur} hour${meeting.dur > 1 ? 's' : ''}` : `${Math.round(meeting.dur * 60)} minutes`;
  const provider = VIDEO_PROVIDERS.find(v => v.link === meeting.link)?.label ?? 'Video call';
  const others = TEAM.filter(t => !meeting.attendees.includes(t));
  const toggleAttendee = (name: string, on: boolean) =>
    onPatch({ attendees: on ? [...meeting.attendees, name] : meeting.attendees.filter(a => a !== name) });
  const saveNote = () => {
    const text = (noteDraft ?? '').trim();
    if (!text) return;
    onPatch({ notes: [...meeting.notes, { id: `n-${Date.now().toString(36)}`, text, by: 'Jane Moore', when: 'Just now' }] });
    setNoteDraft(null);
    ui.toast('Note added');
  };

  return (
    <div className="p-5">
      <div className="flex items-start gap-3">
        <span className="mt-[7px] size-2.5 shrink-0 rounded-full" style={{ background: meeting.color }} />
        <div className="min-w-0 flex-1">
          <input value={meeting.title} onChange={e => onPatch({ title: e.target.value })} aria-label="Meeting title"
            className="w-full border-none bg-transparent p-0 text-title font-medium leading-6 text-textPrimary outline-none" />
          <div className="mt-1 flex items-center gap-1.5 text-label text-textSecondary">
            <Clock className="size-3.5 shrink-0 text-textMuted" />
            <span className="truncate">{longDate(date)} · {timeRange(meeting)}</span>
          </div>
          <div className="mt-0.5 pl-5 text-caption text-textMuted">{duration} · {provider}</div>
        </div>
      </div>

      {/* video call */}
      <div className="mt-4 flex items-center gap-3 rounded-xl border border-border p-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#2d8cff] text-white"><Video className="size-4" /></span>
        <div className="min-w-0 flex-1">
          <div className="text-label font-medium text-textPrimary">{provider}</div>
          <div className="truncate font-mono text-caption text-textMuted">{meeting.link.replace(/^https?:\/\//, '')}</div>
        </div>
        <button type="button" aria-label="Copy meeting link" title="Copy" onClick={() => copyText(meeting.link).then(ok => ui.toast(ok ? 'Meeting link copied' : 'Copy failed'))} className={ICON_BTN}>
          <Copy className="size-4" />
        </button>
        <button type="button" onClick={() => ui.toast(`Opening ${provider} meeting…`)}
          className="inline-flex h-control shrink-0 items-center gap-1.5 rounded-md bg-brand px-2.5 text-caption font-medium text-brandFg transition-opacity hover:opacity-90">
          <Video className="size-3.5" /> Join
        </button>
      </div>

      {/* customer */}
      <DrawerSection label="Customer">
        {customer ? (
          <div className="flex items-center gap-2.5 rounded-xl border border-border p-3">
            <CompanyMark name={customer.name} size={28} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-label font-medium text-textPrimary">{customer.name}</div>
              <div className="truncate text-caption text-textMuted">{customer.location} · {customer.employees} people</div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border p-3 text-caption text-textMuted">No customer linked to this meeting.</div>
        )}
      </DrawerSection>

      {/* attendees */}
      <DrawerSection
        label={`${meeting.attendees.length} ${meeting.attendees.length === 1 ? 'person' : 'people'}`}
        right={
          <button type="button" onClick={() => setAddingPeople(v => !v)} className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-caption text-textSecondary hover:bg-panelBg hover:text-textPrimary">
            <Plus className="size-3.5" /> {addingPeople ? 'Done' : 'Invite'}
          </button>
        }
      >
        <div className="flex flex-col gap-2.5">
          {meeting.attendees.map((a, ai) => (
            <div key={`${a}-${ai}`} className="flex items-center gap-2.5">
              <PersonAvatar name={a} size={28} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-label font-medium text-textPrimary">{a}</div>
                <div className="truncate text-caption text-textMuted">
                  {customer && a === customer.founder ? `Founder & CEO · ${customer.name}` : a === 'Jane Moore' ? 'Organiser · your team' : 'Your team'}
                </div>
              </div>
              {meeting.attendees.length > 1 && (
                <button type="button" aria-label={`Remove ${a} from the meeting`} title="Remove" onClick={() => onPatch({ attendees: meeting.attendees.filter(x => x !== a) })} className={ICON_BTN}>
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
        {addingPeople && (
          <div className="mt-2 divide-y divide-border rounded-xl border border-border">
            {others.length === 0 && <div className="px-3 py-2 text-caption text-textMuted">Everyone on the team is invited.</div>}
            {others.map(o => (
              <label key={o} className="flex h-9 cursor-pointer items-center gap-2.5 px-3 hover:bg-panelBg">
                <input type="checkbox" className="crm-check" onChange={() => toggleAttendee(o, true)} />
                <span className="truncate text-label text-textPrimary">{o}</span>
              </label>
            ))}
          </div>
        )}
      </DrawerSection>

      {/* AI assistant */}
      <DrawerSection label="AI assistant">
        <div className="rounded-xl border border-border p-3">
          <div className="flex flex-wrap gap-1.5">
            <button type="button" aria-pressed={meeting.assistant === ''} onClick={() => { onPatch({ assistant: '' }); ui.toast('AI assistant turned off'); }}
              className={`${CHIP} ${meeting.assistant === '' ? 'border-transparent bg-brand font-medium text-brandFg' : 'border-border bg-appBg text-textSecondary hover:text-textPrimary'}`}>
              None
            </button>
            {AGENTS.map(a => {
              const selected = meeting.assistant === a.id;
              return (
                <button key={a.id} type="button" aria-pressed={selected} onClick={() => { onPatch({ assistant: a.id }); ui.toast(`${a.name} joins the call`); }}
                  className={`${CHIP} gap-1.5 ${selected ? 'border-transparent bg-brand font-medium text-brandFg' : 'border-border bg-appBg text-textSecondary hover:text-textPrimary'}`}>
                  <Petal agent={a.id} size={14} /> {a.name}
                </button>
              );
            })}
          </div>
          {([
            ['summarize', 'Summarize the call', 'A short recap on the customer’s timeline'],
            ['capture', 'Capture action items', 'Turns next steps into tasks with owners'],
            ['assist', 'Assist live', 'Answers questions with account data during the call'],
          ] as const).map(([key, label, desc]) => (
            <div key={key} className="mt-3 flex items-center justify-between gap-4 first:mt-3">
              <div>
                <div className="text-label font-medium text-textPrimary">{label}</div>
                <div className="text-caption text-textMuted">{desc}</div>
              </div>
              <Switch on={meeting[key]} onToggle={() => { onPatch({ [key]: !meeting[key] } as Partial<MeetingItem>); ui.toast(`${label} ${meeting[key] ? 'off' : 'on'}`); }} label={label} />
            </div>
          ))}
        </div>
      </DrawerSection>

      {/* notes */}
      <DrawerSection
        label="Notes"
        right={
          <button type="button" onClick={() => setNoteDraft('')} disabled={noteDraft !== null}
            className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-caption text-textSecondary hover:bg-panelBg hover:text-textPrimary disabled:pointer-events-none disabled:opacity-40">
            <Plus className="size-3.5" /> Add note
          </button>
        }
      >
        <div className="flex flex-col gap-2.5">
          {meeting.notes.map(n => (
            <div key={n.id} className="group flex items-start gap-2.5 rounded-xl border border-border p-3">
              <div className="min-w-0 flex-1">
                <div className="whitespace-pre-wrap text-label leading-5 text-textPrimary">{n.text}</div>
                <div className="mt-1 text-caption text-textMuted">{n.by} · {n.when}</div>
              </div>
              <button type="button" aria-label="Delete note" onClick={() => onPatch({ notes: meeting.notes.filter(x => x.id !== n.id) })} className={ICON_BTN}>
                <X className="size-3.5" />
              </button>
            </div>
          ))}
          {meeting.notes.length === 0 && noteDraft === null && <div className="text-caption text-textMuted">{meeting.assistant ? `${AGENTS.find(a => a.id === meeting.assistant)?.name} saves its notes here after the call.` : 'Notes you add show up here.'}</div>}
        </div>
        {noteDraft !== null && (
          <div className="mt-2 rounded-xl border border-border p-3">
            <textarea value={noteDraft} autoFocus onChange={e => setNoteDraft(e.target.value)} rows={3} placeholder="What came up on the call?" aria-label="New note"
              onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setNoteDraft(null); } if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); saveNote(); } }}
              className="w-full resize-none bg-transparent text-label leading-5 text-textPrimary outline-none placeholder:text-textMuted" />
            <div className="mt-2 flex justify-end gap-1.5">
              <button type="button" onClick={() => setNoteDraft(null)} className={CHIP}>Cancel</button>
              <button type="button" disabled={!(noteDraft ?? '').trim()} onClick={saveNote} className={`${CHIP} border-transparent bg-brand font-medium text-brandFg disabled:cursor-not-allowed disabled:bg-sendIdle disabled:text-white`}>
                Save note
              </button>
            </div>
          </div>
        )}
      </DrawerSection>

      {/* agenda */}
      <DrawerSection label="Agenda">
        <textarea value={meeting.agenda} onChange={e => onPatch({ agenda: e.target.value })} rows={3} aria-label="Agenda" placeholder="Add an agenda"
          onKeyDown={e => { if (e.key === 'Escape') e.stopPropagation(); }}
          className="w-full resize-y rounded-xl border border-border bg-appBg p-3 text-label leading-5 text-textPrimary outline-none placeholder:text-textMuted focus:border-textMuted/50" />
      </DrawerSection>
    </div>
  );
}

export function MeetingsPage() {
  const ui = useAppUI();
  const [mode, setMode] = useState(0);
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState<Date>(TODAY);
  const [meetings, setMeetings] = useState<MeetingItem[]>(seedMeetings);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // “Schedule a meeting” wizard
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState('');
  const [customer, setCustomer] = useState('');
  const [dayIdx, setDayIdx] = useState(1);
  const [startHour, setStartHour] = useState(10);
  const [duration, setDuration] = useState(0.5);
  const [providerId, setProviderId] = useState<'Zoom' | 'Google Meet' | 'Teams'>('Zoom');
  const [attendees, setAttendees] = useState<string[]>(['Jane Moore', 'Veronica Han']);
  const [agent, setAgent] = useState<AgentId>('rune');
  const [summarize, setSummarize] = useState(true);
  const [capture, setCapture] = useState(true);
  const [assist, setAssist] = useState(false);

  const [upNext, setUpNext] = useState<string[]>(() => {
    const seed = seedMeetings();
    return UP_NEXT.map(u => seed.find(m => m.title === u.title)?.id).filter((id): id is string => Boolean(id));
  });

  const days = Array.from({ length: 7 }, (_, i) => addDays(BASE_WEEK, weekOffset * 7 + i));
  const monthFirst = new Date(BASE_WEEK.getFullYear(), BASE_WEEK.getMonth() + monthOffset, 1);
  const cells = monthCells(monthFirst.getFullYear(), monthFirst.getMonth());
  const monthLabel = `${MONTH_NAMES[monthFirst.getMonth()]} ${monthFirst.getFullYear()}`;
  const weekLabel = days[0].getMonth() === days[6].getMonth()
    ? `${MONTH_NAMES[days[0].getMonth()]} ${days[0].getDate()} – ${days[6].getDate()}, ${days[6].getFullYear()}`
    : `${MONTH_NAMES[days[0].getMonth()]} ${days[0].getDate()} – ${MONTH_NAMES[days[6].getMonth()]} ${days[6].getDate()}, ${days[6].getFullYear()}`;
  const onDay = (d: Date) => meetings.filter(m => m.date === isoDate(d)).sort((a, b) => a.start - b.start);
  const upcoming = upNext.flatMap(id => {
    const m = meetings.find(x => x.id === id);
    return m && !isPast(m) ? [m] : [];
  }).sort(byTime);
  const detail = meetings.find(m => m.id === detailId) ?? null;
  const patchMeeting = (p: Partial<MeetingItem>) => detail && setMeetings(prev => prev.map(m => (m.id === detail.id ? { ...m, ...p } : m)));

  const goToday = () => { setWeekOffset(0); setMonthOffset(0); setSelectedDay(TODAY); };
  const shift = (dir: 1 | -1) => {
    if (mode === 1) { setMonthOffset(o => o + dir); return; }
    const next = addDays(selectedDay, dir * 7);
    setWeekOffset(weekOffsetOf(next));
    setSelectedDay(next);
    setMonthOffset(monthOffsetOf(next));
  };
  /** Picking a day anywhere (mini calendar, month grid) selects it and jumps the week view to it. */
  const pickDay = (d: Date) => {
    setSelectedDay(d);
    setWeekOffset(weekOffsetOf(d));
    if (monthOffsetOf(d) !== monthOffset) setMonthOffset(monthOffsetOf(d));
    if (mode === 1) setMode(0);
  };
  const openWizard = () => {
    setTitle(''); setCustomer(''); setStartHour(10); setDuration(0.5); setProviderId('Zoom');
    setAttendees(['Jane Moore', 'Veronica Han']); setAgent('rune'); setSummarize(true); setCapture(true); setAssist(false);
    setDayIdx(Math.min(4, (selectedDay.getDay() + 6) % 7));
    setStep(1);
    setWizardOpen(true);
  };
  const wizardDays = days.slice(0, 5);
  const previewDate = wizardDays[dayIdx] ?? days[dayIdx];
  const provider = VIDEO_PROVIDERS.find(v => v.id === providerId) ?? VIDEO_PROVIDERS[0];

  const schedule = () => {
    const item: MeetingItem = {
      id: `m-${Date.now().toString(36)}`,
      title: title.trim() || 'Untitled meeting',
      date: isoDate(previewDate),
      start: startHour,
      dur: duration,
      company: customer || undefined,
      assistant: agent,
      color: AGENT_COLOR[agent],
      link: provider.link,
      attendees,
      summarize,
      capture,
      assist,
      notes: [],
      agenda: '',
    };
    setMeetings(prev => [...prev, item]);
    setUpNext(prev => [...prev, item.id]);
    setDetailId(item.id);
    setWizardOpen(false);
    ui.toast(`Scheduled “${item.title}” · ${shortDate(previewDate)} · ${fmtTime(item.start)}`);
  };

  const arrowBtn = 'flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-textPrimary';
  const miniCell = 'relative flex h-8 flex-col items-center justify-center';
  const todayIso = isoDate(TODAY);
  const selectedIso = isoDate(selectedDay);

  const wizardStep = (heading: string, sub: string, body: React.ReactNode) => (
    <div>
      <h2 className="text-heading font-medium text-textPrimary">{heading}</h2>
      <p className="mt-1 text-caption text-textMuted">{sub}</p>
      <div className="mt-6">{body}</div>
    </div>
  );
  const optionChip = (selected: boolean) => `${CHIP} ${selected ? 'border-transparent bg-brand font-medium text-brandFg' : 'border-border bg-appBg text-textPrimary hover:bg-panelBg'}`;

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col" style={PAGE_IN}>
        <PageHeader
          icon={<Video className="size-4 text-textMuted" />}
          title={<span className="font-medium">Meetings</span>}
        />
        <div className="flex h-tabbar shrink-0 items-center gap-1 border-b border-border px-3">
          <BorderBtn onClick={goToday}>Today</BorderBtn>
          <button type="button" onClick={() => shift(-1)} className={arrowBtn} aria-label={mode === 0 ? 'Previous week' : 'Previous month'}><ChevronLeft className="size-4" /></button>
          <button type="button" onClick={() => shift(1)} className={arrowBtn} aria-label={mode === 0 ? 'Next week' : 'Next month'}><ChevronRight className="size-4" /></button>
          <span className="ml-1 text-body font-medium text-textPrimary">{mode === 0 ? weekLabel : monthLabel}</span>
          <div className="flex-1" />
          <Segmented options={['Week', 'Month']} active={mode} onChange={setMode} />
          <PrimaryBtn onClick={openWizard}><Plus className="size-3.5" /> New meeting</PrimaryBtn>
        </div>
        <div className="flex min-h-0 flex-1">
          <div className="flex min-w-0 flex-1 flex-col">
            {mode === 0 ? (
              <div className="nice-scroll min-h-0 flex-1 overflow-y-auto">
                <div className="flex border-b border-border">
                  <div className="w-12 shrink-0" />
                  {days.map((d, di) => {
                    const today = sameDay(d, TODAY);
                    const selected = di === weekOffsetOf(selectedDay) - weekOffset;
                    return (
                      <div key={di} className="flex h-11 flex-1 items-center justify-center gap-1.5 border-l border-border">
                        <span className={`text-caption ${today ? 'text-destructive' : selected ? 'font-medium text-textPrimary' : 'text-textMuted'}`}>{WEEKDAYS[di]}</span>
                        {today ? (
                          <span className="flex size-6 items-center justify-center rounded-full bg-destructive text-[13px] font-medium leading-none text-white">{d.getDate()}</span>
                        ) : (
                          <span className={`flex size-6 items-center justify-center rounded-full text-label tabular-nums text-textPrimary ${selected ? 'bg-panelBg font-medium' : ''}`}>{d.getDate()}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="flex">
                  <div className="w-12 shrink-0">
                    {HOURS.map((h, i) => (
                      <div key={h} className="relative" style={{ height: HOUR_PX }}>
                        <span className="absolute right-2 text-[11px] leading-4 text-textMuted" style={{ top: i === 0 ? 6 : -7 }}>{h}</span>
                      </div>
                    ))}
                  </div>
                  {days.map((d, di) => {
                    const today = sameDay(d, TODAY);
                    return (
                      <div key={di} className="relative flex-1 border-l border-border">
                        {HOURS.map(h => <div key={h} className="border-t border-border first:border-t-0" style={{ height: HOUR_PX }} />)}
                        {onDay(d).map(m => (
                          <button key={m.id} type="button" onClick={() => setDetailId(m.id)} aria-label={`${m.title}, ${timeRange(m)}`}
                            className="absolute left-1 right-1 z-10 overflow-hidden rounded-lg border-l-[3px] p-1.5 text-left transition-shadow duration-150 hover:shadow-[0_4px_12px_-4px_#00000040]"
                            style={{ top: (m.start - DAY_START) * HOUR_PX, height: m.dur * HOUR_PX, backgroundColor: `${m.color}14`, borderLeftColor: m.color }}>
                            {m.assistant && <Petal agent={m.assistant} size={12} className="absolute right-1.5 top-1.5" />}
                            <div className="truncate pr-4 text-[12px] font-medium leading-4 text-textPrimary">{m.title}</div>
                            <div className="truncate text-[11px] leading-4 text-textMuted">{timeRange(m)}</div>
                            {m.company && (
                              <div className="mt-0.5 flex items-center gap-1 text-[11px] leading-4 text-textMuted">
                                <CompanyMark name={m.company} size={12} />
                                <span className="truncate">{m.company}</span>
                              </div>
                            )}
                          </button>
                        ))}
                        {today && (
                          <div className="pointer-events-none absolute left-0 right-0 z-20 h-px bg-[#e7000b]" style={{ top: (NOW_HOUR - DAY_START) * HOUR_PX }}>
                            <span className="absolute left-0 top-1/2 size-2 -translate-y-1/2 rounded-full bg-[#e7000b]" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="nice-scroll grid min-h-0 flex-1 grid-cols-7 grid-rows-[auto_repeat(6,minmax(0,1fr))] overflow-auto border-b border-t border-border">
                {WEEKDAYS.map(w => <div key={w} className="flex h-8 items-center justify-center border-b border-r border-border text-tiny text-textMuted last:border-r-0">{w}</div>)}
                {cells.map((c, i) => {
                  const today = sameDay(c, TODAY);
                  const inMonth = c.getMonth() === monthFirst.getMonth();
                  const events = onDay(c);
                  return (
                    <div key={isoDate(c)} className={`flex min-h-[88px] flex-col border-b border-r border-border p-1.5 last:border-b-0 [&:nth-child(7n)]:border-r-0 ${inMonth ? '' : 'bg-sidebarBg/50'}`}>
                      <button type="button" onClick={() => pickDay(c)} aria-label={`Go to ${longDate(c)}`} className="flex w-fit items-center">
                        <span className={`flex size-6 items-center justify-center rounded-full text-caption tabular-nums ${today ? 'bg-brand font-medium text-brandFg' : isoDate(c) === selectedIso ? 'bg-panelBg font-medium text-textPrimary' : inMonth ? 'text-textPrimary' : 'text-textMuted'}`}>{c.getDate()}</span>
                      </button>
                      <div className="mt-1 flex min-h-0 flex-col gap-1">
                        {events.slice(0, 3).map(m => (
                          <button key={m.id} type="button" onClick={() => setDetailId(m.id)} title={`${m.title} · ${timeRange(m)}`}
                            className="truncate rounded border-l-2 px-1 text-left text-[11px] leading-4 text-textPrimary transition-[filter] duration-150 hover:brightness-95 dark:hover:brightness-125"
                            style={{ backgroundColor: `${m.color}1f`, borderLeftColor: m.color }}>
                            {fmtTime(m.start)} {m.title}
                          </button>
                        ))}
                        {events.length > 3 && <div className="px-1 text-[11px] leading-4 text-textMuted">+{events.length - 3} more</div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* mini calendar + up next */}
          <aside className="nice-scroll w-[260px] shrink-0 overflow-y-auto border-l border-border p-4">
            <div className="flex items-center justify-between">
              <span className="text-label font-medium text-textPrimary">{monthLabel}</span>
              <span className="flex items-center gap-0.5 text-textMuted">
                <button type="button" onClick={() => setMonthOffset(o => o - 1)} className="flex size-6 items-center justify-center rounded-md hover:bg-panelBg hover:text-textPrimary" aria-label="Previous month"><ChevronLeft className="size-3.5" /></button>
                <button type="button" onClick={() => setMonthOffset(o => o + 1)} className="flex size-6 items-center justify-center rounded-md hover:bg-panelBg hover:text-textPrimary" aria-label="Next month"><ChevronRight className="size-3.5" /></button>
              </span>
            </div>
            <div className="mt-2 grid grid-cols-7">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((w, i) => <div key={i} className="flex h-6 items-center justify-center text-[11px] text-textMuted">{w}</div>)}
              {cells.map(c => {
                const iso = isoDate(c);
                const today = iso === todayIso;
                const selected = iso === selectedIso;
                return (
                  <button key={iso} type="button" onClick={() => pickDay(c)} aria-label={longDate(c)} aria-pressed={selected} className={miniCell}>
                    {today ? (
                      <span className="flex size-6 items-center justify-center rounded-full bg-brand text-[11px] font-medium leading-none text-brandFg">{c.getDate()}</span>
                    ) : (
                      <span className={`text-[11px] leading-4 tabular-nums ${selected ? 'flex size-6 items-center justify-center rounded-full bg-panelBg font-medium text-textPrimary' : c.getMonth() === monthFirst.getMonth() ? 'text-textPrimary' : 'text-textMuted'}`}>{c.getDate()}</span>
                    )}
                    {onDay(c).length > 0 && <span className={`absolute bottom-[3px] size-[3px] rounded-full ${today ? 'bg-textMuted' : 'bg-textSecondary'}`} />}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 text-caption text-textMuted">Up next</div>
            <div className="mt-2 flex flex-col gap-2">
              {upcoming.length === 0 && <div className="text-caption text-textMuted">Nothing coming up.</div>}
              {upcoming.map(m => (
                <button key={m.id} type="button" onClick={() => setDetailId(m.id)}
                  className="flex gap-2.5 rounded-panel border border-border bg-appBg p-3 text-left transition-colors duration-150 hover:border-textMuted/40">
                  <span className="w-[3px] shrink-0 rounded-full" style={{ background: m.color }} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-label font-medium text-textPrimary">{m.title}</div>
                    <div className="mt-0.5 truncate text-caption tabular-nums text-textMuted">{m.date === todayIso ? `Today · ${fmtTime(m.start)}` : `${shortDate(fromIso(m.date))} · ${fmtTime(m.start)}`}</div>
                    <div className="mt-1.5 flex items-center gap-1.5 text-caption text-textSecondary">
                      {m.company && <><CompanyMark name={m.company} size={12} /><span className="min-w-0 flex-1 truncate">{m.company}</span></>}
                      {m.assistant && <Petal agent={m.assistant} size={14} className="ml-auto shrink-0" />}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </aside>
        </div>
      </div>

      {/* meeting detail drawer */}
      <SlideDrawer
        open={detail !== null}
        onClose={() => setDetailId(null)}
        title="Meeting"
        icon={<Video className="size-4" />}
        widthClass="w-[420px]"
        footer={
          <>
            <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex h-control items-center gap-1.5 rounded-md px-2 text-label text-destructive hover:bg-[#fef3f2] dark:hover:bg-red-500/10">
              <Trash2 className="size-4" /> Delete
            </button>
            <div className="flex-1" />
            <button type="button" onClick={() => setDetailId(null)} className="inline-flex h-control items-center rounded-md bg-brand px-3.5 text-label font-medium text-brandFg hover:opacity-90">Done</button>
          </>
        }
      >
        {detail && <MeetingDetailBody key={detail.id} meeting={detail} onPatch={patchMeeting} />}
      </SlideDrawer>
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete this meeting?"
        description={`“${detail?.title ?? ''}” is removed from the calendar and attendees get a cancellation.`}
        confirmLabel="Delete meeting"
        destructive
        onConfirm={() => {
          if (!detail) return;
          const id = detail.id;
          setMeetings(prev => prev.filter(m => m.id !== id));
          setUpNext(prev => prev.filter(x => x !== id));
          setDetailId(null);
          ui.toast('Meeting deleted');
        }}
      />

      {/* schedule a meeting wizard */}
      <WizardModal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        step={step}
        totalSteps={4}
        onBack={() => setStep(s => s - 1)}
        onContinue={() => (step < 4 ? setStep(s => s + 1) : schedule())}
        continueDisabled={step === 1 && !title.trim()}
        continueLabel={step === 4 ? 'Schedule meeting' : step === 1 && !title.trim() ? 'Add a title to continue' : 'Continue'}
        glow="radial-gradient(55% 45% at 0% 0%, rgba(27, 175, 122, 0.3), transparent 70%)"
        preview={
          <div className="flex w-[340px] max-w-full flex-col items-center">
            <div className="flex w-full items-center gap-4 rounded-2xl border border-border bg-white/90 p-4 shadow-[0_16px_40px_-16px_#00000040] dark:bg-[#171717]/90">
              <div className="w-[76px] shrink-0 overflow-hidden rounded-2xl border border-border bg-white shadow-sm dark:bg-[#0a0a0a]">
                <div className="bg-[#e7000b] py-1.5 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-white">{MONTH_SHORT[previewDate.getMonth()]}</div>
                <div className="py-2.5 text-center text-[34px] font-medium leading-none tabular-nums text-textPrimary">{previewDate.getDate()}</div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-caption text-textMuted">Invitation</div>
                <div className="mt-0.5 truncate text-label font-semibold text-textPrimary">{title.trim() || 'Untitled meeting'}</div>
                <div className="mt-0.5 truncate text-caption tabular-nums text-textMuted">{shortDate(previewDate)} · {fmtTime(startHour)} – {fmtTime(startHour + duration)}</div>
              </div>
            </div>
            <div className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-border bg-white/90 p-3.5 shadow-[0_16px_40px_-16px_#00000040] dark:bg-[#171717]/90">
              {customer ? <CompanyMark name={customer} size={36} /> : <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-dashed border-border" />}
              <div className="min-w-0 flex-1">
                <div className="text-caption text-textMuted">With</div>
                <div className="truncate text-label font-semibold text-textPrimary">{customer || 'Choose a customer'}</div>
              </div>
              {agent && <Petal agent={agent} size={18} />}
            </div>
          </div>
        }
      >
        {step === 1 && wizardStep('Schedule a meeting', 'What it’s about and which customer it’s with.', (
          <>
            <label className="block">
              <span className={FIELD}>Title</span>
              <input autoFocus value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Contract extension meeting" className={FIELD_CONTROL} />
            </label>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {QUICK_TITLES.map(t => (
                <button key={t} type="button" onClick={() => setTitle(t)} aria-pressed={title === t} className={optionChip(title === t)}>{t}</button>
              ))}
            </div>
            <label className="mt-6 block">
              <span className={FIELD}>Customer</span>
              <NativeSelect ariaLabel="Customer" className="mt-1.5 w-full" value={customer || 'Choose a customer'} onChange={v => setCustomer(v === 'Choose a customer' ? '' : v)} options={['Choose a customer', ...CUSTOMER_NAMES]} />
            </label>
          </>
        ))}
        {step === 2 && wizardStep('Date & time', 'Picked from the week you’re looking at.', (
          <>
            <div className={FIELD}>Day</div>
            <div className="mt-1.5 flex gap-1.5">
              {wizardDays.map((d, i) => (
                <button key={i} type="button" aria-pressed={dayIdx === i} onClick={() => setDayIdx(i)} className={`flex h-10 flex-1 flex-col items-center justify-center rounded-md border transition-colors duration-150 ${dayIdx === i ? 'border-brand bg-brand text-brandFg' : 'border-border bg-appBg text-textPrimary hover:bg-panelBg'}`}>
                  <span className={`text-tiny ${dayIdx === i ? 'text-brandFg/80' : 'text-textMuted'}`}>{WEEKDAYS[i]}</span>
                  <span className="text-label font-medium tabular-nums">{d.getDate()}</span>
                </button>
              ))}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4">
              <div>
                <div className={FIELD}>Start hour</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {START_HOURS.map(h => <button key={h} type="button" aria-pressed={startHour === h} onClick={() => setStartHour(h)} className={optionChip(startHour === h)}>{fmtTime(h)}</button>)}
                </div>
              </div>
              <div>
                <div className={FIELD}>Duration</div>
                <div className="mt-1.5 flex flex-col gap-1.5">
                  {DURATIONS.map(d => <button key={d.h} type="button" aria-pressed={duration === d.h} onClick={() => setDuration(d.h)} className={optionChip(duration === d.h)}>{d.label}</button>)}
                </div>
              </div>
            </div>
          </>
        ))}
        {step === 3 && wizardStep('Attendees & video', 'Where the call happens and who is coming.', (
          <>
            <div className={FIELD}>Video link</div>
            <div className="mt-1.5 flex flex-col gap-1.5">
              {VIDEO_PROVIDERS.map(v => (
                <button key={v.id} type="button" aria-pressed={providerId === v.id} onClick={() => setProviderId(v.id)}
                  className={`flex items-center gap-3 rounded-md border p-3 text-left transition-colors duration-150 ${providerId === v.id ? 'border-brand bg-panelBg/60' : 'border-border hover:border-textMuted/40'}`}>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-panelBg text-textMuted"><Video className="size-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-label font-medium text-textPrimary">{v.label}</span>
                    <span className="block truncate text-caption text-textMuted">{v.link.replace(/^https?:\/\//, '')}</span>
                  </span>
                  {providerId === v.id && <Check className="size-4 shrink-0 text-textPrimary" />}
                </button>
              ))}
            </div>
            <div className="mt-5 flex items-baseline justify-between">
              <span className={FIELD}>Attendees</span>
              <span className="text-caption text-textMuted">{attendees.length} people</span>
            </div>
            <div className="mt-1.5 divide-y divide-border rounded-panel border border-border">
              {TEAM.map(t => {
                const on = attendees.includes(t);
                return (
                  <label key={t} className={`flex h-10 items-center gap-2.5 px-3 ${t === 'Jane Moore' ? 'cursor-default' : 'cursor-pointer hover:bg-panelBg'}`}>
                    <input type="checkbox" className="crm-check" checked={on} disabled={t === 'Jane Moore'} onChange={() => setAttendees(prev => (on ? prev.filter(a => a !== t) : [...prev, t]))} />
                    <PersonAvatar name={t} size={20} />
                    <span className="flex-1 text-label text-textPrimary">{t}</span>
                    {t === 'Jane Moore' && <span className="text-caption text-textMuted">Organiser</span>}
                  </label>
                );
              })}
            </div>
          </>
        ))}
        {step === 4 && wizardStep('AI assistant', 'An agent can sit in on the call and write things up.', (
          <>
            <div className={FIELD}>Choose agent</div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {AGENTS.map(a => (
                <button key={a.id} type="button" aria-pressed={agent === a.id} onClick={() => setAgent(a.id)} className={`${optionChip(agent === a.id)} gap-1.5`}>
                  <Petal agent={a.id} size={14} /> {a.name}
                </button>
              ))}
            </div>
            <div className="mt-5 divide-y divide-border">
              {([
                ['summarize', 'Summarize the call', 'A short recap on the customer’s timeline', setSummarize],
                ['capture', 'Capture action items', 'Turns next steps into tasks with owners', setCapture],
                ['assist', 'Assist live', 'Answers questions with account data during the call', setAssist],
              ] as const).map(([key, label, desc, setter]) => (
                <div key={key} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <div className="text-label font-medium text-textPrimary">{label}</div>
                    <div className="text-caption text-textMuted">{desc}</div>
                  </div>
                  <Switch on={key === 'summarize' ? summarize : key === 'capture' ? capture : assist} onToggle={() => setter(v => !v)} label={label} />
                </div>
              ))}
            </div>
          </>
        ))}
      </WizardModal>
    </>
  );
}

/* ---------------- Whiteboards ---------------- */
type Tool = 'select' | 'hand' | 'text' | 'shape';
type ItemKind = 'sticky' | 'text' | 'shape' | 'card';
interface CanvasItem {
  id: string; kind: ItemKind; x: number; y: number; w: number; h: number; text: string; color: string;
  tone?: 'title' | 'label' | 'body'; size?: number; lines?: string[];
}
interface BoardItem extends Board { id: string; starred: boolean; canvas: CanvasItem[] }
interface BoardHistory { present: CanvasItem[]; past: CanvasItem[][]; future: CanvasItem[][] }
type BoardAction =
  | { type: 'commit'; items: CanvasItem[] }   // new history entry
  | { type: 'live'; items: CanvasItem[] }     // mid-drag update, no history entry
  | { type: 'snapshot'; prev: CanvasItem[] }  // drag finished: remember how it looked before
  | { type: 'undo' }
  | { type: 'redo' };

const MAX_HISTORY = 50;
function historyReducer(state: BoardHistory, action: BoardAction): BoardHistory {
  switch (action.type) {
    case 'commit': return { past: [...state.past.slice(-(MAX_HISTORY - 1)), state.present], present: action.items, future: [] };
    case 'live': return { ...state, present: action.items };
    case 'snapshot': return action.prev === state.present ? state : { past: [...state.past.slice(-(MAX_HISTORY - 1)), action.prev], present: state.present, future: [] };
    case 'undo': {
      const prev = state.past[state.past.length - 1];
      return prev ? { past: state.past.slice(0, -1), present: prev, future: [state.present, ...state.future] } : state;
    }
    case 'redo': {
      const next = state.future[0];
      return next ? { past: [...state.past, state.present], present: next, future: state.future.slice(1) } : state;
    }
    default: return state;
  }
}
const initHistory = (items: CanvasItem[]): BoardHistory => ({ present: items, past: [], future: [] });

const STICKY_COLORS = ['#bcd6f7', '#b9e8c7', '#f7e3a1', '#d9ccf7', '#f5c6c6', '#f7d9b0', '#e3e3e3'];
const NEW_STICKY_COLORS = ['#fef08a', '#bae6fd', '#bbf7d0', '#ddd6fe', '#fbcfe8', '#fed7aa'];
const SHAPE_COLOR = '#bcd6f7';
const TOOL_CRS: Record<Tool, string> = { select: 'cursor-default', hand: 'cursor-grab', text: 'cursor-text', shape: 'cursor-crosshair' };
const TOOL_HINT: Partial<Record<Tool, string>> = { text: 'Click the canvas to add text', shape: 'Click and drag to draw a shape', hand: 'Drag the canvas to pan' };
const CURSOR_KEYFRAMES = `
@keyframes wb-cursor-veronica { 0%,100% { transform: translate(13vw, 24vh); } 18% { transform: translate(33vw, 32vh); } 38% { transform: translate(26vw, 54vh); }
  56% { transform: translate(50vw, 45vh); } 74% { transform: translate(43vw, 69vh); } 88% { transform: translate(59vw, 35vh); } }
@keyframes wb-cursor-john { 0%,100% { transform: translate(45vw, 40vh); } 20% { transform: translate(29vw, 62vh); } 42% { transform: translate(17vw, 47vh); }
  60% { transform: translate(54vw, 29vh); } 80% { transform: translate(37vw, 71vh); } }`;
const WORLD_SIZE = 20000;
const COLLABORATORS = [
  { name: 'Veronica', color: '#8b5cf6', anim: 'wb-cursor-veronica 18s ease-in-out infinite' },
  { name: 'John', color: '#14b8a6', anim: 'wb-cursor-john 22s ease-in-out infinite' },
];
let uidSeq = 0;
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(uidSeq++).toString(36)}`;

const NOTE_TEXTS = [
  'Renewal lands Mar 1', 'Usage up 18% QoQ', 'Champion changing roles', 'Needs SSO before rollout', 'Two admin seats requested',
  'Security review pending', 'Upsell: workflow add-on', 'Training for 12 seats', 'Deck due Friday', 'Budget approved in December',
  'Executive sponsor: Priya', 'Integrate with Zendesk',
];
const SECTION_LABELS = ['Last quarter', 'Results', 'Their feedback', 'Next quarter', 'Commercial', 'Risks'];

/** Turn a board’s thumbnail notes into a full canvas: a title, column labels and the sticky notes themselves. */
function canvasFromBoard(b: Board): CanvasItem[] {
  const items: CanvasItem[] = [];
  const xs = [...new Set(b.notes.map(n => n.x))].sort((a, c) => a - c);
  const ys = [...new Set(b.notes.map(n => n.y))].sort((a, c) => a - c);
  // Notes are laid out 3× larger than the thumbnail; size each sticky to its column / row gap so rows never overlap.
  const gap = (v: number[]) => (v.length > 1 ? Math.min(...v.slice(1).map((n, i) => n - v[i])) : 60);
  const w = Math.max(96, Math.min(168, gap(xs) * 3 - 8));
  const h = Math.max(56, Math.min(120, gap(ys) * 3 - 8));
  items.push({ id: uid('i'), kind: 'text', x: 24, y: -70, w: 900, h: 40, text: b.title, color: '', tone: 'title', size: 26 });
  xs.forEach((x, i) => items.push({ id: uid('i'), kind: 'text', x: x * 3, y: -16, w: 220, h: 24, text: SECTION_LABELS[i % SECTION_LABELS.length], color: '', tone: 'label', size: 15 }));
  b.notes.forEach((n, i) => items.push({ id: uid('i'), kind: 'sticky', x: n.x * 3, y: n.y * 3, w, h, text: NOTE_TEXTS[i % NOTE_TEXTS.length], color: n.c }));
  if (b.notes.length === 0) {
    items.push({ id: uid('i'), kind: 'text', x: 24, y: 40, w: 380, h: 110, color: '', tone: 'body', size: 15, text: 'How to use this board\n1. Add sticky notes from the toolbar below.\n2. Drag them around to group ideas.\n3. Pull customer records from the panel on the right.' });
  }
  return items;
}

interface Template { id: string; name: string; desc: string; cat: 'Sales' | 'Customers and success' | 'Strategy'; columns: string[] }
const TEMPLATE_CATS = ['All', 'Sales', 'Customers and success', 'Strategy'] as const;
const TEMPLATES: Template[] = [
  { id: 'account-plan', name: 'Account plan', desc: 'Goals, people, risks and next steps for one account.', cat: 'Sales', columns: ['Goals', 'People', 'Risks', 'Next steps'] },
  { id: 'mutual-action-plan', name: 'Mutual action plan', desc: 'The steps both sides agree on, from first call to signature.', cat: 'Sales', columns: ['Their steps', 'Our steps', 'Dates', 'Owners'] },
  { id: 'deal-review', name: 'Deal review', desc: 'A clear look at one deal: why they buy, who decides, what blocks it.', cat: 'Sales', columns: ['Why they buy', 'Who decides', 'Blockers', 'Next step'] },
  { id: 'pipeline-review', name: 'Pipeline review', desc: 'Deals by stage for a weekly team review.', cat: 'Sales', columns: ['Commit', 'Best case', 'At risk', 'New this week'] },
  { id: 'territory-plan', name: 'Territory plan', desc: 'Where to focus: segments, top accounts and the plan for each.', cat: 'Sales', columns: ['Segments', 'Top accounts', 'Plan', 'Coverage'] },
  { id: 'discovery-call', name: 'Discovery call', desc: 'What you learned on the first call with a prospect.', cat: 'Sales', columns: ['Situation', 'Problem', 'Impact', 'Questions'] },
  { id: 'battlecard', name: 'Competitive battlecard', desc: 'How you win against the other options a customer is weighing.', cat: 'Sales', columns: ['Us', 'Them', 'Objections', 'Proof points'] },
  { id: 'win-loss', name: 'Win / loss review', desc: 'Why deals closed the way they did, and what to change.', cat: 'Sales', columns: ['Won', 'Lost', 'Reasons', 'Changes'] },
  { id: 'stakeholder-map', name: 'Stakeholder map', desc: 'Who decides, influences and where each person stands.', cat: 'Customers and success', columns: ['Deciders', 'Influencers', 'Supporters', 'Blockers'] },
  { id: 'qbr-prep', name: 'QBR prep', desc: 'Wins, numbers and plans for a quarterly business review.', cat: 'Customers and success', columns: ['Last quarter', 'Results', 'Feedback', 'Next quarter'] },
  { id: 'onboarding-journey', name: 'Onboarding journey', desc: 'Each week from kickoff to go live, and what the customer sees.', cat: 'Customers and success', columns: ['Kickoff', 'Setup', 'Training', 'Go live'] },
  { id: 'renewal-plan', name: 'Renewal plan', desc: 'Everything that has to be true before a renewal call.', cat: 'Customers and success', columns: ['Value shown', 'Open issues', 'Pricing', 'Timeline'] },
  { id: 'escalation', name: 'Escalation war room', desc: 'Who owns what while a customer incident is open.', cat: 'Customers and success', columns: ['Impact', 'Fix', 'Comms', 'Follow-up'] },
  { id: 'health-review', name: 'Health review', desc: 'Score an account on usage, relationships and sentiment.', cat: 'Customers and success', columns: ['Usage', 'Relationships', 'Sentiment', 'Actions'] },
  { id: 'upsell-map', name: 'Upsell map', desc: 'Where an account could grow, and who would sign off.', cat: 'Customers and success', columns: ['Products', 'Value', 'Buyer', 'Timing'] },
  { id: 'success-plan', name: 'Success plan', desc: 'The goals a customer hired you to reach, and how you track them.', cat: 'Customers and success', columns: ['Goals', 'Measures', 'Milestones', 'Review dates'] },
  { id: 'vision', name: 'Vision & goals', desc: 'Where the company is going and what has to be true to get there.', cat: 'Strategy', columns: ['Vision', 'Goals', 'Bets', 'Measures'] },
  { id: 'okr', name: 'OKR planning', desc: 'Objectives, key results and who owns each one.', cat: 'Strategy', columns: ['Objectives', 'Key results', 'Owners', 'Check-ins'] },
  { id: 'swot', name: 'SWOT', desc: 'Strengths, weaknesses, opportunities and threats on one page.', cat: 'Strategy', columns: ['Strengths', 'Weaknesses', 'Opportunities', 'Threats'] },
  { id: 'roadmap', name: 'Product roadmap', desc: 'What ships next, and why it comes first.', cat: 'Strategy', columns: ['Now', 'Next', 'Later', 'Open questions'] },
];

function boardFromTemplate(t: Template): BoardItem {
  const canvas: CanvasItem[] = [{ id: uid('i'), kind: 'text', x: 24, y: -76, w: 960, h: 40, text: t.name, color: '', tone: 'title', size: 26 }];
  t.columns.forEach((col, ci) => {
    const x = 24 + ci * 236;
    canvas.push({ id: uid('i'), kind: 'text', x, y: -16, w: 220, h: 24, text: col, color: '', tone: 'label', size: 15 });
    [0, 1].forEach(r => canvas.push({ id: uid('i'), kind: 'sticky', x, y: 24 + r * 140, w: 208, h: 120, text: '', color: STICKY_COLORS[ci] }));
  });
  const notes = t.columns.flatMap((_, ci) => [0, 1].map(r => ({ x: 24 + ci * 62, y: 18 + r * 36, w: 52, c: STICKY_COLORS[ci] })));
  return { id: uid('b'), title: t.name, company: 'No customer', when: 'Just now', owner: 'Jane Moore', notes, starred: false, canvas };
}

interface Drag {
  kind: 'item' | 'resize' | 'pan' | 'place' | 'draw';
  id?: string;
  sx: number; sy: number;                      // pointer where the gesture started (screen px; world px for “draw”)
  ox: number; oy: number; ow: number; oh: number;  // item box (world px) or pan origin at the start
  wx: number; wy: number;                      // world point where a new item is placed
  moved: boolean; wasSelected: boolean;
  prev: CanvasItem[];
}

function ToolBtn({ active, icon, label, onClick, hint }: { active?: boolean; icon: React.ReactNode; label: string; onClick: () => void; hint?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} aria-label={label} title={hint ?? label}
      className={`flex h-7 items-center gap-1.5 rounded-lg px-2 text-caption transition-colors duration-150 ${active ? 'bg-brand font-medium text-brandFg' : 'text-textSecondary hover:bg-panelBg hover:text-textPrimary'}`}>
      {icon}{label}
    </button>
  );
}

function CollaboratorCursor({ name, color, anim }: { name: string; color: string; anim: string }) {
  return (
    <div className="pointer-events-none absolute left-0 top-0 z-20" style={{ animation: anim }}>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 3l14 8-6.5 1.6L9.4 19z" fill={color} stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
      <span className="ml-3 -mt-1 inline-block rounded-full rounded-tl-sm px-2 py-0.5 text-[11px] font-medium leading-4 text-white shadow-sm" style={{ background: color }}>{name}</span>
    </div>
  );
}

/** “+” on a CRM record: puts a snapshot card of it on the board. */
function CrmAdd({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title="Add to board" className="flex size-6 shrink-0 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary">
      <Plus className="size-3.5" />
    </button>
  );
}

function WhiteboardCanvas({ board, onPatch, onBack }: { board: BoardItem; onPatch: (p: Partial<BoardItem>) => void; onBack: () => void }) {
  const ui = useAppUI();
  const [tool, setTool] = useState<Tool>('select');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 80, y: 112 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [drawing, setDrawing] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [history, dispatch] = useReducer(historyReducer, board.canvas, initHistory);
  const items = history.present;

  const surfaceRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const toWorld = (clientX: number, clientY: number) => {
    const r = surfaceRef.current?.getBoundingClientRect();
    return { x: (clientX - (r?.left ?? 0) - pan.x) / zoom, y: (clientY - (r?.top ?? 0) - pan.y) / zoom };
  };
  const newDrag = (kind: Drag['kind'], e: { clientX: number; clientY: number }): Drag => ({
    kind, sx: e.clientX, sy: e.clientY, ox: 0, oy: 0, ow: 0, oh: 0, wx: 0, wy: 0, moved: false, wasSelected: false, prev: itemsRef.current,
  });

  const startEdit = (it: CanvasItem) => { setDraft(it.text); setEditingId(it.id); setSelectedId(it.id); };
  const finishEdit = () => {
    const it = itemsRef.current.find(x => x.id === editingId);
    if (it && draft !== it.text) {
      // An empty text box is removed rather than left floating on the board.
      const next = it.kind === 'text' && !draft.trim() ? itemsRef.current.filter(x => x.id !== it.id) : itemsRef.current.map(x => (x.id === it.id ? { ...x, text: draft } : x));
      dispatch({ type: 'commit', items: next });
      if (it.kind === 'text' && !draft.trim()) setSelectedId(null);
    }
    setEditingId(null);
  };
  const add = (partial: Omit<CanvasItem, 'id'>) => {
    const item: CanvasItem = { ...partial, id: uid('i') };
    dispatch({ type: 'commit', items: [...itemsRef.current, item] });
    setSelectedId(item.id);
    setDraft('');
    setEditingId(item.kind === 'sticky' || item.kind === 'text' ? item.id : null);
    return item;
  };
  const removeItem = (id: string) => {
    dispatch({ type: 'commit', items: itemsRef.current.filter(x => x.id !== id) });
    setSelectedId(cur => (cur === id ? null : cur));
    setEditingId(cur => (cur === id ? null : cur));
  };
  const duplicate = (it: CanvasItem) => { const { id: _id, ...rest } = it; add({ ...rest, x: it.x + 24, y: it.y + 24 }); };
  const addStickyAtCenter = () => {
    const n = itemsRef.current.filter(i => i.kind === 'sticky').length;
    add({
      kind: 'sticky', x: (size.w / 2 - pan.x) / zoom - 84 + (n % 5) * 22, y: (size.h / 2 - pan.y) / zoom - 62 + (n % 5) * 18,
      w: 168, h: 124, text: '', color: NEW_STICKY_COLORS[n % NEW_STICKY_COLORS.length],
    });
  };
  const setZoomAt = (z: number) => {
    const next = Math.min(2, Math.max(0.5, Math.round(z * 10) / 10));
    if (next === zoom) return;
    const cx = size.w / 2;
    const cy = size.h / 2;
    setPan({ x: cx - ((cx - pan.x) / zoom) * next, y: cy - ((cy - pan.y) / zoom) * next });
    setZoom(next);
  };

  const sel = items.find(i => i.id === selectedId) ?? null;
  const editing = editingId !== null;

  // Keyboard: undo/redo, delete, tool shortcuts. Reads the latest handlers through a ref.
  const actions = {
    undo: () => dispatch({ type: 'undo' }),
    redo: () => dispatch({ type: 'redo' }),
    removeSelected: () => { if (selectedId) removeItem(selectedId); },
    hasSelection: () => selectedId !== null,
    isPlacing: () => tool === 'text' || tool === 'shape',
    deselect: () => { setEditingId(null); setSelectedId(null); },
    setTool,
    addStickyAtCenter,
    cancelTool: () => { setDrawing(null); dragRef.current = null; setTool('select'); },
  };
  const actionsRef = useRef(actions);
  actionsRef.current = actions;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      const a = actionsRef.current;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (typing) return;
        e.preventDefault();
        if (e.shiftKey) a.redo(); else a.undo();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape') { if (a.isPlacing()) a.cancelTool(); else a.deselect(); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && a.hasSelection()) { e.preventDefault(); a.removeSelected(); }
      else if (e.key.toLowerCase() === 'v') a.setTool('select');
      else if (e.key.toLowerCase() === 'h') a.setTool('hand');
      else if (e.key.toLowerCase() === 't') a.setTool('text');
      else if (e.key.toLowerCase() === 's') a.setTool('shape');
      else if (e.key.toLowerCase() === 'n') a.addStickyAtCenter();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const el = surfaceRef.current;
    if (!el) return;
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Keep the board in the page state so reopening it shows the same canvas.
  useEffect(() => {
    if (items !== board.canvas) onPatch({ canvas: items });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  /* ----- pointer gestures ----- */
  const onItemPointerDown = (e: React.PointerEvent, it: CanvasItem) => {
    if (tool !== 'select' || e.button !== 0) return;       // hand / text / shape tools fall through to the surface
    e.stopPropagation();
    if (editingId === it.id) return;                       // keep text selection while typing
    e.currentTarget.setPointerCapture(e.pointerId);
    const d = newDrag('item', e);
    d.id = it.id; d.ox = it.x; d.oy = it.y; d.ow = it.w; d.oh = it.h; d.wasSelected = selectedId === it.id;
    dragRef.current = d;
    setSelectedId(it.id);
    setEditingId(null);
  };
  const onItemPointerMove = (e: React.PointerEvent, it: CanvasItem) => {
    const d = dragRef.current;
    if (!d || d.id !== it.id) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.moved && Math.hypot(dx, dy) < 3) return;
    d.moved = true;
    dispatch({
      type: 'live',
      items: itemsRef.current.map(x => (x.id !== it.id ? x : d.kind === 'item'
        ? { ...x, x: d.ox + dx / zoom, y: d.oy + dy / zoom }
        : { ...x, w: Math.max(72, d.ow + dx / zoom), h: Math.max(48, d.oh + dy / zoom) })),
    });
  };
  const onItemPointerUp = (e: React.PointerEvent, it: CanvasItem) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || d.id !== it.id) return;
    e.stopPropagation();
    if (d.moved) dispatch({ type: 'snapshot', prev: d.prev });
    else if (d.kind === 'item' && d.wasSelected && it.kind !== 'shape') startEdit(it);   // second click on a selected item edits it
  };
  const onSurfacePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.button !== 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setEditingId(null);
    setSelectedId(null);
    const d = newDrag(e.button === 1 ? 'pan' : tool === 'select' || tool === 'hand' ? 'pan' : tool === 'shape' ? 'draw' : 'place', e);
    if (d.kind === 'pan') { d.ox = pan.x; d.oy = pan.y; }
    else { const w = toWorld(e.clientX, e.clientY); d.sx = w.x; d.sy = w.y; d.wx = w.x; d.wy = w.y; }
    dragRef.current = d;
  };
  const onSurfacePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    if (d.kind === 'pan') {
      d.moved = true;
      setPan({ x: d.ox + e.clientX - d.sx, y: d.oy + e.clientY - d.sy });
    } else if (d.kind === 'draw') {
      d.moved = true;
      const w = toWorld(e.clientX, e.clientY);
      setDrawing({ x: Math.min(d.sx, w.x), y: Math.min(d.sy, w.y), w: Math.abs(w.x - d.sx), h: Math.abs(w.y - d.sy) });
    } else if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 4) d.moved = true;
  };
  const onSurfacePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d) return;
    if (d.kind === 'draw') {
      setDrawing(null);
      const w = toWorld(e.clientX, e.clientY);
      const rect = { x: Math.min(d.sx, w.x), y: Math.min(d.sy, w.y), w: Math.abs(w.x - d.sx), h: Math.abs(w.y - d.sy) };
      add({ kind: 'shape', x: rect.x, y: rect.y, w: rect.w >= 24 && d.moved ? rect.w : 200, h: rect.h >= 24 && d.moved ? rect.h : 120, text: '', color: SHAPE_COLOR });
      setTool('select');
    } else if (d.kind === 'place' && !d.moved) {
      add(tool === 'text'
        ? { kind: 'text', x: d.wx, y: d.wy - 14, w: 280, h: 28, text: '', color: '', tone: 'body', size: 18 }
        : { kind: 'sticky', x: d.wx - 84, y: d.wy - 62, w: 168, h: 124, text: '', color: NEW_STICKY_COLORS[itemsRef.current.length % NEW_STICKY_COLORS.length] });
      setTool('select');
    }
  };

  /* ----- From the CRM ----- */
  const customer = board.company !== 'No customer' ? CUSTOMERS.find(c => c.name === board.company) : undefined;
  const contracts = customer ? CONTRACTS.filter(c => c.customer === customer.name) : [];
  const activeContracts = [...contracts].sort((a, b) => (a.status === 'Active' ? -1 : 1) - (b.status === 'Active' ? -1 : 1));
  const contacts = customer ? NETWORK.filter(p => p.company === customer.name) : [];
  const addCard = (text: string, lines: string[]) => add({ kind: 'card', x: 24, y: 430 + (itemsRef.current.length % 4) * 30, w: 240, h: 44 + lines.length * 18, text, lines, color: '' });

  /* ----- minimap ----- */
  const bounds = useMemo(() => {
    if (items.length === 0) return { x: -240, y: -160, w: 2400, h: 1500 };
    const x0 = Math.min(...items.map(i => i.x)) - 80;
    const y0 = Math.min(...items.map(i => i.y)) - 80;
    return { x: x0, y: y0, w: Math.max(...items.map(i => i.x + i.w)) - x0 + 80, h: Math.max(...items.map(i => i.y + i.h)) - y0 + 80 };
  }, [items]);
  const mapScale = Math.min(152 / bounds.w, 96 / bounds.h);
  const mapPt = (x: number, y: number) => ({ left: (x - bounds.x) * mapScale, top: (y - bounds.y) * mapScale });
  const view = mapPt(-pan.x / zoom, -pan.y / zoom);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col bg-appBg" style={PAGE_IN}>
      <style>{CURSOR_KEYFRAMES}</style>
      <header className="flex h-toolbar shrink-0 items-center gap-2 border-b border-border px-3">
        <button type="button" onClick={onBack} aria-label="Back to boards" title="Back to boards" className={ICON_BTN}><X className="size-4" /></button>
        <Presentation className="size-4 shrink-0 text-textMuted" />
        <span className="shrink-0 text-body text-textMuted">Whiteboards</span>
        <span className="text-textMuted">/</span>
        <input value={board.title} onChange={e => onPatch({ title: e.target.value })} aria-label="Board title"
          className="min-w-0 flex-1 border-none bg-transparent px-1 text-body font-medium text-textPrimary outline-none" />
        <button type="button" onClick={() => onPatch({ starred: !board.starred })} aria-label={board.starred ? 'Remove from starred' : 'Star board'} aria-pressed={board.starred} className={ICON_BTN}>
          <Star className={`size-4 ${board.starred ? 'fill-[#f79009] text-[#f79009]' : ''}`} />
        </button>
        {customer && (
          <span className="flex h-6 shrink-0 items-center gap-1.5 rounded-full border border-border px-2 text-caption text-textPrimary" title={customer.name}>
            <CompanyMark name={customer.name} size={14} /> <span className="max-w-[140px] truncate">{customer.name}</span>
          </span>
        )}
        <div className="flex-1" />
        <span className="flex shrink-0 items-center -space-x-1.5" title="Jane Moore, Veronica Han and John Harry are here">
          {['Jane Moore', 'Veronica Han', 'John Harry'].map(n => <PersonAvatar key={n} name={n} size={22} className="rounded-full ring-2 ring-appBg" />)}
        </span>
        <Popover
          align="right"
          panelClassName="w-[268px] p-3"
          trigger={({ toggle }) => <BorderBtn onClick={toggle}><Share2 className="size-3.5" /> Share</BorderBtn>}
        >
          {() => (
            <div>
              <div className="text-caption text-textMuted">Anyone at {ui.activeWorkspace.name} with the link can view this board.</div>
              <div className="mt-2.5 flex items-center gap-1.5">
                <code className="min-w-0 flex-1 truncate rounded-md bg-panelBg px-2 py-1.5 text-caption text-textSecondary">accordee.app/b/{board.id}</code>
                <button type="button" onClick={() => copyText(`https://accordee.app/b/${board.id}`).then(ok => ui.toast(ok ? 'Board link copied' : 'Copy failed'))}
                  className="inline-flex h-control shrink-0 items-center rounded-md bg-brand px-2.5 text-caption font-medium text-brandFg hover:opacity-90">
                  Copy link
                </button>
              </div>
            </div>
          )}
        </Popover>
      </header>

      {/* canvas surface */}
      <div
        ref={surfaceRef}
        className={`relative min-h-0 flex-1 touch-none select-none overflow-hidden ${TOOL_CRS[tool]}`}
        onPointerDown={onSurfacePointerDown}
        onPointerMove={onSurfacePointerMove}
        onPointerUp={onSurfacePointerUp}
        onPointerCancel={onSurfacePointerUp}
        onWheel={e => setPan(p => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }))}
      >
        <div className="dot-grid pointer-events-none absolute inset-0" style={{ backgroundSize: `${16 * zoom}px ${16 * zoom}px`, backgroundPosition: `${pan.x}px ${pan.y}px` }} />
        {/* The world layer needs a real size: it only holds absolutely positioned children, which would otherwise wrap text at zero width. */}
        <div className="absolute left-0 top-0 origin-top-left" style={{ width: WORLD_SIZE, height: WORLD_SIZE, transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
          {items.map(it => {
            const selected = it.id === selectedId;
            const isEditing = it.id === editingId;
            const grab = tool === 'select' && !isEditing;
            const common = {
              onPointerDown: (e: React.PointerEvent) => onItemPointerDown(e, it),
              onPointerMove: (e: React.PointerEvent) => onItemPointerMove(e, it),
              onPointerUp: (e: React.PointerEvent) => onItemPointerUp(e, it),
              onDoubleClick: () => { if (tool === 'select' && it.kind !== 'shape') startEdit(it); },
              className: `absolute select-none ${grab ? 'cursor-move' : ''} ${selected ? 'ring-2 ring-[#2a78d6]' : ''}`,
              style: { left: it.x, top: it.y, width: it.w, height: it.h },
            };
            if (it.kind === 'sticky') {
              return (
                <div key={it.id} {...common} className={`${common.className} rounded-[3px] p-3 shadow-[0_8px_18px_-8px_#00000059]`} style={{ ...common.style, background: it.color }}>
                  {isEditing ? (
                    <textarea autoFocus value={draft} onChange={e => setDraft(e.target.value)} onBlur={finishEdit} placeholder="Add a note…" aria-label="Sticky note text"
                      onKeyDown={e => { if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); e.currentTarget.blur(); } if (e.key === 'Escape') e.stopPropagation(); }}
                      className="h-full w-full resize-none bg-transparent p-0 text-[13px] leading-5 text-[#1f2937] outline-none placeholder:text-[#1f2937]/50" />
                  ) : (
                    <div className={`h-full w-full whitespace-pre-wrap break-words text-[13px] leading-5 text-[#1f2937] ${it.text ? '' : 'opacity-50'}`}>{it.text || 'Add a note…'}</div>
                  )}
                  {selected && !isEditing && (
                    <span className="absolute -bottom-1.5 -right-1.5 size-3 cursor-nwse-resize rounded-sm border border-white bg-[#2a78d6]"
                      onPointerDown={e => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        e.currentTarget.setPointerCapture(e.pointerId);
                        const d = newDrag('resize', e);
                        d.id = it.id; d.ow = it.w; d.oh = it.h;
                        dragRef.current = d;
                      }}
                      onPointerMove={ev => onItemPointerMove(ev, it)}
                      onPointerUp={ev => onItemPointerUp(ev, it)}
                      onDoubleClick={e => e.stopPropagation()}
                    />
                  )}
                </div>
              );
            }
            if (it.kind === 'text') {
              const fontSize = it.size ?? 18;
              const tone = it.tone === 'title' ? 'font-medium text-textPrimary' : it.tone === 'label' ? 'text-textMuted' : 'text-textPrimary';
              return isEditing ? (
                <div key={it.id} className="absolute" style={{ left: it.x, top: it.y, width: Math.max(280, it.w) }}>
                  <textarea autoFocus value={draft} onChange={e => setDraft(e.target.value)} onBlur={finishEdit} placeholder="Type something" aria-label="Text"
                    rows={Math.max(1, draft.split('\n').length)}
                    onKeyDown={e => { if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); e.currentTarget.blur(); } if (e.key === 'Escape') e.stopPropagation(); }}
                    className={`w-full resize-none bg-transparent p-0 outline-none ring-1 ring-[#2a78d6] ${tone}`} style={{ fontSize, lineHeight: 1.3 }} />
                </div>
              ) : (
                <div key={it.id} {...common} style={{ left: it.x, top: it.y }} className={`${common.className} max-w-[720px] whitespace-pre-wrap ${tone}`}>
                  <span style={{ fontSize, lineHeight: 1.3 }} className={it.text ? '' : 'opacity-40'}>{it.text || 'Text'}</span>
                  {selected && <span className="absolute -bottom-1 left-0 h-0.5 w-full bg-[#2a78d6]" />}
                </div>
              );
            }
            if (it.kind === 'shape') {
              return (
                <div key={it.id} {...common} className={`${common.className} rounded-[4px] border border-black/10 shadow-[0_4px_12px_-6px_#00000040]`} style={{ ...common.style, background: it.color }}>
                  {selected && (
                    <span className="absolute -bottom-1.5 -right-1.5 size-3 cursor-nwse-resize rounded-sm border border-white bg-[#2a78d6]"
                      onPointerDown={e => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        e.currentTarget.setPointerCapture(e.pointerId);
                        const d = newDrag('resize', e);
                        d.id = it.id; d.ow = it.w; d.oh = it.h;
                        dragRef.current = d;
                      }}
                      onPointerMove={ev => onItemPointerMove(ev, it)}
                      onPointerUp={ev => onItemPointerUp(ev, it)}
                      onDoubleClick={e => e.stopPropagation()}
                    />
                  )}
                </div>
              );
            }
            return (
              <div key={it.id} {...common} className={`${common.className} rounded-lg border border-border bg-appBg p-3 shadow-[0_8px_20px_-8px_#00000040]`} style={{ ...common.style, height: 'auto', minHeight: it.h }}>
                <div className="text-label font-medium text-textPrimary">{it.text}</div>
                {it.lines?.map(l => <div key={l} className="mt-0.5 truncate text-caption text-textMuted">{l}</div>)}
              </div>
            );
          })}
          {drawing && <div className="absolute rounded-[4px] border border-[#2a78d6] bg-[#bcd6f7]/60" style={{ left: drawing.x, top: drawing.y, width: drawing.w, height: drawing.h }} />}
        </div>

        {/* live collaborator cursors */}
        {COLLABORATORS.map(c => <CollaboratorCursor key={c.name} {...c} />)}

        {/* selection toolbar */}
        {sel && !editing && (
          <div className="absolute z-30 flex items-center gap-0.5 rounded-xl border border-border bg-appBg p-1 shadow-[0_8px_24px_-8px_#00000040]"
            style={{ left: Math.max(8, Math.min(sel.x * zoom + pan.x, size.w - 280)), top: Math.max(8, sel.y * zoom + pan.y - 48) }}
            onPointerDown={e => e.stopPropagation()} onDoubleClick={e => e.stopPropagation()}>
            {sel.kind !== 'text' && (
              <>
                {(sel.kind === 'sticky' ? [...STICKY_COLORS, ...NEW_STICKY_COLORS] : STICKY_COLORS).map(c => (
                  <button key={c} type="button" onClick={() => dispatch({ type: 'commit', items: itemsRef.current.map(x => (x.id === sel.id ? { ...x, color: c } : x)) })}
                    aria-label={`Colour ${c}`} title="Change colour"
                    className={`size-6 rounded-md transition-transform duration-150 hover:scale-110 ${sel.color === c ? 'ring-2 ring-textPrimary' : ''}`} style={{ background: c }} />
                ))}
                <span className="mx-1 h-5 w-px bg-border" />
              </>
            )}
            <button type="button" onClick={() => duplicate(sel)} aria-label="Duplicate" title="Duplicate" className={ICON_BTN}><Copy className="size-4" /></button>
            <button type="button" onClick={() => removeItem(sel.id)} aria-label="Delete" title="Delete" className={`${ICON_BTN} hover:text-destructive`}><Trash2 className="size-4" /></button>
          </div>
        )}
      </div>

      {/* From the CRM */}
      <aside className="pointer-events-auto absolute right-4 top-[60px] z-20 w-[244px] rounded-xl border border-border bg-appBg/95 p-3 shadow-[0_12px_32px_-12px_#00000040] backdrop-blur">
        <div className="text-caption text-textMuted">From the CRM</div>
        <div className="mt-2 rounded-lg border border-border p-2">
          <div className="flex items-center gap-1.5 text-caption text-textMuted"><Users className="size-3" /> Customer</div>
          {customer ? (
            <div className="mt-1.5 flex items-start gap-2">
              <CompanyMark name={customer.name} size={20} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-caption font-medium text-textPrimary">{customer.name}</div>
                <div className="truncate text-tiny text-textMuted">{customer.location} · {customer.employees} people</div>
              </div>
              <CrmAdd label="Add customer to board" onClick={() => addCard(customer.name, [customer.location, `${customer.employees} people`, `Founder ${customer.founder}`, customer.website])} />
            </div>
          ) : (
            <div className="mt-1.5">
              <div className="text-tiny text-textMuted">Link a customer to pull in their records.</div>
              <span className="mt-1.5 block">
                <NativeSelect small ariaLabel="Link a customer" className="w-full" value="Link a customer…" onChange={v => { if (v !== 'Link a customer…') { onPatch({ company: v }); ui.toast(`Linked ${v} to this board`); } }} options={['Link a customer…', ...CUSTOMER_NAMES.slice(0, 30)]} />
              </span>
            </div>
          )}
        </div>
        {customer && (
          <>
            <div className="mt-2 rounded-lg border border-border p-2">
              <div className="flex items-center gap-1.5 text-caption text-textMuted"><UserRound className="size-3" /> Contacts</div>
              {contacts.length === 0 && <div className="mt-1.5 text-tiny text-textMuted">No contacts recorded yet.</div>}
              {contacts.map(p => (
                <div key={p.name + p.role} className="mt-1.5 flex items-start gap-2">
                  <PersonAvatar name={p.name} size={20} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-caption font-medium text-textPrimary">{p.name}</div>
                    <div className="truncate text-tiny text-textMuted">{p.role}</div>
                  </div>
                  <CrmAdd label={`Add ${p.name} to board`} onClick={() => addCard(p.name, [p.role, p.company, `Last contact: ${p.last}`])} />
                </div>
              ))}
            </div>
            <div className="mt-2 rounded-lg border border-border p-2">
              <div className="flex items-center gap-1.5 text-caption text-textMuted"><FileText className="size-3" /> Contracts</div>
              {activeContracts.length === 0 && <div className="mt-1.5 text-tiny text-textMuted">No contracts yet.</div>}
              {activeContracts.map(c => (
                <div key={c.code} className="mt-1.5 rounded-md border border-border p-2">
                  <div className="flex items-start gap-1.5">
                    <div className="min-w-0 flex-1 truncate text-caption font-medium text-textPrimary">{c.name}</div>
                    <CrmAdd label={`Add ${c.code} to board`} onClick={() => addCard(c.name, [`${c.code} · ${c.status}`, `${money(c.value)} a year`, `Renews ${c.renewal}`])} />
                  </div>
                  <div className="text-tiny text-textMuted">{c.code} · {money(c.value)} a year</div>
                </div>
              ))}
            </div>
          </>
        )}
      </aside>

      {/* floating toolbar */}
      <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex flex-col items-center gap-2">
        {TOOL_HINT[tool] && !editing && (
          <div className="rounded-full border border-border bg-appBg px-3 py-1 text-caption text-textSecondary shadow-sm">{TOOL_HINT[tool]} · Esc to cancel</div>
        )}
        <div className="pointer-events-auto flex items-center gap-0.5 rounded-xl border border-border bg-appBg p-1 shadow-[0_12px_32px_-8px_#00000040]" onPointerDown={e => e.stopPropagation()}>
          <ToolBtn active={tool === 'select'} icon={<MousePointer2 className="size-3.5" />} label="Select" hint="Select · V" onClick={() => setTool('select')} />
          <ToolBtn active={tool === 'hand'} icon={<Hand className="size-3.5" />} label="Hand" hint="Hand · H" onClick={() => setTool('hand')} />
          <span className="mx-1 h-5 w-px bg-border" />
          <ToolBtn icon={<StickyNote className="size-3.5" />} label="Add Sticky" hint="Add Sticky · N" onClick={addStickyAtCenter} />
          <ToolBtn active={tool === 'text'} icon={<Type className="size-3.5" />} label="Text" hint="Text · T" onClick={() => setTool('text')} />
          <ToolBtn active={tool === 'shape'} icon={<Square className="size-3.5" />} label="Shape" hint="Shape · S" onClick={() => setTool('shape')} />
          <span className="mx-1 h-5 w-px bg-border" />
          <button type="button" disabled={history.past.length === 0} onClick={() => dispatch({ type: 'undo' })} aria-label="Undo" title="Undo · ⌘Z" className={`${ICON_BTN} disabled:pointer-events-none disabled:opacity-35`}><Undo2 className="size-4" /></button>
          <button type="button" disabled={history.future.length === 0} onClick={() => dispatch({ type: 'redo' })} aria-label="Redo" title="Redo · ⇧⌘Z" className={`${ICON_BTN} disabled:pointer-events-none disabled:opacity-35`}><Redo2 className="size-4" /></button>
          <span className="mx-1 h-5 w-px bg-border" />
          <button type="button" onClick={() => setZoomAt(zoom - 0.1)} aria-label="Zoom out" title="Zoom out" className={ICON_BTN}><Minus className="size-4" /></button>
          <button type="button" onClick={() => setZoomAt(1)} aria-label="Reset zoom" title="Reset zoom" className="h-7 w-12 rounded-md text-caption tabular-nums text-textPrimary hover:bg-panelBg">{Math.round(zoom * 100)}%</button>
          <button type="button" onClick={() => setZoomAt(zoom + 0.1)} aria-label="Zoom in" title="Zoom in" className={ICON_BTN}><Plus className="size-4" /></button>
        </div>
      </div>

      {/* minimap */}
      <div className="pointer-events-none absolute bottom-4 right-4 z-20 h-[112px] w-[168px] overflow-hidden rounded-xl border border-border bg-[#eef4ff] p-2 shadow-sm dark:bg-white/5" aria-hidden="true">
        <div className="relative h-full w-full">
          {items.map(it => {
            const p = mapPt(it.x, it.y);
            return <span key={it.id} className="absolute rounded-[1px]" style={{ left: p.left, top: p.top, width: Math.max(2, it.w * mapScale), height: Math.max(2, it.h * mapScale), background: it.kind === 'sticky' || it.kind === 'shape' ? it.color : '#2a78d6' }} />;
          })}
          <span className="absolute rounded-[2px] border border-[#2a78d6] bg-[#2a78d6]/10" style={{ left: view.left, top: view.top, width: (size.w / zoom) * mapScale, height: (size.h / zoom) * mapScale }} />
        </div>
      </div>
    </div>
  );
}

function TemplatesModal({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (t: Template) => void }) {
  const [cat, setCat] = useState<(typeof TEMPLATE_CATS)[number]>('All');
  const [q, setQ] = useState('');
  const countOf = (c: string) => (c === 'All' ? TEMPLATES.length : TEMPLATES.filter(t => t.cat === c).length);
  const visible = TEMPLATES.filter(t => (cat === 'All' || t.cat === cat) && (!q || `${t.name} ${t.desc}`.toLowerCase().includes(q.toLowerCase())));

  return (
    <ModalOverlay
      open={open}
      onClose={onClose}
      cardClassName="flex h-[640px] max-h-[92vh] w-[860px] max-w-[95vw] overflow-hidden rounded-2xl border border-border bg-appBg shadow-[0_30px_80px_-20px_#00000040]"
    >
      <div className="w-[228px] shrink-0 border-r border-border p-5">
        <h2 className="text-heading font-medium text-textPrimary">Templates</h2>
        <p className="mt-1 text-caption leading-4 text-textMuted">Boards for sales and customer teams.</p>
        <label className="relative mt-4 flex items-center">
          <Search className="pointer-events-none absolute left-2.5 size-3.5 text-textMuted" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search templates" aria-label="Search templates" className={`${INPUT_CLS} pl-8`} />
        </label>
        <div className="mt-4 flex flex-col gap-0.5">
          {TEMPLATE_CATS.map(c => (
            <button key={c} type="button" onClick={() => setCat(c)}
              className={`flex h-8 items-center justify-between gap-2 rounded-md px-2.5 text-left text-label transition-colors duration-150 ${cat === c ? 'bg-panelBg font-medium text-textPrimary' : 'text-textSecondary hover:bg-panelBg hover:text-textPrimary'}`}>
              <span className="truncate">{c}</span>
              <span className="shrink-0 text-caption text-textMuted">{countOf(c)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-border pl-5 pr-3">
          <span className="text-label font-medium text-textPrimary">{cat === 'All' ? 'All templates' : cat}</span>
          <button type="button" onClick={onClose} aria-label="Close" className={ICON_BTN}><X className="size-4" /></button>
        </div>
        <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-5">
          {visible.length === 0 ? (
            <div className="py-16 text-center text-label text-textMuted">No templates match “{q}”</div>
          ) : (
            <div className="grid grid-cols-3 gap-4">
              {visible.map((t, ti) => (
                <button key={t.id} type="button" onClick={() => onPick(t)} aria-label={`Use template ${t.name}`}
                  className="group overflow-hidden rounded-panel border border-border bg-appBg text-left transition-colors duration-150 hover:border-textMuted/40">
                  <div className="dot-grid relative h-[124px] border-b border-border">
                    <span className="absolute left-3 top-2 h-1.5 w-16 rounded-full bg-textPrimary/50" />
                    {t.columns.flatMap((_, ci) => [0, 1].map(r => (
                      <span key={`${ci}-${r}`} className="absolute rounded-[3px]" style={{ left: `${7 + ci * 23}%`, top: 22 + r * 44, width: '20%', height: 34, background: STICKY_COLORS[(ci + ti) % STICKY_COLORS.length] }}>
                        <span className="mt-1.5 ml-1.5 block h-[3px] w-3/4 rounded-full bg-black/20" />
                      </span>
                    )))}
                    <span className="absolute inset-x-0 bottom-2 flex justify-center opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                      <span className="rounded-md bg-brand px-2.5 py-1 text-caption font-medium text-brandFg">Use template</span>
                    </span>
                  </div>
                  <div className="p-3">
                    <div className="truncate text-label font-medium text-textPrimary">{t.name}</div>
                    <div className="mt-0.5 line-clamp-2 text-caption leading-4 text-textMuted">{t.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </ModalOverlay>
  );
}

export function WhiteboardsPage() {
  const ui = useAppUI();
  const [boards, setBoards] = useState<BoardItem[]>(() => BOARDS.map(b => ({ ...b, id: uid('b'), starred: false, canvas: canvasFromBoard(b) })));
  const [view, setView] = useState(0);
  const [q, setQ] = useState('');
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const patchBoard = (id: string, p: Partial<BoardItem>) => setBoards(prev => prev.map(b => (b.id === id ? { ...b, ...p } : b)));
  const createBoard = (title: string, canvas: CanvasItem[], notes: Board['notes']) => {
    const b: BoardItem = { id: uid('b'), title, company: 'No customer', when: 'Just now', owner: 'Jane Moore', notes, starred: false, canvas };
    setBoards(prev => [b, ...prev]);
    setOpenId(b.id);
  };
  const open = boards.find(b => b.id === openId) ?? null;
  const visible = boards.filter(b => !q || `${b.title} ${b.company}`.toLowerCase().includes(q.toLowerCase()));

  // The open board takes over the whole page.
  if (open) return <WhiteboardCanvas key={open.id} board={open} onPatch={p => patchBoard(open.id, p)} onBack={() => setOpenId(null)} />;

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col" style={PAGE_IN}>
        <PageHeader
          icon={<Presentation className="size-4 text-textMuted" />}
          title={<span className="font-medium">Whiteboards</span>}
          searchPlaceholder="Search boards" searchValue={q} onSearch={setQ}
        />
        <div className="flex h-tabbar shrink-0 items-center gap-1 border-b border-border px-3">
          <ViewToggles mode={view} onMode={setView} options={[<LayoutGrid key="g" className="size-3.5" />, <Table2 key="t" className="size-3.5" />]} />
          <div className="flex-1" />
          <BorderBtn onClick={() => setTemplatesOpen(true)}><LayoutTemplate className="size-3.5" /> Templates</BorderBtn>
          <PrimaryBtn onClick={() => { createBoard('Untitled board', canvasFromBoard({ title: 'Untitled board', company: 'No customer', when: '', owner: '', notes: [] }), []); ui.toast('New board created'); }}>
            <Plus className="size-3.5" /> New board
          </PrimaryBtn>
        </div>
        <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-4">
          {view === 0 ? (
            <div className="grid grid-cols-3 gap-4">
              {visible.map(b => (
                <button key={b.id} type="button" onClick={() => setOpenId(b.id)} aria-label={`Open ${b.title}`}
                  className="overflow-hidden rounded-panel border border-border bg-appBg text-left outline-none transition-colors duration-150 hover:border-textMuted/40 focus-visible:border-textMuted/60">
                  <div className="dot-grid relative h-[190px] overflow-hidden border-b border-border">
                    <div className="absolute left-0 right-0 top-2 truncate px-10 text-center text-[9px] leading-3 text-textMuted">{b.title}</div>
                    {b.notes.map((n, i) => (
                      <div key={i} className="absolute rounded-[4px] p-1.5" style={{ left: `${n.x / 2.6}%`, top: n.y + 18, width: Math.min(n.w * 1.35, 110), height: 36, background: n.c }}>
                        <span className="block h-[3px] w-4/5 rounded-full bg-black/25" />
                        <span className="mt-[3px] block h-[3px] w-3/5 rounded-full bg-black/20" />
                        <span className="mt-[3px] block h-[3px] w-2/3 rounded-full bg-black/20" />
                      </div>
                    ))}
                    {b.notes.length === 0 && <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-caption text-textMuted">Empty board</span>}
                  </div>
                  <div className="flex items-end justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-body font-medium text-textPrimary">{b.title || 'Untitled board'}</span>
                        {b.starred && <Star className="size-3 shrink-0 fill-[#f79009] text-[#f79009]" />}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-caption text-textMuted">
                        {b.company !== 'No customer' && <CompanyMark name={b.company} size={12} />}
                        <span className="truncate">{b.company}</span>
                        <span>·</span>
                        <span className="shrink-0">{b.when}</span>
                      </div>
                    </div>
                    <PersonAvatar name={b.owner} size={24} />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <table className="w-full border-collapse text-label">
              <thead>
                <tr className="text-caption font-normal text-textMuted">
                  <th className="border-b border-r border-border px-3 py-2.5 text-left font-normal">Name</th>
                  <th className="w-[26%] border-b border-r border-border px-3 py-2.5 text-left font-normal">Customer</th>
                  <th className="w-[16%] border-b border-r border-border px-3 py-2.5 text-left font-normal">Last edited</th>
                  <th className="w-[20%] border-b border-r border-border px-3 py-2.5 text-left font-normal">Owner</th>
                  <th className="w-12 border-b border-border" />
                </tr>
              </thead>
              <tbody>
                {visible.map(b => (
                  <tr key={b.id} tabIndex={0} onClick={() => setOpenId(b.id)} onKeyDown={e => { if (e.key === 'Enter') setOpenId(b.id); }}
                    className="cursor-pointer outline-none transition-colors duration-150 hover:bg-panelBg/60 focus-visible:bg-panelBg/60">
                    <td className="max-w-0 border-b border-r border-border px-3 py-2.5">
                      <span className="flex items-center gap-2">
                        <span className="dot-grid size-7 shrink-0 rounded-md border border-border" />
                        <span className="truncate font-medium text-textPrimary">{b.title || 'Untitled board'}</span>
                        {b.starred && <Star className="size-3 shrink-0 fill-[#f79009] text-[#f79009]" />}
                      </span>
                    </td>
                    <td className="border-b border-r border-border px-3 py-2.5">
                      <span className="flex items-center gap-1.5">
                        {b.company !== 'No customer' && <CompanyMark name={b.company} size={14} />}
                        <span className={`truncate ${b.company === 'No customer' ? 'text-textMuted' : 'text-textSecondary'}`}>{b.company}</span>
                      </span>
                    </td>
                    <td className="border-b border-r border-border px-3 py-2.5 text-textSecondary">{b.when}</td>
                    <td className="border-b border-r border-border px-3 py-2.5">
                      <span className="flex items-center gap-2"><PersonAvatar name={b.owner} size={20} /><span className="truncate text-textSecondary">{b.owner}</span></span>
                    </td>
                    <td className="border-b border-border px-3 py-2 text-textMuted"><ChevronRight className="size-4" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {visible.length === 0 && <div className="py-16 text-center text-label text-textMuted">No boards match “{q}”</div>}
        </div>
      </div>
      <TemplatesModal
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        onPick={t => {
          const b = boardFromTemplate(t);
          setBoards(prev => [b, ...prev]);
          setTemplatesOpen(false);
          setOpenId(b.id);
          ui.toast(`Board created from “${t.name}”`);
        }}
      />
    </>
  );
}

/* ---------------- Apps ---------------- */
const APP_SECTIONS = ['Recommended', 'Collaboration', 'Development', 'CRM', 'Emails', 'Finance', 'Communication'];
const APP_PILLS = ['All', 'Collaboration', 'Development', 'CRM', 'Emails', 'Finance', 'Communication', 'Others'];
const APP_COLUMNS = ['App', 'Category', 'Status', 'What it does'];

export function AppsPage({ onOpenApp }: { onOpenApp: (name: string) => void }) {
  const ui = useAppUI();
  const [tab, setTab] = useState(0);
  const [view, setView] = useState(0);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [manageOpen, setManageOpen] = useState(false);
  const [config, setConfig] = useState<ViewConfig>(DEFAULT_VIEW_CONFIG);
  // One source of truth with the App detail drawer: toggling here shows there, and the other way round.
  const connected = ui.connectedApps;
  const toggleConnected = ui.toggleConnectedApp;
  const others = APPS.filter(a => !APP_PILLS.includes(a.category)).length;
  const matches = (a: (typeof APPS)[number]) => !q || `${a.name} ${a.headline} ${a.desc}`.toLowerCase().includes(q.toLowerCase());
  const shown = (a: (typeof APPS)[number]) => matches(a) && (tab === 0 || connected.has(a.name));
  const sections = APP_SECTIONS
    .filter(s => cat === 'Others' ? !APP_PILLS.includes(s) : cat === 'All' || s === cat)
    .map(s => ({ name: s, apps: APPS.filter(a => a.category === s && shown(a)) }))
    .filter(s => s.apps.length > 0);
  const flat = sections.flatMap(s => s.apps);
  const rowH = config.rowHeight === 'compact' ? 36 : config.rowHeight === 'tall' ? 56 : 44;
  const pad = config.colWidth === 'narrow' ? 'px-2' : config.colWidth === 'wide' ? 'px-5' : 'px-3';
  const colShown = (c: string) => !config.hiddenCols.includes(c);

  const appIcon = (a: (typeof APPS)[number], size: number) => {
    if (a.icon) return <img src={a.icon} alt="" style={{ width: size, height: size }} className="shrink-0 rounded-lg object-cover" />;
    if (a.name === 'Email inbox') {
      return <span className="flex shrink-0 items-center justify-center rounded-lg border border-border bg-appBg text-textPrimary" style={{ width: size, height: size }}><Mail className="size-4" /></span>;
    }
    return (
      <span className="flex shrink-0 items-center justify-center rounded-lg text-white" style={{ width: size, height: size, background: `hsl(${a.hue} 65% 55%)` }}>
        <AppGlyph name={a.name} />
      </span>
    );
  };
  const exportCsv = () => {
    downloadCsv('apps', ['App', 'Category', 'Status', 'What it does'],
      flat.map(a => [a.name, a.category, connected.has(a.name) ? 'Connected' : 'Not connected', a.headline]));
    ui.toast(`Exported ${flat.length} app${flat.length === 1 ? '' : 's'} to CSV`);
  };

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col" style={PAGE_IN}>
        <PageHeader
          icon={<LayoutGrid className="size-4 text-textMuted" />}
          title={<span className="font-medium">App Library</span>}
          searchPlaceholder="Search apps" searchValue={q} onSearch={setQ}
        />
        <TabStrip
          tabs={[{ label: 'All apps', count: 64 }, { label: 'Connected', count: connected.size }]}
          active={tab} onTab={setTab}
          right={<>
            <ViewToggles mode={view} onMode={setView} options={[<LayoutGrid key="g" className="size-3.5" />, <Table2 key="t" className="size-3.5" />]} />
            <GhostBtn onClick={() => setManageOpen(true)}><SlidersHorizontal className="size-4" /> Edit View</GhostBtn>
          </>}
        />
        {view === 0 ? (
          <div className="nice-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6">
            <div className="flex flex-wrap gap-2 pt-3">
              {APP_PILLS.filter(p => p !== 'Others' || others > 0).map(p => (
                <button key={p} type="button" onClick={() => setCat(p)} aria-pressed={cat === p}
                  className={`inline-flex h-8 items-center rounded-full border px-3.5 text-label transition-colors duration-150 ${cat === p ? 'border-transparent bg-panelBg font-medium text-textPrimary' : 'border-border bg-appBg text-textSecondary hover:bg-panelBg hover:text-textPrimary'}`}>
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
                        className="cursor-pointer rounded-panel border border-border bg-appBg p-4 text-left transition-colors duration-150 hover:border-textMuted/40">
                        <div className="flex items-center gap-2">
                          {appIcon(a, 32)}
                          <button type="button" onClick={e => { e.stopPropagation(); onOpenApp(a.name); }} aria-label={`Open ${a.name}`}
                            className="min-w-0 truncate text-left text-label font-medium text-textPrimary outline-none">{a.name}</button>
                          {a.tag && <TagPill>{a.tag}</TagPill>}
                          <span className="flex-1" />
                          {isConnected ? (
                            <button type="button" onClick={e => { e.stopPropagation(); toggleConnected(a.name); }} aria-label={`Disconnect ${a.name}`}
                              className="inline-flex h-control shrink-0 items-center gap-1.5 rounded-md bg-panelBg px-2.5 text-caption font-medium text-textPrimary transition-colors duration-150 hover:bg-kbdBg">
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
              <div className="py-16 text-center text-label text-textMuted">{tab === 1 ? 'No connected apps match' : 'No apps match'}</div>
            )}
          </div>
        ) : (
          <div className="nice-scroll min-h-0 flex-1 overflow-auto px-4 pb-6">
            <div className="flex flex-wrap gap-2 pt-3">
              {APP_PILLS.filter(p => p !== 'Others' || others > 0).map(p => (
                <button key={p} type="button" onClick={() => setCat(p)} aria-pressed={cat === p}
                  className={`inline-flex h-8 items-center rounded-full border px-3.5 text-label transition-colors duration-150 ${cat === p ? 'border-transparent bg-panelBg font-medium text-textPrimary' : 'border-border bg-appBg text-textSecondary hover:bg-panelBg hover:text-textPrimary'}`}>
                  {p}
                </button>
              ))}
            </div>
            <table className="mt-4 w-full table-fixed border-collapse text-label">
              <thead className="sticky top-0 z-10 bg-appBg">
                <tr className="text-caption font-normal text-textMuted">
                  {APP_COLUMNS.filter(colShown).map(c => (
                    <th key={c} className={`${pad} ${c === 'App' ? 'w-[24%]' : c === 'Category' ? 'w-[15%]' : 'w-[16%]'} border-b border-r border-border py-2.5 text-left font-normal last:border-r-0`}>{c}</th>
                  ))}
                  <th className="w-28 border-b border-border" />
                </tr>
              </thead>
              <tbody>
                {sections.map(s => (
                  <React.Fragment key={s.name}>
                    <tr className="bg-sidebarBg/70">
                      <td colSpan={APP_COLUMNS.length + 1} className="px-3 py-1.5 text-caption font-medium text-textMuted">{s.name}</td>
                    </tr>
                    {s.apps.map(a => {
                      const isConnected = connected.has(a.name);
                      return (
                        <tr key={a.name} tabIndex={0} style={{ height: rowH }} onClick={() => onOpenApp(a.name)} onKeyDown={e => { if (e.key === 'Enter') onOpenApp(a.name); }}
                          className="cursor-pointer outline-none transition-colors duration-150 hover:bg-panelBg/60 focus-visible:bg-panelBg/60">
                          {APP_COLUMNS.filter(colShown).map(c => (
                            <td key={c} className={`${pad} border-b border-r border-border last:border-r-0`}>
                              {c === 'App' && (
                                <span className="flex min-w-0 items-center gap-2.5">
                                  {appIcon(a, 24)}
                                  <span className="truncate font-medium text-textPrimary">{a.name}</span>
                                  {a.tag && <TagPill>{a.tag}</TagPill>}
                                </span>
                              )}
                              {c === 'Category' && <span className="block truncate text-textSecondary">{a.category}</span>}
                              {c === 'Status' && (isConnected ? <span className="inline-flex items-center gap-1 text-textPrimary"><Check className="size-3.5" /> Connected</span> : <span className="text-textMuted">Not connected</span>)}
                              {c === 'What it does' && <span className="block truncate text-textSecondary">{a.headline}</span>}
                            </td>
                          ))}
                          <td className="border-b border-border px-2" onClick={e => e.stopPropagation()}>
                            {isConnected ? (
                              <button type="button" onClick={() => toggleConnected(a.name)} className="inline-flex h-control items-center gap-1.5 rounded-md bg-panelBg px-2.5 text-caption font-medium text-textPrimary hover:bg-kbdBg">
                                <Check className="size-3.5" /> Connected
                              </button>
                            ) : <BorderBtn onClick={() => toggleConnected(a.name)}>Connect</BorderBtn>}
                          </td>
                        </tr>
                      );
                    })}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
            {sections.length === 0 && <div className="py-16 text-center text-label text-textMuted">{tab === 1 ? 'No connected apps match' : 'No apps match'}</div>}
          </div>
        )}
      </div>

      <ManageViewDrawer
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        layouts={['Cards', 'Table']}
        activeLayout={view}
        onSelectLayout={setView}
        columns={APP_COLUMNS}
        config={config}
        onChange={setConfig}
        hasStats={false}
        filterSummary={tab === 1 ? 'Connected' : cat === 'All' ? 'All categories' : cat}
        onOpenFilter={() => document.querySelector<HTMLInputElement>('header input[data-page-search="true"]')?.focus()}
        onExport={exportCsv}
        onCopyLink={() => ui.toast('View link copied')}
      />
    </>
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
const CURRENCIES = ['US dollar (USD)', 'Euro (EUR)', 'British pound (GBP)', 'Australian dollar (AUD)', 'Canadian dollar (CAD)', 'Japanese yen (JPY)', 'Swiss franc (CHF)'];
const FISCAL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const PAYMENT_TERMS = ['Due on receipt', 'Net 7', 'Net 15', 'Net 30', 'Net 45', 'Net 60', 'Net 90'];
const RENEWAL_WINDOWS = ['30 days', '60 days', '90 days', '120 days', '180 days'];
const OWNERS_FOR_TRANSFER = ['Veronica Han', 'John Harry', 'Lily Sinh Katty', 'James Karen Baker'];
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
/** Section label → URL slug, matching the routes on demo.accordee.app. */
const SECTION_SLUGS: Record<string, string> = {
  Profile: 'profile', Preferences: 'preferences', Notifications: 'notifications',
  General: 'general', People: 'people', Plans: 'plans', Billing: 'billing', 'AI Usage': 'ai-usage',
  'Security & Permissions': 'security', 'Audit Log': 'audit-log', Trash: 'trash',
  Sidebar: 'sidebar', 'Custom Fields': 'custom-fields', Tags: 'tags', Pipeline: 'pipeline', Quotes: 'quotes',
  Helpdesk: 'helpdesk', 'Contract Stages': 'contract-stages', Workflows: 'workflows', 'AI Agents': 'ai-agents',
  Integrations: 'integrations', 'App Library': 'app-library', 'Imports / Exports': 'imports', API: 'api', Email: 'email',
};
const SECTION_BY_SLUG: Record<string, string> = Object.fromEntries(Object.entries(SECTION_SLUGS).map(([label, slug]) => [slug, label]));
const genericSlug = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Resolve a route slug (or label) to a section; unknown slugs land on General. */
function sectionForSlug(slug?: string): string {
  if (!slug) return 'General';
  const s = slug.trim().replace(/^\/+|\/+$/g, '').toLowerCase().replace(/_/g, '-');
  return SECTION_BY_SLUG[s]
    ?? Object.keys(SECTION_SLUGS).find(l => genericSlug(l) === s)
    ?? Object.keys(SECTION_SLUGS).find(l => l.toLowerCase() === s)
    ?? 'General';
}

export function SettingsPage({ onBack, initialSection }: { onBack: () => void; initialSection?: string }) {
  const ui = useAppUI();
  const [active, setActive] = useState(() => sectionForSlug(initialSection));
  const [navQ, setNavQ] = useState('');
  const [wsName, setWsName] = useState('Locally inc.');
  const [wsUrl, setWsUrl] = useState('locally');
  const [logoIdx, setLogoIdx] = useState(0);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // Follow the route when a sidebar link or the workspace menu opens another section.
  useEffect(() => {
    if (initialSection) setActive(sectionForSlug(initialSection));
  }, [initialSection]);

  // “/” focuses Quick search unless you’re already typing somewhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const groups = SETTINGS_GROUPS
    .map(g => ({ ...g, items: g.items.filter(it => !navQ || it.label.toLowerCase().includes(navQ.toLowerCase())) }))
    .filter(g => g.items.length > 0);
  const firstMatch = groups[0]?.items[0]?.label;

  const goTo = (label: string) => {
    setActive(label);
    setNavQ('');
    ui.navigate(`/settings/${SECTION_SLUGS[label] ?? genericSlug(label)}`);
  };

  return (
    <>
      <div className="flex min-h-0 flex-1 bg-sidebarBg">
        <aside className="flex w-[260px] shrink-0 flex-col px-3 py-3">
          <button onClick={onBack} className="flex items-center gap-1.5 px-1 py-1 text-left text-label text-textSecondary hover:text-textPrimary">
            <ArrowLeft className="size-3.5" /> Back to app
          </button>
          <div className="mt-3 px-1 text-title font-medium text-textPrimary">All settings</div>
          <label className="mt-3 flex h-control-lg items-center gap-2 rounded-md border border-border bg-appBg px-2.5 text-textMuted focus-within:border-textMuted/50">
            <Search className="size-4 shrink-0" />
            <input
              ref={searchRef}
              value={navQ}
              onChange={e => setNavQ(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && firstMatch) goTo(firstMatch); else if (e.key === 'Escape') setNavQ(''); }}
              placeholder="Quick search"
              aria-label="Quick search"
              className="min-w-0 flex-1 bg-transparent text-label text-textPrimary outline-none placeholder:text-textMuted"
            />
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
                      <button key={it.label} onClick={() => goTo(it.label)} aria-current={isActive ? 'page' : undefined}
                        className={`flex h-8 items-center gap-2 rounded-md px-2.5 text-left text-label [&_svg]:size-4 ${isActive ? 'bg-panelBg font-medium text-textPrimary' : 'text-textSecondary hover:bg-panelBg hover:text-textPrimary'}`}>
                        <span className="flex shrink-0 items-center">{it.icon}</span>{it.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {groups.length === 0 && <div className="mt-5 px-2 text-caption text-textMuted">No setting matches “{navQ}”</div>}
          </nav>
          <div className="mt-auto shrink-0 border-t border-border pt-2">
            <button onClick={() => setLogoutOpen(true)} className="flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
              <LogOut className="size-4" /> Log out
            </button>
          </div>
        </aside>
        <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-2">
          <div className="min-h-full rounded-panel border border-border bg-appBg px-10 py-10 shadow-sm">
            <div className="mx-auto max-w-[740px]">
              {active === 'General' ? (
                <SettingsGeneralForm wsName={wsName} onWsName={setWsName} wsUrl={wsUrl} onWsUrl={setWsUrl} logoIdx={logoIdx} onLogoIdx={setLogoIdx} onSeePlans={() => goTo('Plans')} />
              ) : (
                <SettingsView section={active} onNavigate={goTo} />
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        title={`Log out of ${ui.activeWorkspace.name}?`}
        description="You can log back in any time with jane@locally.inc. Demo data stays intact."
        confirmLabel="Log out"
        destructive
        onConfirm={() => ui.toast('Logged out (demo mode stays active)')}
      />
    </>
  );
}

function SettingsGeneralForm({ wsName, onWsName, wsUrl, onWsUrl, logoIdx, onLogoIdx, onSeePlans }: {
  wsName: string; onWsName: (v: string) => void;
  wsUrl: string; onWsUrl: (v: string) => void;
  logoIdx: number; onLogoIdx: (i: number) => void;
  onSeePlans: () => void;
}) {
  const ui = useAppUI();
  const [currency, setCurrency] = useState(CURRENCIES[0]);
  const [fiscalStart, setFiscalStart] = useState('January');
  const [paymentTerms, setPaymentTerms] = useState('Net 30');
  const [renewalWindow, setRenewalWindow] = useState('60 days');
  const [newOwner, setNewOwner] = useState(OWNERS_FOR_TRANSFER[0]);
  const [owner, setOwner] = useState('Jane Moore');
  const [confirm, setConfirm] = useState<'transfer' | 'delete' | null>(null);
  const pick = <T extends string>(label: string, setter: (v: T) => void) => (v: T) => { setter(v); ui.toast(`${label} set to ${v}`); };

  return (
    <>
      <h1 className="text-metric font-medium text-textPrimary">Workspace settings</h1>
      <div className="mt-8">
        <div className="text-label font-medium text-textPrimary">General</div>
        <div className="mt-3 divide-y divide-border rounded-panel border border-border">
          <SettingsRow label="Logo" desc="Shown in the workspace switcher and on shared links.">
            <div className="flex items-center gap-1.5">
              {LOGO_GRADIENTS.map((g, i) => (
                <button key={i} type="button" onClick={() => onLogoIdx(i)} aria-label={`Logo ${i + 1}`} aria-pressed={i === logoIdx}
                  className={`size-6 shrink-0 rounded-md transition-transform duration-150 hover:scale-110 ${i === logoIdx ? 'ring-2 ring-textPrimary ring-offset-2 ring-offset-appBg' : ''}`}
                  style={{ background: g }} />
              ))}
              <span className="ml-1 flex size-10 shrink-0 items-center justify-center rounded-[10px] text-label font-medium text-white"
                style={{ background: LOGO_GRADIENTS[logoIdx] }}>{wsName.trim().charAt(0).toUpperCase() || 'L'}</span>
            </div>
          </SettingsRow>
          <SettingsRow label="Workspace name">
            <TextInput value={wsName} onChange={onWsName} ariaLabel="Workspace name" />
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
        <div className="text-label font-medium text-textPrimary">Money &amp; contracts</div>
        <div className="mt-0.5 text-caption text-textMuted">Defaults for new contracts and invoices.</div>
        <div className="mt-3 divide-y divide-border rounded-panel border border-border">
          <SettingsRow label="Currency">
            <NativeSelect ariaLabel="Currency" className="w-full" value={currency} onChange={pick('Currency', setCurrency)} options={CURRENCIES} />
          </SettingsRow>
          <SettingsRow label="Fiscal year starts in">
            <NativeSelect ariaLabel="Fiscal year starts in" className="w-full" value={fiscalStart} onChange={pick('Fiscal year start', setFiscalStart)} options={FISCAL_MONTHS} />
          </SettingsRow>
          <SettingsRow label="Payment terms" desc="When new invoices are due.">
            <NativeSelect ariaLabel="Payment terms" className="w-full" value={paymentTerms} onChange={pick('Payment terms', setPaymentTerms)} options={PAYMENT_TERMS} />
          </SettingsRow>
          <SettingsRow label="Renewal window" desc="How far ahead Home lists renewals and contracts turn amber.">
            <NativeSelect ariaLabel="Renewal window" className="w-full" value={renewalWindow} onChange={pick('Renewal window', setRenewalWindow)} options={RENEWAL_WINDOWS} />
          </SettingsRow>
        </div>
      </div>
      <div className="mt-8">
        <div className="flex items-center gap-2">
          <span className="text-label font-medium text-textPrimary">Custom branding</span>
          <span className="inline-flex h-5 items-center gap-1 rounded-full bg-[#f4f3ff] px-2 text-[11px] font-medium text-[#6941c6] dark:bg-violet-500/10 dark:text-violet-400">
            <Lock className="size-3" /> Enterprise
          </span>
          <span className="flex-1" />
          <BorderBtn onClick={onSeePlans}>See plans</BorderBtn>
        </div>
        <div className="mt-3 opacity-45">
          <div className="pointer-events-none divide-y divide-border rounded-panel border border-border">
            <SettingsRow label="Enable custom branding"><Switch on={false} onToggle={() => {}} label="Enable custom branding" /></SettingsRow>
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
        <div className="mt-3 divide-y divide-[#fecdca]/60 rounded-panel border border-[#fecdca] dark:divide-red-500/25 dark:border-red-500/25">
          <div className="flex items-center justify-between gap-6 px-4 py-3.5">
            <div className="min-w-0">
              <div className="text-label text-textPrimary">Transfer ownership</div>
              <div className="mt-0.5 text-caption text-textMuted">{owner} is the owner. The new owner can manage billing and delete the workspace.</div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <NativeSelect ariaLabel="New owner" className="w-[180px]" value={newOwner} onChange={setNewOwner} options={OWNERS_FOR_TRANSFER.filter(o => o !== owner)} />
              <button type="button" onClick={() => setConfirm('transfer')} className="inline-flex h-control shrink-0 items-center rounded-md border border-border bg-appBg px-2.5 text-label text-textPrimary hover:bg-panelBg">Transfer</button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-6 px-4 py-3.5">
            <div className="min-w-0">
              <div className="text-label text-textPrimary">Delete workspace</div>
              <div className="mt-0.5 text-caption text-textMuted">Permanently deletes every customer, contract, invoice and message. This can’t be undone.</div>
            </div>
            <button type="button" onClick={() => setConfirm('delete')} className="inline-flex h-control shrink-0 items-center rounded-md border border-[#fecdca] px-2.5 text-label text-destructive hover:bg-[#fef3f2] dark:border-red-500/25 dark:hover:bg-red-500/10">Delete workspace</button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm === 'delete' ? `Delete ${wsName || 'the workspace'}?` : `Transfer ownership to ${newOwner}?`}
        description={confirm === 'delete'
          ? 'Permanently deletes every customer, contract, invoice and message. This can’t be undone.'
          : `${newOwner} becomes the owner of ${wsName || 'the workspace'} and can manage billing and delete it. You stay on as an admin.`}
        confirmLabel={confirm === 'delete' ? 'Delete workspace' : 'Transfer ownership'}
        destructive={confirm === 'delete'}
        onConfirm={() => {
          if (confirm === 'transfer') { setOwner(newOwner); setNewOwner(OWNERS_FOR_TRANSFER.find(o => o !== newOwner) ?? newOwner); ui.toast(`Ownership transferred to ${newOwner}`); }
          else ui.toast('Workspace scheduled for deletion (demo: nothing is removed)');
        }}
      />
    </>
  );
}
