import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { releases as releaseData, type Highlight } from "@/app/changelog/releases"
import { allDocSlugs, docExists } from "@/lib/docs"
import { flatNav } from "@/lib/nav"

/** Inline Markdown, as CHANGELOG.md uses it: text, `code`, **bold** and [links](…). */
type Inline =
  | { type: "text"; value: string }
  | { type: "code"; value: string; href?: string }
  | { type: "strong"; children: Inline[]; href?: string }
  | { type: "link"; href: string; children: Inline[] }

type Block =
  | { type: "heading"; children: Inline[] }
  | { type: "paragraph"; children: Inline[] }
  | { type: "list"; items: Inline[][] }

type Release = {
  /** `0.1.0-beta.4`, or `Unreleased`. Also the section's id. */
  version: string
  unreleased: boolean
  latest: boolean
  /** ISO day, `2026-12-02`. */
  date?: string
  summary?: Inline[]
  blocks: Block[]
  npmUrl?: string
  githubUrl?: string
  highlights: Highlight[]
}

const repo = "https://github.com/kyleledbetter/macbetter"
const changelogPath = () => join(process.cwd(), "..", "..", "CHANGELOG.md")
const packageRoot = () => join(process.cwd(), "node_modules", "macbetter")
const docsRoot = () => join(process.cwd(), "src", "content", "docs")

// ── Parsing ───────────────────────────────────────────────────────

const inlinePattern = /`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g

function parseInline(source: string): Inline[] {
  const nodes: Inline[] = []
  let last = 0
  for (const match of source.matchAll(inlinePattern)) {
    if (match.index > last) nodes.push({ type: "text", value: source.slice(last, match.index) })
    if (match[1] !== undefined) nodes.push({ type: "code", value: match[1] })
    else if (match[2] !== undefined) nodes.push({ type: "strong", children: parseInline(match[2]) })
    else nodes.push({ type: "link", href: match[4]!, children: parseInline(match[3]!) })
    last = match.index + match[0].length
  }
  if (last < source.length) nodes.push({ type: "text", value: source.slice(last) })
  return nodes
}

type Section = { title: string; lines: string[] }

/** The `##` sections of CHANGELOG.md, in file order. What comes before the first is the file's intro. */
function sections(source: string): Section[] {
  const found: Section[] = []
  for (const line of source.split("\n")) {
    const heading = line.match(/^##\s+(.+?)\s*$/)
    if (heading) found.push({ title: heading[1]!.replace(/^\[(.+)\]$/, "$1"), lines: [] })
    else found.at(-1)?.lines.push(line)
  }
  return found
}

function blocks(lines: string[]): Block[] {
  const result: Block[] = []
  let paragraph: string[] = []
  let list: string[] | null = null
  const flush = () => {
    if (paragraph.length) result.push({ type: "paragraph", children: parseInline(paragraph.join(" ")) })
    if (list) result.push({ type: "list", items: list.map(parseInline) })
    paragraph = []
    list = null
  }
  for (const raw of lines) {
    const line = raw.trimEnd()
    const heading = line.match(/^#{3,6}\s+(.+)$/)
    const item = line.match(/^\s*[-*]\s+(.+)$/)
    if (!line.trim()) flush()
    else if (heading) {
      flush()
      result.push({ type: "heading", children: parseInline(heading[1]!) })
    } else if (item) {
      if (paragraph.length) flush()
      list ??= []
      list.push(item[1]!)
    } else if (list) list[list.length - 1] += ` ${line.trim()}`
    else paragraph.push(line.trim())
  }
  flush()
  return result
}

// ── Names to pages ────────────────────────────────────────────────

type PageRef = { href: string }

function exportsOf(file: string): string[] {
  if (!existsSync(file)) return []
  const source = readFileSync(file, "utf8")
  const names = new Set<string>()
  for (const match of source.matchAll(/export(?:\s+type)?\s*\{([^}]*)\}/g)) {
    for (const part of match[1]!.split(",")) {
      const name = part.trim().split(/\s+as\s+/).pop()?.trim()
      if (name && /^\w+$/.test(name)) names.add(name)
    }
  }
  for (const match of source.matchAll(/export\s+(?:async\s+)?(?:function|const|class)\s+(\w+)/g)) names.add(match[1]!)
  return [...names]
}

/** `button` → its file, for every `macbetter/<name>` entry: one per component plus the lib entries. */
function packageModules(): Map<string, string> {
  const root = packageRoot()
  const modules = new Map<string, string>()
  const components = join(root, "src", "components")
  for (const file of readdirSync(components)) {
    if (file.endsWith(".tsx")) modules.set(file.replace(/\.tsx$/, ""), join(components, file))
  }
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { exports: Record<string, unknown> }
  for (const [key, target] of Object.entries(pkg.exports)) {
    if (typeof target === "string" && !key.includes("*") && /\.tsx?$/.test(target) && key !== ".") {
      modules.set(key.replace(/^\.\//, ""), join(root, target))
    }
  }
  return modules
}

// Names whose page isn't the one their module would point to.
const pageOverrides: Record<string, string> = {
  MacbetterScript: "/docs/installation#macbetterscript-options",
  platformScript: "/docs/installation#vite-and-other-client-rendered-apps",
}

type NameIndex = { names: Map<string, PageRef>; modules: Map<string, PageRef>; titles: Map<string, PageRef> }

let cachedIndex: NameIndex | null = null

/**
 * Which docs page documents each export. A module with a page of its own (`components/list`,
 * `ai/chat`, `home/scene-tile`) maps there; one without (`size-class`, `pull-to-refresh`) maps to
 * the page that imports and names it most often.
 */
function nameIndex(): NameIndex {
  if (cachedIndex && process.env.NODE_ENV === "production") return cachedIndex
  const slugs = allDocSlugs().map((slug) => slug.join("/"))
  const sources = new Map(slugs.map((slug) => [slug, readFileSync(join(docsRoot(), `${slug}.mdx`), "utf8")]))
  const count = (text: string, needle: string) => text.split(needle).length - 1

  const modules = new Map<string, PageRef>()
  const names = new Map<string, PageRef>()
  for (const [module, file] of packageModules()) {
    const exported = exportsOf(file)
    let slug = ["components", "ai", "home"].map((group) => `${group}/${module}`).find((candidate) => sources.has(candidate))
    if (!slug) {
      let best = 0
      for (const [candidate, text] of sources) {
        const score =
          count(text, `macbetter/${module}"`) * 3 + exported.reduce((sum, name) => sum + count(text, `\`${name}`), 0)
        const tieBreak = score === best && best > 0 && candidate.includes(module)
        if (score > best || tieBreak) {
          best = score
          slug = candidate
        }
      }
    }
    if (!slug) continue
    const ref = { href: `/docs/${slug}` }
    modules.set(module, ref)
    for (const name of exported) if (!names.has(name) || module === kebab(name)) names.set(name, ref)
  }
  for (const [name, href] of Object.entries(pageOverrides)) names.set(name, { href })

  // Bold lead-ins that name a component page, like **Segmented Control** or **Prompt Input**.
  const titles = new Map<string, PageRef>()
  for (const item of flatNav) {
    if (/^\/docs\/(components|ai|home)\/./.test(item.href) && docExists(item.href)) titles.set(item.title.toLowerCase(), { href: item.href })
  }

  cachedIndex = { names, modules, titles }
  return cachedIndex
}

const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()

const plain = (nodes: Inline[]): string =>
  nodes.map((node) => (node.type === "text" || node.type === "code" ? node.value : plain(node.children))).join("")

function pageForCode(value: string, index: NameIndex, listOfModules: boolean): string | undefined {
  const code = value.trim()
  if (code.startsWith("macbetter/styles")) return "/docs/installation#import-only-the-styles-you-use"
  const entry = code.match(/^macbetter\/([a-z-]+)$/)
  if (entry) return index.modules.get(entry[1]!)?.href
  const identifier = code.replace(/^<\s*/, "").replace(/\s*\/?>$/, "").replace(/\(\)$/, "")
  if (/^[A-Za-z_]\w*$/.test(identifier) && index.names.has(identifier)) return index.names.get(identifier)!.href
  // A bare `prompt-input` is a component only in a list of them; `badge` alone is usually a prop.
  if (listOfModules && /^[a-z][a-z-]*$/.test(code)) return index.modules.get(code)?.href
  return undefined
}

/** Links the names in one paragraph or list item, each page once. */
function linkNames(nodes: Inline[], index: NameIndex): Inline[] {
  const moduleCodes = nodes.filter((node) => node.type === "code" && /^[a-z][a-z-]*$/.test(node.value) && index.modules.has(node.value))
  const listOfModules = moduleCodes.length >= 3
  const linked = new Set<string>()
  const visit = (node: Inline): Inline => {
    if (node.type === "code") {
      const href = pageForCode(node.value, index, listOfModules)
      if (!href || linked.has(href)) return node
      linked.add(href)
      return { ...node, href }
    }
    if (node.type === "strong") {
      const href = index.titles.get(plain(node.children).replace(/[.:]$/, "").trim().toLowerCase())?.href
      if (href && !linked.has(href) && !node.children.some((child) => child.type === "link")) {
        linked.add(href)
        return { ...node, href }
      }
      return { ...node, children: node.children.map(visit) }
    }
    return node
  }
  return nodes.map(visit)
}

function linkBlocks(list: Block[], index: NameIndex): Block[] {
  return list.map((block) => {
    if (block.type === "list") return { ...block, items: block.items.map((item) => linkNames(item, index)) }
    if (block.type === "paragraph") return { ...block, children: linkNames(block.children, index) }
    return block
  })
}

// ── Releases ──────────────────────────────────────────────────────

const appRoot = () => join(process.cwd(), "src", "app")

/** Whether a site path like `/docs/installation#vite` or `/examples/mail` has a page. */
function routeExists(href: string) {
  const path = href.split("#")[0]!.replace(/\/$/, "")
  if (path.startsWith("/docs/")) return docExists(path)
  return existsSync(join(appRoot(), path, "page.tsx"))
}

/** Every release in CHANGELOG.md, newest first, with its date, links and highlights. */
function readChangelog(): { intro: Inline[]; releases: Release[] } {
  const source = readFileSync(changelogPath(), "utf8")
  const introLines = source.split(/\n##\s/)[0]!.split("\n").filter((line) => line.trim() && !line.startsWith("#"))
  const index = nameIndex()
  const found = sections(source)
  let latestSeen = false

  const releases = found.map((section): Release => {
    const version = section.title.replace(/^v/, "").split(/\s+[-–—]\s+/)[0]!.trim()
    const unreleased = /^unreleased$/i.test(version)
    const data = releaseData[version]
    if (!unreleased && !data) {
      throw new Error(
        `[changelog] CHANGELOG.md has a "${version}" entry, but src/app/changelog/releases.ts has no data for it. ` +
          `Add its npm publish date (npm view macbetter time --json) there.`
      )
    }
    let content = linkBlocks(blocks(section.lines), index)
    let summary = data?.summary ? parseInline(data.summary) : undefined
    // An entry that opens with a paragraph has written its own summary.
    if (content[0]?.type === "paragraph") {
      summary = content[0].children
      content = content.slice(1)
    }
    const highlights = (data?.highlights ?? []).filter((highlight) => {
      if (!highlight.href.startsWith("/") || routeExists(highlight.href)) return true
      console.warn(`[changelog] ${version} highlights ${highlight.href}, which has no page yet. It's left out.`)
      return false
    })
    const latest = !unreleased && !latestSeen
    if (latest) latestSeen = true
    return {
      version,
      unreleased,
      latest,
      date: data?.date,
      summary,
      blocks: content,
      npmUrl: unreleased ? undefined : `https://www.npmjs.com/package/macbetter/v/${version}`,
      githubUrl: data?.githubRelease ? `${repo}/releases/tag/v${version}` : undefined,
      highlights,
    }
  })

  for (const version of Object.keys(releaseData)) {
    if (!releases.some((release) => release.version === version)) {
      console.warn(`[changelog] releases.ts has data for ${version}, which CHANGELOG.md doesn't list.`)
    }
  }

  return { intro: parseInline(introLines.join(" ")), releases }
}

function formatDate(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}

// ── HTML, for the feed ────────────────────────────────────────────

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

function inlineHtml(nodes: Inline[], base: string): string {
  const url = (href: string) => (href.startsWith("/") ? base + href : href)
  return nodes
    .map((node) => {
      if (node.type === "text") return escape(node.value)
      if (node.type === "code") {
        const code = `<code>${escape(node.value)}</code>`
        return node.href ? `<a href="${escape(url(node.href))}">${code}</a>` : code
      }
      if (node.type === "strong") {
        const strong = `<strong>${inlineHtml(node.children, base)}</strong>`
        return node.href ? `<a href="${escape(url(node.href))}">${strong}</a>` : strong
      }
      return `<a href="${escape(url(node.href))}">${inlineHtml(node.children, base)}</a>`
    })
    .join("")
}

function releaseHtml(release: Release, base: string): string {
  const parts: string[] = []
  if (release.summary) parts.push(`<p>${inlineHtml(release.summary, base)}</p>`)
  for (const block of release.blocks) {
    if (block.type === "heading") parts.push(`<h3>${inlineHtml(block.children, base)}</h3>`)
    else if (block.type === "paragraph") parts.push(`<p>${inlineHtml(block.children, base)}</p>`)
    else parts.push(`<ul>${block.items.map((item) => `<li>${inlineHtml(item, base)}</li>`).join("")}</ul>`)
  }
  return parts.join("\n")
}

export { escape, formatDate, plain, readChangelog, releaseHtml }
export type { Block, Inline, Release }
