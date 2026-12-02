"use client"

import { Inspector } from "macbetter/inspector"
import {
  NavigationSplitView,
  NavigationSplitViewDetail,
  NavigationSplitViewSidebar,
} from "macbetter/navigation-split-view"
import { usePlatform } from "macbetter/platform"
import { Window, WindowTrafficLights } from "macbetter/window"
import * as React from "react"
import { DetailsSheet, ReminderDetails } from "./details"
import { Lists } from "./lists"
import { ListActions, ListScreen } from "./list-screen"
import { describe } from "./model"
import { useReminders } from "./store"
import "./reminders.css"

/** What this window shows. The reminders themselves are in the store, shared by every window. */
type View = {
  /** The list or smart list on screen. */
  selected: string | null
  select: (id: string | null) => void
  /** The reminder that's selected, and that the details show. */
  focused: string | null
  focus: (id: string | null) => void
  detailsOpen: boolean
  setDetailsOpen: (open: boolean) => void
  /** Selects a reminder and shows its details: the inspector beside the list, or a sheet on a phone. */
  showDetails: (id: string) => void
  query: string
  setQuery: (query: string) => void
  /** A new reminder's row is open for typing. */
  drafting: boolean
  setDrafting: (drafting: boolean) => void
}

const ViewContext = React.createContext<View | null>(null)

function useView() {
  const value = React.useContext(ViewContext)
  if (!value) throw new Error("useView() must be called inside the Reminders app.")
  return value
}

/**
 * The whole app, one tree: the lists beside a list's reminders when there's room, and a push from
 * the lists to the reminders when there isn't. The split view decides which from its own width.
 */
function App() {
  const state = useReminders()
  // A Mac app lives in a window; on iPad and iPhone the app is the screen.
  const mac = usePlatform() === "macos"
  // A split view that starts compact opens on its sidebar, so the iPhone starts on the lists and the Mac on Today.
  const [selected, setSelected] = React.useState<string | null>("today")
  const [focused, focus] = React.useState<string | null>("planning")
  const [detailsOpen, setDetailsOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [drafting, setDrafting] = React.useState(false)
  const select = React.useCallback((id: string | null) => {
    setSelected(id)
    setDrafting(false)
  }, [])
  const view = React.useMemo<View>(
    () => ({
      selected,
      select,
      focused,
      focus,
      detailsOpen,
      setDetailsOpen,
      showDetails: (id) => {
        focus(id)
        setDetailsOpen(true)
      },
      query,
      setQuery,
      drafting,
      setDrafting,
    }),
    [selected, select, focused, detailsOpen, query, drafting]
  )
  const current = describe(state, selected)

  const split = (
    <NavigationSplitView
      aria-label="Reminders"
      autoSaveId="reminders-example"
      sidebarSelection={selected}
      onSidebarSelectionChange={select}
      className="ex-rem"
    >
      <NavigationSplitViewSidebar
        title="Lists"
        largeTitle={false}
        toolbarLeading={mac ? <WindowTrafficLights /> : undefined}
        minWidth={200}
        idealWidth={250}
        maxWidth={340}
      >
        <Lists />
      </NavigationSplitViewSidebar>
      <NavigationSplitViewDetail
        title={<span data-large-title-target="">{current?.name ?? "Reminders"}</span>}
        toolbar={current ? <ListActions /> : undefined}
        inspector={
          <Inspector
            resizable
            collapsed={!detailsOpen}
            onCollapsedChange={(collapsed) => setDetailsOpen(!collapsed)}
            defaultWidth={300}
            minWidth={260}
            maxWidth={420}
            autoSaveId="reminders-example-inspector"
            aria-label="Details"
          >
            <ReminderDetails />
          </Inspector>
        }
        inspectorSheet={DetailsSheet}
        data-large-title-scope=""
      >
        <ListScreen />
      </NavigationSplitViewDetail>
    </NavigationSplitView>
  )

  return <ViewContext.Provider value={view}>{mac ? <Window aria-label="Reminders">{split}</Window> : split}</ViewContext.Provider>
}

export { App, useView }
