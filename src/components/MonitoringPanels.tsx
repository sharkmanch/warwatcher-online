import type { TankerFlowEntry, InsuranceEntry, AISEntry, RerouteEntry, RiskLevel } from '../types';

interface Props {
  tankerFlow: TankerFlowEntry[];
  insurance: InsuranceEntry[];
  aisDisappearance: AISEntry[];
  rerouting: RerouteEntry[];
}

// ── Tiny inline SVG charts ─────────────────────────────────────────────────────

function MiniLineChart({ data, color, width = 140, height = 32 }: { data: number[]; color: string; width?: number; height?: number }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 4) - 2;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg width={width} height={height} style={{ display: 'block' }}>
      <polyline points={points} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  );
}

function MiniBarChart({ data, color, width = 140, height = 32 }: { data: number[]; color: string; width?: number; height?: number }) {
  if (data.length === 0) return null;
  const max = Math.max(...data, 1);
  const barW = Math.max(2, (width / data.length) - 2);

  return (
    <svg width={width} height={height} style={{ display: 'block' }}>
      {data.map((v, i) => {
        const barH = (v / max) * (height - 2);
        const x = (i / data.length) * width + 1;
        return <rect key={i} x={x} y={height - barH} width={barW} height={barH} fill={color} rx={1} opacity={0.8} />;
      })}
    </svg>
  );
}

// ── Risk level colors ──────────────────────────────────────────────────────────

const RISK_COLORS: Record<RiskLevel, { color: string; bg: string; border: string }> = {
  LOW:      { color: '#22c55e', bg: '#0a2615', border: '#1a4a2a' },
  MODERATE: { color: '#f59e0b', bg: '#1a1200', border: '#3a2800' },
  HIGH:     { color: '#f97316', bg: '#1a0f00', border: '#3a2200' },
  CRITICAL: { color: '#ef4444', bg: '#1a0808', border: '#450a0a' },
};

function getRiskLevel(todayShips: number, avg7d: number): RiskLevel {
  if (todayShips < 20) return 'CRITICAL';
  if (todayShips < 30) return 'HIGH';
  if (todayShips < 35 || todayShips < avg7d * 0.85) return 'MODERATE';
  return 'LOW';
}

// ── Panel components ───────────────────────────────────────────────────────────

function PanelHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div style={styles.panelHeader}>
      <div style={styles.panelTitle}>{title}</div>
      {subtitle && <div style={styles.panelSubtitle}>{subtitle}</div>}
    </div>
  );
}

function ChangeIndicator({ value, suffix = '' }: { value: number; suffix?: string }) {
  const color = value > 0 ? '#ef4444' : value < 0 ? '#22c55e' : '#475569';
  const sign = value > 0 ? '+' : '';
  return <span style={{ fontSize: 10, color, fontFamily: 'monospace' }}>{sign}{value}{suffix}</span>;
}

function TankerFlowPanel({ data }: { data: TankerFlowEntry[] }) {
  const today = data[data.length - 1];
  const yesterday = data[data.length - 2];
  const change = today && yesterday ? today.ships - yesterday.ships : 0;

  return (
    <div style={styles.panel}>
      <PanelHeader title="STRAIT TANKER FLOW" subtitle="Daily tankers crossing Hormuz · Since Feb 25" />
      <MiniLineChart data={data.map(d => d.ships)} color="#60a5fa" />
      <div style={styles.statsRow}>
        <div>
          <span style={styles.statLabel}>TODAY</span>
          <span style={styles.statValue}>{today?.ships ?? '—'} ships</span>
        </div>
        <div>
          <span style={styles.statLabel}>vs yesterday</span>
          <ChangeIndicator value={change} />
        </div>
      </div>
    </div>
  );
}

function InsurancePanel({ data }: { data: InsuranceEntry[] }) {
  const today = data[data.length - 1];
  const yesterday = data[data.length - 2];

  return (
    <div style={styles.panel}>
      <PanelHeader title="STRAIT SHIPPING INSURANCE" />
      <div style={styles.bigStat}>
        <span style={styles.bigStatLabel}>War Risk Premium</span>
        <span style={styles.bigStatValue}>{today?.rate?.toFixed(2) ?? '—'}%</span>
      </div>
      <MiniLineChart data={data.map(d => d.rate)} color="#f59e0b" />
      <div style={styles.statsRow}>
        <div>
          <span style={styles.statLabel}>Yesterday</span>
          <span style={{ ...styles.statValue, fontSize: 11 }}>{yesterday?.rate?.toFixed(2) ?? '—'}%</span>
        </div>
      </div>
    </div>
  );
}

function OilDisruptionPanel({ tankerFlow }: { tankerFlow: TankerFlowEntry[] }) {
  const today = tankerFlow[tankerFlow.length - 1];
  const last7 = tankerFlow.slice(-7);
  const avg7d = last7.length > 0 ? last7.reduce((s, d) => s + d.ships, 0) / last7.length : 0;
  const risk = today ? getRiskLevel(today.ships, avg7d) : 'LOW';
  const rc = RISK_COLORS[risk];

  return (
    <div style={styles.panel}>
      <PanelHeader title="OIL DISRUPTION RISK" />
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '4px 0' }}>
        <span style={{
          fontSize: 11, fontWeight: 700, color: rc.color,
          background: rc.bg, border: `1px solid ${rc.border}`,
          padding: '2px 8px', borderRadius: 4,
        }}>
          {risk}
        </span>
      </div>
      <div style={styles.statsRow}>
        <div>
          <span style={styles.statLabel}>Today tankers</span>
          <span style={styles.statValue}>{today?.ships ?? '—'}</span>
        </div>
        <div>
          <span style={styles.statLabel}>7-day avg</span>
          <span style={styles.statValue}>{avg7d.toFixed(1)}</span>
        </div>
      </div>
    </div>
  );
}

function AISPanel({ data }: { data: AISEntry[] }) {
  const today = data[data.length - 1];
  const yesterday = data[data.length - 2];
  const last7 = data.slice(-7);
  const avg7d = last7.length > 0 ? last7.reduce((s, d) => s + d.missing, 0) / last7.length : 0;

  return (
    <div style={styles.panel}>
      <PanelHeader title="AIS SIGNAL DISAPPEARANCE" />
      <MiniBarChart data={data.map(d => d.missing)} color="#ef4444" />
      <div style={styles.statsRow}>
        <div>
          <span style={styles.statLabel}>Missing today</span>
          <span style={{ ...styles.statValue, color: '#ef4444' }}>{today?.missing ?? '—'}</span>
        </div>
        <div>
          <span style={styles.statLabel}>Yesterday</span>
          <span style={styles.statValue}>{yesterday?.missing ?? '—'}</span>
        </div>
        <div>
          <span style={styles.statLabel}>7d avg</span>
          <span style={styles.statValue}>{avg7d.toFixed(1)}</span>
        </div>
      </div>
    </div>
  );
}

function ReroutingPanel({ data }: { data: RerouteEntry[] }) {
  const today = data[data.length - 1];
  const normalAvg = 2;
  const deviation = today ? today.reroutes - normalAvg : 0;

  return (
    <div style={styles.panel}>
      <PanelHeader title="TANKER REROUTING TRACKER" />
      <MiniLineChart data={data.map(d => d.reroutes)} color="#8b5cf6" />
      <div style={styles.statsRow}>
        <div>
          <span style={styles.statLabel}>Rerouted today</span>
          <span style={{ ...styles.statValue, color: '#8b5cf6' }}>{today?.reroutes ?? '—'}</span>
        </div>
        <div>
          <span style={styles.statLabel}>Normal avg</span>
          <span style={styles.statValue}>{normalAvg}</span>
        </div>
        <div>
          <span style={styles.statLabel}>Deviation</span>
          <ChangeIndicator value={deviation} />
        </div>
      </div>
    </div>
  );
}

// ── Main export ────────────────────────────────────────────────────────────────

export function MonitoringPanels({ tankerFlow, insurance, aisDisappearance, rerouting }: Props) {
  return (
    <div style={styles.container}>
      <TankerFlowPanel data={tankerFlow} />
      <InsurancePanel data={insurance} />
      <OilDisruptionPanel tankerFlow={tankerFlow} />
      <AISPanel data={aisDisappearance} />
      <ReroutingPanel data={rerouting} />
    </div>
  );
}

// ── Styles ──────────────────────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: 1,
    overflowY: 'auto',
    flex: 1,
    minHeight: 0,
  },
  panel: {
    padding: '8px 12px',
    borderBottom: '1px solid #1a1a2e',
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  panelHeader: {
    display: 'flex',
    flexDirection: 'column',
    gap: 1,
  },
  panelTitle: {
    fontSize: 9,
    fontWeight: 700,
    color: '#64748b',
    letterSpacing: '0.1em',
  },
  panelSubtitle: {
    fontSize: 9,
    color: '#334155',
  },
  statsRow: {
    display: 'flex',
    gap: 12,
    alignItems: 'flex-end',
  },
  statLabel: {
    fontSize: 9,
    color: '#475569',
    display: 'block',
  },
  statValue: {
    fontSize: 12,
    color: '#cbd5e1',
    fontFamily: 'monospace',
    fontWeight: 600,
  },
  bigStat: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 8,
  },
  bigStatLabel: {
    fontSize: 10,
    color: '#475569',
  },
  bigStatValue: {
    fontSize: 18,
    fontWeight: 700,
    color: '#f59e0b',
    fontFamily: 'monospace',
  },
};
