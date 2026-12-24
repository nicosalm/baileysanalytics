// every dialog, confirmation and side sheet draws its frame from here
export const dialogStyles = {
  scrim:
    'fixed inset-0 z-50 bg-scrim data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
  surface: 'rounded-xl border border-border bg-card text-card-foreground shadow-float outline-none',
  title: 'text-lg leading-tight font-semibold tracking-tight',
  // the buttons sit on their own band along the bottom edge, stacked on phones with the main one on top
  footer:
    '-mx-4 -mb-4 mt-1 flex flex-col-reverse gap-2 rounded-b-xl border-t border-border bg-background px-4 py-4 sm:-mx-6 sm:-mb-6 sm:flex-row sm:items-center sm:justify-end sm:px-6',
  close:
    'grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4',
  // on phones a large dialog rises from the bottom edge and uses the full width
  sheet:
    'max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:data-[state=closed]:zoom-out-100 max-sm:data-[state=open]:zoom-in-100 max-sm:data-[state=closed]:slide-out-to-bottom-10 max-sm:data-[state=open]:slide-in-from-bottom-10',
} as const
