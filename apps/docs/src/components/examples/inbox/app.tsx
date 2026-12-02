"use client"

import { usePlatform } from "macbetter/platform"
import { Tab, TabSection, TabView } from "macbetter/tab-view"
import { Window, WindowSidebarHeader, WindowSidebarToggle, WindowTrafficLights } from "macbetter/window"
import {
  ChartColumnBigIcon,
  CircleCheckIcon,
  CircleDotIcon,
  CreditCardIcon,
  InboxIcon,
  MonitorIcon,
  SettingsIcon,
  SmartphoneIcon,
} from "lucide-react"
import * as React from "react"
import { teams } from "./data"
import { Dashboards } from "./dashboards"
import { Settings } from "./settings"
import { useInbox } from "./store"
import { Triage } from "./triage"
import "./inbox.css"

const teamIcons = { web: <MonitorIcon />, mobile: <SmartphoneIcon />, billing: <CreditCardIcon /> }

type Selection = {
  /** The selected item of each list, by list. */
  selected: Record<string, string | null>
  select: (list: string, id: string | null) => void
}

const SelectionContext = React.createContext<Selection | null>(null)

function useSelection() {
  const value = React.useContext(SelectionContext)
  if (!value) throw new Error("useSelection() must be called inside InboxApp.")
  return value
}

/** The whole app, one tree: a sidebar and split views when there's room, a tab bar and push stacks when there isn't. */
function App() {
  const { items } = useInbox()
  // A Mac app lives in a window; on iPad and iPhone the app is the screen.
  const mac = usePlatform() === "macos"
  const [section, setSection] = React.useState("inbox")
  // A split view that starts compact opens on its list, so the iPhone starts there and the Mac on the item.
  const [selected, setSelected] = React.useState<Record<string, string | null>>({ open: "1043" })
  const selection = React.useMemo<Selection>(
    () => ({ selected, select: (list, id) => setSelected((current) => ({ ...current, [list]: id })) }),
    [selected]
  )

  const count = (status: string) => items.filter((item) => item.status === status).length

  return (
    <SelectionContext.Provider value={selection}>
      <TabView
        aria-label="Inbox"
        value={section}
        onValueChange={setSection}
        render={mac ? <Window aria-label="Inbox" /> : undefined}
        sidebarHeader={
          mac ? (
            <WindowSidebarHeader>
              <WindowTrafficLights />
              <WindowSidebarToggle />
            </WindowSidebarHeader>
          ) : undefined
        }
        sidebarProps={{ resizable: true, minWidth: 180, maxWidth: 300, autoSaveId: "inbox-example-sidebar" }}
        className="ex-inbox"
      >
        <Tab value="inbox" label="Inbox" icon={<InboxIcon />} badge={count("open")} badgeLabel={`${count("open")} open`}>
          <Triage list="open" title="Inbox" />
        </Tab>
        <Tab value="todo" label="Todo" icon={<CircleDotIcon />}>
          <Triage list="todo" title="Todo" />
        </Tab>
        <Tab value="done" label="Done" icon={<CircleCheckIcon />}>
          <Triage list="done" title="Done" />
        </Tab>
        <Tab value="dashboards" label="Dashboards" icon={<ChartColumnBigIcon />}>
          <Dashboards />
        </Tab>
        <Tab value="settings" label="Settings" icon={<SettingsIcon />}>
          <Settings />
        </Tab>
        <TabSection title="Teams">
          {teams.map((team) => (
            <Tab key={team.id} value={`team-${team.id}`} label={team.name} icon={teamIcons[team.id]} placement="sidebarOnly">
              <Triage list={team.id} title={team.name} />
            </Tab>
          ))}
        </TabSection>
      </TabView>
    </SelectionContext.Provider>
  )
}

export { App, useSelection }
