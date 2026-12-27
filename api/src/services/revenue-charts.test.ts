import { describe, expect, it } from 'vitest';
import { withMonthlyExpenses } from './financial';
import { buildRevenueCharts } from './overview';

const PROPERTIES = [
	{ id: 'a', name: 'Bayview Lodge' },
	{ id: 'b', name: 'Eagle Bluff House' },
	{ id: 'c', name: 'Northwoods Retreat' },
];
const stay = (property_id: string, arrival: string, departure: string, total_amount: number) => ({
	property_id,
	arrival,
	departure,
	total_amount,
});

describe('buildRevenueCharts', () => {
	// four nights in June and two in July, at 100 a night
	const bookings = [stay('a', '2026-06-27', '2026-07-03', 600), stay('b', '2026-06-10', '2026-06-12', 500)];
	const { revenue, revenueByProperty } = buildRevenueCharts(bookings, PROPERTIES, '2026-06-01', '2026-08-31', 'month');

	it('gives each property its own revenue for each month', () => {
		expect(revenueByProperty).toEqual([
			{ propertyId: 'a', propertyName: 'Bayview Lodge', amounts: [400, 200, 0] },
			{ propertyId: 'b', propertyName: 'Eagle Bluff House', amounts: [500, 0, 0] },
		]);
	});

	it('adds up to the revenue shown for the month', () => {
		revenue.forEach(({ revenue: total }, i) => {
			expect(revenueByProperty.reduce((sum, { amounts }) => sum + amounts[i], 0)).toBeCloseTo(total);
		});
		expect(revenue.map(({ date }) => date)).toEqual(['2026-06', '2026-07', '2026-08']);
	});
});

describe('withMonthlyExpenses', () => {
	it('adds the expenses of every property to their month, and none to a month without', () => {
		const rows = withMonthlyExpenses(
			[{ month: '2026-05' }, { month: '2026-06' }],
			[
				{ property_id: 'a', category: 'cleaning', amount: 180, month: '2026-06' },
				{ property_id: 'b', category: 'insurance', amount: 210, month: '2026-06' },
			],
		);
		expect(rows).toEqual([
			{ month: '2026-05', operatingExpenses: 0 },
			{ month: '2026-06', operatingExpenses: 390 },
		]);
	});
});
