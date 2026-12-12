import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AGENTS, APPS, type AgentId } from './data';
import type { ThemeState } from './dialogs';
import type { ChatSession } from './pages/AskRune';

export interface CustomAgent {
  id: string;
  name: string;
  role: string;
  colors: readonly string[];
  model?: string;
  tone?: string;
}

export interface WorkspaceItem {
  id: string;
  name: string;
  avatar: string;
}

export interface TaskDraft {
  title?: string;
  company?: string;
  linked?: string;
  dueIdx?: number;
}

export interface CreatedTaskPayload {
  title: string;
  company: string;
  linked: string;
  due: string;
  dueTone: 'red' | 'orange' | 'grey';
  owner: string;
  group: string;
}

export type PresenceStatus = 'online' | 'away' | 'dnd';

export const INITIAL_WORKSPACES: WorkspaceItem[] = [
  { id: 'locally', name: 'Locally inc.', avatar: 'avatar-01' },
  { id: 'horizon', name: 'Horizon Sol.', avatar: 'mesh-g2' },
  { id: 'innovative', name: 'Innovative Tech', avatar: 'mesh-g3' },
  { id: 'pinnacle', name: 'Pinnacle', avatar: 'mesh-g1' },
  { id: 'frontier', name: 'Frontier Corp.', avatar: 'mesh-g5' },
];

export interface AppUIContextValue {
  route: string;
  navigate: (path: string) => void;
  toast: (msg: string) => void;
  theme: ThemeState;
  setTheme: (next: Partial<ThemeState>) => void;
  openThemes: () => void;
  openAddAgent: () => void;
  openNewTask: (preset?: TaskDraft) => void;
  openAppDetail: (name: string) => void;
  openChat: (session: ChatSession) => void;
  openQuickChat: (agentId?: string, initialPrompt?: string) => void;
  openHelp: () => void;
  openCmdK: () => void;
  openInvite: () => void;
  openShortcuts: () => void;
  connectedApps: Set<string>;
  toggleConnectedApp: (name: string) => void;
  favoriteApps: Set<string>;
  toggleFavoriteApp: (name: string) => void;
  customAgents: CustomAgent[];
  addCustomAgent: (a: CustomAgent) => void;
  workspaces: WorkspaceItem[];
  activeWorkspace: WorkspaceItem;
  setActiveWorkspaceId: (id: string) => void;
  addWorkspace: (name: string) => void;
  presence: PresenceStatus;
  setPresence: (p: PresenceStatus) => void;
  sidebarHidden: Set<string>;
  toggleSidebarItem: (id: string) => void;
  resetSidebarItems: () => void;
  createdTasks: CreatedTaskPayload[];
  pushCreatedTask: (task: CreatedTaskPayload) => void;
  selectedRecordId: string | null;
  setSelectedRecordId: (id: string | null) => void;
}

const AppUIContext = createContext<AppUIContextValue | null>(null);

export function useAppUI(): AppUIContextValue {
  const ctx = useContext(AppUIContext);
  if (!ctx) throw new Error('useAppUI must be used inside AppUIProvider');
  return ctx;
}

export function getAgentMeta(id: string, customAgents: CustomAgent[]) {
  const builtIn = AGENTS.find(a => a.id === id);
  if (builtIn) {
    const roles: Record<AgentId, string> = {
      rune: 'CRM assistant',
      aether: 'Research & market intel',
      syntax: 'Data & reporting',
      theo: 'Finance & billing',
      clara: 'Customer success',
    };
    return { id: builtIn.id, name: builtIn.name, role: roles[builtIn.id], colors: builtIn.colors, builtIn: true };
  }
  const custom = customAgents.find(a => a.id === id);
  if (custom) return { ...custom, builtIn: false };
  return { id: 'rune', name: 'Rune', role: 'CRM assistant', colors: AGENTS[0].colors, builtIn: true };
}

export function AppUIProvider({
  value,
  children,
}: {
  value: AppUIContextValue;
  children: React.ReactNode;
}) {
  return <AppUIContext.Provider value={value}>{children}</AppUIContext.Provider>;
}

/** Hook used in App.tsx to create the global UI state */
export function useCreateAppUIState(opts: {
  route: string;
  navigate: (path: string) => void;
  setToast: (msg: string | null) => void;
  theme: ThemeState;
  setThemeRaw: React.Dispatch<React.SetStateAction<ThemeState>>;
  setThemesOpen: (v: boolean) => void;
  setAddAgentOpen: (v: boolean) => void;
  setNewTaskPreset: (p: TaskDraft | null) => void;
  setNewTaskOpen: (v: boolean) => void;
  setAppName: (n: string | null) => void;
  setChat: (s: ChatSession | null) => void;
  setQuickChat: (q: { agentId: string; prompt?: string } | null) => void;
  setHelpOpen: (v: boolean) => void;
  setCmdKOpen: (v: boolean) => void;
  setInviteOpen: (v: boolean) => void;
  setShortcutsOpen: (v: boolean) => void;
}): AppUIContextValue {
  const [connectedApps, setConnectedApps] = useState<Set<string>>(
    () => new Set(APPS.filter(a => a.connected).map(a => a.name)),
  );
  const [favoriteApps, setFavoriteApps] = useState<Set<string>>(() => new Set(['Stripe MCP']));
  const [customAgents, setCustomAgents] = useState<CustomAgent[]>([]);
  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>(INITIAL_WORKSPACES);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState('locally');
  const [presence, setPresence] = useState<PresenceStatus>('online');
  const [sidebarHidden, setSidebarHidden] = useState<Set<string>>(() => new Set());
  const [createdTasks, setCreatedTasks] = useState<CreatedTaskPayload[]>([]);
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);

  const toast = useCallback((msg: string) => opts.setToast(msg), [opts]);

  const toggleConnectedApp = useCallback((name: string) => {
    setConnectedApps(prev => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
        opts.setToast(`Disconnected ${name}`);
      } else {
        next.add(name);
        opts.setToast(`Connected ${name}`);
      }
      return next;
    });
  }, [opts]);

  const toggleFavoriteApp = useCallback((name: string) => {
    setFavoriteApps(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }, []);

  const addCustomAgent = useCallback((a: CustomAgent) => {
    setCustomAgents(prev => [...prev, a]);
  }, []);

  const addWorkspace = useCallback((name: string) => {
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString(36);
    const meshes = ['mesh-g1', 'mesh-g2', 'mesh-g3', 'mesh-g4', 'mesh-g5', 'mesh-g6'];
    const ws: WorkspaceItem = { id, name, avatar: meshes[Math.floor(Math.random() * meshes.length)] };
    setWorkspaces(prev => [...prev, ws]);
    setActiveWorkspaceId(id);
    opts.setToast(`Switched to ${name}`);
  }, [opts]);

  const toggleSidebarItem = useCallback((id: string) => {
    setSidebarHidden(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const resetSidebarItems = useCallback(() => {
    setSidebarHidden(new Set());
    opts.setToast('Sidebar reset to defaults');
  }, [opts]);

  const pushCreatedTask = useCallback((task: CreatedTaskPayload) => {
    setCreatedTasks(prev => [task, ...prev]);
  }, []);

  const activeWorkspace = workspaces.find(w => w.id === activeWorkspaceId) ?? workspaces[0];

  // Global keyboard shortcuts: ⌘K (Command Palette), ⌘Y (Agents), ⌘F (focus page search)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        opts.setCmdKOpen(true);
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        opts.navigate('/');
      } else if (mod && e.key.toLowerCase() === 'f') {
        const searchEl = document.querySelector<HTMLInputElement>('header input[data-page-search="true"]');
        if (searchEl) {
          e.preventDefault();
          searchEl.focus();
          searchEl.select();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [opts]);

  return {
    route: opts.route,
    navigate: opts.navigate,
    toast,
    theme: opts.theme,
    setTheme: next => opts.setThemeRaw(prev => ({ ...prev, ...next })),
    openThemes: () => opts.setThemesOpen(true),
    openAddAgent: () => opts.setAddAgentOpen(true),
    openNewTask: preset => {
      opts.setNewTaskPreset(preset ?? null);
      opts.setNewTaskOpen(true);
    },
    openAppDetail: name => opts.setAppName(name),
    openChat: s => opts.setChat(s),
    openQuickChat: (agentId = 'rune', prompt) => opts.setQuickChat({ agentId, prompt }),
    openHelp: () => opts.setHelpOpen(true),
    openCmdK: () => opts.setCmdKOpen(true),
    openInvite: () => opts.setInviteOpen(true),
    openShortcuts: () => opts.setShortcutsOpen(true),
    connectedApps,
    toggleConnectedApp,
    favoriteApps,
    toggleFavoriteApp,
    customAgents,
    addCustomAgent,
    workspaces,
    activeWorkspace,
    setActiveWorkspaceId: id => {
      setActiveWorkspaceId(id);
      const ws = workspaces.find(w => w.id === id);
      if (ws) opts.setToast(`Switched to ${ws.name}`);
    },
    addWorkspace,
    presence,
    setPresence,
    sidebarHidden,
    toggleSidebarItem,
    resetSidebarItems,
    createdTasks,
    pushCreatedTask,
    selectedRecordId,
    setSelectedRecordId,
  };
}
