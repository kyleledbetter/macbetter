"use client"

import {
  ContentUnavailable,
  ContentUnavailableDescription,
  ContentUnavailableIcon,
  ContentUnavailableTitle,
} from "macbetter/content-unavailable"
import { toast } from "macbetter/toast"
import { SearchIcon } from "lucide-react"
import type { Recent } from "./data"
import { removeChat, togglePin, useAssistant } from "./store"

/** The chat history, split into pinned and recent chats, narrowed by a search. */
function useHistory(query: string) {
  const { recents, pinned } = useAssistant()
  const needle = query.trim().toLowerCase()
  const shown = needle ? recents.filter((recent) => recent.title.toLowerCase().includes(needle)) : recents
  return {
    pinned: shown.filter((recent) => pinned.includes(recent.id)),
    recents: shown.filter((recent) => !pinned.includes(recent.id)),
    empty: shown.length === 0,
    isPinned: (id: string) => pinned.includes(id),
  }
}

/** The actions a chat in the history has, by swipe on a row or from its context menu. */
const chatActions = {
  pin: (chat: Recent) => togglePin(chat.id),
  archive: (chat: Recent) => {
    removeChat(chat.id)
    toast(`Archived “${chat.title}”`)
  },
  delete: (chat: Recent) => removeChat(chat.id),
}

function NoChats({ query }: { query: string }) {
  return (
    <ContentUnavailable size="sm" className="ex-ai-no-chats">
      <ContentUnavailableIcon>
        <SearchIcon />
      </ContentUnavailableIcon>
      <ContentUnavailableTitle>No Results for “{query.trim()}”</ContentUnavailableTitle>
      <ContentUnavailableDescription>Check the spelling or try a new search.</ContentUnavailableDescription>
    </ContentUnavailable>
  )
}

export { chatActions, NoChats, useHistory }
