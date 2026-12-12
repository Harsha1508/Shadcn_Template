import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, BarChart3, Check, ChevronDown, ChevronUp, Copy, GripVertical,
  Hash, LayoutGrid, List, Mail, Monitor, PenLine, Plus, RotateCcw, Search, Trash2, X,
} from 'lucide-react';
import { BorderBtn, GhostBtn, PageHeader, PrimaryBtn, Segmented } from '../components/Chrome';
import { Popover, SlideDrawer } from '../components/Overlays';
import { CompanyMark, PersonAvatar, Petal, Pill, Sparkline } from '../components/primitives';
import {
  HOME_COLLECTED, HOME_INVOICED, HOME_MONTHS, HOME_PAYMENTS, HOME_PLAN, HOME_PLAN_MONTHS,
  INBOX, LEADS, NETWORK, RENEWALS, TICKETS, UP_NEXT, money,
} from '../data';
import { useAppUI } from '../uiContext';

/* ---------------- Base card primitives ---------------- */
function Card({ children, className = '', onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) {
  return <div onClick={onClick} className={`rounded-panel border border-border bg-appBg ${className}`}>{children}</div>;
}

function CardHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <div className="flex h-12 items-center justify-between gap-2 px-4">
      <div className="truncate text-label font-medium text-textPrimary">{title}</div>
      {right}
    </div>
  );
}

const LINK_ROUTES: Record<string, string> = {
  Transactions: '/transactions',
  Contracts: '/contracts',
  Leads: '/leads',
  Invoices: '/invoices',
  Inbox: '/inbox',
  Helpdesk: '/helpdesk',
  Network: '/network',
  Meetings: '/meetings',
  Customers: '/customers',
  Tasks: '/tasks',
};

function CardLink({ label, to }: { label: string; to?: string }) {
  const ui = useAppUI();
  const route = to ?? LINK_ROUTES[label] ?? '/home';
  return (
    <button
      type="button"
      onClick={() => ui.navigate(route)}
      className="inline-flex shrink-0 items-center gap-1 text-caption text-textMuted hover:text-textPrimary"
    >
      {label} <ArrowRight className="size-3.5" />
    </button>
  );
}

/* ---------------- Chart datasets ---------------- */
const CONTRACT_STATUS = [
  { label: 'Active', n: 43, pct: '66%', color: '#12b76a' },
  { label: 'Expiring', n: 8, pct: '12%', color: '#f79009' },
  { label: 'Awaiting signature', n: 11, pct: '17%', color: '#2e90fa' },
  { label: 'Draft', n: 3, pct: '5%', color: '#667085' },
  { label: 'Ended', n: 0, pct: '0%', color: '#344054' },
];

const PIPELINE_SOURCE = [
  { label: 'Referral', value: '$531.5K', pct: '45%', color: '#2a78d6', n: 45 },
  { label: 'Event', value: '$409K', pct: '34%', color: '#eb6834', n: 34 },
  { label: 'Website form', value: '$131.3K', pct: '11%', color: '#1baf7a', n: 11 },
  { label: 'Other', value: '$119.5K', pct: '10%', color: '#667085', n: 10 },
];

const FUNNEL = [
  { stage: 'New', n: 88, carry: '' },
  { stage: 'Qualified', n: 75, carry: '85% carried on' },
  { stage: 'Proposal', n: 63, carry: '84% carried on' },
  { stage: 'Negotiation', n: 56, carry: '89% carried on' },
  { stage: 'Won', n: 45, carry: '80% carried on' },
];

const AGE = [
  { label: 'Current', value: 105130, color: 'var(--age-5)' },
  { label: '1–30 days', value: 12850, color: 'var(--age-4)' },
  { label: '31–60 days', value: 50080, color: 'var(--age-3)' },
  { label: '61–90 days', value: 5550, color: 'var(--age-2)' },
  { label: '90+ days', value: 12640, color: 'var(--age-1)' },
];

const OVERDUE_LIST = [
  { id: 'INV-00006', company: 'Summit Software Systems', summary: 'INV-00006 · $420 · 118 days late' },
  { id: 'INV-00056', company: 'InnovaTech Corp', summary: 'INV-00056 · $100 · 118 days late' },
  { id: 'INV-00084', company: 'EchoWare Solutions', summary: 'INV-00084 · $7,840 · 118 days late' },
  { id: 'INV-00176', company: 'Atomium Software', summary: 'INV-00176 · $4,280 · 118 days late' },
  { id: 'INV-00008', company: 'Quantum Innovations', summary: 'INV-00008 · $2,130 · 88 days late' },
  { id: 'INV-00016', company: 'Apex Dynamics', summary: 'INV-00016 · $3,420 · 88 days late' },
];

const PLAN_12M_MONTHS = HOME_MONTHS;
const PLAN_12M: Record<'Starter' | 'Growth' | 'Scale' | 'Enterprise', number[]> = {
  Starter: [310, 290, 420, 380, 340, 410, ...HOME_PLAN.Starter],
  Growth: [21400, 14800, 48200, 39600, 36100, 44200, ...HOME_PLAN.Growth],
  Scale: [55780, 17895, 118500, 102670, 91400, 96850, ...HOME_PLAN.Scale],
  Enterprise: [0, 0, 172000, 156000, 156000, 164000, ...HOME_PLAN.Enterprise],
};

const REPLY_TIME_MONTHS = ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
const REPLY_TIME_HOURS = [3.4, 2.9, 2.6, 2.3, 2.1, 2.0];

/* ---------------- Interactive charts ---------------- */
function LineChart() {
  const [range, setRange] = useState(2);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const months = range === 2 ? HOME_MONTHS : range === 1 ? HOME_MONTHS.slice(6) : HOME_MONTHS.slice(9);
  const collected = range === 2 ? HOME_COLLECTED : range === 1 ? HOME_COLLECTED.slice(6) : HOME_COLLECTED.slice(9);
  const invoiced = range === 2 ? HOME_INVOICED : range === 1 ? HOME_INVOICED.slice(6) : HOME_INVOICED.slice(9);
  const W = 720, H = 208, max = 500000;
  const X = (i: number) => 44 + (i / Math.max(1, months.length - 1)) * (W - 64);
  const Y = (v: number) => H - 26 - (v / max) * (H - 52);
  const path = (arr: number[]) => arr.map((v, i) => `${i === 0 ? 'M' : 'L'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const active = hoverIdx !== null && hoverIdx < months.length ? hoverIdx : null;

  return (
    <Card className="h-full">
      <CardHeader
        title="Collected vs invoiced"
        right={
          <div className="flex items-center gap-3">
            <Segmented small options={['3M', '6M', '12M']} active={range} onChange={r => { setRange(r); setHoverIdx(null); }} />
            <CardLink label="Transactions" />
          </div>
        }
      />
      <div className="flex items-center gap-4 px-4 pb-1">
        <span className="flex items-center gap-1.5 text-caption text-textSecondary"><span className="h-0.5 w-3 rounded bg-series1" /> Collected</span>
        <span className="flex items-center gap-1.5 text-caption text-textSecondary"><span className="h-0.5 w-3 rounded bg-series2" /> Invoiced</span>
      </div>
      <div className="relative px-2 pb-1">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 230 }} onMouseLeave={() => setHoverIdx(null)}>
          {[0, 250000, 500000].map(v => (
            <g key={v}>
              <line x1="44" x2={W - 20} y1={Y(v)} y2={Y(v)} stroke="currentColor" className="text-border" strokeWidth="1" opacity={v === 0 ? 1 : 0.7} />
              <text x="38" y={Y(v) + 3} textAnchor="end" fontSize="10" fill="currentColor" className="fill-textMuted">
                {v === 0 ? '$0' : `$${v / 1000}K`}
              </text>
            </g>
          ))}

          {active !== null && (
            <line
              x1={X(active)}
              x2={X(active)}
              y1={Y(max)}
              y2={Y(0)}
              stroke="currentColor"
              className="text-border"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}

          {[invoiced, collected].map((arr, k) => (
            <path
              key={`${range}-${k}`}
              d={path(arr)}
              fill="none"
              stroke={k === 0 ? 'var(--series-2)' : 'var(--series-1)'}
              strokeWidth="1.8"
              strokeLinejoin="round"
              strokeLinecap="round"
              pathLength={1}
              style={{ strokeDasharray: 1, animation: 'chart-draw 1.1s cubic-bezier(.16,1,.3,1) both' }}
            />
          ))}

          {active !== null && (
            <g>
              <circle cx={X(active)} cy={Y(invoiced[active])} r="4" fill="var(--series-2)" stroke="var(--ac-app-bg)" strokeWidth="1.8" />
              <circle cx={X(active)} cy={Y(collected[active])} r="4" fill="var(--series-1)" stroke="var(--ac-app-bg)" strokeWidth="1.8" />
            </g>
          )}

          {months.map((m, i) => {
            const x = X(i);
            const band = (W - 64) / Math.max(1, months.length - 1);
            return (
              <g key={m + i}>
                <text x={x} y={H - 8} textAnchor="middle" fontSize="10" fill="currentColor" className={active === i ? 'fill-textPrimary font-medium' : 'fill-textMuted'}>
                  {m}
                </text>
                <rect
                  x={x - band / 2}
                  y={16}
                  width={band}
                  height={H - 36}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoverIdx(i)}
                />
              </g>
            );
          })}
        </svg>

        {active !== null && (
          <div
            className="pointer-events-none absolute top-2 z-20 min-w-[164px] -translate-x-1/2 rounded-lg border border-border bg-appBg/95 px-3 py-2 shadow-lg backdrop-blur-xs"
            style={{ left: `${Math.min(84, Math.max(16, (X(active) / W) * 100))}%` }}
          >
            <div className="text-micro font-medium uppercase tracking-wide text-textMuted">{months[active]} 2026</div>
            <div className="mt-1 flex items-center justify-between gap-4 text-caption">
              <span className="flex items-center gap-1.5 text-textSecondary">
                <span className="size-2 rounded-full bg-series1" /> Collected
              </span>
              <span className="font-medium tabular-nums text-textPrimary">{money(collected[active])}</span>
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-4 text-caption">
              <span className="flex items-center gap-1.5 text-textSecondary">
                <span className="size-2 rounded-full bg-series2" /> Invoiced
              </span>
              <span className="font-medium tabular-nums text-textPrimary">{money(invoiced[active])}</span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

function FirstReplyChart() {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const W = 560, H = 200, max = 4.5;
  const X = (i: number) => 42 + (i / (REPLY_TIME_MONTHS.length - 1)) * (W - 64);
  const Y = (v: number) => H - 26 - (v / max) * (H - 48);
  const d = REPLY_TIME_HOURS.map((v, i) => `${i === 0 ? 'M' : 'L'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');

  return (
    <Card className="h-full">
      <CardHeader title="First reply time" right={<CardLink label="Helpdesk" />} />
      <div className="flex items-center gap-4 px-4 pb-1">
        <span className="flex items-center gap-1.5 text-caption text-textSecondary"><span className="h-0.5 w-3 rounded bg-series1" /> Median reply (hrs)</span>
        <span className="flex items-center gap-1.5 text-caption text-textMuted"><span className="h-0.5 w-3 border-t border-dashed border-[#12b76a]" /> 2.5h target</span>
      </div>
      <div className="relative px-2 pb-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 220 }} onMouseLeave={() => setHoverIdx(null)}>
          {[0, 2, 4].map(v => (
            <g key={v}>
              <line x1="42" x2={W - 22} y1={Y(v)} y2={Y(v)} stroke="currentColor" className="text-border" strokeWidth="1" opacity={v === 0 ? 1 : 0.7} />
              <text x="36" y={Y(v) + 3} textAnchor="end" fontSize="10" fill="currentColor" className="fill-textMuted">{v}h</text>
            </g>
          ))}
          <line x1="42" x2={W - 22} y1={Y(2.5)} y2={Y(2.5)} stroke="#12b76a" strokeWidth="1.2" strokeDasharray="4 4" opacity="0.7" />
          <path
            d={d}
            fill="none"
            stroke="var(--series-1)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            style={{ strokeDasharray: 1, animation: 'chart-draw 1s cubic-bezier(.16,1,.3,1) both' }}
          />
          {REPLY_TIME_MONTHS.map((m, i) => (
            <g key={m}>
              <circle
                cx={X(i)}
                cy={Y(REPLY_TIME_HOURS[i])}
                r={hoverIdx === i ? 4.5 : 3}
                fill="var(--series-1)"
                stroke="var(--ac-app-bg)"
                strokeWidth="1.6"
              />
              <text x={X(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="currentColor" className={hoverIdx === i ? 'fill-textPrimary font-medium' : 'fill-textMuted'}>
                {m}
              </text>
              <rect
                x={X(i) - 36}
                y={16}
                width={72}
                height={H - 36}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(i)}
              />
            </g>
          ))}
        </svg>
        {hoverIdx !== null && (
          <div
            className="pointer-events-none absolute top-2 z-20 -translate-x-1/2 rounded-lg border border-border bg-appBg/95 px-2.5 py-1.5 shadow-lg"
            style={{ left: `${Math.min(85, Math.max(15, (X(hoverIdx) / W) * 100))}%` }}
          >
            <div className="text-micro text-textMuted">{REPLY_TIME_MONTHS[hoverIdx]} 2026</div>
            <div className="text-caption font-medium tabular-nums text-textPrimary">{REPLY_TIME_HOURS[hoverIdx].toFixed(1)}h median first reply</div>
          </div>
        )}
      </div>
    </Card>
  );
}

function Donut({ segments, centerTop, centerBottom, size = 132 }: {
  segments: { value: number; color: string }[]; centerTop: string; centerBottom: string; size?: number;
}) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  const r = 52, cx = 66, cy = 66, sw = 17;
  let acc = 0;
  const arcs = segments.filter(s => s.value > 0).map((s, i) => {
    const frac = s.value / total;
    const start = acc * Math.PI * 2 - Math.PI / 2;
    acc += frac;
    const end = start + frac * Math.PI * 2;
    const large = frac > 0.5 ? 1 : 0;
    const p = (a: number) => `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
    return <path key={i} d={`M${p(start)} A${r},${r} 0 ${large} 1 ${p(end)}`} fill="none" stroke={s.color} strokeWidth={sw} />;
  });
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size, animation: 'chart-spin-in .6s cubic-bezier(.16,1,.3,1) both' }}>
      <svg viewBox="0 0 132 132" width={size} height={size}>{arcs}</svg>
      <span className="absolute flex flex-col items-center">
        <span className="text-heading leading-6 text-textPrimary">{centerTop}</span>
        <span className="text-micro leading-4 text-textMuted">{centerBottom}</span>
      </span>
    </span>
  );
}

function StackedPlanChart() {
  const [range, setRange] = useState(1); // 0 = 3M, 1 = 6M, 2 = 12M
  const [hovered, setHovered] = useState<number | null>(null);
  const plans = ['Starter', 'Growth', 'Scale', 'Enterprise'] as const;
  const colors: Record<string, string> = { Starter: '#f79009', Growth: '#eb6834', Scale: '#1baf7a', Enterprise: '#175cd3' };

  const startIdx = range === 0 ? 9 : range === 1 ? 6 : 0;
  const months = range === 1 ? HOME_PLAN_MONTHS : PLAN_12M_MONTHS.slice(startIdx);
  const series = (p: (typeof plans)[number]) =>
    range === 1 ? HOME_PLAN[p] : PLAN_12M[p].slice(startIdx);

  return (
    <Card className="h-full">
      <CardHeader
        title="Collected by plan"
        right={
          <div className="flex items-center gap-3">
            <Segmented small options={['3M', '6M', '12M']} active={range} onChange={r => { setRange(r); setHovered(null); }} />
            <CardLink label="Transactions" />
          </div>
        }
      />
      <div className="flex flex-wrap items-center gap-4 px-4 pb-1">
        {plans.map(p => (
          <span key={p} className="flex items-center gap-1.5 text-caption text-textSecondary">
            <span className="size-2 rounded-[2px]" style={{ background: colors[p] }} /> {p}
          </span>
        ))}
        {hovered !== null && hovered < months.length && (
          <span className="ml-auto text-caption tabular-nums text-textPrimary">
            {months[hovered]}:{' '}
            <strong>{money(plans.reduce((acc, p) => acc + series(p)[hovered], 0))}</strong>
          </span>
        )}
      </div>
      <div className={`flex h-[190px] items-end pb-2 pt-4 ${range === 2 ? 'gap-2 px-5' : range === 1 ? 'gap-8 px-8' : 'gap-14 px-14'}`}>
        {months.map((m, i) => {
          const total = plans.reduce((a, p) => a + series(p)[i], 0);
          return (
            <div
              key={`${range}-${m}-${i}`}
              className="flex flex-1 flex-col items-center gap-2"
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
            >
              <div
                className={`flex flex-col-reverse overflow-hidden rounded-t-[4px] transition-opacity ${range === 2 ? 'w-5' : 'w-9'} ${hovered !== null && hovered !== i ? 'opacity-55' : ''}`}
                style={{ height: 130 }}
              >
                {plans.map(p => {
                  const v = series(p)[i];
                  if (!v || !total) return null;
                  return (
                    <div
                      key={p}
                      style={{ height: `${Math.max(2, (v / 350000) * 130)}px`, background: colors[p] }}
                      title={`${m} · ${p}: ${money(v)}`}
                    />
                  );
                })}
              </div>
              <div className="text-micro text-textMuted">{m}</div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function MonthlyBars() {
  const labels = HOME_MONTHS;
  return (
    <Card className="h-full">
      <CardHeader title="Collected per month" right={<CardLink label="Transactions" />} />
      <div className="flex items-center gap-4 px-4 pb-1">
        <span className="flex items-center gap-1.5 text-caption text-textSecondary"><span className="h-0.5 w-3 rounded bg-series1" /> Collected</span>
      </div>
      <div className="flex h-[190px] items-end gap-1.5 px-4 pb-2 pt-4">
        {labels.map((m, i) => (
          <div key={m + i} className="flex flex-1 flex-col items-center gap-2">
            <div className="flex w-full items-end" style={{ height: 130 }}>
              <div
                className="w-full rounded-t-[3px] bg-series1 transition-opacity hover:opacity-80"
                style={{
                  height: `${(HOME_COLLECTED[i] / 350000) * 130}px`,
                  animation: `nw-grow .7s ${i * 40}ms cubic-bezier(.16,1,.3,1) both`,
                  transformOrigin: 'bottom',
                  transform: 'scaleY(1)',
                }}
                title={`${m}: ${money(HOME_COLLECTED[i])} · ${HOME_PAYMENTS[i]} payments`}
              />
            </div>
            <div className="text-micro text-textMuted">{i % 2 === 1 || i === labels.length - 1 ? m : ''}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function KpiCard({
  label,
  value,
  sub,
  spark,
  onClick,
}: {
  label: string;
  value: string;
  sub: React.ReactNode;
  spark?: number[];
  onClick?: () => void;
}) {
  return (
    <Card onClick={onClick} className={`flex h-full items-center justify-between gap-3 px-4 py-[26px] ${onClick ? 'cursor-pointer hover:border-textMuted/40' : ''}`}>
      <div className="min-w-0 flex-1">
        <div className="truncate text-label text-textMuted">{label}</div>
        <div className="mt-2 truncate text-[25px] font-normal leading-7 text-textPrimary">{value}</div>
        <div className="mt-3 truncate text-caption text-textMuted">{sub}</div>
      </div>
      {spark && <Sparkline points={spark} width={70} />}
    </Card>
  );
}

/* ---------------- Card Catalog & Dashboard Models ---------------- */
type CardCategory = 'Metrics' | 'Charts' | 'Lists';

type CardId =
  | 'kpi-arr'
  | 'kpi-collected'
  | 'kpi-customers'
  | 'kpi-owed'
  | 'kpi-overdue'
  | 'kpi-renewing'
  | 'kpi-tasks'
  | 'kpi-live-contracts'
  | 'kpi-ai-credits'
  | 'kpi-pipeline-value'
  | 'kpi-weighted-pipeline'
  | 'kpi-win-rate'
  | 'kpi-new-leads'
  | 'kpi-open-tickets'
  | 'kpi-first-reply'
  | 'kpi-targets-met'
  | 'kpi-satisfaction'
  | 'kpi-people'
  | 'kpi-strong-rel'
  | 'kpi-going-cold'
  | 'kpi-meetings-booked'
  | 'chart-collected-invoiced'
  | 'chart-contracts-status'
  | 'chart-pipeline-funnel'
  | 'chart-pipeline-source'
  | 'chart-collected-plan'
  | 'chart-collected-month'
  | 'chart-receivables-age'
  | 'chart-first-reply'
  | 'list-renewals'
  | 'list-renewals-full'
  | 'list-overdue'
  | 'list-activity'
  | 'list-open-leads'
  | 'list-urgent-tickets'
  | 'list-key-relationships'
  | 'list-up-next-meetings';

interface CatalogCardDef {
  id: CardId;
  title: string;
  desc: string;
  category: CardCategory;
  sizeHint: string;
  colSpan: string;
  inAddDrawer?: boolean;
}

const CARD_CATALOG: CatalogCardDef[] = [
  // Metrics
  { id: 'kpi-arr', title: 'Annual recurring revenue', desc: 'Total live recurring revenue across contracts', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3', inAddDrawer: true },
  { id: 'kpi-collected', title: 'Collected this month', desc: 'Cash settled this calendar month', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3', inAddDrawer: true },
  { id: 'kpi-owed', title: 'Owed to you', desc: 'Open receivables including overdue invoices', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3', inAddDrawer: true },
  { id: 'kpi-renewing', title: 'Renewing soon', desc: 'Contracts renewing within the next 60 days', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3', inAddDrawer: true },
  { id: 'kpi-overdue', title: 'Overdue', desc: 'Total unpaid invoice balance past due date', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3', inAddDrawer: true },
  { id: 'kpi-tasks', title: 'Tasks due', desc: 'Open workspace tasks due today or overdue', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3', inAddDrawer: true },
  { id: 'kpi-customers', title: 'Customers', desc: 'Active customer accounts with a live contract', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3', inAddDrawer: true },
  { id: 'kpi-ai-credits', title: 'AI credits used', desc: 'Monthly agent runs and token credit usage', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3', inAddDrawer: true },
  { id: 'kpi-pipeline-value', title: 'Pipeline value', desc: 'Total value of open deals across all stages', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3', inAddDrawer: true },
  { id: 'kpi-live-contracts', title: 'Live contracts', desc: 'Count of active and expiring agreements', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3' },
  { id: 'kpi-weighted-pipeline', title: 'Weighted pipeline', desc: 'Stage-probability weighted deal forecast', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3' },
  { id: 'kpi-win-rate', title: 'Win rate', desc: 'Closed-won ratio over the last 90 days', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3' },
  { id: 'kpi-new-leads', title: 'New leads this month', desc: 'Newly qualified inbound and referral leads', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3' },
  { id: 'kpi-open-tickets', title: 'Open tickets', desc: 'Unresolved support conversations', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3' },
  { id: 'kpi-first-reply', title: 'First reply', desc: 'Median time to first agent response', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3' },
  { id: 'kpi-targets-met', title: 'Targets met', desc: 'Share of support tickets within SLA', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3' },
  { id: 'kpi-satisfaction', title: 'Satisfaction', desc: 'Customer CSAT score from recent surveys', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3' },
  { id: 'kpi-people', title: 'People', desc: 'Contacts tracked across customer accounts', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3' },
  { id: 'kpi-strong-rel', title: 'Strong relationships', desc: 'Champions with recent active engagement', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3' },
  { id: 'kpi-going-cold', title: 'Going cold', desc: 'Contacts with no touchpoint in 14+ days', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3' },
  { id: 'kpi-meetings-booked', title: 'Meetings booked', desc: 'Scheduled calls on the team calendar', category: 'Metrics', sizeHint: '3×2', colSpan: 'col-span-12 sm:col-span-6 lg:col-span-3' },

  // Charts
  { id: 'chart-collected-invoiced', title: 'Collected vs invoiced', desc: 'Monthly trend of invoiced vs collected revenue', category: 'Charts', sizeHint: '8×4', colSpan: 'col-span-12 lg:col-span-8', inAddDrawer: true },
  { id: 'chart-contracts-status', title: 'Contracts by status', desc: 'Breakdown of active, expiring and draft contracts', category: 'Charts', sizeHint: '4×4', colSpan: 'col-span-12 lg:col-span-4', inAddDrawer: true },
  { id: 'chart-pipeline-funnel', title: 'Pipeline funnel', desc: 'Stage-by-stage conversion from New to Won', category: 'Charts', sizeHint: '6×4', colSpan: 'col-span-12 lg:col-span-6', inAddDrawer: true },
  { id: 'chart-pipeline-source', title: 'Pipeline by source', desc: 'Open pipeline grouped by acquisition channel', category: 'Charts', sizeHint: '6×4', colSpan: 'col-span-12 lg:col-span-6', inAddDrawer: true },
  { id: 'chart-collected-plan', title: 'Collected by plan', desc: 'Stacked monthly revenue across pricing tiers', category: 'Charts', sizeHint: '8×4', colSpan: 'col-span-12 lg:col-span-8', inAddDrawer: true },
  { id: 'chart-collected-month', title: 'Collected per month', desc: 'Monthly bar summary with payment volume', category: 'Charts', sizeHint: '4×4', colSpan: 'col-span-12 lg:col-span-4', inAddDrawer: true },
  { id: 'chart-receivables-age', title: 'Receivables by age', desc: 'Aging buckets from Current to 90+ days', category: 'Charts', sizeHint: '12×2', colSpan: 'col-span-12', inAddDrawer: true },
  { id: 'chart-first-reply', title: 'First reply time', desc: 'Median support response time vs SLA target', category: 'Charts', sizeHint: '6×4', colSpan: 'col-span-12 lg:col-span-7', inAddDrawer: true },

  // Lists
  { id: 'list-renewals', title: 'Renewals coming up', desc: 'Upcoming expiring and active renewals', category: 'Lists', sizeHint: '4×5', colSpan: 'col-span-12 lg:col-span-4', inAddDrawer: true },
  { id: 'list-renewals-full', title: 'Renewals coming up (full)', desc: 'Full 12-account renewal schedule', category: 'Lists', sizeHint: '8×5', colSpan: 'col-span-12 lg:col-span-8' },
  { id: 'list-overdue', title: 'Overdue invoices', desc: 'Late invoices with one-click email reminder', category: 'Lists', sizeHint: '4×5', colSpan: 'col-span-12 lg:col-span-4', inAddDrawer: true },
  { id: 'list-activity', title: 'Recent activity', desc: 'Latest inbox alerts, tickets and billing updates', category: 'Lists', sizeHint: '4×5', colSpan: 'col-span-12 lg:col-span-4', inAddDrawer: true },
  { id: 'list-open-leads', title: 'Top open leads', desc: 'Highest-value open sales opportunities', category: 'Lists', sizeHint: '12×5', colSpan: 'col-span-12', inAddDrawer: true },
  { id: 'list-urgent-tickets', title: 'Urgent & late tickets', desc: 'High-priority support tickets breaching SLA', category: 'Lists', sizeHint: '5×5', colSpan: 'col-span-12 lg:col-span-5', inAddDrawer: true },
  { id: 'list-key-relationships', title: 'Key relationships', desc: 'Champions and executive contacts in your network', category: 'Lists', sizeHint: '7×5', colSpan: 'col-span-12 lg:col-span-7', inAddDrawer: true },
  { id: 'list-up-next-meetings', title: 'Up next meetings', desc: 'Upcoming customer calls and QBR sessions', category: 'Lists', sizeHint: '5×5', colSpan: 'col-span-12 lg:col-span-5', inAddDrawer: true },
];

const CARD_MAP = Object.fromEntries(CARD_CATALOG.map(c => [c.id, c])) as Record<CardId, CatalogCardDef>;

interface DashboardDef {
  id: string;
  name: string;
  builtIn: boolean;
  cards: CardId[];
}

const DEFAULT_DASHBOARDS: DashboardDef[] = [
  {
    id: 'overview',
    name: 'Overview',
    builtIn: true,
    cards: [
      'kpi-arr', 'kpi-collected', 'kpi-customers', 'kpi-owed',
      'chart-collected-invoiced', 'chart-contracts-status',
      'chart-pipeline-funnel', 'chart-pipeline-source',
      'chart-collected-plan', 'chart-collected-month',
      'chart-receivables-age',
      'list-renewals', 'list-overdue', 'list-activity',
    ],
  },
  {
    id: 'revenue',
    name: 'Revenue',
    builtIn: true,
    cards: [
      'kpi-arr', 'kpi-collected', 'kpi-owed', 'kpi-overdue',
      'chart-collected-invoiced', 'chart-collected-month',
      'chart-collected-plan', 'list-overdue',
      'chart-receivables-age',
    ],
  },
  {
    id: 'renewals',
    name: 'Renewals',
    builtIn: true,
    cards: [
      'kpi-renewing', 'kpi-customers', 'kpi-tasks', 'kpi-live-contracts',
      'chart-contracts-status', 'list-renewals-full',
      'list-activity',
    ],
  },
  {
    id: 'pipeline',
    name: 'Pipeline',
    builtIn: true,
    cards: [
      'kpi-pipeline-value', 'kpi-weighted-pipeline', 'kpi-win-rate', 'kpi-new-leads',
      'chart-pipeline-funnel', 'chart-pipeline-source',
      'list-open-leads',
    ],
  },
  {
    id: 'support',
    name: 'Support',
    builtIn: true,
    cards: [
      'kpi-open-tickets', 'kpi-first-reply', 'kpi-targets-met', 'kpi-satisfaction',
      'chart-first-reply', 'list-urgent-tickets',
    ],
  },
  {
    id: 'relationships',
    name: 'Relationships',
    builtIn: true,
    cards: [
      'kpi-people', 'kpi-strong-rel', 'kpi-going-cold', 'kpi-meetings-booked',
      'list-key-relationships', 'list-up-next-meetings',
    ],
  },
];

/* ---------------- Empty state for custom dashboard ---------------- */
function EmptyDashboardState({ name, onAddCard }: { name: string; onAddCard: () => void }) {
  return (
    <div className="flex min-h-[480px] flex-col items-center justify-center rounded-panel border border-dashed border-border bg-panelBg/20 px-6 py-14 text-center">
      {/* Mini wireframe dashboard illustration */}
      <div className="mb-5 w-[220px] rounded-xl border border-border bg-appBg p-3 shadow-xs">
        <div className="grid grid-cols-3 gap-1.5">
          <div className="h-7 rounded-md border border-dashed border-border bg-panelBg/60" />
          <div className="h-7 rounded-md border border-dashed border-border bg-panelBg/60" />
          <div className="h-7 rounded-md border border-dashed border-border bg-panelBg/60" />
        </div>
        <div className="mt-1.5 grid grid-cols-12 gap-1.5">
          <div className="col-span-7 h-12 rounded-md border border-dashed border-border bg-panelBg/40" />
          <div className="col-span-5 h-12 rounded-md border border-dashed border-border bg-panelBg/40" />
        </div>
      </div>

      <span className="inline-flex h-5 items-center rounded-full border border-border bg-appBg px-2.5 text-micro font-medium text-textMuted">
        0 cards
      </span>
      <h2 className="mt-3 text-title font-medium text-textPrimary">{name} is empty</h2>
      <p className="mt-1.5 max-w-[360px] text-label leading-5 text-textMuted">
        Add metrics, charts and lists, then drag them into the layout you want.
      </p>
      <div className="mt-5">
        <PrimaryBtn onClick={onAddCard}>
          <Plus className="size-3.5" /> Add Card
        </PrimaryBtn>
      </div>
    </div>
  );
}

/* ---------------- Add Card Right SlideDrawer ---------------- */
function AddCardDrawer({
  open,
  onClose,
  dashboardName,
  existingCards,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  dashboardName: string;
  existingCards: CardId[];
  onAdd: (id: CardId) => void;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'All' | CardCategory>('All');

  useEffect(() => {
    if (!open) {
      setQuery('');
      setFilter('All');
    }
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CARD_CATALOG.filter(c => c.inAddDrawer)
      .filter(c => filter === 'All' || c.category === filter)
      .filter(c => !q || `${c.title} ${c.desc} ${c.category}`.toLowerCase().includes(q));
  }, [query, filter]);

  const catIcon = (c: CardCategory) => {
    if (c === 'Metrics') return <Hash className="size-3.5 text-textMuted" />;
    if (c === 'Charts') return <BarChart3 className="size-3.5 text-textMuted" />;
    return <List className="size-3.5 text-textMuted" />;
  };

  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      title="Add card"
      icon={<LayoutGrid className="size-4" />}
      widthClass="w-[420px]"
    >
      <div className="p-4">
        <div className="text-caption text-textMuted">
          Adding to <span className="font-medium text-textPrimary">{dashboardName}</span>
        </div>

        <label className="mt-3 flex h-9 items-center gap-2 rounded-md border border-border bg-appBg px-2.5 text-textMuted focus-within:border-textMuted/50">
          <Search className="size-3.5 shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search cards"
            className="w-full bg-transparent text-label text-textPrimary outline-none placeholder:text-textMuted"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="text-textMuted hover:text-textPrimary">
              <X className="size-3.5" />
            </button>
          )}
        </label>

        {/* Category filter pills */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(['All', 'Metrics', 'Charts', 'Lists'] as const).map(f => {
            const active = filter === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`inline-flex h-7 items-center rounded-full border px-3 text-caption transition-colors ${
                  active
                    ? 'border-brand bg-brand font-medium text-brandFg'
                    : 'border-border bg-appBg text-textSecondary hover:bg-panelBg hover:text-textPrimary'
                }`}
              >
                {f}
              </button>
            );
          })}
        </div>

        {/* Card list */}
        <div className="mt-4 space-y-2">
          {items.map(card => {
            const onBoard = existingCards.includes(card.id);
            return (
              <div
                key={card.id}
                className="flex items-center gap-3 rounded-xl border border-border bg-appBg p-3 transition-colors hover:border-textMuted/40"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-panelBg">
                  {catIcon(card.category)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-label font-medium text-textPrimary">{card.title}</span>
                    <span className="shrink-0 rounded bg-panelBg px-1.5 py-0.5 font-mono text-[10px] text-textMuted">
                      {card.sizeHint}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-caption text-textMuted">{card.desc}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onAdd(card.id)}
                  aria-label={`Add ${card.title}`}
                  className={`flex size-7 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    onBoard
                      ? 'border-border bg-panelBg text-textSecondary hover:bg-brand hover:border-brand hover:text-brandFg'
                      : 'border-border bg-appBg text-textPrimary hover:bg-brand hover:border-brand hover:text-brandFg'
                  }`}
                  title={onBoard ? 'Already on dashboard — click to add another' : `Add ${card.title}`}
                >
                  {onBoard ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
                </button>
              </div>
            );
          })}
          {items.length === 0 && (
            <div className="rounded-xl border border-dashed border-border py-8 text-center text-caption text-textMuted">
              No cards match “{query}”.
            </div>
          )}
        </div>
      </div>
    </SlideDrawer>
  );
}

/* ---------------- Main DashboardHomePage ---------------- */
export function DashboardHomePage() {
  const ui = useAppUI();
  const [dashboards, setDashboards] = useState<DashboardDef[]>(DEFAULT_DASHBOARDS);
  const [activeId, setActiveId] = useState<string>('overview');
  const [editMode, setEditMode] = useState(false);
  const [addCardOpen, setAddCardOpen] = useState(false);

  // Inline tab rename state
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const renameInputRef = useRef<HTMLInputElement>(null);

  // Reminded overdue invoices state
  const [remindedIds, setRemindedIds] = useState<Set<string>>(() => new Set());

  // Drag-and-drop reorder state in editMode
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  useEffect(() => {
    if (renamingId) {
      window.setTimeout(() => {
        renameInputRef.current?.focus();
        renameInputRef.current?.select();
      }, 10);
    }
  }, [renamingId]);

  const activeDash = dashboards.find(d => d.id === activeId) ?? dashboards[0];

  const updateActiveCards = (updater: (cards: CardId[]) => CardId[]) => {
    setDashboards(prev =>
      prev.map(d => (d.id === activeDash.id ? { ...d, cards: updater(d.cards) } : d)),
    );
  };

  const commitRename = () => {
    if (!renamingId) return;
    const clean = renameDraft.trim() || 'Untitled dashboard';
    setDashboards(prev => prev.map(d => (d.id === renamingId ? { ...d, name: clean } : d)));
    setRenamingId(null);
  };

  const handleAddDashboard = () => {
    const id = `custom-${Date.now().toString(36)}`;
    const newDash: DashboardDef = { id, name: 'Untitled dashboard', builtIn: false, cards: [] };
    setDashboards(prev => [...prev, newDash]);
    setActiveId(id);
    setEditMode(false);
    setRenameDraft(newDash.name);
    setRenamingId(id);
    ui.toast('Created new dashboard');
  };

  const handleDuplicateDashboard = (d: DashboardDef) => {
    const id = `copy-${Date.now().toString(36)}`;
    const copy: DashboardDef = {
      id,
      name: `${d.name} copy`,
      builtIn: false,
      cards: [...d.cards],
    };
    setDashboards(prev => [...prev, copy]);
    setActiveId(id);
    ui.toast(`Duplicated "${d.name}"`);
  };

  const handleResetDashboard = (d: DashboardDef) => {
    const orig = DEFAULT_DASHBOARDS.find(x => x.id === d.id);
    setDashboards(prev =>
      prev.map(x => (x.id === d.id ? { ...x, cards: orig ? [...orig.cards] : [] } : x)),
    );
    ui.toast(`Reset cards for "${d.name}"`);
  };

  const handleDeleteDashboard = (d: DashboardDef) => {
    if (d.builtIn) return;
    setDashboards(prev => {
      const next = prev.filter(x => x.id !== d.id);
      if (activeId === d.id && next[0]) setActiveId(next[0].id);
      return next;
    });
    ui.toast(`Deleted "${d.name}"`);
  };

  const moveCard = (from: number, to: number) => {
    updateActiveCards(cards => {
      if (to < 0 || to >= cards.length || from === to) return cards;
      const copy = [...cards];
      const [item] = copy.splice(from, 1);
      copy.splice(to, 0, item);
      return copy;
    });
  };

  const removeCardAt = (idx: number) => {
    updateActiveCards(cards => cards.filter((_, i) => i !== idx));
  };

  const go = (path: string) => {
    if (!editMode) ui.navigate(path);
  };

  const renderCard = (cardId: CardId, dashId: string): React.ReactNode => {
    switch (cardId) {
      /* --- KPIs --- */
      case 'kpi-arr':
        return (
          <KpiCard
            label="Annual recurring revenue"
            value="$3,215,520"
            sub="51 live contracts"
            spark={[22, 24, 23, 27, 30, 34, 33, 38, 44]}
            onClick={() => go('/contracts')}
          />
        );
      case 'kpi-collected':
        return (
          <KpiCard
            label="Collected this month"
            value="$14,540"
            sub="$309,771 in Sep"
            spark={[22, 18, 38, 35, 34, 35, 33, 20, 22, 35, 35, 16]}
            onClick={() => go('/transactions')}
          />
        );
      case 'kpi-customers':
        return (
          <KpiCard
            label="Customers"
            value="51"
            sub="with a live contract"
            spark={[20, 24, 26, 30, 34, 40]}
            onClick={() => go('/customers')}
          />
        );
      case 'kpi-owed':
        return (
          <KpiCard
            label="Owed to you"
            value="$186,250"
            sub={<><span className="text-destructive">{money(81120)}</span> overdue</>}
            onClick={() => go('/balances')}
          />
        );
      case 'kpi-overdue':
        return (
          <KpiCard
            label="Overdue"
            value="$81,120"
            sub={<><span className="text-destructive">17 overdue</span> invoices</>}
            spark={[34, 30, 28, 32, 26, 22]}
            onClick={() => go('/invoices')}
          />
        );
      case 'kpi-renewing':
        return (
          <KpiCard
            label="Renewing in 60 days"
            value="$427,920"
            sub="8 contracts expiring soon"
            spark={[18, 22, 26, 34, 38, 42]}
            onClick={() => go('/contracts')}
          />
        );
      case 'kpi-tasks':
        return (
          <KpiCard
            label="Tasks due"
            value="15"
            sub={<><span className="text-destructive">8 overdue</span> · 7 due today</>}
            onClick={() => go('/tasks')}
          />
        );
      case 'kpi-live-contracts':
        return (
          <KpiCard
            label="Live contracts"
            value="51"
            sub="43 active · 8 expiring"
            spark={[38, 41, 44, 46, 49, 51]}
            onClick={() => go('/contracts')}
          />
        );
      case 'kpi-ai-credits':
        return (
          <KpiCard
            label="AI credits used"
            value="4,820"
            sub="48% of 10,000 monthly pool"
            spark={[14, 19, 24, 28, 36, 48]}
            onClick={() => go('/')}
          />
        );
      case 'kpi-pipeline-value':
        return (
          <KpiCard
            label="Pipeline value"
            value="$1,191,240"
            sub="16 open opportunities"
            spark={[26, 30, 32, 37, 41, 46]}
            onClick={() => go('/leads')}
          />
        );
      case 'kpi-weighted-pipeline':
        return (
          <KpiCard
            label="Weighted pipeline"
            value="$362,922"
            sub="stage-weighted forecast"
            spark={[18, 21, 24, 28, 31, 35]}
            onClick={() => go('/leads')}
          />
        );
      case 'kpi-win-rate':
        return (
          <KpiCard
            label="Win rate"
            value="60%"
            sub="45 won · 30 lost"
            spark={[51, 54, 56, 55, 58, 60]}
            onClick={() => go('/leads')}
          />
        );
      case 'kpi-new-leads':
        return (
          <KpiCard
            label="New leads this month"
            value="16"
            sub="+4 vs last month"
            spark={[8, 10, 11, 12, 14, 16]}
            onClick={() => go('/leads')}
          />
        );
      case 'kpi-open-tickets':
        return (
          <KpiCard
            label="Open tickets"
            value="40"
            sub={<><span className="text-destructive">12 urgent</span> · 9 breaching</>}
            spark={[46, 44, 48, 42, 41, 40]}
            onClick={() => go('/helpdesk')}
          />
        );
      case 'kpi-first-reply':
        return (
          <KpiCard
            label="First reply"
            value="2h"
            sub="down from 3.4h in May"
            spark={[34, 29, 26, 23, 21, 20]}
            onClick={() => go('/helpdesk')}
          />
        );
      case 'kpi-targets-met':
        return (
          <KpiCard
            label="Targets met"
            value="61%"
            sub="SLA compliance this month"
            spark={[54, 58, 59, 63, 60, 61]}
            onClick={() => go('/helpdesk')}
          />
        );
      case 'kpi-satisfaction':
        return (
          <KpiCard
            label="Satisfaction"
            value="82%"
            sub="from 118 customer ratings"
            spark={[76, 78, 79, 80, 81, 82]}
            onClick={() => go('/helpdesk')}
          />
        );
      case 'kpi-people':
        return (
          <KpiCard
            label="People"
            value="140"
            sub="across 51 active accounts"
            spark={[112, 118, 124, 130, 136, 140]}
            onClick={() => go('/network')}
          />
        );
      case 'kpi-strong-rel':
        return (
          <KpiCard
            label="Strong relationships"
            value="30"
            sub="contacted in last 7 days"
            spark={[20, 22, 25, 27, 29, 30]}
            onClick={() => go('/network')}
          />
        );
      case 'kpi-going-cold':
        return (
          <KpiCard
            label="Going cold"
            value="10"
            sub="no reply in 14+ days"
            spark={[14, 13, 12, 11, 11, 10]}
            onClick={() => go('/network')}
          />
        );
      case 'kpi-meetings-booked':
        return (
          <KpiCard
            label="Meetings booked"
            value="10"
            sub="4 coming up this week"
            spark={[6, 7, 8, 9, 8, 10]}
            onClick={() => go('/meetings')}
          />
        );

      /* --- Charts --- */
      case 'chart-collected-invoiced':
        return <LineChart />;

      case 'chart-contracts-status':
        return (
          <Card className="flex h-full flex-col">
            <CardHeader title="Contracts by status" right={<CardLink label="Contracts" />} />
            <div className="flex flex-1 items-center gap-5 px-4 pb-4">
              <Donut segments={CONTRACT_STATUS.map(s => ({ value: s.n, color: s.color }))} centerTop="65" centerBottom="Contracts" />
              <div className="min-w-0 flex-1">
                {CONTRACT_STATUS.map(s => (
                  <div key={s.label} className="flex h-[33px] items-center gap-2 text-label">
                    <span className="size-2 shrink-0 rounded-[2px]" style={{ background: s.color }} />
                    <span className="min-w-0 flex-1 truncate text-textSecondary">
                      {s.label === 'Awaiting signature' ? 'Awaiting sign…' : s.label}
                    </span>
                    <span className="tabular-nums text-textPrimary">{s.n}</span>
                    <span className="w-8 text-right tabular-nums text-textMuted">{s.pct}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        );

      case 'chart-pipeline-funnel':
        return (
          <Card className="h-full">
            <CardHeader title="Pipeline funnel" right={<CardLink label="Leads" />} />
            <div className="px-4 pb-7 pt-9">
              {FUNNEL.map((f, i) => (
                <div key={f.stage} className="flex h-9 items-center">
                  <span className="w-[124px] shrink-0 truncate text-label text-textSecondary">{f.stage}</span>
                  <div
                    className="h-5 shrink-0 origin-left rounded-r-[4px] bg-series1"
                    style={{ width: `${(f.n / 88) * 53}%`, animation: `nw-grow .8s ${i * 90}ms cubic-bezier(.16,1,.3,1) both` }}
                  />
                  <span className="ml-2 text-label tabular-nums text-textPrimary">{f.n}</span>
                  <span className="ml-auto shrink-0 pl-2 text-caption text-textMuted">{f.carry}</span>
                </div>
              ))}
            </div>
          </Card>
        );

      case 'chart-pipeline-source':
        return (
          <Card className="flex h-full flex-col">
            <CardHeader title="Pipeline by source" right={<CardLink label="Leads" />} />
            <div className="flex flex-1 items-center gap-6 px-4 pb-4">
              <Donut segments={PIPELINE_SOURCE.map(s => ({ value: s.n, color: s.color }))} centerTop="$1.2M" centerBottom="Open pipeline" />
              <div className="min-w-0 flex-1">
                {PIPELINE_SOURCE.map(s => (
                  <div key={s.label} className="flex h-[33px] items-center gap-2 text-label">
                    <span className="size-2 shrink-0 rounded-[2px]" style={{ background: s.color }} />
                    <span className="min-w-0 flex-1 truncate text-textSecondary">{s.label}</span>
                    <span className="tabular-nums text-textPrimary">{s.value}</span>
                    <span className="w-8 text-right tabular-nums text-textMuted">{s.pct}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        );

      case 'chart-collected-plan':
        return <StackedPlanChart />;

      case 'chart-collected-month':
        return <MonthlyBars />;

      case 'chart-receivables-age':
        return (
          <Card className="px-4 py-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-label text-textMuted">Receivables by age</span>
              <span className="text-label font-medium text-textPrimary">$186,250</span>
            </div>
            <div className="flex h-3 gap-0.5 overflow-hidden rounded-[4px]">
              {AGE.map(a => (
                <div
                  key={a.label}
                  style={{ width: `${(a.value / 186250) * 100}%`, background: a.color }}
                  title={`${a.label}: ${money(a.value)}`}
                />
              ))}
            </div>
            <div className="mt-3 grid grid-cols-5">
              {AGE.map(a => (
                <div key={a.label}>
                  <div className="flex items-center gap-1.5 text-caption text-textMuted">
                    <span className="size-2 rounded-[2px]" style={{ background: a.color }} /> {a.label}
                  </div>
                  <div className="mt-0.5 text-label text-textPrimary">{money(a.value)}</div>
                </div>
              ))}
            </div>
          </Card>
        );

      case 'chart-first-reply':
        return <FirstReplyChart />;

      /* --- Lists --- */
      case 'list-renewals':
        return (
          <Card className="h-full overflow-hidden">
            <CardHeader title="Renewals coming up" right={<CardLink label="Contracts" />} />
            <div className="divide-y divide-border border-t border-border">
              {RENEWALS.slice(0, 6).map(r => (
                <div
                  key={r[0]}
                  onClick={() => go('/contracts')}
                  className="flex h-[72.5px] cursor-pointer items-center gap-2.5 px-4 hover:bg-panelBg/50"
                >
                  <CompanyMark name={r[0]} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-label text-textPrimary">{r[0]}</div>
                    <div className="truncate text-caption text-textMuted">{r[1]}</div>
                  </div>
                  <Pill tone={r[2] === 'Expiring' ? 'amber' : 'green'} dot>{r[2]}</Pill>
                </div>
              ))}
            </div>
          </Card>
        );

      case 'list-renewals-full':
        return (
          <Card className="h-full overflow-hidden">
            <CardHeader title="Renewals coming up" right={<CardLink label="Contracts" />} />
            <div className="grid grid-cols-1 divide-y divide-border border-t border-border md:grid-cols-2 md:divide-y-0">
              {RENEWALS.map((r, i) => (
                <div
                  key={r[0]}
                  onClick={() => go('/contracts')}
                  className={`flex h-[68px] cursor-pointer items-center gap-2.5 border-border px-4 hover:bg-panelBg/50 ${
                    i >= 2 ? 'md:border-t' : ''
                  } ${i % 2 === 1 ? 'md:border-l' : ''}`}
                >
                  <CompanyMark name={r[0]} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-label text-textPrimary">{r[0]}</div>
                    <div className="truncate text-caption text-textMuted">{r[1]}</div>
                  </div>
                  <Pill tone={r[2] === 'Expiring' ? 'amber' : 'green'} dot>{r[2]}</Pill>
                </div>
              ))}
            </div>
          </Card>
        );

      case 'list-overdue':
        return (
          <Card className="h-full overflow-hidden">
            <CardHeader title="Overdue invoices" right={<CardLink label="Invoices" />} />
            <div className="divide-y divide-border border-t border-border">
              {OVERDUE_LIST.map(inv => {
                const sent = remindedIds.has(inv.id);
                return (
                  <div
                    key={inv.id}
                    onClick={() => go('/invoices')}
                    className="flex h-[72.5px] cursor-pointer items-center gap-2.5 px-4 hover:bg-panelBg/50"
                  >
                    <CompanyMark name={inv.company} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-label text-textPrimary">{inv.company}</div>
                      <div className="truncate text-caption text-textMuted">
                        {inv.summary.replace(/(\d+ days late)$/, '')}
                        <span className="text-destructive">{inv.summary.match(/(\d+ days late)$/)?.[0]}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        setRemindedIds(prev => new Set(prev).add(inv.id));
                        ui.toast(`Payment reminder sent to ${inv.company}`);
                      }}
                      className={`flex size-7 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        sent
                          ? 'border-[#a6f4c5] bg-[#ecfdf3] text-[#067647] dark:border-green-500/30 dark:bg-green-500/15 dark:text-green-400'
                          : 'border-border text-textMuted hover:bg-panelBg hover:text-textPrimary'
                      }`}
                      aria-label={sent ? `Reminded ${inv.company}` : `Remind ${inv.company}`}
                      title={sent ? 'Reminder sent' : 'Send payment reminder'}
                    >
                      {sent ? <Check className="size-3.5" /> : <Mail className="size-3.5" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </Card>
        );

      case 'list-activity':
        return (
          <Card className={`h-full overflow-hidden ${dashId === 'renewals' ? '' : ''}`}>
            <CardHeader title="Recent activity" right={<CardLink label="Inbox" />} />
            <div className="divide-y divide-border border-t border-border">
              {INBOX.slice(0, 6).map((it, i) => (
                <div
                  key={i}
                  onClick={() => go('/inbox')}
                  className="flex h-[72.5px] cursor-pointer items-start gap-2.5 px-4 pt-4 hover:bg-panelBg/50"
                >
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-series1" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-label text-textPrimary">{it.title}</span>
                      <span className="shrink-0 text-caption text-textMuted">{it.time}</span>
                    </div>
                    <div className="truncate text-caption text-textMuted">{it.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        );

      case 'list-open-leads': {
        const topLeads = [...LEADS].sort((a, b) => b.value - a.value).slice(0, 8);
        const stageTone = (s: string) =>
          s === 'Negotiation' ? 'green' : s === 'Proposal' ? 'violet' : s === 'Qualified' ? 'blue' : 'grey';
        return (
          <Card className="overflow-hidden">
            <CardHeader title="Top open leads" right={<CardLink label="Leads" />} />
            <div className="divide-y divide-border border-t border-border">
              {topLeads.map(l => (
                <div
                  key={l.company}
                  onClick={() => go('/leads')}
                  className="flex h-14 cursor-pointer items-center gap-3 px-4 hover:bg-panelBg/50"
                >
                  <CompanyMark name={l.company} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-label font-medium text-textPrimary">{l.company}</span>
                      {l.upsell && <Pill tone="amber">Upsell</Pill>}
                    </div>
                    <div className="truncate text-caption text-textMuted">
                      {l.contact} · {l.role} · Close {l.close}
                    </div>
                  </div>
                  <Pill tone={stageTone(l.stage)} dot>{l.stage}</Pill>
                  <div className="w-24 text-right">
                    <div className="text-label font-medium tabular-nums text-textPrimary">{money(l.value)}</div>
                    <div className="text-micro tabular-nums text-textMuted">{l.prob}% prob</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        );
      }

      case 'list-urgent-tickets': {
        const urgent = TICKETS.slice(0, 7);
        return (
          <Card className="h-full overflow-hidden">
            <CardHeader title="Urgent & late tickets" right={<CardLink label="Helpdesk" />} />
            <div className="divide-y divide-border border-t border-border">
              {urgent.map(tk => (
                <div
                  key={tk.code}
                  onClick={() => go('/helpdesk')}
                  className="flex h-[66px] cursor-pointer items-center gap-2.5 px-4 hover:bg-panelBg/50"
                >
                  <CompanyMark name={tk.customer} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-label text-textPrimary">
                      <span className="mr-1.5 font-mono text-caption text-textMuted">{tk.code}</span>
                      {tk.subject}
                    </div>
                    <div className="truncate text-caption text-textMuted">
                      {tk.customer} · {tk.requester}
                    </div>
                  </div>
                  <Pill tone={tk.targetTone === 'red' ? 'red' : tk.targetTone === 'orange' ? 'amber' : 'grey'} dot>
                    {tk.target}
                  </Pill>
                </div>
              ))}
            </div>
          </Card>
        );
      }

      case 'list-key-relationships':
        return (
          <Card className="h-full overflow-hidden">
            <CardHeader title="Key relationships" right={<CardLink label="Network" />} />
            <div className="divide-y divide-border border-t border-border">
              {NETWORK.slice(0, 7).map((p, idx) => (
                <div
                  key={`${p.name}-${p.company}-${idx}`}
                  onClick={() => go('/network')}
                  className="flex h-[68px] cursor-pointer items-center gap-3 px-4 hover:bg-panelBg/50"
                >
                  <PersonAvatar name={p.name} size={28} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-label font-medium text-textPrimary">{p.name}</span>
                      <span className="truncate text-caption text-textMuted">· {p.role}</span>
                    </div>
                    <div className="truncate text-caption text-textMuted">{p.company} · {p.why}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <Pill tone="green" dot>{p.strength}</Pill>
                    <div className="mt-1 text-micro text-textMuted">{p.last}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        );

      case 'list-up-next-meetings':
        return (
          <Card className="h-full overflow-hidden">
            <CardHeader title="Up next meetings" right={<CardLink label="Meetings" />} />
            <div className="divide-y divide-border border-t border-border">
              {UP_NEXT.map(m => (
                <div
                  key={m.title}
                  onClick={() => go('/meetings')}
                  className="flex h-[76px] cursor-pointer items-center gap-3 px-4 hover:bg-panelBg/50"
                >
                  <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: m.color }} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-label font-medium text-textPrimary">{m.title}</div>
                    <div className="mt-0.5 truncate text-caption text-textMuted">
                      {m.when} · {m.company}
                    </div>
                  </div>
                  <Petal agent={m.agent} size={16} />
                </div>
              ))}
            </div>
          </Card>
        );
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        icon={<Monitor className="size-4 text-textMuted" strokeWidth={1.8} />}
        title={<span className="font-medium">Dashboard</span>}
      />

      {/* Custom Dashboard Tab Strip (supports Popover + inline rename without overflow clipping) */}
      <div className="flex h-tabbar shrink-0 items-center gap-1 border-b border-border px-2">
        <div className="flex min-w-0 items-center gap-1">
          {dashboards.map(d => {
            const isActive = d.id === activeDash.id;
            const isRenaming = renamingId === d.id;

            if (isRenaming) {
              return (
                <div
                  key={d.id}
                  className="flex h-control items-center gap-1.5 rounded-md border border-textPrimary bg-panelBg px-2 text-label"
                >
                  <LayoutGrid className="size-3.5 shrink-0 text-textMuted" />
                  <input
                    ref={renameInputRef}
                    value={renameDraft}
                    onChange={e => setRenameDraft(e.target.value)}
                    onBlur={commitRename}
                    onKeyDown={e => {
                      if (e.key === 'Enter') commitRename();
                      if (e.key === 'Escape') setRenamingId(null);
                    }}
                    aria-label="Dashboard name"
                    className="w-[140px] bg-transparent text-label font-medium text-textPrimary outline-none"
                  />
                </div>
              );
            }

            if (isActive) {
              return (
                <div
                  key={d.id}
                  className="flex h-control shrink-0 items-center rounded-md border border-border bg-panelBg text-label font-medium text-textPrimary"
                >
                  <button
                    type="button"
                    onClick={() => setActiveId(d.id)}
                    className="flex h-full items-center gap-1.5 pl-2.5 pr-1 whitespace-nowrap"
                  >
                    <LayoutGrid className="size-3.5 text-textMuted" />
                    {d.name}
                  </button>
                  <Popover
                    align="left"
                    panelClassName="w-[196px] p-1"
                    trigger={({ toggle }) => (
                      <button
                        type="button"
                        onClick={toggle}
                        aria-label={`${d.name} options`}
                        className="flex h-full items-center rounded-r-md px-1.5 text-textMuted hover:bg-black/5 hover:text-textPrimary dark:hover:bg-white/10"
                      >
                        <ChevronDown className="size-3.5" />
                      </button>
                    )}
                  >
                    {close => (
                      <div className="text-left font-normal">
                        <button
                          type="button"
                          onClick={() => {
                            close();
                            setRenameDraft(d.name);
                            setRenamingId(d.id);
                          }}
                          className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-label text-textPrimary hover:bg-panelBg"
                        >
                          <PenLine className="size-3.5 text-textMuted" /> Rename dashboard
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            close();
                            handleDuplicateDashboard(d);
                          }}
                          className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-label text-textPrimary hover:bg-panelBg"
                        >
                          <Copy className="size-3.5 text-textMuted" /> Duplicate dashboard
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            close();
                            handleResetDashboard(d);
                          }}
                          className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-label text-textPrimary hover:bg-panelBg"
                        >
                          <RotateCcw className="size-3.5 text-textMuted" /> Reset cards
                        </button>
                        {!d.builtIn && (
                          <>
                            <div className="my-1 h-px bg-border" />
                            <button
                              type="button"
                              onClick={() => {
                                close();
                                handleDeleteDashboard(d);
                              }}
                              className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-label text-destructive hover:bg-[#fef3f2] dark:hover:bg-red-500/15"
                            >
                              <Trash2 className="size-3.5" /> Delete dashboard
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </Popover>
                </div>
              );
            }

            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setActiveId(d.id);
                  setEditMode(false);
                }}
                className="flex h-control shrink-0 items-center gap-1.5 rounded-md border border-transparent px-2.5 text-label text-textSecondary whitespace-nowrap transition-colors duration-200 hover:text-textPrimary"
              >
                <LayoutGrid className="size-3.5 text-textMuted" />
                {d.name}
              </button>
            );
          })}
        </div>

        <span className="mx-1.5 h-4 w-px shrink-0 bg-border" />
        <GhostBtn onClick={handleAddDashboard}>
          <Plus className="size-4" /> Add Dashboard
        </GhostBtn>
        <div className="flex-1" />
        <div className="flex shrink-0 items-center gap-1.5 pl-2">
          {editMode ? (
            <PrimaryBtn onClick={() => setEditMode(false)}>
              <Check className="size-3.5" /> Done
            </PrimaryBtn>
          ) : (
            <BorderBtn onClick={() => setEditMode(true)}>
              <PenLine className="size-3.5" /> Edit Cards
            </BorderBtn>
          )}
          <PrimaryBtn onClick={() => setAddCardOpen(true)}>
            <Plus className="size-3.5" /> Add Card
          </PrimaryBtn>
        </div>
      </div>

      {/* Main Canvas */}
      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-6">
        {editMode && (
          <div
            className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-border bg-panelBg/80 px-4 py-2.5 text-label text-textPrimary"
            style={{ animation: 'fade-in-up .2s cubic-bezier(.16,1,.3,1) both' }}
          >
            <div className="flex items-center gap-2">
              <GripVertical className="size-4 shrink-0 text-textMuted" />
              <span>Drag a card by its handle to move it, or click a card’s actions to reorder or hide it.</span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => handleResetDashboard(activeDash)}
                className="text-caption text-textMuted hover:text-textPrimary"
              >
                Reset defaults
              </button>
              <button
                type="button"
                onClick={() => setEditMode(false)}
                className="inline-flex h-7 items-center gap-1 rounded-md bg-brand px-2.5 text-caption font-medium text-brandFg hover:opacity-90"
              >
                <Check className="size-3" /> Done
              </button>
            </div>
          </div>
        )}

        {activeDash.cards.length === 0 ? (
          <EmptyDashboardState name={activeDash.name} onAddCard={() => setAddCardOpen(true)} />
        ) : (
          <div
            key={activeDash.id}
            className="grid grid-cols-12 gap-4 pb-2"
            style={{ animation: 'fade-in .28s cubic-bezier(.16,1,.3,1) both' }}
          >
            {activeDash.cards.map((cardId, idx) => {
              const def = CARD_MAP[cardId];
              if (!def) return null;
              // On Renewals tab, let Recent activity span full width cleanly
              const spanClass =
                activeDash.id === 'renewals' && cardId === 'list-activity'
                  ? 'col-span-12'
                  : def.colSpan;

              return (
                <div
                  key={`${cardId}-${idx}`}
                  draggable={editMode}
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={e => {
                    if (editMode) e.preventDefault();
                  }}
                  onDrop={() => {
                    if (editMode && dragIdx !== null && dragIdx !== idx) {
                      moveCard(dragIdx, idx);
                    }
                    setDragIdx(null);
                  }}
                  onDragEnd={() => setDragIdx(null)}
                  className={`relative ${spanClass} ${
                    editMode ? 'rounded-panel ring-1 ring-border transition-shadow hover:ring-textPrimary/40' : ''
                  } ${dragIdx === idx ? 'opacity-50' : ''}`}
                >
                  {editMode && (
                    <div className="absolute right-2.5 top-2.5 z-20 flex items-center gap-0.5 rounded-lg border border-border bg-appBg/95 p-0.5 shadow-sm backdrop-blur-xs">
                      <span
                        className="flex size-6 cursor-grab items-center justify-center rounded text-textMuted hover:bg-panelBg hover:text-textPrimary"
                        title="Drag to reorder"
                      >
                        <GripVertical className="size-3.5" />
                      </span>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveCard(idx, idx - 1)}
                        aria-label={`Move ${def.title} earlier`}
                        className="flex size-6 items-center justify-center rounded text-textMuted hover:bg-panelBg hover:text-textPrimary disabled:opacity-30"
                      >
                        <ChevronUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === activeDash.cards.length - 1}
                        onClick={() => moveCard(idx, idx + 1)}
                        aria-label={`Move ${def.title} later`}
                        className="flex size-6 items-center justify-center rounded text-textMuted hover:bg-panelBg hover:text-textPrimary disabled:opacity-30"
                      >
                        <ChevronDown className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          removeCardAt(idx);
                          ui.toast(`Removed "${def.title}"`);
                        }}
                        aria-label={`Remove ${def.title}`}
                        className="flex size-6 items-center justify-center rounded text-textMuted hover:bg-[#fef3f2] hover:text-destructive dark:hover:bg-red-500/15"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  )}
                  {renderCard(cardId, activeDash.id)}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Card SlideDrawer */}
      <AddCardDrawer
        open={addCardOpen}
        onClose={() => setAddCardOpen(false)}
        dashboardName={activeDash.name}
        existingCards={activeDash.cards}
        onAdd={cardId => {
          const def = CARD_MAP[cardId];
          updateActiveCards(cards => [...cards, cardId]);
          if (def) ui.toast(`Added "${def.title}" to ${activeDash.name}`);
        }}
      />
    </div>
  );
}
