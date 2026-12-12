import {
  AlignLeft, Building2, FileSignature, FileText, Link2, MessageSquareText,
  ReceiptText, Settings2, Sparkles, UserRound, Video,
} from 'lucide-react';
import { BorderBtn, GhostBtn, PrimaryBtn, Td, ThIcon, Tr } from '../components/Chrome';
import { CompanyMark, PersonAvatar, Petal } from '../components/primitives';
import { NOTES, type AgentId, type NoteRow } from '../data';
import { CrmPage, Toggles } from './Tables';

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

export function NotesPage() {
  return (
    <CrmPage
      icon={<FileText className="size-4 text-textMuted" strokeWidth={1.8} />}
      title="Notes"
      search="Search notes"
      tabs={[
        { label: 'All notes', count: ALL_NOTES.length },
        { label: 'Written by me', count: ALL_NOTES.filter(n => n.author === 'Jane Moore').length },
        { label: 'AI notes', count: ALL_NOTES.filter(n => n.ai).length },
        { label: 'From meetings', count: ALL_NOTES.filter(n => n.linkedKind === 'meeting').length },
      ]}
      tabFilters={[
        () => true,
        (r: NoteRow) => r.author === 'Jane Moore',
        (r: NoteRow) => Boolean(r.ai),
        (r: NoteRow) => r.linkedKind === 'meeting',
      ]}
      selectable={false}
      showViewToggles={false}
      actions={<>
        <Toggles count={2} />
        <GhostBtn><Settings2 className="size-4" /> Edit View</GhostBtn>
        <BorderBtn><Building2 className="size-3.5 text-textMuted" /> Filter by Customer</BorderBtn>
        <PrimaryBtn><FileText className="size-3.5" /> New note</PrimaryBtn>
      </>}
      cols={[
        { label: <ThIcon><FileText /> Note</ThIcon>, width: 280 },
        { label: <ThIcon><Building2 /> Customer</ThIcon>, width: 220 },
        { label: <ThIcon><Link2 /> Linked to</ThIcon>, width: 240 },
        { label: <ThIcon><AlignLeft /> Content</ThIcon>, width: 360 },
        { label: <ThIcon><UserRound /> Written by</ThIcon>, width: 160 },
      ]}
      rows={ALL_NOTES}
      rowText={(r: NoteRow) => `${r.title} ${r.customer} ${r.linked} ${r.content} ${r.author}`}
      renderRow={(r: NoteRow, i: number) => (
        <Tr index={i} key={`${r.title}-${r.customer}-${i}`}>
          <Td sticky>
            <span className="flex min-w-0 items-center gap-2">
              {r.ai ? (
                <Sparkles className="size-4 shrink-0 text-textMuted" strokeWidth={1.7} />
              ) : (
                <FileText className="size-4 shrink-0 text-textMuted" strokeWidth={1.7} />
              )}
              <span className="truncate">{r.title}</span>
            </span>
          </Td>
          <Td>
            <span className="flex min-w-0 items-center gap-2">
              <CompanyMark name={r.customer} size={18} className="shrink-0" />
              <span className="truncate">{r.customer}</span>
            </span>
          </Td>
          <Td className="text-textSecondary">
            <span className="flex min-w-0 items-center gap-2">
              <LinkedIcon kind={r.linkedKind} />
              <span className="truncate">{r.linked}</span>
            </span>
          </Td>
          <Td className="text-textSecondary">
            <span className="block truncate">{r.content}</span>
          </Td>
          <Td>
            <span className="flex min-w-0 items-center gap-2 text-textPrimary">
              {r.ai ? (
                <Petal agent={r.author.toLowerCase() as AgentId} size={18} />
              ) : (
                <PersonAvatar name={r.author} size={20} />
              )}
              <span className="truncate">{r.author}</span>
            </span>
          </Td>
        </Tr>
      )}
    />
  );
}
