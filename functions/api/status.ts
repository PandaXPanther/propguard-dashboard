/* eslint-disable @typescript-eslint/no-explicit-any */
interface Env {
  ALPACA_API_KEY: string;
  ALPACA_API_SECRET: string;
  ALPACA_BASE_URL: string;
  ACCOUNT_SIZE: string;
  PRESET: string;
}

const PRESETS = {
  apex:    { name: 'Apex Trader Funding', dailyLossPct: 3,  maxDrawdownPct: 6,  profitTargetPct: 10, warningBuffer: 0.5 },
  topstep: { name: 'TopStep',             dailyLossPct: 3,  maxDrawdownPct: 5,  profitTargetPct: 10, warningBuffer: 0.5 },
  ftmo:    { name: 'FTMO',                dailyLossPct: 5,  maxDrawdownPct: 10, profitTargetPct: 10, warningBuffer: 1   },
} as const;

export const onRequest: PagesFunction<Env> = async ({ env }) => {
  try {
    const baseUrl = env.ALPACA_BASE_URL || 'https://paper-api.alpaca.markets';
    const res = await fetch(`${baseUrl}/v2/account`, {
      headers: {
        'APCA-API-KEY-ID': env.ALPACA_API_KEY,
        'APCA-API-SECRET-KEY': env.ALPACA_API_SECRET,
      },
    });
    if (!res.ok) throw new Error(`Alpaca ${res.status}: ${await res.text()}`);
    const account: any = await res.json();

    const equity = parseFloat(account.equity);
    const lastEquity = parseFloat(account.last_equity);
    const startingBalance = parseFloat(env.ACCOUNT_SIZE || '100000');
    const presetKey = (env.PRESET?.toLowerCase() || 'apex') as keyof typeof PRESETS;
    const preset = PRESETS[presetKey] || PRESETS.apex;

    const dayPl = equity - lastEquity;
    const dailyLossPct = Math.max(0, ((lastEquity - equity) / startingBalance) * 100);
    const profitPct = ((equity - startingBalance) / startingBalance) * 100;

    let status = 'safe';
    if (dailyLossPct >= preset.dailyLossPct) status = 'breach';
    else if (dailyLossPct >= preset.dailyLossPct - preset.warningBuffer) status = 'warning';
    else if (profitPct >= preset.profitTargetPct) status = 'target';

    return Response.json({
      equity, lastEquity, dayPl, dailyLossPct,
      maxDDPct: dailyLossPct,
      profitPct, startingBalance,
      buyingPower: parseFloat(account.buying_power),
      preset, status,
      lastUpdated: new Date().toISOString(),
    }, { headers: { 'Access-Control-Allow-Origin': '*' } });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Unknown', status: 'error' },
      { status: 500 }
    );
  }
};
