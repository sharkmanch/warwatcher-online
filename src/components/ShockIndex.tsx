import type { RiskLevel } from '../types';

interface Props {
  index: number;
  riskLevel: RiskLevel;
}

const LEVEL_COLORS: Record<RiskLevel, string> = {
  LOW: '#22c55e',
  MODERATE: '#f59e0b',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
};

export function ShockIndex({ index, riskLevel }: Props) {
  const color = LEVEL_COLORS[riskLevel];
  const filled = Math.round(index);

  return (
    <div style={styles.bar}>
      <span style={styles.label}>HORMUZ SHOCK INDEX</span>
      <div style={styles.blocks}>
        {Array.from({ length: 10 }, (_, i) => (
          <div
            key={i}
            style={{
              width: 10,
              height: 10,
              borderRadius: 2,
              background: i < filled ? color : '#1e1e2e',
              border: `1px solid ${i < filled ? color : '#2d2d4e'}`,
              transition: 'background 0.3s',
            }}
          />
        ))}
      </div>
      <span style={{ ...styles.score, color }}>{index.toFixed(1)} / 10</span>
      <span style={{
        ...styles.riskBadge,
        color,
        background: color + '18',
        borderColor: color + '44',
      }}>
        {riskLevel}
      </span>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  bar: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '0 20px',
    height: 30,
    background: '#0d0d18',
    borderBottom: '1px solid #1e1e2e',
    flexShrink: 0,
  },
  label: {
    fontSize: 9,
    fontWeight: 700,
    color: '#475569',
    letterSpacing: '0.1em',
  },
  blocks: {
    display: 'flex',
    gap: 3,
  },
  score: {
    fontSize: 12,
    fontWeight: 700,
    fontFamily: 'monospace',
  },
  riskBadge: {
    fontSize: 9,
    fontWeight: 700,
    padding: '1px 6px',
    borderRadius: 3,
    border: '1px solid',
    letterSpacing: '0.06em',
  },
};
