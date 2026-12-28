import { useCallback, useEffect, useRef, useState } from 'react'

const MESSAGE_MS = 8_000

type DeletedEntry = { label: string; restore: () => void }

/**
 * The drawings deleted from one open chart, brought back one by one, the last deleted first. The
 * message on the chart leaves by itself; the shortcut and the Tools menu keep working after it.
 */
export function useDeletedDrawings() {
  const entriesRef = useRef<DeletedEntry[]>([])
  const [lastLabel, setLastLabel] = useState<string | null>(null)
  /** A new object per deletion, so the time starts again for each one. */
  const [message, setMessage] = useState<{ label: string } | null>(null)

  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(null), MESSAGE_MS)
    return () => window.clearTimeout(timer)
  }, [message])

  const remember = useCallback((entries: DeletedEntry[]) => {
    const last = entries.at(-1)
    if (!last) return
    entriesRef.current = [...entriesRef.current, ...entries]
    setLastLabel(last.label)
    setMessage({ label: last.label })
  }, [])

  /** Whether there was a drawing to bring back. */
  const undo = useCallback((): boolean => {
    const entry = entriesRef.current.at(-1)
    if (!entry) return false
    entriesRef.current = entriesRef.current.slice(0, -1)
    entry.restore()
    setLastLabel(entriesRef.current.at(-1)?.label ?? null)
    setMessage(null)
    return true
  }, [])

  const dismiss = useCallback(() => setMessage(null), [])

  return { lastLabel, messageLabel: message?.label ?? null, remember, undo, dismiss }
}
