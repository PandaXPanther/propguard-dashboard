import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const res = await fetch(`${process.env.ALPACA_BASE_URL}/v2/positions`, {
      headers: {
        'APCA-API-KEY-ID': process.env.ALPACA_API_KEY!,
        'APCA-API-SECRET-KEY': process.env.ALPACA_API_SECRET!,
      },
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Alpaca ${res.status}`);
    const positions = await res.json();
    return NextResponse.json(positions);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Unknown' }, { status: 500 });
  }
}
