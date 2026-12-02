"use client"

import {
  List,
  ListRow,
  ListRowAccessory,
  ListRowSwipeAction,
  ListRowSwipeActions,
  ListRowTitle,
  ListRowValue,
  ListSection,
  type ListVariant,
} from "macbetter/list"
import { Switch } from "macbetter/switch"
import { ArchiveIcon, PinIcon } from "lucide-react"

const variants: ListVariant[] = ["inset-grouped", "grouped", "plain"]

export default function Example() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", width: "100%" }}>
      {variants.map((variant) => (
        <List key={variant} variant={variant} aria-label={`Saved networks, ${variant}`}>
          <ListSection header={variant}>
            <ListRow href="#home">
              <ListRowTitle>Home</ListRowTitle>
              <ListRowValue>Joined</ListRowValue>
              <ListRowAccessory type="disclosure" />
              <ListRowSwipeActions side="leading">
                <ListRowSwipeAction tint="yellow" icon={<PinIcon />}>
                  Pin
                </ListRowSwipeAction>
              </ListRowSwipeActions>
              <ListRowSwipeActions>
                <ListRowSwipeAction role="destructive" removesRow={false}>
                  Forget
                </ListRowSwipeAction>
              </ListRowSwipeActions>
            </ListRow>
            <ListRow>
              <ListRowTitle>Office</ListRowTitle>
              <ListRowAccessory>
                <Switch aria-label="Auto-join Office" defaultChecked />
              </ListRowAccessory>
              <ListRowSwipeActions>
                <ListRowSwipeAction tint="indigo" icon={<ArchiveIcon />}>
                  Archive
                </ListRowSwipeAction>
              </ListRowSwipeActions>
            </ListRow>
            <ListRow href="#cafe">
              <ListRowTitle>Corner Café</ListRowTitle>
              <ListRowAccessory type="disclosure" />
              <ListRowSwipeActions>
                <ListRowSwipeAction role="destructive" removesRow={false}>
                  Forget
                </ListRowSwipeAction>
              </ListRowSwipeActions>
            </ListRow>
          </ListSection>
        </List>
      ))}
    </div>
  )
}
