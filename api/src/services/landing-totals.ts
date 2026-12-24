import type { SupabaseClient } from '@supabase/supabase-js';

export interface LandingTotals {
	revenue: number;
	reservations: number;
	nights: number;
	properties: number;
}

const CACHE_KEY = 'public:landing-totals';
const CACHE_TTL_SECONDS = 24 * 60 * 60;

// totals are rounded down to these steps, so the page never overstates them and a customer
// joining or leaving can't be read from the difference
const ROUNDING_STEPS: LandingTotals = {
	revenue: 1_000_000,
	reservations: 100,
	nights: 1_000,
	properties: 5,
};

const roundDown = (value: unknown, step: number) => Math.floor((Number(value) || 0) / step) * step;

export function roundTotals(totals: Record<keyof LandingTotals, unknown>): LandingTotals {
	return {
		revenue: roundDown(totals.revenue, ROUNDING_STEPS.revenue),
		reservations: roundDown(totals.reservations, ROUNDING_STEPS.reservations),
		nights: roundDown(totals.nights, ROUNDING_STEPS.nights),
		properties: roundDown(totals.properties, ROUNDING_STEPS.properties),
	};
}

export async function getLandingTotals(supabase: SupabaseClient, cache: KVNamespace | undefined): Promise<LandingTotals> {
	const cached = await cache?.get<LandingTotals>(CACHE_KEY, 'json');
	if (cached) return cached;

	const { data, error } = await supabase.rpc('landing_totals').single<Record<keyof LandingTotals, unknown>>();
	if (error) throw new Error(`landing totals failed: ${error.message}`);

	const totals = roundTotals(data);
	await cache?.put(CACHE_KEY, JSON.stringify(totals), { expirationTtl: CACHE_TTL_SECONDS });
	return totals;
}
