"use client"

import {
  ContentUnavailable,
  ContentUnavailableDescription,
  ContentUnavailableIcon,
  ContentUnavailableTitle,
} from "macbetter/content-unavailable"
import { FilterMenu, FilterMenuSummary, type FilterMenuGroupData, type FilterMenuValue } from "macbetter/filter-menu"
import { List, ListRow, ListRowContent, ListRowSwipeAction, ListRowSwipeActions, ListSection } from "macbetter/list"
import { Inspector } from "macbetter/inspector"
import {
  NavigationSplitView,
  NavigationSplitViewContent,
  NavigationSplitViewDetail,
} from "macbetter/navigation-split-view"
import { SearchField } from "macbetter/search-field"
import { CheckIcon, CircleDotIcon, EyeOffIcon, InboxIcon, RotateCcwIcon, UserRoundPlusIcon } from "lucide-react"
import * as React from "react"
import { useSelection } from "./app"
import { kinds, people, personName, type Item, type Status } from "./data"
import { DetailActions, DetailsSheet, ItemDetail, ItemInfo } from "./item"
import { assign, refresh, setFilters, setStatus, useInbox } from "./store"

const groups: FilterMenuGroupData[] = [
  {
    name: "type",
    title: "Types",
    defaultValue: "all",
    options: [
      { value: "all", label: "All Types" },
      ...Object.entries(kinds).map(([value, label]) => ({ value, label, summary: `${label}s` })),
    ],
  },
  {
    name: "person",
    title: "People",
    defaultValue: "anyone",
    options: [
      { value: "anyone", label: "Anyone" },
      { value: "unassigned", label: "Unassigned" },
      ...people.map((person) => ({
        value: person.id,
        label: person.id === "you" ? "Assigned to Me" : person.name,
        summary: person.id === "you" ? "Assigned to me" : `Assigned to ${person.name.split(" ")[0]}`,
      })),
    ],
  },
]

/** A list is a status (open, todo, done) or a team. */
function inList(item: Item, list: string) {
  if (list === "open" || list === "todo" || list === "done") return item.status === list
  return item.team === list && item.status !== "ignored"
}

function matches(item: Item, filters: FilterMenuValue, query: string) {
  const type = filters.type ?? "all"
  const person = filters.person ?? "anyone"
  if (type !== "all" && item.kind !== type) return false
  if (person === "unassigned" ? item.assignee !== null : person !== "anyone" && item.assignee !== person) return false
  const text = `${item.title} ${item.from} ${item.company}`.toLowerCase()
  return text.includes(query.trim().toLowerCase())
}

/** Swipe right for Todo and Done, left for Ignore and Assign. A status list's rows leave when their status changes. */
function RowActions({ item, list }: { item: Item; list: string }) {
  const leaves = list === "open" || list === "todo" || list === "done"
  const move = (status: Status) => () => setStatus(item.id, status)
  const mine = item.assignee === "you"
  return (
    <>
      <ListRowSwipeActions side="leading" allowsFullSwipe>
        {item.status === "done" ? (
          <ListRowSwipeAction tint="blue" icon={<RotateCcwIcon />} removesRow={leaves} onAction={move("open")}>
            Reopen
          </ListRowSwipeAction>
        ) : (
          <>
            {item.status !== "todo" ? (
              <ListRowSwipeAction tint="blue" icon={<CircleDotIcon />} removesRow={leaves} onAction={move("todo")}>
                Todo
              </ListRowSwipeAction>
            ) : null}
            <ListRowSwipeAction tint="green" icon={<CheckIcon />} removesRow={leaves} onAction={move("done")}>
              Done
            </ListRowSwipeAction>
          </>
        )}
      </ListRowSwipeActions>
      <ListRowSwipeActions side="trailing">
        <ListRowSwipeAction role="destructive" icon={<EyeOffIcon />} onAction={move("ignored")}>
          Ignore
        </ListRowSwipeAction>
        {item.status === "todo" ? (
          <ListRowSwipeAction tint="gray" icon={<InboxIcon />} removesRow={leaves} onAction={move("open")}>
            Inbox
          </ListRowSwipeAction>
        ) : (
          <ListRowSwipeAction tint="orange" icon={<UserRoundPlusIcon />} onAction={() => assign(item.id, mine ? null : "you")}>
            {mine ? "Unassign" : "Assign"}
          </ListRowSwipeAction>
        )}
      </ListRowSwipeActions>
    </>
  )
}

function Row({ item, list, current, onSelect }: { item: Item; list: string; current: boolean; onSelect: () => void }) {
  return (
    <ListRow aria-current={current || undefined} onClick={onSelect}>
      <ListRowContent className="ex-inbox-row">
        <span className="ex-inbox-row-top">
          <strong className="ex-inbox-row-from">
            {item.priority === "High" ? (
              <>
                <span className="ex-inbox-row-flag" aria-hidden="true" />
                <span className="mb-visually-hidden">High priority, </span>
              </>
            ) : null}
            {item.from}
          </strong>
          <span className="ex-inbox-row-time">{item.received}</span>
        </span>
        <span className="ex-inbox-row-title">{item.title}</span>
        <span className="ex-inbox-row-meta">
          {kinds[item.kind]} · {item.company} · {personName(item.assignee)}
        </span>
      </ListRowContent>
      <RowActions item={item} list={list} />
    </ListRow>
  )
}

/**
 * A list beside its detail, or a push stack in compact width. The selection is the only state:
 * the split view decides what shows, names the back button and handles the swipe back.
 */
function Triage({ list, title }: { list: string; title: string }) {
  const { items, filters: allFilters } = useInbox()
  const { selected, select } = useSelection()
  const [query, setQuery] = React.useState("")
  const filters = allFilters[list] ?? {}
  const inThisList = items.filter((item) => inList(item, list))
  const shown = inThisList.filter((item) => matches(item, filters, query))
  const id = selected[list] ?? null
  const item = items.find((entry) => entry.id === id)

  return (
    <NavigationSplitView
      aria-label={title}
      className="ex-inbox-split"
      autoSaveId="inbox-example"
      sidebarSelection={item ? id : null}
      onSidebarSelectionChange={(next) => select(list, next)}
    >
      <NavigationSplitViewContent
        title={title}
        subtitle={`${inThisList.length} ${list === "done" ? "done" : list === "todo" ? "to do" : "open"}`}
        minWidth={260}
        idealWidth={330}
        maxWidth={460}
      >
        <div className="ex-inbox-filters">
          <SearchField
            aria-label={`Search ${title}`}
            placeholder="Search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <FilterMenu
            groups={groups}
            value={filters}
            onValueChange={(value) => setFilters(list, value)}
            presentation="auto"
            label="Filter"
          />
        </div>
        <FilterMenuSummary groups={groups} value={filters} className="ex-inbox-summary" />
        {shown.length ? (
          <List variant="plain" aria-label={title} onRefresh={refresh} className="ex-inbox-list">
            <ListSection>
              {shown.map((entry) => (
                <Row
                  key={entry.id}
                  item={entry}
                  list={list}
                  current={entry.id === id}
                  onSelect={() => select(list, entry.id)}
                />
              ))}
            </ListSection>
          </List>
        ) : (
          <ContentUnavailable size="sm" className="ex-inbox-empty">
            <ContentUnavailableTitle>{query || Object.keys(filters).length ? "No Matches" : "All Clear"}</ContentUnavailableTitle>
            <ContentUnavailableDescription>
              {query || Object.keys(filters).length ? "Try another search or clear the filters." : "Nothing here right now."}
            </ContentUnavailableDescription>
          </ContentUnavailable>
        )}
      </NavigationSplitViewContent>
      <NavigationSplitViewDetail
        title={item ? <span data-large-title-target="">{item.title}</span> : title}
        toolbar={item ? <DetailActions item={item} /> : undefined}
        inspector={
          item ? (
            <Inspector resizable defaultCollapsed autoSaveId="inbox-example-inspector" aria-label="Details">
              <ItemInfo item={item} />
            </Inspector>
          ) : undefined
        }
        inspectorSheet={DetailsSheet}
        data-large-title-scope=""
      >
        {item ? (
          <ItemDetail item={item} />
        ) : (
          <ContentUnavailable className="ex-inbox-empty">
            <ContentUnavailableIcon>
              <InboxIcon aria-hidden="true" />
            </ContentUnavailableIcon>
            <ContentUnavailableTitle>No Item Selected</ContentUnavailableTitle>
            <ContentUnavailableDescription>Choose an item to read it here.</ContentUnavailableDescription>
          </ContentUnavailable>
        )}
      </NavigationSplitViewDetail>
    </NavigationSplitView>
  )
}

export { Triage }
