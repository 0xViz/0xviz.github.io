import { useCallback, useSyncExternalStore } from 'react'
import type { PanelSettingStore } from '@/lib/panelSettingStore'

/** One panel's value of a per-panel setting; follows saves from any tab. */
export function usePanelSetting<T>(store: PanelSettingStore<T>, panelId: string): T {
  const getSnapshot = useCallback(() => store.get(panelId), [store, panelId])
  return useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot)
}
