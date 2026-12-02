"use client"

import {
  Inspector,
  InspectorBody,
  InspectorHeader,
  InspectorSection,
  InspectorSectionTitle,
  InspectorTitle,
  InspectorToggle,
} from "macbetter/inspector"
import { Sidebar, SidebarItem, SidebarSection } from "macbetter/sidebar"
import { SplitView, SplitViewDivider, SplitViewPane } from "macbetter/split-view"
import { Toolbar, ToolbarSearchField, ToolbarSpacer, ToolbarTitle } from "macbetter/toolbar"
import {
  Window,
  WindowBody,
  WindowSidebar,
  WindowSidebarHeader,
  WindowSidebarToggle,
  WindowTitlebar,
  WindowTitlebarTrailing,
  WindowTrafficLights,
} from "macbetter/window"
import { BellIcon, ChartColumnIcon, CloudIcon, DatabaseIcon, GaugeIcon, HardDriveIcon, ServerIcon } from "lucide-react"
import { useState } from "react"

const views = [
  { name: "Overview", icon: GaugeIcon },
  { name: "Alerts", icon: BellIcon, badge: 4 },
  { name: "Reports", icon: ChartColumnIcon },
]

const services = [
  { name: "Compute", icon: ServerIcon },
  { name: "Storage", icon: HardDriveIcon },
  { name: "Databases", icon: DatabaseIcon },
  { name: "Edge network", icon: CloudIcon },
]

const alerts = [
  {
    id: "a1",
    service: "Compute",
    title: "Spend is 18% over budget",
    detail: "Three batch workers ran through the weekend after the import job stalled.",
    time: "9:41 AM",
    amount: "$4,120",
  },
  {
    id: "a2",
    service: "Storage",
    title: "Archive tier grew 2.4 TB",
    detail: "Nightly snapshots are no longer expiring after 30 days.",
    time: "8:05 AM",
    amount: "$640",
  },
  {
    id: "a3",
    service: "Databases",
    title: "Replica left running",
    detail: "The read replica created for last Tuesday's migration is still up.",
    time: "Yesterday",
    amount: "$312",
  },
  {
    id: "a4",
    service: "Edge network",
    title: "Egress spike in Europe",
    detail: "Video thumbnails were served uncached for six hours.",
    time: "Monday",
    amount: "$228",
  },
]

const facts = [
  ["Budget", "$22,000 / month"],
  ["Spent so far", "$25,960"],
  ["Forecast", "$27,400"],
  ["Owner", "Platform team"],
  ["Region", "us-east, eu-west"],
]

export default function Example() {
  const [view, setView] = useState("Alerts")
  const [selected, setSelected] = useState(alerts[0].id)
  const alert = alerts.find((item) => item.id === selected) ?? alerts[0]

  return (
    <Window aria-label="Spend" style={{ height: 520 }}>
      <WindowSidebar resizable defaultWidth={200} minWidth={160} maxWidth={300} autoSaveId="docs-spend-sidebar">
        <WindowSidebarHeader>
          <WindowTrafficLights />
        </WindowSidebarHeader>
        <Sidebar aria-label="Spend">
          <SidebarSection title="Views">
            {views.map(({ name, icon: Icon, badge }) => (
              <SidebarItem key={name} icon={<Icon />} badge={badge} current={view === name} onClick={() => setView(name)}>
                {name}
              </SidebarItem>
            ))}
          </SidebarSection>
          <SidebarSection title="Services">
            {services.map(({ name, icon: Icon }) => (
              <SidebarItem key={name} icon={<Icon />} current={view === name} onClick={() => setView(name)}>
                {name}
              </SidebarItem>
            ))}
          </SidebarSection>
        </Sidebar>
      </WindowSidebar>
      <WindowTitlebar>
        <WindowSidebarToggle />
        <Toolbar aria-label="Alerts">
          <ToolbarTitle subtitle="4 open">Alerts</ToolbarTitle>
          <ToolbarSpacer />
          <ToolbarSearchField aria-label="Search alerts" />
        </Toolbar>
        <WindowTitlebarTrailing>
          <InspectorToggle shortcut="Alt+Meta+I" />
        </WindowTitlebarTrailing>
      </WindowTitlebar>
      <WindowBody style={{ minWidth: 320 }}>
        <SplitView autoSaveId="docs-spend-alerts">
          <SplitViewPane id="spend-alert-list" defaultSize="240px" minSize="180px" maxSize="400px">
            <ul aria-label="Alerts" style={{ listStyle: "none", margin: 0, padding: "6px 0" }}>
              {alerts.map((item) => {
                const current = item.id === selected
                return (
                  <li key={item.id} style={{ margin: "0 8px" }}>
                    <button
                      type="button"
                      aria-pressed={current}
                      onClick={() => setSelected(item.id)}
                      style={{
                        display: "grid",
                        gap: 2,
                        width: "100%",
                        padding: "8px 10px",
                        border: 0,
                        borderRadius: "var(--mb-row-radius)",
                        background: current ? "var(--mb-accent)" : "transparent",
                        color: current ? "var(--mb-on-accent)" : "inherit",
                        font: "inherit",
                        textAlign: "start",
                      }}
                    >
                      <span style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                        <strong className="mb-text-headline">{item.service}</strong>
                        <span className="mb-text-callout" style={{ opacity: 0.75 }}>
                          {item.time}
                        </span>
                      </span>
                      <span className="mb-text-callout">{item.title}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </SplitViewPane>
          <SplitViewDivider aria-label="Resize alert list" />
          <SplitViewPane id="spend-alert-detail" minSize="140px">
            <article style={{ display: "grid", gap: 10, padding: "20px 24px", containerType: "inline-size" }}>
              <span className="mb-text-callout mb-label-secondary">
                {alert.service} · {alert.time}
              </span>
              <h2 className="mb-text-title-2" style={{ margin: 0 }}>
                {alert.title}
              </h2>
              <p style={{ margin: 0, maxWidth: 520 }}>{alert.detail}</p>
              <p className="mb-text-title-3" style={{ margin: 0, fontVariantNumeric: "tabular-nums" }}>
                {alert.amount} this month
              </p>
            </article>
          </SplitViewPane>
        </SplitView>
      </WindowBody>
      <Inspector
        resizable
        defaultCollapsed
        defaultWidth={240}
        minWidth={200}
        maxWidth={340}
        autoSaveId="docs-spend-inspector"
      >
        <InspectorHeader>
          <InspectorTitle>{alert.service}</InspectorTitle>
        </InspectorHeader>
        <InspectorBody>
          <InspectorSection>
            <InspectorSectionTitle>This month</InspectorSectionTitle>
            <dl style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "8px 12px", margin: 0 }}>
              {facts.map(([label, value]) => (
                <div key={label} style={{ display: "contents" }}>
                  <dt className="mb-label-secondary">{label}</dt>
                  <dd style={{ margin: 0, textAlign: "end", fontVariantNumeric: "tabular-nums" }}>{value}</dd>
                </div>
              ))}
            </dl>
          </InspectorSection>
        </InspectorBody>
      </Inspector>
    </Window>
  )
}
