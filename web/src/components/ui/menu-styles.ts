// open menus keep this far from the edge of the screen
export const MENU_SCREEN_GAP = 8

// every menu shares these, whether it opens from a dropdown, a select, a filter or the search
export const menuStyles = {
  surface: 'rounded-xl border border-border bg-popover text-popover-foreground shadow-lifted',
  inset: 'p-1.5',
  // a band across the top that says what the menu belongs to
  header: '-mx-1.5 -mt-1.5 mb-1.5 border-b border-border bg-tint px-4 py-2.5',
  item: 'relative flex w-full cursor-pointer select-none items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent [&_svg]:shrink-0',
  label: 'px-2.5 pt-1.5 pb-1 text-xs font-medium text-muted-foreground',
  separator: '-mx-1.5 my-1.5 h-px bg-border',
} as const
