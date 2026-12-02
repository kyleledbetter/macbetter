"use client"

import { ActivityIndicator } from "macbetter/activity-indicator"
import { Avatar } from "macbetter/avatar"
import {
  Menu,
  MenuContent,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "macbetter/menu"
import { FilterMenu, type FilterMenuValue } from "macbetter/filter-menu"
import { NavigationBar, NavigationBarTrailing, NavigationStack } from "macbetter/navigation-bar"
import { Sidebar, SidebarItem, SidebarSection } from "macbetter/sidebar"
import { useSizeClass } from "macbetter/size-class"
import { Tab, TabView } from "macbetter/tab-view"
import { toast } from "macbetter/toast"
import { Toolbar, ToolbarItem, ToolbarMenu, ToolbarSearchField, ToolbarSpacer, ToolbarTitle } from "macbetter/toolbar"
import {
  Window,
  WindowAppName,
  WindowBody,
  WindowSidebar,
  WindowSidebarHeader,
  WindowSidebarToggle,
  WindowTitlebar,
} from "macbetter/window"
import { ActivityIcon, ChartCandlestickIcon, HeartIcon, LayoutDashboardIcon, ShareIcon } from "lucide-react"
import * as React from "react"
import { ExampleShell, MacFrame, Pad, Phone, useStage } from "../shell"
import { RangeControl } from "./charts"
import { accountFilters, generalRanges, type GeneralRange } from "./general-data"
import { healthPeriods, type HealthPeriod } from "./health-data"
import { stockRanges, type StockRange } from "./stocks-data"
import "./analytics.css"

/*
 * One app, four dashboards, one per family of charts in the macbetter chart
 * kit: Stocks, Health, Fitness, and Reports, the general-purpose set. Each
 * dashboard is its own file with its own data, loaded when it's first shown.
 */

type Section = "stocks" | "health" | "fitness" | "general"

const StocksScreen = React.lazy(() => import("./stocks").then((m) => ({ default: m.StocksScreen })))
const HealthScreen = React.lazy(() => import("./health").then((m) => ({ default: m.HealthScreen })))
const FitnessScreen = React.lazy(() => import("./fitness").then((m) => ({ default: m.FitnessScreen })))
const GeneralScreen = React.lazy(() => import("./general").then((m) => ({ default: m.GeneralScreen })))

const sections: {
  id: Section
  label: string
  /** The toolbar and navigation bar title. */
  title: string
  icon: React.ComponentType
  search: string
}[] = [
  { id: "stocks", label: "Stocks", title: "Stocks", icon: ChartCandlestickIcon, search: "Search symbols" },
  { id: "health", label: "Health", title: "Summary", icon: HeartIcon, search: "Search health data" },
  { id: "fitness", label: "Fitness", title: "Activity", icon: ActivityIcon, search: "Search workouts" },
  { id: "general", label: "Reports", title: "Reports", icon: LayoutDashboardIcon, search: "Search accounts" },
]

/** `?section=` accepts each section's id, and "reports" for the general set. */
function sectionFrom(value: string | null): Section | null {
  if (value === "reports") return "general"
  return sections.some((s) => s.id === value) ? (value as Section) : null
}

function useAnalytics() {
  const { preview } = useStage()
  const [section, setSectionState] = React.useState<Section>("stocks")
  const [stockRange, setStockRange] = React.useState<StockRange>("1D")
  const [healthPeriod, setHealthPeriod] = React.useState<HealthPeriod>("W")
  const [generalRange, setGeneralRange] = React.useState<GeneralRange>("12M")
  const [queries, setQueries] = React.useState<Record<Section, string>>({ stocks: "", health: "", fitness: "", general: "" })
  const [workspace, setWorkspace] = React.useState("Northwind")
  const [reportFilters, setReportFilters] = React.useState<FilterMenuValue>({})

  React.useEffect(() => {
    if (preview) return
    const requested = sectionFrom(new URLSearchParams(window.location.search).get("section"))
    if (requested) setSectionState(requested)
  }, [preview])

  const setSection = (next: Section) => {
    setSectionState(next)
    if (preview) return
    // Keeps ?platform= and ?view= as they are, so a reload or a shared link opens the same dashboard.
    const url = new URL(window.location.href)
    url.searchParams.set("section", next)
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`)
  }
  const setQuery = (value: string) => setQueries((current) => ({ ...current, [section]: value }))

  return {
    section,
    setSection,
    stockRange,
    setStockRange,
    healthPeriod,
    setHealthPeriod,
    generalRange,
    setGeneralRange,
    queries,
    setQuery,
    workspace,
    setWorkspace,
    reportFilters,
    setReportFilters,
  }
}

type Store = ReturnType<typeof useAnalytics>

function Loading() {
  return (
    <div className="ex-section-loading">
      <ActivityIndicator aria-label="Loading dashboard" />
    </div>
  )
}

/**
 * A section's screen. `compact` stacks its charts into one column for a phone; `inlineRange` puts the
 * range control above the charts, where a touch screen has it, instead of in the window's toolbar.
 */
function Screen({ store, section, compact, inlineRange, inWindow }: { store: Store; section: Section; compact?: boolean; inlineRange?: boolean; inWindow?: boolean }) {
  const query = store.queries[section]
  return (
    <React.Suspense fallback={<Loading />}>
      {section === "stocks" ? (
        <StocksScreen range={store.stockRange} onRangeChange={store.setStockRange} query={query} compact={compact} inlineRange={inlineRange} inWindow={inWindow} />
      ) : section === "health" ? (
        <HealthScreen period={store.healthPeriod} onPeriodChange={store.setHealthPeriod} query={query} compact={compact} />
      ) : section === "fitness" ? (
        <FitnessScreen query={query} compact={compact} />
      ) : (
        <GeneralScreen
          range={store.generalRange}
          onRangeChange={store.setGeneralRange}
          query={query}
          filters={store.reportFilters}
          onFiltersChange={store.setReportFilters}
          workspace={store.workspace}
          compact={compact}
        />
      )}
    </React.Suspense>
  )
}

/** Each section's ranges, or none where time doesn't apply. */
function rangeFor(store: Store, section: Section) {
  if (section === "stocks") return { ranges: stockRanges, value: store.stockRange, set: store.setStockRange as (v: string) => void, label: "Chart range" }
  if (section === "health")
    return { ranges: healthPeriods, value: store.healthPeriod, set: store.setHealthPeriod as (v: string) => void, label: "Steps and heart rate period" }
  if (section === "general") return { ranges: generalRanges, value: store.generalRange, set: store.setGeneralRange as (v: string) => void, label: "Report range" }
  return null
}

/** The range control in the toolbar. When the window narrows it moves into More as a list of choices. */
function ToolbarRange({ store }: { store: Store }) {
  const range = rangeFor(store, store.section)
  if (!range) return null
  return (
    <ToolbarItem
      overflow="auto"
      overflowItem={
        <MenuRadioGroup value={range.value} onValueChange={(value) => range.set(value as string)}>
          <MenuGroupLabel>{range.label}</MenuGroupLabel>
          {range.ranges.map((entry) => (
            <MenuRadioItem key={entry.value} value={entry.value}>
              {entry.long}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      }
    >
      <RangeControl ranges={range.ranges} value={range.value} onValueChange={range.set} label={range.label} />
    </ToolbarItem>
  )
}

function subtitleFor(store: Store) {
  switch (store.section) {
    case "stocks":
      return "Markets closed · prices at Friday’s close"
    case "health":
      return "Health · Saturday, November 14"
    case "fitness":
      return "Fitness · Saturday, November 14"
    default:
      return `General charts · ${store.workspace}`
  }
}

/* ── macOS ─────────────────────────────────────────────────────── */

function MacAnalytics({ store }: { store: Store }) {
  const current = sections.find((s) => s.id === store.section)!
  return (
    <MacFrame>
      <Window aria-label="Analytics">
        <WindowSidebar resizable minWidth={180} defaultWidth={220} maxWidth={300} autoSaveId="analytics-example-sidebar">
          <WindowSidebarHeader>
            <Menu onAction={(action) => toast(action === "create" ? "Create a workspace" : `${store.workspace} settings`)}>
              <MenuTrigger variant="plain" tone="neutral" aria-label={`Workspace: ${store.workspace}`}>
                <WindowAppName icon={<Avatar shape="app" size="xs" name={store.workspace} color="auto" />}>{store.workspace}</WindowAppName>
              </MenuTrigger>
              <MenuContent align="start">
                <MenuRadioGroup value={store.workspace} onValueChange={(value) => store.setWorkspace(value as string)}>
                  <MenuGroupLabel>Workspaces</MenuGroupLabel>
                  {["Northwind", "Contoso", "Personal"].map((name) => (
                    <MenuRadioItem key={name} value={name} closeOnSelect>
                      {name}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
                <MenuSeparator />
                <MenuItem value="create">Create Workspace…</MenuItem>
                <MenuItem value="settings">Workspace Settings</MenuItem>
              </MenuContent>
            </Menu>
          </WindowSidebarHeader>
          <Sidebar aria-label="Dashboards">
            <SidebarSection title="Dashboards">
              {sections.map((s) => (
                <SidebarItem key={s.id} icon={<s.icon />} current={store.section === s.id} onClick={() => store.setSection(s.id)}>
                  {s.label}
                </SidebarItem>
              ))}
            </SidebarSection>
          </Sidebar>
        </WindowSidebar>
        <WindowTitlebar>
          <WindowSidebarToggle />
          <Toolbar aria-label={current.label}>
            <ToolbarTitle subtitle={subtitleFor(store)}>{current.title}</ToolbarTitle>
            <ToolbarSpacer />
            <ToolbarRange store={store} />
            {store.section === "general" ? (
              <>
                <FilterMenu groups={accountFilters} value={store.reportFilters} onValueChange={store.setReportFilters} overflow="auto" priority={1} />
                <ToolbarMenu
                  label="Export"
                  icon={<ShareIcon aria-hidden="true" />}
                  overflow="auto"
                  labelVisibility="never"
                  onAction={(value) => toast(`Exported the report as ${String(value).toUpperCase()}`)}
                >
                  <MenuItem value="pdf">Export as PDF…</MenuItem>
                  <MenuItem value="csv">Export Accounts as CSV…</MenuItem>
                  <MenuSeparator />
                  <MenuItem value="link">Copy Link to Report</MenuItem>
                </ToolbarMenu>
              </>
            ) : null}
            <ToolbarSearchField
              aria-label={current.search}
              placeholder={current.search}
              value={store.queries[store.section]}
              onChange={(event) => store.setQuery(event.currentTarget.value)}
            />
          </Toolbar>
        </WindowTitlebar>
        <WindowBody className="ex-analytics-body" data-section={store.section}>
          <Screen store={store} section={store.section} inWindow />
        </WindowBody>
      </Window>
    </MacFrame>
  )
}

/* ── iPad and iPhone ───────────────────────────────────────────── */

/** A dashboard on a touch screen: a navigation stack with a large title, or Stocks' list and detail. */
function TouchSection({ store, section }: { store: Store; section: (typeof sections)[number] }) {
  const compact = useSizeClass().horizontal === "compact"
  if (section.id === "stocks") return <Screen store={store} section="stocks" compact={compact} inlineRange />
  const range = rangeFor(store, section.id)
  return (
    <NavigationStack className="ex-phone-stack" data-section={section.id}>
      <NavigationBar title={section.title} largeTitle>
        {!compact && range ? (
          <NavigationBarTrailing>
            <RangeControl ranges={range.ranges} value={range.value} onValueChange={range.set} label={range.label} />
          </NavigationBarTrailing>
        ) : null}
      </NavigationBar>
      <Screen store={store} section={section.id} compact={compact} />
    </NavigationStack>
  )
}

/** The same dashboards as the Mac's sidebar, from one list: a sidebar on an iPad, a tab bar on an iPhone. */
function TouchAnalytics({ store }: { store: Store }) {
  return (
    <div className="ex-app-root">
      <TabView aria-label="Dashboards" value={store.section} onValueChange={(value) => store.setSection(value as Section)} className="ex-analytics-tabs">
        {sections.map((s) => (
          <Tab key={s.id} value={s.id} label={s.label} icon={<s.icon />}>
            <TouchSection store={store} section={s} />
          </Tab>
        ))}
      </TabView>
    </div>
  )
}

function AnalyticsApp() {
  const store = useAnalytics()
  const { platform } = useStage()
  if (platform === "ios") {
    return (
      <Phone label="Analytics on iPhone">
        <TouchAnalytics store={store} />
      </Phone>
    )
  }
  if (platform === "ipados") {
    return (
      <Pad label="Analytics on iPad">
        <TouchAnalytics store={store} />
      </Pad>
    )
  }
  return <MacAnalytics store={store} />
}

function AnalyticsExample() {
  return (
    <ExampleShell title="Analytics" platforms={["macos", "ipados", "ios"]}>
      <AnalyticsApp />
    </ExampleShell>
  )
}

export { AnalyticsApp, AnalyticsExample }
