import { MediaBlock } from "@/components/fields/media/block"
import {
  DefaultNodeTypes,
  SerializedBlockNode,
  SerializedLinkNode,
  type DefaultTypedEditorState,
} from "@payloadcms/richtext-lexical"
import type {
  SerializedEditorState,
  SerializedLexicalNode,
} from "@payloadcms/richtext-lexical/lexical"
import {
  JSXConvertersFunction,
  LinkJSXConverter,
  RichText as ConvertRichText,
} from "@payloadcms/richtext-lexical/react"

import { cn } from "@/lib/ui"

import { YouTubeEmbed } from "./youtube-embed"
import { getYouTubeId } from "./youtube-id"

type NodeTypes = DefaultNodeTypes | SerializedBlockNode<any>

/*************************************************************************/
/*  INTERNAL LINK RESOLVER - URI-FIRST ARCHITECTURE
/*************************************************************************/

const internalDocToHref = ({ linkNode }: { linkNode: SerializedLinkNode }) => {
  const { value, relationTo } = linkNode.fields.doc!
  if (typeof value !== "object") {
    throw new Error("Expected value to be an object")
  }

  // Homepage special case
  if (value.slug === "home") {
    return "/"
  }

  // Priority 1: Use URI field if available (Smart Routing Engine)
  if (value.uri && typeof value.uri === "string") {
    return value.uri.startsWith("/") ? value.uri : `/${value.uri}`
  }

  // Fallback: Basic slug construction (documents without URI field)
  const slug = value.slug
  return slug && typeof slug === "string" ? `/${slug}` : "/"
}

/*************************************************************************/
/*  YOUTUBE PARAGRAPHS
/*  A paragraph holding one YouTube link and at most a few characters of
/*  other text (e.g. "▶ " or " (1 min).") becomes a video player.
/*************************************************************************/

type LooseNode = { type?: string; text?: string; children?: LooseNode[]; fields?: { url?: unknown } }

const textOf = (node: LooseNode): string =>
  typeof node.text === "string" ? node.text : (node.children ?? []).map(textOf).join("")

const youTubeParagraph = (node: LooseNode) => {
  const children = node.children ?? []
  const links = children.filter((c) => c.type === "link" || c.type === "autolink")
  if (links.length !== 1) return null
  const url = links[0].fields?.url
  const videoId = getYouTubeId(url)
  if (!videoId || typeof url !== "string") return null
  const rest = children
    .filter((c) => c !== links[0])
    .map((c) => (c.type === "text" || c.type === "linebreak" ? (c.text ?? "") : "\u0000blocked"))
    .join("")
    .trim()
  if (rest.length > 24 || rest.includes("\u0000")) return null
  const linkText = textOf(links[0]).trim()
  const title = !linkText || /^https?:\/\//.test(linkText) ? "Watch the video" : linkText
  return { videoId, url, title }
}

const jsxConverters: JSXConvertersFunction<NodeTypes> = ({ defaultConverters }) => ({
  ...defaultConverters,
  ...LinkJSXConverter({ internalDocToHref }),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  paragraph: (args: any) => {
    const yt = youTubeParagraph(args.node as LooseNode)
    if (yt) return <YouTubeEmbed {...yt} />
    const base = defaultConverters.paragraph as unknown
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return typeof base === "function" ? (base as (a: any) => React.ReactNode)(args) : (base as React.ReactNode)
  },
  blocks: {
    mediaBlock: ({ node }) => (
      <MediaBlock
        className="col-span-3 col-start-1"
        imgClassName="m-0"
        {...node.fields}
        captionClassName="mx-auto max-w-[48rem]"
        enableGutter={false}
        disableInnerContainer={true}
      />
    ),
  },
})

type RichTextVariant = "default" | "article" | "prose"

type Props = {
  data: DefaultTypedEditorState | SerializedEditorState<SerializedLexicalNode>
  enableGutter?: boolean
  variant?: RichTextVariant
  textColor?: "inherit" | "dark" | "white" | "muted" | "primary" | "secondary"
} & React.HTMLAttributes<HTMLDivElement>

export default function RichText(props: Props) {
  const {
    className,
    enableGutter = true,
    variant = "default", // Default uses sitewide typography tokens
    textColor = "inherit",
    ...rest
  } = props

  const normalizedVariant = variant === "prose" ? "article" : variant

  // Color classes mapping
  const colorClasses = {
    inherit: "[&>*]:text-inherit",
    dark: "[&>*]:text-dark",
    white: "[&>*]:text-white",
    muted: "[&>*]:text-dark-600 dark:[&>*]:text-white/70",
    primary: "[&>*]:text-primary",
    secondary: "[&>*]:text-secondary",
  }

  const baseClass =
    normalizedVariant === "article" ? "prose prose-lg max-w-none" : "rich-text max-w-none"

  return (
    <ConvertRichText
      converters={jsxConverters}
      className={cn(
        baseClass,
        enableGutter ? "mx-auto max-w-[75ch]" : null,
        colorClasses[textColor],
        className
      )}
      {...rest}
    />
  )
}
