import { NextResponse } from 'next/server';
export const runtime = 'edge';

const PRESETS = {
  apex:    { name: 'Apex Trader Funding', dailyLossPct: 3,  maxDrawdownPct: 6,  profitTargetPct: 10, warningBuffer: 0.5 },
  topstep: { name: 'TopStep',             dailyLossPct: 3,  maxDrawdownPct: 5,  profitTargetPct: 10, warningBuffer: 0.5 },
  ftmo:    { name: 'FTMO',                dailyLossPct: 5,  maxDrawdownPct: 10, profitTargetPct: 10, warningBuffer: 1   },
} as const;

export async function GET() {
  const key    = (globalThis as any).ALPACA_API_KEY    ?? process.env.ALPACA_API_KEY    ?? '';
  const secret = (globalThis as any).ALPACA_API_SECRET ?? process.env.ALPACA_API_SECRET ?? '';
  const base   = (globalThis as any).ALPACA_BASE_URL   ?? process.env.ALPACA_BASE_URL   ?? 'https://paper-api.alpaca.markets';
  const size   = (globalThis as any).ACCOUNT_SIZE      ?? process.env.ACCOUNT_SIZE      ?? '100000';
  const preset_key = ((globalThis as any).PRESET ?? process.env.PRESET ?? 'apex').toLowerCase() as keyof typeof PRESETS;

  try {
    const res = await fetch(`${base}/v2/account`, {
      headers: { 'APCA-API-KEY-ID': key, 'APCA-API-SECRET-KEY': secret },
    });
    if (!res.ok) throw new Error(`Alpaca ${res.status}: ${await res.text()}`);
    const account = await res.json() as Record<string, string>;

    const equity = parseFloat(account.equity);
    const lastEquity = parseFloat(account.last_equity);
    const startingBalance = parseFloat(size);
    const preset = PRESETS[preset_key] ?? PRESETS.apex;
    const dayPl = equity - lastEquity;
    const dailyLossPct = Math.max(0, ((lastEquity - equity) / startingBalance) * 100);
    const profitPct = ((equity - startingBalance) / startingBalance) * 100;

    let status = 'safe';
    if (dailyLossPct >= preset.dailyLossPct) status = 'breach';
    else if (dailyLossPct >= preset.dailyLossPct - preset.warningBuffer) status = 'warning';
    else if (profitPct >= preset.profitTargetPct) status = 'target';

    return NextResponse.json({
      equity, lastEquity, dayPl, dailyLossPct, maxDDPct: dailyLossPct,
      profitPct, startingBalance, buyingPower: parseFloat(account.buying_power),
      preset, status, lastUpdated: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Unknown', status: 'error' }, { status: 500 });
  }
}
