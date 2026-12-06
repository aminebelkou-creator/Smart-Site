/** Shared by the server-side rich-text converter and the client player. */

const YT_ID = /^[A-Za-z0-9_-]{11}$/

/** Returns the 11-character video id of a YouTube URL, or null. */
export function getYouTubeId(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    return null
  }
  const host = url.hostname.replace(/^www\.|^m\./, "")
  let id: string | null = null
  if (host === "youtu.be") {
    id = url.pathname.split("/")[1] || null
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") id = url.searchParams.get("v")
    else {
      const m = url.pathname.match(/^\/(?:embed|shorts|live)\/([^/?#]+)/)
      id = m ? m[1] : null
    }
  }
  return id && YT_ID.test(id) ? id : null
}
