/**
 * Showing a settings change on the chart before it is saved.
 *
 * A preview goes through the same update path as `Save`, so the chart shows
 * exactly what saving would give. The path calls `saveSetting` where it would
 * write to storage: during a preview nothing is written and the way back is
 * remembered instead.
 */
type Mode = 'save' | 'preview' | 'undo'

let mode: Mode = 'save'
let undoSteps: (() => void)[] = []

function runIn(next: Mode, run: () => void): void {
  const previous = mode
  mode = next
  try {
    run()
  } finally {
    mode = previous
  }
}

/** Write a setting, or remember how to undo it while it is only a preview. */
export function saveSetting(write: () => void, undo: () => void): void {
  if (mode === 'save') write()
  else if (mode === 'preview') undoSteps.push(undo)
}

/** Apply a change without saving it. The result puts everything back, once. */
export function previewSettings(apply: () => void): () => void {
  const steps: (() => void)[] = []
  undoSteps = steps
  runIn('preview', apply)
  return () => {
    const pending = steps.splice(0).reverse()
    runIn('undo', () => {
      for (const step of pending) step()
    })
  }
}

/** Show values that are already stored: nothing is written and there is nothing to undo. */
export function showStoredSettings(apply: () => void): void {
  runIn('undo', apply)
}
