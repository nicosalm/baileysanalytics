import { Hono } from 'hono';
import { getLandingTotals } from '../services/landing-totals';
import { createSupabaseClient } from '../services/supabase';

const BROWSER_CACHE_SECONDS = 60 * 60;

// routes the marketing site calls without a session; never return anything about one customer
const publicRoutes = new Hono<{ Bindings: Env }>();

publicRoutes.get('/totals', async (c) => {
	try {
		const totals = await getLandingTotals(createSupabaseClient(c.env), c.env.CACHE);
		c.header('Cache-Control', `public, max-age=${BROWSER_CACHE_SECONDS}`);
		return c.json(totals);
	} catch (error) {
		console.error(error);
		c.header('Cache-Control', 'no-store');
		return c.json({ error: 'Totals are unavailable' }, 503);
	}
});

export { publicRoutes };
