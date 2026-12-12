import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight, BookOpen, Bug, Check, ChevronRight, Command, Copy,
  FileSignature, FileText, Globe, Keyboard, LayoutGrid, LifeBuoy, Lightbulb,
  Link2, MessageSquare, Monitor, PanelRight, PlayCircle, ReceiptText, Search,
  SendHorizontal, Sparkles, SquareCheck, Star, Target, Trash2, Users, Video, X,
} from 'lucide-react';
import {
  AGENTS, APPS, CONTRACTS, CUSTOMERS, INVOICES, LEADS, QUOTES, TASKS, TICKETS, money, type AgentId,
} from '../data';
import { CompanyMark, Kbd, PersonAvatar, Petal } from './primitives';
import { ModalOverlay, SlideDrawer, WizardModal } from './Overlays';
import { useAppUI, getAgentMeta } from '../uiContext';
import { ChatComposer } from '../pages/AskRune';

/* ============================================================================
 * 1. COMMAND PALETTE (⌘K) — matches g_cmdk.png
 * ========================================================================== */
type CmdCategory = 'All' | 'Customers' | 'Leads' | 'Quotes' | 'Tickets' | 'Contracts';

interface CmdItem {
  id: string;
  category: CmdCategory | 'Invoices' | 'Tasks' | 'Apps' | 'Pages';
  title: string;
  sub: string;
  dot?: string;
  company?: string;
  appIcon?: string;
  route: string;
  appName?: string;
}

const RECENT_ITEMS: CmdItem[] = [
  { id: 'r1', category: 'Contracts', title: 'CT-1012 · Growth plan subscription', sub: 'Expiring · Cortex Technologies', dot: '#f79009', route: '/contracts' },
  { id: 'r2', category: 'Customers', title: 'Global Dynamics Corp', sub: 'San Francisco, California, United States of America', company: 'Global Dynamics Corp', route: '/customers' },
  { id: 'r3', category: 'Apps', title: 'Stripe MCP integration', sub: 'stripe.com/apps/mcp', dot: '#2a78d6', appIcon: '/apps/stripe.png', route: '/apps', appName: 'Stripe MCP' },
  { id: 'r4', category: 'Tasks', title: 'Chase payment for INV-00006', sub: '2 days late · Summit Software Systems', dot: '#f04438', route: '/tasks' },
  { id: 'r5', category: 'Customers', title: 'Fusion Networks', sub: 'Toronto, Canada', company: 'Fusion Networks', route: '/customers' },
  { id: 'r6', category: 'Invoices', title: 'INV-00006 · $420', sub: 'Overdue · Summit Software Systems · due Jul 1, 2026', dot: '#f04438', route: '/invoices' },
];

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ui = useAppUI();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<CmdCategory>('All');
  const [activeIdx, setActiveIdx] = useState(0);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setCat('All');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const allItems = useMemo<CmdItem[]>(() => {
    const out: CmdItem[] = [];
    CUSTOMERS.slice(0, 16).forEach(c =>
      out.push({ id: `cust-${c.name}`, category: 'Customers', title: c.name, sub: `${c.location} · ${c.employees} employees`, company: c.name, route: '/customers' }),
    );
    LEADS.forEach(l =>
      out.push({ id: `lead-${l.company}`, category: 'Leads', title: l.company, sub: `${l.stage} · ${money(l.value)}/yr · ${l.contact}`, dot: '#2e90fa', company: l.company, route: '/leads' }),
    );
    QUOTES.forEach(q =>
      out.push({ id: `quote-${q.code}`, category: 'Quotes', title: `${q.code} · ${q.title}`, sub: `${q.status} · ${money(q.total)} · ${q.customer}`, dot: '#7c3aed', route: '/quotes' }),
    );
    TICKETS.forEach(t =>
      out.push({ id: `tk-${t.code}`, category: 'Tickets', title: `${t.code} · ${t.subject}`, sub: `${t.status} · ${t.customer} · ${t.target}`, dot: t.targetTone === 'red' ? '#f04438' : '#f79009', route: '/helpdesk' }),
    );
    CONTRACTS.forEach(c =>
      out.push({ id: `ct-${c.code}`, category: 'Contracts', title: `${c.code} · ${c.name}`, sub: `${c.status} · ${c.customer} · ${money(c.value)}/yr`, dot: c.status === 'Expiring' ? '#f79009' : '#12b76a', route: '/contracts' }),
    );
    INVOICES.slice(0, 8).forEach(inv =>
      out.push({ id: `inv-${inv.code}`, category: 'Invoices', title: `${inv.code} · ${money(inv.amount)}`, sub: `Overdue · ${inv.customer} · ${inv.dueLabel}`, dot: '#f04438', route: '/invoices' }),
    );
    TASKS.slice(0, 8).forEach((t, i) =>
      out.push({ id: `task-${i}`, category: 'Tasks', title: t.title, sub: `${t.due} · ${t.owner}`, dot: t.dueTone === 'red' ? '#f04438' : '#f79009', route: '/tasks' }),
    );
    APPS.slice(0, 8).forEach(a =>
      out.push({ id: `app-${a.name}`, category: 'Apps', title: a.name, sub: a.headline, appIcon: a.icon, route: '/apps', appName: a.name }),
    );
    return out;
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = !q && cat === 'All' ? RECENT_ITEMS : allItems;
    return base
      .filter(it => !dismissed.has(it.id))
      .filter(it => cat === 'All' || it.category === cat)
      .filter(it => !q || `${it.title} ${it.sub} ${it.category}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [query, cat, allItems, dismissed]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, cat]);

  const selectItem = (item: CmdItem) => {
    onClose();
    if (item.appName) {
      ui.openAppDetail(item.appName);
      return;
    }
    ui.navigate(item.route);
    ui.toast(`Opened ${item.title}`);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx(i => (visible.length ? (i + 1) % visible.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx(i => (visible.length ? (i - 1 + visible.length) % visible.length : 0));
      } else if (e.key === 'Enter' && visible[activeIdx]) {
        e.preventDefault();
        selectItem(visible[activeIdx]);
      } else if (e.key >= '1' && e.key <= '6' && !query && document.activeElement !== inputRef.current) {
        const idx = Number(e.key) - 1;
        if (visible[idx]) selectItem(visible[idx]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, visible, activeIdx, query]);

  const catIcon = (c: CmdItem['category']) => {
    switch (c) {
      case 'Contracts': return <FileSignature className="size-4 text-textMuted" />;
      case 'Leads': return <Target className="size-4 text-textMuted" />;
      case 'Quotes': return <FileText className="size-4 text-textMuted" />;
      case 'Tickets': return <LifeBuoy className="size-4 text-textMuted" />;
      case 'Tasks': return <SquareCheck className="size-4 text-textMuted" />;
      case 'Invoices': return <ReceiptText className="size-4 text-textMuted" />;
      case 'Apps': return <LayoutGrid className="size-4 text-textMuted" />;
      default: return <Monitor className="size-4 text-textMuted" />;
    }
  };

  const CHIPS: { id: CmdCategory; label: string; icon: React.ReactNode }[] = [
    { id: 'Customers', label: 'Customers', icon: <Users className="size-3.5" /> },
    { id: 'Leads', label: 'Leads', icon: <Target className="size-3.5" /> },
    { id: 'Quotes', label: 'Quotes', icon: <FileText className="size-3.5" /> },
    { id: 'Tickets', label: 'Tickets', icon: <LifeBuoy className="size-3.5" /> },
    { id: 'Contracts', label: 'Contracts', icon: <FileSignature className="size-3.5" /> },
  ];

  return (
    <ModalOverlay
      open={open}
      onClose={onClose}
      backdrop="bg-black/15 dark:bg-black/50"
      cardClassName="w-[690px] max-w-[94vw] overflow-hidden rounded-2xl border border-border bg-appBg shadow-[0_24px_70px_-16px_#00000038]"
    >
      {/* Search bar */}
      <div className="flex h-[54px] items-center gap-2.5 border-b border-border px-4">
        <Command className="size-4 shrink-0 text-textMuted" />
        <input
          ref={inputRef}
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search anything or enter a command"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-textPrimary outline-none placeholder:text-textMuted"
        />
        <span className="rounded border border-border px-1.5 py-0.5 text-[10px] font-medium text-textMuted">RETURN</span>
      </div>

      {/* Filter chips */}
      <div className="flex items-center gap-1.5 px-4 pt-3">
        {CHIPS.map(c => {
          const active = cat === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(active ? 'All' : c.id)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-label transition-colors ${
                active
                  ? 'border-textPrimary bg-panelBg font-medium text-textPrimary'
                  : 'border-border bg-appBg text-textSecondary hover:bg-panelBg hover:text-textPrimary'
              }`}
            >
              <span className="text-textMuted">{c.icon}</span>
              {c.label}
            </button>
          );
        })}
        {cat !== 'All' && (
          <button
            type="button"
            onClick={() => setCat('All')}
            className="ml-auto text-caption text-textMuted hover:text-textPrimary"
          >
            Clear filter
          </button>
        )}
      </div>

      {/* Results */}
      <div className="nice-scroll max-h-[420px] overflow-y-auto px-3 py-3">
        <div className="px-2 pb-1.5 text-caption text-textMuted">
          {query || cat !== 'All' ? `Results (${visible.length})` : 'Recent results:'}
        </div>
        {visible.length === 0 ? (
          <div className="py-10 text-center text-label text-textMuted">
            No matches for “{query}”. Try asking Rune instead.
            <div className="mt-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  ui.openQuickChat('rune', query);
                }}
                className="inline-flex h-control items-center gap-1.5 rounded-md bg-brand px-3 text-label font-medium text-brandFg"
              >
                <Petal agent="rune" size={14} /> Ask Rune “{query}”
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            {visible.map((it, i) => {
              const active = i === activeIdx;
              return (
                <div
                  key={it.id}
                  onMouseEnter={() => setActiveIdx(i)}
                  onClick={() => selectItem(it)}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors ${
                    active ? 'bg-panelBg' : 'hover:bg-panelBg/60'
                  }`}
                >
                  {it.company ? (
                    <CompanyMark name={it.company} size={32} className="rounded-lg" />
                  ) : it.appIcon ? (
                    <img src={it.appIcon} alt="" className="size-8 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-appBg">
                      {catIcon(it.category)}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-label font-medium text-textPrimary">{it.title}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 truncate text-caption text-textMuted">
                      <span>{it.category === 'Apps' ? 'App Library' : it.category}</span>
                      <span>•</span>
                      {it.dot && <span className="size-1.5 shrink-0 rounded-full" style={{ background: it.dot }} />}
                      <span className="truncate">{it.sub}</span>
                    </div>
                  </div>
                  {active && (
                    <div className="flex shrink-0 items-center gap-1.5" onClick={e => e.stopPropagation()}>
                      <button
                        type="button"
                        aria-label="Copy link"
                        onClick={() => {
                          navigator.clipboard?.writeText(window.location.origin + it.route).catch(() => {});
                          ui.toast('Link copied');
                        }}
                        className="flex size-7 items-center justify-center rounded-md border border-border bg-appBg text-textMuted hover:text-textPrimary"
                      >
                        <Link2 className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove from recent"
                        onClick={() => setDismissed(prev => new Set(prev).add(it.id))}
                        className="flex size-7 items-center justify-center rounded-md border border-border bg-appBg text-textMuted hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => selectItem(it)}
                        className="inline-flex h-7 items-center rounded-md bg-brand px-2.5 text-caption font-medium text-brandFg hover:opacity-90"
                      >
                        Select
                      </button>
                    </div>
                  )}
                  {i < 6 && (
                    <span className="flex size-5 shrink-0 items-center justify-center rounded border border-border bg-appBg text-micro text-textMuted">
                      {i + 1}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer hints */}
      <div className="flex items-center gap-4 border-t border-border bg-appBg px-4 py-2.5 text-caption text-textMuted">
        <span className="flex items-center gap-1">
          <Kbd>↑</Kbd><Kbd>↓</Kbd> Navigate
        </span>
        <span className="flex items-center gap-1">
          <span className="rounded border border-border px-1.5 text-[10px]">RETURN</span> Open
        </span>
        <span className="flex items-center gap-1">
          <span className="rounded border border-border px-1.5 text-[10px]">TAB</span> Actions
        </span>
        <div className="flex-1" />
        <button type="button" onClick={onClose} className="flex items-center gap-1 hover:text-textPrimary">
          <span className="rounded border border-border px-1.5 text-[10px]">ESC</span> Close
        </button>
      </div>
    </ModalOverlay>
  );
}

/* ============================================================================
 * 2. QUICK CHAT MODAL — matches g_quickchat.png
 * ========================================================================== */
export function QuickChatModal({
  state,
  onClose,
}: {
  state: { agentId: string; prompt?: string } | null;
  onClose: () => void;
}) {
  const ui = useAppUI();
  const [docked, setDocked] = useState(false);
  const [fav, setFav] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; text: string }[]>([]);

  useEffect(() => {
    if (!state) {
      setMessages([]);
      return;
    }
    if (state.prompt) {
      setMessages([
        { role: 'user', text: state.prompt },
        {
          role: 'ai',
          text: `I checked your workspace for “${state.prompt}”. You have 17 overdue invoices totalling $81,120 and 8 contracts renewing within 60 days. Want me to draft follow-up emails or create tasks?`,
        },
      ]);
    } else {
      setMessages([]);
    }
  }, [state]);

  useEffect(() => {
    if (!state) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state, onClose]);

  if (!state) return null;
  const meta = getAgentMeta(state.agentId, ui.customAgents);
  const validAgent: AgentId = (AGENTS.some(a => a.id === state.agentId) ? state.agentId : 'rune') as AgentId;

  const send = (text: string) => {
    setMessages(prev => [
      ...prev,
      { role: 'user', text },
      {
        role: 'ai',
        text: `Got it — I pulled the latest records across Customers, Contracts and Invoices for “${text}”. Let me know if you want to turn this into a note, email draft, or task.`,
      },
    ]);
  };

  const panelCls = docked
    ? 'fixed inset-y-2 right-2 z-50 flex w-[480px] max-w-[95vw] flex-col rounded-2xl border border-border bg-appBg shadow-2xl'
    : 'fixed left-1/2 top-1/2 z-50 flex h-[780px] max-h-[88vh] w-[500px] max-w-[94vw] -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl border border-border bg-appBg shadow-[0_24px_80px_-20px_#00000040]';

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/10 dark:bg-black/40" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={panelCls}
        style={{ animation: docked ? 'mv-from-right .26s cubic-bezier(.16,1,.3,1) both' : 'lg-in .24s cubic-bezier(.16,1,.3,1) both' }}
      >
        <header className="flex h-11 shrink-0 items-center gap-2 border-b border-border px-4">
          <span className="text-label text-textMuted">Agent</span>
          <span className="text-textMuted">/</span>
          <span className="text-label text-textSecondary">{meta.name}</span>
          <span className="text-textMuted">/</span>
          <span className="truncate text-label font-medium text-textPrimary">
            {messages[0] ? messages[0].text.slice(0, 26) : 'New chat'}
          </span>
          <div className="flex-1" />
          <button
            type="button"
            onClick={() => setFav(f => !f)}
            className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
          >
            <Star className={`size-3.5 ${fav ? 'fill-[#f79009] text-[#f79009]' : ''}`} /> Favorite
          </button>
          <span className="h-4 w-px bg-border" />
          <button
            type="button"
            onClick={() => setDocked(d => !d)}
            title={docked ? 'Center window' : 'Dock to right'}
            className="flex size-7 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary"
          >
            <PanelRight className="size-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick chat"
            className="flex size-7 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary"
          >
            <X className="size-4" />
          </button>
        </header>

        <div className="nice-scroll flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-5">
          {messages.length === 0 ? (
            <div className="my-auto flex flex-col items-center text-center">
              <Petal agent={validAgent} size={28} />
              <h2 className="mt-3 font-serif text-[22px] font-normal text-textPrimary">
                New chat with {meta.name}
              </h2>
              <p className="mt-1.5 max-w-[260px] text-caption text-textMuted">
                Ask anything about your customers, contracts or reports.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-1.5">
                {['Overdue invoices?', 'Renewals this quarter', 'Draft check-in email'].map(q => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => send(q)}
                    className="rounded-full border border-border bg-appBg px-3 py-1 text-caption text-textSecondary hover:bg-panelBg hover:text-textPrimary"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {messages.map((m, i) =>
                m.role === 'user' ? (
                  <div key={i} className="max-w-[85%] self-end rounded-xl bg-panelBg px-3.5 py-2.5 text-label leading-5 text-textPrimary">
                    {m.text}
                  </div>
                ) : (
                  <div key={i} className="flex items-start gap-2.5" style={{ animation: 'ai-appear .25s cubic-bezier(.16,1,.3,1) both' }}>
                    <Petal agent={validAgent} size={16} className="mt-1" />
                    <p className="text-label leading-6 text-textPrimary">{m.text}</p>
                  </div>
                ),
              )}
            </div>
          )}
        </div>

        <div className="shrink-0 p-3">
          <ChatComposer placeholder={`Ask ${meta.name} anything…`} onSend={send} />
        </div>
      </div>
    </>
  );
}

/* ============================================================================
 * 3. HELP & SUPPORT DRAWER — matches g_help.png
 * ========================================================================== */
const HELP_RESOURCES = [
  { label: 'Demo', icon: PlayCircle },
  { label: 'Glossary', icon: BookOpen },
  { label: 'Community', icon: Users },
  { label: 'New features', icon: Sparkles },
  { label: 'Webinars', icon: Video },
];

export function HelpDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ui = useAppUI();
  const [q, setQ] = useState('');
  const [mode, setMode] = useState<'home' | 'message' | 'bug' | 'feature'>('home');
  const [msgText, setMsgText] = useState('');

  useEffect(() => {
    if (!open) {
      setMode('home');
      setQ('');
      setMsgText('');
    }
  }, [open]);

  const filteredRes = HELP_RESOURCES.filter(r => !q || r.label.toLowerCase().includes(q.toLowerCase()));

  return (
    <SlideDrawer open={open} onClose={onClose} widthClass="w-[420px]">
      <div className="flex min-h-full flex-col">
        {/* Pastel gradient header matching g_help.png */}
        <div
          className="relative px-6 pb-5 pt-7"
          style={{
            background:
              'radial-gradient(90% 80% at 15% 0%, #fce7f3, transparent 60%), radial-gradient(85% 80% at 90% 0%, #dbeafe, transparent 65%)',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help"
            className="absolute right-4 top-4 flex size-7 items-center justify-center rounded-full bg-appBg/80 text-textSecondary hover:bg-appBg hover:text-textPrimary"
          >
            <X className="size-4" />
          </button>
          <h2 className="font-serif text-[28px] font-normal leading-[34px] text-textPrimary">
            Hi Jane,
            <br />
            How can we help?
          </h2>
          <label className="mt-5 flex h-9 items-center gap-2 rounded-lg border border-border bg-appBg px-3 text-textMuted focus-within:border-textMuted/50">
            <Search className="size-4 shrink-0" />
            <input
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Search for help"
              className="w-full bg-transparent text-label text-textPrimary outline-none placeholder:text-textMuted"
            />
          </label>
        </div>

        <div className="flex-1 px-6 pb-6 pt-2">
          {mode === 'home' ? (
            <>
              <button
                type="button"
                onClick={() => setMode('message')}
                className="flex w-full items-center gap-3 rounded-xl border border-border bg-appBg p-3.5 text-left transition-colors hover:bg-panelBg/60"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#fce7f3] text-[#db2777] dark:bg-pink-500/20 dark:text-pink-300">
                  <MessageSquare className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-label font-medium text-textPrimary">Send us a message</span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-caption text-textMuted">
                    <span className="size-1.5 rounded-full bg-[#12b76a]" /> We typically reply in 5 minutes or less
                  </span>
                </span>
                <ChevronRight className="size-4 text-textMuted" />
              </button>

              <div className="mt-6 text-caption text-textMuted">More resources</div>
              <div className="mt-2 space-y-0.5">
                {filteredRes.map(r => (
                  <button
                    key={r.label}
                    type="button"
                    onClick={() => ui.toast(`Opened ${r.label}`)}
                    className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-label text-textPrimary hover:bg-panelBg"
                  >
                    <r.icon className="size-4 text-textMuted" />
                    <span className="flex-1 text-left">{r.label}</span>
                    <ArrowUpRight className="size-3.5 text-textMuted" />
                  </button>
                ))}
              </div>

              <div className="mt-6 text-caption text-textMuted">Contact us</div>
              <div className="mt-2 space-y-0.5">
                <button
                  type="button"
                  onClick={() => setMode('feature')}
                  className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-label text-textPrimary hover:bg-panelBg"
                >
                  <Lightbulb className="size-4 text-textMuted" />
                  <span className="flex-1 text-left">Request a feature</span>
                  <ArrowUpRight className="size-3.5 text-textMuted" />
                </button>
                <button
                  type="button"
                  onClick={() => ui.toast('Marketing inquiries: hello@accordee.app')}
                  className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-label text-textPrimary hover:bg-panelBg"
                >
                  <Globe className="size-4 text-textMuted" />
                  <span className="flex-1 text-left">Marketing & sponsorships</span>
                  <ChevronRight className="size-3.5 text-textMuted" />
                </button>
                <button
                  type="button"
                  onClick={() => setMode('bug')}
                  className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-label text-textPrimary hover:bg-panelBg"
                >
                  <Bug className="size-4 text-textMuted" />
                  <span className="flex-1 text-left">Report a bug</span>
                  <ChevronRight className="size-3.5 text-textMuted" />
                </button>
              </div>
            </>
          ) : (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setMode('home')}
                className="mb-3 text-caption text-textMuted hover:text-textPrimary"
              >
                ← Back to help
              </button>
              <div className="text-label font-medium text-textPrimary">
                {mode === 'message'
                  ? 'Send us a message'
                  : mode === 'bug'
                    ? 'Report a bug'
                    : 'Request a feature'}
              </div>
              <p className="mt-1 text-caption text-textMuted">
                Our team reads every note and usually replies within a few minutes.
              </p>
              <textarea
                value={msgText}
                onChange={e => setMsgText(e.target.value)}
                rows={5}
                placeholder="Tell us what you need..."
                className="mt-3 w-full resize-none rounded-lg border border-border bg-appBg p-3 text-label text-textPrimary outline-none focus:border-textMuted/50"
              />
              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMode('home')}
                  className="inline-flex h-control items-center rounded-md border border-border px-3 text-label text-textPrimary hover:bg-panelBg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!msgText.trim()}
                  onClick={() => {
                    ui.toast('Message sent to Accordee support');
                    setMsgText('');
                    setMode('home');
                  }}
                  className="inline-flex h-control items-center gap-1.5 rounded-md bg-brand px-3.5 text-label font-medium text-brandFg hover:opacity-90 disabled:opacity-40"
                >
                  <SendHorizontal className="size-3.5" /> Send
                </button>
              </div>
            </div>
          )}
        </div>

        <footer className="mt-auto flex items-center justify-between border-t border-border px-6 py-3.5 text-caption text-textMuted">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#12b76a]" /> All systems operational
          </span>
          <span>Accordee v3.1.0</span>
        </footer>
      </div>
    </SlideDrawer>
  );
}

/* ============================================================================
 * 4. INVITE YOUR TEAM WIZARD (2 steps) — matches g_more_invite_users.png
 * ========================================================================== */
export function InviteTeamWizard({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ui = useAppUI();
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState('');
  const [role, setRole] = useState('Member');
  const [invites, setInvites] = useState<{ email: string; role: string }[]>([]);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setStep(1);
      setDraft('');
      setRole('Member');
      setInvites([]);
      setNote('');
    }
  }, [open]);

  const addEmails = (raw: string) => {
    const parts = raw
      .split(/[\s,;]+/)
      .map(s => s.trim())
      .filter(s => s.includes('@'));
    if (parts.length === 0) return;
    setInvites(prev => {
      const existing = new Set(prev.map(i => i.email.toLowerCase()));
      const fresh = parts
        .filter(e => !existing.has(e.toLowerCase()))
        .map(email => ({ email, role }));
      return [...prev, ...fresh];
    });
    setDraft('');
  };

  const ORBIT = [
    { top: '6%', left: '46%', av: 'avatar-03' },
    { top: '26%', left: '78%', av: 'avatar-08' },
    { top: '62%', left: '78%', av: 'avatar-12' },
    { top: '80%', left: '46%', av: 'avatar-17' },
    { top: '56%', left: '16%', av: 'avatar-06' },
  ];

  return (
    <WizardModal
      open={open}
      onClose={onClose}
      step={step}
      totalSteps={2}
      onBack={() => setStep(1)}
      continueDisabled={step === 1 && invites.length === 0 && !draft.includes('@')}
      continueLabel={
        step === 1
          ? invites.length === 0 && !draft.includes('@')
            ? 'Add at least one email'
            : `Continue (${invites.length + (draft.includes('@') ? 1 : 0)})`
          : `Send ${invites.length} invite${invites.length === 1 ? '' : 's'}`
      }
      onContinue={() => {
        if (step === 1) {
          if (draft.includes('@')) addEmails(draft);
          setStep(2);
        } else {
          ui.toast(`Invited ${invites.length} teammate${invites.length === 1 ? '' : 's'} to ${ui.activeWorkspace.name}`);
          onClose();
        }
      }}
      glow="radial-gradient(55% 45% at 10% 0%, #f5dce8, transparent 70%)"
      preview={
        <div className="relative flex size-[300px] items-center justify-center">
          {[160, 260].map(s => (
            <span
              key={s}
              className="absolute rounded-full border border-black/[0.08]"
              style={{ width: s, height: s }}
            />
          ))}
          <span className="avatar-01 relative z-10 size-[74px] rounded-2xl shadow-[0_16px_40px_-10px_#00000035]" />
          {ORBIT.map((o, i) => (
            <span
              key={i}
              className={`${o.av} absolute size-9 rounded-full ring-2 ring-white shadow-md transition-transform duration-300 ${
                i < invites.length ? 'scale-110' : 'opacity-90'
              }`}
              style={{ top: o.top, left: o.left }}
            />
          ))}
        </div>
      }
    >
      {step === 1 ? (
        <div>
          <h2 className="text-heading font-medium text-textPrimary">Invite your team</h2>
          <p className="mt-1 text-caption text-textMuted">
            Add emails one by one or paste a list. Pick what each person can do.
          </p>

          <div className="mt-6 text-caption font-medium text-textSecondary">Email addresses</div>
          <div className="mt-1.5 flex gap-2">
            <input
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  addEmails(draft);
                }
              }}
              placeholder="name@company.com, another@company.com"
              className="h-control-lg min-w-0 flex-1 rounded-md border border-border bg-appBg px-3 text-label text-textPrimary outline-none placeholder:text-textMuted focus:border-textMuted/50"
            />
            <select
              value={role}
              onChange={e => setRole(e.target.value)}
              className="h-control-lg w-[112px] rounded-md border border-border bg-appBg px-2.5 text-label text-textPrimary outline-none"
            >
              <option>Member</option>
              <option>Admin</option>
              <option>Guest</option>
            </select>
          </div>
          <p className="mt-1.5 text-caption text-textMuted">
            Press Enter or comma to add. Paste a whole list to add them all.
          </p>

          {invites.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-border p-6 text-center">
              <div className="text-label font-medium text-textSecondary">No one added yet</div>
              <div className="mt-1 text-caption text-textMuted">
                People you add show up here, and around {ui.activeWorkspace.name} on the left.
              </div>
            </div>
          ) : (
            <div className="mt-5 divide-y divide-border overflow-hidden rounded-xl border border-border">
              {invites.map((inv, idx) => (
                <div key={inv.email} className="flex items-center justify-between px-3 py-2.5">
                  <span className="truncate text-label text-textPrimary">{inv.email}</span>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-panelBg px-2 py-0.5 text-caption text-textSecondary">{inv.role}</span>
                    <button
                      type="button"
                      onClick={() => setInvites(prev => prev.filter((_, i) => i !== idx))}
                      className="text-textMuted hover:text-destructive"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 flex items-center gap-3 rounded-xl bg-panelBg/70 p-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-appBg text-textMuted">
              <Link2 className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-label font-medium text-textPrimary">Or share an invite link</div>
              <div className="truncate text-caption text-textMuted">https://accordee.app/join/locally</div>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText('https://accordee.app/join/locally').catch(() => {});
                ui.toast('Invite link copied');
              }}
              className="inline-flex h-control shrink-0 items-center gap-1.5 rounded-md border border-border bg-appBg px-3 text-caption font-medium text-textPrimary hover:bg-panelBg"
            >
              <Copy className="size-3" /> Copy link
            </button>
          </div>
        </div>
      ) : (
        <div>
          <h2 className="text-heading font-medium text-textPrimary">Add a personal note</h2>
          <p className="mt-1 text-caption text-textMuted">
            Optional welcome message included in the invite email to {invites.length}{' '}
            {invites.length === 1 ? 'person' : 'people'}.
          </p>
          <textarea
            value={note}
            onChange={e => setNote(e.target.value)}
            rows={4}
            placeholder="Welcome to Locally inc. on Accordee!"
            className="mt-5 w-full resize-none rounded-lg border border-border bg-appBg p-3 text-label text-textPrimary outline-none focus:border-textMuted/50"
          />
          <div className="mt-5 rounded-xl border border-border p-4">
            <div className="text-caption font-medium text-textMuted">INVITING</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {invites.map(inv => (
                <span key={inv.email} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-panelBg px-2.5 py-1 text-caption text-textPrimary">
                  {inv.email} <span className="text-textMuted">· {inv.role}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </WizardModal>
  );
}

/* ============================================================================
 * 5. KEYBOARD SHORTCUTS DIALOG
 * ========================================================================== */
const SHORTCUTS = [
  { group: 'Navigation', items: [
    { label: 'Command palette / Search anything', keys: ['⌘', 'K'] },
    { label: 'Jump to Agents (Ask Rune)', keys: ['⌘', 'Y'] },
    { label: 'Focus search on current page', keys: ['⌘', 'F'] },
    { label: 'Close open dialog or drawer', keys: ['Esc'] },
  ]},
  { group: 'Composer & Tables', items: [
    { label: 'Accept rotating prompt example', keys: ['Tab'] },
    { label: 'Send message', keys: ['↵'] },
    { label: 'Quick search in Settings', keys: ['/'] },
  ]},
];

export function KeyboardShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <ModalOverlay
      open={open}
      onClose={onClose}
      cardClassName="w-[460px] max-w-[94vw] rounded-2xl border border-border bg-appBg p-6 shadow-2xl"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Keyboard className="size-4 text-textMuted" />
          <h2 className="text-title font-medium text-textPrimary">Keyboard shortcuts</h2>
        </div>
        <button type="button" onClick={onClose} className="flex size-7 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary">
          <X className="size-4" />
        </button>
      </div>
      <div className="mt-5 space-y-5">
        {SHORTCUTS.map(sec => (
          <div key={sec.group}>
            <div className="mb-2 text-caption font-medium text-textMuted">{sec.group}</div>
            <div className="divide-y divide-border rounded-xl border border-border">
              {sec.items.map(it => (
                <div key={it.label} className="flex items-center justify-between px-3.5 py-2.5 text-label">
                  <span className="text-textPrimary">{it.label}</span>
                  <span className="flex items-center gap-1">
                    {it.keys.map(k => (
                      <span key={k} className="inline-flex min-w-5 items-center justify-center rounded border border-border bg-panelBg px-1.5 py-0.5 text-micro font-medium text-textSecondary">
                        {k}
                      </span>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </ModalOverlay>
  );
}

/* ============================================================================
 * 6. ONLINE TEAMMATES POPOVER (HeaderAvatarStack click)
 * ========================================================================== */
const TEAMMATES = [
  { name: 'Jane Moore', role: 'Workspace admin', status: 'Active now', dot: '#12b76a' },
  { name: 'Veronica Han', role: 'Sales lead', status: 'Active 2m ago', dot: '#12b76a' },
  { name: 'John Harry', role: 'Account manager', status: 'In a meeting', dot: '#f79009' },
  { name: 'Lily Sinh Katty', role: 'Customer success', status: 'Active 8m ago', dot: '#12b76a' },
  { name: 'James Karen Baker', role: 'Finance', status: 'Away', dot: '#98a2b3' },
];

export function TeamOnlinePopoverContent({ onClose }: { onClose: () => void }) {
  const ui = useAppUI();
  return (
    <div className="p-2">
      <div className="flex items-center justify-between px-2 py-1.5">
        <span className="text-tiny font-medium uppercase tracking-wide text-textMuted">Team online</span>
        <span className="text-caption text-textMuted">5 active</span>
      </div>
      <div className="space-y-0.5">
        {TEAMMATES.map(m => (
          <button
            key={m.name}
            type="button"
            onClick={() => {
              onClose();
              ui.navigate('/messages');
              ui.toast(`Opened conversation with ${m.name}`);
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-panelBg"
          >
            <span className="relative shrink-0">
              <PersonAvatar name={m.name} size={26} />
              <span className="absolute -bottom-0.5 -right-0.5 size-2 rounded-full ring-2 ring-appBg" style={{ background: m.dot }} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-label font-medium text-textPrimary">{m.name}</span>
              <span className="block truncate text-caption text-textMuted">{m.role}</span>
            </span>
            <span className="shrink-0 text-micro text-textMuted">{m.status}</span>
          </button>
        ))}
      </div>
      <div className="mt-1.5 border-t border-border pt-1.5">
        <button
          type="button"
          onClick={() => {
            onClose();
            ui.openInvite();
          }}
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md text-caption font-medium text-textPrimary hover:bg-panelBg"
        >
          <Check className="size-3.5 text-textMuted" /> Invite teammates
        </button>
      </div>
    </div>
  );
}
