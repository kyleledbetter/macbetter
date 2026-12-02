import type { ArtworkFinish, ArtworkPalette, ArtworkVariant } from "macbetter/artwork"

type Album = {
  id: string
  title: string
  artist: string
  year: number
  genre: string
  /** The cover is drawn from the album's id in this style and palette. */
  art: { variant: ArtworkVariant; palette: ArtworkPalette; finish?: ArtworkFinish }
  /** Two colors from the cover's palette, for the Now Playing backdrop. */
  from: string
  to: string
  tracks: { title: string; length: number }[]
}

const titles = [
  ["Golden Hour", "Paper Lanterns", "Slow Tide", "Kiln Light", "Postcard From June", "Saltwater"],
  ["Evergreen", "Under the Canopy", "Fern", "Moss and Stone", "Long Way Home"],
  ["Low Tide", "Harbor Lights", "Night Ferry", "Lighthouse Keeper", "Anchor"],
  ["Firing", "Glaze", "Ash Road", "Ember Room", "Cooling"],
  ["Night Garden", "Moonflower", "Lanternfish", "Velvet Hours", "Dusk Bloom", "Afterglow"],
  ["Fieldwork", "Barley", "Hay Bale Waltz", "Tractor Song"],
  ["Paper Moons", "Origami Sky", "Folded Light", "Crane"],
  ["Overland", "Mile Marker", "Rest Stop", "Desert Radio", "Coast to Coast"],
  ["Bright Static", "Neon Rain", "Arcade", "Signal Loss", "Pixel Heart"],
  ["Quiet Hours", "Morning Tea", "Window Seat", "Rain on the Roof"],
]

const covers: Omit<Album, "tracks">[] = [
  { id: "golden-hour-tapes", title: "Golden Hour Tapes", artist: "The Saltmarsh", year: 2026, genre: "Indie", art: { variant: "grain", palette: "sunset" }, from: "var(--mb-orange)", to: "var(--mb-pink)" },
  { id: "evergreen", title: "Evergreen", artist: "Mara Quill", year: 2025, genre: "Folk", art: { variant: "strata", palette: "forest" }, from: "var(--mb-green)", to: "var(--mb-teal)" },
  { id: "low-tide", title: "Low Tide", artist: "Harbor Lights", year: 2026, genre: "Ambient", art: { variant: "ribbon", palette: "ocean" }, from: "var(--mb-blue)", to: "var(--mb-indigo)" },
  { id: "kiln", title: "Kiln", artist: "Oda Brenner", year: 2024, genre: "Electronic", art: { variant: "rays", palette: "ember" }, from: "var(--mb-red)", to: "var(--mb-orange)" },
  { id: "night-garden", title: "Night Garden", artist: "Juniper & Ash", year: 2026, genre: "Dream Pop", art: { variant: "bloom", palette: "berry" }, from: "var(--mb-purple)", to: "var(--mb-pink)" },
  { id: "fieldwork", title: "Fieldwork", artist: "Calloway", year: 2023, genre: "Country", art: { variant: "halftone", palette: "citrus" }, from: "var(--mb-yellow)", to: "var(--mb-green)" },
  { id: "paper-moons", title: "Paper Moons", artist: "Lio Hart", year: 2025, genre: "Singer-Songwriter", art: { variant: "orbit", palette: "glacier" }, from: "var(--mb-cyan)", to: "var(--mb-blue)" },
  { id: "overland", title: "Overland", artist: "Tamsin Vale", year: 2024, genre: "Rock", art: { variant: "topo", palette: "dusk" }, from: "var(--mb-indigo)", to: "var(--mb-orange)" },
  { id: "bright-static", title: "Bright Static", artist: "Neon Orchard", year: 2026, genre: "Synthpop", art: { variant: "prism", palette: "sunset" }, from: "var(--mb-pink)", to: "var(--mb-purple)" },
  { id: "quiet-hours", title: "Quiet Hours", artist: "Elm Street Trio", year: 2022, genre: "Jazz", art: { variant: "glyph", palette: "ocean" }, from: "var(--mb-blue)", to: "var(--mb-teal)" },
]

const albums: Album[] = covers.map((cover, i) => ({
  ...cover,
  tracks: titles[i].map((title, t) => ({ title, length: 168 + ((i * 37 + t * 53) % 110) })),
}))

/** A song is a track of an album: `"album-id:track-index"`. */
type SongId = `${string}:${number}`

type Playlist = {
  id: string
  name: string
  curator: string
  art: { variant: ArtworkVariant; palette: ArtworkPalette }
  songs: SongId[]
}

const playlists: Playlist[] = [
  {
    id: "late-night-focus",
    name: "Late Night Focus",
    curator: "Made for You",
    art: { variant: "aurora", palette: "dusk" },
    songs: ["low-tide:0", "quiet-hours:1", "night-garden:3", "paper-moons:2", "low-tide:3", "quiet-hours:3"],
  },
  {
    id: "sunday-run",
    name: "Sunday Run",
    curator: "Made for You",
    art: { variant: "mosaic", palette: "sunset" },
    songs: ["bright-static:0", "overland:1", "kiln:2", "bright-static:2", "golden-hour-tapes:4"],
  },
  {
    id: "dinner-party",
    name: "Dinner Party",
    curator: "Maya Okafor",
    art: { variant: "bloom", palette: "ember" },
    songs: ["quiet-hours:0", "evergreen:1", "golden-hour-tapes:1", "fieldwork:2", "night-garden:0"],
  },
  {
    id: "road-trip-2026",
    name: "Road Trip 2026",
    curator: "Theo Brandt",
    art: { variant: "mosaic", palette: "ocean" },
    songs: ["overland:0", "overland:3", "fieldwork:3", "golden-hour-tapes:0", "evergreen:4", "paper-moons:0"],
  },
  { id: "workout", name: "Workout", curator: "Avery Chen", art: { variant: "rays", palette: "citrus" }, songs: [] },
]

const genres = [
  { name: "Indie", palette: "sunset" },
  { name: "Ambient", palette: "ocean" },
  { name: "Folk", palette: "forest" },
  { name: "Electronic", palette: "ember" },
  { name: "Jazz", palette: "glacier" },
  { name: "Dream Pop", palette: "berry" },
] as const satisfies readonly { name: string; palette: ArtworkPalette }[]

function songOf(id: SongId) {
  const [albumId, index] = id.split(":")
  const album = albums.find((item) => item.id === albumId) ?? albums[0]
  return { id, album, index: Number(index), track: album.tracks[Number(index)] }
}

type Song = ReturnType<typeof songOf>

/** Every song in the library, album by album. */
const songs: Song[] = albums.flatMap((album) => album.tracks.map((_, index) => songOf(`${album.id}:${index}`)))

function albumById(id: string) {
  return albums.find((album) => album.id === id)
}

function minutes(album: Album) {
  return Math.round(album.tracks.reduce((total, track) => total + track.length, 0) / 60)
}

function time(seconds: number) {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

export { albumById, albums, genres, minutes, playlists, songOf, songs, time }
export type { Album, Playlist, Song, SongId }
