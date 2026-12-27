import { describe, expect, it } from 'vitest';
import { memorySupabase } from '../test-support/memory-supabase';
import { getExpensesWithTemplateFallback, shareOfMonth } from './expense-utils';

const TENANT = 't';
const template = (property_id: string, category: string, amount: number) => ({ tenant_id: TENANT, property_id, category, amount });
const entry = (property_id: string, year: number, month: number, category: string, amount: number) => ({
	tenant_id: TENANT,
	property_id,
	year,
	month,
	category,
	amount,
});

const load = (from: string, to: string, tables: Record<string, any[]>, properties = ['a']) =>
	getExpensesWithTemplateFallback(memorySupabase(tables), TENANT, from, to, properties);
const total = (rows: { amount: number }[]) => rows.reduce((sum, { amount }) => sum + amount, 0);

describe('shareOfMonth', () => {
	it('is the part of the month the range covers', () => {
		expect(shareOfMonth(2026, 6, '2026-01-01', '2026-12-31')).toBe(1);
		expect(shareOfMonth(2026, 4, '2026-04-25', '2026-11-03')).toBeCloseTo(6 / 30);
		expect(shareOfMonth(2026, 11, '2026-04-25', '2026-11-03')).toBeCloseTo(3 / 30);
		expect(shareOfMonth(2028, 2, '2028-02-29', '2028-02-29')).toBeCloseTo(1 / 29);
	});
});

describe('getExpensesWithTemplateFallback', () => {
	it('charges a part of a month by the day, from both templates and entered months', async () => {
		const rows = await load('2026-04-25', '2026-06-30', {
			expense_templates: [template('a', 'cleaning', 300)],
			operating_expenses: [entry('a', 2026, 4, 'cleaning', 600)],
		});
		expect(rows.map(({ month, amount }) => [month, Math.round(amount)])).toEqual([
			['2026-04', 120],
			['2026-05', 300],
			['2026-06', 300],
		]);
	});

	it('charges two halves of a month exactly what the whole month costs', async () => {
		const tables = { expense_templates: [template('a', 'cleaning', 310)], operating_expenses: [] };
		const halves = total(await load('2026-12-01', '2026-12-13', tables)) + total(await load('2026-12-14', '2026-12-31', tables));
		expect(halves).toBeCloseTo(310);
	});

	it('uses the template only for a property without its own entry that month', async () => {
		const rows = await load(
			'2026-06-01',
			'2026-06-30',
			{
				expense_templates: [template('a', 'cleaning', 300), template('b', 'cleaning', 200)],
				operating_expenses: [entry('a', 2026, 6, 'insurance', 50)],
			},
			['a', 'b'],
		);
		expect(rows.map(({ property_id, category, amount }) => [property_id, category, amount])).toEqual([
			['a', 'insurance', 50],
			['b', 'cleaning', 200],
		]);
	});
});
