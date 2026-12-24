// renders the Supabase auth email templates from the shared email layout. Supabase keeps
// these in the dashboard (Authentication > Email Templates), so after changing the layout or
// the copy, run this and paste each file into the matching template:
//   node api/scripts/render-auth-emails.mts
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { emailLink, renderEmail, SITE_URL, SUPPORT_EMAIL, type EmailContent } from '../src/services/email-layout.ts';

const supportLink = emailLink(`mailto:${SUPPORT_EMAIL}`, SUPPORT_EMAIL);
const ignore = "If you didn't ask for this, you can ignore this email.";

// {{ .X }} are Supabase's Go template variables and must survive as written
const templates: Array<{ file: string; dashboard: string; subject: string; content: EmailContent }> = [
	{
		file: 'confirm-signup.html',
		dashboard: 'Confirm signup',
		subject: 'Confirm your email for Baileys Analytics',
		content: {
			preheader: 'One click to finish creating your account.',
			heading: 'Confirm your email',
			paragraphs: ['Confirm {{ .Email }} to finish creating your Baileys Analytics account.'],
			action: { label: 'Confirm email', href: '{{ .ConfirmationURL }}' },
			after: ['Open the link in the browser where you signed up.', ignore],
		},
	},
	{
		file: 'reset-password.html',
		dashboard: 'Reset Password',
		subject: 'Reset your Baileys Analytics password',
		content: {
			preheader: 'Choose a new password for your account.',
			heading: 'Reset your password',
			paragraphs: ['Someone asked to reset the password for {{ .Email }}. If that was you, choose a new one below.'],
			action: { label: 'Choose a new password', href: '{{ .ConfirmationURL }}' },
			after: [`${ignore} Your password stays the same.`],
		},
	},
	{
		file: 'change-email.html',
		dashboard: 'Change Email Address',
		subject: 'Confirm your new email for Baileys Analytics',
		content: {
			preheader: 'Confirm the change to your sign-in email.',
			heading: 'Confirm your new email',
			paragraphs: ['Confirm that you want to change your sign-in email from {{ .Email }} to {{ .NewEmail }}.'],
			action: { label: 'Confirm new email', href: '{{ .ConfirmationURL }}' },
			after: [`${ignore} Your email stays the same.`],
		},
	},
	{
		file: 'magic-link.html',
		dashboard: 'Magic Link',
		subject: 'Your Baileys Analytics sign-in link',
		content: {
			preheader: 'Your link to sign in.',
			heading: 'Sign in to Baileys Analytics',
			paragraphs: ['Use this link to sign in as {{ .Email }}. It works once and expires soon.'],
			action: { label: 'Sign in', href: '{{ .ConfirmationURL }}' },
			after: [ignore],
		},
	},
	{
		file: 'invite-user.html',
		dashboard: 'Invite user',
		subject: "You're invited to Baileys Analytics",
		content: {
			preheader: 'Accept your invitation to Baileys Analytics.',
			heading: "You're invited",
			paragraphs: ['You have been invited to Baileys Analytics as {{ .Email }}. Accept the invitation to set up your account.'],
			action: { label: 'Accept invitation', href: '{{ .ConfirmationURL }}' },
			after: ["If you weren't expecting this, you can ignore this email."],
		},
	},
	{
		file: 'reauthentication.html',
		dashboard: 'Reauthentication',
		subject: 'Your Baileys Analytics confirmation code',
		content: {
			preheader: 'Your code to confirm this change.',
			heading: 'Confirm it is you',
			paragraphs: ['Enter this code in Baileys Analytics to confirm the change to your account.'],
			code: '{{ .Token }}',
			after: [`The code expires soon. ${ignore}`],
		},
	},
];

// sent after a change, so the owner notices one they didn't make. Supabase sends each only when it is turned
// on. it has five more, for phone numbers, two-factor and linked sign-in methods, which the app doesn't offer
const notifications: typeof templates = [
	{
		file: 'password-changed.html',
		dashboard: 'Password changed',
		subject: 'Your Baileys Analytics password was changed',
		content: {
			preheader: "If this wasn't you, reset your password now.",
			heading: 'Your password was changed',
			paragraphs: [
				'The password for {{ .Email }} was changed. If that was you, there is nothing else to do.',
				"If it wasn't you, reset your password now.",
			],
			action: { label: 'Reset your password', href: `${SITE_URL}/forgot-password` },
			after: [`Need help? Email ${supportLink}.`],
		},
	},
	{
		// goes to the old address, whose owner can no longer reset the password, so it points to support
		file: 'email-changed.html',
		dashboard: 'Email address changed',
		subject: 'Your Baileys Analytics email was changed',
		content: {
			preheader: "If this wasn't you, contact support now.",
			heading: 'Your email was changed',
			paragraphs: [
				'Your sign-in email was changed from {{ .OldEmail }} to {{ .Email }}. If that was you, there is nothing else to do.',
				`If it wasn't you, email ${supportLink} right away so we can secure your account.`,
			],
		},
	},
];

const outDir = join(dirname(fileURLToPath(import.meta.url)), '../../supabase/templates');
mkdirSync(outDir, { recursive: true });
for (const t of [...templates, ...notifications]) writeFileSync(join(outDir, t.file), `${renderEmail(t.content)}\n`);

const table = (rows: typeof templates) => [
	'| Dashboard template | File | Subject |',
	'|---|---|---|',
	...rows.map((t) => `| ${t.dashboard} | \`${t.file}\` | ${t.subject} |`),
];

const readme = [
	'# Supabase auth email templates',
	'',
	'Generated by `node api/scripts/render-auth-emails.mts` from the shared layout in `api/src/services/email-layout.ts`. Do not edit the html by hand; change the script or the layout and regenerate.',
	'',
	'The wordmark loads from https://baileysanalytics.com/email-wordmark.png, so deploy the site before pasting these.',
	'',
	'Paste each file into Supabase: Authentication > Email Templates, and set the subject.',
	'',
	...table(templates),
	'',
	'## Security notifications',
	'',
	'These are on the same page and are sent only when each one is turned on, so turn them on after pasting.',
	'',
	...table(notifications),
	'',
];
writeFileSync(join(outDir, 'README.md'), readme.join('\n'));
console.log(`wrote ${templates.length + notifications.length} templates to ${outDir}`);
