import React from 'react';
import { ArrowRight, BadgeCheck, CalendarDays, ChevronDown, CircleHelp, Search, SquareKanban, Table2, X } from 'lucide-react';
import { HeaderAvatarStack, Petal, Sparkline } from './primitives';

/* ---------- Promo banner ---------- */
export function PromoBanner({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <div className="group/banner shrink-0" style={{
      display: 'grid', gridTemplateRows: open ? '1fr' : '0fr', opacity: open ? 1 : 0,
      transition: 'grid-template-rows .3s cubic-bezier(.16,1,.3,1), opacity .3s cubic-bezier(.16,1,.3,1)',
    }}>
      <div className="min-h-0 overflow-hidden">
        <div className="promo-banner relative flex h-9 items-center justify-center px-12 text-white">
          <a href="https://accordee.app/pricing?utm_source=demo&utm_medium=banner" target="_blank" rel="noreferrer"
            className="group/promo absolute inset-0 flex items-center justify-center gap-2 px-12 text-label leading-5">
            <BadgeCheck className="size-4 shrink-0" strokeWidth={2} />
            <span className="min-w-0 truncate">
              <span className="hidden sm:inline">You’re exploring the Accordee codebase, running on sample data. </span>
              <span className="shrink-0 font-medium bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-[position:0_100%] bg-no-repeat transition-[background-size] duration-500 group-hover/promo:bg-[length:100%_1px]">Get the code</span>
            </span>
            <ArrowRight className="size-4 shrink-0 transition-transform duration-500 group-hover/promo:translate-x-0.5" />
          </a>
          <button onClick={onClose} aria-label="Dismiss banner"
            className="absolute right-3 z-10 flex size-6 items-center justify-center rounded-md bg-white/15 text-white hover:bg-white/25">
            <X className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Buttons ---------- */
export function GhostBtn({ children, className = '', onClick, title }: { children: React.ReactNode; className?: string; onClick?: () => void; title?: string }) {
  return (
    <button onClick={onClick} title={title}
      className={`inline-flex h-control items-center gap-1.5 rounded-md px-2 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary whitespace-nowrap ${className}`}>
      {children}
    </button>
  );
}
export function BorderBtn({ children, className = '', onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) {
  return (
    <button onClick={onClick}
      className={`inline-flex h-control items-center gap-1.5 rounded-md border border-border bg-appBg px-2.5 text-label text-textPrimary hover:bg-panelBg whitespace-nowrap ${className}`}>
      {children}
    </button>
  );
}
export function PrimaryBtn({ children, className = '', onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) {
  return (
    <button onClick={onClick}
      className={`inline-flex h-control items-center gap-1.5 rounded-md bg-brand px-3 text-label font-medium text-brandFg hover:opacity-90 whitespace-nowrap ${className}`}>
      {children}
    </button>
  );
}
export function QuickChatBtn() {
  return (
    <div className="flex h-control items-center rounded-md border border-border bg-appBg text-label text-textPrimary overflow-hidden">
      <button className="flex h-full items-center gap-1.5 pl-2 pr-1 hover:bg-panelBg">
        <Petal agent="rune" size={14} /> Quick Chat
      </button>
      <span className="h-4 w-px bg-border" />
      <button className="flex h-full items-center px-1.5 hover:bg-panelBg" aria-label="Quick Chat options">
        <ChevronDown className="size-3.5 text-textMuted" />
      </button>
    </div>
  );
}
export function HeaderSearch({ placeholder, value, onChange }: { placeholder: string; value?: string; onChange?: (v: string) => void }) {
  return (
    <label className="mx-auto flex h-control w-full max-w-[416px] items-center gap-2 rounded-md border border-border bg-appBg px-2 text-textMuted focus-within:border-textMuted/50">
      <Search className="size-4 shrink-0" />
      <input value={value} onChange={e => onChange?.(e.target.value)} placeholder={placeholder}
        className="w-full bg-transparent text-label text-textPrimary outline-none placeholder:text-textMuted" />
      <span className="flex shrink-0 items-center gap-0.5">
        <span className="box-border flex size-4 items-center justify-center rounded-[4px] bg-kbdBg text-micro font-medium leading-4">⌘</span>
        <span className="box-border flex size-4 items-center justify-center rounded-[4px] bg-kbdBg text-micro font-medium leading-4">F</span>
      </span>
    </label>
  );
}

/* ---------- Page header (44px toolbar) ---------- */
export function PageHeader({ icon, title, searchPlaceholder, searchValue, onSearch, right, center }: {
  icon?: React.ReactNode; title?: React.ReactNode; searchPlaceholder?: string; searchValue?: string; onSearch?: (v: string) => void;
  right?: React.ReactNode; center?: React.ReactNode;
}) {
  return (
    <header className="relative flex h-toolbar shrink-0 items-center gap-2 border-b border-border px-4">
      {icon}
      {title && <div className="flex items-center gap-2 text-label text-textPrimary shrink-0">{title}</div>}
      {center ?? (searchPlaceholder ? (
        <>
          <div className="absolute left-1/2 flex w-[min(416px,34%)] -translate-x-1/2"><HeaderSearch placeholder={searchPlaceholder} value={searchValue} onChange={onSearch} /></div>
          <div className="flex-1" />
        </>
      ) : <div className="flex-1" />)}
      <div className="flex shrink-0 items-center gap-3">
        {right ?? (<>
          <QuickChatBtn />
          <span className="h-5 w-px bg-border" />
          <HeaderAvatarStack />
          <button className="text-textMuted hover:text-textPrimary" aria-label="Help"><CircleHelp className="size-4" /></button>
        </>)}
      </div>
    </header>
  );
}

/* ---------- Tab strip (48px) ---------- */
export interface TabDef { sep?: boolean; label: React.ReactNode; count?: number | string; dot?: string; tone?: 'red' | 'muted'; icon?: React.ReactNode; trailing?: React.ReactNode }
export function TabStrip({ tabs, active, onTab, right, left, after }: {
  tabs: TabDef[]; active: number; onTab: (i: number) => void; right?: React.ReactNode; left?: React.ReactNode; after?: React.ReactNode;
}) {
  return (
    <div className="flex h-tabbar shrink-0 items-center gap-1 overflow-x-auto no-scrollbar border-b border-border px-2">
      {left}
      {tabs.map((t, i) => (
        <React.Fragment key={i}>
        {t.sep && <span className="mx-1 h-4 w-px shrink-0 bg-border" />}
        <button onClick={() => onTab(i)}
          className={`flex h-control shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-label whitespace-nowrap transition-colors duration-200 ${i === active ? 'border-border bg-panelBg font-medium text-textPrimary' : 'border-transparent text-textSecondary hover:text-textPrimary'}`}>
          {t.dot && <span className="size-1.5 rounded-full" style={{ background: t.dot }} />}
          {t.icon && <span className="text-textMuted">{t.icon}</span>}
          {t.label}
          {t.count !== undefined && (
            <span className={`text-tiny ${t.tone === 'red' ? 'text-destructive' : 'text-textMuted'}`}>{t.count}</span>
          )}
          {t.trailing}
        </button>
        </React.Fragment>
      ))}
      {after}
      <div className="flex-1" />
      <div className="flex shrink-0 items-center gap-1 pl-2">{right}</div>
    </div>
  );
}

/* ---------- Stats row ---------- */
export interface StatDef { label: string; value: React.ReactNode; sub?: React.ReactNode; valueTone?: 'red' | 'orange' | 'green'; spark?: number[] }
export function StatsRow({ stats }: { stats: StatDef[] }) {
  return (
    <div className="grid shrink-0 grid-cols-4 divide-x divide-border border-b border-border">
      {stats.map((s, i) => (
        <div key={i} className="flex items-start justify-between gap-3 px-5 py-3 min-w-0">
          <div className="min-w-0">
            <div className="truncate text-caption text-textMuted">{s.label}</div>
            <div className={`mt-0.5 truncate text-heading font-normal leading-6 ${s.valueTone === 'red' ? 'text-destructive' : s.valueTone === 'orange' ? 'text-[#dc6803]' : s.valueTone === 'green' ? 'text-[#067647]' : 'text-textPrimary'}`}>{s.value}</div>
            {s.sub && <div className="mt-0.5 truncate text-caption text-textMuted">{s.sub}</div>}
          </div>
          {s.spark && <div className="pt-3"><Sparkline points={s.spark} /></div>}
        </div>
      ))}
    </div>
  );
}

/* ---------- Segmented control ---------- */
export function Segmented({ options, active, onChange, small }: { options: string[]; active: number; onChange: (i: number) => void; small?: boolean }) {
  return (
    <div className="flex items-center rounded-md border border-border bg-appBg p-0.5">
      {options.map((o, i) => (
        <button key={i} onClick={() => onChange(i)}
          className={`${small ? 'h-5 px-1.5 text-tiny' : 'h-control px-2.5 text-label'} rounded-[5px] whitespace-nowrap ${i === active ? 'bg-panelBg font-medium text-textPrimary shadow-[0_1px_2px_#0000000f]' : 'text-textSecondary hover:text-textPrimary'}`}>
          {o}
        </button>
      ))}
    </div>
  );
}

export function ViewToggles({ mode, onMode, options }: { mode: number; onMode: (i: number) => void; options?: React.ReactNode[] }) {
  const icons = options ?? [<Table2 key="t" className="size-3.5" />, <SquareKanban key="k" className="size-3.5" />, <CalendarDays key="c" className="size-3.5" />];
  return (
    <div className="flex items-center rounded-md border border-border bg-appBg p-0.5">
      {icons.map((ic, i) => (
        <button key={i} onClick={() => onMode(i)} aria-label={`View ${i + 1}`}
          className={`flex size-6 items-center justify-center rounded-[5px] ${i === mode ? 'bg-panelBg text-textPrimary shadow-[0_1px_2px_#0000000f]' : 'text-textMuted hover:text-textPrimary'}`}>
          {ic}
        </button>
      ))}
    </div>
  );
}

/* ---------- CRM table shell ---------- */
export interface ColDef { label: React.ReactNode; width?: number; sort?: boolean | 'asc' | 'desc'; align?: 'left' | 'right' | 'center' }
const SelectableCtx = React.createContext(true);

export function CrmTable({ cols, children, footer = true, minWidth, selectable = true }: {
  cols: ColDef[]; children: React.ReactNode; footer?: boolean; minWidth?: number; selectable?: boolean;
}) {
  const total = minWidth ?? cols.reduce((a, c) => a + (c.width ?? 160), 0) + (selectable ? 84 : 44);
  const span = cols.length + (selectable ? 3 : 2);
  const numLeft = selectable ? 'left-10' : 'left-0';
  const firstLeft = selectable ? 'left-[84px]' : 'left-[44px]';
  const foot = 'sticky bottom-0 h-11 border-r border-border bg-appBg align-middle shadow-[inset_0_1px_0_var(--color-border)]';
  return (
    <SelectableCtx.Provider value={selectable}>
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="nice-scroll min-h-0 flex-1 overflow-auto">
          <table className="border-collapse text-textPrimary" style={{ tableLayout: 'fixed', width: '100%', minWidth: total, height: footer ? '100%' : undefined }}>
            {/* Fixed widths keep the sticky offsets true; the last, unsized column absorbs any spare width. */}
            <colgroup>
              {selectable && <col style={{ width: 40 }} />}
              <col style={{ width: 44 }} />
              {cols.map((c, i) => <col key={i} style={{ width: c.width ?? 160 }} />)}
              <col />
            </colgroup>
            <thead className="sticky top-0 z-20">
              <tr className="bg-appBg">
                {selectable && (
                  <th className="sticky left-0 z-10 h-10 w-10 border-b border-r border-border bg-appBg px-3 text-left">
                    <input type="checkbox" className="crm-check" aria-label="Select all" />
                  </th>
                )}
                <th className={`sticky ${numLeft} z-10 h-10 w-11 border-b border-r border-border bg-appBg text-center align-middle text-label font-light text-textMuted tabular-nums`} aria-label="Row number" />
                {cols.map((c, i) => (
                  <th key={i}
                    className={`h-10 border-b border-r border-border bg-appBg px-3 text-caption font-normal text-textMuted whitespace-nowrap ${i === 0 ? `sticky ${firstLeft} z-10 shadow-[12px_0_12px_-12px_#00000026]` : ''} ${c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left'}`}>
                    <span className="inline-flex items-center gap-1.5">{c.label}{c.sort && <span className="text-textSubtle">{c.sort === 'desc' ? '↓' : '↑'}</span>}</span>
                  </th>
                ))}
                <th className="h-10 border-b border-border bg-appBg p-0" aria-hidden="true" />
              </tr>
            </thead>
            <tbody>
              {children}
              {/* Takes up the slack so the footer sits at the bottom even with few rows. */}
              {footer && <tr aria-hidden="true"><td colSpan={span} className="h-full p-0" /></tr>}
            </tbody>
            {footer && (
              <tfoot>
                <tr className="text-caption text-textMuted">
                  {selectable && <td className={`${foot} left-0 z-20`} />}
                  <td className={`${foot} ${numLeft} z-20`} />
                  {cols.map((_, i) => (
                    <td key={i} className={`${foot} px-3 whitespace-nowrap ${i === 0 ? `${firstLeft} z-20` : 'z-10'}`}>
                      <span className="flex items-center gap-1"><ChevronDown className="size-3.5" /> Calculate</span>
                    </td>
                  ))}
                  <td className={`${foot} z-10 border-r-0`} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </SelectableCtx.Provider>
  );
}

export function Tr({ children, index, onClick, selected }: { children: React.ReactNode; index: number; onClick?: () => void; selected?: boolean }) {
  const selectable = React.useContext(SelectableCtx);
  const lead = 'sticky z-[5] h-[var(--crm-row-h)] border-b border-r border-border bg-appBg group-hover/tr:bg-[#f5f5f5] dark:group-hover/tr:bg-[#171717]';
  return (
    <tr tabIndex={0} onClick={onClick}
      className={`group/tr outline-none hover:bg-[#00000008] dark:hover:bg-white/[0.04] ${selected ? 'bg-[#00000008] dark:bg-white/[0.04]' : ''} ${onClick ? 'cursor-pointer' : ''}`}>
      {selectable && (
        <td className={`${lead} left-0 px-3 align-middle`}>
          <input type="checkbox" className="crm-check" aria-label={`Select row ${index + 1}`} onClick={e => e.stopPropagation()} />
        </td>
      )}
      <td className={`${lead} ${selectable ? 'left-10' : 'left-0'} text-center text-label font-light text-textMuted tabular-nums`}>{index + 1}</td>
      {children}
      <td className="border-b border-border p-0" aria-hidden="true" />
    </tr>
  );
}
export function Td({ children, sticky, className = '', style }: { children?: React.ReactNode; sticky?: boolean; className?: string; style?: React.CSSProperties }) {
  const selectable = React.useContext(SelectableCtx);
  return (
    <td style={style} className={`h-[var(--crm-row-h)] overflow-hidden text-ellipsis whitespace-nowrap border-b border-r border-border px-3 text-label ${sticky ? `sticky ${selectable ? 'left-[84px]' : 'left-[44px]'} z-[5] bg-appBg shadow-[12px_0_12px_-12px_#00000026]` : ''} ${className}`}>
      {children}
    </td>
  );
}
export function ThIcon({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1.5 [&>svg]:size-3.5 [&>svg]:text-textMuted">{children}</span>;
}
