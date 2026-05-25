import { NextResponse } from 'next/server';
export const runtime = 'edge';

export async function GET() {
  const key    = (globalThis as any).ALPACA_API_KEY    ?? process.env.ALPACA_API_KEY    ?? '';
  const secret = (globalThis as any).ALPACA_API_SECRET ?? process.env.ALPACA_API_SECRET ?? '';
  const base   = (globalThis as any).ALPACA_BASE_URL   ?? process.env.ALPACA_BASE_URL   ?? 'https://paper-api.alpaca.markets';

  try {
    const res = await fetch(`${base}/v2/positions`, {
      headers: { 'APCA-API-KEY-ID': key, 'APCA-API-SECRET-KEY': secret },
    });
    if (!res.ok) throw new Error(`Alpaca ${res.status}`);
    return NextResponse.json(await res.json());
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Unknown' }, { status: 500 });
  }
}
