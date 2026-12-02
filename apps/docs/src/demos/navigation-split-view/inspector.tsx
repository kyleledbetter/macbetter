"use client"

import { Button } from "macbetter/button"
import { DeviceFrame } from "macbetter/device-frame"
import { Inspector, InspectorBody, InspectorSection, InspectorSectionTitle, InspectorToggle } from "macbetter/inspector"
import { List, ListRow, ListRowAccessory, ListRowSubtitle, ListRowTitle, ListSection } from "macbetter/list"
import {
  NavigationSplitView,
  NavigationSplitViewDetail,
  NavigationSplitViewSidebar,
  useNavigationSplitView,
} from "macbetter/navigation-split-view"
import { usePlatform } from "macbetter/platform"
import { InfoIcon } from "lucide-react"
import { useState } from "react"

const reminders = [
  { id: "r1", title: "Renew passport", due: "Friday", notes: "Photos are in the top drawer." },
  { id: "r2", title: "Book the dentist", due: "Next week", notes: "Ask for an afternoon slot." },
  { id: "r3", title: "Return the library books", due: "Today", notes: "Three books, due by 6 PM." },
]

/** Each row's Info button selects the reminder and opens the inspector from code. */
function Reminders({ onSelect }: { onSelect: (id: string) => void }) {
  const { setInspectorOpen } = useNavigationSplitView()
  return (
    <List variant="plain" aria-label="Reminders">
      <ListSection>
        {reminders.map((item) => (
          <ListRow key={item.id}>
            <ListRowTitle>{item.title}</ListRowTitle>
            <ListRowSubtitle>{item.due}</ListRowSubtitle>
            <ListRowAccessory>
              <Button
                variant="plain"
                shape="circle"
                size="sm"
                aria-label={`Details of ${item.title}`}
                onClick={() => {
                  onSelect(item.id)
                  setInspectorOpen(true)
                }}
              >
                <InfoIcon aria-hidden="true" />
              </Button>
            </ListRowAccessory>
          </ListRow>
        ))}
      </ListSection>
    </List>
  )
}

export function RemindersApp() {
  const [list, setList] = useState<string | null>("personal")
  const [selected, setSelected] = useState("r1")
  const [detailsOpen, setDetailsOpen] = useState(false)
  const item = reminders.find((r) => r.id === selected)

  return (
    <NavigationSplitView aria-label="Reminders" sidebarSelection={list} onSidebarSelectionChange={setList} defaultPreferredCompactColumn="detail">
      <NavigationSplitViewSidebar title="Lists" idealWidth={200}>
        <List aria-label="Lists">
          <ListSection>
            <ListRow aria-current={list === "personal" || undefined} onClick={() => setList("personal")}>
              <ListRowTitle>Personal</ListRowTitle>
            </ListRow>
          </ListSection>
        </List>
      </NavigationSplitViewSidebar>
      <NavigationSplitViewDetail
        title="Personal"
        toolbar={<InspectorToggle />}
        inspectorOpen={detailsOpen}
        onInspectorOpenChange={setDetailsOpen}
        inspector={
          <Inspector aria-label="Details" minWidth={240}>
            <InspectorBody>
              <InspectorSection>
                <InspectorSectionTitle>{item?.title}</InspectorSectionTitle>
                <p className="mb-text-body">Due {item?.due}</p>
                <p className="mb-text-callout mb-label-secondary">{item?.notes}</p>
              </InspectorSection>
            </InspectorBody>
          </Inspector>
        }
      >
        <Reminders onSelect={setSelected} />
      </NavigationSplitViewDetail>
    </NavigationSplitView>
  )
}

export default function Example() {
  const platform = usePlatform()
  if (platform === "ios") {
    return (
      <DeviceFrame scale={0.6} role="group" aria-label="Reminders on iPhone">
        <RemindersApp />
      </DeviceFrame>
    )
  }
  return (
    <div style={{ width: "100%", height: 420, overflow: "hidden", borderRadius: 12, boxShadow: "0 0 0 0.5px var(--mb-separator)" }}>
      <RemindersApp />
    </div>
  )
}
