import { useState } from 'react'
import { PaletteIcon, PencilIcon, PlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { copyThemeColors, deleteThemeColors } from '@/lib/themeColors'
import { resolveThemeCssColor } from '@/lib/resolveCssColor'
import {
  createCustomThemeId,
  deleteCustomTheme,
  findCustomTheme,
  loadCustomThemes,
  nextCustomThemeName,
  saveCustomTheme,
  type CustomTheme,
} from './customThemes'
import { CustomThemeDialog } from './CustomThemeDialog'
import { shellButtonClass } from './shellButtonClass'
import {
  applyTheme,
  DEFAULT_THEME,
  isBuiltInTheme,
  THEME_LABELS,
  THEMES,
  type Theme,
} from './themeStorage'

type ThemeSelectProps = {
  value: Theme
  onChange: (theme: Theme) => void
}

const TRIGGER_ID = 'theme-select-trigger'

/** `#rrggbb` of a theme token on the page. */
function tokenHex(token: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token)
  const channels = resolveThemeCssColor(value, '#808080').match(/[\d.]+/g) ?? []
  return `#${[0, 1, 2]
    .map((i) => Math.round(Number(channels[i] ?? 128)).toString(16).padStart(2, '0'))
    .join('')}`
}

/** A new theme starts as a copy of the one in use. */
function copyOfTheme(theme: Theme): CustomTheme {
  return {
    id: createCustomThemeId(),
    name: nextCustomThemeName(loadCustomThemes()),
    base: isBuiltInTheme(theme) ? theme : (findCustomTheme(theme)?.base ?? DEFAULT_THEME),
    colors: {
      background: tokenHex('--background'),
      card: tokenHex('--card'),
      text: tokenHex('--foreground'),
      accent: tokenHex('--primary'),
    },
  }
}

export function ThemeSelect({ value, onChange }: ThemeSelectProps) {
  const [customThemes, setCustomThemes] = useState(loadCustomThemes)
  const [edited, setEdited] = useState<{ theme: CustomTheme; isNew: boolean } | null>(null)

  const save = (theme: CustomTheme) => {
    if (edited?.isNew) copyThemeColors(value, theme.id)
    saveCustomTheme(theme)
    applyTheme(theme.id)
    setCustomThemes(loadCustomThemes())
    onChange(theme.id)
  }

  const remove = ({ id, base }: CustomTheme) => {
    deleteCustomTheme(id)
    setCustomThemes(loadCustomThemes())
    if (value === id) {
      const next = isBuiltInTheme(base) ? base : DEFAULT_THEME
      applyTheme(next)
      onChange(next)
    }
    deleteThemeColors(id)
  }

  return (
    <>
      <DropdownMenu
        onOpenChange={(open) => {
          // Another tab can have added or removed one.
          if (open) setCustomThemes(loadCustomThemes())
        }}
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                id={TRIGGER_ID}
                variant="outline"
                size="icon-sm"
                className={shellButtonClass()}
                aria-label="Choose theme"
              >
                <PaletteIcon />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>Choose theme</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end" className="w-auto min-w-0">
          <DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(next as Theme)}>
            {THEMES.map((id) => (
              <DropdownMenuRadioItem key={id} value={id}>
                {THEME_LABELS[id]}
              </DropdownMenuRadioItem>
            ))}
            {customThemes.length > 0 && <DropdownMenuSeparator />}
            {customThemes.map((theme) => (
              <div key={theme.id} className="flex items-center gap-0.5">
                <DropdownMenuRadioItem value={theme.id} className="min-w-0 flex-1">
                  <span className="max-w-40 truncate">{theme.name}</span>
                </DropdownMenuRadioItem>
                <DropdownMenuItem
                  className="size-7 shrink-0 justify-center p-0"
                  aria-label={`Edit ${theme.name}`}
                  onSelect={() => setEdited({ theme, isNew: false })}
                >
                  <PencilIcon />
                </DropdownMenuItem>
              </div>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setEdited({ theme: copyOfTheme(value), isNew: true })}>
            <PlusIcon />
            New theme
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {edited && (
        <CustomThemeDialog
          theme={edited.theme}
          isNew={edited.isNew}
          returnFocusId={TRIGGER_ID}
          onClose={() => setEdited(null)}
          onSave={save}
          onDelete={remove}
        />
      )}
    </>
  )
}
