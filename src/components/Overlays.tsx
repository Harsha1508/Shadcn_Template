import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine, ArrowUpDown, Check, ChevronLeft, ChevronRight, Columns3,
  LayoutGrid, Link2, RotateCcw, Rows3, SlidersHorizontal, Table2, X,
} from 'lucide-react';

/* ---------------- ModalOverlay ---------------- */
export function ModalOverlay({
  open,
  onClose,
  cardClassName,
  backdrop = 'bg-black/25 dark:bg-black/55',
  children,
}: {
  open: boolean;
  onClose: () => void;
  cardClassName: string;
  backdrop?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center ${backdrop}`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={e => e.stopPropagation()}
        className={cardClassName}
        style={{ animation: 'lg-in .26s cubic-bezier(.16,1,.3,1) both' }}
      >
        {children}
      </div>
    </div>
  );
}

/* ---------------- SlideDrawer ---------------- */
export function SlideDrawer({
  open,
  onClose,
  title,
  icon,
  headerRight,
  footer,
  widthClass = 'w-[420px]',
  backdrop = 'bg-transparent',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  widthClass?: string;
  backdrop?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <>
      <div className={`fixed inset-0 z-40 ${backdrop}`} onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        className={`fixed inset-y-0 right-0 z-50 flex ${widthClass} max-w-full flex-col border-l border-border bg-appBg shadow-[-16px_0_40px_-16px_#00000026]`}
        style={{ animation: 'mv-from-right .26s cubic-bezier(.16,1,.3,1) both' }}
      >
        {title !== undefined && (
          <header className="flex h-toolbar shrink-0 items-center gap-2 border-b border-border px-4">
            {icon && <span className="flex shrink-0 items-center text-textMuted">{icon}</span>}
            <div className="min-w-0 flex-1 truncate text-label font-medium text-textPrimary">{title}</div>
            {headerRight}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex size-7 shrink-0 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary"
            >
              <X className="size-4" />
            </button>
          </header>
        )}
        <div className="nice-scroll min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer && (
          <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-border bg-appBg px-4 py-3">
            {footer}
          </footer>
        )}
      </aside>
    </>
  );
}

/* ---------------- Signature Accordee Split WizardModal ---------------- */
export function WizardModal({
  open,
  onClose,
  step,
  totalSteps,
  onBack,
  onContinue,
  continueLabel,
  continueDisabled,
  glow = 'radial-gradient(55% 45% at 0% 0%, #f3d8f7, transparent 70%)',
  preview,
  children,
}: {
  open: boolean;
  onClose: () => void;
  step: number;
  totalSteps: number;
  onBack?: () => void;
  onContinue: () => void;
  continueLabel?: string;
  continueDisabled?: boolean;
  glow?: string;
  preview: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <ModalOverlay
      open={open}
      onClose={onClose}
      backdrop="bg-white/60 backdrop-blur-[2px] dark:bg-black/55"
      cardClassName="shadow-[0_30px_80px_-20px_#00000040] flex h-[680px] max-h-[93vh] w-[1060px] max-w-[95vw] overflow-hidden rounded-2xl border border-border bg-appBg"
    >
      {/* Left live preview */}
      <div
        className="relative hidden w-[50%] shrink-0 overflow-hidden border-r border-border bg-panelBg md:block"
        style={{ background: glow }}
      >
        <div className="dot-grid absolute inset-0 opacity-25" />
        <div className="relative flex h-full w-full flex-col items-center justify-center p-8">
          {preview}
        </div>
      </div>

      {/* Right wizard */}
      <div className="flex min-w-0 flex-1 flex-col p-8">
        <div className="flex shrink-0 items-center gap-3">
          <div className="flex flex-1 gap-2">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <span
                key={i}
                className={`h-1 flex-1 rounded-full transition-colors duration-200 ${i + 1 <= step ? 'bg-brand' : 'bg-panelBg'}`}
              />
            ))}
          </div>
          <span className="shrink-0 text-caption tabular-nums text-textMuted">
            {step}/{totalSteps}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="nice-scroll min-h-0 flex-1 overflow-y-auto pt-8">{children}</div>

        <div className="mt-auto flex shrink-0 items-center gap-2 pt-6">
          {step > 1 && onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex h-10 items-center gap-1 rounded-lg px-3 text-label text-textSecondary hover:bg-panelBg hover:text-textPrimary"
            >
              <ChevronLeft className="size-4" /> Back
            </button>
          )}
          <button
            type="button"
            disabled={continueDisabled}
            onClick={onContinue}
            className={`flex h-10 flex-1 items-center justify-center rounded-lg px-6 text-label font-medium transition-opacity ${
              continueDisabled
                ? 'cursor-not-allowed bg-sendIdle text-white'
                : 'bg-brand text-brandFg hover:opacity-90'
            }`}
          >
            {continueLabel ?? (step === totalSteps ? 'Create' : 'Continue')}
          </button>
        </div>
      </div>
    </ModalOverlay>
  );
}

/* ---------------- Popover ---------------- */
export function Popover({
  trigger,
  open: controlledOpen,
  onOpenChange,
  align = 'left',
  side = 'bottom',
  panelClassName = 'w-[240px]',
  children,
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => React.ReactNode;
  open?: boolean;
  onOpenChange?: (v: boolean) => void;
  align?: 'left' | 'right' | 'center';
  side?: 'bottom' | 'top';
  panelClassName?: string;
  children: (close: () => void) => React.ReactNode;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (v: boolean) => {
    setInternalOpen(v);
    onOpenChange?.(v);
  };
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const posCls = [
    side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
    align === 'right' ? 'right-0' : align === 'center' ? 'left-1/2 -translate-x-1/2' : 'left-0',
  ].join(' ');

  return (
    <div ref={rootRef} className="relative inline-flex">
      {trigger({ open, toggle: () => setOpen(!open) })}
      {open && (
        <div
          className={`absolute z-50 rounded-popover border border-border bg-appBg shadow-[0_12px_36px_-8px_#0000002b,0_2px_8px_#00000010] ${posCls} ${panelClassName}`}
          style={{ animation: 'fade-in-up .2s cubic-bezier(.16,1,.3,1) both' }}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

/* ---------------- ConfirmDialog ---------------- */
export function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}) {
  return (
    <ModalOverlay
      open={open}
      onClose={onClose}
      cardClassName="w-[420px] max-w-[94vw] rounded-2xl border border-border bg-appBg p-6 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-title font-medium text-textPrimary">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex size-7 items-center justify-center rounded-md text-textMuted hover:bg-panelBg hover:text-textPrimary"
        >
          <X className="size-4" />
        </button>
      </div>
      <p className="mt-2 text-label leading-5 text-textMuted">{description}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-control items-center rounded-md border border-border px-3 text-label text-textPrimary hover:bg-panelBg"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`inline-flex h-control items-center rounded-md px-3.5 text-label font-medium ${
            destructive
              ? 'bg-destructive text-white hover:opacity-90'
              : 'bg-brand text-brandFg hover:opacity-90'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </ModalOverlay>
  );
}

/* ---------------- CSV Export helper ---------------- */
export function downloadCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ---------------- ManageViewDrawer (matches leads_edit_view.png) ---------------- */
export interface ViewConfig {
  showStats: boolean;
  rowHeight: 'compact' | 'default' | 'tall';
  colWidth: 'narrow' | 'default' | 'wide';
  hiddenCols: string[];
  sortCol: string | null;
  sortDir: 'asc' | 'desc';
}

export const DEFAULT_VIEW_CONFIG: ViewConfig = {
  showStats: true,
  rowHeight: 'default',
  colWidth: 'default',
  hiddenCols: [],
  sortCol: null,
  sortDir: 'asc',
};

export function ManageViewDrawer({
  open,
  onClose,
  viewName = 'Table',
  layouts,
  activeLayout,
  onSelectLayout,
  columns = [],
  config,
  onChange,
  hasStats = true,
  filterSummary = 'None',
  onOpenFilter,
  onExport,
  onCopyLink,
}: {
  open: boolean;
  onClose: () => void;
  viewName?: string;
  layouts?: string[];
  activeLayout?: number;
  onSelectLayout?: (i: number) => void;
  columns?: string[];
  config: ViewConfig;
  onChange: (next: ViewConfig) => void;
  hasStats?: boolean;
  filterSummary?: string;
  onOpenFilter?: () => void;
  onExport?: () => void;
  onCopyLink?: () => void;
}) {
  const [section, setSection] = useState<'main' | 'columns' | 'sort'>('main');

  useEffect(() => {
    if (!open) setSection('main');
  }, [open]);

  const cycleRowHeight = () => {
    const order: ViewConfig['rowHeight'][] = ['default', 'compact', 'tall'];
    const next = order[(order.indexOf(config.rowHeight) + 1) % order.length];
    onChange({ ...config, rowHeight: next });
  };
  const cycleColWidth = () => {
    const order: ViewConfig['colWidth'][] = ['default', 'narrow', 'wide'];
    const next = order[(order.indexOf(config.colWidth) + 1) % order.length];
    onChange({ ...config, colWidth: next });
  };

  const toggleCol = (name: string) => {
    const exists = config.hiddenCols.includes(name);
    onChange({
      ...config,
      hiddenCols: exists ? config.hiddenCols.filter(c => c !== name) : [...config.hiddenCols, name],
    });
  };

  const rowCls =
    'flex h-10 w-full items-center gap-2.5 px-3 text-left text-label text-textPrimary hover:bg-panelBg transition-colors';

  return (
    <SlideDrawer open={open} onClose={onClose} title="Manage View:" widthClass="w-[400px]">
      {section === 'main' && (
        <div className="space-y-3 p-4">
          {/* Group 1: Layout, Copy Link, Overview Cards */}
          <div className="divide-y divide-border overflow-hidden rounded-panel border border-border bg-appBg">
            {layouts && layouts.length > 0 && onSelectLayout ? (
              <div className="flex h-10 items-center gap-2.5 px-3">
                <Table2 className="size-4 text-textMuted" />
                <span className="flex-1 text-label text-textPrimary">Layout</span>
                <div className="flex items-center gap-1 rounded-md border border-border p-0.5">
                  {layouts.map((l, i) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => onSelectLayout(i)}
                      className={`rounded px-2 py-0.5 text-caption ${
                        i === (activeLayout ?? 0)
                          ? 'bg-panelBg font-medium text-textPrimary'
                          : 'text-textMuted hover:text-textPrimary'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex h-10 items-center gap-2.5 px-3">
                <Table2 className="size-4 text-textMuted" />
                <span className="flex-1 text-label text-textPrimary">Layout</span>
                <span className="text-caption text-textMuted">{viewName}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).catch(() => {});
                onCopyLink?.();
              }}
              className={rowCls}
            >
              <Link2 className="size-4 text-textMuted" />
              <span className="flex-1">Copy Link</span>
            </button>
            {hasStats && (
              <button
                type="button"
                onClick={() => onChange({ ...config, showStats: !config.showStats })}
                className={rowCls}
              >
                <LayoutGrid className="size-4 text-textMuted" />
                <span className="flex-1">Overview Cards</span>
                <span className="text-caption text-textMuted">{config.showStats ? 'Show' : 'Hidden'}</span>
                <ChevronRight className="size-3.5 text-textMuted" />
              </button>
            )}
          </div>

          {/* Group 2: Row Height, Column Width, Reset */}
          <div className="divide-y divide-border overflow-hidden rounded-panel border border-border bg-appBg">
            <button type="button" onClick={cycleRowHeight} className={rowCls}>
              <Rows3 className="size-4 text-textMuted" />
              <span className="flex-1">Row Height</span>
              <span className="capitalize text-caption text-textMuted">{config.rowHeight}</span>
              <ChevronRight className="size-3.5 text-textMuted" />
            </button>
            <button type="button" onClick={cycleColWidth} className={rowCls}>
              <Columns3 className="size-4 text-textMuted" />
              <span className="flex-1">Column Width</span>
              <span className="capitalize text-caption text-textMuted">{config.colWidth}</span>
              <ChevronRight className="size-3.5 text-textMuted" />
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...DEFAULT_VIEW_CONFIG })}
              className={`${rowCls} text-textMuted`}
            >
              <RotateCcw className="size-4 text-textMuted" />
              <span className="flex-1">Reset View Defaults</span>
            </button>
          </div>

          {/* Group 3: Columns, Filter, Sort */}
          {columns.length > 0 && (
            <div className="divide-y divide-border overflow-hidden rounded-panel border border-border bg-appBg">
              <button type="button" onClick={() => setSection('columns')} className={rowCls}>
                <Columns3 className="size-4 text-textMuted" />
                <span className="flex-1">Columns</span>
                <span className="text-caption text-textMuted">
                  {config.hiddenCols.length === 0
                    ? 'Show All'
                    : `${columns.length - config.hiddenCols.length}/${columns.length} shown`}
                </span>
                <ChevronRight className="size-3.5 text-textMuted" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onOpenFilter) {
                    onClose();
                    onOpenFilter();
                  }
                }}
                className={rowCls}
              >
                <SlidersHorizontal className="size-4 text-textMuted" />
                <span className="flex-1">Filter</span>
                <span className="text-caption text-textMuted">{filterSummary}</span>
                <ChevronRight className="size-3.5 text-textMuted" />
              </button>
              <button type="button" onClick={() => setSection('sort')} className={rowCls}>
                <ArrowUpDown className="size-4 text-textMuted" />
                <span className="flex-1">Sort</span>
                <span className="text-caption text-textMuted">
                  {config.sortCol ? `${config.sortCol} (${config.sortDir})` : 'None'}
                </span>
                <ChevronRight className="size-3.5 text-textMuted" />
              </button>
            </div>
          )}

          {/* Group 4: Export */}
          {onExport && (
            <div className="overflow-hidden rounded-panel border border-border bg-appBg">
              <button
                type="button"
                onClick={() => {
                  onExport();
                  onClose();
                }}
                className={rowCls}
              >
                <ArrowDownToLine className="size-4 text-textMuted" />
                <span className="flex-1">Export Table</span>
              </button>
            </div>
          )}
        </div>
      )}

      {section === 'columns' && (
        <div className="p-4">
          <button
            type="button"
            onClick={() => setSection('main')}
            className="mb-3 inline-flex items-center gap-1 text-caption text-textMuted hover:text-textPrimary"
          >
            <ChevronLeft className="size-3.5" /> Back to view settings
          </button>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-label font-medium text-textPrimary">Visible columns</span>
            <button
              type="button"
              onClick={() => onChange({ ...config, hiddenCols: [] })}
              className="text-caption text-textMuted hover:text-textPrimary"
            >
              Show all
            </button>
          </div>
          <div className="divide-y divide-border overflow-hidden rounded-panel border border-border">
            {columns.map((col, idx) => {
              const visible = !config.hiddenCols.includes(col);
              return (
                <button
                  key={col}
                  type="button"
                  disabled={idx === 0}
                  onClick={() => toggleCol(col)}
                  className="flex h-10 w-full items-center justify-between px-3 text-label text-textPrimary hover:bg-panelBg disabled:opacity-60"
                >
                  <span>{col}</span>
                  <span
                    className={`flex h-5 w-8 items-center rounded-full px-0.5 transition-colors ${
                      visible ? 'bg-brand' : 'bg-black/15 dark:bg-white/20'
                    }`}
                  >
                    <span
                      className={`size-4 rounded-full bg-white shadow transition-transform ${
                        visible ? 'translate-x-3' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {section === 'sort' && (
        <div className="p-4">
          <button
            type="button"
            onClick={() => setSection('main')}
            className="mb-3 inline-flex items-center gap-1 text-caption text-textMuted hover:text-textPrimary"
          >
            <ChevronLeft className="size-3.5" /> Back to view settings
          </button>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-label font-medium text-textPrimary">Sort by column</span>
            {config.sortCol && (
              <button
                type="button"
                onClick={() => onChange({ ...config, sortCol: null })}
                className="text-caption text-textMuted hover:text-textPrimary"
              >
                Clear sort
              </button>
            )}
          </div>
          <div className="divide-y divide-border overflow-hidden rounded-panel border border-border">
            {columns.map(col => {
              const active = config.sortCol === col;
              return (
                <button
                  key={col}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...config,
                      sortCol: col,
                      sortDir: active && config.sortDir === 'asc' ? 'desc' : 'asc',
                    })
                  }
                  className="flex h-10 w-full items-center justify-between px-3 text-label text-textPrimary hover:bg-panelBg"
                >
                  <span>{col}</span>
                  {active ? (
                    <span className="inline-flex items-center gap-1 text-caption font-medium text-textPrimary">
                      {config.sortDir === 'asc' ? 'Ascending ↑' : 'Descending ↓'}
                      <Check className="size-3.5" />
                    </span>
                  ) : (
                    <span className="text-caption text-textMuted">—</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </SlideDrawer>
  );
}
