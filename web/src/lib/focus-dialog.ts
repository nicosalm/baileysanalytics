// focus the dialog itself when it opens, so it doesn't start with a ring around its close button
export const focusDialog = (event: Event) => {
  event.preventDefault()
  if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus()
}
