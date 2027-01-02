import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  GridLayout,
  getCompactor,
  type Layout,
  type LayoutItem,
} from 'react-grid-layout'
import { LockIcon, LockOpenIcon, MoveIcon, XIcon } from 'lucide-react'
import 'react-grid-layout/css/styles.css'
import 'react-resizable/css/styles.css'
import './App.css'
import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { PanelHeaderControls } from './PanelHeaderControls'
import { panelHeaderSlotId } from './lib/panelHeaderSlot'
import { ScreenButton } from './ScreenButton'
import { COLS, ROW_HEIGHT, breakpointFromWidth, type BreakpointKey } from './breakpoints'
import {
  WORKSPACE_STORAGE_KEY,
  appendPanel,
  appendPanelClone,
  appendPanelNear,
  arrangeLayout,
  addExampleWorkspace,
  createWorkspace,
  deleteWorkspace,
  prepareExampleWorkspace,
  restoreDeletedWorkspace,
  loadWorkspaces,
  reloadWorkspaces,
  renameScreen,
  renameWorkspace,
  removePanel,
  saveWorkspaceChangeOrKeepPrevious,
  reopenPanel,
  trySaveWorkspaces,
  selectWorkspace,
  updateWorkspaceState,
  type WorkspaceStore,
} from './layoutStorage'
import { WorkspaceSwitcher } from './WorkspaceSwitcher'
import { cn } from '@/lib/utils'
import { useGridWidth } from './lib/useGridWidth'
import { copyPanelSettings } from './lib/clonePanel'
import {
  forgetClosedPanel,
  loadClosedPanels,
  rememberClosedPanel,
  type ClosedPanel,
} from './lib/closedPanels'
import { createPanelInstance, panelDisplayTitle, resolvePanelInstance } from './panels'
import {
  getWidgetDefinitionForInstance,
  widgetHasHeaderControls,
  type WidgetDefinition,
} from '@/widgets/registry'
import { WidgetSettingsProvider } from './context/WidgetSettingsContext'
import { AddWidgetContext } from './context/addWidgetContextValue'
import { WorkspaceScopeProvider } from './context/WorkspaceScopeContext'
import { shellButtonClass } from './shellButtonClass'
import { AboutMenu } from './AboutMenu'
import { ArrangePanelBar } from './ArrangePanelBar'
import { BackupMenu } from './BackupMenu'
import { PanelHeaderMenu, type PanelHeaderMenuPlace } from './PanelHeaderMenu'
import { StorageNotice } from './StorageNotice'
import { ThemeSelect } from './ThemeSelect'
import { TourGuide } from './TourGuide'
import { EmptyWorkspaceMenu, WidgetSelect } from './WidgetSelect'
import { applyTheme, loadTheme, saveTheme, type Theme } from './themeStorage'
import { writeStorage } from './lib/browserStorage'
import { TOUR_STORAGE_KEY, shouldOfferTour } from './lib/tour'
import {
  arrangePanel,
  scrollTopToShow,
  type ArrangeAction,
  type ArrangeDirection,
} from './lib/arrangePanel'
import {
  gridRowAt,
  fillScreenRect,
  GRID_MARGIN,
  loadFilledPanel,
  samePlace,
  saveFilledPanel,
  toggleFilled,
  type PanelRect,
} from './lib/fillScreen'
import {
  completeStack,
  loadPanelStacks,
  PANEL_STACK_STORAGE_KEY,
  panelsAbove,
  raisePanel,
  savePanelStacks,
} from './lib/panelStack'
import {
  createScreenNavigationSequenceHandler,
  createWorkspaceScreenNavigationIntent,
  readStoredWorkspaceScreenIndex,
  resolveLockedWorkspaceScreenScrollTop,
  resolveNearestWorkspaceScreenIndex,
  resolveScreenLockAlignmentScreenIndex,
  resolveWorkspaceScreenExtentHeight,
  resolveWorkspaceScreenScrollTop,
  resolveWorkspaceScreenStorage,
  saveWorkspaceScreenIndex,
  scrollToWorkspaceScreenAtIndex,
  WORKSPACE_SCREEN_PERSIST_DEBOUNCE_MS,
  type WorkspaceScreenNavigationIntent,
} from './screenNavigationShortcuts'

/** Sub-pixel scroll offsets are treated as aligned so Screen Lock never fights the browser. */
const WORKSPACE_LOCK_ALIGNMENT_TOLERANCE_PX = 0.5

const SCREEN_LOCK_LABELS = {
  off: 'Screen Lock off — lock workspace scrolling to the active screen',
  on: 'Screen Lock on — unlock workspace scrolling',
} as const

const HEADER_SCREEN_INDEXES = [0, 1, 2, 3, 4] as const
const HEADER_SCREEN_NUMERALS = ['I', 'II', 'III', 'IV', 'V'] as const

const RESIZE_HANDLES = ['s', 'w', 'e', 'n', 'sw', 'nw', 'se', 'ne'] as const
const OVERLAP_COMPACTOR = getCompactor(null, true)
const GRID_CONFIGS = {
  lg: gridConfig('lg'),
  md: gridConfig('md'),
  sm: gridConfig('sm'),
}
/** Space the bar of a panel being arranged takes at the bottom of the workspace. */
const ARRANGE_BAR_HEIGHT = 120
/** Stable empty fallback so `focusOrder` keeps its identity for a workspace without stacking state. */
const EMPTY_PANEL_IDS: string[] = []

function gridConfig(breakpoint: BreakpointKey) {
  return {
    cols: COLS[breakpoint],
    rowHeight: ROW_HEIGHT,
    margin: [GRID_MARGIN, GRID_MARGIN] as const,
  }
}

/**
 * Widget body, memoized by the identity of its two props.
 *
 * A react-grid-layout drag or resize emits a layout change per frame, and `handleLayoutChange` /
 * `persistLayoutInteraction` store it per frame, so `App` re-renders on every mouse move. The body
 * props (`definition.component` from the registry, `panelId`, `headerSettings`) never change during
 * that, so without this memo every panel body was re-rendered several times per mouse move and dominated the interaction. Measured on the
 * issue #200 workload (2 BTC charts and 4 smaller panels): the drag re-rendered
 * the BTC chart bodies 386 times and the header controls 1158 times, and 10 drag stops accumulated
 * ~1.9 s of long tasks; with the memo neither body renders at all during a drag or resize and 10 drag
 * stops no longer produce a single long task.
 *
 * Context reads still reach the body: `WorkspaceScopeProvider` and `WidgetSettingsProvider` updates
 * pierce `memo`, so a workspace switch or a settings change still re-renders exactly the panels that
 * consume them.
 */
const PanelWidgetBody = memo(function PanelWidgetBody({
  component: WidgetBody,
  panelId,
  headerSettings,
}: {
  component: WidgetDefinition['component']
  panelId: string
  headerSettings: WidgetDefinition['headerSettings']
}) {
  return <WidgetBody panelId={panelId} headerSettings={headerSettings} />
})

/**
 * Panel header controls, memoized by `panelId` (`onClone` is stable).
 *
 * The controls re-read their widget settings from `WidgetSettingsContext`, whose value changes only
 * when a panel registers or bumps its settings, so a workspace layout update never changes what they
 * render. Memoizing keeps the dropdown triggers out of the per-frame `App` re-render as well.
 */
const MemoPanelHeaderControls = memo(PanelHeaderControls)

function App({ damagedAtStart = false }: { damagedAtStart?: boolean }) {
  const { width, containerRef } = useGridWidth()
  const breakpoint = breakpointFromWidth(width)
  const [workspaces, setWorkspaces] = useState<WorkspaceStore>(loadWorkspaces)
  const [theme, setTheme] = useState<Theme>(loadTheme)
  // Read before this visit writes anything. `run` remounts the tour when it is started again.
  const [tour, setTour] = useState<{ isInvitation: boolean; run: number } | null>(() =>
    shouldOfferTour(localStorage) ? { isInvitation: true, run: 0 } : null,
  )
  const [screenLock, setScreenLock] = useState(false)
  const [workspaceViewportHeight, setWorkspaceViewportHeight] = useState(0)
  // Screen this tab was on before the refresh, read once; `null` on a first visit or a bad value.
  const [initialScreenIndex] = useState(() =>
    readStoredWorkspaceScreenIndex(resolveWorkspaceScreenStorage()),
  )
  const [activeScreenIndex, setActiveScreenIndex] = useState(initialScreenIndex ?? 0)
  const activeScreenIndexRef = useRef(initialScreenIndex ?? 0)
  const pendingScreenNavigationRef = useRef<WorkspaceScreenNavigationIntent | null>(null)
  const lockedScrollTopRef = useRef(0)
  const screenRestorePendingRef = useRef(true)
  const lastPersistedScreenIndexRef = useRef<number | null>(initialScreenIndex)

  const activeWorkspaceId = workspaces.activeWorkspaceId
  // `loadWorkspaces` and every store mutation keep at least one workspace.
  const { state: workspace, screenNames } =
    workspaces.workspaces.find((entry) => entry.id === activeWorkspaceId) ??
    workspaces.workspaces[0]

  // Stacking order is per workspace, so z-index never leaks from one workspace into another.
  const [panelStacks, setPanelStacks] = useState(loadPanelStacks)
  const panelStack = panelStacks[activeWorkspaceId] ?? EMPTY_PANEL_IDS
  const stackOrder = useMemo(
    () =>
      completeStack(panelStack, workspace.activePanels).filter((id) =>
        workspace.activePanels.includes(id),
      ),
    [panelStack, workspace.activePanels],
  )

  // Grid callbacks are guarded with the workspace they belong to: a layout change or a
  // drag/resize stop that started in the previously active workspace must never be persisted
  // into the newly activated one.
  const activeWorkspaceIdRef = useRef(activeWorkspaceId)
  const interactionWorkspaceIdRef = useRef(activeWorkspaceId)

  useEffect(() => {
    activeWorkspaceIdRef.current = activeWorkspaceId
  }, [activeWorkspaceId])

  // Latest store for the `storage` listener, which runs outside the render pass.
  const workspacesRef = useRef(workspaces)
  useEffect(() => {
    workspacesRef.current = workspaces
  }, [workspaces])

  // Another tab writes the same `0xdeck-workspace` key. Re-read it so this tab adopts workspaces
  // created elsewhere instead of rendering (and later saving) a stale list, while keeping its own
  // active workspace and its not-yet-persisted edits.
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== WORKSPACE_STORAGE_KEY) return
      setWorkspaces(reloadWorkspaces(workspacesRef.current))
    }
    const handleStackStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === PANEL_STACK_STORAGE_KEY) {
        setPanelStacks(loadPanelStacks())
      }
    }

    window.addEventListener('storage', handleStorage)
    window.addEventListener('storage', handleStackStorage)
    return () => {
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('storage', handleStackStorage)
    }
  }, [])

  useEffect(() => {
    applyTheme(theme)
    saveTheme(theme)
  }, [theme])

  const isTourOffered = tour?.isInvitation === true
  useEffect(() => {
    if (isTourOffered) writeStorage(TOUR_STORAGE_KEY, 'open')
  }, [isTourOffered])

  const handleStartTour = useCallback(() => {
    setTour((prev) => ({ isInvitation: false, run: (prev?.run ?? 0) + 1 }))
  }, [])

  const handleFinishTour = useCallback(() => writeStorage(TOUR_STORAGE_KEY, 'closed'), [])

  const handleCloseTour = useCallback(() => {
    writeStorage(TOUR_STORAGE_KEY, 'closed')
    setTour(null)
  }, [])

  // Viewport height of the workspace scroller drives the virtual 9-screen scroll extent and the
  // Screen Lock alignment. Observing it keeps both correct on window/viewport resize. The initial
  // measurement does not need the observer, so it runs even where ResizeObserver is unavailable.
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const measure = () => setWorkspaceViewportHeight(container.clientHeight)
    measure()
    if (typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(measure)
    observer.observe(container)
    return () => observer.disconnect()
  }, [containerRef])

  // Stores the active screen index of this tab. `lastPersistedScreenIndexRef` is updated even when
  // storage refuses the write so the scroll listener does not retry on every settle.
  const persistScreenIndex = useCallback((screenIndex: number) => {
    lastPersistedScreenIndexRef.current = screenIndex
    saveWorkspaceScreenIndex(resolveWorkspaceScreenStorage(), screenIndex)
  }, [])

  // Restore the screen this tab was on before the refresh, exactly once and after the viewport
  // measurement produced the virtual 9-screen extent: the scroller must already be tall enough to
  // hold the target, otherwise the browser clamps the offset to 0 and the screen would be lost. A
  // pending `m` + digit jump outranks the stored screen, so a restore never overwrites one.
  useEffect(() => {
    if (!screenRestorePendingRef.current) return
    if (workspaceViewportHeight <= 0) return
    const container = containerRef.current
    if (!container) return

    screenRestorePendingRef.current = false
    if (initialScreenIndex === null) return
    if (pendingScreenNavigationRef.current !== null) return

    const targetTop = resolveLockedWorkspaceScreenScrollTop(container, initialScreenIndex)
    if (targetTop === null) return

    // The index must follow the restored offset, or toggling Screen Lock ON afterwards would align
    // to Screen 1 instead of the restored screen.
    activeScreenIndexRef.current = initialScreenIndex
    setActiveScreenIndex(initialScreenIndex)
    lockedScrollTopRef.current = targetTop
    if (Math.abs(container.scrollTop - targetTop) <= WORKSPACE_LOCK_ALIGNMENT_TOLERANCE_PX) return
    container.scrollTop = targetTop
  }, [containerRef, initialScreenIndex, workspaceViewportHeight])

  // Manual scrolling (wheel, trackpad, scrollbar, keyboard), the tail of an `m` + digit smooth jump
  // and a Screen Lock re-alignment all end on a screen: store the nearest one so a refresh reopens
  // the tab there. The write is debounced and skipped when the index did not change, so switching
  // workspaces — which keeps the current offset — never rewrites the key.
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let timeoutId: ReturnType<typeof setTimeout> | null = null

    const storeSettledScreen = () => {
      timeoutId = null
      const screenIndex = resolveNearestWorkspaceScreenIndex(container, container.scrollTop)
      activeScreenIndexRef.current = screenIndex
      setActiveScreenIndex(screenIndex)
      if (screenIndex === lastPersistedScreenIndexRef.current) return
      persistScreenIndex(screenIndex)
    }

    const handleScroll = () => {
      if (timeoutId !== null) clearTimeout(timeoutId)
      timeoutId = setTimeout(storeSettledScreen, WORKSPACE_SCREEN_PERSIST_DEBOUNCE_MS)
    }

    container.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      container.removeEventListener('scroll', handleScroll)
      if (timeoutId !== null) clearTimeout(timeoutId)
    }
  }, [containerRef, persistScreenIndex])

  const alignLockedWorkspace = useCallback(
    (screenIndex: number) => {
      const container = containerRef.current
      if (!container) return
      const targetTop = resolveLockedWorkspaceScreenScrollTop(container, screenIndex)
      if (targetTop === null) return
      lockedScrollTopRef.current = targetTop
      if (Math.abs(container.scrollTop - targetTop) <= WORKSPACE_LOCK_ALIGNMENT_TOLERANCE_PX) return
      container.scrollTo({ top: targetTop, behavior: 'auto' })
    },
    [containerRef],
  )

  // Screen Lock ON: re-align to the active screen's exact top after a viewport-height change.
  useEffect(() => {
    if (!screenLock) return
    alignLockedWorkspace(activeScreenIndexRef.current)
  }, [screenLock, workspaceViewportHeight, alignLockedWorkspace])

  // Screen Lock ON: any workspace scroll offset (wheel, trackpad, keyboard, momentum, focus scroll)
  // is reverted to the active screen's exact top, so the workspace never rests between screens.
  // Widget interactions are untouched: panel bodies and the BTC Perp chart scroll/zoom themselves.
  useEffect(() => {
    if (!screenLock) return
    const container = containerRef.current
    if (!container) return

    const settle = () => {
      const targetTop = lockedScrollTopRef.current
      if (Math.abs(container.scrollTop - targetTop) <= WORKSPACE_LOCK_ALIGNMENT_TOLERANCE_PX) return
      container.scrollTop = targetTop
    }

    settle()
    container.addEventListener('scroll', settle, { passive: true })
    return () => container.removeEventListener('scroll', settle)
  }, [screenLock, containerRef])

  const handleToggleScreenLock = useCallback(() => {
    if (!screenLock) {
      const container = containerRef.current
      if (container) {
        // An `m` + digit jump may still be animating; align to the screen it is heading to instead of
        // the intermediate offset. Otherwise toggling ON from an arbitrary offset aligns to the
        // nearest screen deterministically.
        const activeIndex = resolveScreenLockAlignmentScreenIndex(container, container.scrollTop, {
          intent: pendingScreenNavigationRef.current,
          nowMs: Date.now(),
        })
        pendingScreenNavigationRef.current = null
        activeScreenIndexRef.current = activeIndex
        setActiveScreenIndex(activeIndex)
        alignLockedWorkspace(activeIndex)
        persistScreenIndex(activeIndex)
      }
    }
    setScreenLock((prev) => !prev)
  }, [alignLockedWorkspace, containerRef, persistScreenIndex, screenLock])

  const workspaceExtentHeight = resolveWorkspaceScreenExtentHeight(workspaceViewportHeight)

  const visiblePanels = useMemo(
    () =>
      workspace.activePanels
        .map((id) => resolvePanelInstance(id))
        .filter((panel): panel is NonNullable<typeof panel> => panel !== null),
    [workspace.activePanels],
  )

  const tourView = useMemo(
    () => ({
      workspaceId: activeWorkspaceId,
      workspaceIds: workspaces.workspaces.map(({ id }) => id),
      breakpoint,
      places: Object.fromEntries(
        (workspace.layouts[breakpoint] ?? []).map(({ i, x, y, w, h }) => [i, { x, y, w, h }]),
      ),
    }),
    [activeWorkspaceId, breakpoint, workspace.layouts, workspaces.workspaces],
  )

  const persistLayoutInteraction = useCallback(
    (layout: Layout, workspaceId: string) => {
      setWorkspaces((prev) => {
        if (prev.activeWorkspaceId !== workspaceId) return prev
        const next = updateWorkspaceState(prev, workspaceId, (state) =>
          arrangeLayout(state, breakpoint, layout),
        )
        if (next === prev) return prev
        trySaveWorkspaces(next)
        return next
      })
    },
    [breakpoint],
  )

  const savePanelOrder = useCallback(
    (order: string[]) => {
      // Not read again: a drag must not parse storage, and other tabs' orders arrive as events.
      const next = { ...panelStacks, [activeWorkspaceId]: order }
      setPanelStacks(next)
      savePanelStacks(next)
    },
    [activeWorkspaceId, panelStacks],
  )

  /** On top, or directly below the panels in `above`. */
  const bringToFront = useCallback(
    (panelId: string, above?: string[]) => {
      savePanelOrder(
        raisePanel(completeStack(panelStack, workspace.activePanels), panelId, above),
      )
    },
    [panelStack, savePanelOrder, workspace.activePanels],
  )

  /** Panel being moved or resized without dragging; stored only when the user is done. */
  const [arranging, setArranging] = useState<{
    panelId: string
    rect: PanelRect
    workspaceId: string
    breakpoint: BreakpointKey
  } | null>(null)
  const [headerMenu, setHeaderMenu] = useState<PanelHeaderMenuPlace | null>(null)

  // The place belongs to one layout: another workspace or window width, or closing the panel, ends it.
  if (
    arranging &&
    (arranging.workspaceId !== activeWorkspaceId ||
      arranging.breakpoint !== breakpoint ||
      !workspace.activePanels.includes(arranging.panelId))
  ) {
    setArranging(null)
  }

  const shownLayout = useMemo(() => {
    const layout = workspace.layouts[breakpoint]
    if (!arranging) return layout
    return layout?.map((item) =>
      item.i === arranging.panelId ? { ...item, ...arranging.rect } : item,
    )
  }, [arranging, breakpoint, workspace.layouts])

  const handleStartArranging = (panelId: string) => {
    const item = workspace.layouts[breakpoint]?.find((entry) => entry.i === panelId)
    if (!item) return
    const { x, y, w, h } = item
    setArranging({ panelId, rect: { x, y, w, h }, workspaceId: activeWorkspaceId, breakpoint })
  }

  const handleArrangeStep = (action: ArrangeAction, direction: ArrangeDirection) => {
    const item = shownLayout?.find((entry) => entry.i === arranging?.panelId)
    if (!arranging || !item) return
    const rect = arrangePanel(arranging.rect, action, direction, COLS[breakpoint], item)
    setArranging({ ...arranging, rect })
    const container = containerRef.current
    if (!container || screenLock) return
    container.scrollTop = scrollTopToShow(
      rect,
      action === 'move' ? 'top' : 'bottom',
      container.scrollTop,
      container.clientHeight,
      ARRANGE_BAR_HEIGHT,
    )
  }

  const handleStopArranging = (save: boolean) => {
    if (!arranging) return
    const before = workspace.layouts[breakpoint]?.find((item) => item.i === arranging.panelId)
    if (save && shownLayout && before && !samePlace(before, arranging.rect)) {
      bringToFront(arranging.panelId)
      persistLayoutInteraction(shownLayout, activeWorkspaceId)
    }
    setArranging(null)
    document
      .querySelector<HTMLElement>(`[data-grid-panel="${arranging.panelId}"] .panel-arrange`)
      ?.focus({ preventScroll: true })
  }

  /** A drag or resize; `App.css` keeps the panel on top until it stops. */
  const handleInteractionStart = useCallback(() => {
    // Capture the workspace at interaction start; only its stop handler may write.
    interactionWorkspaceIdRef.current = activeWorkspaceIdRef.current
  }, [])

  const handleInteractionStop = useCallback(
    (layout: Layout, oldItem: LayoutItem | null, newItem: LayoutItem | null) => {
      // A click on a panel's edge is a resize that changes nothing.
      if (oldItem && newItem && !samePlace(oldItem, newItem)) bringToFront(newItem.i)
      persistLayoutInteraction(layout, interactionWorkspaceIdRef.current)
    },
    [bringToFront, persistLayoutInteraction],
  )

  const panelZIndex = useCallback(
    (panelId: string) => {
      if (panelId === arranging?.panelId) return stackOrder.length + 1
      const index = stackOrder.indexOf(panelId)
      return index === -1 ? 1 : index + 1
    },
    [arranging?.panelId, stackOrder],
  )

  /** New panel waiting to be rendered, so it can be scrolled into view. */
  const [openedPanel, setOpenedPanel] = useState<{ id: string } | null>(null)

  const handleAddPanel = useCallback(
    (templateId: string, nearPanelId?: string) => {
      const instance = createPanelInstance(templateId)
      if (!instance) return
      // From the visible part of the workspace down. A narrow window shows a layout of its own,
      // where new panels go last.
      const container = containerRef.current
      const fromY =
        container && breakpoint === 'lg' ? gridRowAt(container.scrollTop) : undefined
      setWorkspaces((prev) => {
        const next = updateWorkspaceState(
          prev,
          prev.activeWorkspaceId,
          (state) =>
            (nearPanelId
              ? appendPanelNear(state, instance.id, nearPanelId, breakpoint)
              : appendPanel(state, instance.id, fromY)) ?? state,
        )
        if (next === prev) return prev
        trySaveWorkspaces(next)
        return next
      })
      setOpenedPanel({ id: instance.id })
    },
    [breakpoint, containerRef],
  )

  const handleRemovePanel = (panelId: string) => {
    const store = workspacesRef.current
    const state = store.workspaces.find((entry) => entry.id === store.activeWorkspaceId)?.state
    const item = state?.layouts.lg?.find((entry) => entry.i === panelId)
    if (item) rememberClosedPanel(store.activeWorkspaceId, item, state?.narrowLayouts)
    // Closed panels keep their place as long as they can be reopened.
    const closed = loadClosedPanels(activeWorkspaceId).map((panel) => panel.item.i)
    savePanelOrder(
      completeStack(panelStack, workspace.activePanels).filter(
        (id) => workspace.activePanels.includes(id) || closed.includes(id),
      ),
    )
    setWorkspaces((prev) => {
      const next = updateWorkspaceState(
        prev,
        prev.activeWorkspaceId,
        (state) => removePanel(state, panelId) ?? state,
      )
      if (next === prev) return prev
      trySaveWorkspaces(next)
      return next
    })
  }

  /** Focuses the next panel, else the one before, else the button of the empty workspace. */
  const focusAfterClosing = (panelId: string) => {
    const index = visiblePanels.findIndex((panel) => panel.id === panelId)
    const neighbor = visiblePanels[index + 1] ?? visiblePanels[index - 1]
    requestAnimationFrame(() => {
      document
        .querySelector<HTMLElement>(
          neighbor
            ? `[data-grid-panel="${neighbor.id}"] .panel-arrange`
            : '.workspace-screens [aria-haspopup="menu"]',
        )
        ?.focus()
    })
  }

  const handleReopenPanel = useCallback((closed: ClosedPanel) => {
    const { workspaceId, item } = closed
    setWorkspaces((prev) => {
      const next = updateWorkspaceState(
        prev,
        workspaceId,
        (state) => reopenPanel(state, closed) ?? state,
      )
      if (next !== prev) trySaveWorkspaces(next)
      return next
    })
    forgetClosedPanel(item.i)
    setOpenedPanel({ id: item.i })
  }, [])

  // Settings are copied before the clone mounts: each panel reads its storage once, on mount.
  const handleClonePanel = useCallback((panelId: string) => {
    const source = resolvePanelInstance(panelId)
    const clone = source && createPanelInstance(source.kind)
    if (!clone || !copyPanelSettings(localStorage, panelId, clone.id)) return

    setWorkspaces((prev) =>
      saveWorkspaceChangeOrKeepPrevious(
        prev,
        updateWorkspaceState(
          prev,
          prev.activeWorkspaceId,
          (state) => appendPanelClone(state, panelId, clone.id) ?? state,
        ),
      ),
    )
    setOpenedPanel({ id: clone.id })
  }, [])

  // A new, reopened or cloned panel can open outside the visible part; show it unless Screen Lock pins the workspace.
  useEffect(() => {
    if (openedPanel === null || screenLock) return
    // The grid mounts a new item only after it has adopted the new layout, which takes a few frames
    // on a busy machine.
    const deadline = performance.now() + 5_000
    let frame = 0
    const showPanel = () => {
      const panel = document.querySelector(`[data-grid-panel="${openedPanel.id}"]`)
      if (panel) panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      else if (performance.now() < deadline) frame = requestAnimationFrame(showPanel)
    }
    frame = requestAnimationFrame(showPanel)
    return () => cancelAnimationFrame(frame)
    // Only an opened panel scrolls; unlocking the screen later must not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openedPanel])

  const handleSelectWorkspace = useCallback((workspaceId: string) => {
    setWorkspaces((prev) =>
      saveWorkspaceChangeOrKeepPrevious(prev, selectWorkspace(prev, workspaceId)),
    )
  }, [])

  const handleCreateWorkspace = useCallback(() => {
    setWorkspaces((prev) => saveWorkspaceChangeOrKeepPrevious(prev, createWorkspace(prev)))
  }, [])

  // The settings are stored before the panels mount: each panel reads its storage once, on mount.
  const handleAddExample = useCallback((exampleId: string) => {
    const example = prepareExampleWorkspace(exampleId)
    if (!example) return
    setWorkspaces((prev) =>
      saveWorkspaceChangeOrKeepPrevious(prev, addExampleWorkspace(prev, example)),
    )
  }, [])

  const handleDeleteWorkspace = useCallback((workspaceId: string) => {
    setWorkspaces((prev) => deleteWorkspace(prev, workspaceId))
  }, [])

  const handleRestoreWorkspace = useCallback((workspaceId: string) => {
    setWorkspaces((prev) => restoreDeletedWorkspace(prev, workspaceId))
  }, [])

  const handleRenameWorkspace = useCallback((workspaceId: string, name: string) => {
    setWorkspaces((prev) =>
      saveWorkspaceChangeOrKeepPrevious(prev, renameWorkspace(prev, workspaceId, name)),
    )
  }, [])

  const handleRenameScreen = useCallback(
    (workspaceId: string, screenIndex: number, name: string) => {
      setWorkspaces((prev) =>
        saveWorkspaceChangeOrKeepPrevious(
          prev,
          renameScreen(prev, workspaceId, screenIndex, name),
        ),
      )
    },
    [],
  )

  const handleThemeChange = useCallback((next: Theme) => {
    setTheme(next)
  }, [])

  const navigateToScreen = useCallback(
    (screenIndex: number) => {
      const container = containerRef.current
      if (!container) return false

      if (screenLock) {
        // Screen Lock ON: jump to the exact screen top with no animation and hold it there.
        activeScreenIndexRef.current = screenIndex
        setActiveScreenIndex(screenIndex)
        pendingScreenNavigationRef.current = null
        alignLockedWorkspace(screenIndex)
        persistScreenIndex(screenIndex)
        return true
      }

      if (resolveWorkspaceScreenScrollTop(container, screenIndex) === null) return false

      // Record the requested screen in both modes: the smooth scroll takes ~300-500 ms, and toggling
      // Screen Lock ON in that window must align to the intended screen, not the intermediate offset.
      activeScreenIndexRef.current = screenIndex
      setActiveScreenIndex(screenIndex)
      pendingScreenNavigationRef.current = createWorkspaceScreenNavigationIntent(
        screenIndex,
        Date.now(),
      )
      // Stored immediately, not only when the smooth scroll settles: a refresh during the ~300-500 ms
      // animation must reopen on the requested screen, not an intermediate offset.
      persistScreenIndex(screenIndex)
      scrollToWorkspaceScreenAtIndex(container, screenIndex)
      return true
    },
    [alignLockedWorkspace, containerRef, persistScreenIndex, screenLock],
  )

  useEffect(() => {
    const sequence = createScreenNavigationSequenceHandler()
    const onKeyDown = (event: KeyboardEvent) => {
      const screenIndex = sequence.handleKeyDown(event)
      if (screenIndex === null) return
      if (!navigateToScreen(screenIndex)) return
      event.preventDefault()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      sequence.dispose()
    }
  }, [navigateToScreen])

  /** Double-click on the drag handle: the panel fills the current screen, or goes back. */
  const handleToggleFilled = (panelId: string) => {
    const container = containerRef.current
    if (arranging || !container || container.clientHeight <= 0) return
    const item = workspace.layouts[breakpoint]?.find((entry) => entry.i === panelId)
    if (!item) return

    const screenIndex = resolveNearestWorkspaceScreenIndex(container, container.scrollTop)
    const remembered = loadFilledPanel(panelId, breakpoint)
    const { rect, remember } = toggleFilled(
      item,
      fillScreenRect(container.clientHeight, screenIndex, COLS[breakpoint], item.minH),
      remembered,
    )
    try {
      const above = panelsAbove(panelStack, workspace.activePanels, panelId)
      saveFilledPanel(panelId, remember && { ...remember, above }, breakpoint)
    } catch {
      // Without its old place the panel could not go back.
      return
    }
    // Back in its old place it also lies below the panels that were above it.
    bringToFront(panelId, rect === remembered?.before ? remembered.above : undefined)
    persistLayoutInteraction(
      (workspace.layouts[breakpoint] ?? []).map((entry) =>
        entry.i === panelId ? { ...entry, ...rect } : entry,
      ),
      activeWorkspaceId,
    )
    if (remember) navigateToScreen(screenIndex)
  }

  return (
    <WidgetSettingsProvider>
    <WorkspaceScopeProvider workspaceId={activeWorkspaceId}>
    <AddWidgetContext value={handleAddPanel}>
    <div className="flex h-screen min-h-screen flex-col bg-background text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pt-4 md:flex-nowrap">
        <div className="flex min-w-0 grow shrink basis-auto items-center gap-2">
          <WorkspaceSwitcher
            workspaces={workspaces.workspaces}
            activeWorkspaceId={activeWorkspaceId}
            onSelect={handleSelectWorkspace}
            onRename={handleRenameWorkspace}
            onCreate={handleCreateWorkspace}
            onAddExample={handleAddExample}
            onDelete={handleDeleteWorkspace}
            onRestore={handleRestoreWorkspace}
          />
        </div>

        <div className="ml-auto flex min-w-0 shrink flex-wrap items-center justify-end gap-4 md:shrink-0">
          <ThemeSelect value={theme} onChange={handleThemeChange} />
          <WidgetSelect
            panelCount={visiblePanels.length}
            workspaceId={activeWorkspaceId}
            onAdd={handleAddPanel}
            onReopen={handleReopenPanel}
          />
        </div>
      </header>
      <StorageNotice damagedAtStart={damagedAtStart} />

      <div className="flex min-h-0 flex-1">
        <main ref={containerRef} className="workspace-scroller min-w-0 flex-1 overflow-auto p-2">
          <div
            className="workspace-screens"
            style={workspaceExtentHeight > 0 ? { minHeight: workspaceExtentHeight } : undefined}
          >
            {width > 0 && visiblePanels.length > 0 && (
              <GridLayout
                // Remounting per workspace discards in-flight drag/resize state of the previous one.
                key={activeWorkspaceId}
                // Not ResponsiveGridLayout: when the width changes quickly it can report the narrow
                // layout as the wide one, and the next drag would store it.
                layout={shownLayout}
                width={width}
                gridConfig={GRID_CONFIGS[breakpoint]}
                compactor={OVERLAP_COMPACTOR}
                dragConfig={{
                  // A panel being arranged by key is not stored yet; a drag would store it.
                  enabled: arranging === null,
                  handle: '.panel-drag-handle',
                  cancel: '.panel-close, .panel-controls',
                }}
                resizeConfig={{ enabled: arranging === null, handles: RESIZE_HANDLES }}
                onDragStart={handleInteractionStart}
                onDragStop={handleInteractionStop}
                onResizeStart={handleInteractionStart}
                onResizeStop={handleInteractionStop}
              >
                {visiblePanels.map((panel) => {
                  const definition = getWidgetDefinitionForInstance(panel.id)
                  if (!definition) return null

                  if (definition.bare) {
                    return (
                      <div
                        key={panel.id}
                        data-grid-panel={panel.id}
                        className={cn(
                          'panel-bare flex scroll-my-2 items-center justify-center rounded-md',
                          arranging?.panelId === panel.id && 'ring-2 ring-ring',
                        )}
                        // Above every panel, so one it lies on never hides it.
                        style={{ zIndex: visiblePanels.length + panelZIndex(panel.id) }}
                        onContextMenu={(event) => {
                          if (!event.currentTarget.contains(event.target as Element)) return
                          event.preventDefault()
                          setHeaderMenu({ panelId: panel.id, x: event.clientX, y: event.clientY })
                        }}
                      >
                        <PanelWidgetBody
                          component={definition.component}
                          panelId={panel.id}
                          headerSettings={definition.headerSettings}
                        />
                        {/* For the keyboard: on the widget itself while focused. */}
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon-sm"
                          className="panel-arrange panel-controls pointer-events-none absolute opacity-0 focus-visible:pointer-events-auto focus-visible:opacity-100"
                          aria-label={`Move ${panel.title}`}
                          onClick={() => handleStartArranging(panel.id)}
                        >
                          <MoveIcon />
                        </Button>
                      </div>
                    )
                  }

                  return (
                  <Card
                    key={panel.id}
                    data-grid-panel={panel.id}
                    size="sm"
                    className={cn(
                      'group/panel h-full scroll-my-2 gap-0 py-0 ring-2 ring-inset dark:text-card-foreground/80',
                      arranging?.panelId === panel.id && 'ring-ring',
                    )}
                    style={{ zIndex: panelZIndex(panel.id) }}
                    onContextMenu={(event) => {
                      const target = event.target as Element
                      if (!event.currentTarget.contains(target)) return
                      if (!target.closest('.panel-drag-handle, .react-resizable-handle-n')) return
                      if (target.closest('input')) return
                      event.preventDefault()
                      setHeaderMenu({ panelId: panel.id, x: event.clientX, y: event.clientY })
                    }}
                    onDoubleClick={(event) => {
                      // Only the strip that drags the panel, with the resize edge that covers its
                      // top. Menus and dialogs of the controls bubble up here through the React
                      // tree without being inside the panel.
                      const target = event.target as Element
                      if (!event.currentTarget.contains(target)) return
                      if (!target.closest('.panel-drag-handle, .react-resizable-handle-n')) return
                      if (target.closest('.panel-controls, .panel-close')) return
                      handleToggleFilled(panel.id)
                    }}
                  >
                    <CardHeader
                      // Reserves the row of the controls, which mount one commit after the body: a
                      // header that grows then would resize the chart below it.
                      className={cn(
                        'panel-drag-handle !flex cursor-grab items-center gap-1.5 px-2 pb-1 pt-1.5 active:cursor-grabbing',
                        (widgetHasHeaderControls(definition) || definition.headerSlot) &&
                          'min-h-[34px]',
                      )}
                    >
                      {!definition.hideHeaderTitle && (
                        <CardTitle
                          className={cn(
                            'min-w-0 shrink truncate text-xs font-semibold',
                            (widgetHasHeaderControls(definition) || definition.headerSlot) &&
                              'max-w-[30%]',
                          )}
                        >
                          {panelDisplayTitle(panel, visiblePanels)}
                        </CardTitle>
                      )}
                      {widgetHasHeaderControls(definition) && (
                        <MemoPanelHeaderControls panelId={panel.id} onClone={handleClonePanel} />
                      )}
                      {definition.headerSlot && (
                        <div
                          id={panelHeaderSlotId(panel.id)}
                          className="flex min-w-0 flex-1 items-center"
                        />
                      )}
                      <CardAction className="!col-start-auto !row-span-1 !row-start-auto relative ml-auto shrink-0">
                        {/* For the keyboard: over its neighbors while focused, so a narrow header
                            loses no room. The mouse has the header's right-click menu. */}
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon-sm"
                          className="panel-arrange panel-controls pointer-events-none absolute top-0 right-full z-[52] opacity-0 focus-visible:pointer-events-auto focus-visible:opacity-100"
                          aria-label={`Move or resize ${panel.title} panel`}
                          onClick={() => handleStartArranging(panel.id)}
                        >
                          <MoveIcon />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="panel-close relative z-[51] cursor-pointer shrink-0 opacity-0 transition-opacity group-hover/panel:opacity-100 focus-visible:opacity-100"
                          aria-label={`Close ${panel.title} panel`}
                          onClick={(event) => {
                            // By keyboard: the focus goes to a neighbor instead of getting lost.
                            if (event.detail === 0) focusAfterClosing(panel.id)
                            handleRemovePanel(panel.id)
                          }}
                        >
                          <XIcon />
                        </Button>
                      </CardAction>
                    </CardHeader>
                    <CardContent className="panel-body min-h-0 flex-1 overflow-auto px-2 pb-2 pt-0">
                      <PanelWidgetBody
                        component={definition.component}
                        panelId={panel.id}
                        headerSettings={definition.headerSettings}
                      />
                    </CardContent>
                  </Card>
                  )
                })}
              </GridLayout>
            )}

            {width > 0 && visiblePanels.length === 0 && (
              <div className="my-8 flex justify-center">
                <EmptyWorkspaceMenu
                  workspaceId={activeWorkspaceId}
                  onAdd={handleAddPanel}
                  onReopen={handleReopenPanel}
                />
              </div>
            )}
          </div>
        </main>

        {/* Forms an L with the header: 16px around every icon, level with the first panel. */}
        <aside className="flex shrink-0 flex-col items-center justify-between gap-4 overflow-y-auto pt-4 pr-4 pb-4">
          <ButtonGroup
            orientation="vertical"
            aria-label="Screen navigation"
            className="shrink-0"
          >
            {HEADER_SCREEN_INDEXES.map((screenIndex) => (
              <ScreenButton
                // Remounted per workspace, so an open name field never writes to another one.
                key={`${activeWorkspaceId}:${screenIndex}`}
                screenNumber={screenIndex + 1}
                numeral={HEADER_SCREEN_NUMERALS[screenIndex]}
                name={screenNames?.[screenIndex]}
                isActive={activeScreenIndex === screenIndex}
                onSelect={() => navigateToScreen(screenIndex)}
                onRename={(name) => handleRenameScreen(activeWorkspaceId, screenIndex, name)}
              />
            ))}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  size="icon-sm"
                  variant={screenLock ? 'secondary' : 'outline'}
                  className={shellButtonClass(screenLock)}
                  aria-pressed={screenLock}
                  aria-label={SCREEN_LOCK_LABELS[screenLock ? 'on' : 'off']}
                  onClick={handleToggleScreenLock}
                >
                  {screenLock ? <LockIcon /> : <LockOpenIcon />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left">{SCREEN_LOCK_LABELS[screenLock ? 'on' : 'off']}</TooltipContent>
            </Tooltip>
          </ButtonGroup>
          <div className="flex shrink-0 flex-col gap-2">
            <BackupMenu />
            <AboutMenu onStartTour={handleStartTour} />
          </div>
        </aside>
      </div>
      {tour && (
        <TourGuide
          key={tour.run}
          isInvitation={tour.isInvitation}
          view={tourView}
          onFinish={handleFinishTour}
          onClose={handleCloseTour}
        />
      )}
      {headerMenu && (
        <PanelHeaderMenu
          place={headerMenu}
          onClose={() => setHeaderMenu(null)}
          onArrange={handleStartArranging}
          onRemove={
            getWidgetDefinitionForInstance(headerMenu.panelId)?.bare
              ? (panelId) => {
                  focusAfterClosing(panelId)
                  handleRemovePanel(panelId)
                }
              : undefined
          }
        />
      )}
      {arranging && (
        <ArrangePanelBar
          key={arranging.panelId}
          title={getWidgetDefinitionForInstance(arranging.panelId)?.title ?? 'panel'}
          rect={arranging.rect}
          onStep={handleArrangeStep}
          onDone={() => handleStopArranging(true)}
          onCancel={() => handleStopArranging(false)}
        />
      )}
    </div>
    </AddWidgetContext>
    </WorkspaceScopeProvider>
    </WidgetSettingsProvider>
  )
}

export default App
