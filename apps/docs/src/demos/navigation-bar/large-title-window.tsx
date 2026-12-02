import { List, ListRow, ListRowSubtitle, ListRowTitle, ListRowValue, ListSection } from "macbetter/list"
import { LargeTitle } from "macbetter/navigation-bar"
import { Window, WindowBody, WindowTitle, WindowTitlebar, WindowTrafficLights } from "macbetter/window"

const files = [
  { name: "Quarterly report.pdf", from: "mail.harborline.co", size: "2.4 MB" },
  { name: "Site photos.zip", from: "files.fieldwork.app", size: "184 MB" },
  { name: "Lease agreement.pdf", from: "docs.cedarandpine.com", size: "612 KB" },
  { name: "Podcast intro.wav", from: "studio4.audio", size: "38.1 MB" },
  { name: "Floor plan v3.png", from: "mail.harborline.co", size: "5.2 MB" },
  { name: "Invoice 2291.pdf", from: "billing.larkspur.net", size: "88 KB" },
  { name: "Keynote draft.key", from: "files.fieldwork.app", size: "71.3 MB" },
  { name: "Trail map.gpx", from: "maps.driftwood.org", size: "1.1 MB" },
  { name: "Recipe cards.pdf", from: "kitchen-table.blog", size: "3.9 MB" },
  { name: "Tax summary 2025.csv", from: "billing.larkspur.net", size: "24 KB" },
]

export default function Example() {
  return (
    // The scope holds the large title and the bar title that takes over from it.
    <Window data-large-title-scope aria-label="Downloads" style={{ width: "100%", maxWidth: 640, height: 420 }}>
      <WindowTitlebar>
        <WindowTrafficLights />
        <WindowTitle data-large-title-target>Downloads</WindowTitle>
      </WindowTitlebar>
      <WindowBody>
        <LargeTitle subtitle="10 items, 307 MB">Downloads</LargeTitle>
        <List>
          <ListSection>
            {files.map((file) => (
              <ListRow key={file.name}>
                <ListRowTitle>{file.name}</ListRowTitle>
                <ListRowSubtitle>{file.from}</ListRowSubtitle>
                <ListRowValue>{file.size}</ListRowValue>
              </ListRow>
            ))}
          </ListSection>
        </List>
      </WindowBody>
    </Window>
  )
}
