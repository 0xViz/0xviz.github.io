import { createContext, useContext } from 'react'

/** Adds a widget in the free place closest to the panel that asks for it. */
export type AddWidgetNear = (templateId: string, panelId: string) => void

export const AddWidgetContext = createContext<AddWidgetNear | null>(null)

export function useAddWidgetNear(): AddWidgetNear {
  const addWidget = useContext(AddWidgetContext)
  if (!addWidget) throw new Error('useAddWidgetNear must be used within AddWidgetContext')
  return addWidget
}
