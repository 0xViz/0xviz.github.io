import { useRef, useState } from 'react'
import { DatabaseBackupIcon, DownloadIcon, UploadIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { parseBackup, restoreBackup, type BackupData } from '@/lib/appBackup'
import { parseNotesBackup } from '@/lib/notesBackup'
import { shellButtonClass } from './shellButtonClass'
import { downloadAppBackup } from './downloadAppBackup'
import { HeaderIconTooltip } from './widgetSettings/HeaderIconTooltip'

type RestoreStep = { data: BackupData; failed?: boolean } | { error: string }

/** Backup of everything the app keeps in this browser, in the right-side bar. */
export function BackupMenu() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<RestoreStep | null>(null)

  const readFile = async (file: File) => {
    const text = await file.text().catch(() => '')
    const data = parseBackup(text)
    if (data) setStep({ data })
    else if (parseNotesBackup(text)) {
      setStep({ error: 'This file holds only notes. Add it from the menu of a Notes panel.' })
    } else setStep({ error: 'This file is not a 0xViz backup.' })
  }

  return (
    <>
      <DropdownMenu>
        <HeaderIconTooltip label="Backup" side="left">
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className={shellButtonClass()}
              aria-label="Backup"
            >
              <DatabaseBackupIcon />
            </Button>
          </DropdownMenuTrigger>
        </HeaderIconTooltip>
        <DropdownMenuContent side="left" align="end" className="w-auto min-w-0">
          <DropdownMenuItem onSelect={downloadAppBackup}>
            <DownloadIcon />
            Download backup
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => inputRef.current?.click()}>
            <UploadIcon />
            Restore from backup…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        aria-label="Backup file"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void readFile(file)
        }}
      />
      <Dialog open={step !== null} onOpenChange={() => setStep(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{step && 'error' in step ? 'Cannot restore' : 'Restore backup?'}</DialogTitle>
            <DialogDescription>
              {step && 'error' in step
                ? step.error
                : 'Workspaces, charts, drawings, notes and themes in this browser are replaced by the ones in the backup.'}
            </DialogDescription>
          </DialogHeader>
          {step && 'failed' in step && (
            <p role="alert" className="text-destructive">
              The backup does not fit in browser storage. Nothing was changed.
            </p>
          )}
          <DialogFooter>
            {step && 'data' in step ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="sm:mr-auto"
                  onClick={downloadAppBackup}
                >
                  Download current
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setStep(null)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (restoreBackup(localStorage, step.data)) window.location.reload()
                    else setStep({ data: step.data, failed: true })
                  }}
                >
                  Replace
                </Button>
              </>
            ) : (
              <Button type="button" variant="outline" size="sm" onClick={() => setStep(null)}>
                Close
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
