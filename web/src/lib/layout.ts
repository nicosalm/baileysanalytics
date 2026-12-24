// the spacing every page shares, so edges line up from one widget, dialog or page to the next.
// lib/layout.test.ts fails when a card sets its own inset
export const PAGE_COLUMN = 'mx-auto w-full max-w-7xl px-4 md:px-6'
export const APP_MAIN = `${PAGE_COLUMN} flex-1 py-6 md:py-8`

// inside a dialog a card lies flat; on a page it casts a short shadow
export const CARD_FLAT = 'rounded-lg border border-border bg-card'
export const CARD = `${CARD_FLAT} shadow-sm`
export const CARD_X = 'px-4 sm:px-6'
export const CARD_INSET = 'p-4 sm:p-6'
export const CARD_HEADER = `${CARD_X} py-4`
export const CARD_FOOTER = `${CARD_X} pb-4`
// a card that is the whole page or dialog, such as sign-in notices and setup steps
export const NOTICE_INSET = 'p-6 sm:p-8'
// two cards side by side, the wider one first. a page that uses it more than once keeps one line down the middle
export const CARD_SPLIT = 'grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]'
