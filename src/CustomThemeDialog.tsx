import { useEffect, useState } from 'react'
import { Trash2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ColorOpacityField } from '@/widgetSettings/ColorOpacityField'
import {
  CHART_SETTINGS_DIALOG_BODY_CLASS,
  CHART_SETTINGS_DIALOG_CONTENT_CLASS,
  CHART_SETTINGS_DIALOG_OVERLAY_CLASS,
} from '@/widgetSettings/chartSettingsDialogLayout'
import {
  CUSTOM_THEME_NAME_MAX_LENGTH,
  sanitizeCustomThemeName,
  type CustomTheme,
  type CustomThemePalette,
} from './customThemes'
import {
  activeTheme,
  applyTheme,
  DEFAULT_THEME,
  isBuiltInTheme,
  previewPalette,
} from './themeStorage'

type CustomThemeDialogProps = {
  theme: CustomTheme
  isNew: boolean
  returnFocusId: string
  onClose: () => void
  onSave: (theme: CustomTheme) => void
  onDelete: (theme: CustomTheme) => void
}

const COLOR_FIELDS: ReadonlyArray<{ id: keyof CustomThemePalette; label: string }> = [
  { id: 'background', label: 'Background' },
  { id: 'card', label: 'Panels' },
  { id: 'text', label: 'Text' },
  { id: 'accent', label: 'Accent' },
]

/** Name and four colors of a user's theme, shown on the page while they are edited. */
export function CustomThemeDialog({
  theme,
  isNew,
  returnFocusId,
  onClose,
  onSave,
  onDelete,
}: CustomThemeDialogProps) {
  const [name, setName] = useState(theme.name)
  const [colors, setColors] = useState(theme.colors)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const savedName = sanitizeCustomThemeName(name)

  useEffect(() => {
    previewPalette(isBuiltInTheme(theme.base) ? theme.base : DEFAULT_THEME, colors)
  }, [theme.base, colors])

  // Closing in any way puts the saved palette back; after a save or delete that is the new one.
  useEffect(() => () => applyTheme(activeTheme()), [])

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={CHART_SETTINGS_DIALOG_CONTENT_CLASS}
        overlayClassName={CHART_SETTINGS_DIALOG_OVERLAY_CLASS}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          document.getElementById(returnFocusId)?.focus()
        }}
      >
        <DialogHeader className="shrink-0">
          <DialogTitle>{isNew ? 'New theme' : 'Edit theme'}</DialogTitle>
          <DialogDescription>
            {isNew
              ? 'Starts as a copy of the current theme.'
              : 'Lines and gray tones follow these colors.'}
          </DialogDescription>
        </DialogHeader>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault()
            // The color picker's own HEX form bubbles up here through the React tree.
            if (event.target !== event.currentTarget || !savedName) return
            onSave({ ...theme, name: savedName, colors })
            onClose()
          }}
        >
          <div className={CHART_SETTINGS_DIALOG_BODY_CLASS}>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="custom-theme-name">Name</FieldLabel>
              <Input
                id="custom-theme-name"
                value={name}
                maxLength={CUSTOM_THEME_NAME_MAX_LENGTH}
                autoComplete="off"
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
            <FieldGroup className="grid grid-cols-2 gap-x-6 gap-y-2">
              {COLOR_FIELDS.map(({ id, label }) => (
                <ColorOpacityField
                  key={id}
                  id={`custom-theme-${id}`}
                  label={label}
                  color={colors[id]}
                  showOpacity={false}
                  onColorChange={(color) => setColors((current) => ({ ...current, [id]: color }))}
                />
              ))}
            </FieldGroup>
          </div>
          <DialogFooter className="shrink-0">
            {!isNew && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="sm:mr-auto"
                onClick={() => {
                  if (!confirmDelete) {
                    setConfirmDelete(true)
                    return
                  }
                  onDelete(theme)
                  onClose()
                }}
              >
                <Trash2Icon data-icon="inline-start" />
                {confirmDelete ? 'Click again to delete' : 'Delete'}
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!savedName}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
