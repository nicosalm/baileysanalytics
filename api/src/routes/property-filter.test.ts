import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';
import { memorySupabase } from '../test-support/memory-supabase';
import type { AppEnv } from '../types';

const TENANT = 't';
const property = (id: string, name: string) => ({ id, name, tenant_id: TENANT, active: true, ownerrez_id: null });
const stay = (id: string, property_id: string, arrival: string, departure: string, total_amount: number) => ({
	id,
	property_id,
	arrival,
	departure,
	total_amount,
	tenant_id: TENANT,
	status: 'active',
	guest_name: id,
	platform: 'airbnb',
});

const tables = {
	properties: [property('a', 'Bayview Lodge'), property('b', 'Eagle Bluff House')],
	bookings: [stay('s1', 'a', '2026-06-01', '2026-06-03', 200), stay('s2', 'b', '2026-06-02', '2026-06-04', 500)],
	booking_charges: [],
	blocks: [],
	expense_templates: [],
	operating_expenses: [],
};

vi.mock('../services/supabase', () => ({ createSupabaseClient: () => memorySupabase(tables) }));
vi.mock('../middleware/auth', () => ({
	authMiddleware: async (c: any, next: any) => {
		c.set('tenantId', TENANT);
		await next();
	},
}));

const { periodDetail } = await import('./period-detail');
const { occupancy } = await import('./occupancy');
const app = new Hono<AppEnv>().route('/period-detail', periodDetail).route('/occupancy', occupancy);
const get = async (path: string): Promise<any> => (await app.request(path, {}, {} as Env)).json();

describe('the property filter', () => {
	it('narrows the month dialog to the chosen properties', async () => {
		const month = '/period-detail?from=2026-06-01&to=2026-06-30';
		expect((await get(month)).byProperty.map((p: any) => p.revenue)).toEqual([500, 200]);
		const chosen = await get(`${month}&properties=a`);
		expect(chosen.byProperty).toMatchObject([{ propertyName: 'Bayview Lodge', revenue: 200 }]);
		expect(chosen.metrics.bookings).toBe(1);
	});

	it('narrows the occupancy calendar to the chosen properties', async () => {
		const days = '/occupancy/daily?from=2026-06-01&to=2026-06-03';
		expect((await get(days)).map((d: any) => [d.bookedProperties, d.totalProperties])).toEqual([
			[1, 2],
			[2, 2],
			[1, 2],
		]);
		expect((await get(`${days}&properties=a`)).map((d: any) => [d.bookedProperties, d.totalProperties])).toEqual([
			[1, 1],
			[1, 1],
			[0, 1],
		]);
	});
});
