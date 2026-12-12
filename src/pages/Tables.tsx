import React, { useMemo, useState } from 'react';
import {
  AlignLeft, ArrowDownLeft, ArrowRight, ArrowUpRight, Bell, Building2,   ArrowUpDown, Calendar, CalendarClock, CalendarDays, ChevronDown, CircleAlert, CircleArrowDown, CircleCheck, CircleDollarSign, CircleDot, Clock, Columns2, CreditCard, Diamond, Download, FileSignature, FileSpreadsheet, FileText,
  Gauge, Globe, Hash, Inbox, Kanban, LayoutGrid, LayoutTemplate, LifeBuoy, Link2, List, Mail,   MapPin, MessageSquareQuote, PanelLeft, Plus, Power, Presentation, ReceiptText, RefreshCw, Share2, SlidersHorizontal, SquareCheck, Table2, TriangleAlert,
  Upload, UserRound, Users, Wallet, Zap,
} from 'lucide-react';
import { BorderBtn, CrmTable, GhostBtn, PageHeader, PrimaryBtn, StatsRow, TabStrip, Td, ThIcon, Tr, ViewToggles, type ColDef, type StatDef, type TabDef } from '../components/Chrome';
import { CompanyMark, PersonAvatar, Petal, Pill, TagPill } from '../components/primitives';
import {
  BALANCES, CONTRACTS, CUSTOMERS, DOCUMENTS, INVOICES, LEADS, NETWORK, QUOTES, TICKETS, TRANSACTIONS, WORKFLOWS, money, type Lead,
} from '../data';

function Bar() {
  return <span className="mx-1 h-4 w-px shrink-0 bg-border" />;
}
function EditIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="8" />
      <path d="M5.5 12h13" />
      <circle cx="15" cy="12" r="1.7" fill="currentColor" stroke="none" />
    </svg>
  );
}
function Tee() {
  return <span className="font-serif text-[13px] leading-none">T</span>;
}

export function Toggles({ count = 3, icons }: { count?: 2 | 3; icons?: React.ReactNode[] }) {
  const [mode, setMode] = useState(0);
  const options = icons ?? (count === 2
    ? [<Table2 key="t" className="size-3.5" />, <LayoutGrid key="g" className="size-3.5" />]
    : [<Table2 key="t" className="size-3.5" />, <Columns2 key="c" className="size-3.5" />, <List key="l" className="size-3.5" />]);
  return <ViewToggles mode={mode} onMode={setMode} options={options} />;
}

export interface CrmPageProps {
  icon: React.ReactNode; title: string; search: string;
  tabs: TabDef[]; tabFilters?: ((row: any, index: number) => boolean)[]; stats?: StatDef[];
  actions?: React.ReactNode; right?: React.ReactNode; cols: ColDef[]; rows: any[]; rowText: (r: any) => string;
  renderRow: (r: any, i: number) => React.ReactNode; belowStats?: React.ReactNode; showViewToggles?: boolean;
  initialTab?: number; selectable?: boolean;
}

export function CrmPage({ icon, title, search, tabs, tabFilters, stats, actions, right, cols, rows, rowText, renderRow, belowStats, showViewToggles = true, initialTab = 0, selectable = true }: CrmPageProps) {
  const [tab, setTab] = useState(initialTab);
  const [q, setQ] = useState('');
  const [view, setView] = useState(0);
  const filtered = useMemo(() => rows.filter((r, i) => {
    const tf = tabFilters?.[tab];
    if (tf && !tf(r, i)) return false;
    if (q && !rowText(r).toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  }), [rows, tab, q, tabFilters, rowText]);
  const toolbar = right ?? <>
    {showViewToggles && <ViewToggles mode={view} onMode={setView} />}
    {actions}
  </>;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader icon={icon} title={<span className="font-medium">{title}</span>} searchPlaceholder={search} searchValue={q} onSearch={setQ} />
      <TabStrip tabs={tabs} active={tab} onTab={setTab} right={toolbar} />
      {stats && <StatsRow stats={stats} />}
      {belowStats}
      <div className="flex min-h-0 flex-1 flex-col" style={{ animation: 'fade-in .28s cubic-bezier(.16,1,.3,1) both' }}>
        <CrmTable cols={cols} selectable={selectable}>
          {filtered.map((r, i) => renderRow(r, i))}
          {filtered.length === 0 && (
            <tr><td colSpan={cols.length + 3} className="h-24 text-center text-label text-textMuted">No results for “{q}”</td></tr>
          )}
        </CrmTable>
      </div>
    </div>
  );
}

/* ---------------- Network ---------------- */
export function NetworkPage() {
  return (
    <CrmPage
      icon={<Share2 className="size-4 text-textMuted" strokeWidth={1.8} />} title="Network" search="Search people"
      tabs={[{ label: 'All', count: 140 }, { label: 'Customers', count: 94 }, { label: 'Prospects', count: 46 }, { label: 'Strong', count: 30 }, { label: 'Going cold', count: 10 }]}
      tabFilters={[() => true, () => true, () => false, r => r.strength === 'Strong', () => false]}
      stats={[
        { label: 'People', value: '140', sub: 'Across 51 customers' },
        { label: 'Strong relationships', value: '30', sub: 'Good or better at 50 of 51 customers' },
        { label: 'Going cold', value: '10', valueTone: 'orange', sub: 'Used to talk, quiet for 2+ weeks' },
        { label: 'Meetings booked', value: '10', sub: 'People with a meeting coming up' },
      ]}
      showViewToggles={false}
      right={<>
        <GhostBtn><SlidersHorizontal className="size-4" /> Filter</GhostBtn>
        <Toggles icons={[<Table2 key="t" className="size-3.5" />, <LayoutGrid key="g" className="size-3.5" />, <Share2 key="s" className="size-3.5" />]} />
        <Bar />
        <GhostBtn><EditIcon /> Edit View</GhostBtn>
        <Bar />
        <GhostBtn><CircleArrowDown className="size-4" /> Export</GhostBtn>
        <Bar />
        <PrimaryBtn><Plus className="size-3.5" /> Add person</PrimaryBtn>
      </>}
      cols={[
        { label: <ThIcon><UserRound /> Person</ThIcon>, width: 260 },
        { label: <ThIcon><Building2 /> Company</ThIcon>, width: 200 },
        { label: <ThIcon><Gauge /> Strength</ThIcon>, width: 130, sort: 'desc' },
        { label: <ThIcon><MessageSquareQuote /> Why</ThIcon>, width: 300 },
        { label: <ThIcon><Clock /> Last contact</ThIcon>, width: 140 },
        { label: <ThIcon><Calendar /> Next meeting</ThIcon>, width: 180 },
      ]}
      rows={NETWORK} rowText={r => `${r.name} ${r.role} ${r.company}`}
      renderRow={(r, i) => (
        <Tr index={i} key={r.name + r.company + i}>
          <Td sticky>
            <span className="flex min-w-0 items-center gap-2.5">
              <PersonAvatar name={r.name} size={20} />
              <span className="truncate">{r.name} <span className="text-textMuted">· {r.role}</span></span>
            </span>
          </Td>
          <Td>{companyCell(r.company)}</Td>
          <Td><Pill tone="green" dot>{r.strength}</Pill></Td>
          <Td className="text-textSecondary"><span className="block truncate">{r.why}</span></Td>
          <Td className="text-textSecondary">{r.last}</Td>
          <Td className="text-textSecondary">{r.next}</Td>
        </Tr>
      )}
    />
  );
}
function Share2Icon() {
  return <svg viewBox="0 0 24 24" className="size-4 text-textMuted" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></svg>;
}

/* ---------------- Helpdesk ---------------- */
const ticketStatusTone: Record<string, 'violet' | 'blue' | 'amber' | 'grey' | 'green'> = { Open: 'violet', New: 'blue', 'On hold': 'amber', Pending: 'grey', Solved: 'green' };
const prioDot: Record<string, string> = { Urgent: '#f04438', High: '#f79009', Normal: '#2e90fa', Low: '#98a2b3' };
export function HelpdeskPage() {
  return (
    <CrmPage
      icon={<LifeBuoy className="size-4 text-textMuted" strokeWidth={1.8} />} title="Helpdesk" search="Search tickets"
      initialTab={2}
      tabs={[{ label: 'My tickets', count: 15 }, { label: 'Unassigned', count: 3 }, { label: 'All open', count: 40 }, { label: 'Due soon', count: 12, tone: 'red' }, { label: 'Pending', count: 13 }, { label: 'Solved' }]}
      tabFilters={[() => true, () => false, r => r.status === 'Open' || r.status === 'New' || r.status === 'On hold', () => true, r => r.status === 'On hold', () => false]}
      stats={[
        { label: 'Open tickets', value: '40', sub: '9 late · 3 unassigned' },
        { label: 'First reply', value: '2h', sub: 'Median, last 7 days' },
        { label: 'Targets met', value: '61%', sub: 'Reply and solve targets, last 7 days' },
        { label: 'Satisfaction', value: '82%', sub: 'Rated 4 or 5 · 22 ratings in 30 days' },
      ]}
      showViewToggles={false}
      right={<>
        <GhostBtn><Inbox className="size-4" /> Every queue <ChevronDown className="size-3.5" /></GhostBtn>
        <GhostBtn><SlidersHorizontal className="size-4" /> Filter</GhostBtn>
        <Toggles count={2} icons={[<Table2 key="t" className="size-3.5" />, <Columns2 key="c" className="size-3.5" />]} />
        <Bar />
        <GhostBtn><EditIcon /> Edit View</GhostBtn>
        <Bar />
        <PrimaryBtn><Plus className="size-3.5" /> New ticket</PrimaryBtn>
      </>}
      cols={[
        { label: <ThIcon><Hash /> Ticket</ThIcon>, width: 116 },
        { label: <ThIcon><Tee /> Subject</ThIcon>, width: 300 },
        { label: <ThIcon><Building2 /> Customer</ThIcon>, width: 200 },
        { label: <ThIcon><UserRound /> Requester</ThIcon>, width: 180 },
        { label: <ThIcon><CircleDot /> Status</ThIcon>, width: 128, sort: 'asc' },
        { label: <ThIcon><Gauge /> Priority</ThIcon>, width: 112 },
        { label: <ThIcon><Clock /> Target</ThIcon>, width: 112 },
      ]}
      rows={TICKETS} rowText={r => `${r.code} ${r.subject} ${r.customer} ${r.requester}`}
      renderRow={(r, i) => (
        <Tr index={i} key={r.code}>
          <Td sticky>
            <span className="flex items-center gap-2"><span className="size-1.5 rounded-full" style={{ background: prioDot[r.priority] }} /><span className="tabular-nums">{r.code}</span></span>
          </Td>
          <Td>{r.subject}</Td>
          <Td>{companyCell(r.customer)}</Td>
          <Td><span className="flex items-center gap-2 text-textSecondary"><PersonAvatar name={r.requester} size={20} />{r.requester}</span></Td>
          <Td><Pill tone={ticketStatusTone[r.status]} dot>{r.status}</Pill></Td>
          <Td><span className="flex items-center gap-2 text-textSecondary"><span className="size-1.5 rounded-full" style={{ background: prioDot[r.priority] }} />{r.priority}</span></Td>
          <Td className={r.targetTone === 'red' ? 'text-destructive' : r.targetTone === 'orange' ? 'text-[#dc6803]' : 'text-textMuted'}>{r.target}</Td>
        </Tr>
      )}
    />
  );
}

/* ---------------- Documents ---------------- */
function DocGlyph({ type }: { type: string }) {
  const color = type === 'PDF' ? '#f04438' : type === 'DOCX' ? '#2e90fa' : type === 'PPTX' ? '#f79009' : '#12b76a';
  const icon = type === 'CSV' || type === 'XLSX' ? <FileSpreadsheet strokeWidth={1.8} /> : type === 'PPTX' ? <Presentation strokeWidth={1.8} /> : <FileText strokeWidth={1.8} />;
  return <span className="shrink-0 text-[0px] [&>svg]:size-4" style={{ color }}>{icon}</span>;
}
export function DocumentsPage() {
  return (
    <CrmPage
      icon={<FileText className="size-4 text-textMuted" strokeWidth={1.8} />} title="Documents" search="Search documents"
      selectable={false}
      tabs={[{ label: 'All documents', count: 23 }, { label: 'PDFs', count: 7 }, { label: 'Docs', count: 6 }, { label: 'Sheets', count: 6 }, { label: 'Slides', count: 4 }]}
      tabFilters={[() => true, r => r.type === 'PDF', r => r.type === 'DOCX', r => r.type === 'CSV' || r.type === 'XLSX', r => r.type === 'PPTX']}
      showViewToggles={false}
      right={<>
        <Toggles count={2} icons={[<Table2 key="t" className="size-3.5" />, <LayoutGrid key="g" className="size-3.5" />]} />
        <Bar />
        <GhostBtn><EditIcon /> Edit View</GhostBtn>
        <BorderBtn>All companies <ChevronDown className="size-3.5 text-textMuted" /></BorderBtn>
        <PrimaryBtn><Upload className="size-3.5" /> Upload</PrimaryBtn>
      </>}
      cols={[
        { label: <ThIcon><FileText /> Document</ThIcon>, width: 280 },
        { label: <ThIcon><Building2 /> Company</ThIcon>, width: 220 },
        { label: <ThIcon><Diamond /> Type</ThIcon>, width: 110 },
        { label: <ThIcon><AlignLeft /> Description</ThIcon>, width: 360 },
        { label: <ThIcon><UserRound /> Uploaded by</ThIcon>, width: 190 },
        { label: <ThIcon><CalendarClock /> Uploaded</ThIcon>, width: 140 },
      ]}
      rows={DOCUMENTS} rowText={r => `${r.title} ${r.company} ${r.type} ${r.by}`}
      renderRow={(r, i) => (
        <Tr index={i} key={r.title + r.company + i}>
          <Td sticky>
            <span className="flex min-w-0 items-center gap-2.5">
              <DocGlyph type={r.type} />
              <span className="truncate">{r.title}</span>
            </span>
          </Td>
          <Td>{companyCell(r.company)}</Td>
          <Td className="text-textSecondary">{r.type}</Td>
          <Td className="text-textMuted"><span className="block truncate">{r.desc}</span></Td>
          <Td><span className="flex items-center gap-2 text-textSecondary"><PersonAvatar name={r.by} size={20} />{r.by}</span></Td>
          <Td className="text-textSecondary">{r.when}</Td>
        </Tr>
      )}
    />
  );
}

/* ---------------- Workflows ---------------- */
function StepChip({ kind }: { kind: string }) {
  const icons: Record<string, React.ReactNode> = {
    task: <SquareCheck className="size-3" />,
    mail: <Mail className="size-3" />,
    doc: <FileText className="size-3" />,
    bell: <Bell className="size-3" />,
    agent: <Petal agent="rune" size={12} />,
    link: <Link2 className="size-3" />,
  };
  return (
    <span className="flex size-5 items-center justify-center rounded-[4px] border border-border text-textSecondary">
      {icons[kind] ?? icons.task}
    </span>
  );
}
function WorkflowSwitch({ on }: { on: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span className={`relative h-4 w-7 shrink-0 rounded-full transition-colors duration-200 ${on ? 'bg-[#18181b] dark:bg-white' : 'bg-[#e4e4e7] dark:bg-white/15'}`}>
        <span className="absolute top-0.5 size-3 rounded-full bg-white shadow transition-all duration-200 dark:bg-[#18181b]" style={{ left: on ? 14 : 2 }} />
      </span>
      <span className="text-caption text-textMuted">{on ? 'On' : 'Paused'}</span>
    </span>
  );
}
function WorkflowIcon({ className = 'size-4 text-textMuted' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="5" r="2.2" /><circle cx="6" cy="19" r="2.2" /><circle cx="18" cy="19" r="2.2" /><path d="M12 7.2V12M12 12 7.2 16.8M12 12l4.8 4.8" /></svg>;
}
export function WorkflowsPage() {
  const [state, setState] = useState(WORKFLOWS.map(w => w.on));
  return (
    <CrmPage
      icon={<WorkflowIcon />} title="Workflows" search="Search workflows"
      selectable={false}
      tabs={[{ label: 'All', count: 31 }, { label: 'On', count: 22 }, { label: 'Paused', count: 9 }]}
      tabFilters={[() => true, (_r, i) => state[i], (_r, i) => !state[i]]}
      showViewToggles={false}
      right={<>
        <Toggles count={2} icons={[<LayoutGrid key="g" className="size-3.5" />, <List key="l" className="size-3.5" />]} />
        <Bar />
        <GhostBtn><EditIcon /> Edit View</GhostBtn>
        <BorderBtn><LayoutTemplate className="size-4" /> Templates</BorderBtn>
        <PrimaryBtn><Plus className="size-3.5" /> New workflow</PrimaryBtn>
      </>}
      cols={[
        { label: <ThIcon><WorkflowIcon className="size-3.5" /> Workflow</ThIcon>, width: 300 },
        { label: <ThIcon><Power /> Status</ThIcon>, width: 130 },
        { label: <ThIcon><Zap /> Trigger</ThIcon>, width: 260 },
        { label: <ThIcon><CalendarClock /> Schedule</ThIcon>, width: 190 },
        { label: <ThIcon><List /> Steps</ThIcon>, width: 200 },
        { label: <ThIcon><Clock /> Last run</ThIcon>, width: 112 },
      ]}
      rows={WORKFLOWS} rowText={r => `${r.name} ${r.trigger} ${r.schedule}`}
      renderRow={(r, i) => (
        <Tr index={i} key={r.name}>
          <Td sticky>{r.name}</Td>
          <Td>
            <button onClick={() => setState(s => s.map((v, j) => (j === i ? !v : v)))} aria-label={`Toggle ${r.name}`}>
              <WorkflowSwitch on={state[i]} />
            </button>
          </Td>
          <Td className="text-textSecondary">{r.trigger}</Td>
          <Td className="text-textSecondary">{r.schedule}</Td>
          <Td>
            <span className="flex items-center gap-1">
              {r.steps.map((s: string, j: number) => <StepChip key={j} kind={s} />)}
              {r.connect && (
                <span className="ml-1 inline-flex h-5 items-center gap-1 rounded-full border border-[#fedf89] bg-[#fffaeb] px-1.5 text-micro font-medium text-[#b54708] dark:bg-amber-500/10">
                  <TriangleAlert className="size-3" /> Connect
                </span>
              )}
            </span>
          </Td>
          <Td className="text-textSecondary">{r.last}</Td>
        </Tr>
      )}
    />
  );
}

/* ---------------- Invoices ---------------- */
export function InvoicesPage() {
  return (
    <CrmPage
      icon={<ReceiptText className="size-4 text-textMuted" strokeWidth={1.8} />} title="Invoices" search="Search invoices"
      tabs={[{ label: 'All', count: 236 }, { label: 'Drafts', count: 0 }, { label: 'Sent', count: 16 }, { label: 'Overdue', count: 17, tone: 'red' }, { label: 'Paid', count: 167 }, { label: 'Upcoming', count: 36 }]}
      tabFilters={[() => true, () => false, () => false, () => true, () => false, () => false]}
      stats={[
        { label: 'Outstanding', value: '$186,250', sub: '33 invoices waiting for payment', spark: [20, 22, 24, 26, 32, 40] },
        { label: 'Overdue', value: '$81,120', valueTone: 'red', sub: '17 invoices · oldest 118 days late', spark: [18, 20, 22, 26, 34, 44] },
        { label: 'Collected this month', value: '$14,540', sub: 'Paid in 15 days on average', spark: [22, 18, 38, 35, 34, 35, 33, 20, 22, 35, 35, 16] },
        { label: 'Next 30 days', value: '$127,660', sub: '22 invoices to go out', spark: [36, 14, 32, 34, 30, 34, 14, 30, 18, 22] },
      ]}
      showViewToggles={false}
      right={<>
        <GhostBtn><SlidersHorizontal className="size-4" /> Filter</GhostBtn>
        <GhostBtn><EditIcon /> Edit View</GhostBtn>
        <Bar />
        <GhostBtn><CircleArrowDown className="size-4" /> Export</GhostBtn>
        <Bar />
        <PrimaryBtn><Plus className="size-3.5" /> New invoice</PrimaryBtn>
      </>}
      cols={[
        { label: <ThIcon><Hash /> Invoice</ThIcon>, width: 170 },
        { label: <ThIcon><Building2 /> Customer</ThIcon>, width: 220 },
        { label: <ThIcon><CircleDot /> Status</ThIcon>, width: 150, sort: 'asc' },
        { label: <ThIcon><CircleDollarSign /> Amount</ThIcon>, width: 140 },
        { label: <ThIcon><Calendar /> Issued</ThIcon>, width: 140 },
        { label: <ThIcon><CalendarClock /> Due</ThIcon>, width: 140 },
        { label: <ThIcon><FileSignature /> Contract</ThIcon>, width: 120 },
        { label: <ThIcon><CircleCheck /> Paid</ThIcon>, width: 110 },
      ]}
      rows={INVOICES} rowText={r => `${r.code} ${r.customer}`}
      renderRow={(r, i) => (
        <Tr index={i} key={r.code}>
          <Td sticky className="tabular-nums">{r.code}</Td>
          <Td>{companyCell(r.customer)}</Td>
          <Td><Pill tone="red" dot>Overdue</Pill></Td>
          <Td className="tabular-nums">{money(r.amount)}</Td>
          <Td className="text-textSecondary">{r.issued}</Td>
          <Td className="text-destructive">{r.dueLabel}</Td>
          <Td className="tabular-nums text-textMuted">{r.contract}</Td>
          <Td className="text-textMuted">—</Td>
        </Tr>
      )}
    />
  );
}

/* ---------------- Balances ---------------- */
const AGE_ROWS = [
  { label: 'Current', value: 105130, color: 'var(--age-5)', sq: '#6da7ec' },
  { label: '1–30 days', value: 12850, color: 'var(--age-4)', sq: '#3987e5' },
  { label: '31–60 days', value: 50080, color: 'var(--age-3)', sq: '#256abf' },
  { label: '61–90 days', value: 5550, color: 'var(--age-2)', sq: '#184f95' },
  { label: '90+ days', value: 12640, color: 'var(--age-1)', sq: '#0d3866' },
];
export function BalancesPage() {
  const cell = (v: number | null, sq?: string) => v === null
    ? <span className="text-textMuted">—</span>
    : <span className="flex items-center gap-1.5 tabular-nums">{sq && <span className="size-2 rounded-[2px]" style={{ background: sq }} />}{money(v)}</span>;
  return (
    <CrmPage
      icon={<WalletIcon />} title="Balances" search="Search balances"
      tabs={[{ label: 'By customer', count: 21 }, { label: 'Overdue invoices', count: 17 }]}
      tabFilters={[() => true, r => r.overdue !== null]}
      stats={[
        { label: 'Outstanding', value: '$186,250', sub: '21 customers owe you' },
        { label: 'Overdue', value: '$81,120', valueTone: 'red', sub: '17 invoices past due' },
        { label: 'Overdue share', value: '44%', sub: 'of everything owed is late' },
        { label: 'Over 90 days', value: '$12,640', sub: '4 invoices' },
      ]}
      belowStats={
        <div className="shrink-0 border-b border-border px-5 py-4">
          <div className="mb-3 text-caption text-textMuted">Receivables by age</div>
          <div className="flex h-2.5 overflow-hidden rounded-full">
            {AGE_ROWS.map(a => <div key={a.label} style={{ width: `${(a.value / 186250) * 100}%`, background: a.color }} />)}
          </div>
          <div className="mt-3 grid grid-cols-5">
            {AGE_ROWS.map(a => (
              <div key={a.label}>
                <div className="flex items-center gap-1.5 text-caption text-textMuted"><span className="size-2 rounded-[2px]" style={{ background: a.sq }} /> {a.label}</div>
                <div className="mt-0.5 text-label text-textPrimary">{money(a.value)}</div>
              </div>
            ))}
          </div>
        </div>
      }
      selectable={false} showViewToggles={false}
      right={<>
        <GhostBtn><EditIcon /> Edit View</GhostBtn>
        <GhostBtn><CircleArrowDown className="size-4" /> Export</GhostBtn>
      </>}
      cols={[
        { label: <ThIcon><Building2 /> Customer</ThIcon>, width: 250 },
        { label: <ThIcon><CircleDollarSign /> Outstanding</ThIcon>, width: 160 },
        { label: <ThIcon><CircleAlert /> Overdue</ThIcon>, width: 150 },
        { label: 'Current', width: 140 },
        { label: '1–30 days', width: 140 },
        { label: '31–60 days', width: 140 },
        { label: '61–90 days', width: 140 },
        { label: '90+ days', width: 140 },
      ]}
      rows={BALANCES} rowText={r => r.customer}
      renderRow={(r, i) => (
        <Tr index={i} key={r.customer}>
          <Td sticky>{companyCell(r.customer)}</Td>
          <Td className="tabular-nums">{money(r.outstanding)}</Td>
          <Td>{cell(r.overdue)}</Td>
          <Td>{cell(r.current, '#6da7ec')}</Td>
          <Td>{cell(r.d1, '#3987e5')}</Td>
          <Td>{cell(r.d31, '#256abf')}</Td>
          <Td>{cell(r.d61, '#184f95')}</Td>
          <Td>{cell(r.d90, '#0d3866')}</Td>
        </Tr>
      )}
    />
  );
}
function WalletIcon() {
  return <svg viewBox="0 0 24 24" className="size-4 text-textMuted" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2" /><path d="M3 7v10a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2Z" /><circle cx="16.5" cy="14.5" r="1" fill="currentColor" /></svg>;
}

/* ---------------- Transactions ---------------- */
function BrandMark({ brand }: { brand: string }) {
  if (brand === 'stripe') return <span className="flex h-4 items-center rounded-[3px] bg-[#635bff] px-1 text-[8px] font-bold italic text-white">stripe</span>;
  if (brand === 'visa') return <span className="flex h-4 items-center rounded-[3px] bg-[#1a1f71] px-1 text-[8px] font-bold italic text-white">VISA</span>;
  if (brand === 'mc') return <span className="relative flex h-4 w-6 items-center"><span className="absolute left-0 size-3 rounded-full bg-[#eb001b]" /><span className="absolute left-2 size-3 rounded-full bg-[#f79e1b] opacity-90" /></span>;
  if (brand === 'applepay') return <span className="flex h-4 w-4 items-center justify-center rounded-[3px] bg-black text-white"><svg viewBox="0 0 24 24" className="size-2.5" fill="currentColor"><path d="M16.4 12.7c0-2 1.6-3 1.7-3.1-1-1.4-2.5-1.6-3-1.6-1.3-.1-2.5.8-3.1.8s-1.6-.7-2.7-.7c-1.4 0-2.7.8-3.4 2.1-1.5 2.5-.4 6.3 1 8.4.7 1 1.5 2.1 2.6 2.1 1 0 1.4-.7 2.7-.7s1.6.7 2.7.7 1.8-1 2.5-2c.8-1.1 1.1-2.2 1.1-2.3-.1 0-2.1-.8-2.1-3.7ZM14.8 6.8c.6-.7 1-1.7.9-2.7-1 .1-2.1.6-2.8 1.4-.6.7-1.1 1.7-.9 2.6 1 .1 2.1-.5 2.8-1.3Z" /></svg></span>;
  return <span className="flex h-4 items-center rounded-[3px] bg-black px-1 text-[8px] font-semibold text-white">Revolut</span>;
}
export function TransactionsPage() {
  return (
    <CrmPage
      icon={<ArrowSwapIcon />} title="Transactions" search="Search transactions"
      tabs={[{ label: 'All transactions', count: 178 }, { label: 'Payments', count: 167 }, { label: 'Refunds', count: 7 }, { label: 'Pending', count: 4 }]}
      tabFilters={[() => true, r => r.type === 'Payment', r => r.type === 'Refund', r => r.status === 'Pending']}
      stats={[
        { label: 'Collected, last 30 days', value: '$21,590', sub: '6 payments' },
        { label: 'Refunded, last 30 days', value: '$0', sub: '0 refunds' },
        { label: 'Pending', value: '$12,740', sub: 'Bank transfers still clearing' },
        { label: 'Net collected, 2026 to date', value: '$2,278,622', sub: '142 payments, net of refunds' },
      ]}
      selectable={false} showViewToggles={false}
      right={<>
        <span className="flex items-center gap-1.5 pr-1 text-label text-textSecondary">
          <span className="flex size-5 items-center justify-center rounded-[6px] bg-[#635bff] text-[11px] font-bold text-white">S</span>
          <span className="size-1.5 rounded-full bg-[#12b76a]" /> Synced 12 min ago
          <RefreshCw className="ml-0.5 size-3.5 text-textMuted" />
        </span>
        <GhostBtn><EditIcon /> Edit View</GhostBtn>
        <GhostBtn><CircleArrowDown className="size-4" /> Export</GhostBtn>
      </>}
      cols={[
        { label: <ThIcon><Hash /> Transaction</ThIcon>, width: 170 },
        { label: <ThIcon><Calendar /> Date</ThIcon>, width: 140 },
        { label: <ThIcon><Building2 /> Customer</ThIcon>, width: 240 },
        { label: <ThIcon><ReceiptText /> Invoice</ThIcon>, width: 150 },
        { label: <ThIcon><ArrowUpDown /> Type</ThIcon>, width: 130 },
        { label: <ThIcon><CreditCard /> Method</ThIcon>, width: 210 },
        { label: <ThIcon><CircleDot /> Status</ThIcon>, width: 150 },
      ]}
      rows={TRANSACTIONS} rowText={r => `${r.code} ${r.customer} ${r.invoice} ${r.method}`}
      renderRow={(r, i) => (
        <Tr index={i} key={r.code}>
          <Td sticky>
            <span className="flex items-center gap-2 tabular-nums">
              {r.dir === 'in' ? <ArrowDownLeft className="size-3.5 text-textMuted" /> : <ArrowUpRight className="size-3.5 text-textMuted" />}
              {r.code}
            </span>
          </Td>
          <Td className="text-textSecondary">{r.date}</Td>
          <Td>{companyCell(r.customer)}</Td>
          <Td>
            <span className="inline-flex h-5 items-center gap-1 rounded-md border border-border px-1.5 text-tiny tabular-nums text-textSecondary">
              <ReceiptText className="size-3 text-textMuted" /> {r.invoice}
            </span>
          </Td>
          <Td className="text-textSecondary">{r.type}</Td>
          <Td><span className="flex items-center gap-2 text-textSecondary"><BrandMark brand={r.brand} />{r.method}</span></Td>
          <Td><Pill tone={r.status === 'Succeeded' ? 'green' : 'grey'}>{r.status}</Pill></Td>
        </Tr>
      )}
    />
  );
}
function ArrowSwapIcon({ small }: { small?: boolean }) {
  return <svg viewBox="0 0 24 24" className={small ? 'size-3.5' : 'size-4 text-textMuted'} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 7h13m0 0-3-3m3 3-3 3M20 17H7m0 0 3 3m-3-3 3-3" /></svg>;
}

export const companyCell = (name: string, extra?: React.ReactNode) => (
  <span className="flex min-w-0 items-center gap-2.5">
    <CompanyMark name={name} />
    <span className="truncate text-textPrimary">{name}</span>
    {extra}
  </span>
);

/* ---------------- Leads ---------------- */
const stageTone: Record<Lead['stage'], 'blue' | 'amber' | 'violet' | 'grey'> = { Qualified: 'blue', Negotiation: 'amber', Proposal: 'violet', New: 'grey' };
export function LeadsPage() {
  return (
    <CrmPage
      icon={<CircleDot className="size-4 text-textMuted" strokeWidth={1.8} />} title="Leads" search="Search leads"
      tabs={[{ label: 'Open', count: 28 }, { label: 'My leads', count: 8 }, { label: 'Won', count: 45 }, { label: 'Lost', count: 15 }, { label: 'All', count: 88 }]}
      tabFilters={[() => true, r => r.contact === 'Veronica Han', () => false, () => false, () => true]}
      stats={[
        { label: 'Open pipeline', value: '$1,191,240', sub: '28 open leads' },
        { label: 'Weighted', value: '$362,922', sub: 'Value × probability' },
        { label: 'Win rate', value: '60%', sub: '6 of 10 closed in 90 days' },
        { label: 'Days to close', value: '43', sub: 'Average for won leads' },
      ]}
      showViewToggles={false}
      right={<>
        <Toggles icons={[<Table2 key="t" className="size-3.5" />, <PanelLeft key="p" className="size-3.5" />, <CalendarDays key="d" className="size-3.5" />]} />
        <Bar />
        <GhostBtn><EditIcon /> Edit View</GhostBtn>
        <Bar />
        <GhostBtn><CircleArrowDown className="size-4" /> Export</GhostBtn>
        <Bar />
        <PrimaryBtn><Plus className="size-3.5" /> New lead</PrimaryBtn>
      </>}
      cols={[
        { label: <ThIcon><Building2 /> Company</ThIcon>, width: 260 },
        { label: <ThIcon><CircleDot /> Stage</ThIcon>, width: 150 },
        { label: <ThIcon><CircleDollarSign /> Value</ThIcon>, width: 140 },
        { label: <ThIcon><Gauge /> Probability</ThIcon>, width: 140 },
        { label: <ThIcon><CalendarClock /> Expected close</ThIcon>, width: 150 },
        { label: <ThIcon><UserRound /> Contact</ThIcon>, width: 260 },
        { label: <ThIcon><List /> Next step</ThIcon>, width: 180 },
      ]}
      rows={LEADS} rowText={r => `${r.company} ${r.contact} ${r.stage}`}
      renderRow={(r: Lead, i) => (
        <Tr index={i} key={r.company + i}>
          <Td sticky>{companyCell(r.company, r.upsell && <TagPill>Upsell</TagPill>)}</Td>
          <Td><Pill tone={stageTone[r.stage]} dot>{r.stage}</Pill></Td>
          <Td><span className="tabular-nums">{money(r.value)}</span> <span className="text-textMuted">/ yr</span></Td>
          <Td>
            <span className="flex items-center gap-2">
              <span className="h-[3px] w-10 overflow-hidden rounded-full bg-[#eaecf0] dark:bg-white/10">
                <span className="block h-full bg-series1" style={{ width: `${r.prob}%` }} />
              </span>
              <span className="tabular-nums text-textSecondary">{r.prob}%</span>
            </span>
          </Td>
          <Td className="text-textSecondary">{r.close}</Td>
          <Td><span className="text-textPrimary">{r.contact}</span> <span className="text-textMuted">· {r.role}</span></Td>
          <Td className="text-textSecondary">{r.next.replace(/…$/, '')}</Td>
        </Tr>
      )}
    />
  );
}

/* ---------------- Customers ---------------- */
export function CustomersPage() {
  return (
    <CrmPage
      icon={<Users className="size-4 text-textMuted" strokeWidth={1.8} />} title="Customers" search="Search customers"
      tabs={[
        { label: <><Table2 className="size-3.5" /> Table View</> },
        { label: <><List className="size-3.5" /> List View</> },
        { label: <><Kanban className="size-3.5" /> Kanban</> },
        { label: '+ View', sep: true },
      ]}
      tabFilters={[() => true, () => true, () => true, () => true]} showViewToggles={false}
      stats={[
        { label: 'Customers', value: '50', sub: '51 with a live contract' },
        { label: 'Annual recurring revenue', value: '$3,215,520', sub: '51 live contracts' },
        { label: 'Growing', value: '18 of 25', sub: '25 new in the last 6 months' },
        { label: 'Owed to you', value: '$186,250', sub: `${money(81120)} overdue` },
      ]}
      right={<>
        <GhostBtn><CircleArrowDown className="size-4" /> Export Table</GhostBtn>
        <Bar />
        <GhostBtn><SlidersHorizontal className="size-4" /> Filter &amp; Sort</GhostBtn>
        <GhostBtn><EditIcon /> Edit View</GhostBtn>
        <Bar />
        <PrimaryBtn><Plus className="size-3.5" /> Add Company</PrimaryBtn>
      </>}
      cols={[
        { label: <ThIcon><Building2 /> Company</ThIcon>, width: 266 },
        { label: <ThIcon><MapPin /> Location</ThIcon>, width: 293 },
        { label: <ThIcon><UserRound /> Founder</ThIcon>, width: 221 },
        { label: <ThIcon><Users /> Employees</ThIcon>, width: 195 },
        { label: <ThIcon><Globe /> Website</ThIcon>, width: 168 },
      ]}
      rows={CUSTOMERS} rowText={r => `${r.name} ${r.location} ${r.founder}`}
      renderRow={(r, i) => (
        <Tr index={i} key={r.name}>
          <Td sticky>{companyCell(r.name)}</Td>
          <Td className="text-textSecondary"><span className="mr-1.5 text-[13px]">{r.flag}</span>{r.location}</Td>
          <Td><span className="flex items-center gap-2"><PersonAvatar name={r.founder} size={18} />{r.founder}</span></Td>
          <Td className="tabular-nums text-textSecondary">{r.employees.replace(/[\s,]/g, '')}</Td>
          <Td className="text-textMuted"><Link2 className="mr-1.5 inline size-3.5 align-[-2px]" />{r.website}</Td>
        </Tr>
      )}
    />
  );
}

/* ---------------- Quotes ---------------- */
const quoteTone: Record<string, 'violet' | 'blue' | 'grey' | 'green' | 'red' | 'amber'> = {
  Viewed: 'violet', 'Viewed ×2': 'violet', Sent: 'blue', Draft: 'grey', Accepted: 'green', Declined: 'red', Expired: 'amber',
};
export function QuotesPage() {
  return (
    <CrmPage
      icon={<FileText className="size-4 text-textMuted" strokeWidth={1.8} />} title="Quotes" search="Search quotes"
      tabs={[{ label: 'All', count: 66 }, { label: 'Drafts', count: 3 }, { label: 'Sent', count: 12 }, { label: 'Accepted', count: 45 }, { label: 'Declined', count: 4 }, { label: 'Expired', count: 2 }]}
      tabFilters={[() => true, r => r.status === 'Draft', r => r.status === 'Sent' || r.status.startsWith('Viewed'), () => false, () => false, () => false]}
      stats={[
        { label: 'Open quotes', value: '$329,384', sub: '12 waiting for an answer' },
        { label: 'Accepted, 90 days', value: '$302,880', sub: '5 signed' },
        { label: 'Acceptance rate', value: '83%', sub: 'Accepted out of answered, 90 days' },
        { label: 'Time to accept', value: '8 days', sub: 'From sent to signed, on average' },
      ]}
      showViewToggles={false}
      right={<>
        <GhostBtn><SlidersHorizontal className="size-4" /> Filter</GhostBtn>
        <GhostBtn><EditIcon /> Edit View</GhostBtn>
        <Bar />
        <GhostBtn><CircleArrowDown className="size-4" /> Export</GhostBtn>
        <Bar />
        <PrimaryBtn><Plus className="size-3.5" /> New quote</PrimaryBtn>
      </>}
      cols={[
        { label: <ThIcon><Hash /> Quote</ThIcon>, width: 150 },
        { label: <ThIcon><Tee /> Title</ThIcon>, width: 260 },
        { label: <ThIcon><Building2 /> Lead or customer</ThIcon>, width: 210 },
        { label: <ThIcon><CircleDot /> Status</ThIcon>, width: 140, sort: 'asc' },
        { label: <ThIcon><CircleDollarSign /> Total</ThIcon>, width: 130 },
        { label: <ThIcon><Calendar /> Sent</ThIcon>, width: 130 },
        { label: <ThIcon><CalendarClock /> Valid until</ThIcon>, width: 130 },
      ]}
      rows={QUOTES} rowText={r => `${r.code} ${r.title} ${r.customer} ${r.status}`}
      renderRow={(r, i) => (
        <Tr index={i} key={r.code}>
          <Td sticky className="tabular-nums">{r.code}{r.version && <span className="text-textMuted"> · {r.version}</span>}</Td>
          <Td className="text-textSecondary">{r.title}</Td>
          <Td>{companyCell(r.customer)}</Td>
          <Td><Pill tone={quoteTone[r.status]} dot>{r.status}</Pill></Td>
          <Td className="tabular-nums">{money(r.total)}</Td>
          <Td className="text-textSecondary">{r.sent}</Td>
          <Td className={r.validWarn ? 'text-[#dc6803]' : 'text-textSecondary'}>{r.valid}</Td>
        </Tr>
      )}
    />
  );
}

/* ---------------- Contracts ---------------- */
const contractTone: Record<string, 'green' | 'blue' | 'grey' | 'amber'> = { Active: 'green', 'Awaiting signature': 'blue', Draft: 'grey', Expiring: 'amber', Ended: 'grey' };
export function ContractsPage() {
  return (
    <CrmPage
      icon={<FileSignature className="size-4 text-textMuted" strokeWidth={1.8} />} title="Contracts" search="Search contracts"
      tabs={[
        { label: 'All contracts', count: 65 }, { label: 'Active', count: 43, dot: '#12b76a' }, { label: 'Expiring', count: 8, dot: '#f79009' },
        { label: 'Awaiting signature', count: 11, dot: '#2e90fa' }, { label: 'Draft', count: 3, dot: '#98a2b3' }, { label: 'Ended', count: 0, dot: '#475467' },
      ]}
      tabFilters={[() => true, r => r.status === 'Active', r => r.status === 'Expiring', r => r.status === 'Awaiting signature', r => r.status === 'Draft', r => r.status === 'Ended']}
      stats={[
        { label: 'Live contracts', value: '51', sub: '$3,215,520 a year' },
        { label: 'Renewing in 60 days', value: '$427,920', sub: '8 contracts' },
        { label: 'Awaiting signature', value: '11', sub: '$37,920 a year' },
        { label: 'Average contract', value: '$63,049', sub: 'Per year, live contracts' },
      ]}
      showViewToggles={false}
      right={<>
        <Toggles count={2} icons={[<Table2 key="t" className="size-3.5" />, <PanelLeft key="p" className="size-3.5" />]} />
        <Bar />
        <GhostBtn><EditIcon /> Edit View</GhostBtn>
        <Bar />
        <GhostBtn><CircleArrowDown className="size-4" /> Export</GhostBtn>
        <Bar />
        <PrimaryBtn><Plus className="size-3.5" /> New contract</PrimaryBtn>
      </>}
      cols={[
        { label: <ThIcon><FileSignature /> Contract</ThIcon>, width: 300 },
        { label: <ThIcon><Building2 /> Customer</ThIcon>, width: 240 },
        { label: <ThIcon><CircleDot /> Status</ThIcon>, width: 170 },
        { label: <ThIcon><CircleDollarSign /> Annual Value</ThIcon>, width: 160 },
        { label: <ThIcon><Calendar /> Start</ThIcon>, width: 150 },
        { label: <ThIcon><CalendarClock /> Renewal</ThIcon>, width: 132 },
      ]}
      rows={CONTRACTS} rowText={r => `${r.name} ${r.code} ${r.customer} ${r.status}`}
      renderRow={(r, i) => (
        <Tr index={i} key={r.code}>
          <Td sticky>{r.name} <span className="ml-1 tabular-nums text-textMuted">{r.code}</span></Td>
          <Td>{companyCell(r.customer)}</Td>
          <Td><Pill tone={contractTone[r.status]} dot>{r.status}</Pill></Td>
          <Td className="tabular-nums">{money(r.value)}</Td>
          <Td className="text-textSecondary">{r.start}</Td>
          <Td className="text-textSecondary">{r.renewal}</Td>
        </Tr>
      )}
    />
  );
}
