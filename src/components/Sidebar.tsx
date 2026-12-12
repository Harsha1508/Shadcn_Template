import React, { useState } from 'react';
import {
  ArrowRight, ArrowLeftRight, ChevronDown, ChevronsUpDown, CircleEllipsis, CircleHelp, FileSignature, FileText,
  Files, Inbox, LayoutGrid, LifeBuoy, Mail, MessageSquareMore, Monitor, Network, NotebookText, PanelLeft,
  Palette, Presentation, ReceiptText, Search, Settings as SettingsIcon, Share2, SquareCheck, Target, UserRoundPlus,
  Users, Video, Wallet, Workflow, Zap,
} from 'lucide-react';
import { CountBadge, Kbd, Petal } from './primitives';

export interface NavItemDef {
  id: string; label: string; icon: React.ReactNode; badge?: number; kbd?: string[]; route?: string; dim?: boolean; action?: 'themes' | 'more';
}
const I = 'size-4 shrink-0';

const TOP: NavItemDef[] = [
  { id: 'agents', label: 'Agents', icon: <Petal agent="rune" size={16} />, kbd: ['⌘', 'Y'], route: '/' },
  { id: 'dashboard', label: 'Dashboard', icon: <Monitor className={I} strokeWidth={1.8} />, route: '/home' },
  { id: 'inbox', label: 'Inbox', icon: <Inbox className={I} strokeWidth={1.8} />, badge: 39, route: '/inbox' },
  { id: 'messages', label: 'Messages', icon: <MessageSquareMore className={I} strokeWidth={1.8} />, badge: 17, route: '/messages' },
];
const SPACE: NavItemDef[] = [
  { id: 'emails', label: 'Emails', icon: <Mail className={I} strokeWidth={1.8} />, badge: 6, route: '/emails' },
  { id: 'meetings', label: 'Meetings', icon: <Video className={I} strokeWidth={1.8} />, route: '/meetings' },
  { id: 'tasks', label: 'Tasks', icon: <SquareCheck className={I} strokeWidth={1.8} />, badge: 15, route: '/tasks' },
  { id: 'notes', label: 'Notes', icon: <NotebookText className={I} strokeWidth={1.8} />, route: '/notes' },
  { id: 'whiteboards', label: 'Whiteboards', icon: <Presentation className={I} strokeWidth={1.8} />, route: '/whiteboards' },
];
const COMPANY: NavItemDef[] = [
  { id: 'leads', label: 'Leads', icon: <Target className={I} strokeWidth={1.8} />, badge: 8, route: '/leads' },
  { id: 'customers', label: 'Customers', icon: <Users className={I} strokeWidth={1.8} />, route: '/customers' },
  { id: 'quotes', label: 'Quotes', icon: <FileText className={I} strokeWidth={1.8} />, route: '/quotes' },
  { id: 'contracts', label: 'Contracts', icon: <FileSignature className={I} strokeWidth={1.8} />, route: '/contracts' },
  { id: 'network', label: 'Network', icon: <Network className={I} strokeWidth={1.8} />, route: '/network' },
  { id: 'helpdesk', label: 'Helpdesk', icon: <LifeBuoy className={I} strokeWidth={1.8} />, route: '/helpdesk', dim: true },
  { id: 'documents', label: 'Documents', icon: <Files className={I} strokeWidth={1.8} />, route: '/documents' },
  { id: 'workflows', label: 'Workflows', icon: <Workflow className={I} strokeWidth={1.8} />, route: '/workflows' },
];
const FINANCE: NavItemDef[] = [
  { id: 'invoices', label: 'Invoices', icon: <ReceiptText className={I} strokeWidth={1.8} />, badge: 17, route: '/invoices' },
  { id: 'balances', label: 'Balances', icon: <Wallet className={I} strokeWidth={1.8} />, route: '/balances' },
  { id: 'transactions', label: 'Transactions', icon: <ArrowLeftRight className={I} strokeWidth={1.8} />, route: '/transactions' },
];
const BOTTOM: NavItemDef[] = [
  { id: 'apps', label: 'App Library', icon: <LayoutGrid className={I} strokeWidth={1.8} />, route: '/apps' },
  { id: 'themes', label: 'Themes', icon: <Palette className={I} strokeWidth={1.8} />, action: 'themes' },
  { id: 'settings', label: 'Settings', icon: <SettingsIcon className={I} strokeWidth={1.8} />, route: '/settings/general' },
  { id: 'more', label: 'More', icon: <CircleEllipsis className={I} strokeWidth={1.8} />, action: 'more' },
];

function NavRow({ item, active, collapsed, onNavigate, onThemes, onMore }: {
  item: NavItemDef; active: boolean; collapsed: boolean; onNavigate: (r: string) => void; onThemes: () => void; onMore: () => void;
}) {
  const handle = () => {
    if (item.action === 'themes') onThemes();
    else if (item.action === 'more') onMore();
    else if (item.route) onNavigate(item.route);
  };
  return (
    <button onClick={handle} title={collapsed ? item.label : undefined}
      className={`flex h-control w-full items-center gap-2 overflow-hidden rounded-md px-2 pl-1.5 text-left ${collapsed ? 'justify-center px-0' : ''} ${active ? 'bg-sidebarActive' : 'hover:bg-panelBg'} ${item.dim ? 'opacity-40' : ''}`}>
      <span className={active ? 'text-textPrimary [&>*]:text-textPrimary' : 'text-textMuted'}>{item.icon}</span>
      {!collapsed && (
        <>
          <span className={`grow truncate text-label leading-5 ${active ? 'font-medium text-textPrimary' : 'text-textSecondary'}`}>{item.label}</span>
          {item.kbd && (
            <span className="flex shrink-0 items-center gap-0.5 transition-opacity duration-200 delay-100">
              {item.kbd.map((k, i) => (
                <span key={i} className={`box-border flex size-4 items-center justify-center rounded-[4px] text-micro font-medium leading-4 ${active ? 'bg-appBg text-textMuted' : 'bg-kbdBg text-textMuted'}`}>{k}</span>
              ))}
            </span>
          )}
          {item.badge !== undefined && <CountBadge n={item.badge} />}
        </>
      )}
    </button>
  );
}

function Group({ title, id, items, activeRoute, collapsed, onNavigate, onThemes, onMore }: {
  title: string; id: string; items: NavItemDef[]; activeRoute: string; collapsed: boolean; onNavigate: (r: string) => void; onThemes: () => void; onMore: () => void;
}) {
  const [open, setOpen] = useState(true);
  if (collapsed) {
    return (
      <div className="flex flex-col items-start gap-0.5">
        <span className="my-1.5 h-px w-4 self-center bg-black/10 dark:bg-white/10" />
        {items.map(it => <NavRow key={it.id} item={it} active={it.route === activeRoute} collapsed onNavigate={onNavigate} onThemes={onThemes} onMore={onMore} />)}
      </div>
    );
  }
  return (
    <div className="flex w-full flex-col items-start gap-2">
      <div className="group relative flex h-4 w-full">
        <button onClick={() => setOpen(o => !o)} className="group/btn flex w-full items-center gap-1 px-1.5 text-caption text-textMuted hover:text-textPrimary">
          <span className="truncate">{title}</span>
          <svg viewBox="0 0 8 5" aria-hidden="true" className={`w-[7px] shrink-0 fill-current transition-transform duration-200 ${open ? '' : '-rotate-90'}`}><path d="M0 0h8L4 5z" /></svg>
        </button>
        <span className="pointer-events-none absolute left-3 top-1/2 h-px w-4 bg-black/10 opacity-0 dark:bg-white/15" />
      </div>
      <div id={`sidebar-group-${id}`} className="grid w-full transition-[grid-template-rows,opacity] duration-200" style={{ gridTemplateRows: open ? '1fr' : '0fr', opacity: open ? 1 : 0 }}>
        <div className="flex min-h-0 flex-col items-start gap-0.5 overflow-hidden">
          {items.map(it => <NavRow key={it.id} item={it} active={it.route === activeRoute} collapsed={false} onNavigate={onNavigate} onThemes={onThemes} onMore={onMore} />)}
        </div>
      </div>
    </div>
  );
}

export function Sidebar({ route, collapsed, onToggleCollapse, onNavigate, onThemes, onProfile }: {
  route: string; collapsed: boolean; onToggleCollapse: () => void; onNavigate: (r: string) => void; onThemes: () => void; onProfile: () => void;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const w = collapsed ? 60 : 204;
  return (
    <aside className="relative flex h-full shrink-0 flex-col overflow-hidden bg-sidebarBg" style={{ width: w, padding: '0 4px 8px', transition: 'width .3s cubic-bezier(.16,1,.3,1)' }}>
      <div style={{ width: 196 }} className={`flex h-full flex-col ${collapsed ? 'items-center' : ''}`}>
        {/* Workspace switcher */}
        <div className={`relative flex h-11 w-full shrink-0 items-center gap-1 px-2 ${collapsed ? 'justify-center px-0' : ''}`}>
          <button className={`flex h-8 min-w-0 items-center gap-2 rounded-md px-1.5 hover:bg-panelBg ${collapsed ? 'px-1' : 'grow'}`} title="Locally inc.">
            <span className="avatar-01 size-4 shrink-0 rounded-[4px]" />
            {!collapsed && <>
              <span className="grow truncate text-left text-label font-medium text-textPrimary">Locally inc.</span>
              <ChevronsUpDown className="size-3.5 shrink-0 text-textMuted" />
            </>}
          </button>
          {!collapsed && (
            <button onClick={onToggleCollapse} aria-label="Collapse sidebar" className="flex size-control shrink-0 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary">
              <PanelLeft className="size-4" strokeWidth={1.8} />
            </button>
          )}
          {collapsed && (
            <button onClick={onToggleCollapse} aria-label="Expand sidebar" className="absolute -right-1 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded-md border border-border bg-appBg text-textMuted shadow-sm hover:text-textPrimary">
              <PanelLeft className="size-3" strokeWidth={1.8} />
            </button>
          )}
        </div>

        {/* Search */}
        <div className={`w-full shrink-0 pt-1.5 ${collapsed ? 'px-1' : 'px-2'}`}>
          <button className={`flex h-control w-full items-center gap-2 overflow-hidden rounded-md border border-black/[0.06] bg-appBg px-1.5 text-left dark:border-white/10 ${collapsed ? 'justify-center px-0' : ''}`} title="Search">
            <Search className="size-4 shrink-0 text-textMuted" strokeWidth={1.8} />
            {!collapsed && <>
              <span className="grow truncate text-label text-textMuted">Search</span>
              <span className="flex shrink-0 items-center gap-0.5">
                <Kbd>⌘</Kbd><Kbd>K</Kbd>
              </span>
            </>}
          </button>
        </div>

        {/* Nav scroll */}
        <div className={`flex min-h-0 w-full flex-1 basis-0 flex-col gap-4 overflow-y-auto pb-2 pt-4 ${collapsed ? 'px-1 items-center' : 'px-2'} fade-mask-b no-scrollbar`}>
          <nav className={`flex ${collapsed ? 'w-full items-center' : 'w-[180px] items-start'} flex-col gap-0.5`}>
            {TOP.map(it => <NavRow key={it.id} item={it} active={it.route === route} collapsed={collapsed} onNavigate={onNavigate} onThemes={onThemes} onMore={() => setMoreOpen(o => !o)} />)}
          </nav>
          <Group title="Your Space" id="space" items={SPACE} activeRoute={route} collapsed={collapsed} onNavigate={onNavigate} onThemes={onThemes} onMore={() => setMoreOpen(o => !o)} />
          <Group title="Company" id="company" items={COMPANY} activeRoute={route} collapsed={collapsed} onNavigate={onNavigate} onThemes={onThemes} onMore={() => setMoreOpen(o => !o)} />
          <Group title="Finance" id="finance" items={FINANCE} activeRoute={route} collapsed={collapsed} onNavigate={onNavigate} onThemes={onThemes} onMore={() => setMoreOpen(o => !o)} />
        </div>

        <nav className={`flex ${collapsed ? 'w-full items-center' : 'w-[180px] items-start'} shrink-0 flex-col gap-0.5 pb-1.5 pt-4 ${collapsed ? 'px-1' : 'mx-2'}`}>
          {BOTTOM.map(it => <NavRow key={it.id} item={it} active={it.route === route} collapsed={collapsed} onNavigate={onNavigate} onThemes={onThemes} onMore={() => setMoreOpen(o => !o)} />)}
        </nav>

        {/* More popover */}
        {moreOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setMoreOpen(false)} />
            <div className="fixed bottom-[132px] left-3 z-50 w-[222px] rounded-popover border border-border bg-appBg p-1 shadow-[0_8px_30px_-6px_#00000026,0_2px_8px_#0000000f]" style={{ animation: 'fade-in-up .24s cubic-bezier(.16,1,.3,1) both' }}>
              <div className="px-2 py-1.5 text-tiny font-medium uppercase tracking-wide text-textMuted">More</div>
              {[
                { icon: <PanelLeft className="size-4" strokeWidth={1.8} />, label: 'Edit Sidebar' },
                { icon: <CircleHelp className="size-4" strokeWidth={1.8} />, label: 'Get Help' },
                { icon: <UserRoundPlus className="size-4" strokeWidth={1.8} />, label: 'Invite Users' },
              ].map(it => (
                <button key={it.label} onClick={() => setMoreOpen(false)} className="flex h-control w-full items-center gap-2 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
                  <span className="text-textMuted">{it.icon}</span>{it.label}
                </button>
              ))}
              <div className="mt-1 hidden border-t border-border px-2 py-1.5 text-micro text-textMuted">
                <Share2 className="mr-1 inline size-3" /> Accordee v3.1.0
              </div>
            </div>
          </>
        )}

        {/* Footer */}
        <div className={`flex w-full shrink-0 flex-col gap-4 ${collapsed ? 'items-center px-1' : 'px-2'}`}>
          <a href="https://accordee.app/pricing?utm_source=demo&utm_medium=sidebar" target="_blank" rel="noreferrer" title="Get the code"
            className={`mesh-cta flex h-control items-center overflow-hidden rounded-md text-white ${collapsed ? 'w-full justify-center px-0' : 'w-full px-2.5'}`}>
            <Zap className="size-4 shrink-0" strokeWidth={2} />
            {!collapsed && <>
              <span className="ml-2 grow truncate text-label font-medium">Get the code</span>
              <ArrowRight className="size-4 shrink-0" />
            </>}
          </a>
          <button onClick={onProfile} className={`flex h-8 w-full items-center rounded-md hover:bg-panelBg ${collapsed ? 'justify-center px-0' : 'gap-2 px-1.5'}`} title="Jane Moore">
            <span className="relative shrink-0">
              <span className="avatar-03 block size-5 rounded-full" />
              <span className="absolute -bottom-0.5 -left-0.5 size-2 rounded-full border border-sidebarBg bg-[#12b76a]" />
            </span>
            {!collapsed && <>
              <span className="grow truncate text-left text-label font-medium text-textPrimary">Jane Moore</span>
              <span className="text-textMuted">•••</span>
            </>}
          </button>
        </div>
      </div>
    </aside>
  );
}
