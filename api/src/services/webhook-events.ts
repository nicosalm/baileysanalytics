import type { SupabaseClient } from '@supabase/supabase-js';

// long enough to look into a failed event. a stored event is also how a repeated delivery is
// recognised, so keep this far above the 4 hours that ownerrez retries for
const WEBHOOK_EVENT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
// one batch an hour is far more than arrives, so a backlog clears within a few runs
const PURGE_BATCH = 2000;

export async function purgeOldWebhookEvents(supabase: SupabaseClient): Promise<number> {
	const { data: deleted, error } = await supabase.rpc('purge_old_webhook_events', {
		p_before: new Date(Date.now() - WEBHOOK_EVENT_MAX_AGE_MS).toISOString(),
		p_batch: PURGE_BATCH,
	});
	if (error) {
		console.error('Failed to purge old webhook events:', error);
		return 0;
	}
	return deleted;
}
