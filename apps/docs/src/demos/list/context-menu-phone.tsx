"use client"

import { DeviceFrame } from "macbetter/device-frame"
import {
  List,
  ListRow,
  ListRowAccessory,
  ListRowContextMenu,
  ListRowContextMenuActions,
  ListRowIcon,
  ListRowSwipeAction,
  ListRowSwipeActions,
  ListRowTitle,
  ListRowValue,
  ListSection,
} from "macbetter/list"
import { MenuItem, MenuItemIcon, MenuSeparator } from "macbetter/menu"
import { NavigationBar, NavigationScreen, NavigationStack } from "macbetter/navigation-bar"
import { InfoIcon, ListIcon, PinIcon, ShareIcon, Trash2Icon } from "lucide-react"
import * as React from "react"

type ReminderList = { id: string; name: string; count: number; color: "blue" | "orange" | "green"; pinned: boolean }

const initial: ReminderList[] = [
  { id: "groceries", name: "Groceries", count: 12, color: "green", pinned: false },
  { id: "errands", name: "Errands", count: 4, color: "orange", pinned: false },
  { id: "house", name: "House", count: 7, color: "blue", pinned: false },
]

/** A list's swipe actions and its context menu, in a component of the app's own. */
function ListActions({ list, onPin, onDelete }: { list: ReminderList; onPin: () => void; onDelete: () => void }) {
  return (
    <>
      <ListRowSwipeActions side="trailing" allowsFullSwipe>
        <ListRowSwipeAction role="destructive" icon={<Trash2Icon />} onAction={onDelete}>
          Delete
        </ListRowSwipeAction>
        <ListRowSwipeAction tint="orange" icon={<PinIcon />} onAction={onPin}>
          {list.pinned ? "Unpin" : "Pin"}
        </ListRowSwipeAction>
      </ListRowSwipeActions>
      <ListRowContextMenu>
        <MenuItem>
          <MenuItemIcon>
            <InfoIcon aria-hidden="true" />
          </MenuItemIcon>
          Show List Info
        </MenuItem>
        <MenuItem>
          <MenuItemIcon>
            <ShareIcon aria-hidden="true" />
          </MenuItemIcon>
          Share List
        </MenuItem>
        <MenuSeparator />
        <ListRowContextMenuActions />
      </ListRowContextMenu>
    </>
  )
}

export default function Example() {
  const [lists, setLists] = React.useState(initial)

  return (
    <DeviceFrame scale={0.78}>
      <NavigationStack>
        <NavigationScreen title="Lists">
          <NavigationBar largeTitle />
          <List>
            <ListSection header="My Lists">
              {lists.map((list) => (
                <ListRow key={list.id} onClick={() => {}}>
                  <ListRowIcon color={list.color}>
                    <ListIcon aria-hidden="true" />
                  </ListRowIcon>
                  <ListRowTitle>{list.name}</ListRowTitle>
                  <ListRowValue>{list.count}</ListRowValue>
                  <ListRowAccessory type="disclosure" />
                  <ListActions
                    list={list}
                    onPin={() =>
                      setLists((all) => all.map((each) => (each.id === list.id ? { ...each, pinned: !each.pinned } : each)))
                    }
                    onDelete={() => setLists((all) => all.filter((each) => each.id !== list.id))}
                  />
                </ListRow>
              ))}
            </ListSection>
          </List>
        </NavigationScreen>
      </NavigationStack>
    </DeviceFrame>
  )
}
