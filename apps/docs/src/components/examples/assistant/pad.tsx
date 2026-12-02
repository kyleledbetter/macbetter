"use client"

import { Dialog, DialogContent, DialogTitle } from "macbetter/dialog"
import { Inspector, InspectorToggle } from "macbetter/inspector"
import { NavigationSplitView, NavigationSplitViewDetail, NavigationSplitViewSidebar } from "macbetter/navigation-split-view"
import * as React from "react"
import { Pad } from "../shell"
import { ReplyComposer } from "./composer"
import type { Skill } from "./data"
import { ChatDetails } from "./details"
import { PhoneNewChat } from "./new-chat"
import { History, NewChatButton, type Place } from "./phone"
import { PluginsDirectory } from "./plugins"
import { SkillDetail, SkillsList } from "./skills"
import { newChat, threadOf, titleOf, useAssistant } from "./store"
import { Thread } from "./thread"

/** The assistant on iPad: the chats in a sidebar, the open chat beside them, and its details in an inspector. */
function PadAssistant() {
  const state = useAssistant()
  const { screen } = state
  const place: Place = screen === "plugins" || screen === "skills" ? screen : "chat"
  const [skill, setSkill] = React.useState<Skill | null>(null)
  const [inspector, setInspector] = React.useState(false)
  const title = screen === "chat" ? titleOf(state) : screen === "new" ? "New chat" : screen === "plugins" ? "Plugins" : "Skills"
  const busy = state.status === "submitted" || state.status === "streaming"

  return (
    <div className="ex-app-root ex-ai-pad">
      <NavigationSplitView aria-label="Assistant" sidebarSelection={place} onSidebarSelectionChange={() => {}} className="ex-ai-pad-split">
        <NavigationSplitViewSidebar title="Chats" toolbar={<NewChatButton />} idealWidth={340} className="ex-grouped-stack">
          <History bar={false} current={place} push={() => {}} />
        </NavigationSplitViewSidebar>
        <NavigationSplitViewDetail
          title={title}
          toolbar={screen === "chat" ? <InspectorToggle /> : undefined}
          inspector={
            screen === "chat" ? (
              <Inspector resizable collapsed={!inspector} onCollapsedChange={(collapsed) => setInspector(!collapsed)} aria-label="Details">
                <ChatDetails />
              </Inspector>
            ) : undefined
          }
          className="ex-ai-pad-detail"
        >
          {screen === "chat" ? (
            <Thread
              key={state.chatId}
              turns={threadOf(state, state.chatId)}
              title={title}
              busy={busy}
              onShowSources={() => setInspector(true)}
              className="ex-ai-phone-thread"
            >
              <ReplyComposer floating />
            </Thread>
          ) : screen === "new" ? (
            <div className="ex-ai-phone-new">
              <PhoneNewChat />
              <ReplyComposer floating placeholder="Ask anything" />
            </div>
          ) : screen === "plugins" ? (
            <PluginsDirectory title={false} />
          ) : (
            <SkillsList title={false} onOpen={setSkill} />
          )}
        </NavigationSplitViewDetail>
      </NavigationSplitView>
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
    </div>
  )
}

function PadApp() {
  return (
    <Pad label="Assistant on iPad">
      <PadAssistant />
    </Pad>
  )
}

export { PadApp }
