import { useEffect, useState, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { AskRunePage, ChatDrawer, type ChatSession } from './pages/AskRune';
import { DashboardHomePage } from './pages/DashboardHome';
import { InboxPage, MessagesPage, EmailsPage, MemoryPage } from './pages/Lists';
import { NotesPage } from './pages/Notes';
import {
  LeadsPage, CustomersPage, QuotesPage, ContractsPage, NetworkPage, HelpdeskPage,
  DocumentsPage, WorkflowsPage, InvoicesPage, BalancesPage, TransactionsPage,
} from './pages/Tables';
import { TasksPage, MeetingsPage, WhiteboardsPage, AppsPage, SettingsPage } from './pages/MorePages';
import {
  ThemesDialog, AddAgentDialog, NewTaskDialog, AppDetailDrawer, type ThemeState,
} from './dialogs';
import { Sidebar } from './components/Sidebar';
import { PromoBanner } from './components/Chrome';
import {
  CommandPalette, HelpDrawer, InviteTeamWizard, KeyboardShortcutsDialog, QuickChatModal,
} from './components/GlobalOverlays';
import { AppUIProvider, useCreateAppUIState, type TaskDraft } from './uiContext';

const TITLES: Record<string, string> = {
  '/': 'Ask Rune · Accordee',
  '/home': 'Dashboard · Accordee',
  '/inbox': 'Inbox · Accordee',
  '/messages': 'Messages · Accordee',
  '/emails': 'Emails · Accordee',
  '/meetings': 'Meetings · Accordee',
  '/tasks': 'Tasks · Accordee',
  '/notes': 'Notes · Accordee',
  '/whiteboards': 'Whiteboards · Accordee',
  '/leads': 'Leads · Accordee',
  '/customers': 'Customers · Accordee',
  '/quotes': 'Quotes · Accordee',
  '/contracts': 'Contracts · Accordee',
  '/network': 'Network · Accordee',
  '/helpdesk': 'Helpdesk · Accordee',
  '/documents': 'Documents · Accordee',
  '/workflows': 'Workflows · Accordee',
  '/invoices': 'Invoices · Accordee',
  '/balances': 'Balances · Accordee',
  '/transactions': 'Transactions · Accordee',
  '/apps': 'App Library · Accordee',
  '/memory': 'Memory · Accordee',
  '/settings/general': 'General · Settings · Accordee',
};

export default function App() {
  const [route, setRoute] = useState(() => {
    if (window.location.pathname && window.location.pathname !== '/') return window.location.pathname;
    try {
      const saved = window.localStorage.getItem('accordee.startPage');
      if (saved && saved.startsWith('/')) return saved;
    } catch { /* ignore */ }
    return '/';
  });
  const [collapsed, setCollapsed] = useState(false);
  const [bannerOpen, setBannerOpen] = useState(true);
  const [theme, setTheme] = useState<ThemeState>({
    appearance: 'light',
    accent: 'neutral',
    density: 'comfortable',
    layout: 'classic',
  });
  const [themesOpen, setThemesOpen] = useState(false);
  const [addAgentOpen, setAddAgentOpen] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [newTaskPreset, setNewTaskPreset] = useState<TaskDraft | null>(null);
  const [chat, setChat] = useState<ChatSession | null>(null);
  const [quickChat, setQuickChat] = useState<{ agentId: string; prompt?: string } | null>(null);
  const [appName, setAppName] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [cmdKOpen, setCmdKOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const navigate = (path: string) => {
    setRoute(path);
    window.history.pushState({}, '', path);
    const title = TITLES[path] ?? (path.startsWith('/settings') ? 'Settings · Accordee' : undefined);
    if (title) document.title = title;
  };

  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname || '/';
      setRoute(path);
      const title = TITLES[path];
      if (title) document.title = title;
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const dark =
        theme.appearance === 'dark' ||
        (theme.appearance === 'system' && media.matches);
      root.classList.toggle('dark', dark);
      root.dataset.accent = theme.accent;
      root.dataset.density = theme.density;
    };
    applyTheme();
    if (theme.layout === 'rail') setCollapsed(true);
    else if (theme.layout === 'classic') setCollapsed(false);
    if (theme.appearance === 'system') {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const uiValue = useCreateAppUIState({
    route,
    navigate,
    setToast,
    theme,
    setThemeRaw: setTheme,
    setThemesOpen,
    setAddAgentOpen,
    setNewTaskPreset,
    setNewTaskOpen,
    setAppName,
    setChat,
    setQuickChat,
    setHelpOpen,
    setCmdKOpen,
    setInviteOpen,
    setShortcutsOpen,
  });

  const askRune = (
    <AskRunePage
      onOpenChat={setChat}
      onAddAgent={() => setAddAgentOpen(true)}
      onNewTask={() => { setNewTaskPreset(null); setNewTaskOpen(true); }}
      onOpenApp={setAppName}
    />
  );

  const pages: Record<string, ReactNode> = {
    '/': askRune,
    '/home': <DashboardHomePage />,
    '/inbox': <InboxPage />,
    '/messages': <MessagesPage />,
    '/emails': <EmailsPage />,
    '/meetings': <MeetingsPage />,
    '/tasks': <TasksPage />,
    '/notes': <NotesPage />,
    '/whiteboards': <WhiteboardsPage />,
    '/leads': <LeadsPage />,
    '/customers': <CustomersPage />,
    '/quotes': <QuotesPage />,
    '/contracts': <ContractsPage />,
    '/network': <NetworkPage />,
    '/helpdesk': <HelpdeskPage />,
    '/documents': <DocumentsPage />,
    '/workflows': <WorkflowsPage />,
    '/invoices': <InvoicesPage />,
    '/balances': <BalancesPage />,
    '/transactions': <TransactionsPage />,
    '/apps': <AppsPage onOpenApp={setAppName} />,
    '/memory': <MemoryPage />,
  };

  const page = pages[route] ?? askRune;
  const isSettings = route.startsWith('/settings');
  const settingsSlug = isSettings ? route.replace(/^\/settings\/?/, '') || 'general' : 'general';

  return (
    <AppUIProvider value={uiValue}>
      <div className="flex h-full w-full flex-col overflow-hidden bg-appBg">
        <PromoBanner open={bannerOpen} onClose={() => setBannerOpen(false)} />
        {isSettings ? (
          <SettingsPage initialSection={settingsSlug} onBack={() => navigate('/')} />
        ) : (
          <div className="app-frame relative flex min-h-0 flex-1 bg-sidebarBg py-2 pr-2">
            <Sidebar
              route={route}
              collapsed={collapsed}
              onToggleCollapse={() => setCollapsed((c) => !c)}
              onNavigate={navigate}
              onThemes={() => setThemesOpen(true)}
              onProfile={() => setToast('Signed in as Jane Moore')}
            />
            <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-panel border border-border bg-appBg">
              {page}
              {chat && (
                <ChatDrawer
                  session={chat}
                  onClose={() => setChat(null)}
                  onNewTask={() => { setNewTaskPreset(null); setNewTaskOpen(true); }}
                />
              )}
            </main>
          </div>
        )}

        <ThemesDialog
          open={themesOpen}
          theme={theme}
          onChange={(next) => setTheme((prev) => ({ ...prev, ...next }))}
          onClose={() => setThemesOpen(false)}
        />
        <AddAgentDialog
          open={addAgentOpen}
          onClose={() => setAddAgentOpen(false)}
          onCreated={(agent) => {
            uiValue.addCustomAgent({
              id: agent.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString(36),
              name: agent.name,
              role: agent.role,
              colors: agent.colors,
              model: agent.model,
              tone: agent.tone,
            });
            setAddAgentOpen(false);
            setToast(`Agent "${agent.name}" created`);
          }}
        />
        <NewTaskDialog
          open={newTaskOpen}
          preset={newTaskPreset}
          onClose={() => setNewTaskOpen(false)}
          onCreated={(task) => {
            uiValue.pushCreatedTask(task);
            setNewTaskOpen(false);
            setToast(`Task "${task.title}" added`);
          }}
        />
        <AppDetailDrawer appName={appName} onClose={() => setAppName(null)} />
        <CommandPalette open={cmdKOpen} onClose={() => setCmdKOpen(false)} />
        <QuickChatModal state={quickChat} onClose={() => setQuickChat(null)} />
        <HelpDrawer open={helpOpen} onClose={() => setHelpOpen(false)} />
        <InviteTeamWizard open={inviteOpen} onClose={() => setInviteOpen(false)} />
        <KeyboardShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

        {toast && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-lg bg-brand px-4 py-3 text-brandFg shadow-xl animate-[toast-in_.28s_cubic-bezier(.16,1,.3,1)_both]"
          >
            <Check className="size-4 shrink-0" />
            <span className="text-label">{toast}</span>
          </div>
        )}
      </div>
    </AppUIProvider>
  );
}
