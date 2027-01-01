import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/postgres-db';
import { gw2Get } from '@/lib/gw2-ids';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function fetchGw2Json<T>(path: string, apiKey: string): Promise<T | null> {
  try {
    const sep = path.includes('?') ? '&' : '?';
    const res = await gw2Get(`${path}${sep}access_token=${encodeURIComponent(apiKey)}`);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    let apiKey = searchParams.get('api_key') || request.headers.get('x-api-key') || undefined;
    const userId = searchParams.get('user_id');

    if (!apiKey && userId) {
      try {
        const result = await pool.query('SELECT gw2_api_key AS "gw2ApiKey" FROM users WHERE id = $1', [userId]);
        if (result.rows.length > 0) apiKey = result.rows[0].gw2ApiKey || undefined;
      } catch {
        /* ignore */
      }
    }

    if (!apiKey) {
      return NextResponse.json({ error: 'API key required' }, { status: 400 });
    }

    const [dailyCrafting, homeNodes, wizardsVaultDaily, wallet] = await Promise.all([
      fetchGw2Json<string[]>('/account/dailycrafting', apiKey),
      fetchGw2Json<string[]>('/account/home/nodes', apiKey),
      fetchGw2Json<{
        meta_progress_current?: number;
        meta_progress_complete?: number;
        meta_reward_claimed?: boolean;
        objectives?: Array<{ id: number; title: string; progress_current: number; progress_complete: number; claimed: boolean }>;
      }>('/account/wizardsvault/daily', apiKey),
      fetchGw2Json<Array<{ id: number; value: number }>>('/account/wallet', apiKey),
    ]);

    return NextResponse.json(
      {
        dailyCrafting: dailyCrafting ?? [],
        homeNodes: homeNodes ?? [],
        wizardsVaultDaily: wizardsVaultDaily ?? null,
        wallet: wallet ?? [],
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('[API] /gw2/daily-status', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
