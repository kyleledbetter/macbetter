"use client"

import { Button } from "macbetter/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandList,
  CommandPalette,
  CommandPaletteContent,
} from "macbetter/command-palette"
import {
  ContentUnavailable,
  ContentUnavailableDescription,
  ContentUnavailableIcon,
  ContentUnavailableTitle,
} from "macbetter/content-unavailable"
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "macbetter/dialog"
import { FilterMenu, summarizeFilters, type FilterMenuValue } from "macbetter/filter-menu"
import { List, ListRow, ListRowContent, ListRowSwipeAction, ListRowSwipeActions, ListSection } from "macbetter/list"
import { createMenuController, Menu, MenuContent, MenuItem, MenuItemIcon, MenuShortcut, MenuTrigger } from "macbetter/menu"
import {
  NavigationSplitView,
  NavigationSplitViewContent,
  NavigationSplitViewDetail,
  NavigationSplitViewSidebar,
} from "macbetter/navigation-split-view"
import { PlatformProvider, usePlatform } from "macbetter/platform"
import { SearchField } from "macbetter/search-field"
import { Sidebar, SidebarItem, SidebarSection } from "macbetter/sidebar"
import { toast } from "macbetter/toast"
import {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarMenu,
  ToolbarSearchField,
  ToolbarSpacer,
  ToolbarToggle,
} from "macbetter/toolbar"
import { Window, WindowTrafficLights } from "macbetter/window"
import {
  ArchiveIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  EllipsisIcon,
  FlagIcon,
  FolderInputIcon,
  ForwardIcon,
  InboxIcon,
  MailIcon,
  MailOpenIcon,
  OctagonXIcon,
  ReplyAllIcon,
  ReplyIcon,
  SearchIcon,
  SquarePenIcon,
  Trash2Icon,
} from "lucide-react"
import * as React from "react"
import { ScreenSheet } from "../screen-sheet"
import { ExampleShell, MacFrame, Pad, Phone, useStage } from "../shell"
import {
  favorites,
  filterGroups,
  folders,
  inMailbox,
  mailboxes,
  matches,
  passes,
  type MailboxId,
  type Message,
} from "./data"
import { ComposeFields, composeTitle, MessageMenuItems, MessageSummary, Reader } from "./parts"
import { leavesMailbox, useMailStore, type MailStore } from "./store"
import "./mail.css"

function mailboxName(id: MailboxId | null) {
  return mailboxes.find((m) => m.id === id)?.name ?? "Mailboxes"
}

/**
 * What the app shows: a mailbox, a message, a search and filters. The split view reads the
 * mailbox and the message as its two selections, side by side or as a push stack.
 */
function useMailView(store: MailStore, compact: boolean) {
  const [mailbox, setMailbox] = React.useState<MailboxId | null>("inbox")
  const [selected, setSelected] = React.useState<string | null>("m1")
  const [query, setQuery] = React.useState("")
  const [filters, setFilters] = React.useState<FilterMenuValue>({})
  const all = mailbox ? inMailbox(store.messages, mailbox) : []
  // The open message stays in the list while you read it, even once it no longer matches the filter.
  const list = all.filter((m) => matches(m, query) && (m.id === selected || passes(m, filters)))
  const message = store.messages.find((m) => m.id === selected && all.some((l) => l.id === m.id))
  const filtered = summarizeFilters(filterGroups, filters)

  const select = (id: string | null) => {
    setSelected(id)
    const target = store.messages.find((m) => m.id === id)
    if (target?.unread) window.setTimeout(() => store.update(target.id, { unread: false }), compact ? 0 : 900)
  }
  const openMailbox = (id: MailboxId | null) => {
    setMailbox(id)
    // A Mac or iPad opens the first message beside the list; a phone shows the list.
    setSelected(id && !compact ? (inMailbox(store.messages, id)[0]?.id ?? null) : null)
  }
  /** Runs an action, and moves the selection on when the open message leaves the mailbox. */
  const run = (action: string, target: Message | undefined) => {
    if (target && target.id === selected && leavesMailbox(action, target)) {
      const index = list.findIndex((m) => m.id === target.id)
      setSelected(compact ? null : (list[index + 1] ?? list[index - 1])?.id ?? null)
    }
    store.act(action, target)
  }
  return { mailbox, openMailbox, selected, select, message, list, all, query, setQuery, filters, setFilters, filtered, run }
}

type View = ReturnType<typeof useMailView>

/* ── Compose ───────────────────────────────────────────────────── */

function send(to: string) {
  toast.success("Message sent", { description: to ? `To ${to}` : undefined })
}

function ComposeDialog({ store }: { store: MailStore }) {
  const { compose, setCompose } = store
  const [to, setTo] = React.useState("")
  React.useEffect(() => {
    if (compose?.message && compose.mode !== "forward" && compose.mode !== "new") setTo(compose.message.from)
    else setTo("")
  }, [compose])
  return (
    <Dialog open={compose !== null} onOpenChange={(open) => !open && setCompose(null)}>
      {compose ? (
        <DialogContent size="lg" className="ex-compose-dialog">
          <DialogHeader>
            <DialogTitle>{composeTitle(compose)}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <ComposeFields key={`${compose.mode}-${compose.message?.id}`} compose={compose} onToChange={setTo} />
          </DialogBody>
          <DialogFooter>
            <DialogClose variant="cancel">Cancel</DialogClose>
            <DialogClose variant="primary" onClick={() => send(to)}>
              Send
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      ) : null}
    </Dialog>
  )
}

function PhoneCompose({ store }: { store: MailStore }) {
  const [to, setTo] = React.useState("")
  const { compose } = store
  return (
    <ScreenSheet
      open={compose !== null}
      onOpenChange={(open) => !open && store.setCompose(null)}
      title={compose ? composeTitle(compose) : "New Message"}
      className="ex-phone-compose"
    >
      {compose ? (
        <>
          <div className="ex-sheet-bar">
            <Button variant="plain" onClick={() => store.setCompose(null)}>
              Cancel
            </Button>
            <span className="ex-sheet-bar-title" aria-hidden="true">
              {composeTitle(compose)}
            </span>
            <Button
              variant="filled"
              shape="circle"
              size="sm"
              aria-label="Send"
              onClick={() => {
                send(to || (compose.message?.from ?? ""))
                store.setCompose(null)
              }}
            >
              <SendGlyph />
            </Button>
          </div>
          <ComposeFields key={`${compose.mode}-${compose.message?.id}`} compose={compose} onToChange={setTo} />
        </>
      ) : null}
    </ScreenSheet>
  )
}

function SendGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 19V5M5 12l7-7 7 7" />
    </svg>
  )
}

/* ── Mailboxes ─────────────────────────────────────────────────── */

function MailSidebar({ store, view }: { store: MailStore; view: View }) {
  const badge = (id: MailboxId) => {
    if (id === "drafts") return store.messages.filter((m) => m.mailbox === "drafts").length || undefined
    if (id === "flagged") return store.messages.filter((m) => m.flagged && m.mailbox !== "trash").length || undefined
    return store.unreadIn(id) || undefined
  }
  const label = (id: MailboxId, count: number | undefined) =>
    count === undefined ? undefined : id === "drafts" ? `${count} drafts` : id === "flagged" ? `${count} flagged` : `${count} unread`
  const item = (box: (typeof mailboxes)[number], tint?: string) => (
    <SidebarItem
      key={box.id}
      icon={<box.icon />}
      tint={tint}
      badge={badge(box.id)}
      badgeLabel={label(box.id, badge(box.id))}
      current={view.mailbox === box.id}
      onClick={() => view.openMailbox(box.id)}
    >
      {box.name}
    </SidebarItem>
  )
  return (
    <Sidebar aria-label="Mailboxes">
      <SidebarSection title="Favorites">{favorites.map((box) => item(box, box.tint))}</SidebarSection>
      <SidebarSection title="Northwind" collapsible>
        {folders.map((box) => item(box))}
      </SidebarSection>
    </Sidebar>
  )
}

/* ── Message list ──────────────────────────────────────────────── */

/**
 * Swipe right to mark read or unread; swipe left for More, Flag and Trash, as in Mail. A full swipe
 * runs the outermost action. Drafts only swipe to Trash.
 */
function MessageRow({
  message,
  view,
  onMenu,
}: {
  message: Message
  view: View
  onMenu: (message: Message, anchor: Element | { x: number; y: number }) => void
}) {
  const filteredBy = (name: string) => (view.filters.include ?? []).includes(name)
  const draft = message.mailbox === "drafts"
  return (
    <ListRow
      aria-current={message.id === view.selected || undefined}
      onClick={() => view.select(message.id)}
      onContextMenu={(event) => {
        // The row's own menu lists only its swipe actions; Mail's lists every message action.
        event.preventDefault()
        const pointer = (event.nativeEvent as PointerEvent).pointerType
        const keyboard = event.button !== 2 && pointer !== "touch" && pointer !== "pen"
        if (pointer !== "touch") view.select(message.id)
        onMenu(message, keyboard ? event.currentTarget : { x: event.clientX, y: event.clientY })
      }}
      className="ex-mail-row"
      actionsDescription={draft ? "Swipe to delete" : "Swipe for actions"}
    >
      <ListRowContent className="ex-mail-row-content" data-message={message.id}>
        <MessageSummary message={message} />
      </ListRowContent>
      {draft ? null : (
        <ListRowSwipeActions side="leading" allowsFullSwipe>
          <ListRowSwipeAction
            tint="blue"
            icon={message.unread ? <MailOpenIcon /> : <MailIcon />}
            removesRow={message.unread && filteredBy("unread")}
            onAction={() => view.run("toggle-read", message)}
          >
            {message.unread ? "Read" : "Unread"}
          </ListRowSwipeAction>
        </ListRowSwipeActions>
      )}
      <ListRowSwipeActions side="trailing" allowsFullSwipe>
        <ListRowSwipeAction role="destructive" icon={<Trash2Icon />} onAction={() => view.run("trash", message)}>
          {message.mailbox === "trash" ? "Delete" : "Trash"}
        </ListRowSwipeAction>
        {draft ? null : (
          <>
            <ListRowSwipeAction
              tint="orange"
              icon={<FlagIcon />}
              removesRow={message.flagged && (view.mailbox === "flagged" || filteredBy("flagged"))}
              onAction={() => view.run("toggle-flag", message)}
            >
              {message.flagged ? "Unflag" : "Flag"}
            </ListRowSwipeAction>
            <ListRowSwipeAction
              tint="gray"
              icon={<EllipsisIcon />}
              onAction={() => onMenu(message, document.querySelector(`[data-message="${message.id}"]`)?.closest(".mb-list-item") ?? document.body)}
            >
              More
            </ListRowSwipeAction>
          </>
        )}
      </ListRowSwipeActions>
    </ListRow>
  )
}

function EmptyList({ view }: { view: View }) {
  const searching = view.query.trim() !== ""
  if (searching || view.filtered) {
    return (
      <ContentUnavailable size="sm" className="ex-mail-unavailable">
        <ContentUnavailableIcon>
          <SearchIcon aria-hidden="true" />
        </ContentUnavailableIcon>
        <ContentUnavailableTitle>No Results</ContentUnavailableTitle>
        <ContentUnavailableDescription>
          {searching ? `Nothing in ${mailboxName(view.mailbox)} matches “${view.query.trim()}”.` : "No messages match the filter."}
        </ContentUnavailableDescription>
      </ContentUnavailable>
    )
  }
  return (
    <ContentUnavailable size="sm" className="ex-mail-unavailable">
      <ContentUnavailableIcon>
        <InboxIcon aria-hidden="true" />
      </ContentUnavailableIcon>
      <ContentUnavailableTitle>No Mail</ContentUnavailableTitle>
    </ContentUnavailable>
  )
}

function MessageList({ store, view }: { store: MailStore; view: View }) {
  // One menu for a row's More action and its context menu (right-click, long press, Shift-F10).
  const [menu] = React.useState(() => createMenuController<Message>())
  const openMenu = (message: Message, anchor: Element | { x: number; y: number }) => void menu.open({ payload: message, anchor })
  // Up and Down move through the messages, as in Mail's list on the Mac.
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
    const id = (event.target as HTMLElement).querySelector("[data-message]")?.getAttribute("data-message")
    const index = view.list.findIndex((m) => m.id === id)
    const next = view.list[index + (event.key === "ArrowDown" ? 1 : -1)]
    if (index < 0 || !next) return
    event.preventDefault()
    view.select(next.id)
    event.currentTarget.querySelector(`[data-message="${next.id}"]`)?.closest<HTMLElement>(".mb-list-row")?.focus()
  }

  if (!view.list.length) return <EmptyList view={view} />
  return (
    <div className="ex-mail-list-trigger" onKeyDown={onKeyDown}>
      <List
        variant="plain"
        aria-label={mailboxName(view.mailbox)}
        className="ex-mail-list"
        onRefresh={store.refresh}
        // Command-R is Reply in Mail; Get Mail is Shift-Command-N.
        refreshShortcut="Shift+Meta+N"
        refreshLabel="Checking for mail"
      >
        <ListSection>
          {view.list.map((message) => (
            <MessageRow key={message.id} message={message} view={view} onMenu={openMenu} />
          ))}
        </ListSection>
      </List>
      <Menu controller={menu} onAction={(action) => view.run(action, menu.getPayload())}>
        <MenuContent<Message> align="start">
          {(state) => (state.payload ? <MessageMenuItems message={state.payload} /> : null)}
        </MenuContent>
      </Menu>
    </div>
  )
}

/** "Updated Just Now" and the unread count, or what the filter shows, as at the foot of Mail's list. */
function MailboxStatus({ store, view }: { store: MailStore; view: View }) {
  const unread = view.all.filter((m) => m.unread).length
  return (
    <span className="ex-mail-status" role="status">
      {view.filtered ? (
        <>
          <span>Filtered by:</span>
          <strong className="ex-mail-status-filter">{view.filtered.replace(/^Filtered by: /, "")}</strong>
        </>
      ) : (
        <>
          <strong>{store.checking ? "Checking for Mail…" : store.updated ? "Updated Just Now" : "Updated Today"}</strong>
          <span>{unread ? `${unread} Unread` : "No Unread"}</span>
        </>
      )}
    </span>
  )
}

function Filter({ view, size }: { view: View; size?: "sm" | "md" }) {
  return (
    <FilterMenu
      groups={filterGroups}
      value={view.filters}
      onValueChange={view.setFilters}
      label="Filter"
      size={size}
      className="ex-mail-filter"
    />
  )
}

/** The message list column: search and the list, with the phone's and iPad's bottom bar. */
function ListColumn({ store, view, platform }: { store: MailStore; view: View; platform: string }) {
  if (platform === "macos") return <MessageList store={store} view={view} />
  const phone = platform === "ios"
  return (
    <div className="ex-mail-screen">
      <div className="ex-ios-search ex-plain-search">
        <SearchField aria-label="Search mail" value={view.query} onChange={(e) => view.setQuery(e.currentTarget.value)} />
      </div>
      <MessageList store={store} view={view} />
      <div className="ex-mail-bottom-bar" data-phone={phone ? "" : undefined}>
        {phone ? (
          <Toolbar variant="floating" aria-label="Mailbox" className="ex-phone-toolbar">
            <Filter view={view} />
            <MailboxStatus store={store} view={view} />
            <ToolbarButton aria-label="New Message" onClick={() => store.act("compose", undefined)}>
              <SquarePenIcon aria-hidden="true" />
            </ToolbarButton>
          </Toolbar>
        ) : (
          <div className="ex-pad-list-bar">
            <Filter view={view} />
            <MailboxStatus store={store} view={view} />
            <span aria-hidden="true" className="ex-pad-list-bar-end" />
          </div>
        )}
      </div>
    </div>
  )
}

/* ── Toolbars ──────────────────────────────────────────────────── */

/**
 * The Mac message toolbar. Each item has a priority; as the window or the columns beside it
 * narrow, the lowest move into More first, as NSToolbar does.
 */
function MacMessageToolbar({ view, onPalette }: { view: View; onPalette: () => void }) {
  const message = view.message
  const off = !message
  const run = (action: string) => () => view.run(action, message)
  return (
    <Toolbar aria-label="Message" labelVisibility="never" className="ex-mail-toolbar">
      <ToolbarSpacer />
      <ToolbarGroup aria-label="Organize" overflow="auto" priority={4}>
        <ToolbarButton disabled={off} onClick={run("archive")}>
          <ArchiveIcon aria-hidden="true" />
          Archive
        </ToolbarButton>
        <ToolbarButton disabled={off} onClick={run("trash")}>
          <Trash2Icon aria-hidden="true" />
          Delete
        </ToolbarButton>
        <ToolbarButton disabled={off} onClick={run("junk")}>
          <OctagonXIcon aria-hidden="true" />
          Move to Junk
        </ToolbarButton>
      </ToolbarGroup>
      <ToolbarGroup aria-label="Respond" overflow="auto" priority={5}>
        <ToolbarButton disabled={off} onClick={run("reply")}>
          <ReplyIcon aria-hidden="true" />
          Reply
        </ToolbarButton>
        <ToolbarButton disabled={off} onClick={run("reply-all")}>
          <ReplyAllIcon aria-hidden="true" />
          Reply All
        </ToolbarButton>
        <ToolbarButton disabled={off} onClick={run("forward")}>
          <ForwardIcon aria-hidden="true" />
          Forward
        </ToolbarButton>
      </ToolbarGroup>
      <ToolbarMenu label="Move" icon={<FolderInputIcon aria-hidden="true" />} indicator={false} disabled={off} overflow="auto" priority={1}>
        {mailboxes
          .filter((box) => !["vip", "flagged", "drafts"].includes(box.id) && box.id !== message?.mailbox)
          .map((box) => (
            <MenuItem key={box.id} onClick={run(`move:${box.id}`)}>
              <MenuItemIcon>
                <box.icon />
              </MenuItemIcon>
              {box.name}
            </MenuItem>
          ))}
      </ToolbarMenu>
      <ToolbarToggle
        pressed={message?.flagged ?? false}
        onPressedChange={run("toggle-flag")}
        disabled={off}
        overflow="auto"
        priority={3}
        className="ex-flag-button"
      >
        <FlagIcon aria-hidden="true" fill={message?.flagged ? "currentColor" : "none"} />
        Flag
      </ToolbarToggle>
      <ToolbarSearchField
        aria-label="Search mail"
        value={view.query}
        onChange={(event) => view.setQuery(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") view.setQuery("")
        }}
      />
      <ToolbarButton
        aria-keyshortcuts="Meta+K"
        onClick={onPalette}
        overflow="auto"
        priority={0}
        overflowItem={
          <MenuItem onClick={onPalette}>
            Search Commands
            <MenuShortcut>⌘K</MenuShortcut>
          </MenuItem>
        }
        className="ex-kbd-button"
      >
        <kbd aria-hidden="true">⌘K</kbd>
        Search Commands
      </ToolbarButton>
    </Toolbar>
  )
}

/** iPad's message buttons: Archive, Delete, and Reply with everything else in its menu. */
function PadMessageButtons({ view }: { view: View }) {
  const message = view.message
  return (
    <>
      <Button variant="plain" shape="circle" aria-label="Archive" disabled={!message} onClick={() => view.run("archive", message)}>
        <ArchiveIcon aria-hidden="true" />
      </Button>
      <Button variant="plain" shape="circle" aria-label="Delete" disabled={!message} onClick={() => view.run("trash", message)}>
        <Trash2Icon aria-hidden="true" />
      </Button>
      {message ? (
        <Menu onAction={(action) => view.run(action, message)}>
          <MenuTrigger variant="plain" shape="circle" indicator={false} aria-label="Reply, forward and more">
            <ReplyIcon aria-hidden="true" />
          </MenuTrigger>
          <MenuContent>
            <MessageMenuItems message={message} />
          </MenuContent>
        </Menu>
      ) : null}
    </>
  )
}

/** iPhone's previous and next buttons, in the message's navigation bar. */
function PhoneMessageNav({ view }: { view: View }) {
  const index = view.list.findIndex((m) => m.id === view.selected)
  const move = (step: number) => {
    const next = view.list[index + step]
    if (next) view.select(next.id)
  }
  return (
    <>
      <Button variant="plain" shape="circle" aria-label="Previous message" disabled={index <= 0} onClick={() => move(-1)}>
        <ChevronUpIcon aria-hidden="true" />
      </Button>
      <Button variant="plain" shape="circle" aria-label="Next message" disabled={index < 0 || index >= view.list.length - 1} onClick={() => move(1)}>
        <ChevronDownIcon aria-hidden="true" />
      </Button>
    </>
  )
}

/** iPhone's floating toolbar under a message. */
function PhoneMessageToolbar({ store, view, message }: { store: MailStore; view: View; message: Message }) {
  return (
    <div className="ex-mail-bottom-bar" data-phone="">
      <Toolbar variant="floating" aria-label="Message" className="ex-phone-toolbar">
        <ToolbarButton aria-label="Delete" onClick={() => view.run("trash", message)}>
          <Trash2Icon aria-hidden="true" />
        </ToolbarButton>
        <Menu onAction={(action) => view.run(action, message)}>
          <MenuTrigger variant="glass" tone="neutral" shape="circle" indicator={false} aria-label="Move to">
            <FolderInputIcon aria-hidden="true" />
          </MenuTrigger>
          <MenuContent>
            <MenuItem value="archive">
              <MenuItemIcon>
                <ArchiveIcon />
              </MenuItemIcon>
              Archive
            </MenuItem>
            <MenuItem value="junk">
              <MenuItemIcon>
                <OctagonXIcon />
              </MenuItemIcon>
              Junk
            </MenuItem>
          </MenuContent>
        </Menu>
        <Menu onAction={(action) => view.run(action, message)}>
          <MenuTrigger variant="glass" tone="neutral" shape="circle" indicator={false} aria-label="Reply, forward and more">
            <ReplyIcon aria-hidden="true" />
          </MenuTrigger>
          <MenuContent>
            <MessageMenuItems message={message} />
          </MenuContent>
        </Menu>
        <ToolbarButton aria-label="New Message" onClick={() => store.act("compose", undefined)}>
          <SquarePenIcon aria-hidden="true" />
        </ToolbarButton>
      </Toolbar>
    </div>
  )
}

/* ── Command palette (Mac) ─────────────────────────────────────── */

function MailCommands({ store, view, open, setOpen }: { store: MailStore; view: View; open: boolean; setOpen: (open: boolean) => void }) {
  const { preview } = useStage()
  React.useEffect(() => {
    if (preview) return
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        // The docs header binds ⌘K to its own search; while Mail is open, Mail's palette wins.
        event.preventDefault()
        event.stopImmediatePropagation()
        setOpen(true)
      }
    }
    window.addEventListener("keydown", onKey, { capture: true })
    return () => window.removeEventListener("keydown", onKey, { capture: true })
  }, [setOpen, preview])

  return (
    <CommandPalette open={open} onOpenChange={setOpen}>
      <CommandPaletteContent title="Search mail and commands">
        <Command
          onAction={(value) => {
            setOpen(false)
            if (value.startsWith("go:")) view.openMailbox(value.slice(3) as MailboxId)
            else if (value.startsWith("open:")) {
              const target = store.messages.find((m) => m.id === value.slice(5))
              if (target) {
                view.openMailbox(target.mailbox)
                view.select(target.id)
              }
            } else view.run(value, view.message)
          }}
        >
          <CommandInput aria-label="Search mail and commands" placeholder="Search mail and commands" />
          <CommandList>
            <CommandEmpty>No matches</CommandEmpty>
            <CommandGroup>
              <CommandGroupLabel>Actions</CommandGroupLabel>
              <CommandItem value="compose">
                <CommandItemIcon>
                  <SquarePenIcon />
                </CommandItemIcon>
                New Message
              </CommandItem>
              {view.message ? (
                <>
                  <CommandItem value="reply">
                    <CommandItemIcon>
                      <ReplyIcon />
                    </CommandItemIcon>
                    Reply to {view.message.from}
                  </CommandItem>
                  <CommandItem value="archive">
                    <CommandItemIcon>
                      <ArchiveIcon />
                    </CommandItemIcon>
                    Archive “{view.message.subject}”
                  </CommandItem>
                  <CommandItem value="toggle-flag">
                    <CommandItemIcon>
                      <FlagIcon />
                    </CommandItemIcon>
                    {view.message.flagged ? "Unflag" : "Flag"} message
                  </CommandItem>
                </>
              ) : null}
            </CommandGroup>
            <CommandGroup>
              <CommandGroupLabel>Go to</CommandGroupLabel>
              {favorites.map((box) => (
                <CommandItem key={box.id} value={`go:${box.id}`} keywords={["mailbox"]}>
                  <CommandItemIcon>
                    <box.icon />
                  </CommandItemIcon>
                  {box.name}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup>
              <CommandGroupLabel>Messages</CommandGroupLabel>
              {store.messages
                .filter((m) => m.mailbox !== "trash")
                .map((m) => (
                  <CommandItem key={m.id} value={`open:${m.id}`} keywords={[m.from]}>
                    <CommandItemIcon>
                      <MailIcon />
                    </CommandItemIcon>
                    {m.subject}
                  </CommandItem>
                ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandPaletteContent>
    </CommandPalette>
  )
}

/* ── The app ───────────────────────────────────────────────────── */

/**
 * One tree for every platform: mailboxes, messages and a message, side by side on a Mac or iPad and
 * a push stack on an iPhone, with an edge swipe back.
 */
function Mail({ store }: { store: MailStore }) {
  const platform = usePlatform()
  const mac = platform === "macos"
  const phone = platform === "ios"
  const view = useMailView(store, phone)
  const [palette, setPalette] = React.useState(false)
  const total = view.all.length
  const unread = view.all.filter((m) => m.unread).length
  const message = view.message

  const listToolbar = mac ? (
    <Toolbar aria-label="Mailbox">
      <Filter view={view} />
      <ToolbarButton aria-label="New Message" onClick={() => store.act("compose", undefined)}>
        <SquarePenIcon aria-hidden="true" />
      </ToolbarButton>
    </Toolbar>
  ) : phone ? (
    <Button variant="plain" size="sm">
      Select
    </Button>
  ) : (
    <Button variant="plain" shape="circle" aria-label="New Message" onClick={() => store.act("compose", undefined)}>
      <SquarePenIcon aria-hidden="true" />
    </Button>
  )

  return (
    <>
      <NavigationSplitView
        aria-label="Mail"
        autoSaveId="mail-example"
        sidebarSelection={view.mailbox}
        onSidebarSelectionChange={(id) => view.openMailbox(id as MailboxId | null)}
        contentSelection={view.selected}
        onContentSelectionChange={view.select}
        defaultPreferredCompactColumn="content"
        className="ex-mail"
      >
        <NavigationSplitViewSidebar
          title="Mailboxes"
          toolbarLeading={mac ? <WindowTrafficLights /> : undefined}
          toolbar={
            phone ? (
              <Button variant="plain" size="sm">
                Edit
              </Button>
            ) : undefined
          }
          idealWidth={mac ? 220 : 320}
        >
          <MailSidebar store={store} view={view} />
        </NavigationSplitViewSidebar>
        <NavigationSplitViewContent
          title={mailboxName(view.mailbox)}
          subtitle={mac ? view.filtered || `${total} messages${unread ? `, ${unread} unread` : ""}` : undefined}
          toolbar={listToolbar}
          minWidth={260}
          idealWidth={mac ? 400 : 380}
          maxWidth={520}
        >
          <ListColumn store={store} view={view} platform={platform} />
        </NavigationSplitViewContent>
        <NavigationSplitViewDetail
          aria-label={message?.subject ?? "Message"}
          toolbar={
            mac ? (
              <MacMessageToolbar view={view} onPalette={() => setPalette(true)} />
            ) : phone ? (
              <PhoneMessageNav view={view} />
            ) : (
              <PadMessageButtons view={view} />
            )
          }
        >
          <div className="ex-mail-screen">
            <Reader message={message} compact={phone} />
            {phone && message ? <PhoneMessageToolbar store={store} view={view} message={message} /> : null}
          </div>
        </NavigationSplitViewDetail>
      </NavigationSplitView>
      {phone ? <PhoneCompose store={store} /> : <ComposeDialog store={store} />}
      {mac ? <MailCommands store={store} view={view} open={palette} setOpen={setPalette} /> : null}
    </>
  )
}

function MailApp() {
  const store = useMailStore()
  const { platform } = useStage()
  if (platform === "ios") {
    return (
      <Phone label="Mail on iPhone">
        <div className="ex-app-root">
          <Mail store={store} />
        </div>
      </Phone>
    )
  }
  if (platform === "ipados") {
    return (
      <Pad label="Mail on iPad">
        <div className="ex-app-root">
          <Mail store={store} />
        </div>
      </Pad>
    )
  }
  return (
    <PlatformProvider platform="macos">
      <MacFrame>
        <Window aria-label="Mail" className="ex-mail-window">
          <Mail store={store} />
        </Window>
      </MacFrame>
    </PlatformProvider>
  )
}

function MailExample() {
  return (
    <ExampleShell title="Mail" platforms={["macos", "ipados", "ios"]}>
      <MailApp />
    </ExampleShell>
  )
}

export { MailApp, MailExample }
