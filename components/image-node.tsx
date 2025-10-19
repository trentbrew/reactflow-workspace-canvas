"use client"

import type React from "react"
import { useRef, useState } from "react"
import { type NodeProps, NodeResizer, NodeToolbar, Handle, Position } from "reactflow"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { GripVertical, Pencil, Eye, UploadCloud, LinkIcon, Crop } from "lucide-react"

export type ImageData = {
  src: string
  caption?: string
  fit?: "cover" | "contain"
  onChange?: (patch: Partial<ImageData>) => void
}

type Props = NodeProps<ImageData>

export default function ImageNode({ id, data, selected }: Props) {
  const [editing, setEditing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const set = (patch: Partial<ImageData>) => data.onChange?.(patch)

  const onPickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const src = await readFileAsDataURL(file)
    set({ src })
    e.target.value = ""
  }

  const replaceViaURL = () => {
    const url = window.prompt("Paste image URL")
    if (url) set({ src: url })
  }

  return (
    <div
      className={cn("h-full w-full rounded-lg shadow-md border overflow-hidden flex flex-col", "bg-white")}
      style={{
        contain: "layout paint size",
        contentVisibility: "auto",
        containIntrinsicSize: "360px 220px",
      }}
    >
      <NodeResizer
        isVisible={selected}
        color="#111827"
        minWidth={320}
        minHeight={200}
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
          <div className="w-px h-6 bg-border mx-1" />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => set({ fit: data.fit === "cover" ? "contain" : "cover" })}
            title={`Object fit: ${data.fit === "cover" ? "contain" : "cover"}`}
            aria-label="Toggle object fit"
          >
            <Crop className="h-4 w-4" />
          </Button>
        </div>
      </NodeToolbar>

      <div className="media-header cursor-grab active:cursor-grabbing select-none h-8 px-2 flex items-center justify-between border-b/50 border-b bg-neutral-50">
        <div className="flex items-center gap-2 text-xs text-neutral-700">
          <GripVertical className="h-4 w-4 opacity-70" />
          <span className="font-medium">Image</span>
        </div>
        <span className="text-[10px] text-neutral-600">{data.fit === "cover" ? "Cover" : "Contain"}</span>
      </div>

      <div className="relative flex-1 bg-white">
        <img
          src={data.src || "/placeholder.svg"}
          alt={data.caption || "Image"}
          className="absolute inset-0 w-full h-full"
          style={{ objectFit: data.fit || "cover" }}
          crossOrigin="anonymous"
        />
      </div>

      <div className="border-t bg-white">
        {editing ? (
          <input
            className="w-full px-2 py-1 text-sm outline-none"
            value={data.caption ?? ""}
            onChange={(e) => set({ caption: e.target.value })}
            placeholder="Caption..."
          />
        ) : (
          <p className="px-2 py-1 text-xs text-neutral-600 truncate">{data.caption}</p>
        )}
      </div>

      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onPickFile} />

      {/* Connection handles */}
      <Handle type="source" position={Position.Right} style={{ background: "rgba(0,0,0,0.4)" }} />
      <Handle type="target" position={Position.Left} style={{ background: "rgba(0,0,0,0.4)" }} />
      <Handle type="source" position={Position.Bottom} style={{ background: "rgba(0,0,0,0.4)" }} />
      <Handle type="target" position={Position.Top} style={{ background: "rgba(0,0,0,0.4)" }} />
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
