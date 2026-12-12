import React, { useEffect, useRef, useState } from 'react';
import {
  AtSign, CirclePlus, Copy, Download, Expand, FileSearch, History, Mail, Maximize2, Mic, MoreHorizontal,
  FastForward, PanelRight, Plus, RefreshCw, RotateCcw, Search, SendHorizontal, Settings2, Share, Share2, SquareCode, Star, ThumbsUp, X,
  MessageSquare, CornerDownLeft, FileText, ChevronRight,
} from 'lucide-react';
import { PageHeader, QuickChatBtn, GhostBtn } from '../components/Chrome';
import { HeaderAvatarStack, ModelDots, Petal, TagPill } from '../components/primitives';
import { AGENTS, APPS, EXAMPLES, PREVIOUS_CHATS, type AgentId } from '../data';

/* ---------------- Chat composer (shared: hero glow + drawer plain) ---------------- */
export function ChatComposer({ glow, placeholder, onSend, tall }: {
  glow?: boolean; placeholder?: string; onSend?: (text: string) => void; tall?: boolean;
}) {
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const [exIdx, setExIdx] = useState(0);
  useEffect(() => {
    if (text) return;
    const t = setInterval(() => setExIdx(i => (i + 1) % EXAMPLES.length), 4500);
    return () => clearInterval(t);
  }, [text]);
  const ready = text.trim().length > 0;
  const submit = () => { if (ready) { onSend?.(text.trim()); setText(''); } };
  return (
    <div className={`relative flex w-full flex-col ${glow ? 'chatbox-glow rounded-2xl' : 'rounded-xl border border-border bg-appBg'} ${focused ? 'chatbox-focus' : 'chatbox-idle'}`}
      style={{ transition: 'box-shadow .2s cubic-bezier(.16,1,.3,1), background-color .3s, border-color .3s' }}>
      <div className={`relative ${tall ? 'min-h-[52px]' : 'min-h-[44px]'} px-4 pt-3.5`}>
        {!text && (
          <div className="pointer-events-none absolute left-4 top-3.5 flex items-center gap-2 text-body leading-6 text-textMuted">
            <span key={exIdx} className="block animate-[ex-swap_600ms_cubic-bezier(.16,1,.3,1)_both]">
              {placeholder ?? <>Example: {EXAMPLES[exIdx]}</>}
            </span>
            {glow && <KbdTab />}
          </div>
        )}
        <textarea value={text} onChange={e => setText(e.target.value)}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }}
          rows={tall ? 2 : 1}
          className="relative w-full resize-none bg-transparent text-body leading-6 text-textPrimary outline-none" aria-label="Message" />
      </div>
      <div className={`flex items-center gap-1 px-3 pb-3 ${glow ? 'pt-[5px]' : ''}`}>
        <button className="flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-textPrimary" aria-label="Add"><Plus className="size-4" /></button>
        <button className="flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-textPrimary" aria-label="Mention"><AtSign className="size-4" /></button>
        <span className="mx-1 h-4 w-px bg-border" />
        <button className="flex h-7 items-center gap-1.5 rounded-md px-1.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
          <SquareCode className="size-3.5" /> Skills
        </button>
        <button className="flex h-7 items-center gap-2 rounded-md px-1.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
          <ModelDots /> Model Fusion
        </button>
        <div className="flex-1" />
        <button className="flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-textPrimary" aria-label="Dictate"><Mic className="size-4" /></button>
        <button data-send data-ready={ready} onClick={submit} aria-label="Send"
          className="flex size-7 items-center justify-center rounded-md transition-colors duration-200">
          <SendHorizontal className="size-3.5 -translate-x-px translate-y-px" strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}
function KbdTab() {
  return <span className="box-border flex h-4 items-center rounded-[4px] border border-border px-1 text-micro leading-4 text-textMuted">Tab</span>;
}

/* ---------------- Agent chat drawer ---------------- */
export interface ChatSession { title: string; agent: AgentId; userText: string; reply: string; tools: number; attachment?: string }
export const DEMO_CHAT: ChatSession = {
  title: 'Quarterly sales report', agent: 'rune',
  userText: 'The first one. Can you whip up the quarterly sales report using the data we have for this company?',
  reply: 'the quarterly sales report for Acme Corp has been successfully generated and is available in PDF format.',
  tools: 1, attachment: 'Quarterly sales report for Acme Corp.pdf',
};
export function genericChat(title: string, agent: AgentId): ChatSession {
  return {
    title: title.length > 34 ? title.slice(0, 34) + '…' : title, agent,
    userText: title.endsWith('?') ? title : title + '.',
    reply: `I’ve looked through your workspace for “${title}” and put together the key points below. Tell me if you’d like this turned into a task, a note, or an email.`,
    tools: 2,
  };
}

export function ChatDrawer({ session, onClose, onNewTask }: { session: ChatSession; onClose: () => void; onNewTask: () => void }) {
  const [extra, setExtra] = useState<string[]>([]);
  const agent = AGENTS.find(a => a.id === session.agent) ?? AGENTS[0];
  const push = (t: string) => setExtra(x => [...x, t]);
  return (
    <div className="chat-drawer absolute inset-y-0 right-0 z-30 flex w-[612px] max-w-full flex-col border-l border-border bg-appBg shadow-[-16px_0_40px_-16px_#00000026]"
      style={{ animation: 'mv-from-right .28s cubic-bezier(.16,1,.3,1) both' }}>
      <header className="flex h-toolbar shrink-0 items-center gap-2 border-b border-border px-4">
        <Petal agent={session.agent} size={14} />
        <span className="text-textMuted text-body">Agent</span><span className="text-textMuted">/</span>
        <span className="text-body text-textSecondary">{agent.name}</span><span className="text-textMuted">/</span>
        <span className="truncate text-body font-medium text-textPrimary">{session.title}</span>
        <div className="flex-1" />
        <GhostBtn><Star className="size-4" /> Favorite</GhostBtn>
        <span className="h-5 w-px bg-border" />
        <button className="text-textMuted hover:text-textPrimary" aria-label="Panel"><PanelRight className="size-4" /></button>
        <button onClick={onClose} className="text-textMuted hover:text-textPrimary" aria-label="Close chat"><X className="size-4" /></button>
      </header>
      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto px-6 py-5">
        <div className="mb-3 flex justify-end gap-0.5 text-textMuted">
          <button className="flex size-7 items-center justify-center rounded-md hover:bg-panelBg" aria-label="Copy"><Copy className="size-3.5" /></button>
          <button className="flex size-7 items-center justify-center rounded-md hover:bg-panelBg" aria-label="Good response"><ThumbsUp className="size-3.5" /></button>
          <button className="flex size-7 items-center justify-center rounded-md hover:bg-panelBg" aria-label="Retry"><RotateCcw className="size-3.5" /></button>
        </div>
        <div className="flex flex-col gap-5" style={{ animation: 'msg-slide-up .24s cubic-bezier(.16,1,.3,1) both' }}>
          <div className="max-w-[85%] self-end rounded-xl bg-panelBg px-4 py-[13px] text-body leading-7 text-textPrimary">{session.userText}</div>
          <button className="flex items-center gap-1.5 self-start text-caption text-textMuted hover:text-textPrimary">
            <Petal agent={session.agent} size={14} /> {session.tools} tool{session.tools === 1 ? '' : 's'} used <ChevronRight className="size-3" />
          </button>
          <p className="text-body leading-7 text-textPrimary" style={{ animation: 'ai-appear .28s cubic-bezier(.16,1,.3,1) both' }}>
            {extra.length === 0 && session.attachment ? `The quarterly sales report for Acme Corp has been successfully generated and is available in PDF format.` : `Putting it together: ${session.reply}`}
          </p>
          {session.attachment && (
            <div className="rounded-panel border border-border p-4">
              <div className="flex gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#fffaeb] text-[#dc6803]"><FileText className="size-4" /></span>
                <div className="min-w-0">
                  <div className="truncate text-label font-medium text-textPrimary">{session.attachment}</div>
                  <p className="mt-1 text-caption leading-4 text-textMuted">Explore your Stripe data thoroughly to uncover vital insights that can shape your business strategies. By analyzing trends and patterns, you can make informed decisions.</p>
                </div>
              </div>
              <div className="mt-3 flex justify-end gap-2">
                <button className="inline-flex h-control items-center gap-1.5 rounded-md border border-border px-2.5 text-label hover:bg-panelBg"><Share2 className="size-3.5" /> Share</button>
                <button className="inline-flex h-control items-center gap-1.5 rounded-md bg-brand px-2.5 text-label font-medium text-brandFg hover:opacity-90"><Download className="size-3.5" /> Download</button>
              </div>
            </div>
          )}
          {extra.map((m, i) => (
            <React.Fragment key={i}>
              <div className="max-w-[85%] self-end rounded-xl bg-panelBg px-4 py-3 text-body leading-[22px]">{m}</div>
              <p className="text-body leading-6" style={{ animation: 'ai-appear .28s cubic-bezier(.16,1,.3,1) both' }}>Done — I’ve drafted that for you and kept the wording in your tone. Want me to turn it into a note on the customer?</p>
            </React.Fragment>
          ))}
        </div>
        <div className="mt-8">
          <div className="mb-2 text-label text-textMuted">Conversation suggestions:</div>
          {['Update contract liability time range to 5.5 years', 'Draft updated description for Acme Corp'].map(s => (
            <button key={s} onClick={() => push(s)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
              <CornerDownLeft className="size-3.5 shrink-0 text-textMuted" /> <span className="grow truncate">{s}</span> <Petal agent={session.agent} size={14} />
            </button>
          ))}
        </div>
      </div>
      <div className="shrink-0 px-4 pb-4 pt-2">
        <ChatComposer placeholder="Example: Draft a follow-up email from this" onSend={push} />
      </div>
    </div>
  );
}

/* ---------------- Ask Rune page ---------------- */
export function AskRunePage({ onOpenChat, onAddAgent, onNewTask, onOpenApp }: {
  onOpenChat: (s: ChatSession) => void; onAddAgent: () => void; onNewTask: () => void; onOpenApp: (name: string) => void;
}) {
  const [agentId, setAgentId] = useState<AgentId>('rune');
  const [extraAgents, setExtraAgents] = useState<AgentId[]>([]);
  const agent = AGENTS.find(a => a.id === agentId) ?? AGENTS[0];
  const allAgents = [...AGENTS];
  void extraAgents;
  const byName = (names: string[]) => names.map(n => APPS.find(a => a.name === n)!);
  const suggested = byName(['Stripe MCP', 'Slack', 'Google Calendar', 'Microsoft Excel']);
  const moreApps = byName(['Notion', 'Email inbox', 'Jira Work Management', 'Linear']);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        title={<>
          <Petal agent="rune" size={16} />
          <span className="text-textMuted">Agent</span><span className="text-textMuted">/</span>
          <span className="font-medium">Ask {agent.name}</span>
        </>}
        right={<>
          <QuickChatBtn />
          <GhostBtn><History className="size-4" /> Memory</GhostBtn>
          <GhostBtn><Share className="size-4" /> Share</GhostBtn>
          <span className="h-5 w-px bg-border" />
          <HeaderAvatarStack />
          <button className="text-textMuted hover:text-textPrimary" aria-label="Help"><span className="flex size-4 items-center justify-center rounded-full border border-current text-[10px] leading-none">?</span></button>
        </>}
      />
      {/* Agent tabs */}
      <div className="flex h-tabbar shrink-0 items-center gap-1 border-b border-border px-2">
        {allAgents.map(a => (
          <button key={a.id} onClick={() => setAgentId(a.id)}
            className={`flex h-control items-center gap-1.5 rounded-md px-2.5 text-label whitespace-nowrap ${a.id === agentId ? 'bg-panelBg font-medium text-textPrimary' : 'text-textSecondary hover:text-textPrimary'}`}>
            <Petal agent={a.id} size={16} /> {a.name}
          </button>
        ))}
        <span className="mx-1.5 h-4 w-px bg-border" />
        <GhostBtn onClick={onAddAgent}><Plus className="size-4" /> Add Agent</GhostBtn>
        <div className="flex-1" />
        <GhostBtn><RefreshCw className="size-3.5" /> Start from scratch</GhostBtn>
        <GhostBtn><Settings2 className="size-3.5" /> Settings</GhostBtn>
        <button className="flex size-control items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary" aria-label="More"><MoreHorizontal className="size-4" /></button>
      </div>

      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[1188px] px-4 pb-10 pt-[67px]">
          <div className="flex flex-col items-center">
            <span className="mb-[30px] flex animate-[nw-pop_500ms_cubic-bezier(.16,1,.3,1)_both]">
              {agentId === 'rune' ? (
                <img src="/petal-rune.png" alt="" className="size-[46px] shrink-0 animate-[nw-spin_24s_linear_infinite] motion-reduce:animate-none" />
              ) : (
                <span className="block animate-[nw-spin_24s_linear_infinite] motion-reduce:animate-none"><Petal agent={agentId} size={46} /></span>
              )}
            </span>
            <h1 className="text-center font-serif text-[32px] font-normal leading-[38px] tracking-[-0.01em] text-textPrimary">Good morning, Jane</h1>
            <p className="mt-2 text-center text-label leading-5 text-textMuted">I’m {agent.name}, where should we start today?</p>
          </div>

          <div className="mx-auto mt-8 w-[672px] max-w-full">
            <ChatComposer glow tall onSend={(t) => onOpenChat({ title: t.length > 32 ? t.slice(0, 32) + '…' : t, agent: agentId, userText: t, reply: `I’ve checked your workspace records for that. Here’s what I found — want me to draft the follow-up or turn it into a task?`, tools: 3 })} />
          </div>

          <div className="mt-[25px] flex flex-wrap items-center justify-center gap-2">
            <ChipBtn icon={<MessageSquare className="size-3.5" />} onClick={() => onOpenChat(genericChat('Message someone about their renewal', agentId))}>Message someone</ChipBtn>
            <ChipBtn icon={<FastForward className="size-3.5" />} onClick={() => onOpenChat(genericChat('Summarise contract CT-1021', agentId))}>Summarise contract</ChipBtn>
            <ChipBtn icon={<Mail className="size-3.5" />} onClick={() => onOpenChat(genericChat('Email customer about their overdue invoice', agentId))}>Email customer</ChipBtn>
            <ChipBtn icon={<CirclePlus className="size-3.5" />} onClick={onNewTask}>Add note</ChipBtn>
          </div>

          {/* Previous chats */}
          <div className="mt-[65px]">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-label font-medium text-textPrimary">Previous chats</div>
              <div className="flex items-center gap-1">
                <GhostBtn><RefreshCw className="size-3.5" /> Refresh</GhostBtn>
                <span className="h-4 w-px bg-border" />
                <GhostBtn><Maximize2 className="size-3.5" /> Expand</GhostBtn>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {PREVIOUS_CHATS.map((c, i) => (
                <button key={c.title} onClick={() => onOpenChat(i === 0 ? DEMO_CHAT : genericChat(c.title, c.agents[0]))}
                  className="flex h-[70px] flex-col rounded-panel border border-border bg-appBg p-3 text-left hover:border-textMuted/40">
                  <span className="mb-2 flex items-center gap-1">
                    {c.agents.map(a => <Petal key={a} agent={a} size={14} />)}
                  </span>
                  <span className="truncate text-label leading-5 text-textSecondary">{c.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Suggested applications */}
          <div className="mt-7">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-label font-medium text-textPrimary">Suggested applications</div>
              <div className="flex items-center gap-1">
                <GhostBtn><Search className="size-3.5" /> Search</GhostBtn>
                <span className="h-4 w-px bg-border" />
                <GhostBtn><Maximize2 className="size-3.5" /> Expand</GhostBtn>
              </div>
            </div>
            <AppCardRow apps={suggested} onOpenApp={onOpenApp} />
            <div className="mt-3"><AppCardRow apps={moreApps} onOpenApp={onOpenApp} /></div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ChipBtn({ children, icon, onClick }: { children: React.ReactNode; icon: React.ReactNode; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="inline-flex h-button items-center gap-1.5 rounded-md border border-border bg-appBg px-2.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary">
      <span className="text-textMuted">{icon}</span>{children}
    </button>
  );
}

export function AppCardRow({ apps, onOpenApp }: { apps: typeof APPS; onOpenApp: (name: string) => void }) {
  return (
    <div className="grid grid-cols-4 gap-3">
      {apps.map(a => (
        <button key={a.name} onClick={() => onOpenApp(a.name)} className="rounded-panel border border-border bg-appBg p-4 text-left hover:border-textMuted/40">
          <div className="flex items-center gap-2">
            {a.icon ? (
              <img src={a.icon} alt="" className="size-8 shrink-0 rounded-lg object-cover" />
            ) : (
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: `hsl(${a.hue} 65% 55%)` }}>
                <AppGlyph name={a.name} />
              </span>
            )}
            <span className="min-w-0 flex-1 truncate text-label font-medium text-textPrimary">{a.name}</span>
            {a.tag && <TagPill>{a.tag}</TagPill>}
          </div>
          <p className="mt-3 line-clamp-2 text-caption leading-4 text-textMuted">{a.desc}</p>
        </button>
      ))}
    </div>
  );
}

export function AppGlyph({ name }: { name: string }) {
  const initial = name.replace(/^Microsoft /, 'M').replace(/^Google /, 'G')[0];
  if (name === 'Email inbox') return <Mail className="size-4" />;
  return <span className="text-label font-semibold leading-none">{initial}</span>;
}
export { Expand };
