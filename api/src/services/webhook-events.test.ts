import { describe, it, expect, vi, afterEach } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { purgeOldWebhookEvents } from './webhook-events';

const NOW = new Date('2026-12-29T12:00:00.000Z');

function fakeSupabase(result: { data: number | null; error: { message: string } | null }) {
	const rpc = vi.fn(async (_name: string, _args: { p_before: string; p_batch: number }) => result);
	return { supabase: { rpc } as unknown as SupabaseClient, rpc };
}

describe('purgeOldWebhookEvents', () => {
	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	it('purges events older than 30 days and returns how many were deleted', async () => {
		vi.useFakeTimers({ now: NOW });
		const { supabase, rpc } = fakeSupabase({ data: 12, error: null });
		expect(await purgeOldWebhookEvents(supabase)).toBe(12);
		expect(rpc).toHaveBeenCalledExactlyOnceWith('purge_old_webhook_events', { p_before: '2026-11-29T12:00:00.000Z', p_batch: 2000 });
	});

	it('leaves the events for the next run when the purge fails', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const { supabase, rpc } = fakeSupabase({ data: null, error: { message: 'canceling statement due to lock timeout' } });
		expect(await purgeOldWebhookEvents(supabase)).toBe(0);
		expect(rpc).toHaveBeenCalledTimes(1);
	});
});
