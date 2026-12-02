"use client"

import type { Platform } from "macbetter"
import { Avatar } from "macbetter/avatar"
import {
  ContentUnavailable,
  ContentUnavailableDescription,
  ContentUnavailableIcon,
  ContentUnavailableTitle,
} from "macbetter/content-unavailable"
import {
  List,
  ListRow,
  ListRowAccessory,
  ListRowIcon,
  ListRowSubtitle,
  ListRowTitle,
  ListRowValue,
  ListSection,
} from "macbetter/list"
import {
  LargeTitle,
  NavigationBar,
  NavigationBarBackButton,
  NavigationScreen,
  NavigationStack,
} from "macbetter/navigation-bar"
import {
  NavigationSplitView,
  NavigationSplitViewDetail,
  NavigationSplitViewSidebar,
} from "macbetter/navigation-split-view"
import { SearchField } from "macbetter/search-field"
import { Sidebar, SidebarItem, SidebarSection } from "macbetter/sidebar"
import { useSizeClass } from "macbetter/size-class"
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarTitle } from "macbetter/toolbar"
import { Window, WindowBody, WindowSidebar, WindowTitlebar, WindowTrafficLights } from "macbetter/window"
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon } from "lucide-react"
import * as React from "react"
import "./settings.css"
import { ExampleShell, MacFrame, Pad, Phone, useStage } from "../shell"
import { useAppTheme } from "../use-app-theme"
import {
  accents,
  initialSettings,
  paneGroups,
  screenIds,
  screenTitle,
  searchPanes,
  type Pane,
  type PaneId,
  type ScreenId,
  type SettingsState,
} from "./data"
import { PaneContent, rowValue, type Set } from "./panes"

/* ── State ─────────────────────────────────────────────────────── */

/** The pane the Mac and iPad show when nothing is chosen yet. iPhone shows the list instead. */
const defaultPane: PaneId = "appearance"

/**
 * One store for every platform: the settings, and where you are as a path of screens
 * (`["general", "about"]`), with the Mac's back and forward history around it.
 */
function useSettings() {
  const [s, setState] = React.useState(initialSettings)
  const set = React.useCallback<Set>((key, value) => setState((prev) => ({ ...prev, [key]: value })), [])
  const [nav, setNav] = React.useState<{ history: ScreenId[][]; index: number }>({ history: [[]], index: 0 })
  const path = nav.history[nav.index]
  const navigate = React.useCallback((next: ScreenId[]) => {
    setNav(({ history, index }) =>
      history[index].join("/") === next.join("/")
        ? { history, index }
        : { history: [...history.slice(0, index + 1), next], index: index + 1 }
    )
  }, [])
  const go = (delta: number) =>
    setNav(({ history, index }) => ({ history, index: Math.min(history.length - 1, Math.max(0, index + delta)) }))
  return {
    s,
    set,
    path,
    navigate,
    back: () => go(-1),
    forward: () => go(1),
    canGoBack: nav.index > 0,
    canGoForward: nav.index < nav.history.length - 1,
  }
}

type Store = ReturnType<typeof useSettings>

function useSettingsTheme(s: SettingsState, platform: Platform) {
  return useAppTheme({
    platform,
    accent: accents.find((accent) => accent.id === s.accent)?.color || undefined,
    scheme: s.appearance === "auto" ? undefined : s.appearance,
  })
}

function groupsMatching(query: string) {
  const matches = new Set(searchPanes(query).map((pane) => pane.id))
  return paneGroups.map((group) => group.filter((pane) => matches.has(pane.id))).filter((group) => group.length)
}

function NoResults({ query, size }: { query: string; size?: "sm" | "md" }) {
  return (
    <ContentUnavailable size={size} role="status" className="ex-settings-empty">
      <ContentUnavailableIcon>
        <SearchIcon />
      </ContentUnavailableIcon>
      <ContentUnavailableTitle>No results for “{query.trim()}”</ContentUnavailableTitle>
      <ContentUnavailableDescription>Check the spelling or try a new search.</ContentUnavailableDescription>
    </ContentUnavailable>
  )
}

/* ── macOS ─────────────────────────────────────────────────────── */

function Tile({ pane }: { pane: Pane }) {
  const Glyph = pane.icon
  const color = pane.color === "gray" ? "light-dark(#8e8e93, #6c6c70)" : `var(--mb-${pane.color})`
  return (
    <span className="ex-tile ex-settings-tile" style={{ "--ex-tile": color } as React.CSSProperties}>
      <Glyph aria-hidden="true" />
    </span>
  )
}

function MacSettings({ s, set, path, navigate, back, forward, canGoBack, canGoForward }: Store) {
  const [query, setQuery] = React.useState("")
  const shown = path.length ? path : [defaultPane]
  const pane = shown[0]
  const screen = shown[shown.length - 1]
  const groups = groupsMatching(query)
  const themeProps = useSettingsTheme(s, "macos")

  return (
    <MacFrame maxWidth={860} maxHeight={660}>
      <Window
        aria-label="System Settings"
        {...themeProps}
        className="ex-settings-window"
        onKeyDown={(event) => {
          // ⌘[ and ⌘] go back and forward, as in System Settings.
          if (!event.metaKey || event.altKey || event.ctrlKey) return
          if (event.key === "[" && canGoBack) back()
          else if (event.key === "]" && canGoForward) forward()
          else return
          event.preventDefault()
        }}
      >
        <WindowSidebar>
          <WindowTrafficLights />
          <div className="ex-settings-sidebar">
            <div className="ex-settings-search">
              <SearchField
                size="sm"
                aria-label="Search settings"
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
              />
            </div>
            <Sidebar aria-label="Settings panes">
              {query ? null : (
                <SidebarSection>
                  <SidebarItem
                    className="ex-profile-item"
                    icon={<Avatar name="Avery Chen" size="sm" color="orange" />}
                    current={pane === "account"}
                    onClick={() => navigate(["account"])}
                  >
                    <span className="ex-profile-name">Avery Chen</span>
                    <span className="ex-profile-sub">Apple Account</span>
                  </SidebarItem>
                </SidebarSection>
              )}
              {groups.map((group) => (
                <SidebarSection key={group[0].id}>
                  {group.map((item) => (
                    <SidebarItem
                      key={item.id}
                      icon={<Tile pane={item} />}
                      current={pane === item.id}
                      onClick={() => navigate([item.id])}
                    >
                      {item.label}
                    </SidebarItem>
                  ))}
                </SidebarSection>
              ))}
            </Sidebar>
            {groups.length ? null : <NoResults query={query} size="sm" />}
          </div>
        </WindowSidebar>
        <WindowTitlebar bordered={false}>
          <Toolbar aria-label="Navigation">
            <ToolbarGroup aria-label="History">
              <ToolbarButton aria-label="Back" aria-keyshortcuts="Meta+[" disabled={!canGoBack} onClick={back}>
                <ChevronLeftIcon aria-hidden="true" />
              </ToolbarButton>
              <ToolbarButton aria-label="Forward" aria-keyshortcuts="Meta+]" disabled={!canGoForward} onClick={forward}>
                <ChevronRightIcon aria-hidden="true" />
              </ToolbarButton>
            </ToolbarGroup>
            <ToolbarTitle>{screenTitle(screen)}</ToolbarTitle>
          </Toolbar>
        </WindowTitlebar>
        <WindowBody>
          <div key={shown.join("/")} className="ex-settings-content" role="region" aria-label={screenTitle(screen)}>
            <PaneContent
              id={screen}
              s={s}
              set={set}
              platform="macos"
              open={(id) => navigate([...shown, id])}
            />
          </div>
        </WindowBody>
      </Window>
    </MacFrame>
  )
}

/* ── iPhone and iPad ───────────────────────────────────────────── */

function ProfileRow({ onClick, current }: { onClick: () => void; current?: boolean }) {
  return (
    <ListSection>
      <ListRow onClick={onClick} className="ex-profile-row" aria-current={current || undefined}>
        <span className="ex-profile-avatar">
          <Avatar name="Avery Chen" size="lg" color="orange" />
        </span>
        <ListRowTitle className="ex-profile-title">Avery Chen</ListRowTitle>
        <ListRowSubtitle>Apple Account, iCloud, and more</ListRowSubtitle>
        <ListRowAccessory type="disclosure" />
      </ListRow>
    </ListSection>
  )
}

function RootList({
  s,
  query,
  onQueryChange,
  current,
  onOpen,
  largeTitle,
}: {
  /** Draws the large title in the list, for a sidebar whose bar shows it only once it scrolls away. */
  largeTitle?: boolean
  s: SettingsState
  query: string
  onQueryChange: (query: string) => void
  current?: PaneId
  onOpen: (id: PaneId) => void
}) {
  const groups = groupsMatching(query)
  return (
    <>
      {largeTitle ? <LargeTitle className="ex-settings-large-title">Settings</LargeTitle> : null}
      <div className="ex-ios-search ex-settings-ios-search">
        <SearchField aria-label="Search settings" value={query} onChange={(e) => onQueryChange(e.currentTarget.value)} />
      </div>
      {groups.length ? (
        <List className="ex-pane-list" aria-label="Settings">
          {query ? null : <ProfileRow onClick={() => onOpen("account")} current={current === "account"} />}
          {groups.map((group) => (
            <ListSection key={group[0].id}>
              {group.map((pane) => {
                const Glyph = pane.icon
                return (
                  <ListRow key={pane.id} onClick={() => onOpen(pane.id)} aria-current={current === pane.id || undefined}>
                    <ListRowIcon color={pane.color}>
                      <Glyph aria-hidden="true" />
                    </ListRowIcon>
                    <ListRowTitle>{pane.label}</ListRowTitle>
                    {rowValue(pane.id, s) ? <ListRowValue>{rowValue(pane.id, s)}</ListRowValue> : null}
                    <ListRowAccessory type="disclosure" />
                  </ListRow>
                )
              })}
            </ListSection>
          ))}
        </List>
      ) : (
        <NoResults query={query} />
      )}
    </>
  )
}

/**
 * Every screen that can be pushed. A stack only mounts the ones on its path (and one that's
 * leaving), so listing them all costs nothing and keeps a popped screen on the page as it slides out.
 */
function PushedScreens({ store, platform }: { store: Store; platform: Platform }) {
  const { s, set, path, navigate } = store
  return screenIds.map((id) => (
    <NavigationScreen key={id} value={id} title={screenTitle(id)} className="ex-settings-screen">
      <NavigationBar>
        <NavigationBarBackButton />
      </NavigationBar>
      <PaneContent
        id={id}
        s={s}
        set={set}
        platform={platform}
        open={(next) => navigate([...path.slice(0, path.indexOf(id) + 1), next])}
      />
    </NavigationScreen>
  ))
}

/** iPhone, and iPad in compact width: one push stack from the list of panes. */
function StackSettings({ store, platform }: { store: Store; platform: Platform }) {
  const [query, setQuery] = React.useState("")
  return (
    <NavigationStack path={store.path} onPathChange={(next) => store.navigate(next as ScreenId[])} className="ex-settings-stack">
      <NavigationScreen title="Settings" className="ex-settings-screen">
        <NavigationBar largeTitle />
        <RootList s={store.s} query={query} onQueryChange={setQuery} onOpen={(id) => store.navigate([id])} />
      </NavigationScreen>
      <PushedScreens store={store} platform={platform} />
    </NavigationStack>
  )
}

/** iPad in regular width: the list of panes as a sidebar, and each pane its own stack in the detail. */
function SplitSettings({ store }: { store: Store }) {
  const [query, setQuery] = React.useState("")
  const { s, set, path, navigate } = store
  const pane = (path[0] as PaneId | undefined) ?? defaultPane
  const deeper = path.slice(1)
  return (
    <NavigationSplitView
      aria-label="Settings"
      className="ex-settings-split"
      sidebarSelection={pane}
      onSidebarSelectionChange={(id) => navigate(id ? [id as PaneId] : [])}
      sidebarToggle={false}
    >
      <NavigationSplitViewSidebar title="Settings" className="ex-settings-split-sidebar">
        <RootList
          s={s}
          query={query}
          onQueryChange={setQuery}
          current={pane}
          onOpen={(id) => navigate([id])}
          largeTitle
        />
      </NavigationSplitViewSidebar>
      <NavigationSplitViewDetail title={screenTitle(pane)} className="ex-settings-split-detail">
        <NavigationStack
          key={pane}
          path={deeper}
          onPathChange={(next) => navigate([pane, ...(next as ScreenId[])])}
          className="ex-settings-stack"
        >
          <NavigationScreen title={screenTitle(pane)} className="ex-settings-screen">
            <NavigationBar />
            <PaneContent
              id={pane}
              s={s}
              set={set}
              platform="ipados"
              open={(next) => navigate([pane, next])}
            />
          </NavigationScreen>
          {screenIds
            .filter((id) => id !== pane)
            .map((id) => (
              <NavigationScreen key={id} value={id} title={screenTitle(id)} className="ex-settings-screen">
                <NavigationBar>
                  <NavigationBarBackButton />
                </NavigationBar>
                <PaneContent
                  id={id}
                  s={s}
                  set={set}
                  platform="ipados"
                  open={(next) => navigate([pane, ...deeper.slice(0, deeper.indexOf(id) + 1), next])}
                />
              </NavigationScreen>
            ))}
        </NavigationStack>
      </NavigationSplitViewDetail>
    </NavigationSplitView>
  )
}

/** One tree for touch: a split view in regular width, the iPhone stack in compact width. */
function TouchSettings({ store, platform }: { store: Store; platform: Platform }) {
  const sizeClass = useSizeClass()
  const themeProps = useSettingsTheme(store.s, platform)
  return (
    <div className="ex-app-root ex-settings-root" {...themeProps}>
      {platform !== "ios" && sizeClass.horizontal === "regular" ? (
        <SplitSettings store={store} />
      ) : (
        <StackSettings store={store} platform={platform} />
      )}
    </div>
  )
}

function SettingsApp() {
  const store = useSettings()
  const { platform } = useStage()
  if (platform === "ios") {
    return (
      <Phone label="Settings on iPhone">
        <TouchSettings store={store} platform="ios" />
      </Phone>
    )
  }
  if (platform === "ipados") {
    return (
      <Pad label="Settings on iPad">
        <TouchSettings store={store} platform="ipados" />
      </Pad>
    )
  }
  return <MacSettings {...store} />
}

function SettingsExample() {
  return (
    <ExampleShell title="Settings" platforms={["macos", "ipados", "ios"]}>
      <SettingsApp />
    </ExampleShell>
  )
}

export { SettingsApp, SettingsExample }
