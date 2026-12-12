import { AGENTS, avatarFor, meshFor, type AgentId } from '../data';

/** Agent petal flower — 8 ellipses rotated 45° apart (matches reference SVG) */
export function Petal({ agent, size = 16, className = '' }: { agent: AgentId; size?: number; className?: string }) {
  const a = AGENTS.find(x => x.id === agent) ?? AGENTS[0];
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={`shrink-0 ${className}`} aria-hidden="true">
      {a.colors.map((c, i) => (
        <ellipse key={i} cx="8" cy="3.1" rx="2.05" ry="3.1" fill={c} opacity={i === 0 ? 0.95 : 0.92}
          transform={`rotate(${i * 45} 8 8)`} />
      ))}
      <circle cx="8" cy="8" r="1.1" fill={a.colors[0]} opacity=".55" />
    </svg>
  );
}

/** Company mark — mesh gradient tile 16px rounded-chip */
export function CompanyMark({ name, size = 16, className = '' }: { name: string; size?: number; className?: string }) {
  const g = meshFor(name);
  return <span aria-hidden="true" className={`mesh-g${g} shrink-0 rounded-chip ${className}`} style={{ width: size, height: size }} title={name} />;
}

/** Person avatar — soft radial gradient blob like reference */
export function PersonAvatar({ name, size = 20, className = '' }: { name: string; size?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`shrink-0 rounded-full ${avatarFor(name)} ${className}`}
      style={{ width: size, height: size }} title={name} />
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <span className="box-border flex size-4 items-center justify-center rounded-[4px] bg-kbdBg text-micro font-medium leading-4 text-textMuted shrink-0">
      {children}
    </span>
  );
}

export function CountBadge({ n }: { n: number | string }) {
  return (
    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e5e7eb] px-1 text-micro font-medium leading-4 text-textSecondary dark:bg-white/10">
      {n}
    </span>
  );
}

type PillTone = 'green' | 'blue' | 'amber' | 'violet' | 'red' | 'grey' | 'orange' | 'teal';
const PILL: Record<PillTone, string> = {
  green: 'bg-[#ecfdf3] text-[#067647] border-[#a6f4c5] dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20',
  blue: 'bg-[#eff8ff] text-[#175cd3] border-[#b2ddff] dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20',
  amber: 'bg-[#fffaeb] text-[#b54708] border-[#fedf89] dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20',
  violet: 'bg-[#f4f3ff] text-[#6941c6] border-[#d9d6fe] dark:bg-violet-500/10 dark:text-violet-400 dark:border-violet-500/20',
  red: 'bg-[#fef3f2] text-[#b42318] border-[#fecdca] dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20',
  grey: 'bg-[#f2f4f7] text-[#475467] border-[#eaecf0] dark:bg-white/5 dark:text-zinc-400 dark:border-white/10',
  orange: 'bg-[#fff6eb] text-[#b54708] border-[#fedf89] dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/20',
  teal: 'bg-[#ecfdf3] text-[#067647] border-[#a6f4c5] dark:bg-teal-500/10 dark:text-teal-400 dark:border-teal-500/20',
};
export function Pill({ tone = 'grey', children, dot, className = '' }: { tone?: PillTone; children: React.ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={`inline-flex h-5 items-center gap-1.5 rounded-full border px-2 text-tiny font-medium leading-none whitespace-nowrap ${PILL[tone]} ${className}`}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function TagPill({ children }: { children: React.ReactNode }) {
  return (
    <span className="shrink-0 rounded-chip border border-border px-1.5 text-micro leading-4 text-textMuted whitespace-nowrap">
      {children}
    </span>
  );
}

/** Overlapping avatar stack in page headers (4 mesh gradient circles) */
export function HeaderAvatarStack() {
  return (
    <span className="flex items-center -space-x-1.5" aria-hidden="true">
      {[
        'linear-gradient(160deg,#fdb022,#fde272)',
        'linear-gradient(160deg,#f97066,#fec84b)',
        'linear-gradient(160deg,#b2ddff,#e9d7fe)',
        'linear-gradient(160deg,#7cd4fd,#99f6e0)',
        'linear-gradient(160deg,#6b21a8,#c026d3)',
      ].map((bg) => (
        <span key={bg} className="size-[17px] rounded-full ring-[1.5px] ring-appBg" style={{ background: bg }} />
      ))}
    </span>
  );
}

/** Model-fusion triple dot */
export function ModelDots({ size = 34 }: { size?: number }) {
  return (
    <span className="flex shrink-0 items-center" style={{ width: size }} aria-hidden="true">
      <span className="size-[14px] rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%, #f0abfc, #c084fc 55%, #818cf8)' }} />
      <span className="-ml-[4px] size-[14px] rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%, #fda4af, #fb7185 55%, #f59e0b)' }} />
      <span className="-ml-[4px] size-[14px] rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%, #7dd3fc, #38bdf8 55%, #818cf8)' }} />
    </span>
  );
}

/** Tiny sparkline used on KPI/stat cells */
export function Sparkline({ points, width = 72, height = 28, color = '#98a2b3' }: { points: number[]; width?: number; height?: number; color?: string }) {
  const min = Math.min(...points), max = Math.max(...points), range = max - min || 1;
  const d = points.map((p, i) => `${(i / (points.length - 1)) * (width - 6) + 3},${height - 4 - ((p - min) / range) * (height - 10)}`).join(' ');
  const last = points[points.length - 1];
  const ly = height - 4 - ((last - min) / range) * (height - 10);
  return (
    <svg width={width} height={height} className="shrink-0" aria-hidden="true">
      <polyline points={d} fill="none" stroke={color} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={width - 3} cy={ly} r="2" fill="#2a78d6" />
    </svg>
  );
}

export function SectionLabel({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <div className="text-label font-medium text-textPrimary">{children}</div>
      {right}
    </div>
  );
}
