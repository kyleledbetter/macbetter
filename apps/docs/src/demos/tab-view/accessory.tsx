"use client"

import { Button } from "macbetter/button"
import { DeviceFrame } from "macbetter/device-frame"
import { List, ListRow, ListRowAccessory, ListRowSubtitle, ListRowTitle, ListSection } from "macbetter/list"
import { NavigationBar, NavigationScreen, NavigationStack } from "macbetter/navigation-bar"
import { Tab, TabView } from "macbetter/tab-view"
import { FastForwardIcon, HouseIcon, LibraryIcon, PauseIcon, PlayIcon, SearchIcon } from "lucide-react"
import { useState } from "react"

const episodes = [
  { id: "tides", title: "Reading the tides", show: "Field Notes", length: "38 min" },
  { id: "bread", title: "A starter that never dies", show: "Slow Kitchen", length: "42 min" },
  { id: "maps", title: "Maps drawn from memory", show: "Field Notes", length: "29 min" },
  { id: "bees", title: "What the bees know", show: "Small Wonders", length: "51 min" },
  { id: "ferry", title: "The last ferry home", show: "Night Shift", length: "33 min" },
  { id: "clay", title: "Learning to throw clay", show: "Slow Kitchen", length: "45 min" },
  { id: "stars", title: "Counting stars by hand", show: "Small Wonders", length: "36 min" },
  { id: "rain", title: "Recording rain", show: "Night Shift", length: "27 min" },
  { id: "salt", title: "Salt roads", show: "Field Notes", length: "48 min" },
  { id: "lamps", title: "Lamplighters", show: "Night Shift", length: "31 min" },
]

// Each tab is a stack with its own path, kept while you switch tabs.
function EpisodeStack({ title }: { title: string }) {
  const [path, setPath] = useState<string[]>([])
  const open = episodes.find((episode) => episode.id === path[0])
  return (
    <NavigationStack path={path} onPathChange={setPath}>
      <NavigationScreen title={title}>
        <NavigationBar largeTitle />
        <List variant="plain" aria-label={title}>
          <ListSection>
            {episodes.map((episode) => (
              <ListRow key={episode.id} onClick={() => setPath([episode.id])}>
                <ListRowTitle>{episode.title}</ListRowTitle>
                <ListRowSubtitle>
                  {episode.show} · {episode.length}
                </ListRowSubtitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
            ))}
          </ListSection>
        </List>
      </NavigationScreen>
      {open ? (
        <NavigationScreen value={open.id} title={open.title}>
          <NavigationBar />
          <p className="mb-text-body" style={{ margin: 0, padding: "8px 20px" }}>
            {open.show} · {open.length}
          </p>
        </NavigationScreen>
      ) : null}
    </NavigationStack>
  )
}

function NowPlaying() {
  const [playing, setPlaying] = useState(true)
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <span
        aria-hidden="true"
        style={{
          flex: "none",
          width: 34,
          height: 34,
          borderRadius: 8,
          background: "linear-gradient(135deg, oklch(0.72 0.15 40), oklch(0.55 0.18 330))",
        }}
      />
      <span style={{ display: "grid", flex: 1, minWidth: 0 }}>
        <span className="mb-text-subheadline" style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          Reading the tides
        </span>
        <span className="mb-text-footnote mb-label-secondary">Field Notes</span>
      </span>
      <Button variant="plain" tone="neutral" shape="circle" aria-label={playing ? "Pause" : "Play"} onClick={() => setPlaying(!playing)}>
        {playing ? <PauseIcon aria-hidden="true" fill="currentColor" /> : <PlayIcon aria-hidden="true" fill="currentColor" />}
      </Button>
      <Button variant="plain" tone="neutral" shape="circle" aria-label="Skip forward">
        <FastForwardIcon aria-hidden="true" fill="currentColor" />
      </Button>
    </div>
  )
}

function Listen() {
  const [tab, setTab] = useState("home")
  return (
    <TabView aria-label="Listen" value={tab} onValueChange={setTab} bottomAccessory={<NowPlaying />}>
      <Tab value="home" label="Home" icon={<HouseIcon />}>
        <EpisodeStack title="Home" />
      </Tab>
      <Tab value="library" label="Library" icon={<LibraryIcon />}>
        <EpisodeStack title="Library" />
      </Tab>
      <Tab value="search" label="Search" icon={<SearchIcon />} placement="pinned">
        <EpisodeStack title="Search" />
      </Tab>
    </TabView>
  )
}

export default function Example() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
      <DeviceFrame device="ipad" scale={0.36} role="group" aria-label="Listen on iPad">
        <Listen />
      </DeviceFrame>
      <DeviceFrame scale={0.5} role="group" aria-label="Listen on iPhone">
        <Listen />
      </DeviceFrame>
    </div>
  )
}
