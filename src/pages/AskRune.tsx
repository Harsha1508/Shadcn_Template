import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AtSign, Building2, Calendar, Check, ChevronRight, CirclePlus, Copy, Database,
  Download, Expand, FastForward, FileSearch, FileText, History, LineChart, Link2, Mail,
  Maximize2, MessageSquare, Mic, Minimize2, MoreHorizontal, PanelRight, Paperclip, Plus,
  RefreshCw, RotateCcw, Search, SendHorizontal, Settings2, Share, Share2, ShieldAlert,
  Sparkles, SquareCode, Star, ThumbsUp, Upload, X, CornerDownLeft,
} from 'lucide-react';
import { PageHeader, QuickChatBtn, GhostBtn } from '../components/Chrome';
import { HeaderAvatarStack, ModelDots, PersonAvatar, Petal, TagPill } from '../components/primitives';
import { Popover, SlideDrawer } from '../components/Overlays';
import { TeamOnlinePopoverContent } from '../components/GlobalOverlays';
import { Flower, PALETTES, type ColourKey } from '../dialogs';
import { useAppUI, getAgentMeta } from '../uiContext';
import { AGENTS, APPS, CUSTOMER_NAMES, EXAMPLES, MEMORY, PREVIOUS_CHATS, type AgentId } from '../data';

/* ---------------- Shared helpers & data ---------------- */
function copyText(text: string) {
  try {
    navigator.clipboard?.writeText(text).catch(() => {});
  } catch {
    // ignore clipboard errors in restricted contexts
  }
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const TEAM_PEOPLE = [
  { name: 'Jane Moore', role: 'Workspace admin' },
  { name: 'Veronica Han', role: 'Sales lead' },
  { name: 'John Harry', role: 'Account manager' },
  { name: 'Lily Sinh Katty', role: 'Customer success' },
  { name: 'James Karen Baker', role: 'Finance' },
];

const AGENT_ROLES: Record<AgentId, string> = {
  rune: 'CRM assistant',
  aether: 'Research & market intel',
  syntax: 'Data & reporting',
  theo: 'Finance & billing',
  clara: 'Customer success',
};

const COMPOSER_SKILLS = [
  { id: 'summarise', label: 'Summarise contract', desc: 'Extract terms, renewal dates & risk', bg: '#eff8ff', fg: '#175cd3', icon: FileSearch },
  { id: 'sales', label: 'Sales report', desc: 'Compile ARR, pipeline & win rates', bg: '#ecfdf3', fg: '#067647', icon: LineChart },
  { id: 'email', label: 'Draft email', desc: 'Write tailored customer follow-ups', bg: '#f4f3ff', fg: '#6941c6', icon: Mail },
  { id: 'churn', label: 'Churn risk check', desc: 'Flag quiet or overdue accounts', bg: '#fef3f2', fg: '#b42318', icon: ShieldAlert },
  { id: 'meeting', label: 'Meeting prep', desc: 'Brief on attendees, tickets & notes', bg: '#fffaeb', fg: '#b54708', icon: Calendar },
  { id: 'forecast', label: 'Revenue forecast', desc: 'Project quarterly renewals & expansion', bg: '#fdf2fa', fg: '#c11574', icon: Sparkles },
  { id: 'enrich', label: 'Enrich company data', desc: 'Pull headcount, location & news', bg: '#f0f9ff', fg: '#026aa2', icon: Database },
];

const FUSION_MODELS = [
  { id: 'claude-opus', name: 'Claude Opus', provider: 'Anthropic', orb: 'radial-gradient(circle at 35% 30%, #f0abfc, #c084fc 55%, #818cf8)' },
  { id: 'claude-sonnet', name: 'Claude Sonnet', provider: 'Anthropic', orb: 'radial-gradient(circle at 35% 30%, #fda4af, #fb7185 55%, #f59e0b)' },
  { id: 'gpt-6', name: 'GPT-6', provider: 'OpenAI', orb: 'radial-gradient(circle at 35% 30%, #6ee7b7, #10b981 55%, #0284c7)' },
  { id: 'gemini-ultra', name: 'Gemini Ultra', provider: 'Google', orb: 'radial-gradient(circle at 35% 30%, #7dd3fc, #38bdf8 55%, #6366f1)' },
  { id: 'llama-5', name: 'Llama 5', provider: 'Meta', orb: 'radial-gradient(circle at 35% 30%, #93c5fd, #3b82f6 55%, #1d4ed8)' },
  { id: 'mistral-large', name: 'Mistral Large', provider: 'Mistral', orb: 'radial-gradient(circle at 35% 30%, #fde68a, #f97316 55%, #dc2626)' },
];

const DEFAULT_FUSION = ['claude-opus', 'claude-sonnet', 'gemini-ultra'];

const QUICK_PROMPTS = [
  'Chase overdue invoices',
  'Review upcoming renewals',
  'Prep my next meeting',
  'Draft a follow-up email',
  'Recap this week',
];

const DICTATED_LINES = [
  'Which Enterprise accounts renew within the next 60 days and have open invoices?',
  'Draft a concise renewal check-in email for Stratosphere Innovations before Friday.',
  'Summarise open support tickets for NexGen Solutions ahead of our call.',
];

/* ---------------- Chat composer (shared: hero glow + drawer plain) ---------------- */
export function ChatComposer({ glow, placeholder, onSend, tall }: {
  glow?: boolean; placeholder?: string; onSend?: (text: string) => void; tall?: boolean;
}) {
  const ui = useAppUI();
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const [exIdx, setExIdx] = useState(0);

  const [addOpen, setAddOpen] = useState(false);
  const [attachExpanded, setAttachExpanded] = useState(false);
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [skillQuery, setSkillQuery] = useState('');
  const [fusionOpen, setFusionOpen] = useState(false);

  const [activeSkills, setActiveSkills] = useState<string[]>([]);
  const [attachments, setAttachments] = useState<{ id: string; label: string; kind: 'file' | 'customer' }[]>([]);
  const [models, setModels] = useState<string[]>(DEFAULT_FUSION);
  const [recording, setRecording] = useState(false);
  const dictateIdxRef = useRef(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (text) return;
    const t = setInterval(() => setExIdx(i => (i + 1) % EXAMPLES.length), 4500);
    return () => clearInterval(t);
  }, [text]);

  const ready = text.trim().length > 0 || attachments.length > 0 || activeSkills.length > 0;
  const popSide = glow ? 'bottom' : 'top';

  const submit = (override?: string) => {
    const body = (override ?? text).trim();
    if (!body && attachments.length === 0 && activeSkills.length === 0) return;
    const skillPrefix = activeSkills.length > 0
      ? `[${activeSkills.map(id => COMPOSER_SKILLS.find(s => s.id === id)?.label ?? id).join(', ')}] `
      : '';
    const attachSuffix = attachments.length > 0
      ? ` (Attached: ${attachments.map(a => a.label).join(', ')})`
      : '';
    onSend?.(`${skillPrefix}${body || 'Review attached items'}${attachSuffix}`);
    setText('');
    setActiveSkills([]);
    setAttachments([]);
    setRecording(false);
  };

  const insertMention = (name: string) => {
    setText(prev => {
      const sep = prev.length > 0 && !prev.endsWith(' ') ? ' ' : '';
      return `${prev}${sep}@${name} `;
    });
    setMentionOpen(false);
    setMentionQuery('');
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const toggleSkill = (id: string) => {
    setActiveSkills(prev => (prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]));
  };

  const toggleModel = (id: string) => {
    setModels(prev => {
      if (prev.includes(id)) return prev.length > 1 ? prev.filter(m => m !== id) : prev;
      return [...prev, id];
    });
  };

  const addAttachment = (label: string, kind: 'file' | 'customer') => {
    setAttachments(prev => {
      if (prev.some(a => a.label === label)) return prev;
      return [...prev, { id: `${kind}-${label}-${Date.now()}`, label, kind }];
    });
  };

  const handleMicToggle = () => {
    if (!recording) {
      setRecording(true);
      ui.toast('Listening… click mic again to insert dictation');
    } else {
      setRecording(false);
      const line = DICTATED_LINES[dictateIdxRef.current % DICTATED_LINES.length];
      dictateIdxRef.current += 1;
      setText(prev => (prev ? `${prev.trim()} ${line}` : line));
      window.setTimeout(() => textareaRef.current?.focus(), 0);
    }
  };

  const filteredAgents = AGENTS.filter(a =>
    !mentionQuery || `${a.name} ${AGENT_ROLES[a.id]}`.toLowerCase().includes(mentionQuery.toLowerCase()),
  );
  const filteredPeople = TEAM_PEOPLE.filter(p =>
    !mentionQuery || `${p.name} ${p.role}`.toLowerCase().includes(mentionQuery.toLowerCase()),
  );
  const filteredSkills = COMPOSER_SKILLS.filter(s =>
    !skillQuery || `${s.label} ${s.desc}`.toLowerCase().includes(skillQuery.toLowerCase()),
  );

  return (
    <div
      className={`relative flex w-full flex-col ${glow ? 'chatbox-glow rounded-2xl' : 'rounded-xl border border-border bg-appBg'} ${focused ? 'chatbox-focus' : 'chatbox-idle'}`}
      style={{ transition: 'box-shadow .2s cubic-bezier(.16,1,.3,1), background-color .3s, border-color .3s' }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.csv,.png,.jpg,.jpeg,.md,.txt,.xlsx"
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0];
          if (f) {
            addAttachment(f.name, 'file');
            ui.toast(`Attached ${f.name}`);
          }
          e.target.value = '';
        }}
      />

      {/* Active skill / attachment chips */}
      {(activeSkills.length > 0 || attachments.length > 0 || recording) && (
        <div className="flex flex-wrap items-center gap-1.5 px-4 pt-3">
          {recording && (
            <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-[#fecdca] bg-[#fef3f2] px-2.5 text-caption font-medium text-[#b42318] dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300">
              <span className="size-2 rounded-full bg-[#f04438] animate-[dictate-pulse_1s_ease-in-out_infinite]" />
              Listening…
            </span>
          )}
          {activeSkills.map(id => {
            const sk = COMPOSER_SKILLS.find(s => s.id === id);
            if (!sk) return null;
            const Icon = sk.icon;
            return (
              <span
                key={id}
                className="inline-flex h-6 items-center gap-1.5 rounded-full border border-border bg-panelBg pl-2 pr-1.5 text-caption font-medium text-textPrimary"
              >
                <Icon className="size-3" style={{ color: sk.fg }} />
                {sk.label}
                <button
                  type="button"
                  onClick={() => toggleSkill(id)}
                  aria-label={`Remove ${sk.label}`}
                  className="flex size-4 items-center justify-center rounded-full text-textMuted hover:bg-black/10 hover:text-textPrimary dark:hover:bg-white/10"
                >
                  <X className="size-3" />
                </button>
              </span>
            );
          })}
          {attachments.map(att => (
            <span
              key={att.id}
              className="inline-flex h-6 items-center gap-1.5 rounded-full border border-border bg-appBg pl-2 pr-1.5 text-caption text-textPrimary"
            >
              {att.kind === 'file' ? <Paperclip className="size-3 text-textMuted" /> : <Building2 className="size-3 text-textMuted" />}
              <span className="max-w-[160px] truncate">{att.label}</span>
              <button
                type="button"
                onClick={() => setAttachments(prev => prev.filter(a => a.id !== att.id))}
                aria-label={`Remove ${att.label}`}
                className="flex size-4 items-center justify-center rounded-full text-textMuted hover:bg-panelBg hover:text-textPrimary"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className={`relative ${tall ? 'min-h-[52px]' : 'min-h-[44px]'} px-4 pt-3.5`}>
        {!text && (
          <div className="pointer-events-none absolute left-4 right-4 top-3.5 flex items-center gap-2 text-body leading-6 text-textMuted">
            <span key={exIdx} className="block truncate animate-[ex-swap_600ms_cubic-bezier(.16,1,.3,1)_both]">
              {placeholder ?? <>Example: {EXAMPLES[exIdx]}</>}
            </span>
            {glow && <KbdTab />}
          </div>
        )}
        <textarea
          ref={textareaRef}
          value={text}
          onChange={e => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={e => {
            if (e.key === 'Tab' && !text.trim()) {
              e.preventDefault();
              setText(EXAMPLES[exIdx]);
              return;
            }
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={tall ? 2 : 1}
          className="relative w-full resize-none bg-transparent text-body leading-6 text-textPrimary outline-none"
          aria-label="Message"
        />
      </div>

      <div className={`flex items-center gap-1 px-3 pb-3 ${glow ? 'pt-[5px]' : ''}`}>
        {/* + Add to message popover */}
        <Popover
          open={addOpen}
          onOpenChange={v => {
            setAddOpen(v);
            if (!v) setAttachExpanded(false);
          }}
          align="left"
          side={popSide}
          panelClassName="w-[280px] p-1.5"
          trigger={({ toggle, open }) => (
            <button
              type="button"
              onClick={toggle}
              className={`flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-textPrimary ${open ? 'bg-panelBg text-textPrimary' : ''}`}
              aria-label="Add"
            >
              <Plus className="size-4" />
            </button>
          )}
        >
          {close => (
            <div className="text-left">
              <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-textMuted">Add to message</div>
              <button
                type="button"
                onClick={() => {
                  close();
                  fileInputRef.current?.click();
                }}
                className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-label text-textPrimary hover:bg-panelBg"
              >
                <Upload className="size-3.5 text-textMuted" />
                <span className="truncate">Upload a file (PDF, CSV, image)</span>
              </button>
              <button
                type="button"
                onClick={() => setAttachExpanded(e => !e)}
                className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-label text-textPrimary hover:bg-panelBg"
              >
                <Building2 className="size-3.5 text-textMuted" />
                <span className="flex-1 truncate text-left">Attach a customer or contract</span>
                <ChevronRight className={`size-3.5 text-textMuted transition-transform ${attachExpanded ? 'rotate-90' : ''}`} />
              </button>
              {attachExpanded && (
                <div className="my-1 ml-2 space-y-0.5 border-l border-border pl-2">
                  {CUSTOMER_NAMES.slice(0, 5).map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        addAttachment(c, 'customer');
                        ui.toast(`Attached ${c}`);
                        close();
                      }}
                      className="flex h-7 w-full items-center justify-between rounded px-2 text-caption text-textSecondary hover:bg-panelBg hover:text-textPrimary"
                    >
                      <span className="truncate">{c}</span>
                      <Plus className="size-3 shrink-0 text-textMuted" />
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  close();
                  setMentionOpen(true);
                }}
                className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-label text-textPrimary hover:bg-panelBg"
              >
                <AtSign className="size-3.5 text-textMuted" />
                <span>Mention a teammate</span>
              </button>

              <div className="my-1.5 h-px bg-border" />
              <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-textMuted">Ask the agent to</div>
              {QUICK_PROMPTS.map(prompt => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => {
                    close();
                    submit(prompt);
                  }}
                  className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
                >
                  <Sparkles className="size-3.5 shrink-0 text-textMuted" />
                  <span className="truncate">{prompt}</span>
                </button>
              ))}
            </div>
          )}
        </Popover>

        {/* @ Mention popover */}
        <Popover
          open={mentionOpen}
          onOpenChange={v => {
            setMentionOpen(v);
            if (!v) setMentionQuery('');
          }}
          align="left"
          side={popSide}
          panelClassName="w-[272px] p-1.5"
          trigger={({ toggle, open }) => (
            <button
              type="button"
              onClick={toggle}
              className={`flex size-7 items-center justify-center rounded-md text-textSecondary hover:bg-panelBg hover:text-textPrimary ${open ? 'bg-panelBg text-textPrimary' : ''}`}
              aria-label="Mention"
            >
              <AtSign className="size-4" />
            </button>
          )}
        >
          {() => (
            <div className="text-left">
              <div className="mb-1.5 flex h-8 items-center gap-1.5 rounded-md border border-border bg-appBg px-2">
                <Search className="size-3.5 shrink-0 text-textMuted" />
                <input
                  autoFocus
                  value={mentionQuery}
                  onChange={e => setMentionQuery(e.target.value)}
                  placeholder="Search agents or people..."
                  className="w-full bg-transparent text-caption text-textPrimary outline-none placeholder:text-textMuted"
                />
              </div>
              <div className="nice-scroll max-h-[260px] overflow-y-auto">
                {filteredAgents.length > 0 && (
                  <>
                    <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-textMuted">Agents</div>
                    {filteredAgents.map(a => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => insertMention(a.name)}
                        className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left hover:bg-panelBg"
                      >
                        <Petal agent={a.id} size={15} />
                        <span className="text-label font-medium text-textPrimary">{a.name}</span>
                        <span className="ml-auto truncate text-caption text-textMuted">{AGENT_ROLES[a.id]}</span>
                      </button>
                    ))}
                  </>
                )}
                {filteredPeople.length > 0 && (
                  <>
                    <div className="mt-1 px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-textMuted">
                      People in Locally inc.
                    </div>
                    {filteredPeople.map(p => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => insertMention(p.name)}
                        className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left hover:bg-panelBg"
                      >
                        <PersonAvatar name={p.name} size={18} />
                        <span className="truncate text-label text-textPrimary">{p.name}</span>
                        <span className="ml-auto truncate text-caption text-textMuted">{p.role}</span>
                      </button>
                    ))}
                  </>
                )}
                {filteredAgents.length === 0 && filteredPeople.length === 0 && (
                  <div className="px-2 py-4 text-center text-caption text-textMuted">No matches</div>
                )}
              </div>
            </div>
          )}
        </Popover>

        <span className="mx-1 h-4 w-px bg-border" />

        {/* Skills popover */}
        <Popover
          open={skillsOpen}
          onOpenChange={v => {
            setSkillsOpen(v);
            if (!v) setSkillQuery('');
          }}
          align="left"
          side={popSide}
          panelClassName="w-[276px] p-1.5"
          trigger={({ toggle, open }) => (
            <button
              type="button"
              onClick={toggle}
              className={`flex h-7 items-center gap-1.5 rounded-md px-1.5 text-label hover:bg-panelBg hover:text-textPrimary ${
                open || activeSkills.length > 0 ? 'bg-panelBg font-medium text-textPrimary' : 'text-textSecondary'
              }`}
            >
              <SquareCode className="size-3.5" /> Skills
              {activeSkills.length > 0 && (
                <span className="flex size-4 items-center justify-center rounded-full bg-brand text-micro font-medium text-brandFg">
                  {activeSkills.length}
                </span>
              )}
            </button>
          )}
        >
          {() => (
            <div className="text-left">
              <div className="mb-1.5 flex h-8 items-center gap-1.5 rounded-md border border-border bg-appBg px-2">
                <Search className="size-3.5 shrink-0 text-textMuted" />
                <input
                  autoFocus
                  value={skillQuery}
                  onChange={e => setSkillQuery(e.target.value)}
                  placeholder="Search skills..."
                  className="w-full bg-transparent text-caption text-textPrimary outline-none placeholder:text-textMuted"
                />
              </div>
              <div className="nice-scroll max-h-[264px] space-y-0.5 overflow-y-auto">
                {filteredSkills.map(sk => {
                  const Icon = sk.icon;
                  const on = activeSkills.includes(sk.id);
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => toggleSkill(sk.id)}
                      className={`flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-panelBg ${on ? 'bg-panelBg/80' : ''}`}
                    >
                      <span
                        className="flex size-6 shrink-0 items-center justify-center rounded-md"
                        style={{ background: sk.bg, color: sk.fg }}
                      >
                        <Icon className="size-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-label font-medium text-textPrimary">{sk.label}</span>
                        <span className="block truncate text-micro text-textMuted">{sk.desc}</span>
                      </span>
                      {on && <Check className="size-3.5 shrink-0 text-textPrimary" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </Popover>

        {/* Model Fusion popover */}
        <Popover
          open={fusionOpen}
          onOpenChange={setFusionOpen}
          align="left"
          side={popSide}
          panelClassName="w-[260px] p-1.5"
          trigger={({ toggle, open }) => (
            <button
              type="button"
              onClick={toggle}
              className={`flex h-7 items-center gap-2 rounded-md px-1.5 text-label hover:bg-panelBg hover:text-textPrimary ${
                open ? 'bg-panelBg text-textPrimary' : 'text-textSecondary'
              }`}
            >
              <ModelDots /> Model Fusion
              {models.length !== DEFAULT_FUSION.length && (
                <span className="text-micro text-textMuted">({models.length})</span>
              )}
            </button>
          )}
        >
          {() => (
            <div className="text-left">
              <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-textMuted">
                Model Fusion
              </div>
              <div className="space-y-0.5">
                {FUSION_MODELS.map(m => {
                  const checked = models.includes(m.id);
                  return (
                    <label
                      key={m.id}
                      className="flex h-8 cursor-pointer items-center gap-2.5 rounded-md px-2 hover:bg-panelBg"
                    >
                      <input
                        type="checkbox"
                        className="crm-check"
                        checked={checked}
                        onChange={() => toggleModel(m.id)}
                      />
                      <span className="size-3.5 shrink-0 rounded-full" style={{ background: m.orb }} />
                      <span className="flex-1 truncate text-label text-textPrimary">{m.name}</span>
                      <span className="text-micro text-textMuted">{m.provider}</span>
                    </label>
                  );
                })}
              </div>
              <div className="mt-1.5 flex items-center justify-between border-t border-border px-2 pt-1.5 text-caption">
                <span className="text-textMuted">
                  {models.length} model{models.length === 1 ? '' : 's'} selected
                </span>
                <button
                  type="button"
                  onClick={() => setModels(DEFAULT_FUSION)}
                  className="text-textSecondary hover:text-textPrimary"
                >
                  Reset
                </button>
              </div>
            </div>
          )}
        </Popover>

        <div className="flex-1" />

        {/* Mic dictate button */}
        <button
          type="button"
          onClick={handleMicToggle}
          className={`relative flex size-7 items-center justify-center rounded-md transition-colors ${
            recording
              ? 'bg-[#fef3f2] text-[#f04438] dark:bg-red-500/20 dark:text-red-400'
              : 'text-textSecondary hover:bg-panelBg hover:text-textPrimary'
          }`}
          aria-label={recording ? 'Stop dictation' : 'Dictate'}
          aria-pressed={recording}
        >
          <Mic className="size-4" />
          {recording && (
            <span className="absolute right-1 top-1 size-1.5 rounded-full bg-[#f04438] animate-[dictate-pulse_1s_ease-in-out_infinite]" />
          )}
        </button>

        <button
          type="button"
          data-send
          data-ready={ready}
          onClick={() => submit()}
          aria-label="Send"
          className="flex size-7 items-center justify-center rounded-md transition-colors duration-200"
        >
          <SendHorizontal className="size-3.5 -translate-x-px translate-y-px" strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}

function KbdTab() {
  return <span className="box-border flex h-4 shrink-0 items-center rounded-[4px] border border-border px-1 text-micro leading-4 text-textMuted">Tab</span>;
}

/* ---------------- Agent chat drawer ---------------- */
export interface ChatSession { title: string; agent: AgentId; userText: string; reply: string; tools: number; attachment?: string }

export const DEMO_CHAT: ChatSession = {
  title: 'Quarterly sales report', agent: 'rune',
  userText: 'The first one. Can you whip up the quarterly sales report using the data we have for this company?',
  reply: 'The quarterly sales report for Acme Corp has been successfully generated and is available in PDF format.',
  tools: 3, attachment: 'Quarterly sales report for Acme Corp.pdf',
};

export function genericChat(title: string, agent: AgentId): ChatSession {
  return {
    title: title.length > 34 ? title.slice(0, 34) + '…' : title, agent,
    userText: title.endsWith('?') ? title : title + '.',
    reply: `I’ve looked through your workspace for “${title}” and put together the key points below. Tell me if you’d like this turned into a task, a note, or an email.`,
    tools: 2,
  };
}

const ALT_REPLIES = [
  'Updated summary: I cross-checked Q3 bookings, active renewals, and Stripe settlements. Revenue grew 14.2% QoQ with 96.4% on-time collection — ready to export or share with leadership.',
  'Here is a tighter version: Acme Corp closed $312,400 in Q3 across 4 contract lines, with 1 pending expansion quote (QT-1060). Let me know if you want a follow-up draft attached.',
  'Regenerated with full workspace context: all 3 quarterly metrics reconcile with Stripe MCP and Balances. Would you like me to create a follow-up task for the account owner?',
];

export function ChatDrawer({ session, onClose, onNewTask }: { session: ChatSession; onClose: () => void; onNewTask: () => void }) {
  const ui = useAppUI();
  const [extra, setExtra] = useState<string[]>([]);
  const [favorite, setFavorite] = useState(false);
  const [wide, setWide] = useState(false);
  const [copied, setCopied] = useState(false);
  const [liked, setLiked] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [toolsOpen, setToolsOpen] = useState(false);

  void onNewTask;

  useEffect(() => {
    setExtra([]);
    setRetryCount(0);
    setToolsOpen(false);
    setLiked(false);
  }, [session]);

  const agent = AGENTS.find(a => a.id === session.agent) ?? AGENTS[0];
  const push = (t: string) => setExtra(x => [...x, t]);

  const activeReply = retryCount === 0
    ? (session.attachment
      ? 'The quarterly sales report for Acme Corp has been successfully generated and is available in PDF format.'
      : `Putting it together: ${session.reply}`)
    : ALT_REPLIES[(retryCount - 1) % ALT_REPLIES.length];

  const toolCalls = useMemo(() => {
    const base = [
      { fn: session.attachment ? 'query_customers("Acme Corp")' : `search_workspace("${session.title.slice(0, 22)}")`, ms: '118ms', result: '2 matching records' },
      { fn: 'aggregate_invoices("Q3 2026")', ms: '204ms', result: '17 invoices · $186,250 open' },
      { fn: 'render_pdf_report("quarterly-sales-acme.pdf")', ms: '342ms', result: '1.4 MB generated' },
    ];
    return base.slice(0, Math.max(1, Math.min(3, session.tools)));
  }, [session]);

  const handleCopyReply = () => {
    copyText(activeReply);
    setCopied(true);
    ui.toast('Copied response to clipboard');
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadAttachment = () => {
    const filename = (session.attachment ?? 'accordee-report.md').replace(/\.pdf$/i, '') + '.md';
    const content = [
      `# ${session.attachment ?? session.title}`,
      '',
      `Generated by ${agent.name} · Accordee Workspace`,
      '',
      '## Summary',
      activeReply,
      '',
      '## Key Metrics',
      '- Quarterly Revenue: $312,400 (+14.2% QoQ)',
      '- Active Contracts: 51 live contracts',
      '- Open Receivables: $186,250 ($81,120 overdue)',
    ].join('\n');
    downloadFile(filename, content, 'text/markdown;charset=utf-8');
    ui.toast(`Downloaded ${filename}`);
  };

  return (
    <div
      className={`chat-drawer absolute inset-y-0 right-0 z-30 flex ${wide ? 'w-[820px]' : 'w-[612px]'} max-w-full flex-col border-l border-border bg-appBg shadow-[-16px_0_40px_-16px_#00000026] transition-[width] duration-300`}
      style={{ animation: 'mv-from-right .28s cubic-bezier(.16,1,.3,1) both' }}
    >
      <header className="flex h-toolbar shrink-0 items-center gap-2 border-b border-border px-4">
        <Petal agent={session.agent} size={14} />
        <span className="text-body text-textMuted">Agent</span><span className="text-textMuted">/</span>
        <span className="text-body text-textSecondary">{agent.name}</span><span className="text-textMuted">/</span>
        <span className="truncate text-body font-medium text-textPrimary">{session.title}</span>
        <div className="flex-1" />
        <GhostBtn
          onClick={() => {
            setFavorite(f => {
              const next = !f;
              ui.toast(next ? 'Added chat to Favorites' : 'Removed chat from Favorites');
              return next;
            });
          }}
        >
          <Star className={`size-4 ${favorite ? 'fill-[#f79009] text-[#f79009]' : ''}`} /> Favorite
        </GhostBtn>
        <span className="h-5 w-px bg-border" />
        <button
          type="button"
          onClick={() => setWide(w => !w)}
          title={wide ? 'Default width' : 'Expand drawer'}
          className={`flex size-7 items-center justify-center rounded-md hover:bg-panelBg ${wide ? 'bg-panelBg text-textPrimary' : 'text-textMuted hover:text-textPrimary'}`}
          aria-label="Toggle drawer width"
        >
          <PanelRight className="size-4" />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="flex size-7 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary"
          aria-label="Close chat"
        >
          <X className="size-4" />
        </button>
      </header>

      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto px-6 py-5">
        <div className="mb-3 flex justify-end gap-0.5 text-textMuted">
          <button
            type="button"
            onClick={handleCopyReply}
            className="flex size-7 items-center justify-center rounded-md hover:bg-panelBg hover:text-textPrimary"
            aria-label="Copy"
            title="Copy response"
          >
            {copied ? <Check className="size-3.5 text-[#12b76a]" /> : <Copy className="size-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setLiked(v => {
                const next = !v;
                ui.toast(next ? 'Thanks for the feedback!' : 'Feedback removed');
                return next;
              });
            }}
            className={`flex size-7 items-center justify-center rounded-md hover:bg-panelBg ${
              liked ? 'bg-panelBg text-[#175cd3] dark:text-blue-400' : 'hover:text-textPrimary'
            }`}
            aria-label="Good response"
            aria-pressed={liked}
            title="Good response"
          >
            <ThumbsUp className={`size-3.5 ${liked ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              setRetryCount(c => c + 1);
              ui.toast('Regenerated response');
            }}
            className="flex size-7 items-center justify-center rounded-md hover:bg-panelBg hover:text-textPrimary"
            aria-label="Retry"
            title="Regenerate response"
          >
            <RotateCcw className="size-3.5" />
          </button>
        </div>

        <div className="flex flex-col gap-5" style={{ animation: 'msg-slide-up .24s cubic-bezier(.16,1,.3,1) both' }}>
          <div className="max-w-[85%] self-end rounded-xl bg-panelBg px-4 py-[13px] text-body leading-7 text-textPrimary">
            {session.userText}
          </div>

          <div className="flex flex-col items-start gap-2">
            <button
              type="button"
              onClick={() => setToolsOpen(o => !o)}
              className="flex items-center gap-1.5 self-start rounded-md px-1.5 py-1 text-caption text-textMuted hover:bg-panelBg hover:text-textPrimary"
            >
              <Petal agent={session.agent} size={14} />
              <span>{session.tools} tool{session.tools === 1 ? '' : 's'} used</span>
              <ChevronRight className={`size-3 transition-transform duration-200 ${toolsOpen ? 'rotate-90' : ''}`} />
            </button>
            {toolsOpen && (
              <div
                className="w-full rounded-xl border border-border bg-panelBg/60 p-3 font-mono text-caption"
                style={{ animation: 'fade-in-up .2s cubic-bezier(.16,1,.3,1) both' }}
              >
                <div className="space-y-2">
                  {toolCalls.map(tc => (
                    <div key={tc.fn} className="flex items-center gap-2">
                      <Check className="size-3.5 shrink-0 text-[#12b76a]" />
                      <span className="min-w-0 flex-1 truncate text-textPrimary">{tc.fn}</span>
                      <span className="shrink-0 text-micro text-textMuted">{tc.result}</span>
                      <span className="shrink-0 rounded bg-appBg px-1.5 py-0.5 text-micro text-textMuted">{tc.ms}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <p
            key={retryCount}
            className="text-body leading-7 text-textPrimary"
            style={{ animation: 'ai-appear .28s cubic-bezier(.16,1,.3,1) both' }}
          >
            {activeReply}
          </p>

          {session.attachment && (
            <div className="rounded-panel border border-border p-4">
              <div className="flex gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#fffaeb] text-[#dc6803] dark:bg-amber-500/15 dark:text-amber-400">
                  <FileText className="size-4" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-label font-medium text-textPrimary">{session.attachment}</div>
                  <p className="mt-1 text-caption leading-4 text-textMuted">
                    Explore your Stripe data thoroughly to uncover vital insights that can shape your business strategies. By analyzing trends and patterns, you can make informed decisions.
                  </p>
                </div>
              </div>
              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    copyText('https://app.locally.inc/s/acme-q3-report');
                    ui.toast('Share link copied to clipboard');
                  }}
                  className="inline-flex h-control items-center gap-1.5 rounded-md border border-border px-2.5 text-label text-textPrimary hover:bg-panelBg"
                >
                  <Share2 className="size-3.5" /> Share
                </button>
                <button
                  type="button"
                  onClick={handleDownloadAttachment}
                  className="inline-flex h-control items-center gap-1.5 rounded-md bg-brand px-2.5 text-label font-medium text-brandFg hover:opacity-90"
                >
                  <Download className="size-3.5" /> Download
                </button>
              </div>
            </div>
          )}

          {extra.map((m, i) => (
            <React.Fragment key={i}>
              <div className="max-w-[85%] self-end rounded-xl bg-panelBg px-4 py-3 text-body leading-[22px] text-textPrimary">{m}</div>
              <p className="text-body leading-6 text-textPrimary" style={{ animation: 'ai-appear .28s cubic-bezier(.16,1,.3,1) both' }}>
                Done — I’ve drafted that for you and kept the wording in your tone. Want me to turn it into a note on the customer?
              </p>
            </React.Fragment>
          ))}
        </div>

        <div className="mt-8">
          <div className="mb-2 text-label text-textMuted">Conversation suggestions:</div>
          {['Update contract liability time range to 5.5 years', 'Draft updated description for Acme Corp'].map(s => (
            <button
              key={s}
              type="button"
              onClick={() => push(s)}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
            >
              <CornerDownLeft className="size-3.5 shrink-0 text-textMuted" />
              <span className="grow truncate">{s}</span>
              <Petal agent={session.agent} size={14} />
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

/* ---------------- Share Chat Popover Content ---------------- */
const SHARE_TEAM = ['Jane Moore', 'John Harry', 'Lily Sinh Katty'];

function ShareChatPopoverContent({ agentName, onClose }: { agentName: string; onClose: () => void }) {
  const ui = useAppUI();
  const [access, setAccess] = useState<'specific' | 'anyone'>('specific');
  const [invited, setInvited] = useState<string[]>(['Veronica Han']);
  const [inviteDraft, setInviteDraft] = useState('');

  const shareUrl = 'https://app.locally.inc/s/rune-9a2f';

  const togglePerson = (name: string) => {
    setInvited(prev => (prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]));
  };

  const addDraftPerson = () => {
    const clean = inviteDraft.trim();
    if (!clean) return;
    if (!invited.includes(clean)) setInvited(prev => [...prev, clean]);
    setInviteDraft('');
  };

  const exportAs = (ext: 'pdf' | 'html' | 'md') => {
    const base = `ask-${agentName.toLowerCase()}-chat`;
    if (ext === 'md') {
      downloadFile(
        `${base}.md`,
        `# Ask ${agentName} · Chat Export\n\n- Workspace: Locally inc.\n- Shared URL: ${shareUrl}\n\n## Recent Prompt\nWhich customers have overdue invoices, and who should I chase first?\n`,
        'text/markdown;charset=utf-8',
      );
    } else if (ext === 'html') {
      downloadFile(
        `${base}.html`,
        `<!doctype html><html><head><meta charset="utf-8"><title>Ask ${agentName}</title></head><body style="font-family:Inter,sans-serif;padding:24px"><h1>Ask ${agentName}</h1><p>Exported from Locally inc. workspace.</p></body></html>`,
        'text/html;charset=utf-8',
      );
    } else {
      downloadFile(
        `${base}.pdf`,
        `%PDF-1.4\n% Accordee Chat Export (${agentName})\n1 0 obj <<>> endobj\ntrailer <<>>\n%%EOF`,
        'application/pdf',
      );
    }
    ui.toast(`Exported chat as ${ext.toUpperCase()}`);
    onClose();
  };

  return (
    <div className="p-3.5 text-left">
      <div className="text-label font-medium text-textPrimary">Share chat</div>
      <p className="mt-0.5 text-caption text-textMuted">Send a link or export the conversation.</p>

      {/* Access radios */}
      <div className="mt-3 space-y-1.5">
        <button
          type="button"
          onClick={() => setAccess('specific')}
          className={`flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left transition-colors ${
            access === 'specific' ? 'border-textPrimary bg-panelBg/60' : 'border-border hover:bg-panelBg/40'
          }`}
        >
          <span className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border ${access === 'specific' ? 'border-brand' : 'border-textMuted/50'}`}>
            {access === 'specific' && <span className="size-2 rounded-full bg-brand" />}
          </span>
          <span className="min-w-0">
            <span className="block text-label font-medium text-textPrimary">Specific people</span>
            <span className="block text-micro text-textMuted">Only people you invite can open it</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setAccess('anyone')}
          className={`flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left transition-colors ${
            access === 'anyone' ? 'border-textPrimary bg-panelBg/60' : 'border-border hover:bg-panelBg/40'
          }`}
        >
          <span className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border ${access === 'anyone' ? 'border-brand' : 'border-textMuted/50'}`}>
            {access === 'anyone' && <span className="size-2 rounded-full bg-brand" />}
          </span>
          <span className="min-w-0">
            <span className="block text-label font-medium text-textPrimary">Anyone with the link</span>
            <span className="block text-micro text-textMuted">Public, no sign-in needed</span>
          </span>
        </button>
      </div>

      {/* People chip box */}
      {access === 'specific' && (
        <div className="mt-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-appBg p-1.5">
            {invited.map(name => (
              <span
                key={name}
                className="inline-flex h-6 items-center gap-1 rounded-md bg-panelBg px-2 text-caption text-textPrimary"
              >
                {name}
                <button
                  type="button"
                  onClick={() => togglePerson(name)}
                  aria-label={`Remove ${name}`}
                  className="text-textMuted hover:text-textPrimary"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
            <input
              value={inviteDraft}
              onChange={e => setInviteDraft(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  addDraftPerson();
                }
              }}
              placeholder="Add more..."
              className="min-w-[72px] flex-1 bg-transparent px-1 text-caption text-textPrimary outline-none placeholder:text-textMuted"
            />
          </div>

          <div className="mt-1.5 space-y-0.5">
            {SHARE_TEAM.map(name => {
              const selected = invited.includes(name);
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => togglePerson(name)}
                  className="flex h-7 w-full items-center gap-2 rounded-md px-2 text-left text-caption hover:bg-panelBg"
                >
                  <PersonAvatar name={name} size={18} />
                  <span className="flex-1 truncate text-textPrimary">{name}</span>
                  {selected ? (
                    <Check className="size-3.5 text-textPrimary" />
                  ) : (
                    <span className="text-micro text-textMuted">Add</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* URL preview + Copy & invite */}
      <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-border bg-panelBg/50 p-1">
        <span className="flex min-w-0 flex-1 items-center gap-1.5 pl-1.5 text-micro text-textMuted">
          <Link2 className="size-3 shrink-0" />
          <span className="truncate font-mono">{shareUrl}</span>
        </span>
        <button
          type="button"
          onClick={() => {
            copyText(shareUrl);
            ui.toast(
              access === 'anyone'
                ? 'Public link copied to clipboard'
                : `Link copied & invited ${invited.length} ${invited.length === 1 ? 'person' : 'people'}`,
            );
            onClose();
          }}
          className="inline-flex h-7 shrink-0 items-center rounded-md bg-brand px-2.5 text-caption font-medium text-brandFg hover:opacity-90"
        >
          Copy & invite
        </button>
      </div>

      {/* Export as */}
      <div className="mt-3 border-t border-border pt-2.5">
        <div className="mb-1.5 text-micro font-medium text-textMuted">Export as:</div>
        <div className="grid grid-cols-3 gap-1.5">
          {([
            { id: 'pdf' as const, label: 'PDF (.pdf)' },
            { id: 'html' as const, label: 'HTML (.html)' },
            { id: 'md' as const, label: 'Markdown (.md)' },
          ]).map(ex => (
            <button
              key={ex.id}
              type="button"
              onClick={() => exportAs(ex.id)}
              className="flex h-7 items-center justify-center rounded-md border border-border bg-appBg px-1.5 text-micro font-medium text-textSecondary hover:bg-panelBg hover:text-textPrimary"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Agent Settings SlideDrawer ---------------- */
const SETTINGS_MODELS = [
  { title: 'Auto', desc: 'Right model per request' },
  { title: 'Fast', desc: 'Quick answers & lookups' },
  { title: 'Balanced', desc: 'Drafting & summaries' },
  { title: 'Deep reasoning', desc: 'Multi-step analysis' },
];

const SETTINGS_SKILLS = [
  'Summarise contracts',
  'Draft emails',
  'Create tasks',
  'Chase invoices',
  'Research the web',
  'Analyse data & charts',
  'Update records',
  'Book meetings',
];

const SETTINGS_CONTEXT = [
  'Customers & people',
  'Contracts & tasks',
  'Balances & transactions',
  'Messages & notes',
];

interface AgentConfig {
  name: string;
  role: string;
  colourKey: ColourKey;
  model: string;
  skills: string[];
  context: string[];
}

function defaultColourForAgent(id: string, colors: readonly string[]): ColourKey {
  if (id === 'rune') return 'rainbow';
  if (id === 'aether') return 'pink';
  if (id === 'syntax') return 'mint';
  if (id === 'theo') return 'blue';
  if (id === 'clara') return 'purple';
  const match = PALETTES.find(p => p.colors[0] === colors[0]);
  return match?.key ?? 'orange';
}

function AgentSettingsDrawer({
  open,
  onClose,
  agent,
  savedConfig,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  agent: { id: string; name: string; role: string; colors: readonly string[]; builtIn: boolean };
  savedConfig?: AgentConfig;
  onSave: (cfg: AgentConfig) => void;
}) {
  const [name, setName] = useState(agent.name);
  const [role, setRole] = useState(agent.role);
  const [colourKey, setColourKey] = useState<ColourKey>(defaultColourForAgent(agent.id, agent.colors));
  const [model, setModel] = useState('Auto');
  const [skills, setSkills] = useState<string[]>(['Summarise contracts', 'Draft emails', 'Create tasks', 'Analyse data & charts']);
  const [context, setContext] = useState<string[]>([...SETTINGS_CONTEXT]);

  useEffect(() => {
    if (!open) return;
    setName(savedConfig?.name ?? agent.name);
    setRole(savedConfig?.role ?? agent.role);
    setColourKey(savedConfig?.colourKey ?? defaultColourForAgent(agent.id, agent.colors));
    setModel(savedConfig?.model ?? 'Auto');
    setSkills(savedConfig?.skills ?? ['Summarise contracts', 'Draft emails', 'Create tasks', 'Analyse data & charts']);
    setContext(savedConfig?.context ?? [...SETTINGS_CONTEXT]);
  }, [open, agent, savedConfig]);

  const activePalette = PALETTES.find(p => p.key === colourKey) ?? PALETTES[0];
  const previewColors = agent.builtIn ? agent.colors : activePalette.colors;

  const toggleSkill = (s: string) =>
    setSkills(prev => (prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]));

  const toggleContext = (c: string) =>
    setContext(prev => (prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c]));

  const FIELD_LBL = 'text-[11px] font-medium uppercase tracking-wide text-textMuted';

  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      title={`${agent.name} settings`}
      icon={<Flower colors={previewColors} size={16} />}
      widthClass="w-[440px]"
      footer={
        <div className="flex w-full items-center gap-2">
          <span className="mr-auto text-micro leading-tight text-textMuted">
            Built-in agents keep their name and colour
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-control shrink-0 items-center rounded-md px-3 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave({
                name: agent.builtIn ? agent.name : name.trim() || agent.name,
                role: role.trim() || agent.role,
                colourKey: agent.builtIn ? defaultColourForAgent(agent.id, agent.colors) : colourKey,
                model,
                skills,
                context,
              });
              onClose();
            }}
            className="inline-flex h-control shrink-0 items-center rounded-md bg-brand px-3.5 text-label font-medium text-brandFg hover:opacity-90"
          >
            Save changes
          </button>
        </div>
      }
    >
      <div className="space-y-5 p-5">
        {/* Preview card */}
        <div className="flex items-center gap-3.5 rounded-xl border border-border bg-panelBg/50 p-3.5">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-border bg-appBg shadow-xs">
            <Flower colors={previewColors} size={28} />
          </div>
          <div className="min-w-0">
            <div className="truncate text-label font-medium text-textPrimary">{agent.builtIn ? agent.name : name || agent.name}</div>
            <div className="mt-0.5 truncate text-caption text-textMuted">{role || agent.role}</div>
          </div>
          {agent.builtIn && <TagPill>Built-in</TagPill>}
        </div>

        {/* Name & Role */}
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className={FIELD_LBL}>Name</span>
            <input
              value={agent.builtIn ? agent.name : name}
              disabled={agent.builtIn}
              onChange={e => setName(e.target.value)}
              className="mt-1.5 h-9 w-full rounded-md border border-border bg-appBg px-3 text-label text-textPrimary outline-none focus:border-textMuted/50 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </label>
          <label className="block">
            <span className={FIELD_LBL}>Role</span>
            <input
              value={role}
              onChange={e => setRole(e.target.value)}
              className="mt-1.5 h-9 w-full rounded-md border border-border bg-appBg px-3 text-label text-textPrimary outline-none focus:border-textMuted/50"
            />
          </label>
        </div>

        {/* Colour picker */}
        <div>
          <span className={FIELD_LBL}>Colour</span>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {PALETTES.map(p => {
              const selected = p.key === colourKey;
              return (
                <button
                  key={p.key}
                  type="button"
                  disabled={agent.builtIn}
                  onClick={() => setColourKey(p.key)}
                  aria-label={p.label}
                  aria-pressed={selected}
                  className={`rounded-full p-0.5 transition-opacity ${
                    selected ? 'ring-2 ring-textPrimary' : 'opacity-80 hover:opacity-100'
                  } disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  <Flower colors={p.colors} size={26} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Model 2x2 grid */}
        <div>
          <span className={FIELD_LBL}>Model</span>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {SETTINGS_MODELS.map(m => {
              const selected = model === m.title;
              return (
                <button
                  key={m.title}
                  type="button"
                  onClick={() => setModel(m.title)}
                  aria-pressed={selected}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    selected ? 'border-textPrimary bg-panelBg/70' : 'border-border bg-appBg hover:border-textMuted/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-label font-medium text-textPrimary">{m.title}</span>
                    {selected && <Check className="size-3.5 shrink-0 text-textPrimary" />}
                  </div>
                  <div className="mt-0.5 text-micro text-textMuted">{m.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Skills toggle pill chips */}
        <div>
          <div className="flex items-center justify-between">
            <span className={FIELD_LBL}>Skills</span>
            <span className="rounded-full bg-panelBg px-2 py-0.5 text-micro font-medium text-textSecondary">
              {skills.length} on
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SETTINGS_SKILLS.map(s => {
              const on = skills.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSkill(s)}
                  aria-pressed={on}
                  className={`inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-caption transition-colors ${
                    on
                      ? 'border-brand bg-brand font-medium text-brandFg'
                      : 'border-border bg-appBg text-textSecondary hover:bg-panelBg hover:text-textPrimary'
                  }`}
                >
                  {on && <Check className="size-3" />}
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        {/* Context checkboxes */}
        <div>
          <span className={FIELD_LBL}>Context</span>
          <div className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border">
            {SETTINGS_CONTEXT.map(c => {
              const on = context.includes(c);
              return (
                <label
                  key={c}
                  className="flex h-10 cursor-pointer items-center justify-between px-3 text-label text-textPrimary hover:bg-panelBg/50"
                >
                  <span>{c}</span>
                  <input
                    type="checkbox"
                    className="crm-check"
                    checked={on}
                    onChange={() => toggleContext(c)}
                  />
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </SlideDrawer>
  );
}

/* ---------------- Ask Rune page ---------------- */
export function AskRunePage({ onOpenChat, onAddAgent, onNewTask, onOpenApp }: {
  onOpenChat: (s: ChatSession) => void; onAddAgent: () => void; onNewTask: () => void; onOpenApp: (name: string) => void;
}) {
  const ui = useAppUI();
  const [agentId, setAgentId] = useState<string>('rune');
  const [resetKey, setResetKey] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [agentConfigs, setAgentConfigs] = useState<Record<string, AgentConfig>>({});

  // Previous chats state
  const [chatOffset, setChatOffset] = useState(0);
  const [refreshSpin, setRefreshSpin] = useState(false);
  const [chatsExpanded, setChatsExpanded] = useState(false);

  // Suggested apps search state
  const [appSearchOpen, setAppSearchOpen] = useState(false);
  const [appSearch, setAppSearch] = useState('');

  void onNewTask;

  // Merge built-in + custom agents
  const allAgents = useMemo(() => {
    const builtIns = AGENTS.map(a => ({
      id: a.id as string,
      name: a.name,
      role: agentConfigs[a.id]?.role ?? AGENT_ROLES[a.id],
      colors: a.colors as readonly string[],
      builtIn: true,
    }));
    const customs = ui.customAgents.map(c => {
      const saved = agentConfigs[c.id];
      const pal = saved ? PALETTES.find(p => p.key === saved.colourKey)?.colors : undefined;
      return {
        id: c.id,
        name: saved?.name ?? c.name,
        role: saved?.role ?? c.role,
        colors: pal ?? c.colors,
        builtIn: false,
      };
    });
    return [...builtIns, ...customs];
  }, [ui.customAgents, agentConfigs]);

  const activeAgent = allAgents.find(a => a.id === agentId) ?? allAgents[0];
  const validAgentId: AgentId = (AGENTS.some(a => a.id === activeAgent.id) ? activeAgent.id : 'rune') as AgentId;

  // Auto-select newly created custom agent
  const prevCustomCount = useRef(ui.customAgents.length);
  useEffect(() => {
    if (ui.customAgents.length > prevCustomCount.current) {
      const newest = ui.customAgents[ui.customAgents.length - 1];
      if (newest) setAgentId(newest.id);
    }
    prevCustomCount.current = ui.customAgents.length;
  }, [ui.customAgents]);

  // Previous chats pool (4 or 8)
  const visibleChats = useMemo(() => {
    const source = chatsExpanded
      ? MEMORY.slice(0, 8).map(m => ({ title: m.title, agents: m.agents }))
      : PREVIOUS_CHATS;
    const len = source.length;
    const shift = chatOffset % len;
    return [...source.slice(shift), ...source.slice(0, shift)];
  }, [chatsExpanded, chatOffset]);

  const byName = (names: string[]) => names.map(n => APPS.find(a => a.name === n)!).filter(Boolean);
  const suggested = byName(['Stripe MCP', 'Slack', 'Google Calendar', 'Microsoft Excel']);
  const moreApps = byName(['Notion', 'Email inbox', 'Jira Work Management', 'Linear']);

  const filteredApps = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    if (!q) return null;
    return APPS.filter(a => `${a.name} ${a.desc} ${a.category}`.toLowerCase().includes(q)).slice(0, 8);
  }, [appSearch]);

  const handleStartFromScratch = () => {
    setResetKey(k => k + 1);
    ui.toast('Started a fresh conversation');
  };

  const handleRefreshChats = () => {
    setRefreshSpin(true);
    setChatOffset(o => o + 1);
    ui.toast('Refreshed previous chats');
    window.setTimeout(() => setRefreshSpin(false), 550);
  };

  const activeMeta = getAgentMeta(activeAgent.id, ui.customAgents);
  void activeMeta;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        title={
          <>
            {activeAgent.builtIn ? (
              <Petal agent={validAgentId} size={16} />
            ) : (
              <Flower colors={activeAgent.colors} size={16} />
            )}
            <span className="text-textMuted">Agent</span>
            <span className="text-textMuted">/</span>
            <span className="font-medium">Ask {activeAgent.name}</span>
          </>
        }
        right={
          <>
            <QuickChatBtn />
            <GhostBtn onClick={() => ui.navigate('/memory')}>
              <History className="size-4" /> Memory
            </GhostBtn>
            <Popover
              align="right"
              panelClassName="w-[310px]"
              trigger={({ toggle, open }) => (
                <GhostBtn onClick={toggle} className={open ? 'bg-panelBg text-textPrimary' : ''}>
                  <Share className="size-4" /> Share
                </GhostBtn>
              )}
            >
              {close => <ShareChatPopoverContent agentName={activeAgent.name} onClose={close} />}
            </Popover>
            <span className="h-5 w-px bg-border" />
            <Popover
              align="right"
              panelClassName="w-[264px]"
              trigger={({ toggle }) => (
                <button
                  type="button"
                  onClick={toggle}
                  aria-label="Team online"
                  className="rounded-full hover:opacity-85"
                >
                  <HeaderAvatarStack />
                </button>
              )}
            >
              {close => <TeamOnlinePopoverContent onClose={close} />}
            </Popover>
            <button
              type="button"
              onClick={() => ui.openHelp()}
              className="text-textMuted hover:text-textPrimary"
              aria-label="Help"
            >
              <span className="flex size-4 items-center justify-center rounded-full border border-current text-[10px] leading-none">?</span>
            </button>
          </>
        }
      />

      {/* Agent tabs */}
      <div className="flex h-tabbar shrink-0 items-center gap-1 border-b border-border px-2">
        <div className="flex min-w-0 items-center gap-1 overflow-x-auto no-scrollbar">
          {allAgents.map(a => (
            <button
              key={a.id}
              type="button"
              onClick={() => setAgentId(a.id)}
              className={`flex h-control shrink-0 items-center gap-1.5 rounded-md px-2.5 text-label whitespace-nowrap ${
                a.id === activeAgent.id ? 'bg-panelBg font-medium text-textPrimary' : 'text-textSecondary hover:text-textPrimary'
              }`}
            >
              {a.builtIn ? (
                <Petal agent={a.id as AgentId} size={16} />
              ) : (
                <Flower colors={a.colors} size={16} />
              )}
              {a.name}
            </button>
          ))}
        </div>
        <span className="mx-1.5 h-4 w-px shrink-0 bg-border" />
        <GhostBtn onClick={onAddAgent}><Plus className="size-4" /> Add Agent</GhostBtn>
        <div className="flex-1" />
        <GhostBtn onClick={handleStartFromScratch}>
          <RefreshCw className="size-3.5" /> Start from scratch
        </GhostBtn>
        <GhostBtn onClick={() => setSettingsOpen(true)}>
          <Settings2 className="size-3.5" /> Settings
        </GhostBtn>
        <Popover
          align="right"
          panelClassName="w-[200px] p-1"
          trigger={({ toggle, open }) => (
            <button
              type="button"
              onClick={toggle}
              className={`flex size-control items-center justify-center rounded-md hover:bg-panelBg hover:text-textPrimary ${
                open ? 'bg-panelBg text-textPrimary' : 'text-textMuted'
              }`}
              aria-label="More"
            >
              <MoreHorizontal className="size-4" />
            </button>
          )}
        >
          {close => (
            <div className="text-left">
              <button
                type="button"
                onClick={() => {
                  close();
                  setSettingsOpen(true);
                }}
                className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-label text-textPrimary hover:bg-panelBg"
              >
                <Settings2 className="size-3.5 text-textMuted" /> Agent settings
              </button>
              <button
                type="button"
                onClick={() => {
                  close();
                  ui.navigate('/memory');
                }}
                className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-label text-textPrimary hover:bg-panelBg"
              >
                <History className="size-3.5 text-textMuted" /> Open Memory
              </button>
              <button
                type="button"
                onClick={() => {
                  close();
                  onAddAgent();
                }}
                className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-label text-textPrimary hover:bg-panelBg"
              >
                <Plus className="size-3.5 text-textMuted" /> Add new agent
              </button>
              <div className="my-1 h-px bg-border" />
              <button
                type="button"
                onClick={() => {
                  close();
                  setAgentConfigs(prev => {
                    const next = { ...prev };
                    delete next[activeAgent.id];
                    return next;
                  });
                  ui.toast(`Reset instructions for ${activeAgent.name}`);
                }}
                className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
              >
                <RotateCcw className="size-3.5 text-textMuted" /> Reset instructions
              </button>
            </div>
          )}
        </Popover>
      </div>

      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[1188px] px-4 pb-10 pt-[67px]">
          <div className="flex flex-col items-center">
            <span
              key={`${activeAgent.id}-${resetKey}`}
              className="mb-[30px] flex animate-[nw-pop_500ms_cubic-bezier(.16,1,.3,1)_both]"
            >
              {activeAgent.id === 'rune' ? (
                <img
                  src="/petal-rune.png"
                  alt=""
                  className="size-[46px] shrink-0 animate-[nw-spin_24s_linear_infinite] motion-reduce:animate-none"
                />
              ) : activeAgent.builtIn ? (
                <span className="block animate-[nw-spin_24s_linear_infinite] motion-reduce:animate-none">
                  <Petal agent={validAgentId} size={46} />
                </span>
              ) : (
                <span className="block animate-[nw-spin_24s_linear_infinite] motion-reduce:animate-none">
                  <Flower colors={activeAgent.colors} size={46} />
                </span>
              )}
            </span>
            <h1 className="text-center font-serif text-[32px] font-normal leading-[38px] tracking-[-0.01em] text-textPrimary">
              Good morning, Jane
            </h1>
            <p className="mt-2 text-center text-label leading-5 text-textMuted">
              I’m {activeAgent.name}, where should we start today?
            </p>
          </div>

          <div className="mx-auto mt-8 w-[672px] max-w-full">
            <ChatComposer
              key={resetKey}
              glow
              tall
              onSend={t =>
                onOpenChat({
                  title: t.length > 32 ? t.slice(0, 32) + '…' : t,
                  agent: validAgentId,
                  userText: t,
                  reply: `I’ve checked your workspace records for that. Here’s what I found — want me to draft the follow-up or turn it into a task?`,
                  tools: 3,
                })
              }
            />
          </div>

          <div className="mt-[25px] flex flex-wrap items-center justify-center gap-2">
            <ChipBtn
              icon={<MessageSquare className="size-3.5" />}
              onClick={() => onOpenChat(genericChat('Message someone about their renewal', validAgentId))}
            >
              Message someone
            </ChipBtn>
            <ChipBtn
              icon={<FastForward className="size-3.5" />}
              onClick={() => onOpenChat(genericChat('Summarise contract CT-1021', validAgentId))}
            >
              Summarise contract
            </ChipBtn>
            <ChipBtn
              icon={<Mail className="size-3.5" />}
              onClick={() => onOpenChat(genericChat('Email customer about their overdue invoice', validAgentId))}
            >
              Email customer
            </ChipBtn>
            <ChipBtn
              icon={<CirclePlus className="size-3.5" />}
              onClick={() => {
                ui.navigate('/notes');
                ui.toast('Create a new note');
              }}
            >
              Add note
            </ChipBtn>
          </div>

          {/* Previous chats */}
          <div className="mt-[65px]">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-label font-medium text-textPrimary">Previous chats</div>
              <div className="flex items-center gap-1">
                <GhostBtn onClick={handleRefreshChats}>
                  <RefreshCw
                    className={`size-3.5 ${refreshSpin ? 'animate-[spin-once_.5s_cubic-bezier(.16,1,.3,1)_both]' : ''}`}
                  />{' '}
                  Refresh
                </GhostBtn>
                <span className="h-4 w-px bg-border" />
                <GhostBtn onClick={() => setChatsExpanded(e => !e)}>
                  {chatsExpanded ? (
                    <>
                      <Minimize2 className="size-3.5" /> Collapse
                    </>
                  ) : (
                    <>
                      <Maximize2 className="size-3.5" /> Expand
                    </>
                  )}
                </GhostBtn>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {visibleChats.map(c => (
                <button
                  key={c.title}
                  type="button"
                  onClick={() =>
                    onOpenChat(
                      c.title === PREVIOUS_CHATS[0].title
                        ? DEMO_CHAT
                        : genericChat(c.title, c.agents[0]),
                    )
                  }
                  className="flex h-[70px] flex-col rounded-panel border border-border bg-appBg p-3 text-left hover:border-textMuted/40"
                >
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
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="text-label font-medium text-textPrimary">Suggested applications</div>
              <div className="flex items-center gap-1">
                {appSearchOpen && (
                  <label className="mr-1 flex h-control w-[210px] items-center gap-1.5 rounded-md border border-border bg-appBg px-2 text-textMuted focus-within:border-textMuted/50">
                    <Search className="size-3.5 shrink-0" />
                    <input
                      autoFocus
                      value={appSearch}
                      onChange={e => setAppSearch(e.target.value)}
                      placeholder="Filter apps..."
                      className="w-full bg-transparent text-caption text-textPrimary outline-none placeholder:text-textMuted"
                    />
                    {appSearch && (
                      <button
                        type="button"
                        onClick={() => setAppSearch('')}
                        className="text-textMuted hover:text-textPrimary"
                        aria-label="Clear app search"
                      >
                        <X className="size-3" />
                      </button>
                    )}
                  </label>
                )}
                <GhostBtn
                  onClick={() => {
                    setAppSearchOpen(o => {
                      if (o) setAppSearch('');
                      return !o;
                    });
                  }}
                  className={appSearchOpen ? 'bg-panelBg text-textPrimary' : ''}
                >
                  <Search className="size-3.5" /> Search
                </GhostBtn>
                <span className="h-4 w-px bg-border" />
                <GhostBtn onClick={() => ui.navigate('/apps')}>
                  <Maximize2 className="size-3.5" /> Expand
                </GhostBtn>
              </div>
            </div>

            {filteredApps ? (
              filteredApps.length > 0 ? (
                <div className="space-y-3">
                  <AppCardRow apps={filteredApps.slice(0, 4)} onOpenApp={onOpenApp} />
                  {filteredApps.length > 4 && (
                    <AppCardRow apps={filteredApps.slice(4, 8)} onOpenApp={onOpenApp} />
                  )}
                </div>
              ) : (
                <div className="rounded-panel border border-dashed border-border py-8 text-center text-caption text-textMuted">
                  No applications matching “{appSearch}”.{' '}
                  <button
                    type="button"
                    onClick={() => ui.navigate('/apps')}
                    className="font-medium text-textPrimary underline underline-offset-2"
                  >
                    Browse all {APPS.length} apps
                  </button>
                </div>
              )
            ) : (
              <>
                <AppCardRow apps={suggested} onOpenApp={onOpenApp} />
                <div className="mt-3">
                  <AppCardRow apps={moreApps} onOpenApp={onOpenApp} />
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Agent Settings Drawer */}
      <AgentSettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        agent={activeAgent}
        savedConfig={agentConfigs[activeAgent.id]}
        onSave={cfg => {
          setAgentConfigs(prev => ({ ...prev, [activeAgent.id]: cfg }));
          ui.toast(`Saved settings for ${cfg.name}`);
        }}
      />
    </div>
  );
}

function ChipBtn({ children, icon, onClick }: { children: React.ReactNode; icon: React.ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-button items-center gap-1.5 rounded-md border border-border bg-appBg px-2.5 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
    >
      <span className="text-textMuted">{icon}</span>
      {children}
    </button>
  );
}

export function AppCardRow({ apps, onOpenApp }: { apps: typeof APPS; onOpenApp: (name: string) => void }) {
  return (
    <div className="grid grid-cols-4 gap-3">
      {apps.map(a => (
        <button
          key={a.name}
          type="button"
          onClick={() => onOpenApp(a.name)}
          className="rounded-panel border border-border bg-appBg p-4 text-left hover:border-textMuted/40"
        >
          <div className="flex items-center gap-2">
            {a.icon ? (
              <img src={a.icon} alt="" className="size-8 shrink-0 rounded-lg object-cover" />
            ) : (
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-white"
                style={{ background: `hsl(${a.hue} 65% 55%)` }}
              >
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
