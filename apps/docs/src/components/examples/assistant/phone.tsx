"use client"

import { Avatar } from "macbetter/avatar"
import { Button } from "macbetter/button"
import { Inspector } from "macbetter/inspector"
import {
  List,
  ListRow,
  ListRowAccessory,
  ListRowIcon,
  ListRowSubtitle,
  ListRowSwipeAction,
  ListRowSwipeActions,
  ListRowTitle,
  ListSection,
} from "macbetter/list"
import {
  NavigationBar,
  NavigationBarBackButton,
  NavigationBarTrailing,
  NavigationScreen,
  NavigationStack,
} from "macbetter/navigation-bar"
import { SearchField } from "macbetter/search-field"
import { ArchiveIcon, BookOpenIcon, FolderIcon, LayersIcon, PinIcon, PinOffIcon, PuzzleIcon, SquarePenIcon, Trash2Icon } from "lucide-react"
import * as React from "react"
import { ScreenSheet } from "../screen-sheet"
import { Phone } from "../shell"
import { ReplyComposer } from "./composer"
import { person, projects, type Recent, type Skill } from "./data"
import { ChatDetails } from "./details"
import { chatActions, NoChats, useHistory } from "./history"
import { PhoneNewChat } from "./new-chat"
import { PluginsDirectory } from "./plugins"
import { SkillDetail, SkillsList } from "./skills"
import { go, newChat, openChat, threadOf, titleOf, useAssistant } from "./store"
import { Thread } from "./thread"

type Place = "chat" | "plugins" | "skills"

/** A chat in the history: tap to open it, swipe for Pin, Archive and Delete, or long-press for the same. */
function ChatRow({ chat, pinned, current, onOpen }: { chat: Recent; pinned: boolean; current: boolean; onOpen: () => void }) {
  return (
    <ListRow aria-current={current ? "page" : undefined} onClick={onOpen}>
      <ListRowTitle>{chat.title}</ListRowTitle>
      <ListRowSwipeActions side="leading" allowsFullSwipe>
        <ListRowSwipeAction tint="orange" icon={pinned ? <PinOffIcon /> : <PinIcon />} onAction={() => chatActions.pin(chat)}>
          {pinned ? "Unpin" : "Pin"}
        </ListRowSwipeAction>
      </ListRowSwipeActions>
      <ListRowSwipeActions side="trailing" allowsFullSwipe>
        <ListRowSwipeAction role="destructive" icon={<Trash2Icon />} onAction={() => chatActions.delete(chat)}>
          Delete
        </ListRowSwipeAction>
        <ListRowSwipeAction tint="indigo" icon={<ArchiveIcon />} removesRow onAction={() => chatActions.archive(chat)}>
          Archive
        </ListRowSwipeAction>
      </ListRowSwipeActions>
    </ListRow>
  )
}

/**
 * The list of chats, projects, plugins and skills: the root screen on iPhone, the sidebar on iPad.
 * `current` marks the row whose place is showing beside the list.
 */
function History({ push, bar = true, current }: { push: (place: Place) => void; bar?: boolean; current?: Place }) {
  const { chatId, screen } = useAssistant()
  const [query, setQuery] = React.useState("")
  const history = useHistory(query)
  const searching = query.trim() !== ""
  const open = (id: string) => {
    openChat(id)
    push("chat")
  }
  const row = (chat: Recent) => (
    <ChatRow
      key={chat.id}
      chat={chat}
      pinned={history.isPinned(chat.id)}
      current={current ? current === "chat" && screen === "chat" && chat.id === chatId : chat.id === chatId}
      onOpen={() => open(chat.id)}
    />
  )

  return (
    <>
      {bar ? (
        <NavigationBar largeTitle>
          <NavigationBarTrailing>
            <NewChatButton onClick={() => push("chat")} />
          </NavigationBarTrailing>
        </NavigationBar>
      ) : null}
      <div className="ex-ios-search">
        <SearchField aria-label="Search chats" value={query} onValueChange={(value) => setQuery(value)} />
      </div>
      {searching && history.empty ? (
        <NoChats query={query} />
      ) : (
        <List>
          {searching ? null : (
            <>
              <ListSection>
                <ListRow
                  aria-current={current === "plugins" || undefined}
                  onClick={() => {
                    go("plugins")
                    push("plugins")
                  }}
                >
                  <ListRowIcon color="indigo">
                    <PuzzleIcon aria-hidden="true" />
                  </ListRowIcon>
                  <ListRowTitle>Plugins</ListRowTitle>
                  <ListRowAccessory type="disclosure" />
                </ListRow>
                <ListRow
                  aria-current={current === "skills" || undefined}
                  onClick={() => {
                    go("skills")
                    push("skills")
                  }}
                >
                  <ListRowIcon color="orange">
                    <BookOpenIcon aria-hidden="true" />
                  </ListRowIcon>
                  <ListRowTitle>Skills</ListRowTitle>
                  <ListRowAccessory type="disclosure" />
                </ListRow>
              </ListSection>
              <ListSection header="Projects">
                {projects.map((project) => (
                  <ListRow
                    key={project.id}
                    onClick={() => {
                      newChat({ project: project.id })
                      push("chat")
                    }}
                  >
                    <ListRowIcon color="accent">
                      <FolderIcon aria-hidden="true" />
                    </ListRowIcon>
                    <ListRowTitle>{project.name}</ListRowTitle>
                    <ListRowAccessory type="disclosure" />
                  </ListRow>
                ))}
              </ListSection>
            </>
          )}
          {history.pinned.length ? <ListSection header="Pinned">{history.pinned.map(row)}</ListSection> : null}
          {history.recents.length ? <ListSection header="Recents">{history.recents.map(row)}</ListSection> : null}
          {searching ? null : (
            <ListSection>
              <ListRow onClick={() => {}}>
                <Avatar name={person.name} size="md" color="orange" />
                <ListRowTitle>{person.name}</ListRowTitle>
                <ListRowSubtitle>{person.plan}</ListRowSubtitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
            </ListSection>
          )}
        </List>
      )}
    </>
  )
}

function NewChatButton({ onClick }: { onClick?: () => void }) {
  return (
    <Button
      variant="plain"
      shape="circle"
      aria-label="New Chat"
      onClick={() => {
        newChat()
        onClick?.()
      }}
    >
      <SquarePenIcon aria-hidden="true" />
    </Button>
  )
}

/** The open chat, or a new one, with the composer floating over it. */
function Conversation({ onShowDetails }: { onShowDetails: () => void }) {
  const state = useAssistant()
  const { screen } = state
  const title = titleOf(state)
  const busy = state.status === "submitted" || state.status === "streaming"
  const chat = screen === "chat"
  return (
    <>
      <NavigationBar>
        {/* The chat's title needs the room, so the back button shows only its chevron, as iOS does. */}
        <NavigationBarBackButton aria-label="Chats" />
        <NavigationBarTrailing>
          {chat ? (
            <Button variant="plain" shape="circle" aria-label="Outputs and Sources" onClick={onShowDetails}>
              <LayersIcon aria-hidden="true" />
            </Button>
          ) : null}
          <Button variant="plain" shape="circle" aria-label="New Chat" onClick={() => newChat()}>
            <SquarePenIcon aria-hidden="true" />
          </Button>
        </NavigationBarTrailing>
      </NavigationBar>
      {chat ? (
        <Thread key={state.chatId} turns={threadOf(state, state.chatId)} title={title} busy={busy} onShowSources={onShowDetails} className="ex-ai-phone-thread">
          <ReplyComposer floating compact />
        </Thread>
      ) : (
        <div className="ex-ai-phone-new">
          <PhoneNewChat />
          <ReplyComposer floating compact placeholder="Ask anything" />
        </div>
      )}
    </>
  )
}

function PhoneAssistant() {
  const state = useAssistant()
  const { screen } = state
  // The app opens on the chat you were in, with the history one swipe back.
  const [path, setPath] = React.useState<Place[]>(() => [screen === "plugins" || screen === "skills" ? screen : "chat"])
  const [details, setDetails] = React.useState(false)
  const [skill, setSkill] = React.useState<Skill | null>(null)
  const showDetails = React.useCallback(() => setDetails(true), [])
  const push = (place: Place) => setPath([place])

  return (
    <div className="ex-app-root ex-ai-phone">
      <NavigationStack path={path} onPathChange={(next) => setPath(next as Place[])} className="ex-ai-phone-stack">
        <NavigationScreen title="Chats" className="ex-grouped-stack">
          <History push={push} />
        </NavigationScreen>
        <NavigationScreen value="chat" title={screen === "chat" ? titleOf(state) : "New chat"} className="ex-ai-chat-screen">
          <Conversation onShowDetails={showDetails} />
        </NavigationScreen>
        <NavigationScreen value="plugins" title="Plugins" className="ex-ai-directory-screen">
          <NavigationBar largeTitle>
            <NavigationBarBackButton />
          </NavigationBar>
          <PluginsDirectory title={false} />
        </NavigationScreen>
        <NavigationScreen value="skills" title="Skills" className="ex-ai-directory-screen">
          <NavigationBar largeTitle>
            <NavigationBarBackButton />
          </NavigationBar>
          <SkillsList title={false} onOpen={setSkill} />
        </NavigationScreen>
      </NavigationStack>
      <ScreenSheet open={details} onOpenChange={setDetails} title="Details" hideTitle={false} className="ex-ai-sheet">
        <Inspector aria-label="Details" className="ex-ai-sheet-inspector">
          <ChatDetails />
        </Inspector>
      </ScreenSheet>
      <ScreenSheet open={skill !== null} onOpenChange={(open) => !open && setSkill(null)} title={skill?.name ?? "Skill"} className="ex-ai-sheet">
        {skill ? (
          <SkillDetail
            skill={skill}
            renderTitle={(name) => (
              <p aria-hidden="true" className="ex-ai-skill-title">
                {name}
              </p>
            )}
            onClose={() => setSkill(null)}
            onTry={() => {
              setSkill(null)
              newChat({ draft: `Use the ${skill.name} skill to ` })
              push("chat")
            }}
          />
        ) : null}
      </ScreenSheet>
    </div>
  )
}

function PhoneApp() {
  return (
    <Phone label="Assistant on iPhone">
      <PhoneAssistant />
    </Phone>
  )
}

export { History, NewChatButton, PhoneApp, PhoneAssistant }
export type { Place }
