"use client"

import { Avatar } from "macbetter/avatar"
import { Button } from "macbetter/button"
import { Dialog, DialogContent, DialogTitle } from "macbetter/dialog"
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "macbetter/context-menu"
import { Inspector, InspectorBody, InspectorHeader, InspectorTitle, InspectorToggle } from "macbetter/inspector"
import { Menu, MenuContent, MenuItem, MenuItemIcon, MenuSeparator, MenuTrigger } from "macbetter/menu"
import { SearchField } from "macbetter/search-field"
import { SegmentedControl, SegmentedControlItem } from "macbetter/segmented-control"
import { Sidebar, SidebarItem, SidebarSection } from "macbetter/sidebar"
import { Toolbar, ToolbarButton, ToolbarItem, ToolbarSpacer } from "macbetter/toolbar"
import {
  useWindowSidebar,
  Window,
  WindowBody,
  WindowSidebar,
  WindowSidebarHeader,
  WindowSidebarToggle,
  WindowTitlebar,
  WindowTrafficLights,
} from "macbetter/window"
import {
  ArchiveIcon,
  BookOpenIcon,
  FolderIcon,
  FolderInputIcon,
  LogOutIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  PuzzleIcon,
  SearchIcon,
  SettingsIcon,
  ShareIcon,
  SquarePenIcon,
  Trash2Icon,
} from "lucide-react"
import * as React from "react"
import { MacFrame, useStage } from "../shell"
import { NewChatComposer, ReplyComposer } from "./composer"
import { person, plugins, projects, type Recent, type Skill } from "./data"
import { ChatDetails } from "./details"
import { chatActions, NoChats, useHistory } from "./history"
import { PluginGlyphIcon } from "./icons"
import { MacNewChat } from "./new-chat"
import { PluginsDirectory } from "./plugins"
import { SkillDetail, SkillsList } from "./skills"
import { go, newChat, openChat, threadOf, titleOf, useAssistant } from "./store"
import { Thread } from "./thread"

function AccountMenu() {
  return (
    <Menu>
      <MenuTrigger variant="plain" tone="neutral" className="ex-ai-account" indicator={false} aria-label={`${person.name}, ${person.plan}`}>
        <Avatar name={person.name} size="sm" color="orange" />
        <span className="ex-ai-account-text">
          <span className="ex-ai-account-name">{person.name}</span>
          <span className="ex-ai-account-plan">{person.plan}</span>
        </span>
      </MenuTrigger>
      <MenuContent side="top" align="start">
        <MenuItem value="settings">
          <MenuItemIcon>
            <SettingsIcon />
          </MenuItemIcon>
          Settings…
        </MenuItem>
        <MenuSeparator />
        <MenuItem value="sign-out">
          <MenuItemIcon>
            <LogOutIcon />
          </MenuItemIcon>
          Sign Out
        </MenuItem>
      </MenuContent>
    </Menu>
  )
}

/** A chat in the sidebar. Right-click or press the context-menu key for Pin, Archive and Delete. */
function RecentItem({ chat, current, pinned }: { chat: Recent; current: boolean; pinned: boolean }) {
  return (
    <ContextMenu
      onAction={(action) => {
        if (action === "pin") chatActions.pin(chat)
        else if (action === "archive") chatActions.archive(chat)
        else if (action === "delete") chatActions.delete(chat)
      }}
    >
      <SidebarItem render={<ContextMenuTrigger />} current={current} onClick={() => openChat(chat.id)}>
        {chat.title}
      </SidebarItem>
      <ContextMenuContent>
        <MenuItem value="pin">
          <MenuItemIcon>{pinned ? <PinOffIcon /> : <PinIcon />}</MenuItemIcon>
          {pinned ? "Unpin" : "Pin"}
        </MenuItem>
        <MenuItem value="archive">
          <MenuItemIcon>
            <ArchiveIcon />
          </MenuItemIcon>
          Archive
        </MenuItem>
        <MenuSeparator />
        <MenuItem value="delete" data-destructive="">
          <MenuItemIcon>
            <Trash2Icon />
          </MenuItemIcon>
          Delete Chat
        </MenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}

function MacSidebar() {
  const { screen, chatId, installed, project } = useAssistant()
  const [searching, setSearching] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const history = useHistory(query)
  const recent = (chat: Recent) => (
    <RecentItem key={chat.id} chat={chat} current={screen === "chat" && chatId === chat.id} pinned={history.isPinned(chat.id)} />
  )

  return (
    <WindowSidebar resizable minWidth={200} defaultWidth={248} maxWidth={340} autoSaveId="assistant-example-sidebar">
      <WindowSidebarHeader>
        <WindowTrafficLights />
        <WindowSidebarToggle />
      </WindowSidebarHeader>
      <div className="ex-ai-sidebar-title">
        <span className="ex-ai-app-name">Assistant</span>
        <Button
          variant="plain"
          tone="neutral"
          size="sm"
          shape="circle"
          aria-label="Search Chats"
          aria-pressed={searching}
          onClick={() => {
            setSearching(!searching)
            setQuery("")
          }}
        >
          <SearchIcon aria-hidden="true" />
        </Button>
      </div>
      {searching ? (
        <div className="ex-ai-sidebar-search">
          <SearchField size="sm" aria-label="Search chats" placeholder="Search chats" autoFocus value={query} onValueChange={(value) => setQuery(value)} />
        </div>
      ) : null}
      {searching && query.trim() && history.empty ? (
        <NoChats query={query} />
      ) : (
        <Sidebar aria-label="Assistant" className="ex-ai-sidebar">
          <SidebarSection>
            <SidebarItem icon={<SquarePenIcon />} current={screen === "new" && !project} onClick={() => newChat()}>
              New chat
            </SidebarItem>
            <SidebarItem icon={<PuzzleIcon />} current={screen === "plugins"} onClick={() => go("plugins")}>
              Plugins
            </SidebarItem>
            <SidebarItem icon={<BookOpenIcon />} current={screen === "skills"} onClick={() => go("skills")}>
              Skills
            </SidebarItem>
          </SidebarSection>
          {screen === "plugins" ? (
            <SidebarSection title="Installed">
              {plugins
                .filter((plugin) => installed.includes(plugin.id))
                .map((plugin) => (
                  <SidebarItem key={plugin.id} icon={<PluginGlyphIcon glyph={plugin.glyph} />} tint={`var(--mb-${plugin.color === "gray" ? "indigo" : plugin.color})`}>
                    {plugin.name}
                  </SidebarItem>
                ))}
            </SidebarSection>
          ) : null}
          <SidebarSection title="Projects">
            {projects.map((entry) => (
              <SidebarItem
                key={entry.id}
                icon={<FolderIcon />}
                current={screen === "new" && project === entry.id}
                onClick={() => newChat({ project: entry.id })}
              >
                {entry.name}
              </SidebarItem>
            ))}
          </SidebarSection>
          {history.pinned.length ? <SidebarSection title="Pinned">{history.pinned.map(recent)}</SidebarSection> : null}
          {history.recents.length ? (
            <SidebarSection title="Recents" className="ex-ai-recents">
              {history.recents.map(recent)}
            </SidebarSection>
          ) : null}
        </Sidebar>
      )}
      <div className="ex-ai-sidebar-footer">
        <AccountMenu />
      </div>
    </WindowSidebar>
  )
}

function TitleMenu({ title }: { title: string }) {
  return (
    <Menu>
      <MenuTrigger variant="plain" tone="neutral" className="ex-ai-title-menu">
        <span className="ex-ai-title-text">{title}</span>
      </MenuTrigger>
      <MenuContent align="start">
        <MenuItem value="rename">
          <MenuItemIcon>
            <PencilIcon />
          </MenuItemIcon>
          Rename…
        </MenuItem>
        <MenuItem value="move">
          <MenuItemIcon>
            <FolderInputIcon />
          </MenuItemIcon>
          Move to Project…
        </MenuItem>
        <MenuItem value="archive">
          <MenuItemIcon>
            <ArchiveIcon />
          </MenuItemIcon>
          Archive
        </MenuItem>
        <MenuSeparator />
        <MenuItem value="delete">
          <MenuItemIcon>
            <Trash2Icon />
          </MenuItemIcon>
          Delete Chat
        </MenuItem>
      </MenuContent>
    </Menu>
  )
}

/** New Chat beside the traffic lights, once the sidebar that holds it is hidden. */
function NewChatWhileCollapsed() {
  const { expanded, compact } = useWindowSidebar()
  if (expanded && !compact) return null
  return (
    <ToolbarButton aria-label="New Chat" onClick={() => newChat()}>
      <SquarePenIcon aria-hidden="true" />
    </ToolbarButton>
  )
}

function MacAssistant() {
  const state = useAssistant()
  const { width } = useStage()
  // The inspector starts open when the window is wide enough to keep the thread readable.
  const [inspectorCollapsed, setInspectorCollapsed] = React.useState(() => width < 1100)
  const [mode, setMode] = React.useState("chat")
  const [skill, setSkill] = React.useState<Skill | null>(null)
  const showSources = React.useCallback(() => setInspectorCollapsed(false), [])

  const { screen } = state
  const title = titleOf(state)
  const busy = state.status === "submitted" || state.status === "streaming"

  return (
    <MacFrame>
      <Window aria-label="Assistant" className="ex-ai-window">
        <MacSidebar />
        <WindowTitlebar bordered={screen === "chat"}>
          <Toolbar aria-label={screen === "chat" ? title : "Assistant"}>
            <NewChatWhileCollapsed />
            {screen === "chat" ? (
              <ToolbarItem className="ex-ai-title-item">
                <TitleMenu title={title} />
              </ToolbarItem>
            ) : null}
            <ToolbarSpacer />
            {screen === "new" ? (
              <>
                <ToolbarItem>
                  <SegmentedControl size="sm" aria-label="Mode" value={mode} onValueChange={(value) => value && setMode(String(value))}>
                    <SegmentedControlItem value="chat">Chat</SegmentedControlItem>
                    <SegmentedControlItem value="work">Work</SegmentedControlItem>
                  </SegmentedControl>
                </ToolbarItem>
                <ToolbarSpacer />
              </>
            ) : null}
            {screen === "chat" ? (
              <>
                <ToolbarButton overflow="auto" labelVisibility="never">
                  <ShareIcon aria-hidden="true" />
                  Share Chat
                </ToolbarButton>
                <ToolbarItem>
                  <InspectorToggle />
                </ToolbarItem>
              </>
            ) : null}
          </Toolbar>
        </WindowTitlebar>
        <WindowBody className="ex-ai-body" data-screen={screen}>
          {screen === "chat" ? (
            <>
              <Thread key={state.chatId} turns={threadOf(state, state.chatId)} title={title} busy={busy} onShowSources={showSources} />
              <div className="ex-ai-dock">
                <ReplyComposer />
              </div>
            </>
          ) : screen === "new" ? (
            <MacNewChat composer={<NewChatComposer />} />
          ) : screen === "plugins" ? (
            <PluginsDirectory />
          ) : (
            <SkillsList onOpen={setSkill} />
          )}
        </WindowBody>
        {screen === "chat" ? (
          <Inspector
            resizable
            minWidth={240}
            defaultWidth={280}
            maxWidth={420}
            autoSaveId="assistant-example-inspector"
            collapsed={inspectorCollapsed}
            onCollapsedChange={setInspectorCollapsed}
            className="ex-ai-inspector"
          >
            <InspectorHeader>
              <InspectorTitle>Details</InspectorTitle>
            </InspectorHeader>
            <InspectorBody>
              <ChatDetails />
            </InspectorBody>
          </Inspector>
        ) : null}
      </Window>
      <Dialog open={skill !== null} onOpenChange={(open) => !open && setSkill(null)}>
        <DialogContent size="lg" className="ex-ai-skill-dialog">
          {skill ? (
            <SkillDetail
              skill={skill}
              renderTitle={(name) => <DialogTitle className="ex-ai-skill-title">{name}</DialogTitle>}
              onClose={() => setSkill(null)}
              onTry={() => {
                setSkill(null)
                newChat({ draft: `Use the ${skill.name} skill to ` })
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </MacFrame>
  )
}

export { MacAssistant }
