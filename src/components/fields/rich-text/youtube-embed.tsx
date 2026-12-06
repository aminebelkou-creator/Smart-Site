'use client'

import * as React from "react"

/*************************************************************************/
/*  YOUTUBE EMBED – click-to-play ("lite") player for rich text
/*  A paragraph whose only link points to YouTube is rendered with this
/*  component (see ./index.tsx). The real iframe loads only on click, from
/*  youtube-nocookie.com, so the article stays fast and cookie-free.
/*************************************************************************/

type Props = {
  videoId: string
  title: string
  url: string
}

export function YouTubeEmbed({ videoId, title, url }: Props) {
  const [playing, setPlaying] = React.useState(false)
  const [thumb, setThumb] = React.useState(`https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`)

  return (
    <figure className="agi-yt not-prose">
      <div className="agi-yt__frame">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            className="agi-yt__poster"
            onClick={() => setPlaying(true)}
            aria-label={`Play video: ${title}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumb}
              alt=""
              loading="lazy"
              decoding="async"
              onLoad={(e) => {
                // maxresdefault does not exist for every video: YouTube then serves a 120px grey placeholder
                if (e.currentTarget.naturalWidth <= 120 && thumb.includes("maxresdefault")) {
                  setThumb(`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`)
                }
              }}
              onError={() => {
                if (thumb.includes("maxresdefault")) setThumb(`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`)
              }}
            />
            <span className="agi-yt__shade" aria-hidden="true" />
            <span className="agi-yt__play" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor">
                <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14z" />
              </svg>
            </span>
            <span className="agi-yt__title">{title}</span>
          </button>
        )}
      </div>
      <figcaption className="agi-yt__caption">
        <span className="agi-yt__label">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
              fill="currentColor"
              d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"
            />
          </svg>
          Video
        </span>
        <span className="agi-yt__caption-text">{title}</span>
        <a href={url} target="_blank" rel="noopener noreferrer" className="agi-yt__link">
          Watch on YouTube
        </a>
      </figcaption>
    </figure>
  )
}
