// the one email layout, drawn like the app's dialogs: a navy band with the wordmark and the heading, and
// the message on white below. colors are index.css tokens converted to hex, since email clients don't
// support oklch, and tables with inline styles are for Outlook. light is inline so every client
// gets it; dark comes from a style block for clients that honor prefers-color-scheme (Apple Mail,
// Outlook for Mac) and Outlook.com's data-ogsc/ogsb hooks. Gmail recolors on its own.
// it has no imports so scripts/render-auth-emails.mts can run it under plain node.

export const SITE_URL = 'https://baileysanalytics.com';
export const SUPPORT_EMAIL = 'support@baileysanalytics.com';

// Gmail strips inline svg and blocks data uris, so the wordmark is a hosted png. it carries its own navy
// ground, which keeps it readable in clients that recolor the band. drawn by web/scripts/render-brand-images.mjs
export const EMAIL_WORDMARK = { src: `${SITE_URL}/email-wordmark.png`, width: 160, height: 24 } as const;

export const EMAIL_COLORS = {
	// the navy band is the same in light and dark, as it is in the app
	harbor: '#152f4b',
	harborText: '#eef0f3',
	tint: '#e6eff8',
	background: '#f4f6f8',
	card: '#ffffff',
	text: '#18232f',
	primary: '#1d3b5c',
	primaryText: '#fbfcfd',
	muted: '#596570',
	border: '#dce0e4',
} as const;

export const EMAIL_COLORS_DARK = {
	background: '#0f1a26',
	card: '#172433',
	text: '#eef0f3',
	primary: '#c9d8e8',
	primaryText: '#0f1a26',
	muted: '#93a0ae',
	border: '#283747',
} as const;

export interface EmailContent {
	// the inbox preview line
	preheader: string;
	heading: string;
	// trusted html: plain sentences, optionally with a link
	paragraphs: string[];
	action?: { label: string; href: string };
	// a one-time code shown large, for flows that send a code instead of a link
	code?: string;
	// smaller print under the button
	after?: string[];
}

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const C = EMAIL_COLORS;
const D = EMAIL_COLORS_DARK;

// classes the dark rules hook onto; !important beats the inline light colors
const DARK_RULES = (prefix: string) =>
	[
		`${prefix}.e-bg{background-color:${D.background} !important}`,
		`${prefix}.e-band{background-color:${C.harbor} !important}`,
		`${prefix}.e-card{background-color:${D.card} !important;border-color:${D.border} !important}`,
		`${prefix}.e-btn{background-color:${D.primary} !important}`,
		`${prefix}.e-code{background-color:${D.background} !important;border-color:${D.border} !important}`,
	].join('');
const DARK_TEXT_RULES = (prefix: string) =>
	[
		`${prefix}.e-text{color:${D.text} !important}`,
		`${prefix}.e-muted{color:${D.muted} !important}`,
		`${prefix}.e-band-text{color:${C.harborText} !important}`,
		`${prefix}.e-link{color:${D.primary} !important}`,
		`${prefix}.e-btn-text{color:${D.primaryText} !important}`,
	].join('');

const DARK_STYLE = `<style>
:root{color-scheme:light dark;supported-color-schemes:light dark}
@media (prefers-color-scheme: dark){${DARK_RULES('')}${DARK_TEXT_RULES('')}}
${DARK_RULES('[data-ogsb] ')}${DARK_TEXT_RULES('[data-ogsc] ')}
</style>`;

export const emailLink = (href: string, label: string) =>
	`<a href="${href}" class="e-link" style="color:${C.primary};text-decoration:underline;">${label}</a>`;

const FOOTER_LINKS = [
	{ path: '/help', label: 'Help' },
	{ path: '/privacy', label: 'Privacy' },
	{ path: '/terms', label: 'Terms' },
]
	.map(({ path, label }) => emailLink(`${SITE_URL}${path}`, label))
	.join('&nbsp;&nbsp;&nbsp;');

export function renderEmail(content: EmailContent): string {
	const paragraphs = content.paragraphs
		.map((p) => `<p class="e-text" style="margin:0 0 16px;font-size:15px;line-height:1.6;color:${C.text};">${p}</p>`)
		.join('');
	const action = content.action
		? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr><td class="e-btn" style="border-radius:10px;background-color:${C.primary};box-shadow:inset 0 -2px 0 rgba(0,0,0,0.22);"><a href="${content.action.href}" class="e-btn-text" style="display:inline-block;padding:12px 22px;font-size:15px;font-weight:600;color:${C.primaryText};text-decoration:none;border-radius:10px;">${content.action.label}</a></td></tr></table>`
		: '';
	const code = content.code
		? `<p class="e-code e-text" style="margin:8px 0 24px;padding:14px 18px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:28px;font-weight:600;letter-spacing:6px;text-align:center;color:${C.text};background-color:${C.tint};border:1px solid ${C.border};border-radius:10px;">${content.code}</p>`
		: '';
	const after = (content.after ?? [])
		.map((p) => `<p class="e-muted" style="margin:0 0 8px;font-size:13px;line-height:1.5;color:${C.muted};">${p}</p>`)
		.join('');

	return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${content.heading}</title>
${DARK_STYLE}
</head>
<body class="e-bg" style="margin:0;padding:0;background-color:${C.background};font-family:${FONT};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${content.preheader}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="e-bg" style="background-color:${C.background};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td class="e-band" style="background-color:${C.harbor};border:1px solid ${C.harbor};border-bottom:0;border-radius:14px 14px 0 0;padding:24px 32px 28px;">
<img src="${EMAIL_WORDMARK.src}" width="${EMAIL_WORDMARK.width}" height="${EMAIL_WORDMARK.height}" alt="Baileys Analytics" style="display:block;border:0;color:${C.harborText};font-size:16px;font-weight:600;">
<h1 class="e-band-text" style="margin:28px 0 0;font-size:24px;line-height:1.3;font-weight:600;letter-spacing:-0.01em;color:${C.harborText};">${content.heading}</h1>
</td></tr>
<tr><td class="e-card" style="background-color:${C.card};border:1px solid ${C.border};border-top:0;border-radius:0 0 14px 14px;padding:28px 32px 24px;">
${paragraphs}${code}${action}${after}
</td></tr>
<tr><td class="e-muted" style="padding:20px 32px 0;font-size:12px;line-height:1.8;color:${C.muted};">
Baileys Analytics, made in Wisconsin.<br>
${FOOTER_LINKS}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

// the plain text part, so clients that block html still get the message and the link
export function renderText(content: EmailContent): string {
	const strip = (html: string) => html.replace(/<a [^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g, '$2 ($1)').replace(/<[^>]+>/g, '');
	return [
		...content.paragraphs.map(strip),
		...(content.code ? [content.code] : []),
		...(content.action ? [`${content.action.label}: ${content.action.href}`] : []),
		...(content.after ?? []).map(strip),
	].join('\n\n');
}
