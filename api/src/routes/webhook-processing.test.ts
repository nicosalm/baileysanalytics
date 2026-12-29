import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';
import type { AppEnv } from '../types';
import { memorySupabase } from '../test-support/memory-supabase';

// crypto.subtle.timingSafeEqual is a Workers extension; node lacks it
if (!(crypto.subtle as any).timingSafeEqual) {
	(crypto.subtle as any).timingSafeEqual = (a: Uint8Array, b: Uint8Array) => a.byteLength === b.byteLength && a.every((v, i) => v === b[i]);
}

let tables: Record<string, Record<string, any>[]>;
let failing: string[];
const clearDashboards = vi.fn(async () => {});

vi.mock('../utils/cache', () => ({ invalidateBookingViews: clearDashboards }));
vi.mock('../services/supabase', () => ({
	createSupabaseClient: () => memorySupabase(tables, (table, mode) => failing.includes(`${mode} ${table}`)),
}));

const { webhooks } = await import('./webhooks');
const app = new Hono<AppEnv>().route('/api/webhooks', webhooks);
const env = { OWNERREZ_WEBHOOK_USER: 'hook', OWNERREZ_WEBHOOK_PASSWORD: 'secret' } as unknown as Env;

const PROPERTY = { id: 7, name: 'Carraig Nua', tags: ['Lakefront'] };
const GUEST = { id: 5, first_name: 'Ann', last_name: 'Lee', tags: ['Returning'] };
const BOOKING = {
	id: 900,
	property_id: 7,
	status: 'active',
	arrival: '2027-01-02',
	departure: '2027-01-05',
	total_amount: 600,
	guest: { id: 5, first_name: 'Ann', last_name: 'Lee' },
	charges: [{ type: 'rent', amount: 600, description: 'Rent' }],
	tags: ['Lakefront'],
};

async function deliver(entityType: string, entity: Record<string, unknown>, action = 'entity_update') {
	const background: Promise<unknown>[] = [];
	const res = await app.request(
		'/api/webhooks/ownerrez',
		{
			method: 'POST',
			headers: { Authorization: `Basic ${btoa('hook:secret')}`, 'Content-Type': 'application/json' },
			body: JSON.stringify({ id: `evt_${Math.random()}`, user_id: 42, action, entity_type: entityType, entity_id: entity.id, entity }),
		},
		env,
		{ waitUntil: (p: Promise<unknown>) => background.push(p), passThroughOnException: () => {}, props: {} } as unknown as ExecutionContext,
	);
	await Promise.all(background);
	return res;
}

beforeEach(() => {
	failing = [];
	clearDashboards.mockClear();
	tables = {
		tenants: [{ id: 't1', ownerrez_user_id: 42, subscription_exempt: true, first_subscription_at: null }],
		properties: [{ id: 'row-p7', tenant_id: 't1', ownerrez_id: 7, name: 'Carraig Nua' }],
		guests: [{ id: 'row-g5', tenant_id: 't1', ownerrez_guest_id: '5' }],
		bookings: [{ id: 'row-b900', tenant_id: 't1', ownerrez_booking_id: 900 }],
		tags: [
			{ id: 'tag1', tenant_id: 't1', name: 'Lakefront' },
			{ id: 'tag2', tenant_id: 't1', name: 'Returning' },
		],
		webhook_events: [],
	};
	vi.spyOn(console, 'error').mockImplementation(() => {});
	vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('accepting an OwnerRez webhook', () => {
	it('asks for a retry when the account lookup fails', async () => {
		failing = ['select tenants'];
		expect((await deliver('booking', BOOKING)).status).toBe(503);
		expect(tables.webhook_events).toEqual([]);
	});

	it('accepts and ignores webhooks for an account we do not have', async () => {
		tables.tenants = [];
		const res = await deliver('booking', BOOKING);
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ status: 'ignored', reason: 'tenant_not_found' });
	});

	it('treats an account as a customer when its plan cannot be read', async () => {
		tables.tenants[0].subscription_exempt = false;
		failing = ['select subscriptions'];
		expect(await (await deliver('booking', BOOKING)).json()).toEqual({ status: 'success' });
		expect(tables.bookings[0].total_amount).toBe(600);
	});
});

describe('saving an OwnerRez webhook', () => {
	it.each([
		['property', PROPERTY],
		['booking', BOOKING],
		['booking', { ...BOOKING, is_block: true }],
		['guest', GUEST],
		['inquiry', { id: 3 }],
		['quote', { id: 4 }],
	])('marks a saved %s as processed', async (entityType, entity) => {
		await deliver(entityType, entity);
		expect(tables.webhook_events[0]).toMatchObject({ processed: true });
		expect(tables.webhook_events[0].processing_error).toBeUndefined();
	});

	it.each([
		['property', PROPERTY, 'upsert properties'],
		['property', PROPERTY, 'delete property_tags'],
		['property', PROPERTY, 'insert property_tags'],
		['property', { ...PROPERTY, tags: ['New tag'] }, 'upsert tags'],
		['booking', BOOKING, 'select properties'],
		['booking', BOOKING, 'upsert bookings'],
		['booking', BOOKING, 'upsert guests'],
		['booking', BOOKING, 'upsert booking_charges'],
		['booking', BOOKING, 'delete booking_charges'],
		['booking', BOOKING, 'insert booking_tags'],
		['booking', { ...BOOKING, is_block: true }, 'upsert blocks'],
		['booking', { ...BOOKING, is_block: true, canceled_utc: '2026-12-01T00:00:00Z' }, 'delete blocks'],
		['guest', GUEST, 'upsert guests'],
		['guest', GUEST, 'insert guest_tags'],
		['inquiry', { id: 3 }, 'upsert inquiries'],
		['quote', { id: 4 }, 'upsert quotes'],
	])('records a failed %s', async (entityType, entity, failure) => {
		failing = [failure];
		expect((await deliver(entityType, entity)).status).toBe(200);
		expect(tables.webhook_events[0]).toMatchObject({ processed: false, processing_error: `${failure} failed` });
	});

	it.each([
		['booking', 'delete bookings'],
		['booking', 'delete blocks'],
		['property', 'update properties'],
		['guest', 'delete guests'],
		['inquiry', 'delete inquiries'],
		['quote', 'delete quotes'],
	])('records a failed %s deletion', async (entityType, failure) => {
		failing = [failure];
		await deliver(entityType, { id: 900 }, 'entity_delete');
		expect(tables.webhook_events[0]).toMatchObject({ processed: false, processing_error: `${failure} failed` });
	});

	it('still saves the rest of a booking when one part fails', async () => {
		failing = ['upsert guests', 'insert booking_tags'];
		await deliver('booking', BOOKING);
		expect(tables.bookings[0]).toMatchObject({ arrival: '2027-01-02', total_amount: 600 });
		expect(tables.booking_charges).toMatchObject([{ booking_id: 'row-b900', type: 'rent', amount: 600 }]);
		expect(tables.webhook_events[0].processed).toBe(false);
	});
});

describe('cached dashboards when a webhook arrives', () => {
	const SENT_BEFORE = { ...GUEST, updated_utc: '2026-12-01T00:00:00Z' };

	beforeEach(async () => {
		await deliver('property', PROPERTY);
		await deliver('guest', SENT_BEFORE);
		clearDashboards.mockClear();
	});

	it('stay when a property is sent again with nothing we store changed', async () => {
		await deliver('property', { ...PROPERTY, thumbnail_url: 'new.jpg' });
		expect(clearDashboards).not.toHaveBeenCalled();
		expect(tables.webhook_events.at(-1)).toMatchObject({ processed: true });
	});

	it('stay when a guest is sent again with only its timestamp changed', async () => {
		await deliver('guest', { ...SENT_BEFORE, updated_utc: '2026-12-02T00:00:00Z' });
		expect(clearDashboards).not.toHaveBeenCalled();
	});

	it.each([
		['a property is renamed', 'property', { ...PROPERTY, name: 'Carraig Mor' }],
		['a property is new', 'property', { ...PROPERTY, id: 8 }],
		['a property gains a tag', 'property', { ...PROPERTY, tags: ['Lakefront', 'Returning'] }],
		['a property swaps a tag', 'property', { ...PROPERTY, tags: ['Returning'] }],
		['a guest is renamed', 'guest', { ...SENT_BEFORE, last_name: 'Ray' }],
		['a guest is new', 'guest', { ...SENT_BEFORE, id: 6 }],
		['any booking update arrives', 'booking', BOOKING],
	])('are cleared when %s', async (_label, entityType, entity) => {
		await deliver(entityType, entity);
		expect(clearDashboards).toHaveBeenCalledTimes(1);
	});

	it.each([
		['the property fails to save', 'property', PROPERTY, 'upsert properties'],
		['its stored copy cannot be read', 'property', PROPERTY, 'select properties'],
		['its tags fail to save', 'property', PROPERTY, 'insert property_tags'],
		['the guest fails to save', 'guest', SENT_BEFORE, 'upsert guests'],
	])('are cleared when %s, since what changed is unknown', async (_label, entityType, entity, failure) => {
		failing = [failure];
		await deliver(entityType, entity);
		expect(clearDashboards).toHaveBeenCalledTimes(1);
	});
});
