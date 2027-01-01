import * as handlers from '@/app/api/garden/images/route';
import { adapt } from '@/lib/astro-api-adapt';

export const prerender = false;
export const POST = adapt(handlers.POST as any);
export const DELETE = adapt(handlers.DELETE as any);
