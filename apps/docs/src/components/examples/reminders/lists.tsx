"use client"

import { Button } from "macbetter/button"
import { useNavigationSplitView } from "macbetter/navigation-split-view"
import { SearchField } from "macbetter/search-field"
import { Sidebar, SidebarItem, SidebarSection } from "macbetter/sidebar"
import { ListIcon, PlusIcon } from "lucide-react"
import { useView } from "./app"
import { DetailsSheet, ReminderDetails } from "./details"
import { SearchResults } from "./list-screen"
import { count, smartLists } from "./model"
import { addList, useReminders } from "./store"

/** Today, Scheduled, All, Flagged and Completed, two to a row, each with its count. */
function SmartListGrid() {
  const state = useReminders()
  const { selected, select } = useView()
  const { layout } = useNavigationSplitView()
  return (
    <ul className="ex-rem-tiles" aria-label="Smart lists">
      {smartLists.map(({ id, name, color, icon: Icon }) => {
        const n = count(state, id)
        return (
          <li key={id}>
            <button
              type="button"
              className="ex-rem-tile"
              data-color={color}
              // A pushed stack has no lasting selection: the tile you came back from isn't highlighted.
              aria-current={selected === id && layout !== "compact" ? "page" : undefined}
              aria-label={id === "completed" ? name : `${name}, ${n} ${n === 1 ? "reminder" : "reminders"}`}
              onClick={() => select(id)}
            >
              <span className="ex-rem-tile-icon" aria-hidden="true">
                <Icon />
              </span>
              {id === "completed" ? null : (
                <span className="ex-rem-tile-count" aria-hidden="true">
                  {n}
                </span>
              )}
              <span className="ex-rem-tile-name" aria-hidden="true">
                {name}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * The sidebar on a Mac or iPad, and the first screen on a phone: search, the smart lists and your
 * own lists. The split view turns the sidebar rows into an inset grouped list with chevrons when
 * it's a pushed stack.
 */
function Lists() {
  const state = useReminders()
  const { selected, select, query, setQuery, detailsOpen, setDetailsOpen } = useView()
  const { layout } = useNavigationSplitView()
  const compact = layout === "compact"
  const searching = compact && query.trim() !== ""

  return (
    <div className="ex-rem-sidebar">
      <SearchField
        aria-label="Search reminders"
        placeholder="Search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        groupClassName="ex-rem-search"
      />
      {searching ? (
        <>
          <SearchResults query={query} />
          {selected === null ? (
            <DetailsSheet open={detailsOpen} onOpenChange={setDetailsOpen} title="Details">
              <ReminderDetails />
            </DetailsSheet>
          ) : null}
        </>
      ) : (
        <>
          <SmartListGrid />
          <Sidebar aria-label="My Lists" selection="gray" className="ex-rem-lists">
            <SidebarSection title="My Lists">
              {state.lists.map((list) => (
                <SidebarItem
                  key={list.id}
                  icon={
                    <span className="ex-rem-list-icon" data-color={list.color}>
                      <ListIcon />
                    </span>
                  }
                  badge={count(state, list.id)}
                  badgeLabel={`${count(state, list.id)} reminders`}
                  current={selected === list.id}
                  onClick={() => select(list.id)}
                >
                  {list.name}
                </SidebarItem>
              ))}
            </SidebarSection>
          </Sidebar>
        </>
      )}
      <div className="ex-rem-sidebar-bar">
        <Button variant="plain" size="sm" className="ex-rem-add-list" onClick={() => select(addList())}>
          <PlusIcon aria-hidden="true" />
          Add List
        </Button>
      </div>
    </div>
  )
}

export { Lists }
