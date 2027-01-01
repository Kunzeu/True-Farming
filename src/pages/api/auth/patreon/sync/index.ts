import * as handlers from '@/app/api/auth/patreon/sync/route';
import { adapt } from '@/lib/astro-api-adapt';

export const prerender = false;
export const POST = adapt(handlers.POST as any);
