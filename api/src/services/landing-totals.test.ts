import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getLandingTotals, roundTotals } from './landing-totals';

const RAW = { revenue: '10961935.42', reservations: 3498, nights: 13453, properties: 56 };
const ROUNDED = { revenue: 10_000_000, reservations: 3_400, nights: 13_000, properties: 55 };

const fakeSupabase = (result: { data: unknown; error: { message: string } | null }) => {
	const rpc = vi.fn(() => ({ single: async () => result }));
	return { rpc, supabase: { rpc } as unknown as SupabaseClient };
};

const fakeCache = () => {
	const store = new Map<string, string>();
	return {
		store,
		cache: {
			get: async (key: string) => JSON.parse(store.get(key) ?? 'null'),
			put: async (key: string, value: string) => void store.set(key, value),
		} as unknown as KVNamespace,
	};
};

describe('landing totals', () => {
	it('rounds every total down', () => {
		expect(roundTotals(RAW)).toEqual(ROUNDED);
	});

	it('reads the database once, then the cache, and stores only rounded numbers', async () => {
		const { rpc, supabase } = fakeSupabase({ data: RAW, error: null });
		const { store, cache } = fakeCache();
		expect(await getLandingTotals(supabase, cache)).toEqual(ROUNDED);
		expect(await getLandingTotals(supabase, cache)).toEqual(ROUNDED);
		expect(rpc).toHaveBeenCalledTimes(1);
		expect([...store.values()].join()).not.toContain('10961935');
	});

	it('fails without caching when the database does', async () => {
		const { supabase } = fakeSupabase({ data: null, error: { message: 'down' } });
		const { store, cache } = fakeCache();
		await expect(getLandingTotals(supabase, cache)).rejects.toThrow('down');
		expect(store.size).toBe(0);
	});
});
