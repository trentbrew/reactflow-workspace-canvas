"use client"
import { useEffect, useMemo, useState } from "react"
import { type NodeProps, NodeResizer, NodeToolbar, Handle, Position } from "reactflow"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { GripVertical, LinkIcon, ExternalLink, Pencil, Eye, AlertCircle } from "lucide-react"

export type EmbedData = {
  url: string
  title?: string
  onChange?: (patch: Partial<EmbedData>) => void
}

type Props = NodeProps<EmbedData>

function ensureProtocol(u: string) {
  if (!u) return u
  if (u.startsWith("http://") || u.startsWith("https://")) return u
  if (u.startsWith("//")) return `https:${u}`
  return `https://${u}`
}

function normalizeEmbedUrl(url: string): string {
  const original = ensureProtocol(url.trim())
  try {
    const u = new URL(original)

    // YouTube watch -> embed
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname === "/watch") {
        const v = u.searchParams.get("v")
        if (v) return `https://www.youtube.com/embed/${v}`
      }
      // already /embed/...
      if (u.pathname.startsWith("/embed/")) return original
    }
    if (u.hostname === "youtu.be") {
      const id = u.pathname.slice(1)
      if (id) return `https://www.youtube.com/embed/${id}`
    }

    // Vimeo
    if (u.hostname.includes("vimeo.com")) {
      // vimeo.com/123 -> player.vimeo.com/video/123
      const id = u.pathname.split("/").filter(Boolean)[0]
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`
    }

    // Loom
    if (u.hostname.includes("loom.com")) {
      // loom.com/share/<id> -> loom.com/embed/<id>
      const parts = u.pathname.split("/").filter(Boolean)
      const idx = parts.indexOf("share")
      if (idx !== -1 && parts[idx + 1]) {
        return `https://www.loom.com/embed/${parts[idx + 1]}`
      }
    }

    // Figma
    if (u.hostname.includes("figma.com")) {
      // Use Figma's embed endpoint with the original URL encoded
      return `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(original)}`
    }

    // Google Docs/Sheets/Slides -> preview
    if (u.hostname.includes("docs.google.com")) {
      if (!u.pathname.endsWith("/preview")) {
        return `${original.replace(/\/edit.*$/, "")}/preview`
      }
    }

    // CodeSandbox (share URL to embed)
    if (u.hostname.includes("codesandbox.io")) {
      if (!u.pathname.includes("/embed/")) {
        return `https://codesandbox.io/embed${u.pathname}${u.search}`
      }
    }

    return original
  } catch {
    return original
  }
}

export default function EmbedNode({ data, selected }: Props) {
  const [editing, setEditing] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [timedOut, setTimedOut] = useState(false)

  const set = (patch: Partial<EmbedData>) => data.onChange?.(patch)

  const src = useMemo(() => normalizeEmbedUrl(data.url || ""), [data.url])

  // If the iframe doesn't load within 2s, show a hint overlay.
  useEffect(() => {
    setLoaded(false)
    setTimedOut(false)
    if (!src) return
    const t = window.setTimeout(() => {
      if (!loaded) setTimedOut(true)
    }, 2000)
    return () => window.clearTimeout(t)
  }, [src])

  const changeUrl = () => {
    const next = window.prompt("Set embed URL", data.url || "") || ""
    set({ url: next })
  }

  return (
    <div
      className={cn("h-full w-full rounded-lg shadow-md border overflow-hidden flex flex-col bg-white")}
      // Avoid content-visibility here; some providers won't paint under it.
      style={{ contain: "layout paint" }}
    >
      <NodeResizer
        isVisible={selected}
        color="#111827"
        minWidth={480}
        minHeight={270}
        handleStyle={{ width: 16, height: 16, borderRadius: 6, borderWidth: 2, background: "#ffffff" }}
        lineStyle={{ strokeWidth: 2 }}
      />
      <NodeToolbar isVisible={selected} position="top">
        <div className="flex items-center gap-1 bg-white/90 backdrop-blur rounded-md p-1 border">
          <Button variant="ghost" size="icon" onClick={changeUrl} aria-label="Set URL" title="Set URL">
            <LinkIcon className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => data.url && window.open(ensureProtocol(data.url), "_blank", "noopener,noreferrer")}
            aria-label="Open in new tab"
            title="Open in new tab"
          >
            <ExternalLink className="h-4 w-4" />
          </Button>
          <div className="w-px h-6 bg-border mx-1" />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setEditing((e) => !e)}
            aria-label={editing ? "Preview caption" : "Edit caption"}
            title={editing ? "Preview caption" : "Edit caption"}
          >
            {editing ? <Eye className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
          </Button>
        </div>
      </NodeToolbar>

      <div className="embed-header cursor-grab active:cursor-grabbing select-none h-8 px-2 flex items-center gap-2 border-b/50 border-b bg-neutral-50">
        <GripVertical className="h-4 w-4 opacity-70" />
        <span className="text-xs font-medium">Embed</span>
      </div>

      <div className="relative flex-1 bg-neutral-50">
        {src ? (
          <>
            <iframe
              key={src}
              title={data.title || "Embed"}
              src={src}
              className="absolute inset-0 w-full h-full"
              style={{ border: 0 }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-presentation"
              onLoad={() => setLoaded(true)}
            />
            {!loaded && timedOut && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/70 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-xs text-neutral-700 bg-white border rounded-md px-3 py-2 shadow-sm">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  <span>
                    This site may block embedding.{" "}
                    <button
                      className="underline underline-offset-2 decoration-dotted"
                      onClick={() => window.open(ensureProtocol(data.url || src), "_blank", "noopener,noreferrer")}
                    >
                      Open in a new tab
                    </button>
                  </span>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="absolute inset-0 w-full h-full grid place-items-center text-xs text-neutral-500">
            Set a URL to preview the embed
          </div>
        )}
      </div>

      <div className="border-t bg-white">
        {editing ? (
          <input
            className="w-full px-2 py-1 text-sm outline-none"
            value={data.title ?? ""}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="Caption..."
          />
        ) : (
          <p className="px-2 py-1 text-xs text-neutral-600 truncate">{data.title}</p>
        )}
      </div>

      {/* Connection handles */}
      <Handle type="source" position={Position.Right} style={{ background: "rgba(0,0,0,0.5)" }} />
      <Handle type="target" position={Position.Left} style={{ background: "rgba(0,0,0,0.5)" }} />
      <Handle type="source" position={Position.Bottom} style={{ background: "rgba(0,0,0,0.5)" }} />
      <Handle type="target" position={Position.Top} style={{ background: "rgba(0,0,0,0.5)" }} />
    </div>
  )
}
