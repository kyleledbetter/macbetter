import type { Metadata } from "next"
import Link from "next/link"
import { AppWindowIcon, BookOpenIcon, RssIcon } from "lucide-react"
import { Badge } from "macbetter/badge"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { TableOfContents } from "@/components/toc"
import { formatDate, readChangelog, type Block, type Inline, type Release } from "@/lib/changelog"
import { socialMetadata } from "@/lib/og/routes"
import "./changelog.css"

const title = "Changelog"
const description = "What changed in each release of the macbetter package."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/changelog", types: { "application/atom+xml": "/changelog/feed.xml" } },
  ...socialMetadata({ path: "changelog", title, description }),
}

function SiteLink({ href, children }: { href: string; children: React.ReactNode }) {
  return href.startsWith("/") ? (
    <Link href={href}>{children}</Link>
  ) : (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  )
}

function Text({ nodes }: { nodes: Inline[] }) {
  return nodes.map((node, index) => {
    if (node.type === "text") return node.value
    if (node.type === "code") {
      const code = <code key={index}>{node.value}</code>
      return node.href ? (
        <SiteLink key={index} href={node.href}>
          {code}
        </SiteLink>
      ) : (
        code
      )
    }
    if (node.type === "strong") {
      const strong = (
        <strong key={index}>
          <Text nodes={node.children} />
        </strong>
      )
      return node.href ? (
        <SiteLink key={index} href={node.href}>
          {strong}
        </SiteLink>
      ) : (
        strong
      )
    }
    return (
      <SiteLink key={index} href={node.href}>
        <Text nodes={node.children} />
      </SiteLink>
    )
  })
}

function Entry({ blocks }: { blocks: Block[] }) {
  return blocks.map((block, index) => {
    if (block.type === "heading") {
      return (
        <h3 key={index}>
          <Text nodes={block.children} />
        </h3>
      )
    }
    if (block.type === "paragraph") {
      return (
        <p key={index}>
          <Text nodes={block.children} />
        </p>
      )
    }
    return (
      <ul key={index}>
        {block.items.map((item, itemIndex) => (
          <li key={itemIndex}>
            <Text nodes={item} />
          </li>
        ))}
      </ul>
    )
  })
}

function ReleaseSection({ release }: { release: Release }) {
  return (
    <section aria-labelledby={release.version} className="changelog-release">
      <header className="changelog-release-header">
        <div className="changelog-release-title">
          <h2 id={release.version} className="changelog-version">
            <a href={`#${release.version}`} className="docs-anchor">
              {release.unreleased ? "Unreleased" : release.version}
            </a>
          </h2>
          {release.latest ? (
            <Badge color="accent" variant="tinted" className="changelog-latest">
              Latest
            </Badge>
          ) : null}
        </div>
        <p className="changelog-meta">
          {release.date ? <time dateTime={release.date}>{formatDate(release.date)}</time> : <span>Not yet released</span>}
          {release.npmUrl ? (
            <a href={release.npmUrl} target="_blank" rel="noreferrer">
              npm
            </a>
          ) : null}
          {release.githubUrl ? (
            <a href={release.githubUrl} target="_blank" rel="noreferrer">
              GitHub release
            </a>
          ) : null}
        </p>
      </header>
      {release.summary ? (
        <p className="changelog-summary">
          <Text nodes={release.summary} />
        </p>
      ) : null}
      {release.highlights.length ? (
        <div className="changelog-highlights not-prose">
          <h3 className="changelog-highlights-title">In this release</h3>
          <ul>
            {release.highlights.map((highlight) => {
              const Icon = highlight.href.startsWith("/examples/") ? AppWindowIcon : BookOpenIcon
              return (
                <li key={highlight.href}>
                  <Link href={highlight.href} className="changelog-chip">
                    <Icon aria-hidden="true" />
                    {highlight.label}
                    {highlight.href.startsWith("/examples/") ? <span className="sr-only"> example</span> : null}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
      <div className="changelog-entry">
        <Entry blocks={release.blocks} />
      </div>
    </section>
  )
}

export default function ChangelogPage() {
  const { releases } = readChangelog()
  return (
    <>
      <SiteHeader />
      <div className="mx-auto flex w-full max-w-[1100px] pt-(--docs-header-height)">
        <main className="min-w-0 flex-1">
          <article className="docs-prose changelog mx-auto w-full max-w-[760px] px-5 pt-10 pb-24 md:px-10 md:pt-16">
            <p className="docs-eyebrow not-prose">Releases</p>
            <h1>Changelog</h1>
            <p className="docs-lead">{description}</p>
            <p className="changelog-sources not-prose">
              <a href="/changelog/feed.xml">
                <RssIcon aria-hidden="true" />
                Atom feed
              </a>
              <a href="https://github.com/kyleledbetter/macbetter/releases" target="_blank" rel="noreferrer">
                GitHub releases
              </a>
              <a href="https://www.npmjs.com/package/macbetter?activeTab=versions" target="_blank" rel="noreferrer">
                npm versions
              </a>
            </p>
            {releases.map((release) => (
              <ReleaseSection key={release.version} release={release} />
            ))}
          </article>
        </main>
        <aside className="sticky top-(--docs-header-height) hidden h-[calc(100dvh-var(--docs-header-height))] w-[200px] flex-none overflow-y-auto px-6 py-14 xl:block">
          <TableOfContents />
        </aside>
      </div>
      <SiteFooter path={["Changelog"]} />
    </>
  )
}
