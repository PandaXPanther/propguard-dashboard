interface Env {
  ALPACA_API_KEY: string;
  ALPACA_API_SECRET: string;
  ALPACA_BASE_URL: string;
}

export const onRequest: PagesFunction<Env> = async ({ env }) => {
  try {
    const baseUrl = env.ALPACA_BASE_URL || 'https://paper-api.alpaca.markets';
    const res = await fetch(`${baseUrl}/v2/positions`, {
      headers: {
        'APCA-API-KEY-ID': env.ALPACA_API_KEY,
        'APCA-API-SECRET-KEY': env.ALPACA_API_SECRET,
      },
    });
    if (!res.ok) throw new Error(`Alpaca ${res.status}`);
    const data = await res.json();
    return Response.json(data, { headers: { 'Access-Control-Allow-Origin': '*' } });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : 'Unknown' }, { status: 500 });
  }
};
