"use client"

import { AutomationRow } from "macbetter/automation-row"
import {
  List,
  ListRowContextMenu,
  ListRowContextMenuActions,
  ListRowSwipeAction,
  ListRowSwipeActions,
  ListSection,
} from "macbetter/list"
import { MenuItem, MenuSeparator } from "macbetter/menu"
import { HouseIcon } from "@phosphor-icons/react/dist/ssr/House"
import { PauseIcon } from "@phosphor-icons/react/dist/ssr/Pause"
import { PlayIcon } from "@phosphor-icons/react/dist/ssr/Play"
import { SunHorizonIcon } from "@phosphor-icons/react/dist/ssr/SunHorizon"
import { TrashIcon } from "@phosphor-icons/react/dist/ssr/Trash"
import { useState } from "react"

const initial = [
  { id: "arrive", title: "When I arrive home", detail: "Unlock Front door and turn on 3 lights", enabled: true, icon: <HouseIcon weight="fill" /> },
  { id: "sunset", title: "At sunset", detail: "Turn on Sconces and Pendant lights", enabled: false, icon: <SunHorizonIcon weight="fill" /> },
]

export default function Example() {
  const [automations, setAutomations] = useState(initial)
  const [status, setStatus] = useState("Swipe an automation, or right-click or long-press it.")
  const setEnabled = (id: string, enabled: boolean) =>
    setAutomations((all) => all.map((each) => (each.id === id ? { ...each, enabled } : each)))

  return (
    <div style={{ display: "grid", gap: 10, width: "min(100%, 420px)" }}>
      <List>
        <ListSection header="Automations">
          {automations.map((automation) => (
            <AutomationRow
              key={automation.id}
              icon={automation.icon}
              iconColor={automation.id === "sunset" ? "indigo" : "orange"}
              title={automation.title}
              detail={automation.detail}
              enabled={automation.enabled}
              onEnabledChange={(enabled) => setEnabled(automation.id, enabled)}
              onOpen={() => setStatus(`Editing “${automation.title}”.`)}
            >
              <ListRowSwipeActions side="leading" allowsFullSwipe>
                <ListRowSwipeAction
                  tint={automation.enabled ? "gray" : "green"}
                  icon={automation.enabled ? <PauseIcon weight="fill" /> : <PlayIcon weight="fill" />}
                  onAction={() => setEnabled(automation.id, !automation.enabled)}
                >
                  {automation.enabled ? "Turn Off" : "Turn On"}
                </ListRowSwipeAction>
              </ListRowSwipeActions>
              <ListRowSwipeActions side="trailing" allowsFullSwipe>
                <ListRowSwipeAction
                  role="destructive"
                  icon={<TrashIcon weight="fill" />}
                  onAction={() => setAutomations((all) => all.filter((each) => each.id !== automation.id))}
                >
                  Delete
                </ListRowSwipeAction>
              </ListRowSwipeActions>
              <ListRowContextMenu>
                <MenuItem onSelect={() => setStatus(`Testing “${automation.title}”.`)}>Test This Automation</MenuItem>
                <MenuSeparator />
                <ListRowContextMenuActions />
              </ListRowContextMenu>
            </AutomationRow>
          ))}
        </ListSection>
      </List>
      <p style={{ margin: 0, fontSize: 13, opacity: 0.7 }} aria-live="polite">
        {status}
      </p>
    </div>
  )
}
