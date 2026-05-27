'use client';

import { useEffect, useState, useCallback } from 'react';

type Status = 'safe' | 'warning' | 'breach' | 'target' | 'error' | 'loading';

interface AccountData {
  equity: number;
  lastEquity: number;
  dayPl: number;
  dailyLossPct: number;
  maxDDPct: number;
  profitPct: number;
  startingBalance: number;
  buyingPower: number;
  preset: { name: string; dailyLossPct: number; maxDrawdownPct: number; profitTargetPct: number; warningBuffer: number };
  status: Status;
  lastUpdated: string;
  error?: string;
}

interface Position {
  symbol: string;
  qty: string;
  market_value: string;
  unrealized_pl: string;
  unrealized_plpc: string;
  current_price: string;
  side: string;
}

const fmt = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
const fmtPct = (n: number, showPlus = true) => `${showPlus && n > 0 ? '+' : ''}${n.toFixed(2)}%`;

const STATUS_CONFIG: Record<Status, { label: string; color: string; bg: string; border: string; dot: string }> = {
  safe:    { label: 'SAFE',    color: '#22c55e', bg: '#052e16', border: '#166534', dot: '#22c55e' },
  warning: { label: 'WARNING', color: '#f59e0b', bg: '#431407', border: '#92400e', dot: '#f59e0b' },
  breach:  { label: 'BREACH',  color: '#ef4444', bg: '#450a0a', border: '#991b1b', dot: '#ef4444' },
  target:  { label: 'TARGET',  color: '#eab308', bg: '#422006', border: '#a16207', dot: '#eab308' },
  error:   { label: 'ERROR',   color: '#ef4444', bg: '#450a0a', border: '#991b1b', dot: '#ef4444' },
  loading: { label: 'LOADING', color: '#64748b', bg: '#0f172a', border: '#1e293b', dot: '#64748b' },
};

function GaugeBar({ value, limit, warning }: { value: number; limit: number; warning: number }) {
  const pct = Math.min(100, (value / limit) * 100);
  const color = value >= limit ? '#ef4444' : value >= limit - warning ? '#f59e0b' : '#22c55e';
  return (
    <div style={{ background: '#1e293b', borderRadius: 99, height: 8, overflow: 'hidden', marginTop: 8 }}>
      <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 99, transition: 'width 0.6s ease' }} />
    </div>
  );
}

function MetricCard({ label, value, sub, highlight, children }: {
  label: string; value: string; sub?: string; highlight?: 'positive' | 'negative' | 'neutral' | 'gold'; children?: React.ReactNode;
}) {
  const colors = { positive: '#22c55e', negative: '#ef4444', neutral: '#e2e8f0', gold: '#eab308' };
  return (
    <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 16, padding: '20px 24px' }}>
      <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#64748b', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: '-0.5px', color: highlight ? colors[highlight] : '#e2e8f0' }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>{sub}</div>}
      {children}
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState<AccountData | null>(null);
  const [positions, setPositions] = useState<Position[]>([]);

  const refresh = useCallback(async () => {
    try {
      const [statusRes, posRes] = await Promise.all([
        fetch('/api/status'),
        fetch('/api/positions'),
      ]);
      const statusData = await statusRes.json() as AccountData;
      const posData = await posRes.json() as Position[] | {error: string};
      setData(statusData);
      if (Array.isArray(posData)) setPositions(posData as Position[]);
    } catch {
      setData(prev => prev ? { ...prev, status: 'error' as Status } : null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const run = () => { if (mounted) refresh(); };
    run();
    const id = setInterval(run, 15000);
    return () => { mounted = false; clearInterval(id); };
  }, [refresh]);

  const status: Status = data?.status ?? 'loading';
  const cfg = STATUS_CONFIG[status];

  return (
    <div style={{ minHeight: '100vh', background: '#020617', color: '#e2e8f0', fontFamily: 'Inter, system-ui, sans-serif', padding: '32px 24px', maxWidth: 1100, margin: '0 auto' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 36 }}>
        <div>
          <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.5px' }}>
            Prop<span style={{ color: '#6366f1' }}>Guard</span>
          </div>
          <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{data?.preset?.name ?? 'Loading...'}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ fontSize: 11, color: '#475569' }}>
            {data?.lastUpdated ? `Updated ${new Date(data.lastUpdated).toLocaleTimeString()}` : '--'}
          </div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: cfg.bg, border: `1px solid ${cfg.border}`,
            borderRadius: 99, padding: '6px 14px',
            fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: cfg.color,
            animation: status === 'breach' ? 'pulse 1s infinite' : 'none',
          }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: cfg.dot }} />
            {cfg.label}
          </div>
        </div>
      </div>

      {/* Error */}
      {data?.error && (
        <div style={{ background: '#450a0a', border: '1px solid #991b1b', borderRadius: 12, padding: '14px 18px', color: '#fca5a5', fontSize: 13, marginBottom: 24 }}>
          {data.error}
        </div>
      )}

      {/* Main metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 20 }}>
        <MetricCard
          label="Account Equity"
          value={data?.equity != null ? fmt(data.equity) : '--'}
          sub={data?.startingBalance != null ? `Starting: ${fmt(data.startingBalance)}` : ''}
        />
        <MetricCard
          label="Today's P&L"
          value={data?.dayPl != null ? fmt(data.dayPl) : '--'}
          sub={data?.dayPl != null && data.startingBalance ? fmtPct((data.dayPl / data.startingBalance) * 100) + ' of account' : ''}
          highlight={data?.dayPl != null ? (data.dayPl > 0 ? 'positive' : data.dayPl < 0 ? 'negative' : 'neutral') : 'neutral'}
        />
        <MetricCard
          label="Buying Power"
          value={data?.buyingPower != null ? fmt(data.buyingPower) : '--'}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 28 }}>
        <MetricCard
          label="Daily Loss Used"
          value={data?.dailyLossPct != null ? fmtPct(data.dailyLossPct, false) : '--'}
          sub={data?.preset && data.startingBalance ? `Limit: ${data.preset.dailyLossPct}% (${fmt((data.preset.dailyLossPct / 100) * data.startingBalance)})` : ''}
          highlight={data?.preset && data.dailyLossPct != null && data.dailyLossPct >= data.preset.dailyLossPct ? 'negative' : data?.preset && data.dailyLossPct != null && data.dailyLossPct >= data.preset.dailyLossPct - data.preset.warningBuffer ? 'negative' : 'neutral'}
        >
          {data?.preset && data.dailyLossPct != null && <GaugeBar value={data.dailyLossPct} limit={data.preset.dailyLossPct} warning={data.preset.warningBuffer} />}
        </MetricCard>

        <MetricCard
          label="Max Drawdown Used"
          value={data?.maxDDPct != null ? fmtPct(data.maxDDPct, false) : '--'}
          sub={data?.preset && data.startingBalance ? `Limit: ${data.preset.maxDrawdownPct}% (${fmt((data.preset.maxDrawdownPct / 100) * data.startingBalance)})` : ''}
          highlight={data?.preset && data.maxDDPct != null && data.maxDDPct >= data.preset.maxDrawdownPct ? 'negative' : data?.preset && data.maxDDPct != null && data.maxDDPct >= data.preset.maxDrawdownPct - data.preset.warningBuffer ? 'negative' : 'neutral'}
        >
          {data?.preset && data.maxDDPct != null && <GaugeBar value={data.maxDDPct} limit={data.preset.maxDrawdownPct} warning={data.preset.warningBuffer} />}
        </MetricCard>

        <MetricCard
          label="Profit Progress"
          value={data?.profitPct != null ? fmtPct(data.profitPct) : '--'}
          sub={data?.preset && data.startingBalance ? `Target: ${data.preset.profitTargetPct}% (${fmt((data.preset.profitTargetPct / 100) * data.startingBalance)})` : ''}
          highlight={data?.profitPct != null ? (data?.preset && data.profitPct >= data.preset.profitTargetPct ? 'gold' : data.profitPct > 0 ? 'positive' : 'neutral') : 'neutral'}
        >
          {data?.preset && data.profitPct != null && <GaugeBar value={Math.max(0, data.profitPct)} limit={data.preset.profitTargetPct} warning={0} />}
        </MetricCard>
      </div>

      {/* Rule presets */}
      {data?.preset && (
        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 16, padding: '20px 24px', marginBottom: 28 }}>
          <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#64748b', marginBottom: 16 }}>
            {data.preset.name} Rules
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, textAlign: 'center' }}>
            {[
              { label: 'Daily Loss Limit', value: `${data.preset.dailyLossPct}%` },
              { label: 'Max Drawdown',     value: `${data.preset.maxDrawdownPct}%` },
              { label: 'Profit Target',    value: `${data.preset.profitTargetPct}%` },
            ].map(r => (
              <div key={r.label}>
                <div style={{ fontSize: 26, fontWeight: 700, color: '#6366f1' }}>{r.value}</div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>{r.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Positions */}
      {positions.length > 0 && (
        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 16, padding: '20px 24px' }}>
          <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#64748b', marginBottom: 16 }}>
            Open Positions
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ color: '#475569' }}>
                {['Symbol', 'Qty', 'Price', 'Market Value', 'Unrealized P&L'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '0 12px 10px 0', fontWeight: 500, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {positions.map(p => {
                const pl = parseFloat(p.unrealized_pl);
                const plPct = parseFloat(p.unrealized_plpc) * 100;
                return (
                  <tr key={p.symbol} style={{ borderTop: '1px solid #1e293b' }}>
                    <td style={{ padding: '10px 12px 10px 0', fontWeight: 700 }}>{p.symbol}</td>
                    <td style={{ padding: '10px 12px 10px 0', color: '#94a3b8' }}>{p.qty}</td>
                    <td style={{ padding: '10px 12px 10px 0', color: '#94a3b8' }}>{fmt(parseFloat(p.current_price))}</td>
                    <td style={{ padding: '10px 12px 10px 0' }}>{fmt(parseFloat(p.market_value))}</td>
                    <td style={{ padding: '10px 0', color: pl >= 0 ? '#22c55e' : '#ef4444', fontWeight: 600 }}>
                      {fmt(pl)} <span style={{ fontSize: 11, opacity: 0.8 }}>({fmtPct(plPct)})</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ marginTop: 24, fontSize: 11, color: '#334155', display: 'flex', justifyContent: 'space-between' }}>
        <span>PropGuard · Refreshes every 15s</span>
        <span>github.com/PandaXPanther/propguard</span>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes pulse { 0%,100%{opacity:1}50%{opacity:0.4} }
      `}</style>
    </div>
  );
}
