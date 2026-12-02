"use client"

import * as React from "react"
import { incoming, messages as initialMessages, type MailboxId, type Message } from "./data"

type ComposeMode = "new" | "reply" | "reply-all" | "forward"
type Compose = { mode: ComposeMode; message?: Message } | null

function useMailStore() {
  const [messages, setMessages] = React.useState(initialMessages)
  const [compose, setCompose] = React.useState<Compose>(null)
  const [checking, setChecking] = React.useState(false)
  const [updated, setUpdated] = React.useState(false)

  const update = React.useCallback((id: string, patch: Partial<Message>) => {
    setMessages((list) => list.map((m) => (m.id === id ? { ...m, ...patch } : m)))
  }, [])

  const unreadIn = React.useCallback(
    (mailbox: MailboxId) => messages.filter((m) => m.mailbox === mailbox && m.unread).length,
    [messages]
  )

  /** Get Mail: the first check brings in one new message; the status then reads "Updated Just Now". */
  const refresh = React.useCallback(async () => {
    setChecking(true)
    await new Promise((resolve) => setTimeout(resolve, 1100))
    setMessages((list) => (list.some((m) => m.id === incoming.id) ? list : [incoming, ...list]))
    setChecking(false)
    setUpdated(true)
  }, [])

  /** Runs a message action by name, from a swipe, a menu, a toolbar or the command palette. */
  const act = React.useCallback(
    (action: string, message: Message | undefined) => {
      if (action === "compose") return setCompose({ mode: "new" })
      if (!message) return
      switch (action) {
        case "reply":
        case "reply-all":
        case "forward":
          setCompose({ mode: action, message })
          break
        case "toggle-read":
          update(message.id, { unread: !message.unread })
          break
        case "toggle-flag":
          update(message.id, { flagged: !message.flagged })
          break
        case "archive":
          update(message.id, { mailbox: "archive", unread: false })
          break
        case "junk":
          update(message.id, { mailbox: "junk" })
          break
        case "trash":
          // Deleting from Trash deletes for good, as Mail does.
          if (message.mailbox === "trash") setMessages((list) => list.filter((m) => m.id !== message.id))
          else update(message.id, { mailbox: "trash" })
          break
        default:
          if (action.startsWith("move:")) update(message.id, { mailbox: action.slice(5) as MailboxId })
      }
    },
    [update]
  )

  return { messages, update, unreadIn, act, compose, setCompose, refresh, checking, updated }
}

type MailStore = ReturnType<typeof useMailStore>

/** Actions that take a message out of the mailbox you're looking at. */
function leavesMailbox(action: string, message: Message) {
  return action === "archive" || action === "junk" || action === "trash" || (action.startsWith("move:") && action.slice(5) !== message.mailbox)
}

function composeDefaults(compose: NonNullable<Compose>) {
  const m = compose.message
  if (!m || compose.mode === "new") return { to: "", subject: "", body: "" }
  const quoted = `\n\nOn ${m.date === "Today" ? `today at ${m.time}` : m.date}, ${m.from} wrote:\n> ${m.body.join("\n> ")}`
  if (compose.mode === "forward") return { to: "", subject: `Fwd: ${m.subject}`, body: quoted }
  return {
    to: compose.mode === "reply-all" ? `${m.from}, ${m.to}` : m.from,
    subject: m.subject.startsWith("Re:") ? m.subject : `Re: ${m.subject}`,
    body: quoted,
  }
}

export { composeDefaults, leavesMailbox, useMailStore }
export type { Compose, ComposeMode, MailStore }
