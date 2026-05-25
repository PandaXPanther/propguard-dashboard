import { NextResponse } from 'next/server';

const PRESETS = {
  apex:    { name: 'Apex Trader Funding', dailyLossPct: 3,  maxDrawdownPct: 6,  profitTargetPct: 10, warningBuffer: 0.5 },
  topstep: { name: 'TopStep',             dailyLossPct: 3,  maxDrawdownPct: 5,  profitTargetPct: 10, warningBuffer: 0.5 },
  ftmo:    { name: 'FTMO',                dailyLossPct: 5,  maxDrawdownPct: 10, profitTargetPct: 10, warningBuffer: 1   },
};

type PresetKey = keyof typeof PRESETS;

let dailyHighEquity = 0;
let allTimeHighEquity = 0;
let lastDay = '';
let initialized = false;

async function fetchAlpaca(path: string) {
  const res = await fetch(`${process.env.ALPACA_BASE_URL}${path}`, {
    headers: {
      'APCA-API-KEY-ID': process.env.ALPACA_API_KEY!,
      'APCA-API-SECRET-KEY': process.env.ALPACA_API_SECRET!,
    },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Alpaca ${res.status}`);
  return res.json();
}

export async function GET() {
  try {
    const account = await fetchAlpaca('/v2/account');
    const equity = parseFloat(account.equity);
    const lastEquity = parseFloat(account.last_equity);
    const startingBalance = parseFloat(process.env.ACCOUNT_SIZE || '100000');
    const preset = PRESETS[(process.env.PRESET?.toLowerCase() as PresetKey) || 'apex'];

    const today = new Date().toDateString();
    if (!initialized || today !== lastDay) {
      dailyHighEquity = equity;
      allTimeHighEquity = equity;
      lastDay = today;
      initialized = true;
    }
    if (equity > dailyHighEquity) dailyHighEquity = equity;
    if (equity > allTimeHighEquity) allTimeHighEquity = equity;

    const dayPl = equity - lastEquity;
    const dailyLossPct = Math.max(0, ((dailyHighEquity - equity) / startingBalance) * 100);
    const maxDDPct = Math.max(0, ((allTimeHighEquity - equity) / startingBalance) * 100);
    const profitPct = ((equity - startingBalance) / startingBalance) * 100;

    let status = 'safe';
    if (dailyLossPct >= preset.dailyLossPct || maxDDPct >= preset.maxDrawdownPct) status = 'breach';
    else if (dailyLossPct >= preset.dailyLossPct - preset.warningBuffer || maxDDPct >= preset.maxDrawdownPct - preset.warningBuffer) status = 'warning';
    else if (profitPct >= preset.profitTargetPct) status = 'target';

    return NextResponse.json({
      equity, lastEquity, dayPl, dailyLossPct, maxDDPct, profitPct,
      startingBalance, preset, status,
      buyingPower: parseFloat(account.buying_power),
      lastUpdated: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Unknown error', status: 'error' }, { status: 500 });
  }
}
