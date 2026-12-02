"use client"

import { List, ListRow, ListRowAccessory, ListRowIcon, ListRowTitle, ListRowValue, ListSection } from "macbetter/list"
import {
  NavigationSplitView,
  NavigationSplitViewDetail,
  NavigationSplitViewSidebar,
} from "macbetter/navigation-split-view"
import { Switch } from "macbetter/switch"
import { BellIcon, BluetoothIcon, MoonIcon, WifiIcon } from "lucide-react"
import { useState } from "react"

const panes = [
  { id: "wifi", title: "Wi-Fi", icon: WifiIcon, color: "blue" },
  { id: "bluetooth", title: "Bluetooth", icon: BluetoothIcon, color: "blue" },
  { id: "notifications", title: "Notifications", icon: BellIcon, color: "red" },
  { id: "focus", title: "Focus", icon: MoonIcon, color: "indigo" },
] as const

export default function Example() {
  const [pane, setPane] = useState<string | null>("wifi")
  const current = panes.find((p) => p.id === pane)

  return (
    <div style={{ width: "100%", height: 460, overflow: "hidden", borderRadius: 12, boxShadow: "0 0 0 0.5px var(--mb-separator)" }}>
      <NavigationSplitView aria-label="Settings" sidebarSelection={pane} onSidebarSelectionChange={setPane}>
        <NavigationSplitViewSidebar title="Settings" idealWidth={240}>
          <List aria-label="Settings">
            <ListSection>
              {panes.map(({ id, title, icon: Icon, color }) => (
                <ListRow key={id} aria-current={id === pane || undefined} onClick={() => setPane(id)}>
                  <ListRowIcon color={color}>
                    <Icon aria-hidden="true" />
                  </ListRowIcon>
                  <ListRowTitle>{title}</ListRowTitle>
                </ListRow>
              ))}
            </ListSection>
          </List>
        </NavigationSplitViewSidebar>
        <NavigationSplitViewDetail title={current?.title}>
          <List aria-label={current?.title}>
            {current?.id === "wifi" ? (
              <ListSection>
                <ListRow>
                  <ListRowTitle>Wi-Fi</ListRowTitle>
                  <ListRowAccessory>
                    <Switch aria-label="Wi-Fi" defaultChecked />
                  </ListRowAccessory>
                </ListRow>
                <ListRow>
                  <ListRowTitle>Network</ListRowTitle>
                  <ListRowValue>Driftwood Home</ListRowValue>
                </ListRow>
              </ListSection>
            ) : current?.id === "bluetooth" ? (
              <ListSection>
                <ListRow>
                  <ListRowTitle>Bluetooth</ListRowTitle>
                  <ListRowAccessory>
                    <Switch aria-label="Bluetooth" defaultChecked />
                  </ListRowAccessory>
                </ListRow>
              </ListSection>
            ) : current?.id === "notifications" ? (
              <ListSection>
                <ListRow>
                  <ListRowTitle>Show Previews</ListRowTitle>
                  <ListRowValue>When Unlocked</ListRowValue>
                </ListRow>
                <ListRow>
                  <ListRowTitle>Scheduled Summary</ListRowTitle>
                  <ListRowAccessory>
                    <Switch aria-label="Scheduled Summary" />
                  </ListRowAccessory>
                </ListRow>
              </ListSection>
            ) : (
              <ListSection>
                <ListRow>
                  <ListRowTitle>Do Not Disturb</ListRowTitle>
                  <ListRowAccessory>
                    <Switch aria-label="Do Not Disturb" />
                  </ListRowAccessory>
                </ListRow>
              </ListSection>
            )}
          </List>
        </NavigationSplitViewDetail>
      </NavigationSplitView>
    </div>
  )
}
