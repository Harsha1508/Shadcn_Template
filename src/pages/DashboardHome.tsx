import React, { useState } from 'react';
import { ArrowRight, ChevronDown, LayoutGrid, Mail, Monitor, PenLine, Plus } from 'lucide-react';
import { BorderBtn, GhostBtn, PageHeader, PrimaryBtn, Segmented, TabStrip } from '../components/Chrome';
import { CompanyMark, Pill, Sparkline } from '../components/primitives';
import { HOME_COLLECTED, HOME_INVOICED, HOME_MONTHS, HOME_PAYMENTS, HOME_PLAN, HOME_PLAN_MONTHS, INBOX, RENEWALS, money } from '../data';

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-panel border border-border bg-appBg ${className}`}>{children}</div>;
}
function CardHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <div className="flex h-12 items-center justify-between px-4">
      <div className="text-label font-medium text-textPrimary">{title}</div>
      {right}
    </div>
  );
}
function CardLink({ label }: { label: string }) {
  return (
    <button className="inline-flex items-center gap-1 text-caption text-textMuted hover:text-textPrimary">
      {label} <ArrowRight className="size-3.5" />
    </button>
  );
}

const KPI = [
  { label: 'Annual recurring revenue', value: '$3,215,520', sub: '51 live contracts', spark: [22, 24, 23, 27, 30, 34, 33, 38, 44] },
  { label: 'Collected this month', value: '$14,540', sub: '$309,771 in Sep', spark: [22, 18, 38, 35, 34, 35, 33, 20, 22, 35, 35, 16] },
  { label: 'Customers', value: '51', sub: 'with a live contract', spark: [20, 24, 26, 30, 34, 40] },
  { label: 'Owed to you', value: '$186,250', sub: <><span className="text-destructive">{money(81120)}</span> overdue</>, spark: undefined },
];

function LineChart() {
  const [range, setRange] = useState(2);
  const months = range === 2 ? HOME_MONTHS : range === 1 ? HOME_MONTHS.slice(6) : HOME_MONTHS.slice(9);
  const collected = range === 2 ? HOME_COLLECTED : range === 1 ? HOME_COLLECTED.slice(6) : HOME_COLLECTED.slice(9);
  const invoiced = range === 2 ? HOME_INVOICED : range === 1 ? HOME_INVOICED.slice(6) : HOME_INVOICED.slice(9);
  const W = 720, H = 208, max = 500000;
  const X = (i: number) => 44 + (i / (months.length - 1)) * (W - 64);
  const Y = (v: number) => H - 26 - (v / max) * (H - 52);
  const path = (arr: number[]) => arr.map((v, i) => `${i === 0 ? 'M' : 'L'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  return (
    <Card className="col-span-8">
      <CardHeader title="Collected vs invoiced" right={
        <div className="flex items-center gap-3">
          <Segmented small options={['3M', '6M', '12M']} active={range} onChange={setRange} />
          <CardLink label="Transactions" />
        </div>
      } />
      <div className="flex items-center gap-4 px-4 pb-1">
        <span className="flex items-center gap-1.5 text-caption text-textSecondary"><span className="h-0.5 w-3 rounded bg-series1" /> Collected</span>
        <span className="flex items-center gap-1.5 text-caption text-textSecondary"><span className="h-0.5 w-3 rounded bg-series2" /> Invoiced</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full px-2" style={{ height: 230 }}>
        {[0, 250000, 500000].map(v => (
          <g key={v}>
            <line x1="44" x2={W - 20} y1={Y(v)} y2={Y(v)} stroke="currentColor" className="text-border" strokeWidth="1" opacity={v === 0 ? 1 : .7} />
            <text x="38" y={Y(v) + 3} textAnchor="end" fontSize="10" fill="currentColor" className="fill-textMuted">{v === 0 ? '$0' : `$${v / 1000}K`}</text>
          </g>
        ))}
        {[invoiced, collected].map((arr, k) => (
          <path key={k} d={path(arr)} fill="none" stroke={k === 0 ? 'var(--series-2)' : 'var(--series-1)'} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"
            pathLength={1} style={{ strokeDasharray: 1, animation: 'chart-draw 1.1s cubic-bezier(.16,1,.3,1) both' }} />
        ))}
        {months.map((m, i) => (
          <text key={m + i} x={X(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="currentColor" className="fill-textMuted">{m}</text>
        ))}
      </svg>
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

function StackedPlanChart() {
  const plans = ['Starter', 'Growth', 'Scale', 'Enterprise'] as const;
  const colors: Record<string, string> = { Starter: '#f79009', Growth: '#eb6834', Scale: '#1baf7a', Enterprise: '#175cd3' };
  return (
    <Card className="col-span-8">
      <CardHeader title="Collected by plan" right={
        <div className="flex items-center gap-3">
          <Segmented small options={['3M', '6M', '12M']} active={2} onChange={() => {}} />
          <CardLink label="Transactions" />
        </div>
      } />
      <div className="flex flex-wrap items-center gap-4 px-4 pb-1">
        {plans.map(p => (
          <span key={p} className="flex items-center gap-1.5 text-caption text-textSecondary">
            <span className="size-2 rounded-[2px]" style={{ background: colors[p] }} /> {p}
          </span>
        ))}
      </div>
      <div className="flex h-[190px] items-end gap-10 px-10 pb-2 pt-4">
        {HOME_PLAN_MONTHS.map((m, i) => {
          const total = plans.reduce((a, p) => a + HOME_PLAN[p][i], 0);
          return (
            <div key={m} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex w-9 flex-col-reverse overflow-hidden rounded-t-[4px]" style={{ height: 130 }}>
                {plans.map(p => {
                  const v = HOME_PLAN[p][i];
                  if (!v || !total) return null;
                  return <div key={p} style={{ height: `${(v / 350000) * 130}px`, background: colors[p] }} title={`${p}: ${money(v)}`} />;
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
    <Card className="col-span-4">
      <CardHeader title="Collected per month" right={<CardLink label="Transactions" />} />
      <div className="flex items-center gap-4 px-4 pb-1">
        <span className="flex items-center gap-1.5 text-caption text-textSecondary"><span className="h-0.5 w-3 rounded bg-series1" /> Collected</span>
      </div>
      <div className="flex h-[190px] items-end gap-1.5 px-4 pb-2 pt-4">
        {labels.map((m, i) => (
          <div key={m + i} className="flex flex-1 flex-col items-center gap-2">
            <div className="flex w-full items-end" style={{ height: 130 }}>
              <div className="w-full rounded-t-[3px] bg-series1" style={{ height: `${(HOME_COLLECTED[i] / 350000) * 130}px`, animation: `nw-grow .7s ${i * 40}ms cubic-bezier(.16,1,.3,1) both`, transformOrigin: 'bottom', transform: `scaleY(1)` }} title={`${m}: ${money(HOME_COLLECTED[i])} · ${HOME_PAYMENTS[i]} payments`} />
            </div>
            <div className="text-micro text-textMuted">{i % 2 === 1 || i === labels.length - 1 ? m : ''}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}

const AGE = [
  { label: 'Current', value: 105130, color: 'var(--age-5)' },
  { label: '1–30 days', value: 12850, color: 'var(--age-4)' },
  { label: '31–60 days', value: 50080, color: 'var(--age-3)' },
  { label: '61–90 days', value: 5550, color: 'var(--age-2)' },
  { label: '90+ days', value: 12640, color: 'var(--age-1)' },
];

export function DashboardHomePage() {
  const [tab, setTab] = useState(0);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader icon={<Monitor className="size-4 text-textMuted" strokeWidth={1.8} />} title={<span className="font-medium">Dashboard</span>} />
      <TabStrip
        tabs={['Overview', 'Revenue', 'Renewals', 'Pipeline', 'Support', 'Relationships'].map((label, i) => ({
          label,
          icon: <LayoutGrid className="size-3.5" />,
          trailing: i === tab ? <ChevronDown className="size-3.5 text-textMuted" /> : undefined,
        }))}
        active={tab} onTab={setTab}
        after={<>
          <span className="mx-1.5 h-4 w-px shrink-0 bg-border" />
          <GhostBtn><Plus className="size-4" /> Add Dashboard</GhostBtn>
        </>}
        right={<>
          <BorderBtn><PenLine className="size-3.5" /> Edit Cards</BorderBtn>
          <PrimaryBtn><Plus className="size-3.5" /> Add Card</PrimaryBtn>
        </>}
      />
      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto p-6">
        <div className="flex flex-col gap-4" style={{ animation: 'fade-in .28s cubic-bezier(.16,1,.3,1) both' }}>
          {/* KPI row */}
          <div className="grid grid-cols-4 gap-4">
            {KPI.map(k => (
              <Card key={k.label} className="flex items-center justify-between gap-3 px-4 py-[26px]">
                <div className="min-w-0">
                  <div className="truncate text-label text-textMuted">{k.label}</div>
                  <div className="mt-2 truncate text-[25px] font-normal leading-7 text-textPrimary">{k.value}</div>
                  <div className="mt-3 truncate text-caption text-textMuted">{k.sub}</div>
                </div>
                {k.spark && <Sparkline points={k.spark} width={70} />}
              </Card>
            ))}
          </div>

          {/* Charts row 1 */}
          <div className="grid grid-cols-12 gap-4">
            <LineChart />
            <Card className="col-span-4 flex flex-col">
              <CardHeader title="Contracts by status" right={<CardLink label="Contracts" />} />
              <div className="flex flex-1 items-center gap-5 px-4 pb-4">
                <Donut segments={CONTRACT_STATUS.map(s => ({ value: s.n, color: s.color }))} centerTop="65" centerBottom="Contracts" />
                <div className="min-w-0 flex-1">
                  {CONTRACT_STATUS.map(s => (
                    <div key={s.label} className="flex h-[33px] items-center gap-2 text-label">
                      <span className="size-2 shrink-0 rounded-[2px]" style={{ background: s.color }} />
                      <span className="min-w-0 flex-1 truncate text-textSecondary">{s.label === 'Awaiting signature' ? 'Awaiting sign…' : s.label}</span>
                      <span className="tabular-nums text-textPrimary">{s.n}</span>
                      <span className="w-8 text-right tabular-nums text-textMuted">{s.pct}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          {/* Funnel + source */}
          <div className="grid grid-cols-12 gap-4">
            <Card className="col-span-6">
              <CardHeader title="Pipeline funnel" right={<CardLink label="Leads" />} />
              <div className="px-4 pb-7 pt-9">
                {FUNNEL.map((f, i) => (
                  <div key={f.stage} className="flex h-9 items-center">
                    <span className="w-[124px] shrink-0 truncate text-label text-textSecondary">{f.stage}</span>
                    <div className="h-5 shrink-0 origin-left rounded-r-[4px] bg-series1" style={{ width: `${(f.n / 88) * 53}%`, animation: `nw-grow .8s ${i * 90}ms cubic-bezier(.16,1,.3,1) both` }} />
                    <span className="ml-2 text-label tabular-nums text-textPrimary">{f.n}</span>
                    <span className="ml-auto shrink-0 pl-2 text-caption text-textMuted">{f.carry}</span>
                  </div>
                ))}
              </div>
            </Card>
            <Card className="col-span-6 flex flex-col">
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
          </div>

          {/* Plan + monthly */}
          <div className="grid grid-cols-12 gap-4">
            <StackedPlanChart />
            <MonthlyBars />
          </div>

          {/* Receivables */}
          <Card className="px-4 py-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-label text-textMuted">Receivables by age</span>
              <span className="text-label font-medium text-textPrimary">$186,250</span>
            </div>
            <div className="flex h-3 gap-0.5 overflow-hidden rounded-[4px]">
              {AGE.map(a => <div key={a.label} style={{ width: `${(a.value / 186250) * 100}%`, background: a.color }} />)}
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

          {/* Lists row */}
          <div className="grid grid-cols-3 gap-4 pb-2">
            <Card className="overflow-hidden">
              <CardHeader title="Renewals coming up" right={<CardLink label="Contracts" />} />
              <div className="divide-y divide-border border-t border-border">
                {RENEWALS.slice(0, 6).map(r => (
                  <div key={r[0]} className="flex h-[72.5px] items-center gap-2.5 px-4">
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
            <Card className="overflow-hidden">
              <CardHeader title="Overdue invoices" right={<CardLink label="Invoices" />} />
              <div className="divide-y divide-border border-t border-border">
                {[
                  ['Summit Software Systems', 'INV-00006 · $420 · 118 days late'],
                  ['InnovaTech Corp', 'INV-00056 · $100 · 118 days late'],
                  ['EchoWare Solutions', 'INV-00084 · $7,840 · 118 days late'],
                  ['Atomium Software', 'INV-00176 · $4,280 · 118 days late'],
                  ['Quantum Innovations', 'INV-00008 · $2,130 · 88 days late'],
                  ['Apex Dynamics', 'INV-00016 · $3,420 · 88 days late'],
                ].map(([c, s]) => (
                  <div key={s} className="flex h-[72.5px] items-center gap-2.5 px-4">
                    <CompanyMark name={c} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-label text-textPrimary">{c}</div>
                      <div className="truncate text-caption text-textMuted">{s.replace(/(\d+ days late)$/, '')}<span className="text-destructive">{s.match(/(\d+ days late)$/)?.[0]}</span></div>
                    </div>
                    <button className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border text-textMuted hover:bg-panelBg hover:text-textPrimary" aria-label="Remind"><Mail className="size-3.5" /></button>
                  </div>
                ))}
              </div>
            </Card>
            <Card className="overflow-hidden">
              <CardHeader title="Recent activity" right={<CardLink label="Inbox" />} />
              <div className="divide-y divide-border border-t border-border">
                {INBOX.slice(0, 6).map((it, i) => (
                  <div key={i} className="flex h-[72.5px] items-start gap-2.5 px-4 pt-4">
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
          </div>
        </div>
      </div>
    </div>
  );
}
