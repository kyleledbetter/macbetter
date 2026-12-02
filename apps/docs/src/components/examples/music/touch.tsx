"use client"

import { Artwork } from "macbetter/artwork"
import { Button } from "macbetter/button"
import {
  ContentUnavailable,
  ContentUnavailableDescription,
  ContentUnavailableIcon,
  ContentUnavailableTitle,
} from "macbetter/content-unavailable"
import { List, ListRow, ListRowAccessory, ListRowSubtitle, ListRowTitle, ListSection } from "macbetter/list"
import {
  NavigationBar,
  NavigationBarBackButton,
  NavigationBarTrailing,
  NavigationScreen,
  NavigationStack,
} from "macbetter/navigation-bar"
import { SearchField } from "macbetter/search-field"
import { Tab, TabSection, TabView } from "macbetter/tab-view"
import {
  ClockIcon,
  DiscIcon,
  DownloadIcon,
  HouseIcon,
  LayoutGridIcon,
  ListMusicIcon,
  MicVocalIcon,
  MusicIcon,
  RadioIcon,
  SearchIcon,
  SquareLibraryIcon,
} from "lucide-react"
import * as React from "react"
import { ScreenSheet } from "../screen-sheet"
import { albums, genres, songs, type Album } from "./data"
import { AlbumHeader, AlbumTracks, CollectionHeader, Cover, MiniPlayer, NowPlaying, PlaylistCover, PlaylistSongs } from "./parts"
import type { Player } from "./player"

type Push = (value: string) => void

/** A grid of covers. Tapping one opens the album; on Radio it starts the station. */
function AlbumGrid({ items, onOpen, detail = "artist" }: { items: Album[]; onOpen: (album: Album) => void; detail?: "artist" | "genre" }) {
  return (
    <div className="ex-album-grid ex-album-grid-touch">
      {items.map((album) => (
        <button key={album.id} type="button" className="ex-album" onClick={() => onOpen(album)}>
          <Cover album={album} radius={10} />
          <span className="ex-album-title">{album.title}</span>
          <span className="ex-album-artist">{detail === "genre" ? album.genre : album.artist}</span>
        </button>
      ))}
    </div>
  )
}

const libraryRows = [
  { value: "playlists", label: "Playlists", icon: ListMusicIcon },
  { value: "artists", label: "Artists", icon: MicVocalIcon },
  { value: "albums", label: "Albums", icon: SquareLibraryIcon },
  { value: "songs", label: "Songs", icon: MusicIcon },
  { value: "downloaded", label: "Downloaded", icon: DownloadIcon },
]

function LibraryRoot({ push }: { push: Push }) {
  return (
    <>
      <NavigationBar largeTitle>
        <NavigationBarTrailing>
          <Button variant="plain" size="sm">
            Edit
          </Button>
        </NavigationBarTrailing>
      </NavigationBar>
      <List variant="plain" className="ex-music-list" aria-label="Library">
        <ListSection>
          {libraryRows.map((row) => (
            <ListRow key={row.value} onClick={() => push(row.value)}>
              <span className="ex-music-row-glyph" aria-hidden="true">
                <row.icon />
              </span>
              <ListRowTitle>{row.label}</ListRowTitle>
              <ListRowAccessory type="disclosure" />
            </ListRow>
          ))}
        </ListSection>
      </List>
      <h2 className="ex-music-heading">Recently Added</h2>
      <AlbumGrid items={albums} onOpen={(album) => push(`album:${album.id}`)} />
    </>
  )
}

/** The screens every tab's stack can push, keyed by path value. */
function PushedScreens({ player, push }: { player: Player; push: Push }) {
  return (
    <>
      <NavigationScreen value="playlists" title="Playlists" className="ex-music-screen">
        <NavigationBar largeTitle>
          <NavigationBarBackButton />
        </NavigationBar>
        <List variant="plain" className="ex-music-list" aria-label="Playlists">
          <ListSection>
            {player.library.map((playlist) => (
              <ListRow key={playlist.id} onClick={() => push(`playlist:${playlist.id}`)}>
                <span className="ex-song-art">
                  <PlaylistCover playlist={playlist} size={56} radius={6} />
                </span>
                <ListRowTitle>{playlist.name}</ListRowTitle>
                <ListRowSubtitle>{playlist.curator}</ListRowSubtitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
            ))}
          </ListSection>
        </List>
      </NavigationScreen>
      <NavigationScreen value="artists" title="Artists" className="ex-music-screen">
        <NavigationBar largeTitle>
          <NavigationBarBackButton />
        </NavigationBar>
        <List variant="plain" className="ex-music-list" aria-label="Artists">
          <ListSection>
            {[...albums]
              .sort((a, b) => a.artist.localeCompare(b.artist))
              .map((album) => (
                <ListRow key={album.id} onClick={() => push(`album:${album.id}`)}>
                  <span className="ex-song-art">
                    <Artwork seed={album.artist} palette={album.art.palette} variant="aurora" shape="circle" size={44} />
                  </span>
                  <ListRowTitle>{album.artist}</ListRowTitle>
                  <ListRowAccessory type="disclosure" />
                </ListRow>
              ))}
          </ListSection>
        </List>
      </NavigationScreen>
      <NavigationScreen value="albums" title="Albums" className="ex-music-screen">
        <NavigationBar largeTitle>
          <NavigationBarBackButton />
        </NavigationBar>
        <AlbumGrid items={[...albums].sort((a, b) => a.title.localeCompare(b.title))} onOpen={(album) => push(`album:${album.id}`)} />
      </NavigationScreen>
      <NavigationScreen value="songs" title="Songs" className="ex-music-screen">
        <NavigationBar largeTitle>
          <NavigationBarBackButton />
        </NavigationBar>
        <List variant="plain" className="ex-tracks" aria-label="Songs">
          <ListSection>
            {songs.map((song) => (
              <ListRow key={song.id} onClick={() => player.playSong(song.id)}>
                <span className="ex-song-art">
                  <Cover album={song.album} size={44} radius={6} />
                </span>
                <ListRowTitle>{song.track.title}</ListRowTitle>
                <ListRowSubtitle>{song.album.artist}</ListRowSubtitle>
              </ListRow>
            ))}
          </ListSection>
        </List>
      </NavigationScreen>
      <NavigationScreen value="downloaded" title="Downloaded" className="ex-music-screen">
        <NavigationBar largeTitle>
          <NavigationBarBackButton />
        </NavigationBar>
        <ContentUnavailable className="ex-music-empty">
          <ContentUnavailableIcon>
            <DownloadIcon />
          </ContentUnavailableIcon>
          <ContentUnavailableTitle>No downloaded music</ContentUnavailableTitle>
          <ContentUnavailableDescription>Download songs and albums to listen without a connection.</ContentUnavailableDescription>
        </ContentUnavailable>
      </NavigationScreen>
      {albums.map((album) => (
        <NavigationScreen key={album.id} value={`album:${album.id}`} title={album.title} className="ex-music-screen">
          <NavigationBar title="">
            <NavigationBarBackButton />
          </NavigationBar>
          <AlbumHeader album={album} player={player} />
          <AlbumTracks album={album} player={player} />
        </NavigationScreen>
      ))}
      {player.library.map((playlist) => (
        <NavigationScreen key={playlist.id} value={`playlist:${playlist.id}`} title={playlist.name} className="ex-music-screen">
          <NavigationBar title="">
            <NavigationBarBackButton />
          </NavigationBar>
          <CollectionHeader
            cover={<PlaylistCover playlist={playlist} radius={10} className="ex-collection-art" />}
            title={playlist.name}
            subtitle={playlist.curator}
            meta={`Playlist · ${playlist.songs.length} songs`}
            onPlay={() => playlist.songs[0] && player.playSong(playlist.songs[0])}
            onShuffle={() => playlist.songs.length && player.playSong(playlist.songs[Math.floor(Math.random() * playlist.songs.length)])}
            disabled={!playlist.songs.length}
          />
          <PlaylistSongs playlist={playlist} player={player} />
        </NavigationScreen>
      ))}
    </>
  )
}

/** One tab's own stack: Library → Albums → an album, each with its large title and a swipe back. */
function TabStack({ title, player, children }: { title: string; player: Player; children: (push: Push) => React.ReactNode }) {
  const [path, setPath] = React.useState<string[]>([])
  const push = React.useCallback((value: string) => setPath((current) => (current.includes(value) ? current : [...current, value])), [])
  return (
    <NavigationStack path={path} onPathChange={setPath} className="ex-music-stack">
      <NavigationScreen title={title} className="ex-music-screen">
        {children(push)}
      </NavigationScreen>
      <PushedScreens player={player} push={push} />
    </NavigationStack>
  )
}

function Browse({ title, items, onOpen, detail }: { title: string; items: Album[]; onOpen: (album: Album) => void; detail?: "artist" | "genre" }) {
  return (
    <>
      <NavigationBar title={title} largeTitle />
      <AlbumGrid items={items} onOpen={onOpen} detail={detail} />
    </>
  )
}

function SearchScreen({ player, push }: { player: Player; push: Push }) {
  const [query, setQuery] = React.useState("")
  const q = query.trim().toLowerCase()
  const albumHits = q ? albums.filter((album) => `${album.title} ${album.artist} ${album.genre}`.toLowerCase().includes(q)) : []
  const songHits = q ? songs.filter((song) => song.track.title.toLowerCase().includes(q)).slice(0, 8) : []
  return (
    <>
      <NavigationBar title="Search" largeTitle />
      <div className="ex-ios-search ex-plain-search">
        <SearchField aria-label="Search your library" placeholder="Artists, Songs, Lyrics and More" value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
      </div>
      {!q ? (
        <>
          <h2 className="ex-music-heading">Browse categories</h2>
          <div className="ex-genres">
            {genres.map((genre) => (
              <button key={genre.name} type="button" className="ex-genre" onClick={() => setQuery(genre.name)}>
                <Artwork seed={genre.name} palette={genre.palette} variant="aurora" radius={10} className="ex-genre-art" />
                <span className="ex-genre-name">{genre.name}</span>
              </button>
            ))}
          </div>
        </>
      ) : albumHits.length || songHits.length ? (
        <List variant="plain" className="ex-tracks" aria-label="Search results">
          {albumHits.length ? (
            <ListSection header="Albums">
              {albumHits.map((album) => (
                <ListRow key={album.id} onClick={() => push(`album:${album.id}`)}>
                  <span className="ex-song-art">
                    <Cover album={album} size={44} radius={6} />
                  </span>
                  <ListRowTitle>{album.title}</ListRowTitle>
                  <ListRowSubtitle>Album · {album.artist}</ListRowSubtitle>
                  <ListRowAccessory type="disclosure" />
                </ListRow>
              ))}
            </ListSection>
          ) : null}
          {songHits.length ? (
            <ListSection header="Songs">
              {songHits.map((song) => (
                <ListRow key={song.id} onClick={() => player.playSong(song.id)}>
                  <span className="ex-song-art">
                    <Cover album={song.album} size={44} radius={6} />
                  </span>
                  <ListRowTitle>{song.track.title}</ListRowTitle>
                  <ListRowSubtitle>Song · {song.album.artist}</ListRowSubtitle>
                </ListRow>
              ))}
            </ListSection>
          ) : null}
        </List>
      ) : (
        <ContentUnavailable className="ex-music-empty" role="status">
          <ContentUnavailableIcon>
            <SearchIcon />
          </ContentUnavailableIcon>
          <ContentUnavailableTitle>No results for “{query.trim()}”</ContentUnavailableTitle>
          <ContentUnavailableDescription>Check the spelling or try a new search.</ContentUnavailableDescription>
        </ContentUnavailable>
      )}
    </>
  )
}

/**
 * Music on iPhone and iPad from one tree. The tab view is a tab bar on iPhone and a sidebar on
 * iPad, where the library's sections and the playlists get rows of their own, as in Music.
 */
function TouchMusic({ player, pad = false }: { player: Player; pad?: boolean }) {
  const [tab, setTab] = React.useState(pad ? "recent" : "library")
  const [open, setOpen] = React.useState(false)
  const openAlbum = (push: Push) => (album: Album) => push(`album:${album.id}`)
  const newest = [...albums].sort((a, b) => b.year - a.year)
  return (
    <div className="ex-app-root ex-music-root">
      <TabView
        aria-label="Music"
        value={tab}
        onValueChange={setTab}
        bottomAccessory={<MiniPlayer player={player} onOpen={() => setOpen(true)} />}
        className="ex-music-tabs"
      >
        <Tab value="home" label="Home" icon={<HouseIcon />}>
          <TabStack title="Home" player={player}>
            {(push) => <Browse title="Home" items={albums} onOpen={openAlbum(push)} />}
          </TabStack>
        </Tab>
        <Tab value="new" label="New" icon={<LayoutGridIcon />}>
          <TabStack title="New" player={player}>
            {(push) => <Browse title="New" items={newest} onOpen={openAlbum(push)} detail="genre" />}
          </TabStack>
        </Tab>
        <Tab value="radio" label="Radio" icon={<RadioIcon />}>
          <TabStack title="Radio" player={player}>
            {() => <Browse title="Radio" items={albums.slice(2, 8)} onOpen={(album) => player.play(album)} detail="genre" />}
          </TabStack>
        </Tab>
        {pad ? null : (
          <Tab value="library" label="Library" icon={<SquareLibraryIcon />}>
            <TabStack title="Library" player={player}>
              {(push) => <LibraryRoot push={push} />}
            </TabStack>
          </Tab>
        )}
        <Tab value="search" label="Search" icon={<SearchIcon />} placement="pinned">
          <TabStack title="Search" player={player}>
            {(push) => <SearchScreen player={player} push={push} />}
          </TabStack>
        </Tab>
        {pad ? (
          <TabSection title="Library">
            <Tab value="recent" label="Recently Added" icon={<ClockIcon />}>
              <TabStack title="Recently Added" player={player}>
                {(push) => <Browse title="Recently Added" items={albums} onOpen={openAlbum(push)} />}
              </TabStack>
            </Tab>
            <Tab value="albums" label="Albums" icon={<DiscIcon />}>
              <TabStack title="Albums" player={player}>
                {(push) => (
                  <Browse title="Albums" items={[...albums].sort((a, b) => a.title.localeCompare(b.title))} onOpen={openAlbum(push)} />
                )}
              </TabStack>
            </Tab>
            <Tab value="songs" label="Songs" icon={<MusicIcon />}>
              <TabStack title="Songs" player={player}>
                {() => (
                  <>
                    <NavigationBar title="Songs" largeTitle />
                    <List variant="plain" className="ex-tracks" aria-label="Songs">
                      <ListSection>
                        {songs.map((song) => (
                          <ListRow key={song.id} onClick={() => player.playSong(song.id)}>
                            <span className="ex-song-art">
                              <Cover album={song.album} size={44} radius={6} />
                            </span>
                            <ListRowTitle>{song.track.title}</ListRowTitle>
                            <ListRowSubtitle>{song.album.artist}</ListRowSubtitle>
                          </ListRow>
                        ))}
                      </ListSection>
                    </List>
                  </>
                )}
              </TabStack>
            </Tab>
          </TabSection>
        ) : null}
        {pad ? (
          <TabSection title="Playlists">
            {player.library.map((playlist) => (
              <Tab
                key={playlist.id}
                value={`playlist:${playlist.id}`}
                label={playlist.name}
                icon={<PlaylistCover playlist={playlist} size={22} radius={5} />}
              >
                <TabStack title={playlist.name} player={player}>
                  {() => (
                    <>
                      <NavigationBar title="" />
                      <CollectionHeader
                        cover={<PlaylistCover playlist={playlist} radius={10} className="ex-collection-art" />}
                        title={playlist.name}
                        subtitle={playlist.curator}
                        meta={`Playlist · ${playlist.songs.length} songs`}
                        onPlay={() => playlist.songs[0] && player.playSong(playlist.songs[0])}
                        onShuffle={() =>
                          playlist.songs.length && player.playSong(playlist.songs[Math.floor(Math.random() * playlist.songs.length)])
                        }
                        disabled={!playlist.songs.length}
                      />
                      <PlaylistSongs playlist={playlist} player={player} />
                    </>
                  )}
                </TabStack>
              </Tab>
            ))}
          </TabSection>
        ) : null}
      </TabView>
      <ScreenSheet open={open} onOpenChange={setOpen} title="Now Playing" className="ex-np-sheet">
        <NowPlaying player={player} onClose={() => setOpen(false)} />
      </ScreenSheet>
    </div>
  )
}

export { TouchMusic }
