"use client"

import { Checkbox } from "macbetter/checkbox"
import {
  ContentUnavailable,
  ContentUnavailableDescription,
  ContentUnavailableTitle,
} from "macbetter/content-unavailable"
import { DatePicker, TimeField } from "macbetter/date-picker"
import { List, ListRow, ListRowAccessory, ListRowContent, ListRowTitle, ListSection } from "macbetter/list"
import type { NavigationSplitViewInspectorSheetProps } from "macbetter/navigation-split-view"
import { SafeArea } from "macbetter/safe-area"
import { TextArea } from "macbetter/text-area"
import { TextField } from "macbetter/text-field"
import { TokenField } from "macbetter/token-field"
import { CalendarIcon, ClockIcon, FlagIcon, RepeatIcon } from "lucide-react"
import * as React from "react"
import { createPortal } from "react-dom"
import { SelectRow, ToggleRow } from "../rows"
import { ScreenSheet } from "../screen-sheet"
import { useView } from "./app"
import { priorities, repeats, TODAY, type Priority, type Repeat } from "./data"
import { dayLabel, timeLabel } from "./model"
import { toggleComplete, update, useReminders } from "./store"

/**
 * Everything about the selected reminder, edited in place: the inspector beside the list on a Mac
 * or iPad, and a sheet on a phone. Every change shows in its row at once.
 */
function ReminderDetails() {
  const state = useReminders()
  const { focused } = useView()
  const item = state.reminders.find((entry) => entry.id === focused)

  if (!item) {
    return (
      <ContentUnavailable size="sm" className="ex-rem-empty">
        <ContentUnavailableTitle>No Reminder Selected</ContentUnavailableTitle>
        <ContentUnavailableDescription>Select a reminder to see its details.</ContentUnavailableDescription>
      </ContentUnavailable>
    )
  }

  const set = (change: Parameters<typeof update>[1]) => update(item.id, change)
  const subtasks = state.reminders.filter((entry) => entry.parent === item.id)
  const list = state.lists.find((entry) => entry.id === item.list)

  return (
    <List aria-label={`Details of ${item.title}`} className="ex-rem-details" data-color={list?.color}>
      <ListSection>
        <ListRow>
          <ListRowContent className="ex-rem-details-text">
            <TextField
              variant="plain"
              aria-label="Title"
              placeholder="Title"
              value={item.title}
              onChange={(event) => set({ title: event.target.value })}
              className="ex-rem-details-title"
            />
            <TextArea
              variant="plain"
              aria-label="Notes"
              placeholder="Notes"
              rows={2}
              value={item.notes ?? ""}
              onChange={(event) => set({ notes: event.target.value || undefined })}
              className="ex-rem-details-notes"
            />
          </ListRowContent>
        </ListRow>
      </ListSection>

      <ListSection>
        <ToggleRow
          title="Date"
          subtitle={item.date ? dayLabel(item.date) : undefined}
          icon={CalendarIcon}
          color="red"
          checked={item.date !== undefined}
          onCheckedChange={(on) => set(on ? { date: TODAY } : { date: undefined, time: undefined, repeat: undefined })}
        />
        {item.date ? (
          <ListRow>
            <ListRowTitle className="ex-rem-details-indent">Day</ListRowTitle>
            <ListRowAccessory>
              <DatePicker variant="compact" aria-label="Day" value={item.date} onValueChange={(value) => value && set({ date: value })} />
            </ListRowAccessory>
          </ListRow>
        ) : null}
        <ToggleRow
          title="Time"
          subtitle={item.time ? timeLabel(item.time) : undefined}
          icon={ClockIcon}
          color="blue"
          checked={item.time !== undefined}
          // A time needs a day, so turning it on sets one too, as in the real app.
          onCheckedChange={(on) => set(on ? { date: item.date ?? TODAY, time: "09:00" } : { time: undefined })}
        />
        {item.time ? (
          <ListRow>
            <ListRowTitle className="ex-rem-details-indent">At</ListRowTitle>
            <ListRowAccessory>
              <TimeField aria-label="Time" size="sm" variant="filled" value={item.time} onValueChange={(value) => value && set({ time: value })} />
            </ListRowAccessory>
          </ListRow>
        ) : null}
        {item.date ? (
          <SelectRow
            title="Repeat"
            icon={RepeatIcon}
            color="gray"
            value={item.repeat ?? "never"}
            options={repeats}
            onValueChange={(value) => set({ repeat: value === "never" ? undefined : (value as Repeat) })}
          />
        ) : null}
      </ListSection>

      <ListSection>
        <ToggleRow title="Flag" icon={FlagIcon} color="orange" checked={item.flagged} onCheckedChange={(flagged) => set({ flagged })} />
      </ListSection>

      <ListSection>
        <SelectRow
          title="Priority"
          value={String(item.priority)}
          options={priorities}
          onValueChange={(value) => set({ priority: Number(value) as Priority })}
        />
        <SelectRow
          title="List"
          value={item.list}
          options={state.lists.map((entry) => ({ value: entry.id, label: entry.name }))}
          onValueChange={(value) => set({ list: value })}
        />
      </ListSection>

      <ListSection header="Tags">
        <ListRow>
          <ListRowContent>
            <TokenField
              key={item.id}
              aria-label="Tags"
              placeholder="Add Tag"
              removable
              defaultValue={item.tags.map((tag) => ({ type: "token" as const, value: tag, label: `#${tag}` }))}
              createToken={(text) => {
                const tag = text.replace(/^#/, "").trim().toLowerCase()
                return tag ? { type: "token", value: tag, label: `#${tag}` } : null
              }}
              onValueChange={(value) =>
                set({ tags: value.flatMap((segment) => (typeof segment === "string" ? [] : [String(segment.value)])) })
              }
              className="ex-rem-details-tags"
            />
          </ListRowContent>
        </ListRow>
      </ListSection>

      {subtasks.length ? (
        <ListSection header="Subtasks">
          {subtasks.map((subtask) => (
            <ListRow key={subtask.id}>
              <ListRowContent className="ex-rem-details-subtask" data-color={list?.color}>
                <Checkbox
                  className="ex-rem-check"
                  aria-label={subtask.title}
                  checked={subtask.completed || state.completing.includes(subtask.id)}
                  onCheckedChange={() => toggleComplete(subtask.id)}
                />
                <span>{subtask.title}</span>
              </ListRowContent>
            </ListRow>
          ))}
        </ListSection>
      ) : null}
    </List>
  )
}

/**
 * The details in compact width. Inside a device frame it's drawn in the frame's screen rather than
 * over the page. It opens from the split view's own toggle or from a row's Details action.
 */
function DetailsSheet({ open, onOpenChange, title, children }: NavigationSplitViewInspectorSheetProps) {
  const { detailsOpen, setDetailsOpen } = useView()
  const [screen, setScreen] = React.useState<Element | null>(null)
  const find = React.useCallback((node: HTMLSpanElement | null) => setScreen(node?.closest(".mb-device-frame-screen") ?? null), [])
  const sheet = (
    <ScreenSheet
      open={open || detailsOpen}
      onOpenChange={(next) => {
        onOpenChange(next)
        setDetailsOpen(next)
      }}
      title={title}
      hideTitle={false}
    >
      <SafeArea edges="bottom" min={16} className="ex-rem-sheet">
        {children}
      </SafeArea>
    </ScreenSheet>
  )
  return (
    <>
      <span ref={find} hidden />
      {screen ? createPortal(sheet, screen) : sheet}
    </>
  )
}

export { DetailsSheet, ReminderDetails }
