/**
 * Outline of the buttons around the workspace: 2px in the color of the panels, menus and
 * dialogs. The active button is a full-size fill instead.
 */
export function shellButtonClass(isActive = false): string {
  return isActive ? 'border-2 bg-clip-border' : 'border-2 border-foreground/10'
}
