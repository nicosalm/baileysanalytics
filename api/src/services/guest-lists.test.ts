import { describe, expect, it } from 'vitest';
import { memorySupabase } from '../test-support/memory-supabase';
import { getCancelledBookingsData } from './guests';
import { getInquiriesData } from './inquiries';

const TENANT = 't';
const booking = (id: string, status: string, arrival: string, departure: string, property_id = 'a') => ({
	id,
	tenant_id: TENANT,
	status,
	arrival,
	departure,
	property_id,
	guest_name: id,
});

const bookings = [
	booking('canceled-in-june', 'canceled', '2026-06-10', '2026-06-14'),
	booking('canceled-elsewhere', 'canceled', '2026-06-20', '2026-06-22', 'b'),
	booking('canceled-in-may', 'canceled', '2026-05-28', '2026-06-01'),
	booking('kept-1', 'active', '2026-06-01', '2026-06-04'),
	booking('kept-2', 'active', '2026-06-15', '2026-06-19'),
	booking('kept-3', 'active', '2026-06-25', '2026-07-02'),
];

const canceled = (tags: string[] = [], properties: string[] = []) =>
	getCancelledBookingsData(memorySupabase({ bookings, tags: [] }), TENANT, '2026-06-01', '2026-06-30', tags, properties);

describe('getCancelledBookingsData', () => {
	it('lists canceled stays with a night in the dates, and counts every booking beside them', async () => {
		const data = await canceled();
		expect(data.bookings.map(({ id }) => id)).toEqual(['canceled-in-june', 'canceled-elsewhere']);
		expect(data.totalCount).toBe(2);
		expect(data.bookingCount).toBe(5);
	});

	it('follows the property filter in the list and in the counts', async () => {
		const data = await canceled([], ['a']);
		expect(data.bookings.map(({ id }) => id)).toEqual(['canceled-in-june']);
		expect(data).toMatchObject({ totalCount: 1, bookingCount: 4 });
	});

	it('is empty when no booking has the chosen tag', async () => {
		expect(await canceled(['unknown'])).toEqual({ bookings: [], totalCount: 0, bookingCount: 0 });
	});
});

describe('getInquiriesData', () => {
	const tables = {
		properties: [
			{ id: 'a', name: 'Bayview Lodge', ownerrez_id: '101', tenant_id: TENANT },
			{ id: 'b', name: 'Eagle Bluff House', ownerrez_id: '102', tenant_id: TENANT },
		],
		inquiries: [
			{ id: 'i1', tenant_id: TENANT, property_id: '101', created_at: '2026-06-02T10:00:00Z' },
			{ id: 'i2', tenant_id: TENANT, property_id: '102', created_at: '2026-06-03T10:00:00Z' },
		],
	};
	const load = (properties?: string[]) => getInquiriesData(memorySupabase(tables), TENANT, '2026-06-01', '2026-06-30', properties);

	it('keeps only the chosen properties', async () => {
		expect((await load()).inquiries.map(({ id }) => id)).toEqual(['i1', 'i2']);
		expect((await load(['b'])).inquiries.map(({ propertyName }) => propertyName)).toEqual(['Eagle Bluff House']);
	});
});
