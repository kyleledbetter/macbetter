"use client"

import { Artwork } from "macbetter/artwork"
import { Avatar } from "macbetter/avatar"
import { Badge } from "macbetter/badge"
import { Button } from "macbetter/button"
import { DescriptionDetails, DescriptionItem, DescriptionList, DescriptionTerm } from "macbetter/description-list"
import { Disclosure, DisclosureButton, DisclosureContent } from "macbetter/disclosure"
import { InspectorBody, InspectorSection, InspectorSectionTitle, InspectorToggle } from "macbetter/inspector"
import { MenuCheckboxItem, MenuItem, MenuRadioGroup, MenuRadioItem } from "macbetter/menu"
import { LargeTitle } from "macbetter/navigation-bar"
import { type NavigationSplitViewInspectorSheetProps, useNavigationSplitView } from "macbetter/navigation-split-view"
import { SafeArea } from "macbetter/safe-area"
import { Toolbar, ToolbarButton, ToolbarMenu, ToolbarSpacer } from "macbetter/toolbar"
import { ViewThatFits } from "macbetter/view-that-fits"
import {
  ArchiveIcon,
  CheckIcon,
  CircleDotIcon,
  ClockIcon,
  EyeOffIcon,
  FolderInputIcon,
  InfoIcon,
  ReplyIcon,
  TagIcon,
  Trash2Icon,
  UserRoundPlusIcon,
} from "lucide-react"
import * as React from "react"
import { createPortal } from "react-dom"
import { ScreenSheet } from "../screen-sheet"
import { kinds, people, personName, teams, type Item, type Status } from "./data"
import { assign, setStatus, toggleLabel } from "./store"

const statusNames: Record<Status, string> = { open: "Inbox", todo: "Todo", done: "Done", ignored: "Ignored" }
const allLabels = ["Sign-in", "Exports", "Notifications", "iPhone", "Payments", "Feature request", "How-to"]

/**
 * Seven commands with priorities. As the pane narrows the labels go first, then the
 * lowest priorities move into More, as NSToolbar does. The same items float at the
 * bottom of an iPhone screen.
 */
function ItemToolbar({ item, variant }: { item: Item; variant: "unified" | "floating" }) {
  return (
    <Toolbar aria-label="Item" variant={variant} labelVisibility={variant === "floating" ? "never" : "auto"} className="ex-inbox-toolbar">
      {variant === "unified" ? <ToolbarSpacer /> : null}
      <ToolbarButton priority={6}>
        <ReplyIcon aria-hidden="true" />
        Reply
      </ToolbarButton>
      <ToolbarMenu label="Assign" icon={<UserRoundPlusIcon aria-hidden="true" />} indicator={false} overflow="auto" priority={5}>
        <MenuRadioGroup value={item.assignee ?? "none"} onValueChange={(value) => assign(item.id, value === "none" ? null : value)}>
          {people.map((person) => (
            <MenuRadioItem key={person.id} value={person.id}>
              {person.id === "you" ? "Me" : person.name}
            </MenuRadioItem>
          ))}
          <MenuRadioItem value="none">Unassigned</MenuRadioItem>
        </MenuRadioGroup>
      </ToolbarMenu>
      <ToolbarMenu label="Snooze" icon={<ClockIcon aria-hidden="true" />} indicator={false} overflow="auto" priority={2}>
        <MenuItem onClick={() => setStatus(item.id, "todo")}>Later Today</MenuItem>
        <MenuItem onClick={() => setStatus(item.id, "todo")}>Tomorrow</MenuItem>
        <MenuItem onClick={() => setStatus(item.id, "todo")}>Next Week</MenuItem>
      </ToolbarMenu>
      <ToolbarMenu label="Label" icon={<TagIcon aria-hidden="true" />} indicator={false} overflow="auto" priority={1}>
        {allLabels.map((label) => (
          <MenuCheckboxItem key={label} value={label} checked={item.labels.includes(label)} onCheckedChange={() => toggleLabel(item.id, label)}>
            {label}
          </MenuCheckboxItem>
        ))}
      </ToolbarMenu>
      <ToolbarMenu label="Move" icon={<FolderInputIcon aria-hidden="true" />} indicator={false} overflow="auto" priority={3}>
        <MenuRadioGroup value={item.status} onValueChange={(value) => setStatus(item.id, value as Status)}>
          {(Object.keys(statusNames) as Status[]).map((status) => (
            <MenuRadioItem key={status} value={status}>
              {statusNames[status]}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </ToolbarMenu>
      <ToolbarButton overflow="auto" priority={4} onClick={() => setStatus(item.id, "done")}>
        <ArchiveIcon aria-hidden="true" />
        Archive
      </ToolbarButton>
      <ToolbarButton overflow="auto" priority={0} onClick={() => setStatus(item.id, "ignored")}>
        <Trash2Icon aria-hidden="true" />
        Delete
      </ToolbarButton>
    </Toolbar>
  )
}

/** Todo, Done and Ignore as labeled buttons, or as icons when the pane is too narrow for the words. */
function StatusActions({ item }: { item: Item }) {
  const actions = [
    { status: "todo" as const, label: "Todo", icon: <CircleDotIcon aria-hidden="true" /> },
    { status: "done" as const, label: "Done", icon: <CheckIcon aria-hidden="true" /> },
    { status: "ignored" as const, label: "Ignore", icon: <EyeOffIcon aria-hidden="true" /> },
  ]
  const button = (action: (typeof actions)[number], labeled: boolean) => (
    <Button
      key={action.status}
      variant={item.status === action.status ? "filled" : "tinted"}
      tone={action.status === "ignored" ? "neutral" : "accent"}
      size="sm"
      shape={labeled ? "auto" : "circle"}
      aria-label={labeled ? undefined : action.label}
      aria-pressed={item.status === action.status}
      onClick={() => setStatus(item.id, item.status === action.status ? "open" : action.status)}
    >
      {action.icon}
      {labeled ? action.label : null}
    </Button>
  )
  return (
    <ViewThatFits className="ex-inbox-actions" role="group" aria-label="Status">
      <div className="ex-inbox-actions-row">{actions.map((action) => button(action, true))}</div>
      <div className="ex-inbox-actions-row">{actions.map((action) => button(action, false))}</div>
    </ViewThatFits>
  )
}

function Article({ item }: { item: Item }) {
  return (
    <article className="ex-inbox-article">
      <LargeTitle subtitle={`${item.from}, ${item.company} · ${item.received}`}>{item.title}</LargeTitle>
      <StatusActions item={item} />
      {item.body.map((paragraph) => (
        <p key={paragraph} className="ex-inbox-body">
          {paragraph}
        </p>
      ))}
      {item.attachment ? (
        <Artwork seed={item.attachment} variant="strata" aspect={16 / 10} radius={10} title="Attached screenshot" className="ex-inbox-attachment" />
      ) : null}
      <Disclosure defaultOpen="regular" className="ex-inbox-activity">
        <DisclosureButton>Activity</DisclosureButton>
        <DisclosureContent>
          <ol className="ex-inbox-timeline">
            {item.activity.map((entry) => (
              <li key={`${entry.what}-${entry.when}`}>
                <strong>{entry.who}</strong> {entry.what} <span>{entry.when}</span>
              </li>
            ))}
          </ol>
        </DisclosureContent>
      </Disclosure>
    </article>
  )
}

/** Metadata for the selected item: the inspector on a Mac or iPad, a sheet's content on iPhone. */
function ItemInfo({ item }: { item: Item }) {
  return (
    <InspectorBody>
      <InspectorSection>
        <InspectorSectionTitle>Requester</InspectorSectionTitle>
        <div className="ex-inbox-person">
          <Avatar name={item.from} size="md" color="auto" />
          <span>
            <strong>{item.from}</strong>
            <span>{item.company}</span>
          </span>
        </div>
      </InspectorSection>
      <InspectorSection>
        <InspectorSectionTitle>Item</InspectorSectionTitle>
        <DescriptionList size="sm">
          {[
            ["Status", statusNames[item.status]],
            ["Type", kinds[item.kind]],
            ["Priority", item.priority],
            ["Assignee", personName(item.assignee)],
            ["Team", teams.find((team) => team.id === item.team)?.name],
            ["Received", item.received],
            ["Number", `#${item.id}`],
          ].map(([term, value]) => (
            <DescriptionItem key={term}>
              <DescriptionTerm>{term}</DescriptionTerm>
              <DescriptionDetails>{value}</DescriptionDetails>
            </DescriptionItem>
          ))}
        </DescriptionList>
      </InspectorSection>
      <InspectorSection>
        <InspectorSectionTitle>Labels</InspectorSectionTitle>
        <div className="ex-inbox-labels">
          {item.labels.length ? item.labels.map((label) => <Badge key={label}>{label}</Badge>) : <span className="ex-inbox-none">None</span>}
        </div>
      </InspectorSection>
    </InspectorBody>
  )
}

/**
 * The detail. In regular width the split view's bar holds the toolbar and the inspector toggle, and
 * the inspector sits beside it. In compact width the toolbar floats over the bottom of the screen.
 */
function ItemDetail({ item }: { item: Item }) {
  const { layout } = useNavigationSplitView()
  if (layout !== "compact") return <Article item={item} />
  return (
    <div className="ex-inbox-compact">
      <Article item={item} />
      <div className="ex-inbox-bottom-bar">
        <ItemToolbar item={item} variant="floating" />
      </div>
    </div>
  )
}

/** The detail's bar: the toolbar and the inspector toggle, or only the toggle (as an info button) on a phone, where the toolbar floats. */
function DetailActions({ item }: { item: Item }) {
  const { layout } = useNavigationSplitView()
  if (layout === "compact") {
    return (
      <InspectorToggle variant="plain">
        <InfoIcon aria-hidden="true" />
      </InspectorToggle>
    )
  }
  return (
    <>
      <ItemToolbar item={item} variant="unified" />
      <InspectorToggle shortcut="Alt+Meta+I" />
    </>
  )
}

/** The inspector's sheet in compact width. Inside a device frame it's drawn in the frame's screen rather than over the page. */
function DetailsSheet({ open, onOpenChange, title, children }: NavigationSplitViewInspectorSheetProps) {
  const [screen, setScreen] = React.useState<Element | null>(null)
  const find = React.useCallback((node: HTMLSpanElement | null) => setScreen(node?.closest(".mb-device-frame-screen") ?? null), [])
  const sheet = (
    <ScreenSheet open={open} onOpenChange={onOpenChange} title={title} hideTitle={false}>
      <SafeArea edges="bottom" min={16} className="ex-inbox-sheet">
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

export { DetailActions, DetailsSheet, ItemDetail, ItemInfo }
