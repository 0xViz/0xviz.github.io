import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const UNDO_KEYS = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘Z' : 'Ctrl+Z'

const GROUPS: ReadonlyArray<{ title: string; rows: ReadonlyArray<[action: string, how: string]> }> = [
  {
    title: 'Workspaces and screens',
    rows: [
      ['Rename a workspace or screen', 'Double-click its button'],
      ['Delete or restore a workspace', 'Right-click its button'],
      ['Go to screen 1–9', 'm, then 1–9'],
    ],
  },
  {
    title: 'Panels',
    rows: [
      ['Fill the screen, or go back', 'Double-click the panel header'],
      ['Move or resize without dragging', 'Right-click the panel header'],
    ],
  },
  {
    title: 'Charts',
    rows: [
      ['Settings of a drawing or indicator', 'Double-click it'],
      ['Delete the selected drawing', 'Delete'],
      ['Bring back a deleted drawing', UNDO_KEYS],
      ['Scale time and price together', 'Right-click and drag'],
      ['Reset an axis', 'Double-click the axis'],
    ],
  },
]

/** What the app does besides plain clicks, opened from the About menu. */
export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Shortcuts</DialogTitle>
          <DialogDescription>Mouse and keyboard</DialogDescription>
        </DialogHeader>
        {GROUPS.map(({ title, rows }) => (
          <section key={title} className="flex flex-col gap-1">
            <h3 className="font-medium text-muted-foreground">{title}</h3>
            <dl className="flex flex-col gap-1">
              {rows.map(([action, how]) => (
                <div key={action} className="flex justify-between gap-4">
                  <dt>{action}</dt>
                  <dd className="shrink-0 text-right text-muted-foreground">{how}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </DialogContent>
    </Dialog>
  )
}
