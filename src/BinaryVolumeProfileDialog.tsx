import { useState } from 'react'
import type { BinaryVolumeProfileSettings } from '@/binaryWidgetSettings'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useSettingsPreview } from '@/hooks/useSettingsPreview'
import { PROFILE_CANDLES } from '@/lib/binaryVolumeProfile'
import {
  CHART_SETTINGS_DIALOG_BODY_CLASS,
  CHART_SETTINGS_DIALOG_CONTENT_CLASS,
  CHART_SETTINGS_DIALOG_OVERLAY_CLASS,
} from '@/widgetSettings/chartSettingsDialogLayout'

/** Every new number can load older candles, so wait until typing pauses. */
const PREVIEW_DELAY_MS = 500

/** Settings of the volume profile of 15min Binary Zoom. */
export function BinaryVolumeProfileDialog({
  open,
  settings,
  returnFocusId,
  onOpenChange,
  onSave,
}: {
  open: boolean
  settings: BinaryVolumeProfileSettings
  returnFocusId: string
  onOpenChange: (open: boolean) => void
  onSave: (settings: BinaryVolumeProfileSettings) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={CHART_SETTINGS_DIALOG_CONTENT_CLASS}
        overlayClassName={CHART_SETTINGS_DIALOG_OVERLAY_CLASS}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          document.getElementById(returnFocusId)?.focus()
        }}
      >
        <DialogHeader className="shrink-0">
          <DialogTitle>Volume Profile settings</DialogTitle>
          <DialogDescription>
            How much was traded at each price during the last 15-minute candles.
          </DialogDescription>
        </DialogHeader>
        {open && <Body settings={settings} onClose={() => onOpenChange(false)} onSave={onSave} />}
      </DialogContent>
    </Dialog>
  )
}

function Body({
  settings,
  onClose,
  onSave,
}: {
  settings: BinaryVolumeProfileSettings
  onClose: () => void
  onSave: (settings: BinaryVolumeProfileSettings) => void
}) {
  // The saved settings: the prop itself follows the preview.
  const [saved] = useState(settings)
  const [draft, setDraft] = useState(String(settings.candles))
  const save = useSettingsPreview(
    draft,
    () => onSave({ ...saved, candles: draft.trim() === '' ? saved.candles : Number(draft) }),
    PREVIEW_DELAY_MS,
  )
  return (
    <>
      <div className={CHART_SETTINGS_DIALOG_BODY_CLASS}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="binary-volume-profile-candles">Number of 15m candles</FieldLabel>
            <Input
              id="binary-volume-profile-candles"
              type="number"
              inputMode="numeric"
              min={PROFILE_CANDLES.min}
              max={PROFILE_CANDLES.max}
              step={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <FieldDescription>
              The chart shows the same number, as far as they fit. The candle of the current round
              counts too: 16 are the last 4 hours, and {PROFILE_CANDLES.max} (one day) are the most.
            </FieldDescription>
          </Field>
        </FieldGroup>
      </div>
      <DialogFooter className="shrink-0">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            save()
            onClose()
          }}
        >
          Save
        </Button>
      </DialogFooter>
    </>
  )
}
