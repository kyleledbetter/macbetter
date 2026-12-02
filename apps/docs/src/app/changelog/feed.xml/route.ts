import { escape, plain, readChangelog, releaseHtml } from "@/lib/changelog"

// An Atom feed of the changelog, built from CHANGELOG.md with the page.
export const dynamic = "force-static"

const base = "https://macbetter.dev"

export function GET() {
  const released = readChangelog().releases.filter((release) => !release.unreleased && release.date)
  const updated = released[0]?.date ?? "2026-11-15"
  const entries = released.map((release) => {
    const url = `${base}/changelog#${release.version}`
    return `  <entry>
    <id>${url}</id>
    <title>macbetter ${escape(release.version)}</title>
    <link rel="alternate" type="text/html" href="${url}"/>
    <updated>${release.date}T00:00:00Z</updated>
    ${release.summary ? `<summary>${escape(plain(release.summary))}</summary>` : ""}
    <content type="html">${escape(releaseHtml(release, base))}</content>
  </entry>`
  })
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${base}/changelog</id>
  <title>macbetter changelog</title>
  <subtitle>What changed in each release of the macbetter package.</subtitle>
  <link rel="alternate" type="text/html" href="${base}/changelog"/>
  <link rel="self" type="application/atom+xml" href="${base}/changelog/feed.xml"/>
  <updated>${updated}T00:00:00Z</updated>
  <author><name>Kyle Ledbetter</name></author>
${entries.join("\n")}
</feed>
`
  return new Response(xml, { headers: { "Content-Type": "application/atom+xml; charset=utf-8" } })
}
