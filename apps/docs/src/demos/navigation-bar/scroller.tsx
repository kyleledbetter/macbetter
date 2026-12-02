"use client"

import { Artwork } from "macbetter/artwork"
import { DeviceFrame } from "macbetter/device-frame"
import { List, ListRow, ListRowAccessory, ListRowSubtitle, ListRowTitle, ListSection } from "macbetter/list"
import {
  NavigationBar,
  NavigationBarBackButton,
  NavigationScreen,
  NavigationStack,
} from "macbetter/navigation-bar"
import { useState } from "react"

const shows = [
  { id: "field-notes", title: "Field Notes", host: "Inès Moreau", variant: "topo", palette: "forest" },
  { id: "night-shift", title: "Night Shift", host: "Kofi Mensah", variant: "orbit", palette: "dusk" },
  { id: "small-batch", title: "Small Batch", host: "Wren Takahashi", variant: "halftone", palette: "citrus" },
  { id: "the-long-way", title: "The Long Way", host: "Hollis Grant", variant: "strata", palette: "sunset" },
  { id: "open-water", title: "Open Water", host: "Amara Okafor", variant: "ribbon", palette: "ocean" },
  { id: "slow-radio", title: "Slow Radio", host: "Theo Lindqvist", variant: "aurora", palette: "berry" },
] as const

const episodes = ["Where the river bends", "Notes from the night ferry", "A field guide to rain", "Salt, smoke and cedar"]

export default function Example() {
  const [path, setPath] = useState<string[]>([])

  return (
    <DeviceFrame scale={0.78}>
      <NavigationStack path={path} onPathChange={setPath}>
        <NavigationScreen title="Library">
          <NavigationBar largeTitle />
          <List variant="plain">
            <ListSection>
              {shows.map((show) => (
                <ListRow key={show.id} onClick={() => setPath([show.id])}>
                  <ListRowTitle>{show.title}</ListRowTitle>
                  <ListRowSubtitle>{show.host}</ListRowSubtitle>
                  <ListRowAccessory type="disclosure" />
                </ListRow>
              ))}
            </ListSection>
          </List>
        </NavigationScreen>

        {shows.map((show) => (
          <NavigationScreen key={show.id} value={show.id} title={show.title}>
            <NavigationBar>
              <NavigationBarBackButton />
            </NavigationBar>
            <div style={{ display: "grid", justifyItems: "center", gap: 4, padding: "8px 16px 16px" }}>
              <Artwork seed={show.id} variant={show.variant} palette={show.palette} size={168} radius={16} />
              <div className="mb-text-title-2" style={{ marginTop: 10 }}>{show.title}</div>
              <div className="mb-text-subheadline mb-label-secondary">{show.host}</div>
            </div>
            <section aria-labelledby={`${show.id}-more`}>
              <h2 id={`${show.id}-more`} className="mb-text-title-3" style={{ margin: "8px 16px" }}>
                More like this
              </h2>
              {/* A horizontal shelf scrolls on its own; the swipe back starts only at the screen's edge. */}
              <div
                style={{
                  display: "flex",
                  gap: 12,
                  overflowX: "auto",
                  padding: "0 16px 8px",
                  scrollPaddingInline: 16,
                  scrollSnapType: "x mandatory",
                  scrollbarWidth: "none",
                }}
              >
                {shows
                  .filter((other) => other.id !== show.id)
                  .map((other) => (
                    <div key={other.id} style={{ flex: "none", width: 128, scrollSnapAlign: "start" }}>
                      <Artwork seed={other.id} variant={other.variant} palette={other.palette} size={128} radius={12} />
                      <div className="mb-text-subheadline" style={{ marginTop: 6 }}>{other.title}</div>
                    </div>
                  ))}
              </div>
            </section>
            <List variant="plain">
              <ListSection header="Episodes">
                {episodes.map((episode, index) => (
                  <ListRow key={episode}>
                    <ListRowTitle>{episode}</ListRowTitle>
                    <ListRowSubtitle>{`${index + 2} days ago · ${32 + index * 7} min`}</ListRowSubtitle>
                  </ListRow>
                ))}
              </ListSection>
            </List>
          </NavigationScreen>
        ))}
      </NavigationStack>
    </DeviceFrame>
  )
}
