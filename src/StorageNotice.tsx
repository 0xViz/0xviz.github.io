import { useEffect, useState, useSyncExternalStore } from 'react'
import { XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { hasFailedWrites, subscribeFailedWrites } from '@/lib/browserStorage'
import { downloadAppBackup } from './downloadAppBackup'

/** Says when changes are not being saved, or when saved data could not be read at start. */
export function StorageNotice({ damagedAtStart }: { damagedAtStart: boolean }) {
  const failed = useSyncExternalStore(subscribeFailedWrites, hasFailedWrites)
  const [damaged, setDamaged] = useState(damagedAtStart)

  useEffect(() => {
    if (!failed) return
    const warn = (event: BeforeUnloadEvent) => {
      if (hasFailedWrites()) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [failed])

  if (!failed && !damaged) return null

  return (
    <div
      role="alert"
      className="mx-4 mt-3 flex shrink-0 items-center gap-2 bg-card px-3 py-2 text-xs ring-2 ring-foreground/10 ring-inset"
    >
      <span className={failed ? 'min-w-0 flex-1 text-destructive' : 'min-w-0 flex-1'}>
        {failed
          ? 'Not saved: browser storage is full or blocked. Download a backup before you close this tab.'
          : 'Some saved data could not be read. A copy was kept and is part of the backup.'}
      </span>
      <Button type="button" variant="outline" size="sm" onClick={downloadAppBackup}>
        Download backup
      </Button>
      {!failed && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Dismiss message"
          onClick={() => setDamaged(false)}
        >
          <XIcon />
        </Button>
      )}
    </div>
  )
}
