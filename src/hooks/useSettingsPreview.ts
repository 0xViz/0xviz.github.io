import { useEffect, useEffectEvent, useRef } from 'react'
import { previewSettings } from '@/lib/settingsPreview'

/** One update per frame is enough while a slider or color picker is dragged. */
const PREVIEW_DELAY_MS = 16

/**
 * Shows a settings dialog's draft on the chart while it is edited.
 *
 * `apply` sends the current draft through the normal update path. Closing the
 * dialog in any way puts the saved look back; the returned `save` does that
 * first and then runs `apply` for real, so only the final draft is stored.
 */
export function useSettingsPreview(
  draft: unknown,
  apply: () => void,
  delayMs: number = PREVIEW_DELAY_MS,
): () => void {
  const undoRef = useRef<(() => void) | null>(null)
  const shownDraftRef = useRef(draft)

  const undo = () => {
    undoRef.current?.()
    undoRef.current = null
  }
  const show = useEffectEvent(() => {
    undo()
    undoRef.current = previewSettings(apply)
  })

  useEffect(() => {
    if (shownDraftRef.current === draft) return
    const timer = setTimeout(() => {
      shownDraftRef.current = draft
      show()
    }, delayMs)
    return () => clearTimeout(timer)
  }, [draft, delayMs])

  useEffect(
    () => () => {
      undoRef.current?.()
      undoRef.current = null
    },
    [],
  )

  return () => {
    undo()
    apply()
  }
}
