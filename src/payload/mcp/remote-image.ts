// AGI: lets smartsiteUploadMedia take an https link instead of base64, so an
// agent never has to type an image out. The server downloads the image itself,
// refuses private/internal addresses (SSRF), caps the size, then rotates and
// shrinks it to fit 2560x2560.
import { lookup } from "node:dns/promises"
import { isIP } from "node:net"
import { APIError } from "payload"
import sharp from "sharp"

const MAX_DOWNLOAD = 20 * 1024 * 1024
const MAX_REDIRECTS = 3
const TIMEOUT_MS = 20_000

function isPrivateV4(ip: string) {
  const [a, b] = ip.split(".").map(Number)
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  )
}

function isPrivateIp(ip: string) {
  if (isIP(ip) === 4) return isPrivateV4(ip)
  const v6 = ip.toLowerCase()
  if (v6.startsWith("::ffff:")) return isPrivateV4(v6.slice(7))
  return (
    v6 === "::" ||
    v6 === "::1" ||
    v6.startsWith("fc") ||
    v6.startsWith("fd") ||
    v6.startsWith("fe8") ||
    v6.startsWith("fe9") ||
    v6.startsWith("fea") ||
    v6.startsWith("feb") ||
    v6.startsWith("ff")
  )
}

async function assertPublicHttps(raw: string) {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new APIError("Provide a valid https image link.", 400)
  }
  if (url.protocol !== "https:" || url.username || url.password)
    throw new APIError("Only plain https image links are accepted.", 400)
  const host = url.hostname.replace(/^\[|\]$/g, "")
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true })
  if (!addresses.length || addresses.some(entry => isPrivateIp(entry.address)))
    throw new APIError("That link points to a private or internal address.", 400)
  return url
}

async function download(raw: string) {
  let url = await assertPublicHttps(raw)
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { accept: "image/*" },
    })
    if (response.status >= 300 && response.status < 400) {
      const next = response.headers.get("location")
      if (!next) break
      url = await assertPublicHttps(new URL(next, url).toString())
      continue
    }
    if (!response.ok || !response.body)
      throw new APIError(`The image link answered ${response.status}.`, 400)
    const declared = Number(response.headers.get("content-length") || 0)
    if (declared > MAX_DOWNLOAD) throw new APIError("The image is larger than 20 MB.", 400)
    const chunks: Uint8Array[] = []
    let total = 0
    const reader = response.body.getReader()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > MAX_DOWNLOAD) {
        await reader.cancel().catch(() => undefined)
        throw new APIError("The image is larger than 20 MB.", 400)
      }
      chunks.push(value)
    }
    return Buffer.concat(chunks)
  }
  throw new APIError("The image link redirects too many times.", 400)
}

/** Download an image from a public https link and return web-ready bytes. */
export async function fetchRemoteImage(raw: string): Promise<Buffer> {
  const original = await download(raw)
  let metadata: sharp.Metadata
  try {
    metadata = await sharp(original, { limitInputPixels: 100_000_000 }).metadata()
  } catch {
    throw new APIError(
      "The link did not return a readable image. Use PNG, JPEG or WebP (iPhone HEIC: re-save as JPEG).",
      400
    )
  }
  if (!["png", "jpeg", "webp"].includes(metadata.format ?? ""))
    throw new APIError(
      "Use a PNG, JPEG or WebP image. iPhone HEIC photos: re-save as JPEG first.",
      400
    )
  const pipeline = sharp(original, { limitInputPixels: 100_000_000 })
    .rotate()
    .resize({ width: 2560, height: 2560, fit: "inside", withoutEnlargement: true })
  if (metadata.format === "png") return pipeline.png({ compressionLevel: 9 }).toBuffer()
  if (metadata.format === "webp") return pipeline.webp({ quality: 85 }).toBuffer()
  return pipeline.jpeg({ quality: 85, mozjpeg: true }).toBuffer()
}
