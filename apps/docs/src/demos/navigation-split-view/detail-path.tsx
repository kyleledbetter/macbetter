"use client"

import { DeviceFrame } from "macbetter/device-frame"
import { List, ListRow, ListRowAccessory, ListRowIcon, ListRowTitle, ListRowValue, ListSection } from "macbetter/list"
import { NavigationScreen } from "macbetter/navigation-bar"
import {
  NavigationSplitView,
  NavigationSplitViewDetail,
  NavigationSplitViewSidebar,
} from "macbetter/navigation-split-view"
import { usePlatform } from "macbetter/platform"
import { Switch } from "macbetter/switch"
import { Window, WindowTrafficLights } from "macbetter/window"
import { BellIcon, MoonIcon, SettingsIcon, WifiIcon } from "lucide-react"
import { useState } from "react"

const panes = [
  { id: "general", title: "General", icon: SettingsIcon, color: "gray" },
  { id: "wifi", title: "Wi-Fi", icon: WifiIcon, color: "blue" },
  { id: "notifications", title: "Notifications", icon: BellIcon, color: "red" },
  { id: "focus", title: "Focus", icon: MoonIcon, color: "indigo" },
] as const

export function SettingsApp({ trafficLights = false }: { trafficLights?: boolean }) {
  const [pane, setPane] = useState<string | null>("general")
  // The screens pushed over the detail. Choosing another pane clears it.
  const [path, setPath] = useState<string[]>([])
  const current = panes.find((p) => p.id === pane)

  return (
    <NavigationSplitView aria-label="Settings" sidebarSelection={pane} onSidebarSelectionChange={setPane}>
      <NavigationSplitViewSidebar title="Settings" toolbarLeading={trafficLights ? <WindowTrafficLights /> : undefined}>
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

      <NavigationSplitViewDetail title={current?.title} path={path} onPathChange={setPath}>
        {current?.id === "general" ? (
          <List aria-label="General">
            <ListSection>
              <ListRow onClick={() => setPath(["about"])}>
                <ListRowTitle>About</ListRowTitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
              <ListRow onClick={() => setPath(["storage"])}>
                <ListRowTitle>Storage</ListRowTitle>
                <ListRowValue>41 GB used</ListRowValue>
                <ListRowAccessory type="disclosure" />
              </ListRow>
            </ListSection>
          </List>
        ) : (
          <List aria-label={current?.title}>
            <ListSection>
              <ListRow>
                <ListRowTitle>{current?.title}</ListRowTitle>
                <ListRowAccessory>
                  <Switch aria-label={current?.title} defaultChecked />
                </ListRowAccessory>
              </ListRow>
            </ListSection>
          </List>
        )}

        <NavigationScreen value="about" title="About">
          <List aria-label="About">
            <ListSection>
              <ListRow>
                <ListRowTitle>Name</ListRowTitle>
                <ListRowValue>Avery’s Tablet</ListRowValue>
              </ListRow>
              <ListRow onClick={() => setPath(["about", "legal"])}>
                <ListRowTitle>Legal and Regulatory</ListRowTitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
            </ListSection>
          </List>
        </NavigationScreen>
        <NavigationScreen value="legal" title="Legal and Regulatory">
          <List aria-label="Legal and Regulatory">
            <ListSection>
              <ListRow>
                <ListRowTitle>Legal Notices</ListRowTitle>
              </ListRow>
              <ListRow>
                <ListRowTitle>Warranty</ListRowTitle>
              </ListRow>
            </ListSection>
          </List>
        </NavigationScreen>
        <NavigationScreen value="storage" title="Storage">
          <List aria-label="Storage">
            <ListSection>
              <ListRow>
                <ListRowTitle>Photos</ListRowTitle>
                <ListRowValue>18.2 GB</ListRowValue>
              </ListRow>
              <ListRow>
                <ListRowTitle>Messages</ListRowTitle>
                <ListRowValue>6.4 GB</ListRowValue>
              </ListRow>
            </ListSection>
          </List>
        </NavigationScreen>
      </NavigationSplitViewDetail>
    </NavigationSplitView>
  )
}

export default function Example() {
  const platform = usePlatform()
  if (platform === "macos") {
    return (
      <Window aria-label="Settings" style={{ height: 480, minWidth: 0 }}>
        <SettingsApp trafficLights />
      </Window>
    )
  }
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
      <DeviceFrame device="ipad" orientation="landscape" scale={0.42} role="group" aria-label="Settings on iPad">
        <SettingsApp />
      </DeviceFrame>
      <DeviceFrame scale={0.5} role="group" aria-label="Settings on iPhone">
        <SettingsApp />
      </DeviceFrame>
    </div>
  )
}
