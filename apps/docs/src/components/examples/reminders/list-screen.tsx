"use client"

import { Button } from "macbetter/button"
import {
  ContentUnavailable,
  ContentUnavailableDescription,
  ContentUnavailableIcon,
  ContentUnavailableTitle,
} from "macbetter/content-unavailable"
import { InspectorToggle } from "macbetter/inspector"
import { List, ListRow, ListRowContent, ListSection } from "macbetter/list"
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIcon,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "macbetter/menu"
import { LargeTitle } from "macbetter/navigation-bar"
import { useNavigationSplitView } from "macbetter/navigation-split-view"
import { Toolbar, ToolbarButton, ToolbarMenu } from "macbetter/toolbar"
import { ArrowUpDownIcon, CircleCheckIcon, EllipsisIcon, EyeIcon, ListChecksIcon, PlusIcon, SearchIcon, ShareIcon } from "lucide-react"
import * as React from "react"
import { useView } from "./app"
import { describe, isSmart, search, sectionsFor, type Section } from "./model"
import { ReminderRow } from "./row"
import { add, clearCompleted, setShowCompleted, setSort, useReminders, type Sort } from "./store"

const sorts: { value: Sort; label: string }[] = [
  { value: "manual", label: "Manual" },
  { value: "date", label: "Due Date" },
  { value: "priority", label: "Priority" },
  { value: "title", label: "Title" },
]

/**
 * The list's commands. On a Mac or iPad they sit in the toolbar and move into More as it narrows;
 * on a phone they're one menu behind the navigation bar's "…" button.
 */
function ListActions() {
  const { layout } = useNavigationSplitView()
  const { sort, showCompleted } = useReminders()
  const { selected } = useView()
  const sortable = selected !== null && !isSmart(selected)

  if (layout === "compact") {
    return (
      <Menu>
        <MenuTrigger variant="plain" shape="circle" indicator={false} aria-label="More">
          <EllipsisIcon aria-hidden="true" />
        </MenuTrigger>
        <MenuContent align="end">
          <MenuItem onClick={() => setShowCompleted(!showCompleted)}>
            <MenuItemIcon>
              <EyeIcon />
            </MenuItemIcon>
            {showCompleted ? "Hide Completed" : "Show Completed"}
          </MenuItem>
          {sortable ? (
            <MenuSub>
              <MenuSubTrigger>
                <MenuItemIcon>
                  <ArrowUpDownIcon />
                </MenuItemIcon>
                Sort By
              </MenuSubTrigger>
              <MenuSubContent>
                <MenuRadioGroup value={sort} onValueChange={(value) => setSort(value as Sort)}>
                  {sorts.map((option) => (
                    <MenuRadioItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuSubContent>
            </MenuSub>
          ) : null}
          <MenuSeparator />
          <MenuItem>
            <MenuItemIcon>
              <ShareIcon />
            </MenuItemIcon>
            Share List
          </MenuItem>
        </MenuContent>
      </Menu>
    )
  }

  return (
    <>
      <Toolbar aria-label="List" labelVisibility="never" className="ex-rem-toolbar">
        <ToolbarButton overflow="auto" priority={1}>
          <ShareIcon aria-hidden="true" />
          Share
        </ToolbarButton>
        <ToolbarMenu label="View" icon={<ListChecksIcon aria-hidden="true" />} indicator={false} overflow="auto" priority={2}>
          {sortable ? (
            <MenuGroup>
              <MenuGroupLabel>Sort By</MenuGroupLabel>
              <MenuRadioGroup value={sort} onValueChange={(value) => setSort(value as Sort)}>
                {sorts.map((option) => (
                  <MenuRadioItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuGroup>
          ) : null}
          {sortable ? <MenuSeparator /> : null}
          <MenuCheckboxItem value="completed" checked={showCompleted} onCheckedChange={(checked) => setShowCompleted(checked)}>
            Show Completed
          </MenuCheckboxItem>
        </ToolbarMenu>
        <NewReminderButton />
      </Toolbar>
      <InspectorToggle shortcut="Alt+Meta+I" />
    </>
  )
}

/** Starts a new reminder at the end of the list. */
function NewReminderButton() {
  const { setDrafting } = useView()
  return (
    <ToolbarButton priority={3} onClick={() => setDrafting(true)}>
      <PlusIcon aria-hidden="true" />
      New Reminder
    </ToolbarButton>
  )
}

function sectionHeader(section: Section) {
  if (!section.title) return undefined
  return (
    <span className="ex-rem-section-title" data-color={section.list?.color}>
      {section.title}
    </span>
  )
}

/** A row with a text field, where a new reminder is typed. Return adds it and starts the next one. */
function DraftRow({ color, onAdd, onDone }: { color?: string; onAdd: (title: string) => void; onDone: () => void }) {
  const [title, setTitle] = React.useState("")
  const commit = () => {
    if (title.trim()) onAdd(title.trim())
    setTitle("")
  }
  return (
    <ListRow data-color={color} className="ex-rem-row" data-draft="">
      <ListRowContent className="ex-rem-row-content">
        <span className="ex-rem-check ex-rem-check-placeholder" aria-hidden="true" />
        <input
          // A new row takes focus as soon as it's added, as in the real app.
          autoFocus
          className="ex-rem-draft"
          aria-label="New reminder"
          placeholder="New Reminder"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              commit()
            } else if (event.key === "Escape") {
              event.stopPropagation()
              setTitle("")
              onDone()
            }
          }}
          onBlur={() => {
            commit()
            onDone()
          }}
        />
      </ListRowContent>
    </ListRow>
  )
}

/** The reminders of the list or smart list chosen in the sidebar, or search results. */
function ListScreen() {
  const state = useReminders()
  const { selected, query, drafting, setDrafting, setDetailsOpen } = useView()
  const { layout } = useNavigationSplitView()
  // On a phone, results show on the lists screen, under the search field, as in the real app.
  const searching = query.trim() !== "" && layout !== "compact"
  const current = describe(state, selected)

  // A Mac window narrowed past regular width closes the inspector rather than turning it into a sheet.
  React.useEffect(() => {
    if (layout === "compact") setDetailsOpen(false)
  }, [layout, setDetailsOpen])

  if (searching) return <SearchResults query={query} />

  if (!current || !selected) {
    return (
      <ContentUnavailable className="ex-rem-empty">
        <ContentUnavailableTitle>No List Selected</ContentUnavailableTitle>
        <ContentUnavailableDescription>Choose a list to see its reminders.</ContentUnavailableDescription>
      </ContentUnavailable>
    )
  }

  const sections = sectionsFor(state, selected)
  const total = sections.reduce((sum, section) => sum + section.items.filter((item) => !item.completed).length, 0)
  const completed = selected === "completed"
  const canAdd = !completed
  // In a list, new reminders go to the end. In Today they go under Morning, Afternoon or Tonight's last row.
  const draftIn = sections.length ? sections[sections.length - 1].id : null
  const empty = sections.every((section) => section.items.length === 0) && !drafting
  const smart = isSmart(selected)

  return (
    <div className="ex-rem-detail" data-color={current.color}>
      <div className="ex-rem-header">
        <LargeTitle className="ex-rem-title">{current.name}</LargeTitle>
        {completed ? null : (
          <span className="ex-rem-count">
            <span aria-hidden="true">{total}</span>
            <span className="mb-visually-hidden">{total === 1 ? "1 reminder" : `${total} reminders`}</span>
          </span>
        )}
      </div>
      {completed && sections.some((section) => section.items.length) ? (
        <div className="ex-rem-completed-bar">
          <span>{sections.reduce((sum, section) => sum + section.items.length, 0)} Completed</span>
          <span aria-hidden="true">·</span>
          <Button variant="plain" size="sm" onClick={() => clearCompleted()}>
            Clear
          </Button>
        </div>
      ) : null}
      {empty ? (
        <ContentUnavailable size="sm" className="ex-rem-empty">
          <ContentUnavailableIcon>
            <CircleCheckIcon aria-hidden="true" />
          </ContentUnavailableIcon>
          <ContentUnavailableTitle>{completed ? "No Completed Reminders" : "No Reminders"}</ContentUnavailableTitle>
          {canAdd ? <ContentUnavailableDescription>Choose New Reminder to add one.</ContentUnavailableDescription> : null}
        </ContentUnavailable>
      ) : (
        <List variant="plain" aria-label={current.name} className="ex-rem-list">
          {sections.map((section) => (
            <ListSection key={section.id} header={sectionHeader(section)}>
              {section.items.map((item) => (
                <ReminderRow key={item.id} item={item} showList={smart && !section.list} sameDay={section.sameDay} />
              ))}
              {drafting && section.id === draftIn ? (
                <DraftRow
                  color={smart ? undefined : current.color}
                  onAdd={(title) => add(title, selected)}
                  onDone={() => setDrafting(false)}
                />
              ) : null}
            </ListSection>
          ))}
        </List>
      )}
      {canAdd ? (
        <div className="ex-rem-bottom-bar">
          <Button variant="plain" className="ex-rem-new" onClick={() => setDrafting(true)}>
            <PlusIcon aria-hidden="true" />
            New Reminder
          </Button>
        </div>
      ) : null}
    </div>
  )
}

function SearchResults({ query }: { query: string }) {
  const state = useReminders()
  const sections = search(state, query)
  if (!sections.length) {
    return (
      <ContentUnavailable className="ex-rem-empty">
        <ContentUnavailableIcon>
          <SearchIcon aria-hidden="true" />
        </ContentUnavailableIcon>
        <ContentUnavailableTitle>No Results</ContentUnavailableTitle>
        <ContentUnavailableDescription>Nothing matches “{query.trim()}”. Check the spelling or try another word.</ContentUnavailableDescription>
      </ContentUnavailable>
    )
  }
  return (
    <List variant="plain" aria-label="Search results" className="ex-rem-list">
      {sections.map((section) => (
        <ListSection key={section.id} header={sectionHeader(section)}>
          {section.items.map((item) => (
            <ReminderRow key={item.id} item={item} />
          ))}
        </ListSection>
      ))}
    </List>
  )
}

export { ListActions, ListScreen, SearchResults }
