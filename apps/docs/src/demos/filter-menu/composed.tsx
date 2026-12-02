"use client"

import { FilterMenu, FilterMenuClear, FilterMenuGroup, FilterMenuOption } from "macbetter/filter-menu"

export default function Example() {
  return (
    <FilterMenu label="Filter files" defaultValue={{ kind: "images" }}>
      <FilterMenuGroup name="kind" title="Kind" defaultValue="any">
        <FilterMenuOption value="any">Any Kind</FilterMenuOption>
        <FilterMenuOption value="documents">Documents</FilterMenuOption>
        <FilterMenuOption value="images">Images</FilterMenuOption>
        <FilterMenuOption value="folders">Folders</FilterMenuOption>
      </FilterMenuGroup>
      <FilterMenuGroup name="tags" title="Tags" selection="multiple">
        <FilterMenuOption value="red">Red</FilterMenuOption>
        <FilterMenuOption value="blue">Blue</FilterMenuOption>
        <FilterMenuOption value="green">Green</FilterMenuOption>
      </FilterMenuGroup>
      <FilterMenuClear>Show All Files</FilterMenuClear>
    </FilterMenu>
  )
}
