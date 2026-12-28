import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { WORKSPACE_NAME_MAX_LENGTH } from './lib/workspaceModel'

type NameInputProps = {
  'aria-label': string
  name: string
  defaultName: string
  onSubmit: (name: string) => void
}

/** Enter and leaving the field save, Esc (handled by the popover) discards. */
export function NameInput({
  'aria-label': ariaLabel,
  name,
  defaultName,
  onSubmit,
}: NameInputProps) {
  const [draft, setDraft] = useState(name)

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(draft)
      }}
    >
      <Input
        autoFocus
        aria-label={ariaLabel}
        placeholder={defaultName}
        maxLength={WORKSPACE_NAME_MAX_LENGTH}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={() => onSubmit(draft)}
      />
    </form>
  )
}
