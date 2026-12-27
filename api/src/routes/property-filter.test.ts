import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';
import { memorySupabase } from '../test-support/memory-supabase';
import type { AppEnv } from '../types';

const TENANT = 't';
const NAMES: Record<string, string> = { a: 'Bayview Lodge', b: 'Eagle Bluff House' };
const property = (id: string, ownerrez_id: string) => ({ id, name: NAMES[id], tenant_id: TENANT, active: true, ownerrez_id });
const inquiry = (id: string, property_id: string) => ({
	id,
	property_id,
	guest_name: id,
	tenant_id: TENANT,
	created_at: '2026-06-01T12:00:00Z',
});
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
	booked_utc: '2026-06-01T12:00:00Z',
	properties: { name: NAMES[property_id] },
	booking_charges: [{ type: 'tax', description: 'Lodging tax', amount: total_amount / 10 }],
});

const tables = {
	properties: [property('a', '101'), property('b', '102')],
	bookings: [stay('s1', 'a', '2026-06-01', '2026-06-03', 200), stay('s2', 'b', '2026-06-02', '2026-06-04', 500)],
	booking_charges: [],
	inquiries: [inquiry('i1', '101'), inquiry('i2', '102')],
	tags: [{ id: 'family', tenant_id: TENANT }],
	booking_tags: [{ booking_id: 's2', tag_id: 'family' }],
	guest_tags: [],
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
const { financial } = await import('./financial');
const { tax } = await import('./tax');
const { getRecentActivity, getUpcomingBookings } = await import('../services/overview');
const app = new Hono<AppEnv>()
	.route('/period-detail', periodDetail)
	.route('/occupancy', occupancy)
	.route('/financial', financial)
	.route('/tax', tax);
const request = (path: string) => app.request(path, {}, {} as Env);
const get = async (path: string): Promise<any> => (await request(path)).json();
const namesIn = (text: string) => Object.values(NAMES).filter((name) => text.includes(name));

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

	it.each(['/tax/export', '/financial/charges-export'])('narrows %s to the chosen properties and tags', async (path) => {
		const names = async (filter: string) => namesIn(await (await request(`${path}?from=2026-06-01&to=2026-06-30${filter}`)).text());
		expect(await names('')).toEqual(['Bayview Lodge', 'Eagle Bluff House']);
		expect(await names('&properties=a')).toEqual(['Bayview Lodge']);
		expect(await names('&tags=family')).toEqual(['Eagle Bluff House']);
		expect(await names('&tags=unknown')).toEqual([]);
	});

	it('narrows the two lists on Overview', async () => {
		const ids = async (properties?: string[], taggedBookings?: string[] | null) => {
			const activity = await getRecentActivity(memorySupabase(tables), TENANT, '2026-06-01', '2026-06-30', properties, taggedBookings);
			const upcoming = await getUpcomingBookings(memorySupabase(tables), TENANT, properties, taggedBookings);
			return [activity.map(({ id }) => id).sort(), upcoming.map(({ id }: { id: string }) => id)];
		};
		expect(await ids()).toEqual([
			['i1', 'i2', 's1', 's2'],
			['s1', 's2'],
		]);
		expect(await ids(['a'])).toEqual([['i1', 's1'], ['s1']]);
		// an inquiry has no tags, so a tag leaves the inquiries as they are
		expect(await ids([], ['s2'])).toEqual([['i1', 'i2', 's2'], ['s2']]);
	});
});
