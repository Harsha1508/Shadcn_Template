import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight, ArrowRight, Bell, Check, ChevronsUpDown, CircleEllipsis, CircleHelp,
  FileSignature, FileText, Files, Inbox, Keyboard, LayoutGrid, LifeBuoy, LogOut, Mail,
  MessageSquareMore, Monitor, Moon, Network, NotebookText, PanelLeft, Palette, Plus,
  Presentation, ReceiptText, Search, Settings as SettingsIcon, SquareCheck, Target,
  UserRound, UserRoundPlus, Users, Video, Wallet, Workflow, Zap,
} from 'lucide-react';
import { CountBadge, Kbd, Petal } from './primitives';
import { ConfirmDialog, ModalOverlay } from './Overlays';
import { useAppUI, type PresenceStatus } from '../uiContext';

export interface NavItemDef {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  kbd?: string[];
  route?: string;
  dim?: boolean;
  action?: 'themes' | 'more';
}
const I = 'size-4 shrink-0';

export const TOP_NAV: NavItemDef[] = [
  { id: 'agents', label: 'Agents', icon: <Petal agent="rune" size={16} />, kbd: ['⌘', 'Y'], route: '/' },
  { id: 'dashboard', label: 'Dashboard', icon: <Monitor className={I} strokeWidth={1.8} />, route: '/home' },
  { id: 'inbox', label: 'Inbox', icon: <Inbox className={I} strokeWidth={1.8} />, badge: 39, route: '/inbox' },
  { id: 'messages', label: 'Messages', icon: <MessageSquareMore className={I} strokeWidth={1.8} />, badge: 17, route: '/messages' },
];
export const SPACE_NAV: NavItemDef[] = [
  { id: 'emails', label: 'Emails', icon: <Mail className={I} strokeWidth={1.8} />, badge: 6, route: '/emails' },
  { id: 'meetings', label: 'Meetings', icon: <Video className={I} strokeWidth={1.8} />, route: '/meetings' },
  { id: 'tasks', label: 'Tasks', icon: <SquareCheck className={I} strokeWidth={1.8} />, badge: 15, route: '/tasks' },
  { id: 'notes', label: 'Notes', icon: <NotebookText className={I} strokeWidth={1.8} />, route: '/notes' },
  { id: 'whiteboards', label: 'Whiteboards', icon: <Presentation className={I} strokeWidth={1.8} />, route: '/whiteboards' },
];
export const COMPANY_NAV: NavItemDef[] = [
  { id: 'leads', label: 'Leads', icon: <Target className={I} strokeWidth={1.8} />, badge: 8, route: '/leads' },
  { id: 'customers', label: 'Customers', icon: <Users className={I} strokeWidth={1.8} />, route: '/customers' },
  { id: 'quotes', label: 'Quotes', icon: <FileText className={I} strokeWidth={1.8} />, route: '/quotes' },
  { id: 'contracts', label: 'Contracts', icon: <FileSignature className={I} strokeWidth={1.8} />, route: '/contracts' },
  { id: 'network', label: 'Network', icon: <Network className={I} strokeWidth={1.8} />, route: '/network' },
  { id: 'helpdesk', label: 'Helpdesk', icon: <LifeBuoy className={I} strokeWidth={1.8} />, route: '/helpdesk', dim: true },
  { id: 'documents', label: 'Documents', icon: <Files className={I} strokeWidth={1.8} />, route: '/documents' },
  { id: 'workflows', label: 'Workflows', icon: <Workflow className={I} strokeWidth={1.8} />, route: '/workflows' },
];
export const FINANCE_NAV: NavItemDef[] = [
  { id: 'invoices', label: 'Invoices', icon: <ReceiptText className={I} strokeWidth={1.8} />, badge: 17, route: '/invoices' },
  { id: 'balances', label: 'Balances', icon: <Wallet className={I} strokeWidth={1.8} />, route: '/balances' },
  { id: 'transactions', label: 'Transactions', icon: <ArrowLeftRight className={I} strokeWidth={1.8} />, route: '/transactions' },
];
const BOTTOM_NAV: NavItemDef[] = [
  { id: 'apps', label: 'App Library', icon: <LayoutGrid className={I} strokeWidth={1.8} />, route: '/apps' },
  { id: 'themes', label: 'Themes', icon: <Palette className={I} strokeWidth={1.8} />, action: 'themes' },
  { id: 'settings', label: 'Settings', icon: <SettingsIcon className={I} strokeWidth={1.8} />, route: '/settings/general' },
  { id: 'more', label: 'More', icon: <CircleEllipsis className={I} strokeWidth={1.8} />, action: 'more' },
];

const PRESENCE_DOT: Record<PresenceStatus, string> = {
  online: '#12b76a',
  away: '#f79009',
  dnd: '#f04438',
};

function NavRow({ item, active, collapsed, onNavigate, onThemes, onMore }: {
  item: NavItemDef; active: boolean; collapsed: boolean; onNavigate: (r: string) => void; onThemes: () => void; onMore: () => void;
}) {
  const handle = () => {
    if (item.action === 'themes') onThemes();
    else if (item.action === 'more') onMore();
    else if (item.route) onNavigate(item.route);
  };
  return (
    <button
      type="button"
      onClick={handle}
      title={collapsed ? item.label : undefined}
      className={`flex h-control w-full items-center gap-2 overflow-hidden rounded-md px-2 pl-1.5 text-left ${collapsed ? 'justify-center px-0' : ''} ${active ? 'bg-sidebarActive' : 'hover:bg-panelBg'} ${item.dim ? 'opacity-40' : ''}`}
    >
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
  if (items.length === 0) return null;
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
        <button type="button" onClick={() => setOpen(o => !o)} className="group/btn flex w-full items-center gap-1 px-1.5 text-caption text-textMuted hover:text-textPrimary">
          <span className="truncate">{title}</span>
          <svg viewBox="0 0 8 5" aria-hidden="true" className={`w-[7px] shrink-0 fill-current transition-transform duration-200 ${open ? '' : '-rotate-90'}`}><path d="M0 0h8L4 5z" /></svg>
        </button>
      </div>
      <div id={`sidebar-group-${id}`} className="grid w-full transition-[grid-template-rows,opacity] duration-200" style={{ gridTemplateRows: open ? '1fr' : '0fr', opacity: open ? 1 : 0 }}>
        <div className="flex min-h-0 flex-col items-start gap-0.5 overflow-hidden">
          {items.map(it => <NavRow key={it.id} item={it} active={it.route === activeRoute} collapsed={false} onNavigate={onNavigate} onThemes={onThemes} onMore={onMore} />)}
        </div>
      </div>
    </div>
  );
}

export function Sidebar({ route, collapsed, onToggleCollapse, onNavigate, onThemes }: {
  route: string; collapsed: boolean; onToggleCollapse: () => void; onNavigate: (r: string) => void; onThemes: () => void; onProfile?: () => void;
}) {
  const ui = useAppUI();
  const [wsOpen, setWsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [newWsOpen, setNewWsOpen] = useState(false);
  const [newWsName, setNewWsName] = useState('');
  const [signOutOpen, setSignOutOpen] = useState(false);

  useEffect(() => {
    if (!wsOpen && !moreOpen && !profileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWsOpen(false);
        setMoreOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wsOpen, moreOpen, profileOpen]);

  const visible = (arr: NavItemDef[]) => arr.filter(i => !ui.sidebarHidden.has(i.id));
  const w = collapsed ? 60 : 204;

  const isDark =
    ui.theme.appearance === 'dark' ||
    (ui.theme.appearance === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <aside className="relative flex h-full shrink-0 flex-col overflow-hidden bg-sidebarBg" style={{ width: w, padding: '0 4px 8px', transition: 'width .3s cubic-bezier(.16,1,.3,1)' }}>
      <div style={{ width: 196 }} className={`flex h-full flex-col ${collapsed ? 'items-center' : ''}`}>
        {/* Workspace switcher */}
        <div className={`relative flex h-11 w-full shrink-0 items-center gap-1 px-2 ${collapsed ? 'justify-center px-0' : ''}`}>
          <button
            type="button"
            onClick={() => { setWsOpen(o => !o); setMoreOpen(false); setProfileOpen(false); }}
            className={`flex h-8 min-w-0 items-center gap-2 rounded-md px-1.5 hover:bg-panelBg ${collapsed ? 'px-1' : 'grow'}`}
            title={ui.activeWorkspace.name}
          >
            <span className={`${ui.activeWorkspace.avatar} size-4 shrink-0 rounded-[4px]`} />
            {!collapsed && (
              <>
                <span className="grow truncate text-left text-label font-medium text-textPrimary">{ui.activeWorkspace.name}</span>
                <ChevronsUpDown className="size-3.5 shrink-0 text-textMuted" />
              </>
            )}
          </button>
          {!collapsed && (
            <button type="button" onClick={onToggleCollapse} aria-label="Collapse sidebar" className="flex size-control shrink-0 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary">
              <PanelLeft className="size-4" strokeWidth={1.8} />
            </button>
          )}
          {collapsed && (
            <button type="button" onClick={onToggleCollapse} aria-label="Expand sidebar" className="absolute -right-1 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded-md border border-border bg-appBg text-textMuted shadow-sm hover:text-textPrimary">
              <PanelLeft className="size-3" strokeWidth={1.8} />
            </button>
          )}
        </div>

        {/* Workspace switcher popover — matches g_workspace.png */}
        {wsOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setWsOpen(false)} />
            <div
              className="fixed left-3 top-[86px] z-50 w-[224px] rounded-xl border border-border bg-appBg p-1.5 shadow-[0_14px_40px_-8px_#0000002b,0_2px_8px_#00000010]"
              style={{ animation: 'fade-in-up .2s cubic-bezier(.16,1,.3,1) both' }}
            >
              <div className="px-2 py-1.5 text-[10px] font-medium uppercase tracking-wider text-textMuted">Switch workspace</div>
              <div className="space-y-0.5">
                {ui.workspaces.map(ws => {
                  const selected = ws.id === ui.activeWorkspace.id;
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => { ui.setActiveWorkspaceId(ws.id); setWsOpen(false); }}
                      className={`flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left text-label ${selected ? 'bg-panelBg font-medium text-textPrimary' : 'text-textSecondary hover:bg-panelBg hover:text-textPrimary'}`}
                    >
                      <span className={`${ws.avatar} size-4 shrink-0 rounded-[4px]`} />
                      <span className="flex-1 truncate">{ws.name}</span>
                      {selected && <Check className="size-3.5 shrink-0 text-textPrimary" />}
                    </button>
                  );
                })}
              </div>
              <div className="my-1.5 h-px bg-border" />
              <button
                type="button"
                onClick={() => { setWsOpen(false); setNewWsOpen(true); }}
                className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
              >
                <Plus className="size-4 text-textMuted" /> New Workspace
              </button>
              <button
                type="button"
                onClick={() => { setWsOpen(false); onNavigate('/settings/general'); }}
                className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
              >
                <SettingsIcon className="size-4 text-textMuted" /> Workspace settings
              </button>
              <button
                type="button"
                onClick={() => { setWsOpen(false); setSignOutOpen(true); }}
                className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
              >
                <LogOut className="size-4 text-textMuted" /> Sign Out
              </button>
            </div>
          </>
        )}

        {/* Search (⌘K) */}
        <div className={`w-full shrink-0 pt-1.5 ${collapsed ? 'px-1' : 'px-2'}`}>
          <button
            type="button"
            onClick={() => ui.openCmdK()}
            className={`flex h-control w-full items-center gap-2 overflow-hidden rounded-md border border-black/[0.06] bg-appBg px-1.5 text-left hover:border-black/15 dark:border-white/10 ${collapsed ? 'justify-center px-0' : ''}`}
            title="Search (⌘K)"
          >
            <Search className="size-4 shrink-0 text-textMuted" strokeWidth={1.8} />
            {!collapsed && (
              <>
                <span className="grow truncate text-label text-textMuted">Search</span>
                <span className="flex shrink-0 items-center gap-0.5">
                  <Kbd>⌘</Kbd><Kbd>K</Kbd>
                </span>
              </>
            )}
          </button>
        </div>

        {/* Nav scroll */}
        <div className={`flex min-h-0 w-full flex-1 basis-0 flex-col gap-4 overflow-y-auto pb-2 pt-4 ${collapsed ? 'px-1 items-center' : 'px-2'} fade-mask-b no-scrollbar`}>
          <nav className={`flex ${collapsed ? 'w-full items-center' : 'w-[180px] items-start'} flex-col gap-0.5`}>
            {visible(TOP_NAV).map(it => (
              <NavRow key={it.id} item={it} active={it.route === route} collapsed={collapsed} onNavigate={onNavigate} onThemes={onThemes} onMore={() => setMoreOpen(o => !o)} />
            ))}
          </nav>
          <Group title="Your Space" id="space" items={visible(SPACE_NAV)} activeRoute={route} collapsed={collapsed} onNavigate={onNavigate} onThemes={onThemes} onMore={() => setMoreOpen(o => !o)} />
          <Group title="Company" id="company" items={visible(COMPANY_NAV)} activeRoute={route} collapsed={collapsed} onNavigate={onNavigate} onThemes={onThemes} onMore={() => setMoreOpen(o => !o)} />
          <Group title="Finance" id="finance" items={visible(FINANCE_NAV)} activeRoute={route} collapsed={collapsed} onNavigate={onNavigate} onThemes={onThemes} onMore={() => setMoreOpen(o => !o)} />
        </div>

        <nav className={`flex ${collapsed ? 'w-full items-center' : 'w-[180px] items-start'} shrink-0 flex-col gap-0.5 pb-1.5 pt-4 ${collapsed ? 'px-1' : 'mx-2'}`}>
          {BOTTOM_NAV.map(it => (
            <NavRow key={it.id} item={it} active={it.route === route} collapsed={collapsed} onNavigate={onNavigate} onThemes={onThemes} onMore={() => { setMoreOpen(o => !o); setWsOpen(false); setProfileOpen(false); }} />
          ))}
        </nav>

        {/* More popover */}
        {moreOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setMoreOpen(false)} />
            <div className="fixed bottom-[132px] left-3 z-50 w-[222px] rounded-popover border border-border bg-appBg p-1 shadow-[0_8px_30px_-6px_#00000026,0_2px_8px_#0000000f]" style={{ animation: 'fade-in-up .22s cubic-bezier(.16,1,.3,1) both' }}>
              <div className="px-2 py-1.5 text-tiny font-medium uppercase tracking-wide text-textMuted">More</div>
              {[
                { icon: <PanelLeft className="size-4" strokeWidth={1.8} />, label: 'Edit Sidebar', action: () => onNavigate('/settings/sidebar') },
                { icon: <CircleHelp className="size-4" strokeWidth={1.8} />, label: 'Get Help', action: () => ui.openHelp() },
                { icon: <UserRoundPlus className="size-4" strokeWidth={1.8} />, label: 'Invite Users', action: () => ui.openInvite() },
              ].map(it => (
                <button
                  key={it.label}
                  type="button"
                  onClick={() => { setMoreOpen(false); it.action(); }}
                  className="flex h-control w-full items-center gap-2 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
                >
                  <span className="text-textMuted">{it.icon}</span>{it.label}
                </button>
              ))}
            </div>
          </>
        )}

        {/* Profile popover — matches g_profile.png */}
        {profileOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
            <div
              className="fixed bottom-[54px] left-3 z-50 w-[238px] rounded-2xl border border-border bg-appBg p-2 shadow-[0_14px_40px_-8px_#0000002b,0_2px_8px_#00000010]"
              style={{ animation: 'fade-in-up .2s cubic-bezier(.16,1,.3,1) both' }}
            >
              <div className="flex items-center justify-between px-2 py-1">
                <span className="text-[10px] font-medium uppercase tracking-wider text-textMuted">Signed in as</span>
                <span className="rounded-full border border-border px-1.5 py-0.5 text-[10px] font-medium text-textSecondary">Admin</span>
              </div>
              <div className="mt-1 flex items-center gap-2.5 rounded-xl bg-panelBg/80 p-2.5">
                <span className="avatar-03 size-8 shrink-0 rounded-full" />
                <div className="min-w-0">
                  <div className="truncate text-label font-medium text-textPrimary">Jane Moore</div>
                  <div className="truncate text-caption text-textMuted">jane@locally.inc</div>
                </div>
              </div>
              <div className="mt-1.5 space-y-0.5">
                {([
                  { id: 'online' as const, label: 'Online', color: '#12b76a' },
                  { id: 'away' as const, label: 'Away', color: '#f79009' },
                  { id: 'dnd' as const, label: 'Do not disturb', color: '#f04438' },
                ]).map(st => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => { ui.setPresence(st.id); ui.toast(`Status set to ${st.label}`); }}
                    className="flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-label text-textPrimary hover:bg-panelBg"
                  >
                    <span className="size-2 rounded-full" style={{ background: st.color }} />
                    <span className="flex-1 text-left">{st.label}</span>
                    {ui.presence === st.id && <Check className="size-3.5 text-textPrimary" />}
                  </button>
                ))}
              </div>
              <div className="my-1.5 h-px bg-border" />
              <div className="space-y-0.5">
                <button type="button" onClick={() => { setProfileOpen(false); onNavigate('/settings/profile'); }} className="flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
                  <UserRound className="size-4 text-textMuted" /> Profile
                </button>
                <button type="button" onClick={() => { setProfileOpen(false); onNavigate('/settings/notifications'); }} className="flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
                  <Bell className="size-4 text-textMuted" /> Notifications
                </button>
                <button type="button" onClick={() => { setProfileOpen(false); onNavigate('/settings/general'); }} className="flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
                  <SettingsIcon className="size-4 text-textMuted" /> Settings
                </button>
                <button type="button" onClick={() => { setProfileOpen(false); ui.openShortcuts(); }} className="flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
                  <Keyboard className="size-4 text-textMuted" />
                  <span className="flex-1 text-left">Keyboard shortcuts</span>
                  <span className="text-micro text-textMuted">⌘K</span>
                </button>
                <button type="button" onClick={() => { setProfileOpen(false); ui.openHelp(); }} className="flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
                  <CircleHelp className="size-4 text-textMuted" /> Help & support
                </button>
                <button
                  type="button"
                  onClick={() => ui.setTheme({ appearance: isDark ? 'light' : 'dark' })}
                  className="flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
                >
                  <Moon className="size-4 text-textMuted" />
                  <span className="flex-1 text-left">Dark mode</span>
                  <span className={`relative h-4 w-7 rounded-full transition-colors ${isDark ? 'bg-brand' : 'bg-black/15 dark:bg-white/20'}`}>
                    <span className={`absolute top-0.5 size-3 rounded-full bg-white shadow transition-transform ${isDark ? 'left-3.5' : 'left-0.5'}`} />
                  </span>
                </button>
              </div>
              <div className="my-1.5 h-px bg-border" />
              <div className="space-y-0.5">
                <button type="button" onClick={() => { setProfileOpen(false); setWsOpen(true); }} className="flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
                  <ArrowLeftRight className="size-4 text-textMuted" /> Switch account
                </button>
                <button type="button" onClick={() => { setProfileOpen(false); setSignOutOpen(true); }} className="flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
                  <LogOut className="size-4 text-textMuted" /> Sign out
                </button>
              </div>
            </div>
          </>
        )}

        {/* Footer */}
        <div className={`flex w-full shrink-0 flex-col gap-4 ${collapsed ? 'items-center px-1' : 'px-2'}`}>
          <a href="https://accordee.app/pricing?utm_source=demo&utm_medium=sidebar" target="_blank" rel="noreferrer" title="Get the code"
            className={`mesh-cta flex h-control items-center overflow-hidden rounded-md text-white ${collapsed ? 'w-full justify-center px-0' : 'w-full px-2.5'}`}>
            <Zap className="size-4 shrink-0" strokeWidth={2} />
            {!collapsed && (
              <>
                <span className="ml-2 grow truncate text-label font-medium">Get the code</span>
                <ArrowRight className="size-4 shrink-0" />
              </>
            )}
          </a>
          <button
            type="button"
            onClick={() => { setProfileOpen(o => !o); setWsOpen(false); setMoreOpen(false); }}
            className={`flex h-8 w-full items-center rounded-md hover:bg-panelBg ${collapsed ? 'justify-center px-0' : 'gap-2 px-1.5'}`}
            title="Jane Moore"
          >
            <span className="relative shrink-0">
              <span className="avatar-03 block size-5 rounded-full" />
              <span className="absolute -bottom-0.5 -left-0.5 size-2 rounded-full border border-sidebarBg" style={{ background: PRESENCE_DOT[ui.presence] }} />
            </span>
            {!collapsed && (
              <>
                <span className="grow truncate text-left text-label font-medium text-textPrimary">Jane Moore</span>
                <span className="text-textMuted">•••</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* New Workspace modal */}
      <ModalOverlay
        open={newWsOpen}
        onClose={() => setNewWsOpen(false)}
        cardClassName="w-[420px] max-w-[94vw] rounded-2xl border border-border bg-appBg p-6 shadow-2xl"
      >
        <h2 className="text-title font-medium text-textPrimary">Create a new workspace</h2>
        <p className="mt-1 text-caption text-textMuted">Separate customers, contracts and team members into their own space.</p>
        <label className="mt-4 block text-caption font-medium text-textSecondary">
          Workspace name
          <input
            autoFocus
            value={newWsName}
            onChange={e => setNewWsName(e.target.value)}
            placeholder="e.g. Acme Studio"
            onKeyDown={e => {
              if (e.key === 'Enter' && newWsName.trim()) {
                ui.addWorkspace(newWsName.trim());
                setNewWsName('');
                setNewWsOpen(false);
              }
            }}
            className="mt-1.5 h-control-lg w-full rounded-md border border-border bg-appBg px-3 text-label text-textPrimary outline-none focus:border-textMuted/50"
          />
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setNewWsOpen(false)} className="inline-flex h-control items-center rounded-md border border-border px-3 text-label text-textPrimary hover:bg-panelBg">
            Cancel
          </button>
          <button
            type="button"
            disabled={!newWsName.trim()}
            onClick={() => {
              ui.addWorkspace(newWsName.trim());
              setNewWsName('');
              setNewWsOpen(false);
            }}
            className="inline-flex h-control items-center rounded-md bg-brand px-3.5 text-label font-medium text-brandFg hover:opacity-90 disabled:opacity-40"
          >
            Create workspace
          </button>
        </div>
      </ModalOverlay>

      {/* Sign out confirm */}
      <ConfirmDialog
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
        title="Sign out of Locally inc.?"
        description="You can sign back in at any time with jane@locally.inc. Demo data stays intact."
        confirmLabel="Sign out"
        destructive
        onConfirm={() => ui.toast('Signed out (demo mode stays active)')}
      />
    </aside>
  );
}
