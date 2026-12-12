import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignLeft, ArrowDownLeft, ArrowUpDown, ArrowUpRight, Bell, Building2, Calendar, CalendarClock, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleAlert, CircleArrowDown, CircleCheck, CircleDollarSign, CircleDot, Clock, Columns2, CreditCard, Diamond, FileSignature, FileSpreadsheet, FileText, Folder, Gauge, Globe, Hash,
  History, Inbox, Kanban, LayoutGrid, LayoutTemplate, LifeBuoy, Link2, List, Mail, Map as MapIcon, MapPin, Maximize2, MessageSquareQuote, Minus, PanelLeft, Plus, Power, Presentation,
  ReceiptText, RefreshCw, Rows3, Search, Share2, SlidersHorizontal, SquareCheck, SquareKanban, Table2, TriangleAlert, Upload, UserRound, Users, X, Zap,
} from 'lucide-react';
import { BorderBtn, CrmTable, GhostBtn, PageHeader, PrimaryBtn, Segmented, StatsRow, TabStrip, Td, ThIcon, Tr, ViewToggles, type ColDef, type StatDef, type TabDef } from '../components/Chrome';
import { CompanyMark, PersonAvatar, Petal, Pill, TagPill } from '../components/primitives';
import {
  BALANCES, CONTRACTS, CUSTOMERS, DOCUMENTS, INVOICES, LEADS, NETWORK, QUOTES, TICKETS, TRANSACTIONS, WORKFLOWS, meshFor, money,
} from '../data';
import { DEFAULT_VIEW_CONFIG, ManageViewDrawer, downloadCsv, type ViewConfig } from '../components/Overlays';
import { useAppUI } from '../uiContext';
import {
  AddCompanyWizard, AddPersonDrawer, AnchoredPopover, NewContractWizard, NewInvoiceWizard, NewLeadWizard, NewQuoteWizard, NewTicketWizard, NewWorkflowModal, QUEUES, TEAM, Tile,
  UploadDocumentModal, WorkflowTemplatesModal, fmtDate, num, ratingDot,
  type Billing, type ContractRow, type CustomerRow, type CustomerTag, type DocRow, type InvoiceLine, type InvoiceRow, type InvoiceStatus, type LeadRow, type LeadStage, type NewLead, type Plan,
  type QuoteRow, type Rating, type StepKind, type TicketQueue, type TicketRow, type TicketStatus, type WorkflowRow,
} from './TableWizards';
import {
  BalanceDetailDrawer, ContractDetailView, CustomerDetailView, DocumentPreviewDrawer, InvoiceDetailDrawer, LeadDetailView, PersonDetailDrawer, QuoteDetailView, TicketDetailView,
  TransactionDetailDrawer, WorkflowDetailDrawer, solveQuote, useRecordNav,
} from './RecordDetails';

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

/* ============================================================================
 * Page context — lets toolbar controls and row cells read the page's state.
 * ========================================================================== */
interface PageCtxValue {
  layout: number;
  setLayout: (i: number) => void;
  openManage: (() => void) | null;
  exportRows: (() => void) | null;
  hidden: (col: string) => boolean;
  onRowClick: ((row: any) => void) | null;
}
const PageCtx = createContext<PageCtxValue>({ layout: 0, setLayout: () => {}, openManage: null, exportRows: null, hidden: () => true, onRowClick: null });

/** View toggles bound to the page's layout (table / kanban / cards…). */
function ViewSwitch({ icons }: { icons: React.ReactNode[] }) {
  const { layout, setLayout } = useContext(PageCtx);
  return <ViewToggles mode={layout} onMode={setLayout} options={icons} />;
}
function EditViewBtn() {
  const { openManage } = useContext(PageCtx);
  return <GhostBtn onClick={openManage ?? undefined} title="Edit View"><EditIcon /> Edit View</GhostBtn>;
}
function ExportBtn({ label = 'Export' }: { label?: string }) {
  const { exportRows } = useContext(PageCtx);
  return <GhostBtn onClick={exportRows ?? undefined} title={`Export to CSV`}><CircleArrowDown className="size-4" /> {label}</GhostBtn>;
}
/** Table row that opens its record when the page has an onRowClick. */
function R({ row, index, children }: { row: any; index: number; children?: React.ReactNode }) {
  const { onRowClick } = useContext(PageCtx);
  return <Tr index={index} onClick={onRowClick ? () => onRowClick(row) : undefined}>{children}</Tr>;
}
/** Table cell bound to a column name, so "Manage View → Columns" can hide it. */
function C({ n, children, ...rest }: { n: string; children?: React.ReactNode; sticky?: boolean; className?: string; style?: React.CSSProperties }) {
  const { hidden } = useContext(PageCtx);
  return hidden(n) ? <Td {...rest}>{children}</Td> : null;
}

export interface CsvColumn { header: string; value: (row: any) => string | number | null | undefined }

export interface CrmPageProps {
  icon: React.ReactNode; title: string; search: string;
  tabs: TabDef[]; tabFilters?: ((row: any, index: number) => boolean)[]; stats?: StatDef[];
  actions?: React.ReactNode; right?: React.ReactNode; cols: ColDef[]; rows: any[]; rowText: (r: any) => string;
  renderRow: (r: any, i: number) => React.ReactNode; belowStats?: React.ReactNode; showViewToggles?: boolean;
  initialTab?: number; selectable?: boolean;
  /** Manage View drawer state (row height, column width, hidden columns, overview cards, sort). */
  viewConfig?: ViewConfig;
  onViewConfigChange?: (next: ViewConfig) => void;
  /** Called with the row that was clicked. */
  onRowClick?: (row: any, index: number) => void;
  /** Return a node to replace the table for a non-table layout (kanban, cards, timeline…). */
  renderAlternateView?: (layout: number, rows: any[]) => React.ReactNode;
  /** Column mapping used by Export and by the bulk-action bar. */
  csvColumns?: CsvColumn[];
  /** Extra strip rendered under the tabs (active filter chips, group-by bar…). */
  filterPanel?: React.ReactNode;
  exportName?: string;
  onBulkDelete?: (rows: any[]) => void;
  /** Value used to sort each column (defaults to the column's declared order). */
  sortValue?: (colIdx: number, row: any) => string | number | null | undefined;
  /** Extras for the Manage View drawer. */
  viewDrawer?: { layouts?: string[]; filterSummary?: string; onOpenFilter?: () => void };
  /** Whether the active layout follows the view toggles (default) or the tab index. */
  layoutSource?: 'toggle' | 'tab';
  /** Node rendered straight after the last tab (e.g. "+ View"). */
  afterTabs?: React.ReactNode;
}

export function CrmPage({
  icon, title, search, tabs, tabFilters, stats, actions, right, cols, rows, rowText, renderRow, belowStats,
  showViewToggles = true, initialTab = 0, selectable = true,
  viewConfig, onViewConfigChange, onRowClick, renderAlternateView, csvColumns, filterPanel, exportName, onBulkDelete,
  sortValue, viewDrawer, layoutSource = 'toggle', afterTabs,
}: CrmPageProps) {
  const ui = useAppUI();
  const [tab, setTab] = useState(initialTab);
  const [q, setQ] = useState('');
  const [view, setView] = useState(0);
  const [manageOpen, setManageOpen] = useState(false);
  const [localSort, setLocalSort] = useState<{ name: string | null; dir: 'asc' | 'desc' }>({ name: null, dir: 'asc' });
  const manageEnabled = Boolean(viewConfig && onViewConfigChange);

  useEffect(() => { if (tab >= tabs.length && tabs.length > 0) setTab(tabs.length - 1); }, [tab, tabs.length]);

  /* ---- filtering (tab + search), keeping the original index for tab filters ---- */
  const filtered = useMemo(() => rows.map((r, i) => ({ r, i })).filter(({ r, i }) => {
    const tf = tabFilters?.[tab];
    if (tf && !tf(r, i)) return false;
    if (q && !rowText(r).toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  }), [rows, tab, q, tabFilters, rowText]);

  /* ---- columns (Manage View can hide them) ---- */
  const colName = (i: number) => cols[i].name ?? `Column ${i + 1}`;
  const hiddenCols = viewConfig?.hiddenCols ?? [];
  const visIdx = cols.map((_, i) => i).filter(i => !hiddenCols.includes(colName(i)));
  const vcols = visIdx.map(i => cols[i]);

  /* ---- sorting: one source of truth (drawer state when the page has a view config) ---- */
  const sortName = viewConfig ? viewConfig.sortCol : localSort.name;
  const sortDir: 'asc' | 'desc' = viewConfig ? viewConfig.sortDir : localSort.dir;
  const sortVis = sortName == null ? -1 : vcols.findIndex(c => c.name === sortName);
  const sortOrig = sortVis >= 0 ? visIdx[sortVis] : -1;

  const setSort = (name: string | null, dir: 'asc' | 'desc') => {
    if (manageEnabled) onViewConfigChange!({ ...viewConfig!, sortCol: name, sortDir: dir });
    else setLocalSort({ name, dir });
  };
  const onSortCol = (vi: number) => {
    if (vi < 0 || vi >= vcols.length) return;
    const c = vcols[vi];
    const name = c.name ?? String(vi);
    if (sortName === name) {
      if (sortDir === 'asc') setSort(name, 'desc');
      else setSort(null, 'asc'); // third click clears the sort
    } else setSort(name, c.sort === 'desc' ? 'desc' : 'asc');
  };

  const sorted = useMemo(() => {
    if (sortOrig < 0) return filtered;
    const ci = sortOrig;
    return [...filtered].sort((a, b) => {
      const va = sortValue?.(ci, a.r);
      const vb = sortValue?.(ci, b.r);
      const ea = va == null || va === '', eb = vb == null || vb === '';
      if (ea && eb) return 0;
      if (ea) return 1;
      if (eb) return -1;
      const c = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb), undefined, { numeric: true, sensitivity: 'base' });
      return sortDir === 'desc' ? -c : c;
    });
  }, [filtered, sortOrig, sortDir, sortValue]);
  const list = useMemo(() => sorted.map(p => p.r), [sorted]);

  /* ---- CSV export ---- */
  const exportRows = useCallback((items?: any[]) => {
    const data = items ?? list;
    const spec = csvColumns ?? cols.map((c, i) => ({ header: colName(i), value: (r: any) => sortValue?.(i, r) ?? '' }));
    downloadCsv(
      `${exportName ?? title}.csv`,
      spec.map(c => c.header),
      data.map(r => spec.map(c => { const v = c.value(r); return typeof v === 'number' ? v : v ?? ''; })),
    );
    ui.toast(`Exported ${data.length} ${exportName ?? title}`);
  }, [list, csvColumns, cols, exportName, title, sortValue, ui]);

  const layout = layoutSource === 'tab' ? tab : view;
  const setLayout = layoutSource === 'tab' ? setTab : setView;
  const ctx: PageCtxValue = {
    layout,
    setLayout,
    openManage: manageEnabled ? () => setManageOpen(true) : null,
    exportRows: () => exportRows(),
    hidden: n => !hiddenCols.includes(n),
    onRowClick: onRowClick ? row => { const i = list.indexOf(row); onRowClick(row, i >= 0 ? i : 0); } : null,
  };

  const toolbar = right ?? <>
    {showViewToggles && <ViewToggles mode={layout} onMode={setLayout} />}
    {actions}
  </>;
  const alt = renderAlternateView?.(layout, list);

  return (
    <PageCtx.Provider value={ctx}>
      <div className="flex min-h-0 flex-1 flex-col">
        <PageHeader icon={icon} title={<span className="font-medium">{title}</span>} searchPlaceholder={search} searchValue={q} onSearch={setQ} />
        <TabStrip tabs={tabs} active={tab} onTab={setTab} right={toolbar} after={afterTabs} />
        {filterPanel}
        {stats && (viewConfig?.showStats ?? true) && <StatsRow stats={stats} />}
        {belowStats}
        <div className="flex min-h-0 flex-1 flex-col" style={{ animation: 'fade-in .28s cubic-bezier(.16,1,.3,1) both' }}>
          {alt ?? (
            <CrmTable
              cols={vcols} selectable={selectable} rowsData={list}
              sortIdx={sortVis >= 0 ? sortVis : null} sortDir={sortDir} onSortCol={onSortCol}
              rowHeight={viewConfig?.rowHeight ?? 'default'}
              colWidthScale={viewConfig?.colWidth === 'narrow' ? 0.85 : viewConfig?.colWidth === 'wide' ? 1.2 : 1}
              onBulkExport={indices => exportRows(indices.map(i => list[i]).filter(Boolean))}
              onBulkDelete={onBulkDelete ? items => { const rowsOut = items.map(i => list[i]).filter(Boolean); onBulkDelete(rowsOut); } : undefined}
            >
              {sorted.map(({ r }, k) => renderRow(r, k))}
              {sorted.length === 0 && (
                <tr><td colSpan={vcols.length + (selectable ? 3 : 2)} className="h-24 text-center text-label text-textMuted">{q ? `No results for “${q}”` : 'Nothing to show here'}</td></tr>
              )}
            </CrmTable>
          )}
        </div>
      </div>
      {manageEnabled && (
        <ManageViewDrawer
          open={manageOpen} onClose={() => setManageOpen(false)}
          viewName={viewDrawer?.layouts?.[layout] ?? 'Table'}
          layouts={viewDrawer?.layouts} activeLayout={layout} onSelectLayout={viewDrawer?.layouts ? setLayout : undefined}
          columns={cols.map((_, i) => colName(i))} config={viewConfig!} onChange={onViewConfigChange!}
          hasStats={Boolean(stats)} filterSummary={viewDrawer?.filterSummary ?? 'None'}
          onOpenFilter={viewDrawer?.onOpenFilter} onExport={() => exportRows()}
          onCopyLink={() => ui.toast('Link copied')}
        />
      )}
    </PageCtx.Provider>
  );
}

/* ============================================================================
 * Filter atoms (shared by the toolbar popovers)
 * ========================================================================== */
function CheckBox({ on }: { on: boolean }) {
  return (
    <span className={`flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${on ? 'border-brand bg-brand' : 'border-black/25 bg-appBg dark:border-white/40'}`}>
      {on && <Check className="size-3 text-white dark:text-[#18181b]" strokeWidth={3} />}
    </span>
  );
}
function FLabel({ children }: { children: React.ReactNode }) {
  return <div className="px-3 pt-3 pb-1.5 text-micro font-medium tracking-wider text-textMuted uppercase">{children}</div>;
}
function FCheck({ checked, onChange, label, right, dot, avatar }: { checked: boolean; onChange: (v: boolean) => void; label: string; right?: React.ReactNode; dot?: string; avatar?: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} onClick={() => onChange(!checked)}
      className="flex h-8 w-full items-center gap-2.5 px-3 text-left text-label text-textPrimary transition-colors hover:bg-panelBg/60">
      {avatar ? <PersonAvatar name={avatar} size={18} /> : <CheckBox on={checked} />}
      {dot && <span className="size-1.5 rounded-full" style={{ background: dot }} />}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {right && <span className="shrink-0 text-caption text-textMuted">{right}</span>}
    </button>
  );
}
function FFooter({ showing, total, onDone }: { showing: number; total: number; onDone: () => void }) {
  return (
    <div className="mt-1 flex shrink-0 items-center justify-between gap-3 border-t border-borderDark bg-appBg px-3 py-2.5">
      <span className="text-caption text-textMuted">Showing <span className="text-textPrimary tabular-nums">{showing}</span> of <span className="text-textPrimary tabular-nums">{total}</span></span>
      <button type="button" onClick={onDone} className="inline-flex h-control items-center rounded-md bg-brand px-3 text-label font-medium text-brandFg transition-opacity hover:opacity-90">Done</button>
    </div>
  );
}
function FChips({ options, value, onChange, dot }: { options: readonly string[]; value: string[]; onChange: (v: string[]) => void; dot?: (o: string) => string }) {
  return (
    <div className="flex flex-wrap gap-1.5 px-3 pb-1">
      {options.map(o => {
        const on = value.includes(o);
        return (
          <button key={o} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter(x => x !== o) : [...value, o])}
            className={`flex h-7 items-center gap-1.5 rounded-md border px-2 text-caption transition-colors ${on ? 'border-brand bg-brand font-medium text-brandFg' : 'border-borderDark bg-appBg text-textSecondary hover:border-textMuted/50 hover:text-textPrimary'}`}>
            {dot && <span className="size-1.5 rounded-full" style={{ background: dot(o) }} />}{o}
          </button>
        );
      })}
    </div>
  );
}
/** Active-filter chips shown under the tabs. */
function ActiveFilters({ chips, onClear }: { chips: { key: string; label: string; onRemove: () => void }[]; onClear: () => void }) {
  if (!chips.length) return null;
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-borderDark px-5 py-2">
      <SlidersHorizontal className="size-3.5 text-textMuted" />
      {chips.map(c => (
        <button key={c.key} type="button" onClick={c.onRemove}
          className="inline-flex h-6 items-center gap-1.5 rounded-md border border-borderDark bg-panelBg pl-2 pr-1 text-caption text-textPrimary transition-colors hover:border-textMuted/50">
          {c.label}<X className="size-3" />
        </button>
      ))}
      <button type="button" onClick={onClear} className="text-caption text-textMuted hover:text-textPrimary">Clear all</button>
    </div>
  );
}
const dateNum = (s: string) => { const t = Date.parse(s); return Number.isNaN(t) ? null : t; };

/* ============================================================================
 * Sample-row metadata (the routes capture carries more columns than data.ts)
 * ========================================================================== */
type NetworkRow = { name: string; role: string; company: string; strength: string; why: string; last: string; next: string; email: string; phone: string; tags: string[] };
type TxRow = { code: string; dir: 'in' | 'out'; date: string; customer: string; invoice: string; type: 'Payment' | 'Refund'; method: string; brand: string; status: 'Succeeded' | 'Pending'; amount: number };

const LEAD_META: Record<string, [string, string, string, string]> = { // next step, source, owner, last activity
  'NexGen Solutions': ['Show the Enterprise features', 'Referral', 'Lily Sinh Katty', 'Today'],
  'Tidal Apparel': ['Agree the start date', 'Event', 'Veronica Han', 'Today'],
  'Sparrow Logistics': ['Send the order form', 'Event', 'Lily Sinh Katty', 'Today'],
  'Nimbus Weather': ['Follow up on the proposal', 'Referral', 'Jane Moore', 'Today'],
  'Juniper Legal': ['Loop in their IT lead', 'Partner', 'Jane Moore', 'Today'],
  'Glacier Cloud': ['Qualify on a first call', 'Email', 'Lily Sinh Katty', 'Today'],
  'Evergreen Energy': ['Qualify on a first call', 'Referral', 'John Harry', 'Today'],
  'Synergy Tech': ['Price the extra seats', 'Referral', 'Jane Moore', 'Today'],
  'Kite Mobility': ['Send pricing for their team size', 'Referral', 'Lily Sinh Katty', 'Yesterday'],
  'Foxglove Health': ['Qualify on a first call', 'Email', 'Jane Moore', 'Yesterday'],
  'Acme Robotics': ['Qualify on a first call', 'Referral', 'John Harry', 'Yesterday'],
  'Apex Dynamics': ['Show the Enterprise features', 'Referral', 'Veronica Han', 'Yesterday'],
  'Vantage Clinics': ['Agree the start date', 'Website form', 'Jane Moore', '2 days ago'],
  'Prism Analytics': ['Walk their CFO through the quote', 'Website form', 'Veronica Han', '2 days ago'],
  'Maple Foods': ['Run the product demo', 'Referral', 'John Harry', '2 days ago'],
  'Crescent Hotels': ['Book a discovery call', 'Event', 'Lily Sinh Katty', 'Today'],
};
const LEAD_STAGE_IDX: Record<LeadStage, number> = { New: 0, Qualified: 1, Proposal: 2, Negotiation: 3 };
function toLeadRow(l: NewLead, createdOn = 'Oct 11, 2026'): LeadRow {
  const m = LEAD_META[l.company];
  return {
    company: l.company, upsell: l.kind === 'existing' || undefined, stage: l.stage, value: l.value, prob: l.prob, close: l.close,
    contact: l.contact, role: l.role, next: l.next, source: m?.[1] ?? 'Website form', owner: m?.[2] ?? 'Jane Moore', last: 'Just now', created: createdOn,
    history: [{ stage: 'New', by: m?.[2] ?? 'Jane Moore', on: createdOn }, ...LEAD_STAGES_LIST.slice(1, LEAD_STAGE_IDX[l.stage] + 1).map(s => ({ stage: s, by: 'Jane Moore', on: 'Just now' }))],
  };
}
const LEAD_STAGES_LIST: LeadStage[] = ['New', 'Qualified', 'Proposal', 'Negotiation'];
const INIT_LEADS: LeadRow[] = LEADS.map((l, i) => {
  const m = LEAD_META[l.company];
  const owner = m?.[2] ?? TEAM[i % 4];
  const created = i < 8 ? 'Oct 11, 2026' : i < 11 ? 'Oct 14, 2026' : 'Oct 15, 2026';
  return {
    ...l, next: m?.[0] ?? l.next, source: m?.[1] ?? 'Website form', owner, last: m?.[3] ?? 'Today', created,
    history: [{ stage: 'New', by: owner, on: created }, ...LEAD_STAGES_LIST.slice(1, LEAD_STAGE_IDX[l.stage] + 1).map(s => ({ stage: s, by: owner, on: 'Oct 24, 2026' }))],
  };
});

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const FOUNDED: [number, number][] = [[2019, 1], [2020, 2], [2016, 5], [2012, 0], [2018, 7], [2017, 3], [2021, 9], [2015, 4], [2020, 10], [2014, 6]];
const HEALTH: Record<string, [Rating, number | null]> = {
  'NexGen Solutions': ['Excellent', 200], 'Hyperion Labs': ['Excellent', 100], 'Catalyst Cybernetics': ['Excellent', 150], 'InnovaTech Corp': ['Excellent', 183],
  'Vistula Software': ['Excellent', 200], 'Stratosphere Innovations': ['Excellent', 250], 'Aurora Networks': ['Excellent', 120],
  'Cortex Technologies': ['Good', 20], 'Luminary Systems': ['Good', 25], 'Kiwi Data Works': ['Good', 25], 'Oasis Ventures': ['Good', 25],
  'Vanguard Digital': ['Bad', -50], 'Fjord Robotics': ['Bad', -20], 'Vltava Interactive': ['Bad', -16.67],
  'Summit Software Systems': ['Very Bad', -50], 'Apex Dynamics': ['Very Bad', -50], 'Savanna Payments': ['Very Bad', -33.33], 'Danube Cloudworks': ['Very Bad', -66.67],
};
const emailOf = (name: string, website: string) => `${name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')}@${website}`;
function enrichCustomer(c: { name: string; location: string; flag: string; founder: string; employees: string; website: string; mesh: number }, i: number): CustomerRow {
  const [rating, growth] = HEALTH[c.name] ?? ['Normal', null];
  const [y, m] = FOUNDED[i % FOUNDED.length];
  return {
    ...c, rating, growth, owner: TEAM[i % 4], email: emailOf(c.founder, c.website), founded: `${y}-${String(m + 1).padStart(2, '0')}`,
    tags: (i % 2 === 0 ? ['B2B', 'Animation'] : ['B2C', 'Education']) as CustomerTag[],
  };
}
const INIT_CUSTOMERS: CustomerRow[] = CUSTOMERS.map(enrichCustomer);
const growthText = (g: number | null) => (g === null ? 'New' : `${g > 0 ? '+' : ''}${g.toFixed(2)}%`);
const TAG_TONE: Record<string, 'blue' | 'red' | 'grey'> = { Education: 'red', 'Pre-seed': 'grey', Seed: 'grey', 'Mid-market': 'grey' };
function TagChip({ t }: { t: string }) {
  const tone = TAG_TONE[t] ?? 'blue';
  return (
    <span className={`inline-flex h-5 shrink-0 items-center rounded-md border px-1.5 text-caption whitespace-nowrap ${
      tone === 'blue' ? 'border-[#b2ddff] bg-[#eff8ff] text-[#175cd3] dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400'
        : tone === 'red' ? 'border-[#fecdca] bg-[#fef3f2] text-[#b42318] dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400'
          : 'border-[#eaecf0] bg-[#f2f4f7] text-[#475467] dark:border-white/10 dark:bg-white/5 dark:text-zinc-400'}`}>{t}</span>
  );
}

const QUOTE_OWNER: Record<string, string> = {
  'QT-1060': 'Veronica Han', 'QT-1058': 'John Harry', 'QT-1055': 'Veronica Han', 'QT-1054': 'Lily Sinh Katty', 'QT-1053': 'Jane Moore', 'QT-1052': 'Lily Sinh Katty',
  'QT-1063': 'John Harry', 'QT-1062': 'Jane Moore', 'QT-1061': 'Veronica Han', 'QT-1059': 'Jane Moore', 'QT-1057': 'Lily Sinh Katty', 'QT-1056': 'Jane Moore',
  'QT-1066': 'Lily Sinh Katty', 'QT-1065': 'Jane Moore',
};
const INIT_QUOTES: QuoteRow[] = QUOTES.map(q => ({ ...q, owner: QUOTE_OWNER[q.code] ?? 'Jane Moore', ...solveQuote(q.total, q.title) }));

const CONTRACT_META: Record<string, [Billing, string]> = {
  'CT-1001': ['Quarterly', 'Jane Moore'], 'CT-1002': ['Quarterly', 'Jane Moore'], 'CT-1003': ['Quarterly', 'Veronica Han'], 'CT-1004': ['Monthly', 'John Harry'],
  'CT-1005': ['Annual', 'John Harry'], 'CT-1006': ['Annual', 'Lily Sinh Katty'], 'CT-1007': ['Quarterly', 'Jane Moore'], 'CT-1008': ['Quarterly', 'Veronica Han'],
  'CT-1009': ['Quarterly', 'John Harry'], 'CT-1010': ['Annual', 'Lily Sinh Katty'], 'CT-1011': ['Annual', 'Lily Sinh Katty'], 'CT-1012': ['Quarterly', 'Jane Moore'],
  'CT-1013': ['Quarterly', 'Veronica Han'], 'CT-1014': ['Monthly', 'John Harry'], 'CT-1015': ['Monthly', 'Lily Sinh Katty'], 'CT-1021': ['Quarterly', 'Jane Moore'],
};
const INIT_CONTRACTS: ContractRow[] = CONTRACTS.map((c, i) => ({
  ...c, billing: CONTRACT_META[c.code]?.[0] ?? 'Annual', owner: CONTRACT_META[c.code]?.[1] ?? TEAM[i % 4], autoRenew: c.status === 'Active' && i % 5 !== 3,
}));

const TICKET_META: Record<string, [string, TicketQueue, string]> = { // assignee, queue, updated
  'TK-1139': ['Jane Moore', 'Technical', '4d'], 'TK-1155': ['Jane Moore', 'Support', '3h'], 'TK-1135': ['Veronica Han', 'Support', '5d'], 'TK-1146': ['Jane Moore', 'Support', '4d'],
  'TK-1141': ['Veronica Han', 'Billing', '4d'], 'TK-1137': ['Jane Moore', 'Billing', '5d'], 'TK-1136': ['Jane Moore', 'Technical', '5d'], 'TK-1148': ['Veronica Han', 'Billing', '23h'],
  'TK-1138': ['John Harry', 'Billing', '5d'], 'TK-1151': ['Veronica Han', 'Technical', '18h'], 'TK-1131': ['Lily Sinh Katty', 'Technical', '6d'], 'TK-1159': ['Unassigned', 'Support', '57m'],
  'TK-1123': ['Veronica Han', 'Technical', 'Oct 20'], 'TK-1120': ['Veronica Han', 'Technical', 'Oct 20'],
};
const CHANNELS = ['Form', 'Email', 'Chat', 'Phone'] as const;
const INIT_TICKETS: TicketRow[] = TICKETS.map((t, i) => {
  const m = TICKET_META[t.code];
  return { ...t, queue: m?.[1] ?? 'Support', assignee: m?.[0] ?? 'Jane Moore', updated: m?.[2] ?? '1h', channel: CHANNELS[i % 4] };
});

const DOC_SIZE: Record<string, string> = { PDF: '1.2 MB', CSV: '1.6 MB', DOCX: '148 KB', PPTX: '2.4 MB', XLSX: '96 KB' };
const INIT_DOCS: DocRow[] = DOCUMENTS.map(d => ({ ...d, size: DOC_SIZE[d.type] ?? '1.0 MB' }));

const FLOW_DESC: Record<string, string> = {
  'Renewal reminders': 'Gets every renewal moving 60 days out: a task for the owner, an email to the signer and a heads-up in the Inbox.',
  'Chase overdue invoices': 'The day an invoice goes overdue, the owner gets a task and Rune drafts a friendly reminder.',
  'Welcome new customers': 'When a contract is signed: a kickoff task, a welcome email and a note on the record.',
  'Weekly pipeline digest': 'Monday morning summary of renewals, overdue invoices and tasks due, posted to Slack.',
  'Route new leads': 'Each new lead goes to the next person on the sales team, who gets a task to qualify it.',
  'Warm up cold relationships': "When someone you used to talk to hasn't heard from you in two weeks, the owner gets a task.",
  'Chase quiet leads': 'Open leads worth $10,000 or more with no activity for a week get a follow-up task.',
  'Call when a quote is viewed twice': 'When a customer opens the same quote a second time, the owner gets a task.',
  'Nudge quotes before they end': 'Three days before an unanswered quote ends, the owner gets a reminder task.',
  'Route billing tickets to Finance': 'New tickets about invoices or payments move to the Billing queue and go to Finance.',
  'Escalate Enterprise tickets about to breach': 'When an Enterprise ticket is close to its target or past it, it becomes urgent.',
  'Enterprise renewal plan': '90 days out on Enterprise contracts, the owner gets a renewal plan task.',
  'Flag manual renewals': "Contracts that won't renew on their own get a note and an Inbox nudge 45 days out.",
  'Big renewals to finance': 'Renewals worth $50k or more are sent to the finance webhook so forecasting stays current.',
  'Escalate 30-day overdue': 'Invoices 30 days late go to the finance lead with a task and a Slack post.',
  'Large overdue amounts': 'Invoices over $10,000 that go overdue get a task for the owner and a call note.',
  'Friendly payment reminder': 'A week after an invoice is due, the signer gets one polite reminder email.',
};
const FLOW_TRIGGER_SHORT: Record<string, string> = {
  'Renewal reminders': '60d to renewal', 'Chase overdue invoices': 'Invoice overdue', 'Welcome new customers': 'Contract signed', 'Weekly pipeline digest': 'Weekly', 'Route new leads': 'New lead',
  'Warm up cold relationships': 'Quiet 14d', 'Chase quiet leads': 'Lead quiet 7d', 'Call when a quote is viewed twice': 'Viewed 2×', 'Nudge quotes before they end': 'Quote ends 3d',
  'Route billing tickets to Finance': 'New ticket', 'Escalate Enterprise tickets about to breach': 'Ticket due', 'Enterprise renewal plan': '90d to renewal', 'Flag manual renewals': '30d to renewal',
  'Big renewals to finance': 'Renewal 60d', 'Escalate 30-day overdue': '30d overdue', 'Large overdue amounts': 'Overdue $10k+', 'Friendly payment reminder': '7d overdue',
};
const INIT_FLOWS: WorkflowRow[] = WORKFLOWS.map((w, i) => ({ ...w, steps: w.steps as StepKind[], id: `wf-${i}-${w.name.toLowerCase().replace(/[^a-z]+/g, '-')}`, desc: FLOW_DESC[w.name], owner: TEAM[i % 4], runs: 2 + (i % 4) }));

const TX_AMOUNT: Record<string, number> = {
  'TX-00178': 1560, 'TX-00177': 7840, 'TX-00176': 3240, 'TX-00175': 100, 'TX-00174': 2130, 'TX-00173': 200, 'TX-00172': 11400, 'TX-00171': 810,
  'TX-00170': 1560, 'TX-00169': 5490, 'TX-00168': -424, 'TX-00167': 7840, 'TX-00166': 7800, 'TX-00165': -24360,
};
const INIT_TX: TxRow[] = TRANSACTIONS.map(t => ({ ...t, amount: TX_AMOUNT[t.code] ?? 0 }));

const INIT_INVOICES: InvoiceRow[] = INVOICES.map(i => ({
  ...i, status: 'Overdue' as InvoiceStatus, items: [] as InvoiceLine[], terms: 'Net 30',
  due: { 'Sep 1, 2026': 'Oct 1, 2026', 'Aug 1, 2026': 'Sep 1, 2026', 'Jul 1, 2026': 'Aug 1, 2026', 'Jun 1, 2026': 'Jul 1, 2026' }[i.issued] ?? 'Oct 1, 2026',
}));

const PERSON_TAGS: Record<string, string[]> = {
  'Founder & CEO': ['Champion', 'Decision maker', 'Signer'], 'IT Lead': ['Technical'], 'Head of Operations': ['Billing'], 'VP of Sales': ['Decision maker'], 'Procurement Lead': ['Signer'],
};
const INIT_NETWORK: NetworkRow[] = NETWORK.map((p, i) => ({
  ...p, tags: PERSON_TAGS[p.role] ?? ['Decision maker'],
  email: emailOf(p.name, 'summit.com'), phone: `+1 (277) 555-0${String(444 + i * 7).padStart(3, '0')}`,
}));

/** Records created at runtime. Module-level so a record made on one page (e.g. an upsell lead from a customer) is there when its page mounts. */
const STORE = {
  leads: INIT_LEADS, customers: INIT_CUSTOMERS, quotes: INIT_QUOTES, contracts: INIT_CONTRACTS, tickets: INIT_TICKETS,
  people: INIT_NETWORK, docs: INIT_DOCS, flows: INIT_FLOWS, invoices: INIT_INVOICES,
};
/** A stand-in invoice for references that live outside the 17 sample rows (balance + transaction drawers). */
function invoiceFor(code: string, customer: string, amount: number, contract = '—'): InvoiceRow {
  return STORE.invoices.find(i => i.code === code) ?? {
    code, customer, amount, issued: 'Aug 1, 2026', dueLabel: '57 days late', contract, status: 'Overdue', items: [], terms: 'Net 30', due: 'Sep 1, 2026',
  };
}

/* ============================================================================
 * Alternate views
 * ========================================================================== */
function KanbanBoard<T>({ columns, rowKey, renderCard, onDrop, bar, hint }:
  { columns: { key: string; label: React.ReactNode; items: T[]; extra?: React.ReactNode }[]; rowKey: (item: T) => string; renderCard: (item: T) => React.ReactNode;
    onDrop?: (item: T, colKey: string) => void; bar?: React.ReactNode; hint?: React.ReactNode }) {
  const [over, setOver] = useState<string | null>(null);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const dragRef = useRef<{ key: string; item: T } | null>(null);
  return (
    <div className="nice-scroll min-h-0 flex-1 overflow-auto">
      {bar}
      {hint && <div className="px-5 pt-3 text-label text-textMuted">{hint}</div>}
      <div className="flex min-w-max items-start gap-3 p-4">
        {columns.map(col => (
          <section key={col.key}
            onDragOver={e => { if (!onDrop) return; e.preventDefault(); if (over !== col.key) setOver(col.key); }}
            onDragLeave={() => setOver(o => (o === col.key ? null : o))}
            onDrop={e => {
              e.preventDefault();
              const d = dragRef.current;
              setOver(null); setDragKey(null); dragRef.current = null;
              if (d && onDrop) onDrop(d.item, col.key);
            }}
            className={`flex w-[292px] shrink-0 flex-col rounded-panel border transition-colors ${over === col.key ? 'border-textMuted/40 bg-panelBg/60' : 'border-borderDark bg-panelBg/30'}`}
          >
            <header className="flex h-10 items-center gap-2 px-3 text-label text-textPrimary">{col.label}<span className="flex-1" />{col.extra}</header>
            <div className="flex min-h-14 flex-col gap-2 p-2">
              {col.items.map(it => {
                const k = rowKey(it);
                return (
                  <div key={k} draggable={Boolean(onDrop)} className={dragKey === k ? 'opacity-40' : ''}
                    onDragStart={e => { dragRef.current = { key: k, item: it }; setDragKey(k); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', k); } catch { /* noop */ } }}
                    onDragEnd={() => { dragRef.current = null; setDragKey(null); setOver(null); }}>
                    {renderCard(it)}
                  </div>
                );
              })}
              {col.items.length === 0 && (
                <div className="rounded-lg border border-dashed border-borderDark px-3 py-5 text-center text-caption text-textMuted">{onDrop ? 'Drop here' : 'Nothing here'}</div>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
const ColDot = ({ c }: { c: string }) => <span className="size-1.5 shrink-0 rounded-full" style={{ background: c }} />;
const moveBtn = 'flex size-6 items-center justify-center rounded-md text-textMuted transition-colors hover:bg-panelBg hover:text-textPrimary disabled:opacity-0';

function LeadKanban({ leads, onOpen, onMove }:
  { leads: LeadRow[]; onOpen: (l: LeadRow) => void; onMove: (l: LeadRow, delta: number) => void }) {
  const dotColor: Record<LeadStage, string> = { New: '#98a2b3', Qualified: '#2e90fa', Proposal: '#8b5cf6', Negotiation: '#f79009' };
  return (
    <KanbanBoard
      rowKey={(l: LeadRow) => l.company}
      columns={LEAD_STAGES_LIST.map((s, i) => {
        const items = leads.filter(l => l.stage === s && !l.won && !l.lost);
        return {
          key: s, items,
          label: <><ColDot c={dotColor[s]} /><span className="font-medium">{s}</span><span className="text-textMuted">{items.length}</span></>,
          extra: <span className="text-caption text-textMuted tabular-nums">{money(items.reduce((a, l) => a + l.value, 0))}</span>,
        };
      })}
      renderCard={l => (
        <div role="button" tabIndex={0} onClick={() => onOpen(l)} onKeyDown={e => { if (e.key === 'Enter') onOpen(l); }}
          className="cursor-pointer rounded-lg border border-borderDark bg-appBg p-3 shadow-[0_1px_2px_#0000000a] transition-shadow hover:shadow-md">
          <div className="flex items-center gap-2"><CompanyMark name={l.company} /><span className="min-w-0 flex-1 truncate text-label font-medium text-textPrimary">{l.company}</span></div>
          <div className="mt-2 truncate text-label text-textMuted">{l.next}</div>
          <div className="mt-3 flex items-center justify-between gap-2 text-label">
            <span className="tabular-nums"><span className="font-medium text-textPrimary">{money(l.value)}</span><span className="text-textMuted"> · {l.prob}%</span></span>
            <span className="text-textSecondary tabular-nums">{l.close}</span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-borderDark pt-2.5">
            <span className="flex min-w-0 items-center gap-2 text-label text-textPrimary"><PersonAvatar name={l.owner} size={18} /><span className="truncate">{l.owner}</span></span>
            <span className="flex shrink-0 items-center gap-0.5">
              {l.upsell && <TagPill>Upsell</TagPill>}
              <button type="button" aria-label={`Move ${l.company} back a stage`} title="Move back a stage" disabled={LEAD_STAGE_IDX[l.stage] === 0} onClick={e => { e.stopPropagation(); onMove(l, -1); }} className={moveBtn}><ChevronLeft className="size-3.5" /></button>
              <button type="button" aria-label={`Move ${l.company} forward a stage`} title="Move forward a stage" disabled={LEAD_STAGE_IDX[l.stage] === 3} onClick={e => { e.stopPropagation(); onMove(l, 1); }} className={moveBtn}><ChevronRight className="size-3.5" /></button>
            </span>
          </div>
        </div>
      )}
    />
  );
}
function LeadForecast({ leads, onOpen }: { leads: LeadRow[]; onOpen: (l: LeadRow) => void }) {
  const open = leads.filter(l => !l.won && !l.lost);
  const groups = useMemo(() => {
    const m = new Map<string, { key: string; label: string; items: LeadRow[] }>();
    open.forEach(l => {
      const d = new Date(l.close);
      const key = Number.isNaN(d.getTime()) ? l.close : `${d.getFullYear()}-${d.getMonth()}`;
      const label = Number.isNaN(d.getTime()) ? l.close : `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
      if (!m.has(key)) m.set(key, { key, label, items: [] });
      m.get(key)!.items.push(l);
    });
    return [...m.values()].sort((a, b) => a.key.localeCompare(b.key));
  }, [open]);
  const total = open.reduce((a, l) => a + l.value, 0);
  const weighted = open.reduce((a, l) => a + Math.round(l.value * l.prob / 100), 0);
  return (
    <div className="nice-scroll min-h-0 flex-1 overflow-y-auto px-8 py-5">
      <div className="mx-auto flex max-w-[910px] items-center justify-between px-1 text-caption text-textMuted">
        <span><span className="text-textSecondary">{open.length} open leads</span> · <span className="text-textSecondary">{money(weighted)} weighted</span></span>
        <span className="flex items-center gap-4">
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-[3px] bg-kbdBg" />Total value</span>
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-[3px] bg-[#2a78d6] dark:bg-[#3987e5]" />Weighted</span>
        </span>
      </div>
      {groups.length === 0 && <div className="mt-10 text-center text-label text-textMuted">No open leads with a close date</div>}
      {groups.map(g => {
        const gt = g.items.reduce((a, l) => a + l.value, 0);
        const gw = g.items.reduce((a, l) => a + Math.round(l.value * l.prob / 100), 0);
        return (
          <section key={g.key} className="mx-auto mt-4 max-w-[910px] overflow-hidden rounded-panel border border-borderDark">
            <div className="flex h-11 items-center gap-2 px-4 text-label">
              <ChevronDown className="size-3.5 text-textMuted" />
              <span className="font-medium text-textPrimary">{g.label}</span><span className="text-textMuted">{g.items.length}</span>
              <span className="flex-1" />
              <span className="text-textMuted tabular-nums">{money(gt)}</span><span className="text-textSecondary tabular-nums">· {money(gw)} weighted</span>
            </div>
            <div className="mx-4 h-2 overflow-hidden rounded-full bg-panelBg"><div className="h-full rounded-full bg-[#2a78d6] transition-[width] duration-500 dark:bg-[#3987e5]" style={{ width: `${total ? (gw / total) * 100 : 0}%` }} /></div>
            <div className="mt-3 border-t border-borderDark">
              {g.items.map(l => (
                <button key={l.company} type="button" onClick={() => onOpen(l)} className="flex h-10 w-full items-center gap-3 border-b border-borderDark px-4 text-left text-label last:border-b-0 hover:bg-panelBg/60">
                  <CompanyMark name={l.company} /><span className="min-w-0 flex-1 truncate text-textPrimary">{l.company}</span>
                  <Pill tone={stageTone[l.stage]} dot>{l.stage}</Pill>
                  <span className="w-20 text-right text-textPrimary tabular-nums">{money(l.value)}</span>
                  <span className="w-10 text-right text-textSecondary tabular-nums">{l.prob}%</span>
                  <span className="w-24 text-right text-textSecondary tabular-nums">{l.close}</span>
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function NetworkCards({ people, onOpen }: { people: NetworkRow[]; onOpen: (p: NetworkRow) => void }) {
  return (
    <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-4">
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))' }}>
        {people.map((p, i) => (
          <button key={`${p.name}-${p.company}`} type="button" onClick={() => onOpen(p)}
            style={{ animation: `nw-rise 380ms var(--ease-smooth) ${Math.min(i, 8) * 35}ms both` }}
            className="flex flex-col rounded-panel border border-borderDark bg-appBg p-4 text-left transition-shadow hover:shadow-md">
            <div className="flex items-center gap-3"><PersonAvatar name={p.name} size={36} /><div className="min-w-0"><div className="truncate text-label font-medium text-textPrimary">{p.name}</div><div className="text-caption text-textMuted">{p.role}</div></div></div>
            <div className="mt-3 flex items-center gap-2 text-label text-textSecondary"><CompanyMark name={p.company} /><span className="truncate">{p.company}</span></div>
            <div className="mt-3 rounded-lg bg-panelBg/70 p-3">
              <Pill tone="green" dot>{p.strength}</Pill>
              <div className="mt-2 text-label leading-5 text-textSecondary">{p.why.replace(/…$/, '… in the last 30 days')}</div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 text-label">
              <span className="flex min-w-0 items-center gap-1.5 text-textSecondary"><Calendar className="size-3.5 shrink-0 text-textMuted" /><span className="truncate">{p.next}</span></span>
              <span className="flex shrink-0 items-center gap-2 text-textMuted"><Clock className="size-3.5" />{p.last}</span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">{p.tags.map(t => <span key={t} className="inline-flex h-5 items-center rounded-md border border-borderDark px-1.5 text-caption text-textSecondary">{t}</span>)}</div>
          </button>
        ))}
        {people.length === 0 && <div className="col-span-full py-10 text-center text-label text-textMuted">No people match these filters</div>}
      </div>
    </div>
  );
}
function NetworkMap({ people, onOpen }: { people: NetworkRow[]; onOpen: (p: NetworkRow) => void }) {
  const W = 1160, H = 660, cx = W / 2, cy = H / 2;
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hover, setHover] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const strengthColor: Record<string, string> = { Strong: '#12b76a', Good: '#2e90fa', Weak: '#f79009', Cold: '#98a2b3' };
  const companies = useMemo(() => Array.from(new Set(people.map(p => p.company))), [people]);
  const compPos = new Map(companies.map((c, i) => {
    const a = (i / Math.max(companies.length, 1)) * Math.PI * 2 - Math.PI / 2;
    return [c, { x: cx + Math.cos(a) * 520, y: cy + Math.sin(a) * 268, i }] as const;
  }));
  const teamPos = [[0, -16], [-70, 14], [70, 14], [0, 48]];
  const nodes = people.map((p, i) => {
    const ring = i % 2;
    const a = (i / Math.max(people.length, 1)) * Math.PI * 2 - Math.PI / 2 + ring * 0.3;
    return { p, i, x: cx + Math.cos(a) * (232 + ring * 58), y: cy + Math.sin(a) * (122 + ring * 30), comp: compPos.get(p.company)!, links: [i % 4, (i * 3 + 1) % 4].filter((v, j, arr) => arr.indexOf(v) === j) };
  });
  const counts = TEAM.map((_, ti) => nodes.filter(n => n.links.includes(ti)).length);
  const zoomBy = (d: number) => setZoom(z => Math.min(2.6, Math.max(0.3, +(z + d).toFixed(2))));
  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      <div aria-hidden="true" className="dot-grid absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_85%)]" />
      <svg viewBox={`0 0 ${W} ${H}`} className="relative h-full w-full touch-none select-none" role="img" aria-label="Relationship map"
        onWheel={e => zoomBy(e.deltaY > 0 ? -0.06 : 0.06)}
        onMouseDown={e => { drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }; }}
        onMouseMove={e => { const d = drag.current; if (!d) return; setPan({ x: d.px + (e.clientX - d.x) / zoom, y: d.py + (e.clientY - d.y) / zoom }); }}
        onMouseUp={() => { drag.current = null; }} onMouseLeave={() => { drag.current = null; }}>
        <defs>
          {companies.map((c, i) => (
            <pattern key={c} id={`nm-${i}`} patternUnits="userSpaceOnUse" width="16" height="16"><image href={`/mesh/g${meshFor(c)}.jpg`} width="16" height="16" preserveAspectRatio="xMidYMid slice" /></pattern>
          ))}
        </defs>
        <g transform={`translate(${cx * (1 - zoom) + pan.x * zoom} ${cy * (1 - zoom) + pan.y * zoom}) scale(${zoom})`}>
          {/* person → company */}
          {nodes.map(n => (
            <line key={`pc-${n.i}`} x1={n.x} y1={n.y} x2={n.comp.x} y2={n.comp.y} stroke="#98a2b3" strokeDasharray="3 4" strokeOpacity={hover === null ? 0.28 : hover === `p${n.i}` || hover === `c${n.comp.i}` ? 0.85 : 0.08} />
          ))}
          {/* person → teammate */}
          {nodes.map(n => n.links.map(t => (
            <line key={`pt-${n.i}-${t}`} x1={n.x} y1={n.y} x2={cx + teamPos[t][0]} y2={cy + teamPos[t][1]} stroke="#71717a" strokeOpacity={hover === null ? 0.32 : hover === `p${n.i}` || hover === `t${t}` ? 0.9 : 0.07} strokeWidth={hover === `p${n.i}` || hover === `t${t}` ? 1.4 : 0.8} />
          )))}
          {/* companies */}
          {companies.map((c, i) => {
            const pos = compPos.get(c)!;
            const on = hover === `c${i}`;
            return (
              <g key={c} transform={`translate(${pos.x} ${pos.y})`} className="cursor-pointer" onMouseEnter={() => setHover(`c${i}`)} onMouseLeave={() => setHover(null)}
                onClick={() => setZoom(z => Math.min(2.2, +(z + 0.2).toFixed(2)))}>
                <rect x="-11" y="-11" width="22" height="22" rx="6" fill="var(--ac-app-bg)" stroke={on ? '#09090b' : '#00000026'} />
                <rect x="-8" y="-8" width="16" height="16" rx="4" fill={`url(#nm-${i})`} />
                {on && <><rect x="-52" y="18" width="104" height="20" rx="6" fill="var(--ac-text-primary)" /><text y="32" textAnchor="middle" fontSize="11" fill="var(--ac-app-bg)">{c.length > 17 ? `${c.slice(0, 16)}…` : c}</text></>}
              </g>
            );
          })}
          {/* people */}
          {nodes.map(n => {
            const k = `p${n.i}`;
            const on = hover === k;
            return (
              <g key={k} transform={`translate(${n.x} ${n.y})`} className="cursor-pointer" onMouseEnter={() => setHover(k)} onMouseLeave={() => setHover(null)} onClick={() => onOpen(n.p)}>
                <circle r={on ? 12 : 10} fill="var(--ac-app-bg)" stroke={strengthColor[n.p.strength] ?? '#98a2b3'} strokeWidth="2" style={{ transition: 'r .15s' }} />
                <circle r="3.5" fill={strengthColor[n.p.strength] ?? '#98a2b3'} />
                <rect x="7" y="-22" width="16" height="16" rx="4" fill={`url(#nm-${n.comp.i})`} stroke="#0000001f" />
                {on && <><rect x="-64" y="16" width="128" height="34" rx="8" fill="var(--ac-text-primary)" /><text y="30" textAnchor="middle" fontSize="11" fontWeight="500" fill="var(--ac-app-bg)">{n.p.name}</text><text y="43" textAnchor="middle" fontSize="9" fill="var(--ac-app-bg)" opacity=".7">{n.p.role} · {n.p.strength}</text></>}
              </g>
            );
          })}
          {/* your team */}
          {TEAM.map((t, ti) => {
            const on = hover === `t${ti}`;
            return (
              <g key={t} transform={`translate(${cx + teamPos[ti][0]} ${cy + teamPos[ti][1]})`} className="cursor-pointer" onMouseEnter={() => setHover(`t${ti}`)} onMouseLeave={() => setHover(null)}
                onClick={() => { setPan({ x: 0, y: 0 }); setZoom(1.6); }}>
                <rect x="-36" y="-12" width="72" height="24" rx="12" className="fill-[#18181b] stroke-[#18181b] dark:fill-white dark:stroke-white" strokeWidth="1" />
                <text y="4" textAnchor="middle" fontSize="10.5" fontWeight="500" className="fill-white dark:fill-[#18181b]">{t.split(' ')[0]} {t.split(' ')[1][0]}.</text>
                {on && <><rect x="-70" y="-38" width="140" height="20" rx="6" className="fill-[#18181b] dark:fill-white" /><text y="-24" textAnchor="middle" fontSize="10.5" className="fill-white dark:fill-[#18181b]">{counts[ti]} relationships</text></>}
              </g>
            );
          })}
        </g>
      </svg>
      <div className="absolute top-4 right-4 rounded-panel border border-borderDark bg-appBg px-4 py-3 shadow-sm">
        <div className="flex flex-col gap-2 text-label text-textSecondary">
          {(Object.keys(strengthColor) as string[]).map(s => <span key={s} className="flex items-center gap-2.5"><span className="size-2 rounded-full" style={{ background: strengthColor[s] }} />{s}</span>)}
          <span className="flex items-center gap-2.5"><span className="size-2 rounded-full bg-[#18181b] dark:bg-white" />Your team</span>
        </div>
      </div>
      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-borderDark bg-appBg p-1 shadow-[0_8px_24px_-8px_#00000033]">
        <button type="button" aria-label="Zoom out" onClick={() => zoomBy(-0.1)} className={moveBtn}><Minus className="size-3.5" /></button>
        <span className="w-12 text-center text-caption text-textPrimary tabular-nums">{Math.round(zoom * 100)}%</span>
        <button type="button" aria-label="Zoom in" onClick={() => zoomBy(0.1)} className={moveBtn}><Plus className="size-3.5" /></button>
        <button type="button" aria-label="Fit map" title="Fit" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className={moveBtn}><Maximize2 className="size-3.5" /></button>
      </div>
      <span className="absolute bottom-5 left-5 text-caption text-textMuted">Scroll to zoom · drag to pan · click a person to open them</span>
    </div>
  );
}

/* ---- customers: list, kanban, grouped, gallery, folders, map, timeline ---- */
type CustViewKind = 'table' | 'list' | 'kanban' | 'grouped' | 'gallery' | 'folders' | 'map' | 'timeline';
const CUST_VIEW_KINDS: { kind: CustViewKind; label: string; sub: string; icon: React.ReactNode }[] = [
  { kind: 'table', label: 'Table', sub: 'Rows and columns, like a spreadsheet', icon: <Table2 /> },
  { kind: 'list', label: 'List', sub: 'A compact list to scan quickly', icon: <List /> },
  { kind: 'kanban', label: 'Kanban', sub: 'Columns by rating or owner', icon: <SquareKanban /> },
  { kind: 'grouped', label: 'Grouped', sub: 'Sections by rating', icon: <Rows3 /> },
  { kind: 'gallery', label: 'Gallery', sub: 'Cards with logo, tags and growth', icon: <LayoutGrid /> },
  { kind: 'folders', label: 'Folders', sub: 'Customers filed into folders', icon: <Folder /> },
  { kind: 'map', label: 'Map', sub: 'Where your customers are', icon: <MapIcon /> },
  { kind: 'timeline', label: 'Timeline', sub: 'By the year each company was founded', icon: <History /> },
];
type CustView = { id: string; name: string; kind: CustViewKind; icon: React.ReactNode };
const INIT_VIEWS: CustView[] = [
  { id: 'table', name: 'Table View', kind: 'table', icon: <Table2 className="size-3.5" /> },
  { id: 'list', name: 'List View', kind: 'list', icon: <List className="size-3.5" /> },
  { id: 'kanban', name: 'Kanban', kind: 'kanban', icon: <Kanban className="size-3.5" /> },
];
const MAP_POS: Record<string, [number, number]> = {
  'Berlin, Germany': [49, 26], 'San Francisco, United States': [11, 38], 'Paris, France': [47, 29], 'Tokyo, Japan': [86, 35], 'New York, USA': [26, 36], 'Sydney, Australia': [89, 77],
  'Toronto, Canada': [23, 30], 'Cape Town, South Africa': [51, 75], 'Rio de Janeiro, Brazil': [33, 67], 'Moscow, Russia': [58, 21], 'Beijing, China': [79, 32], 'Dubai, UAE': [62, 45],
  'Mumbai, India': [67, 50], Singapore: [75, 62], 'Seoul, South Korea': [83, 35], 'Stockholm, Sweden': [52, 17], 'Madrid, Spain': [43, 34], 'Amsterdam, Netherlands': [47, 24],
  'Warsaw, Poland': [52, 24], 'Lisbon, Portugal': [40, 35], 'Vienna, Austria': [52, 28], 'Oslo, Norway': [50, 15], 'Helsinki, Finland': [56, 16], 'Dublin, Ireland': [42, 21],
  'Zurich, Switzerland': [48, 29], 'Brussels, Belgium': [46, 24], 'Athens, Greece': [55, 36], 'Prague, Czech Republic': [51, 26], 'Budapest, Hungary': [53, 28], 'Copenhagen, Denmark': [50, 20],
};
function CustomerList({ customers, onOpen }: { customers: CustomerRow[]; onOpen: (c: CustomerRow) => void }) {
  return (
    <div className="nice-scroll min-h-0 flex-1 overflow-auto">
      <div className="sticky top-0 z-10 grid grid-cols-[minmax(320px,1fr)_200px_220px_260px] border-b border-borderDark bg-appBg px-5 py-2 text-label text-textMuted">
        <span>{customers.length} customers</span><span>Primary contact</span><span>Owner</span><span>Growth</span>
      </div>
      {customers.map(c => (
        <button key={c.name} type="button" onClick={() => onOpen(c)} className="grid w-full grid-cols-[minmax(320px,1fr)_200px_220px_260px] items-center gap-3 border-b border-borderDark px-5 py-2 text-left transition-colors hover:bg-panelBg/50">
          <span className="flex min-w-0 items-center gap-3">
            <CompanyMark name={c.name} />
            <span className="shrink-0 text-label text-textPrimary">{c.name}</span>
            <span className="flex min-w-0 flex-wrap gap-1.5">{c.tags.map(t => <TagChip key={t} t={t} />)}</span>
          </span>
          <span><span className="inline-flex h-6 max-w-full items-center gap-1.5 rounded-md border border-borderDark bg-appBg pl-1 pr-2 text-caption text-textPrimary"><PersonAvatar name={c.founder} size={16} /><span className="truncate">{c.founder}</span></span></span>
          <span className="flex items-center gap-2 text-label text-textPrimary"><PersonAvatar name={c.owner} size={20} />{c.owner}</span>
          <span className="flex items-center gap-2 text-label">
            <span className={`w-20 ${c.growth === null ? 'text-textPrimary' : c.growth > 0 ? 'text-[#067647] dark:text-green-400' : 'text-destructive'}`}>{growthText(c.growth)}</span>
            <TagChip t={c.rating} />
          </span>
        </button>
      ))}
      {customers.length === 0 && <div className="py-10 text-center text-label text-textMuted">No customers match these filters</div>}
    </div>
  );
}
function CustomerKanban({ customers, group, setGroup, onOpen, onDrop }:
  { customers: CustomerRow[]; group: number; setGroup: (i: number) => void; onOpen: (c: CustomerRow) => void; onDrop: (c: CustomerRow, key: string) => void }) {
  const byRating = group === 0;
  const keys: string[] = byRating ? ['Excellent', 'Good', 'Normal', 'Bad', 'Very Bad'] : TEAM.slice();
  const dots: Record<string, string> = { ...ratingDot, 'Jane Moore': '#fdb022', 'Veronica Han': '#f97066', 'John Harry': '#b2ddff', 'Lily Sinh Katty': '#a78bfa' };
  return (
    <KanbanBoard
      rowKey={(c: CustomerRow) => c.name}
      bar={
        <div className="flex shrink-0 items-center gap-3 border-b border-borderDark bg-appBg px-5 py-2.5 text-label">
          <span className="text-textMuted">Group by</span>
          <Segmented small options={['Rating', 'Owner']} active={group} onChange={setGroup} />
          <span className="text-textMuted">Drag a card to change its {byRating ? 'rating' : 'owner'}</span>
        </div>
      }
      onDrop={onDrop}
      columns={keys.map(k => {
        const items = customers.filter(c => (byRating ? c.rating === k : c.owner === k));
        return {
          key: k, items,
          label: <><ColDot c={dots[k] ?? '#98a2b3'} /><span className="font-medium">{k}</span><span className="text-textMuted">{items.length}</span></>,
          extra: byRating && k === 'Excellent' ? <span className="rounded-md border border-borderDark px-1.5 text-caption text-textMuted">Drag to change</span> : null,
        };
      })}
      renderCard={c => (
        <div role="button" tabIndex={0} onClick={() => onOpen(c)} onKeyDown={e => { if (e.key === 'Enter') onOpen(c); }} className="cursor-pointer rounded-lg border border-borderDark bg-appBg p-3 shadow-[0_1px_2px_#0000000a] transition-shadow hover:shadow-md">
          <div className="flex items-center gap-2"><CompanyMark name={c.name} /><span className="min-w-0 flex-1 truncate text-label font-medium text-textPrimary">{c.name}</span></div>
          <div className="mt-1.5 truncate text-caption text-textMuted">{c.location} · {c.employees} employees</div>
          <div className="mt-3 flex items-center justify-between gap-2 text-label">
            {c.growth === null ? <span className="text-textSecondary">New</span> : <span className={`tabular-nums ${c.growth > 0 ? 'text-[#067647] dark:text-green-400' : 'text-destructive'}`}>{growthText(c.growth)}</span>}
            <span className="flex items-center gap-1.5 text-textPrimary"><PersonAvatar name={c.owner} size={18} /><span className="max-w-[92px] truncate">{byRating ? c.owner : c.founder}</span></span>
          </div>
        </div>
      )}
    />
  );
}
function CustomerSections({ customers, sections, onOpen, folder }:
  { customers: CustomerRow[]; sections: { key: string; title: React.ReactNode; items: CustomerRow[] }[]; onOpen: (c: CustomerRow) => void; folder?: boolean }) {
  return (
    <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-5">
      {sections.map(s => (
        <section key={s.key} className="mb-5 overflow-hidden rounded-panel border border-borderDark">
          <div className="flex h-10 items-center gap-2 bg-panelBg/60 px-4 text-label">{s.title}<span className="flex-1" /><span className="text-caption text-textMuted">{s.items.length}</span></div>
          <div className="grid gap-px bg-borderDark" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
            {s.items.map(c => (
              <button key={c.name} type="button" onClick={() => onOpen(c)} className="flex items-center gap-2.5 bg-appBg px-3 py-2 text-left transition-colors hover:bg-panelBg/50">
                {folder ? <Folder className="size-4 shrink-0 text-[#f79009]" /> : <CompanyMark name={c.name} />}
                <span className="min-w-0 flex-1 truncate text-label text-textPrimary">{c.name}</span>
                <span className="hidden shrink-0 text-caption text-textMuted xl:inline">{c.location.split(',')[0]}</span>
                <PersonAvatar name={c.owner} size={18} />
              </button>
            ))}
            {s.items.length === 0 && <div className="bg-appBg px-3 py-4 text-caption text-textMuted">No customers</div>}
          </div>
        </section>
      ))}
    </div>
  );
}
function CustomerAltView({ kind, customers, group, setGroup, onOpen, onDrop }:
  { kind: CustViewKind; customers: CustomerRow[]; group: number; setGroup: (i: number) => void; onOpen: (c: CustomerRow) => void; onDrop: (c: CustomerRow, key: string) => void }) {
  if (kind === 'list') return <CustomerList customers={customers} onOpen={onOpen} />;
  if (kind === 'kanban') return <CustomerKanban customers={customers} group={group} setGroup={setGroup} onOpen={onOpen} onDrop={onDrop} />;
  if (kind === 'grouped') {
    const order = ['Excellent', 'Good', 'Normal', 'Bad', 'Very Bad'];
    return <CustomerSections customers={customers} onOpen={onOpen} sections={order.map(k => ({ key: k, title: <><ColDot c={ratingDot[k as Rating]} /><span className="font-medium">{k}</span></>, items: customers.filter(c => c.rating === k) }))} />;
  }
  if (kind === 'folders') {
    return <CustomerSections customers={customers} onOpen={onOpen} folder sections={TEAM.map(o => ({ key: o, title: <><span className="font-medium">{o}</span><span className="text-textMuted">· {o === 'Jane Moore' ? 'You' : 'Account owner'}</span></>, items: customers.filter(c => c.owner === o) }))} />;
  }
  if (kind === 'timeline') {
    const years = Array.from(new Set(customers.map(c => c.founded.split('-')[0]))).sort().reverse();
    return <CustomerSections customers={customers} onOpen={onOpen} sections={years.map(y => ({ key: y, title: <><Calendar className="size-3.5 text-textMuted" /><span className="font-medium">{y}</span></>, items: customers.filter(c => c.founded.startsWith(y)) }))} />;
  }
  if (kind === 'map') {
    const placed = customers.map(c => ({ c, pos: MAP_POS[c.location] ?? [(hashPos(c.location) % 80) + 8, (hashPos(c.name) % 60) + 15] }));
    const [hover, setHover] = useState<string | null>(null);
    return (
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div aria-hidden="true" className="dot-grid absolute inset-0 opacity-60" />
        <div className="absolute inset-0">
          {placed.map(({ c, pos }, i) => {
            const on = hover === c.name;
            return (
              <button key={c.name} type="button" onMouseEnter={() => setHover(c.name)} onMouseLeave={() => setHover(null)} onClick={() => onOpen(c)}
                style={{ left: `${pos[0]}%`, top: `${pos[1]}%`, animation: `nw-pop 400ms var(--ease-smooth) ${Math.min(i, 20) * 25}ms both` }}
                className="absolute -translate-x-1/2 -translate-y-1/2" aria-label={`${c.name} — ${c.location}`}>
                <span className={`block rounded-full border-2 border-appBg shadow ${on ? 'size-4 bg-textPrimary' : 'size-3 bg-[#2a78d6] dark:bg-[#3987e5] dark:border-[#0a0a0a]'}`} />
                {on && <span className="absolute bottom-full left-1/2 mb-1.5 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-md border border-borderDark bg-appBg px-2 py-1 text-caption text-textPrimary shadow-md"><CompanyMark name={c.name} />{c.name}<span className="text-textMuted">· {c.location}</span></span>}
              </button>
            );
          })}
        </div>
        <div className="absolute top-4 right-4 max-h-[46%] w-[230px] overflow-hidden rounded-panel border border-borderDark bg-appBg shadow-sm">
          <div className="border-b border-borderDark px-3 py-2 text-label font-medium text-textPrimary">Countries</div>
          <div className="nice-scroll max-h-56 overflow-y-auto p-1.5">
            {Array.from(new Set(placed.map(x => x.c.location))).map(loc => (
              <button key={loc} type="button" onClick={() => onOpen(customers.find(c => c.location === loc)!)} onMouseEnter={() => setHover(null)} className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-label text-textPrimary hover:bg-panelBg">
                <span className="truncate">{loc}</span><span className="ml-auto text-caption text-textMuted">{customers.filter(c => c.location === loc).length}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-5">
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
        {customers.map(c => (
          <button key={c.name} type="button" onClick={() => onOpen(c)} className="flex flex-col rounded-panel border border-borderDark bg-appBg p-4 text-left transition-shadow hover:shadow-md">
            <div className="flex items-center gap-3"><Tile name={c.name} size={40} /><div className="min-w-0"><div className="truncate text-label font-medium text-textPrimary">{c.name}</div><div className="truncate text-caption text-textMuted">{c.flag} {c.location}</div></div></div>
            <div className="mt-3 flex flex-wrap gap-1.5">{c.tags.map(t => <TagChip key={t} t={t} />)}</div>
            <div className="mt-3 flex items-center justify-between border-t border-borderDark pt-3 text-label">
              <span className={`flex items-center gap-1.5 ${c.growth === null ? 'text-textSecondary' : c.growth > 0 ? 'text-[#067647] dark:text-green-400' : 'text-destructive'}`}>{c.growth === null ? 'New customer' : <>{c.growth > 0 ? <TrendingUpGlyph up /> : <TrendingUpGlyph />} {growthText(c.growth)}</>}</span>
              <span className="flex items-center gap-1.5 text-textPrimary"><PersonAvatar name={c.owner} size={18} />{c.owner}</span>
            </div>
          </button>
        ))}
        {customers.length === 0 && <div className="col-span-full py-10 text-center text-label text-textMuted">No customers match these filters</div>}
      </div>
    </div>
  );
}
const hashPos = (s: string) => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
function TrendingUpGlyph({ up }: { up?: boolean }) {
  return <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={1.8} style={up ? undefined : { transform: 'scaleY(-1)' }}><path d="m3 15 5.5-5.5 4 4L21 6" /><path d="M15.5 6H21v5.5" /></svg>;
}

/* ---- helpdesk board ---- */
const STATUS_DOT: Record<TicketStatus, string> = { New: '#2e90fa', Open: '#7c3aed', Pending: '#f79009', 'On hold': '#fdb022', Solved: '#12b76a' };
const prioDot: Record<string, string> = { Urgent: '#f04438', High: '#f79009', Normal: '#2e90fa', Low: '#98a2b3' };
function TicketBoard({ tickets, by, setBy, onOpen, onDrop }:
  { tickets: TicketRow[]; by: number; setBy: (i: number) => void; onOpen: (t: TicketRow) => void; onDrop: (t: TicketRow, key: string) => void }) {
  const keys: string[] = by === 0 ? ['New', 'Open', 'Pending', 'On hold', 'Solved'] : ['Unassigned', ...TEAM];
  return (
    <KanbanBoard
      rowKey={(t: TicketRow) => t.code}
      bar={
        <div className="flex shrink-0 items-center gap-3 border-b border-borderDark bg-appBg px-5 py-2.5 text-label">
          <span className="text-textMuted">Board by</span>
          <Segmented small options={['Status', 'Assignee']} active={by} onChange={setBy} />
          <span className="text-textMuted">Drag a ticket to change its {by === 0 ? 'status' : 'assignee'}</span>
        </div>
      }
      onDrop={onDrop}
      columns={keys.map(k => {
        const items = tickets.filter(t => (by === 0 ? t.status === k : t.assignee === k));
        return {
          key: k, items,
          label: <>{by === 0 ? <ColDot c={STATUS_DOT[k as TicketStatus]} /> : <PersonAvatar name={k === 'Unassigned' ? 'Unassigned' : k} size={18} />}<span className="font-medium">{k}</span><span className="text-textMuted">{items.length}</span></>,
        };
      })}
      renderCard={t => (
        <div role="button" tabIndex={0} onClick={() => onOpen(t)} onKeyDown={e => { if (e.key === 'Enter') onOpen(t); }} className="cursor-pointer rounded-lg border border-borderDark bg-appBg p-3 shadow-[0_1px_2px_#0000000a] transition-shadow hover:shadow-md">
          <div className="flex items-center justify-between gap-2 text-caption">
            <span className="flex items-center gap-1.5 font-medium text-textPrimary tabular-nums"><span className="size-1.5 rounded-full" style={{ background: prioDot[t.priority] }} />{t.code}</span>
            <span className="text-textMuted">{t.status === 'On hold' ? 'Paused' : t.updated}</span>
          </div>
          <div className="mt-1.5 text-label text-textPrimary">{t.subject}</div>
          <div className="mt-2 flex items-center gap-1.5 text-label text-textSecondary"><CompanyMark name={t.customer} /><span className="truncate">{t.customer}</span></div>
          <div className="mt-2 flex items-center justify-between gap-2 text-caption">
            <span className={t.targetTone === 'red' ? 'text-destructive' : t.targetTone === 'orange' ? 'text-[#dc6803]' : 'text-textMuted'}>{t.status === 'On hold' || t.status === 'Pending' ? 'Paused' : t.target}</span>
            {t.assignee !== 'Unassigned' ? <PersonAvatar name={t.assignee} size={18} /> : <span className="flex size-[18px] items-center justify-center rounded-full border border-dashed border-textMuted/60" />}
          </div>
        </div>
      )}
    />
  );
}

/* ---- documents: cards grouped by upload time ---- */
function docGroup(when: string) {
  if (when === 'Today') return 'Uploaded today';
  if (when === 'Yesterday') return 'Yesterday';
  if (when === 'Just now') return 'Uploaded today';
  const m = when.match(/(\d+)/);
  return m && Number(m[1]) >= 23 ? 'Earlier this week' : 'Earlier this month';
}
const GROUP_ORDER = ['Uploaded today', 'Yesterday', 'Earlier this week', 'Earlier this month'];
function DocumentCards({ docs, onOpen }: { docs: DocRow[]; onOpen: (d: DocRow) => void }) {
  const groups = GROUP_ORDER.map(g => ({ g, items: docs.filter(d => docGroup(d.when) === g) })).filter(x => x.items.length);
  const extra = Array.from(new Set(docs.map(d => docGroup(d.when)).filter(g => !GROUP_ORDER.includes(g)))).map(g => ({ g, items: docs.filter(d => docGroup(d.when) === g) }));
  return (
    <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-5">
      {[...groups, ...extra].map(({ g, items }) => (
        <section key={g} className="mb-5">
          <div className="mb-3 flex items-center gap-2 text-label text-textSecondary">{g}<span className="rounded bg-panelBg px-1.5 text-caption text-textMuted">{items.length}</span></div>
          <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))' }}>
            {items.map(d => (
              <button key={`${d.title}-${d.company}`} type="button" onClick={() => onOpen(d)} className="rounded-panel border border-borderDark bg-appBg p-4 text-left transition-shadow hover:shadow-md">
                <div className="flex items-center justify-between gap-3 text-label">
                  <span className="flex min-w-0 items-center gap-2 text-textPrimary"><CompanyMark name={d.company} /><span className="truncate">{d.company}</span></span>
                  <span className="flex shrink-0 items-center gap-1.5 text-textMuted"><DocGlyph type={d.type} />{d.type}</span>
                </div>
                <div className="mt-3 text-label font-medium text-textPrimary">{d.title}</div>
                <div className="mt-1 line-clamp-2 min-h-10 text-label leading-5 text-textMuted">{d.desc}</div>
                <div className="mt-3 flex items-center justify-between gap-3 text-label">
                  <span className="flex items-center gap-2 text-textPrimary"><PersonAvatar name={d.by} size={20} />{d.by}</span>
                  <span className="text-textMuted">{d.when}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      ))}
      {docs.length === 0 && <div className="py-10 text-center text-label text-textMuted">No documents match these filters</div>}
    </div>
  );
}

/* ---- workflows: card grid ---- */
const TILE_TONES = ['bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400', 'bg-red-50 text-red-500 dark:bg-red-500/10 dark:text-red-400', 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400', 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400', 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400', 'bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-400', 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400'];
const TRIG_DOT = ['#7c3aed', '#f04438', '#12b76a', '#f59e0b', '#2a78d6', '#14b8a6', '#8b5cf6', '#2a78d6', '#f59e0b', '#2a78d6', '#f59e0b', '#8b5cf6', '#8b5cf6', '#71717a', '#f04438', '#98a2b3', '#2a78d6'];
function WorkflowSwitch({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={onToggle} className="flex items-center gap-2">
      <span className={`relative h-4 w-7 shrink-0 rounded-full transition-colors duration-200 ${on ? 'bg-[#18181b] dark:bg-white' : 'bg-[#e4e4e7] dark:bg-white/15'}`}>
        <span className="absolute top-0.5 size-3 rounded-full bg-white shadow transition-all duration-200 dark:bg-[#18181b]" style={{ left: on ? 14 : 2 }} />
      </span>
      <span className="text-caption text-textMuted">{on ? 'On' : 'Paused'}</span>
    </button>
  );
}
function WorkflowCards({ flows, onOpen, onToggle, onConnect }:
  { flows: WorkflowRow[]; onOpen: (w: WorkflowRow) => void; onToggle: (w: WorkflowRow) => void; onConnect: () => void }) {
  return (
    <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-4">
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))' }}>
        {flows.map((w, i) => (
          <article key={w.id} role="button" tabIndex={0} onClick={() => onOpen(w)} onKeyDown={e => { if (e.key === 'Enter') onOpen(w); }}
            style={{ animation: `nw-rise 380ms var(--ease-smooth) ${Math.min(i, 8) * 35}ms both` }}
            className="flex cursor-pointer flex-col rounded-panel border border-borderDark bg-appBg p-4 text-left transition-shadow hover:shadow-md">
            <div className="flex items-start gap-3">
              <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${TILE_TONES[i % TILE_TONES.length]}`}><WorkflowIcon className="size-4" /></span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-label font-medium text-textPrimary">{w.name}</div>
                <div className="mt-0.5 line-clamp-2 text-caption leading-[18px] text-textMuted">{w.desc ?? w.trigger}</div>
              </div>
              <span onClick={e => e.stopPropagation()} className="flex shrink-0 items-start pt-0.5"><WorkflowSwitch on={w.on} onToggle={() => onToggle(w)} label={`Toggle ${w.name}`} /></span>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-borderDark bg-panelBg/40 px-2.5 py-2 text-caption">
              <span className="size-1.5 shrink-0 rounded-full" style={{ background: TRIG_DOT[i % TRIG_DOT.length] }} />
              <span className="min-w-0 flex-1 truncate text-textSecondary">{FLOW_TRIGGER_SHORT[w.name] ?? w.trigger}</span>
              <span className="flex items-center gap-1">
                {w.steps.slice(0, 3).map((s, j) => <StepChip key={j} kind={s} />)}
                {w.steps.length > 3 && <span className="text-textMuted">+{w.steps.length - 3}</span>}
              </span>
              {w.connect && (
                <button type="button" onClick={e => { e.stopPropagation(); onConnect(); }} title="Connect Slack"
                  className="inline-flex h-5 items-center gap-1 rounded-full border border-[#fedf89] bg-[#fffaeb] px-1.5 text-micro font-medium text-[#b54708] transition-colors hover:bg-[#fef0c7] dark:bg-amber-500/10 dark:text-amber-400">
                  <TriangleAlert className="size-3" /> Connect
                </button>
              )}
              <span className="flex items-center gap-1 text-textMuted"><Clock className="size-3" />{w.last}</span>
            </div>
          </article>
        ))}
        {flows.length === 0 && <div className="col-span-full py-10 text-center text-label text-textMuted">No workflows match these filters</div>}
      </div>
    </div>
  );
}

/* ---- contracts kanban ---- */
function ContractKanban({ contracts, onOpen, onDrop }:
  { contracts: ContractRow[]; onOpen: (c: ContractRow) => void; onDrop: (c: ContractRow, key: string) => void }) {
  const dots: Record<string, string> = { Draft: '#98a2b3', 'Awaiting signature': '#2e90fa', Active: '#12b76a', Expiring: '#f79009', Ended: '#475467' };
  const keys = ['Draft', 'Awaiting signature', 'Active', 'Expiring', 'Ended'];
  return (
    <KanbanBoard
      rowKey={(c: ContractRow) => c.code}
      hint={<span className="text-textSecondary">Drag a card to change its status</span>}
      onDrop={onDrop}
      columns={keys.map(k => {
        const items = contracts.filter(c => c.status === k);
        return {
          key: k, items,
          label: <><ColDot c={dots[k]} /><span className="font-medium">{k}</span><span className="text-textMuted">{items.length}</span></>,
          extra: <span className="text-caption text-textMuted tabular-nums">{money(items.reduce((a, c) => a + c.value, 0))}</span>,
        };
      })}
      renderCard={c => (
        <div role="button" tabIndex={0} onClick={() => onOpen(c)} onKeyDown={e => { if (e.key === 'Enter') onOpen(c); }} className="cursor-pointer rounded-lg border border-borderDark bg-appBg p-3 shadow-[0_1px_2px_#0000000a] transition-shadow hover:shadow-md">
          <div className="flex items-baseline justify-between gap-2 text-label"><span className="min-w-0 flex-1 truncate font-medium text-textPrimary">{c.name}</span><span className="shrink-0 text-caption text-textMuted tabular-nums">{c.code}</span></div>
          <div className="mt-2 flex items-center gap-2 text-label text-textSecondary"><CompanyMark name={c.customer} /><span className="truncate">{c.customer}</span></div>
          <div className="mt-3 flex items-center justify-between gap-2 text-label">
            <span className="tabular-nums"><span className="font-medium text-textPrimary">{money(c.value)}</span><span className="text-textMuted"> / yr</span></span>
            {c.status === 'Active' || c.status === 'Expiring' ? <span className="text-textMuted tabular-nums">in {daysTo(c.renewal)} days</span> : <span className="text-textMuted">{c.status === 'Draft' ? 'Not started' : 'Not started'}</span>}
          </div>
          <div className="mt-2.5 flex items-center gap-2 border-t border-borderDark pt-2.5 text-label"><PersonAvatar name={c.owner} size={18} /><span className="text-textPrimary">{c.owner}</span></div>
        </div>
      )}
    />
  );
}
const REF_TODAY = new Date('2026-10-27T00:00:00').getTime();
const daysTo = (s: string) => { const t = Date.parse(s); return Number.isNaN(t) ? 0 : Math.max(0, Math.round((t - REF_TODAY) / 86400000)); };

/* ============================================================================
 * Pages
 * ========================================================================== */

/* ---------------- Network ---------------- */
export function NetworkPage() {
  const ui = useAppUI();
  const [people, setPeople] = useState<NetworkRow[]>(() => STORE.people);
  const update = (fn: (p: NetworkRow[]) => NetworkRow[]) => { STORE.people = fn(STORE.people); setPeople(STORE.people); };
  const [cfg, setCfg] = useState<ViewConfig>(DEFAULT_VIEW_CONFIG);
  const [strengths, setStrengths] = useState<string[]>([]);
  const [hasMeeting, setHasMeeting] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const nav = useRecordNav(people, p => `${p.name}|${p.company}`);
  const cur = nav.current;
  const activeCount = strengths.length + (hasMeeting ? 1 : 0);
  const shown = people.filter(p => (!strengths.length || strengths.includes(p.strength)) && (!hasMeeting || p.next !== '—'));
  const clear = () => { setStrengths([]); setHasMeeting(false); };
  const dots: Record<string, string> = { Strong: '#12b76a', Good: '#2e90fa', Weak: '#f79009', Cold: '#98a2b3' };
  return (
    <>
      <div className="contents">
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
          viewConfig={cfg} onViewConfigChange={setCfg}
          viewDrawer={{ layouts: ['Table', 'Cards', 'Network map'], filterSummary: activeCount ? `${activeCount} filter${activeCount === 1 ? '' : 's'}` : 'None', onOpenFilter: () => setFilterOpen(true) }}
          filterPanel={<ActiveFilters onClear={clear} chips={[
            ...strengths.map(s => ({ key: s, label: `Strength: ${s}`, onRemove: () => setStrengths(a => a.filter(x => x !== s)) })),
            ...(hasMeeting ? [{ key: 'meeting', label: 'Has upcoming meeting', onRemove: () => setHasMeeting(false) }] : []),
          ]} />}
          onRowClick={p => nav.open(`${p.name}|${p.company}`)}
          onBulkDelete={rows => { update(ps => ps.filter(p => !rows.includes(p))); ui.toast(`${rows.length} person${rows.length === 1 ? '' : 's'} removed`); }}
          renderAlternateView={(layout, rows) => (layout === 1 ? <NetworkCards people={rows} onOpen={p => nav.open(`${p.name}|${p.company}`)} />
            : layout === 2 ? <NetworkMap people={rows} onOpen={p => nav.open(`${p.name}|${p.company}`)} /> : null)}
          right={<>
            <AnchoredPopover open={filterOpen} onOpenChange={setFilterOpen} panelClassName="w-[248px]"
              trigger={({ toggle }) => <GhostBtn onClick={toggle} title="Filter"><SlidersHorizontal className="size-4" /> Filter{activeCount ? ` ${activeCount}` : ''}</GhostBtn>}>
              {close => (
                <>
                  <FLabel>Strength</FLabel>
                  {['Strong', 'Good', 'Weak', 'Cold'].map(s => <FCheck key={s} checked={strengths.includes(s)} onChange={on => setStrengths(a => (on ? [...a, s] : a.filter(x => x !== s)))} label={s} dot={dots[s]} />)}
                  <FLabel>Meeting</FLabel>
                  <FCheck checked={hasMeeting} onChange={setHasMeeting} label="Has upcoming meeting" />
                  <FFooter showing={shown.length} total={people.length} onDone={close} />
                </>
              )}
            </AnchoredPopover>
            <ViewSwitch icons={[<Table2 key="t" className="size-3.5" />, <LayoutGrid key="g" className="size-3.5" />, <Share2 key="s" className="size-3.5" />]} />
            <Bar />
            <EditViewBtn />
            <Bar />
            <ExportBtn />
            <Bar />
            <PrimaryBtn onClick={() => setDrawer(true)}><Plus className="size-3.5" /> Add person</PrimaryBtn>
          </>}
          cols={[
            { name: 'Person', label: <ThIcon><UserRound /> Person</ThIcon>, width: 260 },
            { name: 'Company', label: <ThIcon><Building2 /> Company</ThIcon>, width: 200 },
            { name: 'Strength', label: <ThIcon><Gauge /> Strength</ThIcon>, width: 130, sort: 'desc' },
            { name: 'Why', label: <ThIcon><MessageSquareQuote /> Why</ThIcon>, width: 300 },
            { name: 'Last contact', label: <ThIcon><Clock /> Last contact</ThIcon>, width: 140 },
            { name: 'Next meeting', label: <ThIcon><Calendar /> Next meeting</ThIcon>, width: 180 },
          ]}
          rows={shown} rowText={r => `${r.name} ${r.role} ${r.company}`}
          sortValue={(ci, r) => [r.name, r.company, ['Cold', 'Weak', 'Good', 'Strong'].indexOf(r.strength), r.why, r.last, r.next][ci]}
          csvColumns={[
            { header: 'Person', value: r => r.name }, { header: 'Role', value: r => r.role }, { header: 'Company', value: r => r.company }, { header: 'Strength', value: r => r.strength },
            { header: 'Why', value: r => r.why }, { header: 'Last contact', value: r => r.last }, { header: 'Next meeting', value: r => r.next }, { header: 'Email', value: r => r.email }, { header: 'Phone', value: r => r.phone },
          ]}
          exportName="people"
          renderRow={(r, i) => (
            <R row={r} index={i} key={r.name + r.company + i}>
              <C n="Person" sticky>
                <span className="flex min-w-0 items-center gap-2.5">
                  <PersonAvatar name={r.name} size={20} />
                  <span className="truncate">{r.name} <span className="text-textMuted">· {r.role}</span></span>
                </span>
              </C>
              <C n="Company">{companyCell(r.company)}</C>
              <C n="Strength"><Pill tone="green" dot>{r.strength}</Pill></C>
              <C n="Why" className="text-textSecondary"><span className="block truncate">{r.why}</span></C>
              <C n="Last contact" className="text-textSecondary">{r.last}</C>
              <C n="Next meeting" className="text-textSecondary">{r.next}</C>
            </R>
          )}
        />
      </div>
      {cur && <PersonDetailDrawer person={cur} company={cur.company} onClose={nav.close} />}
      <AddPersonDrawer open={drawer} onClose={() => setDrawer(false)} onCreated={p => {
        const row: NetworkRow = { ...p, strength: 'Strong', why: 'Just added · 0 meetings, 0 emails, 0 messages in the last 30 days', last: 'Just now', next: '—', tags: ['Decision maker'], email: p.email || emailOf(p.name, 'summit.com'), phone: p.phone || '—' };
        update(ps => [row, ...ps]); ui.toast(`${p.name} added to ${p.company}`);
      }} />
    </>
  );
}

/* ---------------- Helpdesk ---------------- */
const ticketStatusTone: Record<string, 'violet' | 'blue' | 'amber' | 'grey' | 'green'> = { Open: 'violet', New: 'blue', 'On hold': 'amber', Pending: 'grey', Solved: 'green' };
export function HelpdeskPage() {
  const ui = useAppUI();
  const [tickets, setTickets] = useState<TicketRow[]>(() => STORE.tickets);
  const update = (fn: (t: TicketRow[]) => TicketRow[]) => { STORE.tickets = fn(STORE.tickets); setTickets(STORE.tickets); };
  const [cfg, setCfg] = useState<ViewConfig>(DEFAULT_VIEW_CONFIG);
  const [queue, setQueue] = useState<'Every queue' | TicketQueue>('Every queue');
  const [priorities, setPriorities] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<string[]>([]);
  const [queueOpen, setQueueOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [wizard, setWizard] = useState(false);
  const [by, setBy] = useState(0);
  const nav = useRecordNav(tickets, t => t.code);
  const cur = nav.current;
  const patch = (p: Partial<TicketRow>) => { if (cur) update(ts => ts.map(t => (t.code === cur.code ? { ...t, ...p } : t))); };
  const activeCount = priorities.length + statuses.length;
  const shown = tickets.filter(t => (queue === 'Every queue' || t.queue === queue) && (!priorities.length || priorities.includes(t.priority)) && (!statuses.length || statuses.includes(t.status)));
  const clear = () => { setPriorities([]); setStatuses([]); };
  const count = (q: string) => tickets.filter(t => t.queue === q).length;
  return (
    <>
      <div className={cur ? 'hidden' : 'contents'}>
        <CrmPage
          icon={<LifeBuoy className="size-4 text-textMuted" strokeWidth={1.8} />} title="Helpdesk" search="Search tickets"
          initialTab={2}
          tabs={[{ label: 'My tickets', count: 15 }, { label: 'Unassigned', count: 3 }, { label: 'All open', count: 40 }, { label: 'Due soon', count: 12, tone: 'red' }, { label: 'Pending', count: 13 }, { label: 'Solved' }]}
          tabFilters={[() => true, () => false, r => r.status === 'Open' || r.status === 'New' || r.status === 'On hold', () => true, r => r.status === 'On hold', r => r.status === 'Solved']}
          stats={[
            { label: 'Open tickets', value: '40', sub: '9 late · 3 unassigned' },
            { label: 'First reply', value: '2h', sub: 'Median, last 7 days' },
            { label: 'Targets met', value: '61%', sub: 'Reply and solve targets, last 7 days' },
            { label: 'Satisfaction', value: '82%', sub: 'Rated 4 or 5 · 22 ratings in 30 days' },
          ]}
          showViewToggles={false}
          viewConfig={cfg} onViewConfigChange={setCfg}
          viewDrawer={{ layouts: ['Table', 'Board'], filterSummary: activeCount ? `${activeCount} filter${activeCount === 1 ? '' : 's'}` : queue !== 'Every queue' ? queue : 'All open', onOpenFilter: () => setFilterOpen(true) }}
          filterPanel={<ActiveFilters onClear={() => { clear(); setQueue('Every queue'); }} chips={[
            ...(queue !== 'Every queue' ? [{ key: 'queue', label: `Queue: ${queue}`, onRemove: () => setQueue('Every queue') }] : []),
            ...priorities.map(p => ({ key: `p-${p}`, label: `Priority: ${p}`, onRemove: () => setPriorities(a => a.filter(x => x !== p)) })),
            ...statuses.map(s => ({ key: `s-${s}`, label: `Status: ${s}`, onRemove: () => setStatuses(a => a.filter(x => x !== s)) })),
          ]} />}
          onRowClick={t => nav.open(t.code)}
          onBulkDelete={rows => { update(ts => ts.filter(t => !rows.includes(t))); ui.toast(`${rows.length} ticket${rows.length === 1 ? '' : 's'} deleted`); }}
          renderAlternateView={(layout, rows) => (layout === 1
            ? <TicketBoard tickets={rows} by={by} setBy={setBy} onOpen={t => nav.open(t.code)}
                onDrop={(t, key) => {
                  update(ts => ts.map(x => (x.code === t.code ? {
                    ...x,
                    ...(by === 0
                      ? {
                          status: key as TicketStatus,
                          target: key === 'Solved' ? 'Solved' : key === 'Pending' || key === 'On hold' ? 'Paused' : x.target,
                          targetTone: key === 'Solved' || key === 'Pending' || key === 'On hold' ? 'grey' : x.targetTone === 'grey' ? 'orange' : x.targetTone,
                        }
                      : { assignee: key }),
                  } : x)));
                  ui.toast(`${t.code} moved to ${key}`);
                }} />
            : null)}
          right={<>
            <AnchoredPopover open={queueOpen} onOpenChange={setQueueOpen} panelClassName="w-[220px] pb-1"
              trigger={({ toggle }) => <GhostBtn onClick={toggle} title="Queue"><Inbox className="size-4" /> {queue === 'Every queue' ? 'Every queue' : queue} <ChevronDown className="size-3.5" /></GhostBtn>}>
              {close => (
                <>
                  <FLabel>Queues</FLabel>
                  {[{ q: 'Every queue' as const, icon: <Inbox />, n: tickets.length }, ...QUEUES.filter(q => q !== 'Support').map(q => ({ q, icon: <Inbox />, n: count(q) }))].map(o => (
                    <button key={o.q} type="button" onClick={() => { setQueue(o.q); close(); }} className="flex h-9 w-full items-center gap-2.5 px-3 text-left text-label text-textPrimary hover:bg-panelBg/60">
                      <span className="text-textMuted [&>svg]:size-4">{o.icon}</span><span className="flex-1">{o.q}</span>
                      {queue === o.q ? <Check className="size-3.5" /> : <span className="text-caption text-textMuted">{o.n}</span>}
                    </button>
                  ))}
                </>
              )}
            </AnchoredPopover>
            <AnchoredPopover open={filterOpen} onOpenChange={setFilterOpen} panelClassName="w-[220px]"
              trigger={({ toggle }) => <GhostBtn onClick={toggle} title="Filter"><SlidersHorizontal className="size-4" /> Filter{activeCount ? ` ${activeCount}` : ''}</GhostBtn>}>
              {close => (
                <>
                  <FLabel>Priority</FLabel>
                  {['Urgent', 'High', 'Normal', 'Low'].map(p => <FCheck key={p} checked={priorities.includes(p)} onChange={on => setPriorities(a => (on ? [...a, p] : a.filter(x => x !== p)))} label={p} dot={prioDot[p]} />)}
                  <FLabel>Status</FLabel>
                  {['New', 'Open', 'Pending', 'On hold'].map(s => <FCheck key={s} checked={statuses.includes(s)} onChange={on => setStatuses(a => (on ? [...a, s] : a.filter(x => x !== s)))} label={s} dot={STATUS_DOT[s as TicketStatus]} />)}
                  <FFooter showing={shown.length} total={tickets.length} onDone={close} />
                </>
              )}
            </AnchoredPopover>
            <ViewSwitch icons={[<Table2 key="t" className="size-3.5" />, <Columns2 key="c" className="size-3.5" />]} />
            <Bar />
            <EditViewBtn />
            <Bar />
            <PrimaryBtn onClick={() => setWizard(true)}><Plus className="size-3.5" /> New ticket</PrimaryBtn>
          </>}
          cols={[
            { name: 'Ticket', label: <ThIcon><Hash /> Ticket</ThIcon>, width: 116 },
            { name: 'Subject', label: <ThIcon><Tee /> Subject</ThIcon>, width: 300 },
            { name: 'Customer', label: <ThIcon><Building2 /> Customer</ThIcon>, width: 200 },
            { name: 'Requester', label: <ThIcon><UserRound /> Requester</ThIcon>, width: 180 },
            { name: 'Status', label: <ThIcon><CircleDot /> Status</ThIcon>, width: 128, sort: 'asc' },
            { name: 'Priority', label: <ThIcon><Gauge /> Priority</ThIcon>, width: 112 },
            { name: 'Target', label: <ThIcon><Clock /> Target</ThIcon>, width: 112 },
          ]}
          rows={shown} rowText={r => `${r.code} ${r.subject} ${r.customer} ${r.requester}`}
          sortValue={(ci, r) => [r.code, r.subject, r.customer, r.requester, ['New', 'Open', 'Pending', 'On hold', 'Solved'].indexOf(r.status), ['Urgent', 'High', 'Normal', 'Low'].indexOf(r.priority), r.target][ci]}
          csvColumns={[
            { header: 'Ticket', value: r => r.code }, { header: 'Subject', value: r => r.subject }, { header: 'Customer', value: r => r.customer }, { header: 'Requester', value: r => r.requester },
            { header: 'Status', value: r => r.status }, { header: 'Priority', value: r => r.priority }, { header: 'Target', value: r => r.target }, { header: 'Queue', value: r => r.queue }, { header: 'Assignee', value: r => r.assignee },
          ]}
          exportName="tickets"
          renderRow={(r, i) => (
            <R row={r} index={i} key={r.code}>
              <C n="Ticket" sticky>
                <span className="flex items-center gap-2"><span className="size-1.5 rounded-full" style={{ background: prioDot[r.priority] }} /><span className="tabular-nums">{r.code}</span></span>
              </C>
              <C n="Subject">{r.subject}</C>
              <C n="Customer">{companyCell(r.customer)}</C>
              <C n="Requester"><span className="flex items-center gap-2 text-textSecondary"><PersonAvatar name={r.requester} size={20} />{r.requester}</span></C>
              <C n="Status"><Pill tone={ticketStatusTone[r.status]} dot>{r.status}</Pill></C>
              <C n="Priority"><span className="flex items-center gap-2 text-textSecondary"><span className="size-1.5 rounded-full" style={{ background: prioDot[r.priority] }} />{r.priority}</span></C>
              <C n="Target" className={r.targetTone === 'red' ? 'text-destructive' : r.targetTone === 'orange' ? 'text-[#dc6803]' : 'text-textMuted'}>{r.target}</C>
            </R>
          )}
        />
      </div>
      {cur && <TicketDetailView t={cur} onPatch={patch} onClose={nav.close} onPrev={nav.prev} onNext={nav.next}
        onDelete={() => { const code = cur.code; update(ts => ts.filter(t => t.code !== code)); nav.close(); ui.toast(`${code} deleted`); }} />}
      <NewTicketWizard open={wizard} onClose={() => setWizard(false)} onCreated={t => {
        const n = tickets.reduce((m, x) => Math.max(m, Number(x.code.slice(3)) || 0), 1139);
        const target = t.priority === 'Urgent' ? 'Solve in 4h' : t.priority === 'High' ? 'Reply in 1h' : t.priority === 'Low' ? 'Reply in 3d' : 'Reply in 24h';
        update(ts => [{ ...t, code: `TK-${n + 1}`, status: 'New', target, targetTone: 'orange', updated: 'Just now' }, ...ts]);
        ui.toast(`Ticket TK-${n + 1} created`);
      }} />
    </>
  );
}

/* ---------------- Documents ---------------- */
function DocGlyph({ type }: { type: string }) {
  const color = type === 'PDF' ? '#f04438' : type === 'DOCX' ? '#2e90fa' : type === 'PPTX' ? '#f79009' : '#12b76a';
  const icon = type === 'CSV' || type === 'XLSX' ? <FileSpreadsheet strokeWidth={1.8} /> : type === 'PPTX' ? <Presentation strokeWidth={1.8} /> : <FileText strokeWidth={1.8} />;
  return <span className="shrink-0 text-[0px] [&>svg]:size-4" style={{ color }}>{icon}</span>;
}
export function DocumentsPage() {
  const ui = useAppUI();
  const [docs, setDocs] = useState<DocRow[]>(() => STORE.docs);
  const update = (fn: (d: DocRow[]) => DocRow[]) => { STORE.docs = fn(STORE.docs); setDocs(STORE.docs); };
  const [cfg, setCfg] = useState<ViewConfig>(DEFAULT_VIEW_CONFIG);
  const [company, setCompany] = useState('All companies');
  const [companyOpen, setCompanyOpen] = useState(false);
  const [companyQ, setCompanyQ] = useState('');
  const [upload, setUpload] = useState<{ open: boolean; company?: string }>({ open: false });
  const nav = useRecordNav(docs, d => `${d.title}|${d.company}|${d.when}`);
  const cur = nav.current;
  const companies = useMemo(() => Array.from(new Set(docs.map(d => d.company))).sort(), [docs]);
  const shown = company === 'All companies' ? docs : docs.filter(d => d.company === company);
  const list = companyQ ? companies.filter(c => c.toLowerCase().includes(companyQ.toLowerCase())) : companies;
  return (
    <>
      <div className="contents">
        <CrmPage
          icon={<FileText className="size-4 text-textMuted" strokeWidth={1.8} />} title="Documents" search="Search documents"
          selectable={false}
          tabs={[{ label: 'All documents', count: 23 }, { label: 'PDFs', count: 7 }, { label: 'Docs', count: 6 }, { label: 'Sheets', count: 6 }, { label: 'Slides', count: 4 }]}
          tabFilters={[() => true, r => r.type === 'PDF', r => r.type === 'DOCX', r => r.type === 'CSV' || r.type === 'XLSX', r => r.type === 'PPTX']}
          showViewToggles={false}
          viewConfig={cfg} onViewConfigChange={setCfg}
          viewDrawer={{ layouts: ['Table', 'Cards'], filterSummary: company === 'All companies' ? 'All documents' : company, onOpenFilter: () => setCompanyOpen(true) }}
          filterPanel={<ActiveFilters onClear={() => setCompany('All companies')} chips={company === 'All companies' ? [] : [{ key: 'company', label: `Company: ${company}`, onRemove: () => setCompany('All companies') }]} />}
          onRowClick={d => nav.open(`${d.title}|${d.company}|${d.when}`)}
          onBulkDelete={rows => { update(ds => ds.filter(d => !rows.includes(d))); ui.toast(`${rows.length} document${rows.length === 1 ? '' : 's'} deleted`); }}
          renderAlternateView={(layout, rows) => (layout === 1 ? <DocumentCards docs={rows} onOpen={d => nav.open(`${d.title}|${d.company}|${d.when}`)} /> : null)}
          right={<>
            <ViewSwitch icons={[<Table2 key="t" className="size-3.5" />, <LayoutGrid key="g" className="size-3.5" />]} />
            <Bar />
            <EditViewBtn />
            <Bar />
            <AnchoredPopover open={companyOpen} onOpenChange={o => { setCompanyOpen(o); if (!o) setCompanyQ(''); }} align="left" panelClassName="w-[214px]"
              trigger={({ toggle }) => <BorderBtn onClick={toggle}>{company === 'All companies' ? 'All companies' : company} <ChevronDown className="size-3.5 text-textMuted" /></BorderBtn>}>
              {close => (
                <>
                  <div className="flex h-10 shrink-0 items-center gap-2 border-b border-borderDark px-3 text-label font-medium text-textPrimary">
                    {company === 'All companies' ? 'All companies' : company}
                    <span className="flex-1" />
                    {company === 'All companies' && <Check className="size-3.5" />}
                  </div>
                  <label className="flex h-9 shrink-0 items-center gap-2 border-b border-borderDark px-3 text-textMuted focus-within:border-textMuted">
                    <Search className="size-3.5" />
                    <input autoFocus value={companyQ} onChange={e => setCompanyQ(e.target.value)} placeholder="Search companies" aria-label="Search companies" className="w-full bg-transparent text-label text-textPrimary outline-none placeholder:text-textMuted" />
                  </label>
                  <div className="nice-scroll max-h-72 overflow-y-auto py-1">
                    <button type="button" onClick={() => { setCompany('All companies'); close(); }} className="flex h-8 w-full items-center gap-2 px-3 text-left text-label text-textPrimary hover:bg-panelBg/60">All companies<span className="ml-auto text-caption text-textMuted">{docs.length}</span></button>
                    {list.map(c => (
                      <button key={c} type="button" onClick={() => { setCompany(c); close(); }} className="flex h-8 w-full items-center gap-2 px-3 text-left text-label text-textPrimary hover:bg-panelBg/60">
                        <span className="min-w-0 flex-1 truncate">{c}</span><span className="text-caption text-textMuted">{docs.filter(d => d.company === c).length}</span>
                      </button>
                    ))}
                    {list.length === 0 && <div className="px-3 py-3 text-caption text-textMuted">No companies match</div>}
                  </div>
                </>
              )}
            </AnchoredPopover>
            <PrimaryBtn onClick={() => setUpload({ open: true, company: company === 'All companies' ? undefined : company })}><Upload className="size-3.5" /> Upload</PrimaryBtn>
          </>}
          cols={[
            { name: 'Document', label: <ThIcon><FileText /> Document</ThIcon>, width: 280 },
            { name: 'Company', label: <ThIcon><Building2 /> Company</ThIcon>, width: 220 },
            { name: 'Type', label: <ThIcon><Diamond /> Type</ThIcon>, width: 110 },
            { name: 'Description', label: <ThIcon><AlignLeft /> Description</ThIcon>, width: 360 },
            { name: 'Uploaded by', label: <ThIcon><UserRound /> Uploaded by</ThIcon>, width: 190 },
            { name: 'Uploaded', label: <ThIcon><CalendarClock /> Uploaded</ThIcon>, width: 140 },
          ]}
          rows={shown} rowText={r => `${r.title} ${r.company} ${r.type} ${r.by}`}
          sortValue={(ci, r) => [r.title, r.company, r.type, r.desc, r.by, r.when][ci]}
          csvColumns={[
            { header: 'Document', value: r => r.title }, { header: 'Company', value: r => r.company }, { header: 'Type', value: r => r.type },
            { header: 'Description', value: r => r.desc }, { header: 'Uploaded by', value: r => r.by }, { header: 'Uploaded', value: r => r.when }, { header: 'Size', value: r => r.size },
          ]}
          exportName="documents"
          renderRow={(r, i) => (
            <R row={r} index={i} key={r.title + r.company + i}>
              <C n="Document" sticky>
                <span className="flex min-w-0 items-center gap-2.5">
                  <DocGlyph type={r.type} />
                  <span className="truncate">{r.title}</span>
                </span>
              </C>
              <C n="Company">{companyCell(r.company)}</C>
              <C n="Type" className="text-textSecondary">{r.type}</C>
              <C n="Description" className="text-textMuted"><span className="block truncate">{r.desc}</span></C>
              <C n="Uploaded by"><span className="flex items-center gap-2 text-textSecondary"><PersonAvatar name={r.by} size={20} />{r.by}</span></C>
              <C n="Uploaded" className="text-textSecondary">{r.when}</C>
            </R>
          )}
        />
      </div>
      {cur && <DocumentPreviewDrawer doc={cur} onClose={nav.close} onDelete={() => { const d = cur; update(ds => ds.filter(x => x !== d)); nav.close(); ui.toast(`"${d.title}" deleted`); }} />}
      <UploadDocumentModal open={upload.open} presetCompany={upload.company} onClose={() => setUpload({ open: false })} onCreated={d => {
        update(ds => [{ ...d, by: 'Jane Moore', when: 'Just now' }, ...ds]); ui.toast(`Uploaded ${d.title}`);
      }} />
    </>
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
function WorkflowIcon({ className = 'size-4 text-textMuted' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="5" r="2.2" /><circle cx="6" cy="19" r="2.2" /><circle cx="18" cy="19" r="2.2" /><path d="M12 7.2V12M12 12 7.2 16.8M12 12l4.8 4.8" /></svg>;
}
export function WorkflowsPage() {
  const ui = useAppUI();
  const [flows, setFlows] = useState<WorkflowRow[]>(() => STORE.flows);
  const update = (fn: (w: WorkflowRow[]) => WorkflowRow[]) => { STORE.flows = fn(STORE.flows); setFlows(STORE.flows); };
  const [cfg, setCfg] = useState<ViewConfig>(DEFAULT_VIEW_CONFIG);
  const [templates, setTemplates] = useState(false);
  const [create, setCreate] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const cur = flows.find(f => f.id === openId) ?? null;
  const toggle = (w: WorkflowRow) => update(ws => ws.map(x => (x.id === w.id ? { ...x, on: !x.on } : x)));
  const patch = (p: Partial<WorkflowRow>) => { if (cur) update(ws => ws.map(x => (x.id === cur.id ? { ...x, ...p } : x))); };
  return (
    <>
      <CrmPage
        icon={<WorkflowIcon />} title="Workflows" search="Search workflows"
        selectable={false}
        tabs={[{ label: 'All', count: 31 }, { label: 'On', count: 22 }, { label: 'Paused', count: 9 }]}
        tabFilters={[() => true, r => r.on, r => !r.on]}
        showViewToggles={false}
        viewConfig={cfg} onViewConfigChange={setCfg}
        viewDrawer={{ layouts: ['Table', 'Cards'] }}
        onRowClick={w => setOpenId(w.id)}
        renderAlternateView={(layout, rows) => (layout === 1
          ? <WorkflowCards flows={rows} onOpen={w => setOpenId(w.id)} onToggle={toggle} onConnect={() => ui.openAppDetail('Slack')} />
          : null)}
        right={<>
          <ViewSwitch icons={[<Table2 key="t" className="size-3.5" />, <LayoutGrid key="g" className="size-3.5" />]} />
          <Bar />
          <EditViewBtn />
          <BorderBtn onClick={() => setTemplates(true)}><LayoutTemplate className="size-4" /> Templates</BorderBtn>
          <PrimaryBtn onClick={() => setCreate(true)}><Plus className="size-3.5" /> New workflow</PrimaryBtn>
        </>}
        cols={[
          { name: 'Workflow', label: <ThIcon><WorkflowIcon className="size-3.5" /> Workflow</ThIcon>, width: 300 },
          { name: 'Status', label: <ThIcon><Power /> Status</ThIcon>, width: 130 },
          { name: 'Trigger', label: <ThIcon><Zap /> Trigger</ThIcon>, width: 260 },
          { name: 'Schedule', label: <ThIcon><CalendarClock /> Schedule</ThIcon>, width: 190 },
          { name: 'Steps', label: <ThIcon><List /> Steps</ThIcon>, width: 200 },
          { name: 'Last run', label: <ThIcon><Clock /> Last run</ThIcon>, width: 112 },
        ]}
        rows={flows} rowText={r => `${r.name} ${r.trigger} ${r.schedule}`}
        sortValue={(ci, r) => [r.name, r.on ? 1 : 0, r.trigger, r.schedule, r.steps.length, r.last][ci]}
        csvColumns={[
          { header: 'Workflow', value: r => r.name }, { header: 'Status', value: r => (r.on ? 'On' : 'Paused') }, { header: 'Trigger', value: r => r.trigger },
          { header: 'Schedule', value: r => r.schedule }, { header: 'Steps', value: r => r.steps.length }, { header: 'Last run', value: r => r.last }, { header: 'Owner', value: r => r.owner ?? '' },
        ]}
        exportName="workflows"
        renderRow={(r, i) => (
          <R row={r} index={i} key={r.id}>
            <C n="Workflow" sticky>{r.name}</C>
            <C n="Status">
              <span onClick={e => e.stopPropagation()} className="inline-flex">
                <WorkflowSwitch on={r.on} onToggle={() => toggle(r)} label={`Toggle ${r.name}`} />
              </span>
            </C>
            <C n="Trigger" className="text-textSecondary">{r.trigger}</C>
            <C n="Schedule" className="text-textSecondary">{r.schedule}</C>
            <C n="Steps">
              <span className="flex items-center gap-1">
                {r.steps.map((s: string, j: number) => <StepChip key={j} kind={s} />)}
                {r.connect && (
                  <button type="button" onClick={e => { e.stopPropagation(); ui.openAppDetail('Slack'); }} title="Connect Slack"
                    className="ml-1 inline-flex h-5 items-center gap-1 rounded-full border border-[#fedf89] bg-[#fffaeb] px-1.5 text-micro font-medium text-[#b54708] transition-colors hover:bg-[#fef0c7] dark:bg-amber-500/10 dark:text-amber-400">
                    <TriangleAlert className="size-3" /> Connect
                  </button>
                )}
              </span>
            </C>
            <C n="Last run" className="text-textSecondary">{r.last}</C>
          </R>
        )}
      />
      {cur && <WorkflowDetailDrawer wf={cur} onPatch={patch} onClose={() => setOpenId(null)} />}
      <WorkflowTemplatesModal open={templates} onClose={() => setTemplates(false)} onPick={t => {
        const row: WorkflowRow = { id: `wf-${Date.now().toString(36)}`, name: t.name, on: false, trigger: t.trigger, schedule: t.schedule, steps: t.steps, connect: t.connect, last: 'Never', desc: t.desc, owner: 'Jane Moore', runs: 0 };
        update(ws => [row, ...ws]); setTemplates(false); setOpenId(row.id); ui.toast(`"${t.name}" added from a template`);
      }} />
      <NewWorkflowModal open={create} onClose={() => setCreate(false)} onCreated={w => {
        const row: WorkflowRow = { id: `wf-${Date.now().toString(36)}`, ...w, on: false, connect: w.steps.includes('link') || undefined, last: 'Never', owner: 'Jane Moore', runs: 0 };
        update(ws => [row, ...ws]); ui.toast(`Workflow "${w.name}" created`);
      }} />
    </>
  );
}

/* ---------------- Invoices ---------------- */
const invTone: Record<InvoiceStatus, 'red' | 'green' | 'grey' | 'blue' | 'amber'> = { Overdue: 'red', Paid: 'green', Draft: 'grey', Open: 'blue', Upcoming: 'amber' };
export function InvoicesPage() {
  const ui = useAppUI();
  const [invoices, setInvoices] = useState<InvoiceRow[]>(() => STORE.invoices);
  const update = (fn: (i: InvoiceRow[]) => InvoiceRow[]) => { STORE.invoices = fn(STORE.invoices); setInvoices(STORE.invoices); };
  const [cfg, setCfg] = useState<ViewConfig>(DEFAULT_VIEW_CONFIG);
  const [filterOpen, setFilterOpen] = useState(false);
  const [statuses, setStatuses] = useState<InvoiceStatus[]>([]);
  const [minAmt, setMinAmt] = useState('');
  const [maxAmt, setMaxAmt] = useState('');
  const [wizard, setWizard] = useState(false);
  const [openCode, setOpenCode] = useState<string | null>(null);
  const cur = invoices.find(i => i.code === openCode) ?? null;
  const patch = (p: Partial<InvoiceRow>) => { if (cur) update(is => is.map(i => (i.code === cur.code ? { ...i, ...p } : i))); };
  const activeCount = statuses.length + (minAmt ? 1 : 0) + (maxAmt ? 1 : 0);
  const shown = invoices.filter(i => (!statuses.length || statuses.includes(i.status)) && (!minAmt || i.amount >= num(minAmt)) && (!maxAmt || i.amount <= num(maxAmt)));
  const clear = () => { setStatuses([]); setMinAmt(''); setMaxAmt(''); };
  const tabCount = (s: InvoiceStatus[] | 'open') => (s === 'open' ? invoices.filter(i => i.status === 'Open').length : invoices.filter(i => s.includes(i.status)).length);
  return (
    <>
      <div className="contents">
        <CrmPage
          icon={<ReceiptText className="size-4 text-textMuted" strokeWidth={1.8} />} title="Invoices" search="Search invoices"
          tabs={[
            { label: 'All', count: 236 }, { label: 'Drafts', count: tabCount(['Draft']) }, { label: 'Sent', count: Math.max(16, tabCount(['Open'])) }, { label: 'Overdue', count: tabCount(['Overdue']), tone: 'red' as const },
            { label: 'Paid', count: Math.max(167, tabCount(['Paid'])) }, { label: 'Upcoming', count: Math.max(36, tabCount(['Upcoming'])) },
          ]}
          tabFilters={[() => true, r => r.status === 'Draft', r => r.status === 'Open', r => r.status === 'Overdue', r => r.status === 'Paid', r => r.status === 'Upcoming']}
          stats={[
            { label: 'Outstanding', value: '$186,250', sub: '33 invoices waiting for payment', spark: [20, 22, 24, 26, 32, 40] },
            { label: 'Overdue', value: '$81,120', valueTone: 'red', sub: '17 invoices · oldest 118 days late', spark: [18, 20, 22, 26, 34, 44] },
            { label: 'Collected this month', value: '$14,540', sub: 'Paid in 15 days on average', spark: [22, 18, 38, 35, 34, 35, 33, 20, 22, 35, 35, 16] },
            { label: 'Next 30 days', value: '$127,660', sub: '22 invoices to go out', spark: [36, 14, 32, 34, 30, 34, 14, 30, 18, 22] },
          ]}
          showViewToggles={false}
          viewConfig={cfg} onViewConfigChange={setCfg}
          viewDrawer={{ filterSummary: activeCount ? `${activeCount} filter${activeCount === 1 ? '' : 's'}` : 'All', onOpenFilter: () => setFilterOpen(true) }}
          filterPanel={<ActiveFilters onClear={clear} chips={[
            ...statuses.map(s => ({ key: s, label: `Status: ${s}`, onRemove: () => setStatuses(a => a.filter(x => x !== s)) })),
            ...(minAmt ? [{ key: 'min', label: `At least ${money(num(minAmt))}`, onRemove: () => setMinAmt('') }] : []),
            ...(maxAmt ? [{ key: 'max', label: `At most ${money(num(maxAmt))}`, onRemove: () => setMaxAmt('') }] : []),
          ]} />}
          onRowClick={r => setOpenCode(r.code)}
          onBulkDelete={rows => { update(is => is.filter(i => !rows.includes(i))); ui.toast(`${rows.length} invoice${rows.length === 1 ? '' : 's'} removed`); }}
          right={<>
            <AnchoredPopover open={filterOpen} onOpenChange={setFilterOpen} panelClassName="w-[260px]"
              trigger={({ toggle }) => <GhostBtn onClick={toggle} title="Filter"><SlidersHorizontal className="size-4" /> Filter{activeCount ? ` ${activeCount}` : ''}</GhostBtn>}>
              {close => (
                <>
                  <FLabel>Status</FLabel>
                  <FChips options={['Overdue', 'Open', 'Paid', 'Draft', 'Upcoming']} value={statuses} onChange={v => setStatuses(v as InvoiceStatus[])} dot={s => ({ Overdue: '#f04438', Open: '#2e90fa', Paid: '#12b76a', Draft: '#98a2b3', Upcoming: '#f79009' }[s] ?? '#98a2b3')} />
                  <FLabel>Amount</FLabel>
                  <div className="flex items-center gap-2 px-3 pb-1">
                    <label className={`flex h-8 flex-1 items-center gap-1.5 rounded-md border border-borderDark bg-appBg px-2 text-label focus-within:border-textMuted ${minAmt ? 'text-textPrimary' : 'text-textMuted'}`}>
                      $<input value={minAmt} onChange={e => setMinAmt(e.target.value)} placeholder="Min" aria-label="Minimum amount" className="w-full bg-transparent text-textPrimary outline-none placeholder:text-textMuted tabular-nums" />
                    </label>
                    <span className="text-textMuted">–</span>
                    <label className={`flex h-8 flex-1 items-center gap-1.5 rounded-md border border-borderDark bg-appBg px-2 text-label focus-within:border-textMuted ${maxAmt ? 'text-textPrimary' : 'text-textMuted'}`}>
                      $<input value={maxAmt} onChange={e => setMaxAmt(e.target.value)} placeholder="Max" aria-label="Maximum amount" className="w-full bg-transparent text-textPrimary outline-none placeholder:text-textMuted tabular-nums" />
                    </label>
                  </div>
                  <FFooter showing={shown.length} total={invoices.length} onDone={close} />
                </>
              )}
            </AnchoredPopover>
            <EditViewBtn />
            <Bar />
            <ExportBtn />
            <Bar />
            <PrimaryBtn onClick={() => setWizard(true)}><Plus className="size-3.5" /> New invoice</PrimaryBtn>
          </>}
          cols={[
            { name: 'Invoice', label: <ThIcon><Hash /> Invoice</ThIcon>, width: 170 },
            { name: 'Customer', label: <ThIcon><Building2 /> Customer</ThIcon>, width: 220 },
            { name: 'Status', label: <ThIcon><CircleDot /> Status</ThIcon>, width: 150, sort: 'asc' },
            { name: 'Amount', label: <ThIcon><CircleDollarSign /> Amount</ThIcon>, width: 140, numericValue: r => r.amount },
            { name: 'Issued', label: <ThIcon><Calendar /> Issued</ThIcon>, width: 140 },
            { name: 'Due', label: <ThIcon><CalendarClock /> Due</ThIcon>, width: 140 },
            { name: 'Contract', label: <ThIcon><FileSignature /> Contract</ThIcon>, width: 120 },
            { name: 'Paid', label: <ThIcon><CircleCheck /> Paid</ThIcon>, width: 110 },
          ]}
          rows={shown} rowText={r => `${r.code} ${r.customer}`}
          sortValue={(ci, r) => [r.code, r.customer, r.status, r.amount, r.issued, r.due, r.contract, r.paid ?? ''][ci]}
          csvColumns={[
            { header: 'Invoice', value: r => r.code }, { header: 'Customer', value: r => r.customer }, { header: 'Status', value: r => r.status }, { header: 'Amount', value: r => r.amount },
            { header: 'Issued', value: r => r.issued }, { header: 'Due', value: r => r.due }, { header: 'Contract', value: r => r.contract }, { header: 'Paid', value: r => r.paid ?? '' },
          ]}
          exportName="invoices"
          renderRow={(r: InvoiceRow, i) => (
            <R row={r} index={i} key={r.code}>
              <C n="Invoice" sticky className="tabular-nums">{r.code}</C>
              <C n="Customer">{companyCell(r.customer)}</C>
              <C n="Status"><Pill tone={invTone[r.status]} dot>{r.status}</Pill></C>
              <C n="Amount" className="tabular-nums">{money(r.amount)}</C>
              <C n="Issued" className="text-textSecondary">{r.issued}</C>
              <C n="Due" className={r.status === 'Overdue' ? 'text-destructive' : 'text-textSecondary'}>{r.dueLabel}</C>
              <C n="Contract" className="tabular-nums text-textMuted">{r.contract}</C>
              <C n="Paid" className="text-textMuted">{r.paid ?? '—'}</C>
            </R>
          )}
        />
      </div>
      {cur && <InvoiceDetailDrawer inv={cur} onPatch={patch} onClose={() => setOpenCode(null)} />}
      <NewInvoiceWizard open={wizard} onClose={() => setWizard(false)} onCreated={i => {
        const n = invoices.reduce((m, x) => Math.max(m, Number(x.code.replace(/\D/g, '')) || 0), 0) + 1;
        const days = num(i.terms);
        const total = i.items.reduce((a, l) => a + l.qty * l.rate, 0);
        update(is => [{ code: `INV-${String(n).padStart(5, '0')}`, customer: i.customer, amount: total, issued: 'Oct 27, 2026', dueLabel: `Due in ${days} days`, contract: '—', status: 'Open', items: i.items, terms: i.terms, due: fmtDate(addDaysLocal(days)), method: 'Bank transfer' }, ...is]);
        ui.toast(`Invoice INV-${String(n).padStart(5, '0')} issued for ${i.customer}`);
      }} />
    </>
  );
}
const addDaysLocal = (days: number) => { const d = new Date('2026-10-27T00:00:00'); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/* ---------------- Balances ---------------- */
const AGE_ROWS: { key: 'current' | 'd1' | 'd31' | 'd61' | 'd90'; label: string; value: number; color: string; sq: string }[] = [
  { key: 'current', label: 'Current', value: 105130, color: 'var(--age-5)', sq: '#6da7ec' },
  { key: 'd1', label: '1–30 days', value: 12850, color: 'var(--age-4)', sq: '#3987e5' },
  { key: 'd31', label: '31–60 days', value: 50080, color: 'var(--age-3)', sq: '#256abf' },
  { key: 'd61', label: '61–90 days', value: 5550, color: 'var(--age-2)', sq: '#184f95' },
  { key: 'd90', label: '90+ days', value: 12640, color: 'var(--age-1)', sq: '#0d3866' },
];
export function BalancesPage() {
  const [cfg, setCfg] = useState<ViewConfig>(DEFAULT_VIEW_CONFIG);
  const [age, setAge] = useState<(typeof AGE_ROWS)[number]['key'] | null>(null);
  const [openCustomer, setOpenCustomer] = useState<string | null>(null);
  const [invoiceCode, setInvoiceCode] = useState<string | null>(null);
  const cur = BALANCES.find(b => b.customer === openCustomer) ?? null;
  const shown = age ? BALANCES.filter(b => (b[age] ?? 0) > 0) : BALANCES;
  const curInvoices = cur ? STORE.invoices.filter(i => i.customer === cur.customer) : [];
  const openInvoice = (code: string) => { if (cur) setInvoiceCode(code); };
  const inv = invoiceCode && cur ? invoiceFor(invoiceCode, cur.customer, cur.d31 ?? cur.outstanding, 'CT-1031') : null;
  const cell = (v: number | null, sq?: string) => v === null
    ? <span className="text-textMuted">—</span>
    : <span className="flex items-center gap-1.5 tabular-nums">{sq && <span className="size-2 rounded-[2px]" style={{ background: sq }} />}{money(v)}</span>;
  return (
    <>
      <div className="contents">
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
          filterPanel={<ActiveFilters onClear={() => setAge(null)} chips={age ? [{ key: age, label: `Age: ${AGE_ROWS.find(a => a.key === age)!.label}`, onRemove: () => setAge(null) }] : []} />}
          belowStats={
            <div className="shrink-0 border-b border-border px-5 py-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-caption text-textMuted">Receivables by age{age ? <span className="text-textSecondary"> · showing customers with a balance in <span className="text-textPrimary">{AGE_ROWS.find(a => a.key === age)!.label}</span></span> : <span className="text-textMuted"> · click a segment to filter the table</span>}</span>
                {age && <button type="button" onClick={() => setAge(null)} className="text-caption text-textSecondary hover:text-textPrimary">Clear</button>}
              </div>
              <div className="flex h-2.5 gap-0 overflow-hidden rounded-full">
                {AGE_ROWS.map(a => {
                  const on = age === a.key;
                  return (
                    <button key={a.key} type="button" aria-pressed={on} aria-label={`${a.label}: ${money(a.value)}`} title={`${a.label} · ${money(a.value)}`}
                      onClick={() => setAge(on ? null : a.key)}
                      className={`relative block h-full transition-[opacity,transform] duration-200 ${age && !on ? 'opacity-40 hover:opacity-70' : 'hover:brightness-110'} ${on ? 'ring-2 ring-inset ring-textPrimary' : ''}`}
                      style={{ width: `${(a.value / 186250) * 100}%`, background: a.color }} />
                  );
                })}
              </div>
              <div className="mt-3 grid grid-cols-5">
                {AGE_ROWS.map(a => (
                  <button key={a.key} type="button" onClick={() => setAge(age === a.key ? null : a.key)} aria-pressed={age === a.key}
                    className={`flex flex-col items-start text-left transition-opacity ${age && age !== a.key ? 'opacity-50 hover:opacity-80' : ''}`}>
                    <span className="flex items-center gap-1.5 text-caption text-textMuted"><span className="size-2 rounded-[2px]" style={{ background: a.sq }} /> {a.label}</span>
                    <span className={`mt-0.5 text-label ${age === a.key ? 'font-medium text-textPrimary' : 'text-textPrimary'}`}>{money(a.value)}</span>
                  </button>
                ))}
              </div>
            </div>
          }
          selectable={false} showViewToggles={false}
          viewConfig={cfg} onViewConfigChange={setCfg}
          onRowClick={b => setOpenCustomer(b.customer)}
          right={<>
            <EditViewBtn />
            <ExportBtn />
          </>}
          cols={[
            { name: 'Customer', label: <ThIcon><Building2 /> Customer</ThIcon>, width: 250 },
            { name: 'Outstanding', label: <ThIcon><CircleDollarSign /> Outstanding</ThIcon>, width: 160, numericValue: r => r.outstanding },
            { name: 'Overdue', label: <ThIcon><CircleAlert /> Overdue</ThIcon>, width: 150, numericValue: r => r.overdue },
            { name: 'Current', label: 'Current', width: 140, numericValue: r => r.current },
            { name: '1–30 days', label: '1–30 days', width: 140, numericValue: r => r.d1 },
            { name: '31–60 days', label: '31–60 days', width: 140, numericValue: r => r.d31 },
            { name: '61–90 days', label: '61–90 days', width: 140, numericValue: r => r.d61 },
            { name: '90+ days', label: '90+ days', width: 140, numericValue: r => r.d90 },
          ]}
          rows={shown} rowText={r => r.customer}
          sortValue={(ci, r) => [r.customer, r.outstanding, r.overdue, r.current, r.d1, r.d31, r.d61, r.d90][ci]}
          csvColumns={[
            { header: 'Customer', value: r => r.customer }, { header: 'Outstanding', value: r => r.outstanding }, { header: 'Overdue', value: r => r.overdue }, { header: 'Current', value: r => r.current },
            { header: '1–30 days', value: r => r.d1 }, { header: '31–60 days', value: r => r.d31 }, { header: '61–90 days', value: r => r.d61 }, { header: '90+ days', value: r => r.d90 },
          ]}
          exportName="balances"
          renderRow={(r, i) => (
            <R row={r} index={i} key={r.customer}>
              <C n="Customer" sticky>{companyCell(r.customer)}</C>
              <C n="Outstanding" className="tabular-nums">{money(r.outstanding)}</C>
              <C n="Overdue">{cell(r.overdue)}</C>
              <C n="Current">{cell(r.current, '#6da7ec')}</C>
              <C n="1–30 days">{cell(r.d1, '#3987e5')}</C>
              <C n="31–60 days">{cell(r.d31, '#256abf')}</C>
              <C n="61–90 days">{cell(r.d61, '#184f95')}</C>
              <C n="90+ days">{cell(r.d90, '#0d3866')}</C>
            </R>
          )}
        />
      </div>
      {cur && <BalanceDetailDrawer b={cur} invoices={curInvoices} onClose={() => setOpenCustomer(null)} onOpenInvoice={openInvoice} />}
      {inv && <InvoiceDetailDrawer inv={inv} onPatch={p => { STORE.invoices = STORE.invoices.map(x => (x.code === inv.code ? { ...x, ...p } : x)); }} onClose={() => setInvoiceCode(null)} />}
    </>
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
function SyncChip() {
  const ui = useAppUI();
  const [synced, setSynced] = useState<'12 min ago' | 'just now'>('12 min ago');
  const [spin, setSpin] = useState(false);
  const refresh = () => {
    if (spin) return;
    setSpin(true);
    window.setTimeout(() => { setSpin(false); setSynced('just now'); ui.toast('Transactions synced with Stripe'); }, 750);
  };
  return (
    <button type="button" onClick={refresh} title="Sync now" aria-label="Sync transactions"
      className="flex h-control items-center gap-1.5 rounded-md pr-1.5 pl-1 text-label text-textSecondary transition-colors hover:bg-panelBg hover:text-textPrimary">
      <span className="flex size-5 items-center justify-center rounded-[6px] bg-[#635bff] text-[11px] font-bold text-white">S</span>
      <span className="size-1.5 rounded-full bg-[#12b76a]" /> Synced {synced}
      <RefreshCw className={`ml-0.5 size-3.5 text-textMuted ${spin ? 'animate-[spin-once_.75s_linear_infinite]' : ''}`} />
    </button>
  );
}
export function TransactionsPage() {
  const [cfg, setCfg] = useState<ViewConfig>(DEFAULT_VIEW_CONFIG);
  const [openCode, setOpenCode] = useState<string | null>(null);
  const [invoiceCode, setInvoiceCode] = useState<string | null>(null);
  const cur = INIT_TX.find(t => t.code === openCode) ?? null;
  const invTx = INIT_TX.find(t => t.invoice === invoiceCode) ?? null;
  return (
    <>
      <div className="contents">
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
          viewConfig={cfg} onViewConfigChange={setCfg}
          onRowClick={r => setOpenCode(r.code)}
          right={<>
            <SyncChip />
            <EditViewBtn />
            <ExportBtn />
          </>}
          cols={[
            { name: 'Transaction', label: <ThIcon><Hash /> Transaction</ThIcon>, width: 170 },
            { name: 'Date', label: <ThIcon><Calendar /> Date</ThIcon>, width: 140 },
            { name: 'Customer', label: <ThIcon><Building2 /> Customer</ThIcon>, width: 240 },
            { name: 'Invoice', label: <ThIcon><ReceiptText /> Invoice</ThIcon>, width: 150 },
            { name: 'Type', label: <ThIcon><ArrowUpDown /> Type</ThIcon>, width: 130 },
            { name: 'Method', label: <ThIcon><CreditCard /> Method</ThIcon>, width: 210 },
            { name: 'Status', label: <ThIcon><CircleDot /> Status</ThIcon>, width: 150 },
          ]}
          rows={INIT_TX} rowText={r => `${r.code} ${r.customer} ${r.invoice} ${r.method}`}
          sortValue={(ci, r) => [r.code, r.date, r.customer, r.invoice, r.type, r.method, r.status][ci]}
          csvColumns={[
            { header: 'Transaction', value: r => r.code }, { header: 'Date', value: r => r.date }, { header: 'Customer', value: r => r.customer }, { header: 'Invoice', value: r => r.invoice },
            { header: 'Type', value: r => r.type }, { header: 'Method', value: r => r.method }, { header: 'Status', value: r => r.status }, { header: 'Amount', value: r => r.amount },
          ]}
          exportName="transactions"
          renderRow={(r, i) => (
            <R row={r} index={i} key={r.code}>
              <C n="Transaction" sticky>
                <span className="flex items-center gap-2 tabular-nums">
                  {r.dir === 'in' ? <ArrowDownLeft className="size-3.5 text-textMuted" /> : <ArrowUpRight className="size-3.5 text-textMuted" />}
                  {r.code}
                </span>
              </C>
              <C n="Date" className="text-textSecondary">{r.date}</C>
              <C n="Customer">{companyCell(r.customer)}</C>
              <C n="Invoice">
                <button type="button" title={`Open invoice ${r.invoice}`} aria-label={`Open invoice ${r.invoice}`} onClick={e => { e.stopPropagation(); setInvoiceCode(r.invoice); }}
                  className="inline-flex h-5 items-center gap-1 rounded-md border border-border px-1.5 text-tiny tabular-nums text-textSecondary transition-colors hover:border-textMuted/50 hover:text-textPrimary">
                  <ReceiptText className="size-3 text-textMuted" /> {r.invoice}
                </button>
              </C>
              <C n="Type" className="text-textSecondary">{r.type}</C>
              <C n="Method"><span className="flex items-center gap-2 text-textSecondary"><BrandMark brand={r.brand} />{r.method}</span></C>
              <C n="Status"><Pill tone={r.status === 'Succeeded' ? 'green' : 'grey'}>{r.status}</Pill></C>
            </R>
          )}
        />
      </div>
      {cur && <TransactionDetailDrawer tx={cur} amount={cur.amount} onClose={() => setOpenCode(null)} onOpenInvoice={code => { setOpenCode(null); setInvoiceCode(code); }} />}
      {invTx && <InvoiceDetailDrawer inv={invoiceFor(invTx.invoice, invTx.customer, Math.abs(invTx.amount))} onClose={() => setInvoiceCode(null)} onPatch={() => {}} />}
    </>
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
const stageTone: Record<LeadStage, 'blue' | 'amber' | 'violet' | 'grey'> = { Qualified: 'blue', Negotiation: 'amber', Proposal: 'violet', New: 'grey' };
export function LeadsPage() {
  const ui = useAppUI();
  const [leads, setLeads] = useState<LeadRow[]>(() => STORE.leads);
  const update = (fn: (l: LeadRow[]) => LeadRow[]) => { STORE.leads = fn(STORE.leads); setLeads(STORE.leads); };
  const [cfg, setCfg] = useState<ViewConfig>(DEFAULT_VIEW_CONFIG);
  const [wizard, setWizard] = useState<{ open: boolean; company?: string }>({ open: false });
  const [quoteFor, setQuoteFor] = useState<string | null>(null);
  const nav = useRecordNav(leads, l => l.company);
  const cur = nav.current;
  const patch = (p: Partial<LeadRow>) => { if (cur) update(ls => ls.map(l => (l.company === cur.company ? { ...l, ...p } : l))); };
  return (
    <>
      <div className={cur ? 'hidden' : 'contents'}>
        <CrmPage
          icon={<CircleDot className="size-4 text-textMuted" strokeWidth={1.8} />} title="Leads" search="Search leads"
          tabs={[{ label: 'Open', count: 28 }, { label: 'My leads', count: 8 }, { label: 'Won', count: 45 }, { label: 'Lost', count: 15 }, { label: 'All', count: 88 }]}
          tabFilters={[r => !r.won && !r.lost, r => r.contact === 'Veronica Han', r => Boolean(r.won), r => Boolean(r.lost), () => true]}
          stats={[
            { label: 'Open pipeline', value: '$1,191,240', sub: '28 open leads' },
            { label: 'Weighted', value: '$362,922', sub: 'Value × probability' },
            { label: 'Win rate', value: '60%', sub: '6 of 10 closed in 90 days' },
            { label: 'Days to close', value: '43', sub: 'Average for won leads' },
          ]}
          showViewToggles={false}
          viewConfig={cfg} onViewConfigChange={setCfg}
          viewDrawer={{ layouts: ['Table', 'Kanban', 'Forecast'] }}
          onRowClick={l => nav.open(l.company)}
          onBulkDelete={rows => { update(ls => ls.filter(l => !rows.includes(l))); ui.toast(`${rows.length} lead${rows.length === 1 ? '' : 's'} removed`); }}
          renderAlternateView={(layout, rows) => (layout === 1
            ? <LeadKanban leads={rows} onOpen={l => nav.open(l.company)} onMove={(l, d) => {
              const s = LEAD_STAGES_LIST[LEAD_STAGE_IDX[l.stage] + d];
              if (!s) return;
              update(ls => ls.map(x => (x.company === l.company ? { ...x, stage: s, prob: [10, 25, 50, 75][LEAD_STAGE_IDX[s]], history: [...x.history, { stage: s, by: 'Jane Moore', on: 'Just now' }] } : x)));
              ui.toast(`${l.company} moved to ${s}`);
            }} />
            : layout === 2 ? <LeadForecast leads={rows} onOpen={l => nav.open(l.company)} /> : null)}
          right={<>
            <ViewSwitch icons={[<Table2 key="t" className="size-3.5" />, <PanelLeft key="p" className="size-3.5" />, <CalendarDays key="d" className="size-3.5" />]} />
            <Bar />
            <EditViewBtn />
            <Bar />
            <ExportBtn />
            <Bar />
            <PrimaryBtn onClick={() => setWizard({ open: true })}><Plus className="size-3.5" /> New lead</PrimaryBtn>
          </>}
          cols={[
            { name: 'Company', label: <ThIcon><Building2 /> Company</ThIcon>, width: 260 },
            { name: 'Stage', label: <ThIcon><CircleDot /> Stage</ThIcon>, width: 150 },
            { name: 'Value', label: <ThIcon><CircleDollarSign /> Value</ThIcon>, width: 140, numericValue: r => r.value },
            { name: 'Probability', label: <ThIcon><Gauge /> Probability</ThIcon>, width: 140, numericValue: r => r.prob },
            { name: 'Expected close', label: <ThIcon><CalendarClock /> Expected close</ThIcon>, width: 150 },
            { name: 'Contact', label: <ThIcon><UserRound /> Contact</ThIcon>, width: 260 },
            { name: 'Next step', label: <ThIcon><List /> Next step</ThIcon>, width: 180 },
          ]}
          rows={leads} rowText={r => `${r.company} ${r.contact} ${r.stage}`}
          sortValue={(ci, r: LeadRow) => [r.company, LEAD_STAGE_IDX[r.stage], r.value, r.prob, dateNum(r.close), r.contact, r.next][ci]}
          csvColumns={[
            { header: 'Company', value: r => r.company }, { header: 'Stage', value: r => r.stage }, { header: 'Value', value: r => r.value }, { header: 'Probability', value: r => r.prob },
            { header: 'Expected close', value: r => r.close }, { header: 'Contact', value: r => r.contact }, { header: 'Role', value: r => r.role }, { header: 'Next step', value: r => r.next },
            { header: 'Source', value: r => r.source }, { header: 'Owner', value: r => r.owner }, { header: 'Last activity', value: r => r.last },
          ]}
          exportName="leads"
          renderRow={(r: LeadRow, i) => (
            <R row={r} index={i} key={r.company + i}>
              <C n="Company" sticky>{companyCell(r.company, <>{r.upsell && <TagPill>Upsell</TagPill>}{r.favorite && <StarGlyph />}</>)}</C>
              <C n="Stage"><Pill tone={r.won ? 'green' : r.lost ? 'red' : stageTone[r.stage]} dot>{r.won ? 'Won' : r.lost ? 'Lost' : r.stage}</Pill></C>
              <C n="Value"><span className="tabular-nums">{money(r.value)}</span> <span className="text-textMuted">/ yr</span></C>
              <C n="Probability">
                <span className="flex items-center gap-2">
                  <span className="h-[3px] w-10 overflow-hidden rounded-full bg-[#eaecf0] dark:bg-white/10">
                    <span className="block h-full bg-series1 transition-[width] duration-300" style={{ width: `${r.prob}%` }} />
                  </span>
                  <span className="tabular-nums text-textSecondary">{r.prob}%</span>
                </span>
              </C>
              <C n="Expected close" className="text-textSecondary">{r.close}</C>
              <C n="Contact"><span className="text-textPrimary">{r.contact}</span> <span className="text-textMuted">· {r.role}</span></C>
              <C n="Next step" className="text-textSecondary">{r.next.replace(/…$/, '')}</C>
            </R>
          )}
        />
      </div>
      {cur && (
        <LeadDetailView
          lead={cur} quotes={STORE.quotes.filter(q => q.customer === cur.company)} onPatch={patch} onClose={nav.close} onPrev={nav.prev} onNext={nav.next} onQuote={() => setQuoteFor(cur.company)}
          onDelete={() => { const name = cur.company; update(ls => ls.filter(l => l.company !== name)); nav.close(); ui.toast(`${name} deleted`); }}
        />
      )}
      <NewLeadWizard open={wizard.open} presetCompany={wizard.company} onClose={() => setWizard({ open: false })} onCreated={l => {
        const row = toLeadRow(l); update(ls => [row, ...ls]); ui.toast(`Lead "${row.company}" added`);
      }} />
      <NewQuoteWizard open={quoteFor !== null} presetCompany={quoteFor ?? undefined} leads={leads.filter(l => !l.won && !l.lost).map(l => ({ company: l.company, stage: l.stage }))}
        onClose={() => setQuoteFor(null)}
        onCreated={q => { const row = toQuoteRow(q); STORE.quotes = [row, ...STORE.quotes]; ui.toast(`Quote ${row.code} created for ${row.customer}`); }} />
    </>
  );
}
function StarGlyph() {
  return <svg viewBox="0 0 24 24" className="size-3 shrink-0 fill-[#f79009] text-[#f79009]" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m12 3.5 2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.9l6.1-.8L12 3.5Z" /></svg>;
}
function toQuoteRow(q: { title: string; customer: string; status: 'Draft' | 'Sent'; total: number; valid: string; plan: Plan; seats: number; price: number; discount: number; owner: string }): QuoteRow {
  const n = STORE.quotes.reduce((m, x) => Math.max(m, Number(x.code.replace(/\D/g, '')) || 0), 1060) + 1;
  return { ...q, code: `QT-${n}`, sent: q.status === 'Sent' ? 'Oct 27, 2026' : 'Not sent' };
}

/* ---------------- Customers ---------------- */
interface CustFilter { growth: string; rating: string[]; tags: string[]; employees: string[]; founder: string[] }
const EMPTY_FILTER: CustFilter = { growth: 'All', rating: [], tags: [], employees: [], founder: [] };
export function CustomersPage() {
  const ui = useAppUI();
  const [customers, setCustomers] = useState<CustomerRow[]>(() => STORE.customers);
  const update = (fn: (c: CustomerRow[]) => CustomerRow[]) => { STORE.customers = fn(STORE.customers); setCustomers(STORE.customers); };
  const [cfg, setCfg] = useState<ViewConfig>(DEFAULT_VIEW_CONFIG);
  const [views, setViews] = useState<CustView[]>(INIT_VIEWS);
  const [group, setGroup] = useState(0);
  const [wizard, setWizard] = useState(false);
  const [upsell, setUpsell] = useState<string | undefined>(undefined);
  const [fs, setFs] = useState<CustFilter>(EMPTY_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const nav = useRecordNav(customers, c => c.name);
  const cur = nav.current;
  const matches = (c: CustomerRow) =>
    (fs.growth === 'All' || (fs.growth === 'Growing' ? c.growth !== null && c.growth > 0 : c.growth !== null && c.growth < 0))
    && (!fs.rating.length || fs.rating.includes(c.rating))
    && (!fs.tags.length || fs.tags.some(t => c.tags.includes(t as CustomerTag)))
    && (!fs.employees.length || fs.employees.includes(c.employees))
    && (!fs.founder.length || fs.founder.includes(c.founder));
  const shown = customers.filter(matches);
  const active = ['growth', 'rating', 'tags', 'employees', 'founder'].filter(k => (k === 'growth' ? fs.growth !== 'All' : (fs[k as 'rating'] as string[]).length > 0));
  const clear = () => setFs(EMPTY_FILTER);
  const tagOptions = useMemo(() => Array.from(new Set(customers.flatMap(c => c.tags))).sort(), [customers]);
  const patch = (p: Partial<CustomerRow>) => { if (cur) update(cs => cs.map(c => (c.name === cur.name ? { ...c, ...p } : c))); };
  const addView = (i: number) => {
    const kind = CUST_VIEW_KINDS[i];
    const base = kind.label;
    const name = views.some(v => v.name === base) ? `${base} ${views.filter(v => v.name.startsWith(base)).length + 1}` : base;
    setViews(vs => [...vs, { id: `${kind.kind}-${Date.now().toString(36)}`, name, kind: kind.kind, icon: <span className="[&>svg]:size-3.5">{kind.icon}</span> }]);
    setViewOpen(false);
    ui.toast(`Added the "${name}" view`);
  };
  const activeView = views[Math.min(nav.activeId ? 0 : 0, views.length - 1)];
  void activeView;
  return (
    <>
      <div className={cur ? 'hidden' : 'contents'}>
        <CrmPage
          icon={<Users className="size-4 text-textMuted" strokeWidth={1.8} />} title="Customers" search="Search customers"
          tabs={views.map(v => ({ label: <>{v.icon} {v.name}</> }))}
          tabFilters={views.map(() => () => true)} showViewToggles={false}
          layoutSource="tab"
          viewConfig={cfg} onViewConfigChange={setCfg}
          viewDrawer={{ layouts: views.map(v => v.name), filterSummary: active.length ? active.join(', ') : 'None', onOpenFilter: () => setFilterOpen(true) }}
          filterPanel={<ActiveFilters onClear={clear} chips={[
            ...(fs.growth !== 'All' ? [{ key: 'growth', label: `Growth: ${fs.growth}`, onRemove: () => setFs(f => ({ ...f, growth: 'All' })) }] : []),
            ...fs.rating.map(r => ({ key: `r-${r}`, label: `Rating: ${r}`, onRemove: () => setFs(f => ({ ...f, rating: f.rating.filter(x => x !== r) })) })),
            ...fs.tags.map(t => ({ key: `t-${t}`, label: `Tag: ${t}`, onRemove: () => setFs(f => ({ ...f, tags: f.tags.filter(x => x !== t) })) })),
            ...fs.employees.map(e => ({ key: `e-${e}`, label: `Employees: ${e}`, onRemove: () => setFs(f => ({ ...f, employees: f.employees.filter(x => x !== e) })) })),
            ...fs.founder.map(x => ({ key: `f-${x}`, label: `Founder: ${x}`, onRemove: () => setFs(f => ({ ...f, founder: f.founder.filter(y => y !== x) })) })),
          ]} />}
          afterTabs={<>
            <span className="mx-1 h-4 w-px shrink-0 bg-border" />
            <AnchoredPopover open={viewOpen} onOpenChange={setViewOpen} align="left" panelClassName="w-[320px] py-2"
              trigger={({ toggle }) => <button type="button" onClick={toggle} aria-haspopup="dialog" className="flex h-control shrink-0 items-center gap-1.5 rounded-md border border-transparent px-2.5 text-label whitespace-nowrap text-textSecondary transition-colors hover:text-textPrimary"><Plus className="size-3.5" /> View</button>}>
              {close => (
                <>
                  <div className="px-4 pt-1.5 pb-2 text-micro font-medium tracking-wider text-textMuted uppercase">Add a view</div>
                  {CUST_VIEW_KINDS.map((k, i) => (
                    <button key={k.kind} type="button" onClick={() => addView(i)} className="flex w-full items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-panelBg/60">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-borderDark bg-appBg text-textMuted [&>svg]:size-4">{k.icon}</span>
                      <span className="min-w-0 flex-1"><span className="block text-label font-medium text-textPrimary">{k.label}</span><span className="block text-caption text-textMuted">{k.sub}</span></span>
                      {k.kind === 'grouped' && <ChevronRight className="size-3.5 text-textMuted" />}
                    </button>
                  ))}
                </>
              )}
            </AnchoredPopover>
          </>}
          stats={[
            { label: 'Customers', value: '50', sub: '51 with a live contract' },
            { label: 'Annual recurring revenue', value: '$3,215,520', sub: '51 live contracts' },
            { label: 'Growing', value: '18 of 25', sub: '25 new in the last 6 months' },
            { label: 'Owed to you', value: '$186,250', sub: `${money(81120)} overdue` },
          ]}
          onRowClick={c => nav.open(c.name)}
          onBulkDelete={rows => { update(cs => cs.filter(c => !rows.includes(c))); ui.toast(`${rows.length} customer${rows.length === 1 ? '' : 's'} removed`); }}
          renderAlternateView={(layout, rows) => {
            const v = views[layout];
            if (!v || v.kind === 'table') return null;
            return <CustomerAltView kind={v.kind} customers={rows} group={group} setGroup={setGroup} onOpen={c => nav.open(c.name)}
              onDrop={(c, key) => {
                update(cs => cs.map(x => (x.name === c.name ? { ...x, ...(group === 0 ? { rating: key as Rating } : { owner: key }) } : x)));
                ui.toast(`${c.name} moved to ${key}`);
              }} />;
          }}
          right={<>
            <ExportBtn label="Export Table" />
            <Bar />
            <AnchoredPopover open={filterOpen} onOpenChange={setFilterOpen} panelClassName="w-[320px]"
              trigger={({ toggle }) => <GhostBtn onClick={toggle} title="Filter & Sort"><SlidersHorizontal className="size-4" /> Filter &amp; Sort{active.length ? ` ${active.length}` : ''}</GhostBtn>}>
              {close => (
                <>
                  <div className="px-3 pt-3 pb-1 text-label font-medium text-textPrimary">Filter &amp; sort</div>
                  <FLabel>Sort by</FLabel>
                  <div className="flex items-center gap-1.5 px-3">
                    <select value={cfg.sortCol ?? ''} onChange={e => setCfg({ ...cfg, sortCol: e.target.value || null, sortDir: e.target.value ? 'asc' : 'asc' })}
                      aria-label="Sort by" className={`h-8 min-w-0 flex-1 cursor-pointer rounded-md border border-borderDark bg-appBg px-2 text-label outline-none focus:border-textMuted ${cfg.sortCol ? 'text-textPrimary' : 'text-textMuted'}`}>
                      <option value="">Default order</option>
                      {['Company', 'Location', 'Founder', 'Employees', 'Website'].map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                    <Segmented small options={['A→Z', 'Z→A']} active={cfg.sortDir === 'desc' ? 1 : 0} onChange={i => setCfg({ ...cfg, sortDir: i ? 'desc' : 'asc' })} />
                  </div>
                  <FLabel>Growth</FLabel>
                  <div className="flex gap-1.5 px-3 pb-1">
                    {['All', 'Growing', 'Declining'].map(g => (
                      <button key={g} type="button" aria-pressed={fs.growth === g} onClick={() => setFs(f => ({ ...f, growth: g }))}
                        className={`flex h-7 items-center rounded-md border px-2.5 text-caption transition-colors ${fs.growth === g ? 'border-brand bg-brand font-medium text-brandFg' : 'border-borderDark bg-appBg text-textSecondary hover:border-textMuted/50 hover:text-textPrimary'}`}>{g}</button>
                    ))}
                  </div>
                  <FLabel>Rating</FLabel>
                  <FChips options={RATING_OPTIONS} value={fs.rating} onChange={v => setFs(f => ({ ...f, rating: v }))} dot={o => ratingDot[o as Rating]} />
                  <FLabel>Tags</FLabel>
                  <FChips options={tagOptions} value={fs.tags} onChange={v => setFs(f => ({ ...f, tags: v }))} />
                  <FLabel>Employees</FLabel>
                  <FChips options={['1 - 10', '11 - 100', '100 - 199', '200 - 500', '500 - 1,000']} value={fs.employees} onChange={v => setFs(f => ({ ...f, employees: v }))} />
                  <FLabel>Founder</FLabel>
                  <div className="nice-scroll max-h-24 overflow-y-auto pb-1">
                    {['Veronica Han', 'John Harry', 'Lily Sinh Katty'].map(n => (
                      <FCheck key={n} avatar={n} checked={fs.founder.includes(n)} label={n} onChange={on => setFs(f => ({ ...f, founder: on ? [...f.founder, n] : f.founder.filter(x => x !== n) }))} />
                    ))}
                  </div>
                  <FFooter showing={shown.length} total={customers.length} onDone={close} />
                </>
              )}
            </AnchoredPopover>
            <EditViewBtn />
            <Bar />
            <PrimaryBtn onClick={() => setWizard(true)}><Plus className="size-3.5" /> Add Company</PrimaryBtn>
          </>}
          cols={[
            { name: 'Company', label: <ThIcon><Building2 /> Company</ThIcon>, width: 266 },
            { name: 'Location', label: <ThIcon><MapPin /> Location</ThIcon>, width: 293 },
            { name: 'Founder', label: <ThIcon><UserRound /> Founder</ThIcon>, width: 221 },
            { name: 'Employees', label: <ThIcon><Users /> Employees</ThIcon>, width: 195 },
            { name: 'Website', label: <ThIcon><Globe /> Website</ThIcon>, width: 168 },
          ]}
          rows={shown} rowText={r => `${r.name} ${r.location} ${r.founder}`}
          sortValue={(ci, r) => [r.name, r.location, r.founder, Number(r.employees.replace(/[\s,]/g, '').split('-')[0]), r.website][ci]}
          csvColumns={[
            { header: 'Company', value: r => r.name }, { header: 'Location', value: r => r.location }, { header: 'Founder', value: r => r.founder }, { header: 'Employees', value: r => r.employees },
            { header: 'Website', value: r => r.website }, { header: 'Rating', value: r => r.rating }, { header: 'Tags', value: r => r.tags.join('; ') }, { header: 'Growth', value: r => growthText(r.growth) }, { header: 'Owner', value: r => r.owner },
          ]}
          exportName="customers"
          renderRow={(r: CustomerRow, i) => (
            <R row={r} index={i} key={r.name}>
              <C n="Company" sticky>{companyCell(r.name)}</C>
              <C n="Location" className="text-textSecondary"><span className="mr-1.5 text-[13px]">{r.flag}</span>{r.location}</C>
              <C n="Founder"><span className="flex items-center gap-2"><PersonAvatar name={r.founder} size={18} />{r.founder}</span></C>
              <C n="Employees" className="tabular-nums text-textSecondary">{r.employees.replace(/[\s,]/g, '')}</C>
              <C n="Website" className="text-textMuted"><Link2 className="mr-1.5 inline size-3.5 align-[-2px]" />{r.website}</C>
            </R>
          )}
        />
      </div>
      {cur && (
        <CustomerDetailView c={cur} onPatch={patch} onClose={nav.close} onPrev={nav.prev} onNext={nav.next}
          onMessage={() => ui.navigate('/messages')} onEmail={() => ui.navigate('/emails')} onNote={() => ui.navigate('/notes')}
          onUpsell={() => setUpsell(cur.name)} />
      )}
      <AddCompanyWizard open={wizard} onClose={() => setWizard(false)} onCreated={c => {
        update(cs => [enrichCustomer({ name: c.name, location: c.location, flag: c.flag, founder: c.founder, employees: c.employees, website: c.website, mesh: c.mesh }, cs.length), ...cs].map((x, i) => (i === 0 ? { ...x, tags: c.tags, rating: c.rating, owner: c.owner, founded: c.founded === '2026' ? x.founded : `${c.founded}-06` } : x)));
        ui.toast(`"${c.name}" added to customers`);
      }} />
      <NewLeadWizard open={upsell !== undefined} presetCompany={upsell} onClose={() => setUpsell(undefined)} onCreated={l => {
        STORE.leads = [toLeadRow(l, 'Oct 27, 2026'), ...STORE.leads]; setUpsell(undefined); ui.toast(`Upsell lead added for ${l.company}`); ui.navigate('/leads');
      }} />
    </>
  );
}
const RATING_OPTIONS = ['Excellent', 'Good', 'Normal', 'Bad', 'Very Bad'];

/* ---------------- Quotes ---------------- */
const quoteTone: Record<string, 'violet' | 'blue' | 'grey' | 'green' | 'red' | 'amber'> = {
  Viewed: 'violet', 'Viewed ×2': 'violet', Sent: 'blue', Draft: 'grey', Accepted: 'green', Declined: 'red', Expired: 'amber',
};
export function QuotesPage() {
  const ui = useAppUI();
  const [quotes, setQuotes] = useState<QuoteRow[]>(() => STORE.quotes);
  const update = (fn: (q: QuoteRow[]) => QuoteRow[]) => { STORE.quotes = fn(STORE.quotes); setQuotes(STORE.quotes); };
  const [cfg, setCfg] = useState<ViewConfig>(DEFAULT_VIEW_CONFIG);
  const [filterOpen, setFilterOpen] = useState(false);
  const [statuses, setStatuses] = useState<string[]>([]);
  const [minAmt, setMinAmt] = useState('');
  const [maxAmt, setMaxAmt] = useState('');
  const [wizard, setWizard] = useState(false);
  const nav = useRecordNav(quotes, q => q.code);
  const cur = nav.current;
  const patch = (p: Partial<QuoteRow>) => { if (cur) update(qs => qs.map(q => (q.code === cur.code ? { ...q, ...p } : q))); };
  const activeCount = statuses.length + (minAmt ? 1 : 0) + (maxAmt ? 1 : 0);
  const shown = quotes.filter(q => (!statuses.length || statuses.includes(q.status)) && (!minAmt || q.total >= num(minAmt)) && (!maxAmt || q.total <= num(maxAmt)));
  const clear = () => { setStatuses([]); setMinAmt(''); setMaxAmt(''); };
  return (
    <>
      <div className={cur ? 'hidden' : 'contents'}>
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
          viewConfig={cfg} onViewConfigChange={setCfg}
          viewDrawer={{ filterSummary: activeCount ? `${activeCount} filter${activeCount === 1 ? '' : 's'}` : 'All', onOpenFilter: () => setFilterOpen(true) }}
          filterPanel={<ActiveFilters onClear={clear} chips={[
            ...statuses.map(s => ({ key: s, label: `Status: ${s}`, onRemove: () => setStatuses(a => a.filter(x => x !== s)) })),
            ...(minAmt ? [{ key: 'min', label: `At least ${money(num(minAmt))}`, onRemove: () => setMinAmt('') }] : []),
            ...(maxAmt ? [{ key: 'max', label: `At most ${money(num(maxAmt))}`, onRemove: () => setMaxAmt('') }] : []),
          ]} />}
          onRowClick={q => nav.open(q.code)}
          onBulkDelete={rows => { update(qs => qs.filter(q => !rows.includes(q))); ui.toast(`${rows.length} quote${rows.length === 1 ? '' : 's'} deleted`); }}
          right={<>
            <AnchoredPopover open={filterOpen} onOpenChange={setFilterOpen} panelClassName="w-[260px]"
              trigger={({ toggle }) => <GhostBtn onClick={toggle} title="Filter"><SlidersHorizontal className="size-4" /> Filter{activeCount ? ` ${activeCount}` : ''}</GhostBtn>}>
              {close => (
                <>
                  <FLabel>Status</FLabel>
                  <FChips options={['Draft', 'Sent', 'Viewed', 'Accepted', 'Declined', 'Expired']} value={statuses} onChange={setStatuses} dot={s => ({ Draft: '#98a2b3', Sent: '#2e90fa', Viewed: '#7c3aed', Accepted: '#12b76a', Declined: '#f04438', Expired: '#f79009' }[s] ?? '#98a2b3')} />
                  <FLabel>Amount</FLabel>
                  <div className="flex items-center gap-2 px-3 pb-1">
                    <label className={`flex h-8 flex-1 items-center gap-1.5 rounded-md border border-borderDark bg-appBg px-2 text-label focus-within:border-textMuted ${minAmt ? 'text-textPrimary' : 'text-textMuted'}`}>
                      $<input value={minAmt} onChange={e => setMinAmt(e.target.value)} placeholder="Min" aria-label="Minimum amount" className="w-full bg-transparent text-textPrimary outline-none placeholder:text-textMuted tabular-nums" />
                    </label>
                    <span className="text-textMuted">–</span>
                    <label className={`flex h-8 flex-1 items-center gap-1.5 rounded-md border border-borderDark bg-appBg px-2 text-label focus-within:border-textMuted ${maxAmt ? 'text-textPrimary' : 'text-textMuted'}`}>
                      $<input value={maxAmt} onChange={e => setMaxAmt(e.target.value)} placeholder="Max" aria-label="Maximum amount" className="w-full bg-transparent text-textPrimary outline-none placeholder:text-textMuted tabular-nums" />
                    </label>
                  </div>
                  <FFooter showing={shown.length} total={quotes.length} onDone={close} />
                </>
              )}
            </AnchoredPopover>
            <EditViewBtn />
            <Bar />
            <ExportBtn />
            <Bar />
            <PrimaryBtn onClick={() => setWizard(true)}><Plus className="size-3.5" /> New quote</PrimaryBtn>
          </>}
          cols={[
            { name: 'Quote', label: <ThIcon><Hash /> Quote</ThIcon>, width: 150 },
            { name: 'Title', label: <ThIcon><Tee /> Title</ThIcon>, width: 260 },
            { name: 'Lead or customer', label: <ThIcon><Building2 /> Lead or customer</ThIcon>, width: 210 },
            { name: 'Status', label: <ThIcon><CircleDot /> Status</ThIcon>, width: 140, sort: 'asc' },
            { name: 'Total', label: <ThIcon><CircleDollarSign /> Total</ThIcon>, width: 130, numericValue: r => r.total },
            { name: 'Sent', label: <ThIcon><Calendar /> Sent</ThIcon>, width: 130 },
            { name: 'Valid until', label: <ThIcon><CalendarClock /> Valid until</ThIcon>, width: 130 },
          ]}
          rows={shown} rowText={r => `${r.code} ${r.title} ${r.customer} ${r.status}`}
          sortValue={(ci, r) => [r.code, r.title, r.customer, r.status, r.total, r.sent, dateNum(r.valid)][ci]}
          csvColumns={[
            { header: 'Quote', value: r => r.code }, { header: 'Version', value: r => r.version ?? '' }, { header: 'Title', value: r => r.title }, { header: 'Lead or customer', value: r => r.customer },
            { header: 'Status', value: r => r.status }, { header: 'Total', value: r => r.total }, { header: 'Sent', value: r => r.sent }, { header: 'Valid until', value: r => r.valid }, { header: 'Owner', value: r => r.owner },
          ]}
          exportName="quotes"
          renderRow={(r, i) => (
            <R row={r} index={i} key={r.code}>
              <C n="Quote" sticky className="tabular-nums">{r.code}{r.version && <span className="text-textMuted"> · {r.version}</span>}</C>
              <C n="Title" className="text-textSecondary">{r.title}</C>
              <C n="Lead or customer">{companyCell(r.customer)}</C>
              <C n="Status"><Pill tone={quoteTone[r.status]} dot>{r.status}</Pill></C>
              <C n="Total" className="tabular-nums">{money(r.total)}</C>
              <C n="Sent" className="text-textSecondary">{r.sent}</C>
              <C n="Valid until" className={r.validWarn ? 'text-[#dc6803]' : 'text-textSecondary'}>{r.valid}</C>
            </R>
          )}
        />
      </div>
      {cur && (
        <QuoteDetailView quote={cur} onPatch={patch} onClose={nav.close} onPrev={nav.prev} onNext={nav.next}
          onNewVersion={() => {
            const n = Number(cur.version?.slice(1) ?? 1) + 1;
            patch({ version: `v${n}`, status: 'Draft', sent: 'Not sent', total: Math.round(cur.total * 1.049) });
            ui.toast(`${cur.code} · v${n} created as a draft`);
          }} />
      )}
      <NewQuoteWizard open={wizard} onClose={() => setWizard(false)} leads={STORE.leads.filter(l => !l.won && !l.lost).map(l => ({ company: l.company, stage: l.stage }))}
        onCreated={q => { const row = toQuoteRow(q); update(qs => [row, ...qs]); ui.toast(`Quote ${row.code} created`); }} />
    </>
  );
}

/* ---------------- Contracts ---------------- */
const contractTone: Record<string, 'green' | 'blue' | 'grey' | 'amber'> = { Active: 'green', 'Awaiting signature': 'blue', Draft: 'grey', Expiring: 'amber', Ended: 'grey' };
export function ContractsPage() {
  const ui = useAppUI();
  const [contracts, setContracts] = useState<ContractRow[]>(() => STORE.contracts);
  const update = (fn: (c: ContractRow[]) => ContractRow[]) => { STORE.contracts = fn(STORE.contracts); setContracts(STORE.contracts); };
  const [cfg, setCfg] = useState<ViewConfig>(DEFAULT_VIEW_CONFIG);
  const [wizard, setWizard] = useState<{ open: boolean; customer?: string }>({ open: false });
  const nav = useRecordNav(contracts, c => c.code);
  const cur = nav.current;
  const patch = (p: Partial<ContractRow>) => { if (cur) update(cs => cs.map(c => (c.code === cur.code ? { ...c, ...p } : c))); };
  return (
    <>
      <div className={cur ? 'hidden' : 'contents'}>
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
          viewConfig={cfg} onViewConfigChange={setCfg}
          viewDrawer={{ layouts: ['Table', 'Kanban'], filterSummary: 'All contracts' }}
          onRowClick={c => nav.open(c.code)}
          onBulkDelete={rows => { update(cs => cs.filter(c => !rows.includes(c))); ui.toast(`${rows.length} contract${rows.length === 1 ? '' : 's'} deleted`); }}
          renderAlternateView={(layout, rows) => (layout === 1
            ? <ContractKanban contracts={rows} onOpen={c => nav.open(c.code)} onDrop={(c, key) => {
              const status = key as ContractRow['status'];
              update(cs => cs.map(x => (x.code === c.code ? { ...x, status, ...(status === 'Active' ? { start: 'Oct 27, 2026', renewal: 'Oct 27, 2027' } : {}) } : x)));
              ui.toast(`${c.code} moved to ${status}`);
            }} />
            : null)}
          right={<>
            <ViewSwitch icons={[<Table2 key="t" className="size-3.5" />, <Columns2 key="c" className="size-3.5" />]} />
            <Bar />
            <EditViewBtn />
            <Bar />
            <ExportBtn />
            <Bar />
            <PrimaryBtn onClick={() => setWizard({ open: true })}><Plus className="size-3.5" /> New contract</PrimaryBtn>
          </>}
          cols={[
            { name: 'Contract', label: <ThIcon><FileSignature /> Contract</ThIcon>, width: 300 },
            { name: 'Customer', label: <ThIcon><Building2 /> Customer</ThIcon>, width: 240 },
            { name: 'Status', label: <ThIcon><CircleDot /> Status</ThIcon>, width: 170 },
            { name: 'Annual Value', label: <ThIcon><CircleDollarSign /> Annual Value</ThIcon>, width: 160, numericValue: r => r.value },
            { name: 'Start', label: <ThIcon><Calendar /> Start</ThIcon>, width: 150 },
            { name: 'Renewal', label: <ThIcon><CalendarClock /> Renewal</ThIcon>, width: 132 },
          ]}
          rows={contracts} rowText={r => `${r.name} ${r.code} ${r.customer} ${r.status}`}
          sortValue={(ci, r) => [r.name, r.customer, r.status, r.value, dateNum(r.start), dateNum(r.renewal)][ci]}
          csvColumns={[
            { header: 'Contract', value: r => r.name }, { header: 'Code', value: r => r.code }, { header: 'Customer', value: r => r.customer }, { header: 'Status', value: r => r.status },
            { header: 'Annual value', value: r => r.value }, { header: 'Start', value: r => r.start }, { header: 'Renewal', value: r => r.renewal }, { header: 'Billing', value: r => r.billing }, { header: 'Owner', value: r => r.owner },
          ]}
          exportName="contracts"
          renderRow={(r, i) => (
            <R row={r} index={i} key={r.code}>
              <C n="Contract" sticky>{r.name} <span className="ml-1 tabular-nums text-textMuted">{r.code}</span></C>
              <C n="Customer">{companyCell(r.customer)}</C>
              <C n="Status"><Pill tone={contractTone[r.status]} dot>{r.status}</Pill></C>
              <C n="Annual Value" className="tabular-nums">{money(r.value)}</C>
              <C n="Start" className="text-textSecondary">{r.start}</C>
              <C n="Renewal" className="text-textSecondary">{r.renewal}</C>
            </R>
          )}
        />
      </div>
      {cur && <ContractDetailView c={cur} onPatch={patch} onClose={nav.close} onPrev={nav.prev} onNext={nav.next} />}
      <NewContractWizard open={wizard.open} presetCustomer={wizard.customer} onClose={() => setWizard({ open: false })} onCreated={c => {
        const n = contracts.reduce((m, x) => Math.max(m, Number(x.code.replace(/\D/g, '')) || 0), 1021) + 1;
        const row: ContractRow = { name: c.name, code: `CT-${n}`, customer: c.customer, status: 'Draft', value: c.value, start: '—', renewal: '—', billing: c.billing, owner: c.ourSigner, signer: c.signer, signerEmail: c.signerEmail, autoRenew: c.autoRenew };
        update(cs => [row, ...cs]); ui.toast(`Contract CT-${n} created as a draft`);
      }} />
    </>
  );
}
