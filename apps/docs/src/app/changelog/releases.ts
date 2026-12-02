/**
 * What the changelog page adds to each entry in the repo's CHANGELOG.md. The entry's
 * text stays in CHANGELOG.md; the page fails to render a version that has no line here.
 *
 * `date` is the version's npm publish date (`npm view macbetter time --json`), in UTC.
 * `githubRelease` is true when the repo has a GitHub release tagged `v<version>`.
 * `summary` is for entries that don't open with a paragraph of their own.
 * `highlights` are the docs pages and examples the release added or changed most.
 */
type Highlight = { label: string; href: string }

type ReleaseData = {
  date: string
  githubRelease?: boolean
  summary?: string
  highlights?: Highlight[]
}

const releases: Record<string, ReleaseData> = {
  "0.1.0-beta.5": {
    date: "2026-12-02",
    githubRelease: true,
    highlights: [
      { label: "List", href: "/docs/components/list#context-menu" },
      { label: "Tab View", href: "/docs/components/tab-view" },
      { label: "Navigation Split View", href: "/docs/components/navigation-split-view" },
      { label: "Checkbox", href: "/docs/components/checkbox" },
      { label: "Search Field", href: "/docs/components/search-field" },
    ],
  },
  "0.1.0-beta.4": {
    date: "2026-12-02",
    githubRelease: true,
    highlights: [
      { label: "Responsive layout", href: "/docs/responsive" },
      { label: "Recipes", href: "/docs/recipes" },
      { label: "Navigation Split View", href: "/docs/components/navigation-split-view" },
      { label: "Tab View", href: "/docs/components/tab-view" },
      { label: "Filter Menu", href: "/docs/components/filter-menu" },
      { label: "Safe Area", href: "/docs/components/safe-area" },
      { label: "Reminders", href: "/examples/reminders" },
    ],
  },
  "0.1.0-beta.3": {
    date: "2026-11-17",
    githubRelease: true,
    summary:
      "Import only the stylesheets you use, run macbetter in Vite and other client-rendered apps, and render a router link in a sidebar item.",
    highlights: [
      { label: "Vite and other client-rendered apps", href: "/docs/installation#vite-and-other-client-rendered-apps" },
      { label: "Import only the styles you use", href: "/docs/installation#import-only-the-styles-you-use" },
      { label: "Sidebar", href: "/docs/components/sidebar" },
    ],
  },
  "0.1.0-beta.2": {
    date: "2026-11-17",
    githubRelease: true,
    summary:
      "Thirteen AI and chat components, six core components, and a compiled build that Next.js can use without transpilePackages.",
    highlights: [
      { label: "AI and chat", href: "/docs/ai/overview" },
      { label: "Inspector", href: "/docs/components/inspector" },
      { label: "Content Unavailable", href: "/docs/components/content-unavailable" },
      { label: "AI Assistant", href: "/examples/assistant" },
    ],
  },
  "0.1.0-beta.1": {
    date: "2026-11-15",
    summary: "The first release of macbetter on npm.",
    highlights: [
      { label: "Introduction", href: "/docs/introduction" },
      { label: "Components", href: "/docs/components" },
      { label: "Theming", href: "/docs/theming" },
    ],
  },
}

export { releases }
export type { Highlight, ReleaseData }
