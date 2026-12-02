"use client"

import { Menu, MenuContent, MenuItem, MenuItemIcon, MenuSeparator, MenuTrigger } from "macbetter/menu"
import { ArrowUpDownIcon, CopyIcon, EllipsisIcon, PencilIcon, ShareIcon, TrashIcon } from "lucide-react"

function NoteActions() {
  return (
    <MenuContent>
      <MenuItem value="rename">
        <MenuItemIcon>
          <PencilIcon aria-hidden="true" />
        </MenuItemIcon>
        Rename
      </MenuItem>
      <MenuItem value="duplicate">
        <MenuItemIcon>
          <CopyIcon aria-hidden="true" />
        </MenuItemIcon>
        Duplicate
      </MenuItem>
      <MenuSeparator />
      <MenuItem value="delete" destructive>
        <MenuItemIcon>
          <TrashIcon aria-hidden="true" />
        </MenuItemIcon>
        Delete
      </MenuItem>
    </MenuContent>
  )
}

export default function Example() {
  return (
    <>
      <Menu>
        <MenuTrigger variant="plain" tone="neutral" indicator={false} aria-label="Note actions">
          <EllipsisIcon aria-hidden="true" />
        </MenuTrigger>
        <NoteActions />
      </Menu>
      <Menu>
        <MenuTrigger variant="bezeled" tone="neutral" labelVisibility="never">
          <ShareIcon aria-hidden="true" />
          Share
        </MenuTrigger>
        <NoteActions />
      </Menu>
      <Menu>
        <MenuTrigger variant="bezeled" tone="neutral" labelVisibility="never" indicator={false}>
          <ArrowUpDownIcon aria-hidden="true" />
          Sort By
        </MenuTrigger>
        <NoteActions />
      </Menu>
    </>
  )
}
