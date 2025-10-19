"use client"

import type React from "react"
import { useRef, useState } from "react"
import { type NodeProps, NodeResizer, NodeToolbar, Handle, Position } from "reactflow"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { GripVertical, UploadCloud, LinkIcon, Play, VolumeX, Repeat, Settings2, Pencil, Eye } from "lucide-react"

export type VideoData = {
  src: string
  caption?: string
  autoplay?: boolean
  loop?: boolean
  muted?: boolean
  controls?: boolean
  onChange?: (patch: Partial<VideoData>) => void
}

type Props = NodeProps<VideoData>

export default function VideoNode({ id, data, selected }: Props) {
  const [editing, setEditing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const set = (patch: Partial<VideoData>) => data.onChange?.(patch)

  const onPickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const src = await readFileAsDataURL(file)
    set({ src })
    e.target.value = ""
  }

  const replaceViaURL = () => {
    const url = window.prompt("Paste video URL (mp4, webm, etc.)")
    if (url) set({ src: url })
  }

  return (
    <div
      className={cn("h-full w-full rounded-lg shadow-md border overflow-hidden flex flex-col", "bg-white")}
      style={{
        contain: "layout paint size",
        contentVisibility: "auto",
        containIntrinsicSize: "480px 270px",
      }}
    >
      <NodeResizer
        isVisible={selected}
        color="#111827"
        minWidth={400}
        minHeight={225}
        handleStyle={{ width: 16, height: 16, borderRadius: 6, borderWidth: 2, background: "#ffffff" }}
        lineStyle={{ strokeWidth: 2 }}
      />
      <NodeToolbar isVisible={selected} position="top">
        <div className="flex items-center gap-1 bg-white/90 backdrop-blur rounded-md p-1 border">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setEditing((e) => !e)}
            aria-label={editing ? "Preview" : "Edit caption"}
            title={editing ? "Preview" : "Edit caption"}
          >
            {editing ? <Eye className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
          </Button>
          <div className="w-px h-6 bg-border mx-1" />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => set({ autoplay: !data.autoplay })}
            title={`Autoplay: ${data.autoplay ? "On" : "Off"}`}
            aria-label="Toggle autoplay"
          >
            <Play className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => set({ loop: !data.loop })}
            title={`Loop: ${data.loop ? "On" : "Off"}`}
            aria-label="Toggle loop"
          >
            <Repeat className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => set({ muted: !data.muted })}
            title={`Muted: ${data.muted ? "On" : "Off"}`}
            aria-label="Toggle muted"
          >
            <VolumeX className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => set({ controls: !data.controls })}
            title={`Controls: ${data.controls ? "On" : "Off"}`}
            aria-label="Toggle controls"
          >
            <Settings2 className="h-4 w-4" />
          </Button>
          <div className="w-px h-6 bg-border mx-1" />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => fileInputRef.current?.click()}
            title="Replace from file"
            aria-label="Replace from file"
          >
            <UploadCloud className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={replaceViaURL}
            title="Replace from URL"
            aria-label="Replace from URL"
          >
            <LinkIcon className="h-4 w-4" />
          </Button>
        </div>
      </NodeToolbar>

      <div className="media-header cursor-grab active:cursor-grabbing select-none h-8 px-2 flex items-center justify-between border-b/50 border-b bg-neutral-50">
        <div className="flex items-center gap-2 text-xs text-neutral-700">
          <GripVertical className="h-4 w-4 opacity-70" />
          <span className="font-medium">Video</span>
        </div>
        <span className="text-[10px] text-neutral-600">
          {[
            data.autoplay ? "Auto" : null,
            data.loop ? "Loop" : null,
            data.muted ? "Muted" : null,
            data.controls ? "Controls" : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </div>

      <div className="relative flex-1 bg-black">
        <video
          src={data.src}
          className="absolute inset-0 w-full h-full"
          style={{ objectFit: "cover" }}
          autoPlay={data.autoplay}
          loop={data.loop}
          muted={data.muted}
          controls={data.controls}
          playsInline
        />
      </div>

      <div className="border-t bg-white">
        {editing ? (
          <input
            className="w-full px-2 py-1 text-sm outline-none"
            value={data.caption ?? ""}
            onChange={(e) => data.onChange?.({ caption: e.target.value })}
            placeholder="Caption..."
          />
        ) : (
          <p className="px-2 py-1 text-xs text-neutral-600 truncate">{data.caption}</p>
        )}
      </div>

      <input ref={fileInputRef} type="file" accept="video/*" className="hidden" onChange={onPickFile} />

      {/* Connection handles */}
      <Handle type="source" position={Position.Right} style={{ background: "rgba(0,0,0,0.6)" }} />
      <Handle type="target" position={Position.Left} style={{ background: "rgba(0,0,0,0.6)" }} />
      <Handle type="source" position={Position.Bottom} style={{ background: "rgba(0,0,0,0.6)" }} />
      <Handle type="target" position={Position.Top} style={{ background: "rgba(0,0,0,0.6)" }} />
    </div>
  )
}

async function readFileAsDataURL(file: File) {
  const buf = await file.arrayBuffer()
  const blob = new Blob([buf], { type: file.type })
  return await new Promise<string>((resolve, reject) => {
    const fr = new FileReader()
    fr.onerror = (e) => reject(e)
    fr.onload = () => resolve(String(fr.result))
    fr.readAsDataURL(blob)
  })
}
