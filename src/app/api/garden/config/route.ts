import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/postgres-db';
import { authorizeRequest } from '@/lib/server/jwt-utils';

export const runtime = 'nodejs';

const GARDEN_CONFIG_KEY = 'garden_page_config';

export interface GardenExtraItem {
  id: string;
  title: string;
  waypoint: string;
  image: string;
  mapId?: number;
}

export interface GardenPageConfig {
  imageOverrides: Record<string, string>;
  deletedIndices: number[];
  extraItems: GardenExtraItem[];
}

const DEFAULT_CONFIG: GardenPageConfig = {
  imageOverrides: {},
  deletedIndices: [],
  extraItems: [],
};

async function ensureSecretsTable() {
  await pool.query(
    'CREATE TABLE IF NOT EXISTS secrets (key text PRIMARY KEY, value text NOT NULL, updated_at timestamptz NOT NULL DEFAULT NOW())'
  );
}

function normalizeConfig(raw: unknown): GardenPageConfig {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_CONFIG);
  const obj = raw as Record<string, unknown>;

  const imageOverrides: Record<string, string> = {};
  if (obj.imageOverrides && typeof obj.imageOverrides === 'object') {
    for (const [k, v] of Object.entries(obj.imageOverrides as Record<string, unknown>)) {
      if (typeof v === 'string' && v.trim()) {
        imageOverrides[k] = v.trim();
      }
    }
  }

  const deletedIndices = Array.isArray(obj.deletedIndices)
    ? Array.from(new Set(obj.deletedIndices.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0)))
    : [];

  const extraItems: GardenExtraItem[] = Array.isArray(obj.extraItems)
    ? obj.extraItems
        .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
        .map((item) => {
          const parsedMapId = Number(item.mapId);
          return {
            id: String(item.id || ''),
            title: String(item.title || '').trim(),
            waypoint: String(item.waypoint || '').trim(),
            image: String(item.image || '').trim(),
            ...(Number.isInteger(parsedMapId) && parsedMapId > 0 ? { mapId: parsedMapId } : {}),
          };
        })
        .filter((item) => item.id && item.image)
    : [];

  return { imageOverrides, deletedIndices, extraItems };
}

export async function GET() {
  try {
    await ensureSecretsTable();
    const r = await pool.query('SELECT value, updated_at FROM secrets WHERE key=$1', [GARDEN_CONFIG_KEY]);
    const row = r.rows[0];
    let config = structuredClone(DEFAULT_CONFIG);
    if (row?.value) {
      try {
        config = normalizeConfig(JSON.parse(row.value as string));
      } catch {
        config = structuredClone(DEFAULT_CONFIG);
      }
    }
    return NextResponse.json(
      {
        config,
        updatedAt: row?.updated_at ? new Date(row.updated_at).toISOString() : null,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('garden config GET', error);
    return NextResponse.json({ config: structuredClone(DEFAULT_CONFIG), updatedAt: null }, { status: 200 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authResult = authorizeRequest(request, 'moderator');
    if (!authResult.isAuthorized) {
      return NextResponse.json({ error: 'Unauthorized', details: authResult.error }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) as { config?: unknown } | null;
    const config = normalizeConfig(body?.config ?? body);

    await ensureSecretsTable();
    await pool.query(
      `INSERT INTO secrets(key, value, updated_at)
       VALUES($1, $2, NOW())
       ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value, updated_at=NOW()`,
      [GARDEN_CONFIG_KEY, JSON.stringify(config)]
    );

    return NextResponse.json({ ok: true, config });
  } catch (error) {
    console.error('garden config PUT', error);
    return NextResponse.json(
      { error: 'Failed to save garden config', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
