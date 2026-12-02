import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import * as React from "react"
import { expect, test, vi } from "vitest"
import {
  LargeTitle,
  NavigationBar,
  NavigationBarBackButton,
  NavigationBarTrailing,
  NavigationScreen,
  NavigationStack,
} from "../src/components/navigation-bar"

test("a large title is the one heading; the inline copy is hidden", () => {
  render(
    <NavigationStack>
      <NavigationBar title="Library" largeTitle />
    </NavigationStack>
  )

  const heading = screen.getByRole("heading", { name: "Library", level: 1 })
  expect(heading.className).toBe("mb-navigation-bar-large-title")
  expect(screen.getAllByText("Library")).toHaveLength(2)
  expect(document.querySelector(".mb-navigation-bar-title")?.getAttribute("aria-hidden")).toBe("true")
  expect(document.querySelector(".mb-navigation-bar")?.hasAttribute("data-large-title")).toBe(true)
  expect(document.querySelector(".mb-navigation-stack")).not.toBeNull()
})

test("an inline title is the heading, at the level asked for", () => {
  render(<NavigationBar title="Wi-Fi" headingLevel={2} />)

  const heading = screen.getByRole("heading", { name: "Wi-Fi", level: 2 })
  expect(heading.className).toBe("mb-navigation-bar-title")
  expect(document.querySelector(".mb-navigation-bar-large-title")).toBeNull()
})

test("the back button is named by the previous title and works from the keyboard", async () => {
  const user = userEvent.setup()
  const onClick = vi.fn()
  render(
    <NavigationBar title="Wi-Fi">
      <NavigationBarBackButton onClick={onClick}>Settings</NavigationBarBackButton>
      <NavigationBarTrailing>
        <button type="button">Edit</button>
      </NavigationBarTrailing>
    </NavigationBar>
  )

  const back = screen.getByRole("button", { name: "Settings" })
  expect(back.className).toBe("mb-navigation-bar-back")
  expect(back.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true")
  await user.tab()
  expect(document.activeElement).toBe(back)
  await user.keyboard("{Enter}")
  expect(onClick).toHaveBeenCalledTimes(1)
  await user.tab()
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Edit" }))
})

test("titles are real heading elements", () => {
  render(
    <NavigationStack>
      <NavigationBar title="Library" largeTitle headingLevel={2} />
    </NavigationStack>
  )
  expect(screen.getByRole("heading", { name: "Library" }).tagName).toBe("H2")
  expect(screen.getAllByRole("heading")).toHaveLength(1)
})

test("without scroll-driven animations, the stack tracks its scroll position", async () => {
  vi.stubGlobal("CSS", { supports: () => false })
  try {
    render(
      <NavigationStack data-testid="stack">
        <NavigationBar title="Library" largeTitle />
      </NavigationStack>
    )
    const stack = screen.getByTestId("stack")
    const large = document.querySelector<HTMLElement>(".mb-navigation-bar-large-title")!
    Object.defineProperty(large, "offsetHeight", { value: 52 })
    expect(stack.hasAttribute("data-scrolled")).toBe(false)

    stack.scrollTop = 20
    stack.dispatchEvent(new Event("scroll"))
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)))
    expect(stack.style.getPropertyValue("--mb-navigation-offset")).toBe("20px")
    expect(stack.hasAttribute("data-scrolled")).toBe(false)

    stack.scrollTop = 120
    stack.dispatchEvent(new Event("scroll"))
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)))
    expect(stack.style.getPropertyValue("--mb-navigation-offset")).toBe("120px")
    expect(stack.hasAttribute("data-scrolled")).toBe(true)
  } finally {
    vi.unstubAllGlobals()
  }
})

test("with scroll-driven animations, the stack leaves the work to CSS", () => {
  vi.stubGlobal("CSS", { supports: () => true })
  try {
    render(
      <NavigationStack data-testid="stack">
        <NavigationBar title="Library" largeTitle />
      </NavigationStack>
    )
    const stack = screen.getByTestId("stack")
    stack.scrollTop = 120
    stack.dispatchEvent(new Event("scroll"))
    expect(stack.hasAttribute("data-scrolled")).toBe(false)
    expect(stack.style.getPropertyValue("--mb-navigation-offset")).toBe("")
  } finally {
    vi.unstubAllGlobals()
  }
})

function Settings({ path, onPathChange }: { path: string[]; onPathChange: (path: string[]) => void }) {
  return (
    <NavigationStack path={path} onPathChange={onPathChange} data-testid="stack">
      <NavigationScreen title="Settings">
        <NavigationBar largeTitle />
        <button type="button" onClick={() => onPathChange(["general"])}>
          General
        </button>
      </NavigationScreen>
      <NavigationScreen value="general" title="General">
        <NavigationBar>
          <NavigationBarBackButton />
        </NavigationBar>
      </NavigationScreen>
      <NavigationScreen value="about" title="About" swipeBack={false}>
        <NavigationBar>
          <NavigationBarBackButton />
        </NavigationBar>
      </NavigationScreen>
    </NavigationStack>
  )
}

test("a stack with a path shows the screens on it, with the top one in front", () => {
  const { rerender } = render(<Settings path={[]} onPathChange={() => {}} />)
  const stack = screen.getByTestId("stack")
  expect(stack.hasAttribute("data-path")).toBe(true)
  expect(document.querySelectorAll(".mb-navigation-screen")).toHaveLength(1)
  expect(screen.getByRole("region", { name: "Settings" }).dataset.position).toBe("top")

  rerender(<Settings path={["general", "about"]} onPathChange={() => {}} />)
  const [root, general, about] = document.querySelectorAll<HTMLElement>(".mb-navigation-screen")
  expect([root.dataset.position, general.dataset.position, about.dataset.position]).toEqual(["hidden", "below", "top"])
  expect(root.hasAttribute("inert") && general.hasAttribute("inert")).toBe(true)
  expect(about.hasAttribute("inert")).toBe(false)
  expect(root.dataset.swipeBack).toBeUndefined()
  expect(general.dataset.swipeBack).toBe("auto")
  expect(about.dataset.swipeBack).toBe("off")
})

test("the back button is named by the screen it returns to, and pops the stack", async () => {
  const user = userEvent.setup()
  const onPathChange = vi.fn()
  render(<Settings path={["general"]} onPathChange={onPathChange} />)

  const back = screen.getByRole("button", { name: "Settings" })
  expect(screen.getByRole("heading", { name: "General" })).toBeTruthy()
  await user.click(back)
  await waitFor(() => expect(onPathChange).toHaveBeenCalledWith([]), { timeout: 3000 })
})

test("⌘[ goes back from the keyboard", async () => {
  const user = userEvent.setup()
  function Controlled() {
    const [path, setPath] = React.useState<string[]>(["general"])
    return <Settings path={path} onPathChange={setPath} />
  }
  render(<Controlled />)

  screen.getByRole("button", { name: "Settings" }).focus()
  await user.keyboard("{Meta>}[[{/Meta}")
  await waitFor(() => expect(document.querySelectorAll(".mb-navigation-screen")).toHaveLength(1), { timeout: 3000 })
  expect(screen.getByRole("region", { name: "Settings" }).dataset.position).toBe("top")
  // Focus lands on the revealed screen, not on the body.
  await waitFor(() => expect(screen.getByRole("region", { name: "Settings" }).contains(document.activeElement)).toBe(true))
})

test("a push from the app shows the new screen and moves focus to its title", async () => {
  const user = userEvent.setup()
  function Controlled() {
    const [path, setPath] = React.useState<string[]>([])
    return <Settings path={path} onPathChange={setPath} />
  }
  render(<Controlled />)

  await user.click(screen.getByRole("button", { name: "General" }))
  expect(screen.getByRole("region", { name: "General" }).dataset.position).toBe("top")
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { name: "General" })), { timeout: 3000 })
  expect(screen.getByTestId("stack").hasAttribute("data-transition")).toBe(false)
})

test("a subtitle sits under the inline title, or under a large title in the content", () => {
  const { rerender } = render(<NavigationBar title="Inbox" subtitle="12 unread" />)
  expect(screen.getByRole("heading", { name: "Inbox" }).className).toBe("mb-navigation-bar-title-text")
  expect(document.querySelector(".mb-navigation-bar-subtitle")?.textContent).toBe("12 unread")

  rerender(<NavigationBar title="Inbox" subtitle="12 unread" largeTitle />)
  expect(document.querySelector(".mb-navigation-bar-large-subtitle")?.textContent).toBe("12 unread")
  expect(document.querySelector(".mb-navigation-bar-subtitle")).toBeNull()
})

test("a large title in any scroll view, and a bar that takes over from it", () => {
  render(
    <div data-large-title-scope style={{ overflowY: "auto" }}>
      <NavigationBar title="Workouts" data-large-title-target />
      <LargeTitle subtitle="6 of 7 days">Workouts</LargeTitle>
    </div>
  )
  const heading = screen.getByRole("heading", { name: "Workouts" })
  expect(heading.className).toBe("mb-large-title-text")
  expect(heading.parentElement?.className).toBe("mb-large-title")
  expect(document.querySelector(".mb-large-title-subtitle")?.textContent).toBe("6 of 7 days")
  // The bar's copy is hidden from assistive technology so the title is read once.
  expect(screen.getAllByRole("heading")).toHaveLength(1)
  expect(document.querySelector(".mb-navigation-bar-title")?.getAttribute("aria-hidden")).toBe("true")
  expect(document.querySelector<HTMLElement>("[data-large-title-scope]")?.style.getPropertyValue("--mb-large-title-progress")).toBe("0.000")
})

test("a screen can leave scrolling to its content and draw a background that stays put", () => {
  render(
    <NavigationStack path={["chat"]} onPathChange={() => {}}>
      <NavigationScreen title="Chats">
        <NavigationBar />
      </NavigationScreen>
      <NavigationScreen value="chat" title="Trip planning" scroll={false} background={<div data-testid="wallpaper" />}>
        <NavigationBar>
          <NavigationBarBackButton />
        </NavigationBar>
        <div data-navigation-scroller="">Messages</div>
      </NavigationScreen>
    </NavigationStack>
  )
  const chat = screen.getByRole("region", { name: "Trip planning" })
  expect(chat.dataset.scroll).toBe("false")
  expect(chat.hasAttribute("data-background")).toBe(true)
  const holder = chat.firstElementChild as HTMLElement
  expect(holder.className).toBe("mb-navigation-screen-background")
  expect(holder.getAttribute("aria-hidden")).toBe("true")
  expect(holder.querySelector('[data-testid="wallpaper"]')).toBeTruthy()
  expect(screen.getByRole("region", { name: "Chats", hidden: true }).hasAttribute("data-scroll")).toBe(false)
})
