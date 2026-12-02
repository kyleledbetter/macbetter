"use client"

import { Button } from "macbetter/button"
import { DeviceFrame } from "macbetter/device-frame"
import { List, ListRow, ListRowAccessory, ListRowSubtitle, ListRowTitle, ListSection } from "macbetter/list"
import { NavigationBar, NavigationBarBackButton, NavigationScreen, NavigationStack } from "macbetter/navigation-bar"
import { TextField } from "macbetter/text-field"
import { ArrowUpIcon } from "lucide-react"
import { useState } from "react"

const messages = [
  "Are we still on for the hike on Saturday?",
  "Yes. I'll bring the trail map.",
  "Should we start at the north lot?",
  "It fills up early. Let's meet there at 7.",
  "Perfect. I'll pack lunch for both of us.",
  "Don't forget the sunscreen this time.",
  "Ha, noted. See you Saturday.",
  "Weather says clear skies all day.",
]

export default function Example() {
  const [path, setPath] = useState<string[]>([])
  const [draft, setDraft] = useState("")

  return (
    <DeviceFrame scale={0.78}>
      <NavigationStack path={path} onPathChange={setPath}>
        <NavigationScreen title="Messages">
          <NavigationBar largeTitle />
          <List variant="plain" aria-label="Conversations">
            <ListSection>
              <ListRow onClick={() => setPath(["hike"])}>
                <ListRowTitle>Jordan</ListRowTitle>
                <ListRowSubtitle>Weather says clear skies all day.</ListRowSubtitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
            </ListSection>
          </List>
        </NavigationScreen>

        {/* The thread scrolls itself; the composer stays under it. */}
        <NavigationScreen value="hike" title="Jordan" scroll={false}>
          <NavigationBar>
            <NavigationBarBackButton />
          </NavigationBar>
          <div data-navigation-scroller="" style={{ overflowY: "auto", display: "grid", alignContent: "start", gap: 8, padding: 16 }}>
            {[...messages, ...messages].map((text, i) => (
              <p
                key={i}
                className="mb-text-body"
                style={{
                  margin: 0,
                  maxWidth: "75%",
                  justifySelf: i % 2 ? "end" : "start",
                  padding: "8px 12px",
                  borderRadius: 18,
                  background: i % 2 ? "var(--mb-accent)" : "var(--mb-fill-secondary)",
                  color: i % 2 ? "var(--mb-on-accent)" : "var(--mb-label)",
                }}
              >
                {text}
              </p>
            ))}
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setDraft("")
            }}
            style={{ flex: "none", display: "flex", gap: 8, alignItems: "center", padding: "8px 16px" }}
          >
            <TextField aria-label="Message" placeholder="Message" value={draft} onChange={(event) => setDraft(event.target.value)} style={{ flex: 1 }} />
            <Button type="submit" shape="circle" aria-label="Send">
              <ArrowUpIcon aria-hidden="true" />
            </Button>
          </form>
        </NavigationScreen>
      </NavigationStack>
    </DeviceFrame>
  )
}
