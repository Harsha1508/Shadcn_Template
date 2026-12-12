import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignLeft, ArrowDownToLine, Building2, Check, ChevronDown, Copy, FileSignature, FileText,
  LayoutGrid, Link2, Maximize2, MessageSquareText, Minimize2, MoreHorizontal, PanelRight,
  ReceiptText, Search, Settings2, Sparkles, SquareCheck, Star, Table2, Trash2, UserRound, Video, X,
} from 'lucide-react';
import {
  BorderBtn, CrmTable, GhostBtn, PageHeader, PrimaryBtn, Td, ThIcon, Tr, ViewToggles,
  type ColDef, type TabDef,
} from '../components/Chrome';
import { CompanyMark, PersonAvatar, Petal } from '../components/primitives';
import {
  DEFAULT_VIEW_CONFIG, ManageViewDrawer, Popover, downloadCsv, type ViewConfig,
} from '../components/Overlays';
import { CUSTOMER_NAMES, NOTES, type AgentId, type NoteRow } from '../data';
import { useAppUI } from '../uiContext';
import { ToolbarTabs } from './Lists';

const fadeStyle: React.CSSProperties = { animation: 'fade-in .28s cubic-bezier(.16,1,.3,1) both' };
const ICON_BTN = 'flex size-7 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary';

const EXTRA_NOTES: NoteRow[] = [
  { title: 'How they like to work', customer: 'Vertex Systems', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Lily prefers short emails and a call for anything about a small change.', author: 'Lily Sinh Katty' },
  { title: 'Budget timing', customer: 'Global Dynamics Corp', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Budget planning for next year starts in December – renewal paperwork should land before then.', author: 'Jane Moore' },
  { title: 'Budget timing', customer: 'Aurora Networks', linked: 'Premium support add-on – renewal', linkedKind: 'msg', content: 'Budget planning for next year starts in December – renewal paperwork should land before then.', author: 'Jane Moore' },
  { title: 'Competitive evaluation', customer: 'NexGen Solutions', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'NexGen Solutions is evaluating a competitor for reporting and asked for our roadmap.', author: 'Lily Sinh Katty' },
  { title: 'New finance contact', customer: 'Formosa Semiconductors', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Finance contact changed this quarter; invoices should go to the new AP inbox.', author: 'Jane Moore' },
  { title: 'New finance contact', customer: 'Alpine Secure', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Finance contact changed this quarter; invoices should go to the new AP inbox.', author: 'Veronica Han' },
  { title: 'Budget timing', customer: 'Vltava Interactive', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Budget planning for next year starts in December – renewal paperwork should land before then.', author: 'Lily Sinh Katty' },
  { title: 'New finance contact', customer: 'Emerald Health Tech', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Finance contact changed this quarter; invoices should go to the new AP inbox.', author: 'Jane Moore' },
  { title: 'New finance contact', customer: 'Pinnacle Software', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Finance contact changed this quarter; invoices should go to the new AP inbox.', author: 'Veronica Han' },
  { title: 'Competitive evaluation', customer: 'Kiwi Data Works', linked: 'Quarterly check-in', linkedKind: 'msg', content: 'Kiwi Data Works is evaluating a competitor for reporting and asked for our roadmap.', author: 'John Harry' },
];

const ALL_NOTES: NoteRow[] = [
  ...NOTES,
  ...EXTRA_NOTES,
];

interface NoteItem extends NoteRow {
  id: string;
  starred?: boolean;
  updatedAt: string;
}

const INITIAL_NOTES: NoteItem[] = ALL_NOTES.map((n, i) => ({
  ...n,
  id: `note-${i}`,
  starred: i === 0 || i === 2,
  updatedAt: i < 5 ? 'Today at 10:15 AM' : i < 14 ? 'Yesterday' : 'Oct 24',
}));

const LINKED_CHOICES: { label: string; kind: NoteRow['linkedKind']; group: string }[] = [
  { label: 'Onboarding kickoff', kind: 'meeting', group: 'Meetings' },
  { label: 'Discovery call', kind: 'meeting', group: 'Meetings' },
  { label: 'Product demo', kind: 'meeting', group: 'Meetings' },
  { label: 'Quarterly business review', kind: 'meeting', group: 'Meetings' },
  { label: 'Renewal check-in', kind: 'meeting', group: 'Meetings' },
  { label: 'CT-1001 · Scale plan subscription', kind: 'contract', group: 'Contracts' },
  { label: 'CT-1002 · Scale plan subscription', kind: 'contract', group: 'Contracts' },
  { label: 'CT-1012 · Growth plan subscription', kind: 'contract', group: 'Contracts' },
  { label: 'Invoice INV-00007', kind: 'invoice', group: 'Invoices & Tasks' },
  { label: 'Invoice INV-00150', kind: 'invoice', group: 'Invoices & Tasks' },
  { label: 'Quarterly check-in', kind: 'msg', group: 'Conversations' },
];

const NOTE_TEMPLATES: {
  id: string;
  label: string;
  defaultTitle: string;
  linked: string;
  linkedKind: NoteRow['linkedKind'];
  body: (company: string) => string;
}[] = [
  {
    id: 'meeting',
    label: 'Meeting notes',
    defaultTitle: 'Meeting notes',
    linked: 'Quarterly check-in',
    linkedKind: 'meeting',
    body: company =>
      `Attendees: Jane Moore, ${company} team\n\nSummary\n• Reviewed current adoption across teams and confirmed goals for this quarter.\n• Flagged two workflow requests for the next rollout.\n\nAction items\n• Send updated rollout schedule by Thursday\n• Share weekly usage summary with account champion\n• Book 30-minute follow-up for next week`,
  },
  {
    id: 'discovery',
    label: 'Discovery call',
    defaultTitle: 'Discovery call · notes',
    linked: 'Discovery call',
    linkedKind: 'meeting',
    body: company =>
      `Overview\n${company} is evaluating Accordee to consolidate customer tracking, renewals, and billing follow-ups.\n\nKey pain points\n• Renewal dates and overdue invoices live across separate spreadsheets\n• Account handoffs lose context between sales and customer success\n\nNext steps\n• Share tailored 20-minute walkthrough with operations lead\n• Send security questionnaire and SOC 2 summary`,
  },
  {
    id: 'renewal',
    label: 'Renewal check-in',
    defaultTitle: 'Renewal check-in · notes',
    linked: 'Renewal check-in',
    linkedKind: 'contract',
    body: company =>
      `Renewal status for ${company}\n• Current plan & seat count verified; customer wants to keep existing seats with optional expansion.\n• Finance prefers annual invoicing with Net-30 terms.\n\nRisks & opportunities\n• Strong daily adoption on core workflows\n• Interested in adding Workflow automation add-on before renewal\n\nAction items\n• Prepare two renewal options (current tier vs. multi-year discount)\n• Loop in finance contact two weeks before renewal date`,
  },
  {
    id: 'qbr',
    label: 'Quarterly business review',
    defaultTitle: 'QBR · notes',
    linked: 'Quarterly business review',
    linkedKind: 'meeting',
    body: company =>
      `${company} — Quarterly Business Review\n\nHighlights\n• Active workspace usage grew 18% quarter over quarter\n• Support response targets met at 94% across open tickets\n\nPriorities for next quarter\n• Onboard remaining regional teams and enable SSO\n• Automate overdue invoice nudges and renewal prep\n\nAction items\n• Deliver QBR deck and usage export CSV\n• Schedule executive alignment check-in`,
  },
];

const COL_NAMES = ['Note', 'Customer', 'Linked to', 'Content', 'Written by'] as const;

function LinkedIcon({ kind }: { kind: NoteRow['linkedKind'] }) {
  switch (kind) {
    case 'meeting':
      return <Video className="size-3.5 shrink-0 text-textMuted" strokeWidth={1.8} />;
    case 'contract':
      return <FileSignature className="size-3.5 shrink-0 text-textMuted" strokeWidth={1.8} />;
    case 'invoice':
      return <ReceiptText className="size-3.5 shrink-0 text-textMuted" strokeWidth={1.8} />;
    default:
      return <MessageSquareText className="size-3.5 shrink-0 text-textMuted" strokeWidth={1.8} />;
  }
}

function nowTimeStamp() {
  return `Today at ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}

function generateAiNote(title: string, company: string): string {
  const topic = title.trim() && title.trim() !== 'Untitled note' ? title.trim() : 'Account sync';
  return `${company} — ${topic}\n\n${company} confirmed their priorities for the upcoming quarter. The team aligned on expanding seat adoption, keeping billing on annual terms, and looping in finance ahead of the renewal window.\n\nKey takeaways\n• Core workflows are seeing strong daily usage across operations\n• Champion requested a short executive recap and updated pricing options\n• No blockers from security or legal review\n\nAction items\n• Send the updated proposal to ${company}\n• Book a 30-minute follow-up for next week\n• Share these notes with the account team`;
}

function downloadMarkdown(note: NoteItem) {
  const md = `# ${note.title || 'Untitled note'}\n\n- **Customer:** ${note.customer}\n- **Linked to:** ${note.linked || '—'}\n- **Author:** ${note.author}\n- **Updated:** ${note.updatedAt}\n\n${note.content}\n`;
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(note.title || 'note').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ---------------- Floating Note Editor Card (matches notes_new.png & notes_row.png) ---------------- */
function NoteEditorCard({
  note,
  isNew,
  expanded,
  onToggleExpand,
  onChange,
  onSaveNew,
  onDuplicate,
  onDelete,
  onClose,
}: {
  note: NoteItem;
  isNew: boolean;
  expanded: boolean;
  onToggleExpand: () => void;
  onChange: (patch: Partial<NoteItem>) => void;
  onSaveNew: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const ui = useAppUI();
  const [companyQuery, setCompanyQuery] = useState('');
  const [showSlash, setShowSlash] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filteredCustomers = useMemo(
    () => CUSTOMER_NAMES.filter(c => !companyQuery || c.toLowerCase().includes(companyQuery.toLowerCase())),
    [companyQuery],
  );

  const runAiWrite = () => {
    const generated = generateAiNote(note.title, note.customer);
    onChange({
      title: note.title.trim() ? note.title : `${note.customer} · AI notes`,
      content: note.content.trim() ? `${note.content.trim()}\n\n${generated}` : generated,
      updatedAt: nowTimeStamp(),
    });
    setShowSlash(false);
    ui.toast('Rune generated note content');
  };

  const applyTemplate = (tpl: (typeof NOTE_TEMPLATES)[number]) => {
    onChange({
      title: note.title.trim() && note.title !== 'Untitled note' ? note.title : tpl.defaultTitle,
      linked: note.linked || tpl.linked,
      linkedKind: note.linked ? note.linkedKind : tpl.linkedKind,
      content: tpl.body(note.customer),
      updatedAt: nowTimeStamp(),
    });
    setShowSlash(false);
    ui.toast(`Applied "${tpl.label}" template`);
    setTimeout(() => bodyRef.current?.focus(), 20);
  };

  const copyLink = () => {
    navigator.clipboard?.writeText(`${window.location.origin}/notes?id=${note.id}`).catch(() => {});
    ui.toast('Note link copied');
  };

  const cardClass = expanded
    ? 'fixed inset-y-2 right-2 z-50 flex w-[680px] max-w-[95vw] flex-col rounded-2xl border border-border bg-appBg shadow-2xl'
    : 'fixed bottom-4 right-4 z-40 flex h-[540px] max-h-[calc(100vh-2rem)] w-[560px] max-w-[calc(100vw-2rem)] flex-col rounded-2xl border border-border bg-appBg shadow-[0_24px_70px_-16px_#00000038]';

  const isEmptyBody = !note.content.trim();

  return (
    <div
      role="dialog"
      aria-label={note.title || 'Note editor'}
      className={cardClass}
      style={{ animation: expanded ? 'mv-from-right .24s cubic-bezier(.16,1,.3,1) both' : 'lg-in .22s cubic-bezier(.16,1,.3,1) both' }}
    >
      {/* Editor Header */}
      <header className="flex h-12 shrink-0 items-center gap-1.5 border-b border-border pl-3.5 pr-2">
        <Popover
          align="left"
          panelClassName="w-[260px] p-1.5"
          onOpenChange={open => { if (!open) setCompanyQuery(''); }}
          trigger={({ toggle }) => (
            <button
              type="button"
              onClick={toggle}
              className="inline-flex h-8 max-w-[260px] items-center gap-2 rounded-md px-2 text-label font-medium text-textPrimary hover:bg-panelBg"
            >
              <CompanyMark name={note.customer} size={18} className="shrink-0" />
              <span className="truncate">{note.customer}</span>
              <ChevronDown className="size-3.5 shrink-0 text-textMuted" />
            </button>
          )}
        >
          {close => (
            <div>
              <label className="mb-1.5 flex h-8 items-center gap-1.5 rounded-md border border-border bg-appBg px-2 text-textMuted focus-within:border-textMuted/50">
                <Search className="size-3.5 shrink-0" />
                <input
                  value={companyQuery}
                  onChange={e => setCompanyQuery(e.target.value)}
                  placeholder="Search companies"
                  autoFocus
                  className="w-full bg-transparent text-caption text-textPrimary outline-none placeholder:text-textMuted"
                />
              </label>
              <div className="nice-scroll max-h-[240px] overflow-y-auto">
                {filteredCustomers.map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      onChange({ customer: c, updatedAt: nowTimeStamp() });
                      close();
                    }}
                    className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-label text-textPrimary hover:bg-panelBg"
                  >
                    <CompanyMark name={c} size={16} className="shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{c}</span>
                    {note.customer === c && <Check className="size-3.5 shrink-0 text-textPrimary" />}
                  </button>
                ))}
                {filteredCustomers.length === 0 && (
                  <div className="py-4 text-center text-caption text-textMuted">No companies match</div>
                )}
              </div>
            </div>
          )}
        </Popover>

        <div className="flex-1" />

        <button
          type="button"
          onClick={() => {
            onChange({ starred: !note.starred });
            ui.toast(note.starred ? 'Removed star' : 'Note starred');
          }}
          aria-label={note.starred ? 'Unstar note' : 'Star note'}
          aria-pressed={Boolean(note.starred)}
          title={note.starred ? 'Unstar' : 'Star'}
          className={ICON_BTN}
        >
          <Star className={`size-4 ${note.starred ? 'fill-[#f79009] text-[#f79009]' : ''}`} />
        </button>

        <Popover
          align="right"
          panelClassName="w-[196px] p-1"
          trigger={({ toggle }) => (
            <button type="button" onClick={toggle} aria-label="Note options" className={ICON_BTN}>
              <MoreHorizontal className="size-4" />
            </button>
          )}
        >
          {close => (
            <div>
              <button
                type="button"
                onClick={() => { close(); onDuplicate(); }}
                className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-label text-textPrimary hover:bg-panelBg"
              >
                <Copy className="size-4 text-textMuted" /> Duplicate
              </button>
              <button
                type="button"
                onClick={() => { close(); copyLink(); }}
                className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-label text-textPrimary hover:bg-panelBg"
              >
                <Link2 className="size-4 text-textMuted" /> Copy link
              </button>
              <button
                type="button"
                onClick={() => {
                  close();
                  ui.openNewTask({ title: `Follow up: ${note.title || 'Note'}`, company: note.customer, linked: note.linked || note.title });
                }}
                className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-label text-textPrimary hover:bg-panelBg"
              >
                <SquareCheck className="size-4 text-textMuted" /> Create task
              </button>
              <div className="my-1 h-px bg-border" />
              <button
                type="button"
                onClick={() => { close(); onDelete(); }}
                className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-label text-destructive hover:bg-panelBg"
              >
                <Trash2 className="size-4" /> Delete note
              </button>
            </div>
          )}
        </Popover>

        <span className="mx-0.5 h-4 w-px bg-border" />

        <button
          type="button"
          onClick={onToggleExpand}
          aria-label={expanded ? 'Dock as floating card' : 'Expand to drawer'}
          title={expanded ? 'Floating card' : 'Expand to drawer'}
          className={ICON_BTN}
        >
          {expanded ? <Minimize2 className="size-4" /> : <PanelRight className="size-4" />}
        </button>

        <button type="button" onClick={onClose} aria-label="Close note" title="Close" className={ICON_BTN}>
          <X className="size-4" />
        </button>
      </header>

      {/* Main editor surface + right micro rail */}
      <div className="relative flex min-h-0 flex-1">
        <div className="nice-scroll min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {/* Link picker row */}
          <div className="flex flex-wrap items-center gap-2">
            <Popover
              align="left"
              panelClassName="w-[290px] p-1"
              trigger={({ toggle }) =>
                note.linked ? (
                  <button
                    type="button"
                    onClick={toggle}
                    className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-appBg px-2.5 text-caption text-textPrimary hover:bg-panelBg"
                  >
                    <LinkedIcon kind={note.linkedKind} />
                    <span className="max-w-[240px] truncate">{note.linked}</span>
                    <ChevronDown className="size-3 text-textMuted" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={toggle}
                    className="inline-flex h-7 items-center gap-1.5 rounded-md px-1 text-caption text-textMuted hover:bg-panelBg hover:text-textPrimary"
                  >
                    <Link2 className="size-3.5" /> Link a meeting, contract or task
                  </button>
                )
              }
            >
              {close => (
                <div className="nice-scroll max-h-[280px] overflow-y-auto">
                  {(['Meetings', 'Contracts', 'Invoices & Tasks', 'Conversations'] as const).map(group => {
                    const items = LINKED_CHOICES.filter(c => c.group === group);
                    return (
                      <div key={group} className="mb-1 last:mb-0">
                        <div className="px-2 pb-1 pt-1.5 text-[10px] font-medium uppercase tracking-wider text-textMuted">{group}</div>
                        {items.map(ch => (
                          <button
                            key={ch.label}
                            type="button"
                            onClick={() => {
                              onChange({ linked: ch.label, linkedKind: ch.kind, updatedAt: nowTimeStamp() });
                              close();
                            }}
                            className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-label text-textPrimary hover:bg-panelBg"
                          >
                            <LinkedIcon kind={ch.kind} />
                            <span className="min-w-0 flex-1 truncate">{ch.label}</span>
                            {note.linked === ch.label && <Check className="size-3.5 shrink-0" />}
                          </button>
                        ))}
                      </div>
                    );
                  })}
                  {note.linked && (
                    <>
                      <div className="my-1 h-px bg-border" />
                      <button
                        type="button"
                        onClick={() => {
                          onChange({ linked: '', linkedKind: 'msg', updatedAt: nowTimeStamp() });
                          close();
                        }}
                        className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-caption text-textMuted hover:bg-panelBg hover:text-textPrimary"
                      >
                        <X className="size-3.5" /> Remove link
                      </button>
                    </>
                  )}
                </div>
              )}
            </Popover>

            {note.linked && (
              <button
                type="button"
                onClick={() => onChange({ linked: '', linkedKind: 'msg', updatedAt: nowTimeStamp() })}
                className="text-caption text-textMuted hover:text-textPrimary"
              >
                Clear
              </button>
            )}
          </div>

          {note.ai && (
            <div className="mt-3">
              <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-panelBg px-2.5 text-caption text-textSecondary">
                <Sparkles className="size-3.5 text-[#7c3aed]" /> AI meeting notes
              </span>
            </div>
          )}

          {/* Large editable title */}
          <input
            type="text"
            value={note.title}
            onChange={e => onChange({ title: e.target.value, updatedAt: nowTimeStamp() })}
            placeholder="Untitled note"
            aria-label="Note title"
            className="mt-3 w-full bg-transparent text-[22px] font-medium leading-7 tracking-[-0.01em] text-textPrimary outline-none placeholder:text-textMuted/50"
          />

          {/* Metadata line */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-textMuted">
            <span className="inline-flex items-center gap-1.5 text-textPrimary">
              {note.ai ? (
                <Petal agent={note.author.toLowerCase() as AgentId} size={16} />
              ) : (
                <PersonAvatar name={note.author} size={18} />
              )}
              <span className="font-medium">{note.author}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Last updated {note.updatedAt}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 text-textPrimary">
              <CompanyMark name={note.customer} size={14} />
              <span>{note.customer}</span>
            </span>
          </div>

          {/* Content textarea */}
          <textarea
            ref={bodyRef}
            value={note.content}
            onChange={e => {
              const val = e.target.value;
              onChange({ content: val, updatedAt: nowTimeStamp() });
              setShowSlash(val.endsWith('/'));
            }}
            rows={isEmptyBody ? 2 : expanded ? 18 : 10}
            placeholder="Start writing, or press / for commands"
            aria-label="Note content"
            className="mt-5 block w-full resize-none bg-transparent text-body leading-6 text-textPrimary outline-none placeholder:text-textMuted/70"
          />

          {/* Slash command quick menu */}
          {showSlash && (
            <div className="mt-1 w-[260px] rounded-popover border border-border bg-appBg p-1 shadow-xl">
              <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-textMuted">Commands</div>
              <button
                type="button"
                onClick={runAiWrite}
                className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-label text-textPrimary hover:bg-panelBg"
              >
                <Sparkles className="size-3.5 text-[#7c3aed]" /> Write with AI
              </button>
              {NOTE_TEMPLATES.map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyTemplate(t)}
                  className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-label text-textPrimary hover:bg-panelBg"
                >
                  <LayoutGrid className="size-3.5 text-textMuted" /> {t.label}
                </button>
              ))}
            </div>
          )}

          {/* Empty-state quick actions & templates matching notes_new.png */}
          {isEmptyBody && (
            <div className="mt-2 space-y-5">
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => bodyRef.current?.focus()}
                  className="flex h-8 w-full items-center gap-2.5 rounded-md px-1.5 text-left text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
                >
                  <FileText className="size-4 text-textMuted" /> Start writing
                </button>
                <button
                  type="button"
                  onClick={runAiWrite}
                  className="flex h-8 w-full items-center gap-2.5 rounded-md px-1.5 text-left text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
                >
                  <Sparkles className="size-4 text-[#7c3aed]" /> Write with AI
                </button>
              </div>

              <div>
                <div className="mb-1.5 px-1.5 text-caption text-textMuted">Templates</div>
                <div className="space-y-0.5">
                  {NOTE_TEMPLATES.map(t => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => applyTemplate(t)}
                      className="flex h-8 w-full items-center gap-2.5 rounded-md px-1.5 text-left text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
                    >
                      <LayoutGrid className="size-4 text-textMuted" /> {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right subtle vertical rail matching notes_new.png / notes_row.png */}
        <div className="hidden w-10 shrink-0 flex-col items-center gap-1 border-l border-border/60 py-3 sm:flex">
          <button type="button" onClick={copyLink} title="Copy link" aria-label="Copy link" className={ICON_BTN}>
            <Link2 className="size-3.5" />
          </button>
          <button type="button" onClick={runAiWrite} title="Write with AI" aria-label="Write with AI" className={ICON_BTN}>
            <Sparkles className="size-3.5" />
          </button>
          <button type="button" onClick={onDuplicate} title="Duplicate note" aria-label="Duplicate note" className={ICON_BTN}>
            <Copy className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              downloadMarkdown(note);
              ui.toast('Downloaded note as Markdown');
            }}
            title="Download Markdown"
            aria-label="Download Markdown"
            className={ICON_BTN}
          >
            <ArrowDownToLine className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Editor Footer */}
      <footer className="flex h-12 shrink-0 items-center gap-1.5 border-t border-border px-3.5">
        <button
          type="button"
          onClick={runAiWrite}
          className="inline-flex h-control items-center gap-1.5 rounded-md border border-border bg-appBg px-2.5 text-label text-textPrimary hover:bg-panelBg"
        >
          <Petal agent="rune" size={14} /> Write with AI
        </button>

        <Popover
          side="top"
          align="left"
          panelClassName="w-[228px] p-1"
          trigger={({ toggle }) => (
            <GhostBtn onClick={toggle}>
              <LayoutGrid className="size-3.5" /> Templates <ChevronDown className="size-3 text-textMuted" />
            </GhostBtn>
          )}
        >
          {close => (
            <div>
              <div className="px-2 pb-1 pt-1.5 text-[10px] font-medium uppercase tracking-wider text-textMuted">Insert template</div>
              {NOTE_TEMPLATES.map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => { applyTemplate(t); close(); }}
                  className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-label text-textPrimary hover:bg-panelBg"
                >
                  <FileText className="size-3.5 text-textMuted" /> {t.label}
                </button>
              ))}
            </div>
          )}
        </Popover>

        <div className="flex-1" />

        {isNew ? (
          <PrimaryBtn onClick={onSaveNew}>
            <Check className="size-3.5" /> Save note
          </PrimaryBtn>
        ) : (
          <span className="inline-flex items-center gap-1 text-caption text-textMuted">
            <Check className="size-3.5 text-[#12b76a]" /> Saved
          </span>
        )}
      </footer>
    </div>
  );
}

/* ---------------- NotesPage ---------------- */
export function NotesPage() {
  const ui = useAppUI();
  const [notes, setNotes] = useState<NoteItem[]>(INITIAL_NOTES);
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState('');
  const [viewMode, setViewMode] = useState(0); // 0 = Table, 1 = Grid
  const [selectedCustomer, setSelectedCustomer] = useState<string | null>(null);
  const [customerFilterOpen, setCustomerFilterOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [manageOpen, setManageOpen] = useState(false);
  const [viewConfig, setViewConfig] = useState<ViewConfig>(DEFAULT_VIEW_CONFIG);

  // Floating editor state
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [newNoteDraft, setNewNoteDraft] = useState<NoteItem | null>(null);
  const [editorExpanded, setEditorExpanded] = useState(false);

  const customerCounts = useMemo(() => {
    const map = new Map<string, number>();
    notes.forEach(n => map.set(n.customer, (map.get(n.customer) ?? 0) + 1));
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [notes]);

  const filteredCustomerOptions = useMemo(
    () => customerCounts.filter(([name]) => !customerSearch || name.toLowerCase().includes(customerSearch.toLowerCase())),
    [customerCounts, customerSearch],
  );

  const visibleNotes = useMemo(() => {
    const list = notes.filter(n => {
      if (tab === 1 && n.author !== 'Jane Moore') return false;
      if (tab === 2 && !n.ai) return false;
      if (tab === 3 && n.linkedKind !== 'meeting') return false;
      if (selectedCustomer && n.customer !== selectedCustomer) return false;
      if (q && !`${n.title} ${n.customer} ${n.linked} ${n.content} ${n.author}`.toLowerCase().includes(q.toLowerCase())) {
        return false;
      }
      return true;
    });

    if (!viewConfig.sortCol) return list;
    const dir = viewConfig.sortDir === 'desc' ? -1 : 1;
    const getter = (n: NoteItem): string => {
      switch (viewConfig.sortCol) {
        case 'Note': return n.title;
        case 'Customer': return n.customer;
        case 'Linked to': return n.linked;
        case 'Content': return n.content;
        case 'Written by': return n.author;
        default: return n.title;
      }
    };
    return [...list].sort((a, b) => getter(a).localeCompare(getter(b)) * dir);
  }, [notes, tab, selectedCustomer, q, viewConfig.sortCol, viewConfig.sortDir]);

  const allCols: (ColDef & { id: (typeof COL_NAMES)[number] })[] = useMemo(() => [
    { id: 'Note', name: 'Note', label: <ThIcon><FileText /> Note</ThIcon>, width: 280 },
    { id: 'Customer', name: 'Customer', label: <ThIcon><Building2 /> Customer</ThIcon>, width: 220 },
    { id: 'Linked to', name: 'Linked to', label: <ThIcon><Link2 /> Linked to</ThIcon>, width: 240 },
    { id: 'Content', name: 'Content', label: <ThIcon><AlignLeft /> Content</ThIcon>, width: 360 },
    { id: 'Written by', name: 'Written by', label: <ThIcon><UserRound /> Written by</ThIcon>, width: 160 },
  ], []);

  const visibleCols = useMemo(
    () => allCols.filter(c => !viewConfig.hiddenCols.includes(c.id)),
    [allCols, viewConfig.hiddenCols],
  );

  const sortIdx = viewConfig.sortCol ? visibleCols.findIndex(c => c.id === viewConfig.sortCol) : null;
  const colWidthScale = viewConfig.colWidth === 'narrow' ? 0.85 : viewConfig.colWidth === 'wide' ? 1.2 : 1;

  const handleSortCol = (idx: number) => {
    const col = visibleCols[idx];
    if (!col) return;
    setViewConfig(prev => ({
      ...prev,
      sortCol: col.id,
      sortDir: prev.sortCol === col.id && prev.sortDir === 'asc' ? 'desc' : 'asc',
    }));
  };

  const tabs: TabDef[] = [
    { label: 'All notes', count: notes.length },
    { label: 'Written by me', count: notes.filter(n => n.author === 'Jane Moore').length },
    { label: 'AI notes', count: notes.filter(n => n.ai).length },
    { label: 'From meetings', count: notes.filter(n => n.linkedKind === 'meeting').length },
  ];

  /* ---- Editor actions ---- */
  const openExistingNote = (id: string) => {
    setNewNoteDraft(null);
    setActiveNoteId(id);
  };

  const openNewNote = () => {
    const id = `note-${Date.now().toString(36)}`;
    const draft: NoteItem = {
      id,
      title: '',
      customer: selectedCustomer ?? CUSTOMER_NAMES[0],
      linked: '',
      linkedKind: 'msg',
      content: '',
      author: 'Jane Moore',
      starred: false,
      updatedAt: nowTimeStamp(),
    };
    setActiveNoteId(null);
    setNewNoteDraft(draft);
  };

  const activeNote = newNoteDraft ?? (activeNoteId ? notes.find(n => n.id === activeNoteId) ?? null : null);
  const isEditingNew = Boolean(newNoteDraft);

  const updateActiveNote = (patch: Partial<NoteItem>) => {
    if (newNoteDraft) {
      const updated = { ...newNoteDraft, ...patch };
      // Once user starts typing title or content on a new note, commit it live into notes so it appears immediately in the table
      if (updated.title.trim() || updated.content.trim()) {
        const committed: NoteItem = { ...updated, title: updated.title || 'Untitled note' };
        setNotes(prev => [committed, ...prev.filter(n => n.id !== committed.id)]);
        setNewNoteDraft(null);
        setActiveNoteId(committed.id);
      } else {
        setNewNoteDraft(updated);
      }
      return;
    }
    if (!activeNoteId) return;
    setNotes(prev => prev.map(n => (n.id === activeNoteId ? { ...n, ...patch } : n)));
  };

  const saveNewNote = () => {
    if (!newNoteDraft) return;
    const committed: NoteItem = {
      ...newNoteDraft,
      title: newNoteDraft.title.trim() || 'Untitled note',
      linked: newNoteDraft.linked || 'Customer note',
      updatedAt: nowTimeStamp(),
    };
    setNotes(prev => [committed, ...prev]);
    setNewNoteDraft(null);
    setActiveNoteId(null);
    ui.toast(`Saved "${committed.title}"`);
  };

  const duplicateActiveNote = () => {
    if (!activeNote) return;
    const copy: NoteItem = {
      ...activeNote,
      id: `note-${Date.now().toString(36)}`,
      title: `${activeNote.title || 'Untitled note'} (copy)`,
      updatedAt: nowTimeStamp(),
    };
    setNotes(prev => [copy, ...prev]);
    setNewNoteDraft(null);
    setActiveNoteId(copy.id);
    ui.toast('Note duplicated');
  };

  const deleteActiveNote = () => {
    if (newNoteDraft) {
      setNewNoteDraft(null);
      ui.toast('Draft discarded');
      return;
    }
    if (!activeNoteId) return;
    setNotes(prev => prev.filter(n => n.id !== activeNoteId));
    setActiveNoteId(null);
    ui.toast('Note deleted');
  };

  const closeEditor = () => {
    setNewNoteDraft(null);
    setActiveNoteId(null);
  };

  const exportNotes = () => {
    downloadCsv(
      'notes.csv',
      ['Note', 'Customer', 'Linked to', 'Content', 'Written by'],
      visibleNotes.map(n => [n.title, n.customer, n.linked, n.content, n.author]),
    );
    ui.toast(`Exported ${visibleNotes.length} notes to CSV`);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        icon={<FileText className="size-4 text-textMuted" strokeWidth={1.8} />}
        title={<span className="font-medium">Notes</span>}
        searchPlaceholder="Search notes"
        searchValue={q}
        onSearch={setQ}
      />

      <ToolbarTabs tabs={tabs} active={tab} onTab={setTab}>
        <ViewToggles
          mode={viewMode}
          onMode={setViewMode}
          options={[<Table2 key="t" className="size-3.5" />, <LayoutGrid key="g" className="size-3.5" />]}
        />
        <GhostBtn onClick={() => setManageOpen(true)}>
          <Settings2 className="size-4" /> Edit View
        </GhostBtn>

        {/* Filter by Customer Popover (matches notes_filter.png) */}
        <Popover
          open={customerFilterOpen}
          onOpenChange={open => {
            setCustomerFilterOpen(open);
            if (!open) setCustomerSearch('');
          }}
          align="right"
          panelClassName="w-[276px] p-1.5"
          trigger={({ toggle }) =>
            selectedCustomer ? (
              <div className="inline-flex h-control items-center overflow-hidden rounded-md border border-textPrimary/30 bg-panelBg text-label text-textPrimary">
                <button
                  type="button"
                  onClick={toggle}
                  className="inline-flex h-full items-center gap-1.5 pl-2 pr-1.5 hover:bg-black/[0.04] dark:hover:bg-white/[0.05]"
                >
                  <CompanyMark name={selectedCustomer} size={14} />
                  <span className="max-w-[140px] truncate font-medium">{selectedCustomer}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  aria-label="Clear customer filter"
                  title="Clear customer filter"
                  className="flex h-full items-center px-1.5 text-textMuted hover:bg-black/[0.04] hover:text-textPrimary dark:hover:bg-white/[0.05]"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ) : (
              <BorderBtn onClick={toggle}>
                <Building2 className="size-3.5 text-textMuted" /> Filter by Customer
              </BorderBtn>
            )
          }
        >
          {close => (
            <div>
              <label className="mb-1.5 flex h-8 items-center gap-2 rounded-md border border-border bg-appBg px-2.5 text-textMuted focus-within:border-textMuted/50">
                <Search className="size-3.5 shrink-0" />
                <input
                  value={customerSearch}
                  onChange={e => setCustomerSearch(e.target.value)}
                  placeholder="Search customers"
                  autoFocus
                  className="w-full bg-transparent text-caption text-textPrimary outline-none placeholder:text-textMuted"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  setSelectedCustomer(null);
                  close();
                }}
                className={`flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-label hover:bg-panelBg ${
                  selectedCustomer === null ? 'bg-panelBg font-medium text-textPrimary' : 'text-textSecondary'
                }`}
              >
                <span className="flex size-4 items-center justify-center">
                  {selectedCustomer === null && <Check className="size-3.5 text-textPrimary" />}
                </span>
                <span className="flex-1">All customers</span>
                <span className="text-caption tabular-nums text-textMuted">{notes.length}</span>
              </button>

              <div className="my-1 h-px bg-border" />

              <div className="nice-scroll max-h-[260px] overflow-y-auto">
                {filteredCustomerOptions.map(([cust, count]) => {
                  const active = selectedCustomer === cust;
                  return (
                    <button
                      key={cust}
                      type="button"
                      onClick={() => {
                        setSelectedCustomer(active ? null : cust);
                        close();
                      }}
                      className={`flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-label hover:bg-panelBg ${
                        active ? 'bg-panelBg font-medium text-textPrimary' : 'text-textPrimary'
                      }`}
                    >
                      <span
                        className={`flex size-4 shrink-0 items-center justify-center rounded-[4px] border ${
                          active ? 'border-brand bg-brand text-brandFg' : 'border-black/20 dark:border-white/25'
                        }`}
                      >
                        {active && <Check className="size-3" strokeWidth={3} />}
                      </span>
                      <CompanyMark name={cust} size={16} className="shrink-0" />
                      <span className="min-w-0 flex-1 truncate">{cust}</span>
                      <span className="shrink-0 text-caption tabular-nums text-textMuted">{count}</span>
                    </button>
                  );
                })}
                {filteredCustomerOptions.length === 0 && (
                  <div className="py-6 text-center text-caption text-textMuted">No customers match</div>
                )}
              </div>
            </div>
          )}
        </Popover>

        <PrimaryBtn onClick={openNewNote}>
          <FileText className="size-3.5" /> New note
        </PrimaryBtn>
      </ToolbarTabs>

      {/* Main content: Table OR 3-column Notes Card Grid */}
      <div className="flex min-h-0 flex-1 flex-col" style={fadeStyle}>
        {viewMode === 0 ? (
          <CrmTable
            cols={visibleCols}
            selectable={false}
            rowCount={visibleNotes.length}
            rowsData={visibleNotes}
            sortIdx={sortIdx !== null && sortIdx >= 0 ? sortIdx : null}
            sortDir={viewConfig.sortDir}
            onSortCol={handleSortCol}
            rowHeight={viewConfig.rowHeight}
            colWidthScale={colWidthScale}
          >
            {visibleNotes.map((r, i) => (
              <Tr
                index={i}
                key={r.id}
                selected={r.id === activeNoteId}
                onClick={() => openExistingNote(r.id)}
              >
                {visibleCols.map((col, ci) => {
                  if (col.id === 'Note') {
                    return (
                      <Td key={col.id} sticky={ci === 0}>
                        <span className="flex min-w-0 items-center gap-2">
                          {r.ai ? (
                            <Sparkles className="size-4 shrink-0 text-textMuted" strokeWidth={1.7} />
                          ) : (
                            <FileText className="size-4 shrink-0 text-textMuted" strokeWidth={1.7} />
                          )}
                          <span className="min-w-0 flex-1 truncate">{r.title || 'Untitled note'}</span>
                          {r.starred && <Star className="size-3.5 shrink-0 fill-[#f79009] text-[#f79009]" />}
                        </span>
                      </Td>
                    );
                  }
                  if (col.id === 'Customer') {
                    return (
                      <Td key={col.id} sticky={ci === 0}>
                        <span className="flex min-w-0 items-center gap-2">
                          <CompanyMark name={r.customer} size={18} className="shrink-0" />
                          <span className="truncate">{r.customer}</span>
                        </span>
                      </Td>
                    );
                  }
                  if (col.id === 'Linked to') {
                    return (
                      <Td key={col.id} sticky={ci === 0} className="text-textSecondary">
                        <span className="flex min-w-0 items-center gap-2">
                          <LinkedIcon kind={r.linkedKind} />
                          <span className="truncate">{r.linked || '—'}</span>
                        </span>
                      </Td>
                    );
                  }
                  if (col.id === 'Content') {
                    return (
                      <Td key={col.id} sticky={ci === 0} className="text-textSecondary">
                        <span className="block truncate">{r.content || 'Empty note'}</span>
                      </Td>
                    );
                  }
                  return (
                    <Td key={col.id} sticky={ci === 0}>
                      <span className="flex min-w-0 items-center gap-2 text-textPrimary">
                        {r.ai ? (
                          <Petal agent={r.author.toLowerCase() as AgentId} size={18} />
                        ) : (
                          <PersonAvatar name={r.author} size={20} />
                        )}
                        <span className="truncate">{r.author}</span>
                      </span>
                    </Td>
                  );
                })}
              </Tr>
            ))}
            {visibleNotes.length === 0 && (
              <tr>
                <td colSpan={visibleCols.length + 2} className="h-28 text-center text-label text-textMuted">
                  {selectedCustomer
                    ? `No notes for ${selectedCustomer}`
                    : q
                      ? `No notes match “${q}”`
                      : 'No notes yet'}
                </td>
              </tr>
            )}
          </CrmTable>
        ) : (
          <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-5">
            {visibleNotes.length === 0 ? (
              <div className="flex flex-col items-center rounded-panel border border-dashed border-border py-16 text-center">
                <FileText className="size-6 text-textMuted" />
                <div className="mt-2.5 text-label font-medium text-textPrimary">No notes match</div>
                <div className="mt-1 text-caption text-textMuted">
                  {selectedCustomer ? `Clear the ${selectedCustomer} filter or create a new note.` : 'Try another search or create a new note.'}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {visibleNotes.map(r => (
                  <div
                    key={r.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openExistingNote(r.id)}
                    onKeyDown={e => { if (e.key === 'Enter') openExistingNote(r.id); }}
                    className={`group flex cursor-pointer flex-col rounded-panel border bg-appBg p-4 text-left transition-colors hover:border-textMuted/40 ${
                      r.id === activeNoteId ? 'border-textPrimary/40 bg-panelBg/40' : 'border-border'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {r.ai ? (
                        <Sparkles className="mt-0.5 size-4 shrink-0 text-[#7c3aed]" strokeWidth={1.8} />
                      ) : (
                        <FileText className="mt-0.5 size-4 shrink-0 text-textMuted" strokeWidth={1.8} />
                      )}
                      <h3 className="min-w-0 flex-1 truncate text-label font-medium text-textPrimary">
                        {r.title || 'Untitled note'}
                      </h3>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setNotes(prev => prev.map(n => (n.id === r.id ? { ...n, starred: !n.starred } : n)));
                        }}
                        aria-label={r.starred ? 'Unstar note' : 'Star note'}
                        className="shrink-0 text-textMuted hover:text-textPrimary"
                      >
                        <Star className={`size-3.5 ${r.starred ? 'fill-[#f79009] text-[#f79009]' : ''}`} />
                      </button>
                    </div>

                    <p className="mt-2.5 line-clamp-3 flex-1 whitespace-pre-line text-caption leading-5 text-textSecondary">
                      {r.content || 'Start writing…'}
                    </p>

                    {r.linked && (
                      <div className="mt-3">
                        <span className="inline-flex h-5 max-w-full items-center gap-1.5 rounded-md border border-border bg-panelBg/60 px-1.5 text-[11px] text-textSecondary">
                          <LinkedIcon kind={r.linkedKind} />
                          <span className="truncate">{r.linked}</span>
                        </span>
                      </div>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                      <span className="flex min-w-0 items-center gap-1.5 text-caption text-textPrimary">
                        <CompanyMark name={r.customer} size={15} className="shrink-0" />
                        <span className="truncate">{r.customer}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 text-caption text-textMuted">
                        {r.ai ? (
                          <Petal agent={r.author.toLowerCase() as AgentId} size={15} />
                        ) : (
                          <PersonAvatar name={r.author} size={16} />
                        )}
                        <span className="max-w-[96px] truncate">{r.author}</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Manage View Drawer (Edit View) */}
      <ManageViewDrawer
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        viewName={viewMode === 0 ? 'Table' : 'Grid'}
        layouts={['Table', 'Grid']}
        activeLayout={viewMode}
        onSelectLayout={setViewMode}
        columns={[...COL_NAMES]}
        config={viewConfig}
        onChange={setViewConfig}
        hasStats={false}
        filterSummary={selectedCustomer ?? 'None'}
        onOpenFilter={() => setCustomerFilterOpen(true)}
        onExport={exportNotes}
        onCopyLink={() => ui.toast('View link copied')}
      />

      {/* Floating Note Editor Card */}
      {activeNote && (
        <NoteEditorCard
          note={activeNote}
          isNew={isEditingNew}
          expanded={editorExpanded}
          onToggleExpand={() => setEditorExpanded(e => !e)}
          onChange={updateActiveNote}
          onSaveNew={saveNewNote}
          onDuplicate={duplicateActiveNote}
          onDelete={deleteActiveNote}
          onClose={closeEditor}
        />
      )}
    </div>
  );
}
