"use client"

import { Button } from "macbetter/button"
import { Checkbox } from "macbetter/checkbox"
import { ListRow, ListRowContent, ListRowSwipeAction, ListRowSwipeActions } from "macbetter/list"
import { FlagIcon, InfoIcon, RepeatIcon, Trash2Icon } from "lucide-react"
import { useView } from "./app"
import type { Reminder } from "./data"
import { dueLabel, overdue } from "./model"
import { remove, toggleComplete, toggleFlag, useReminders } from "./store"

const bangs = ["", "!", "!!", "!!!"]

/**
 * One reminder: a circle to complete it, its title, notes and date, and a flag. Swipe it from the
 * trailing edge for Details, Flag and Delete, or right-click or long-press it for the same actions.
 */
function ReminderRow({ item, showList, sameDay }: { item: Reminder; showList?: boolean; sameDay?: boolean }) {
  const state = useReminders()
  const { focused, focus, showDetails } = useView()
  const list = state.lists.find((entry) => entry.id === item.list)
  const checked = item.completed || state.completing.includes(item.id)
  const selected = focused === item.id
  const due = dueLabel(item, sameDay)
  const meta = [showList ? list?.name : null, due].filter(Boolean).join(" · ")

  return (
    <ListRow
      data-color={list?.color}
      data-selected={selected ? "" : undefined}
      data-checked={checked ? "" : undefined}
      data-subtask={item.parent ? "" : undefined}
      className="ex-rem-row"
    >
      <ListRowContent className="ex-rem-row-content">
        <Checkbox
          variant="ring"
          color={list?.color}
          className="ex-rem-check"
          aria-label={item.title}
          checked={checked}
          onCheckedChange={() => toggleComplete(item.id)}
        />
        <button type="button" className="ex-rem-row-text" aria-pressed={selected} onClick={() => focus(item.id)}>
          <span className="ex-rem-row-title">
            {item.priority ? (
              <span className="ex-rem-row-priority">
                <span aria-hidden="true">{bangs[item.priority]} </span>
                <span className="mb-visually-hidden">{["", "Low", "Medium", "High"][item.priority]} priority, </span>
              </span>
            ) : null}
            {item.title}
          </span>
          {item.notes ? <span className="ex-rem-row-notes">{item.notes}</span> : null}
          {meta || item.repeat ? (
            <span className="ex-rem-row-meta" data-overdue={overdue(item) ? "" : undefined}>
              {meta}
              {item.repeat ? (
                <>
                  <RepeatIcon aria-hidden="true" className="ex-rem-row-repeat" />
                  <span className="mb-visually-hidden">, repeats {item.repeat}</span>
                </>
              ) : null}
            </span>
          ) : null}
          {item.tags.length ? <span className="ex-rem-row-tags">{item.tags.map((tag) => `#${tag}`).join(" ")}</span> : null}
        </button>
        {item.flagged ? (
          <span className="ex-rem-row-flag">
            <FlagIcon aria-hidden="true" />
            <span className="mb-visually-hidden">Flagged</span>
          </span>
        ) : null}
        {selected ? (
          <Button variant="plain" shape="circle" size="sm" className="ex-rem-row-info" aria-label="Show Details" onClick={() => showDetails(item.id)}>
            <InfoIcon aria-hidden="true" />
          </Button>
        ) : null}
      </ListRowContent>
      {/* The first action sits at the outer edge, so the row reads Details, Flag, Delete as on iOS. */}
      <ListRowSwipeActions side="trailing" allowsFullSwipe>
        <ListRowSwipeAction role="destructive" icon={<Trash2Icon />} onAction={() => remove(item.id)}>
          Delete
        </ListRowSwipeAction>
        <ListRowSwipeAction tint="orange" icon={<FlagIcon />} onAction={() => toggleFlag(item.id)}>
          {item.flagged ? "Unflag" : "Flag"}
        </ListRowSwipeAction>
        <ListRowSwipeAction tint="gray" icon={<InfoIcon />} onAction={() => showDetails(item.id)}>
          Details
        </ListRowSwipeAction>
      </ListRowSwipeActions>
    </ListRow>
  )
}

export { ReminderRow }
