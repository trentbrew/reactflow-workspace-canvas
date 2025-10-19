"use client"

import type React from "react"
import { useMemo, useRef, useState } from "react"
import { type NodeProps, NodeResizer, NodeToolbar, Handle, Position } from "reactflow"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  Bold,
  Italic,
  Strikethrough,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Code,
  Eye,
  Pencil,
  LinkIcon,
  Palette,
  GripVertical,
} from "lucide-react"

export type StickyData = {
  text: string
  color: string
  onChange?: (patch: Partial<StickyData>) => void
}

export const DEFAULT_NOTE_COLORS = [
  "#FEF08A", // yellow-300
  "#FBCFE8", // pink-200
  "#BBF7D0", // green-200
  "#FDE68A", // yellow-200
  "#DDD6FE", // violet-200
  "#FCA5A5", // red-300
]

type Props = NodeProps<StickyData>

function useFormatter(textareaRef: React.RefObject<HTMLTextAreaElement>) {
  const applyWrap = (before: string, after: string = before) => {
    const el = textareaRef.current
    if (!el) return
    const start = el.selectionStart ?? 0
    const end = el.selectionEnd ?? 0
    const value = el.value
    const selected = value.slice(start, end) || "text"
    const next = value.slice(0, start) + before + selected + after + value.slice(end)
    const cursor = start + before.length + selected.length + after.length
    return { next, cursor }
  }

  const applyLinePrefix = (prefix: string) => {
    const el = textareaRef.current
    if (!el) return
    const start = el.selectionStart ?? 0
    const end = el.selectionEnd ?? 0
    const value = el.value
    const pre = value.slice(0, start)
    const sel = value.slice(start, end) || "text"
    const post = value.slice(end)
    const lines = sel
      .split("\n")
      .map((l) => (l.startsWith(prefix) ? l : `${prefix}${l}`))
      .join("\n")
    const next = pre + lines + post
    const cursor = pre.length + lines.length
    return { next, cursor }
  }

  const applyLink = () => {
    const el = textareaRef.current
    if (!el) return
    const start = el.selectionStart ?? 0
    const end = el.selectionEnd ?? 0
    const value = el.value
    const selected = value.slice(start, end) || "link text"
    const url = "https://example.com"
    const snippet = `[${selected}](${url})`
    const next = value.slice(0, start) + snippet + value.slice(end)
    const cursor = start + snippet.length
    return { next, cursor }
  }

  return { applyWrap, applyLinePrefix, applyLink }
}

export default function StickyNoteNode({ id, data, selected }: Props) {
  const [editing, setEditing] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const { applyWrap, applyLinePrefix, applyLink } = useFormatter(textareaRef)

  const colorShadow = useMemo(() => {
    // subtle shadow tinting
    return `0 10px 20px -10px ${hexToRgba(data.color, 0.7)}`
  }, [data.color])

  const setText = (text: string) => data.onChange?.({ text })
  const setColor = (color: string) => data.onChange?.({ color })

  const runFmt = (fn: () => { next: string; cursor: number } | void) => {
    const res = fn()
    if (!res) return
    setText(res.next)
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.selectionStart = res.cursor
        textareaRef.current.selectionEnd = res.cursor
        textareaRef.current.focus()
      }
    })
  }

  return (
    <div
      className={cn("h-full w-full rounded-lg shadow-md border", "overflow-hidden flex flex-col", "bg-(--note-color)")}
      style={
        {
          ["--note-color" as any]: data.color,
          boxShadow: colorShadow,
          borderColor: "rgba(0,0,0,0.08)",
          contain: "layout paint size",
          contentVisibility: "auto",
          containIntrinsicSize: "220px 180px",
        } as React.CSSProperties
      }
    >
      <NodeResizer
        isVisible={selected}
        color="#111827"
        minWidth={200}
        minHeight={140}
        handleStyle={{
          width: 16,
          height: 16,
          borderRadius: 6,
          borderWidth: 2,
          background: "#ffffff",
          boxShadow: "0 0 0 1px rgba(0,0,0,0.06)",
        }}
        lineStyle={{ strokeWidth: 2 }}
      />
      <NodeToolbar isVisible={selected} position="top">
        <div className="flex items-center gap-1 bg-white/90 backdrop-blur rounded-md p-1 border">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setEditing((e) => !e)}
            aria-label={editing ? "Preview" : "Edit"}
          >
            {editing ? <Eye className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
          </Button>
          <div className="w-px h-6 bg-border mx-1" />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => runFmt(() => applyWrap("**"))}
            title="Bold"
            aria-label="Bold"
          >
            <Bold className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => runFmt(() => applyWrap("_"))}
            title="Italic"
            aria-label="Italic"
          >
            <Italic className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => runFmt(() => applyWrap("~~"))}
            title="Strikethrough"
            aria-label="Strikethrough"
          >
            <Strikethrough className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => runFmt(() => applyLinePrefix("# "))}
            title="H1"
            aria-label="Heading 1"
          >
            <Heading1 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => runFmt(() => applyLinePrefix("## "))}
            title="H2"
            aria-label="Heading 2"
          >
            <Heading2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => runFmt(() => applyLinePrefix("- "))}
            title="Bulleted list"
            aria-label="Bulleted list"
          >
            <List className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => runFmt(() => applyLinePrefix("1. "))}
            title="Numbered list"
            aria-label="Numbered list"
          >
            <ListOrdered className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => runFmt(() => applyLinePrefix("> "))}
            title="Quote"
            aria-label="Quote"
          >
            <Quote className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => runFmt(() => applyWrap("`"))}
            title="Inline code"
            aria-label="Inline code"
          >
            <Code className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => runFmt(() => applyLink())}
            title="Link"
            aria-label="Insert link"
          >
            <LinkIcon className="h-4 w-4" />
          </Button>
          <div className="w-px h-6 bg-border mx-1" />
          <Palette className="h-4 w-4 text-muted-foreground" aria-hidden />
          <div className="flex items-center gap-1">
            {DEFAULT_NOTE_COLORS.map((c) => (
              <button
                key={c}
                className={cn(
                  "h-5 w-5 rounded-full border shadow-sm",
                  "hover:scale-[1.07] transition",
                  data.color === c ? "ring-2 ring-offset-1 ring-black/30" : "",
                )}
                style={{ backgroundColor: c }}
                onClick={() => setColor(c)}
                aria-label={`Set color ${c}`}
                title={`Set color ${c}`}
              />
            ))}
          </div>
        </div>
      </NodeToolbar>

      <div className="sticky-header cursor-grab active:cursor-grabbing select-none h-8 px-2 flex items-center justify-between border-b/50 border-b">
        <div className="flex items-center gap-2 text-xs text-neutral-700">
          <GripVertical className="h-4 w-4 opacity-70" />
          <span className="font-medium">Sticky</span>
        </div>
        <span className="text-[10px] text-neutral-600">Markdown</span>
      </div>

      <div className="flex-1 overflow-auto p-2">
        {editing ? (
          <textarea
            ref={textareaRef}
            className={cn("w-full h-full resize-none bg-transparent outline-none", "text-sm leading-6")}
            value={data.text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write your note with Markdown..."
          />
        ) : (
          <div
            className={cn(
              "prose prose-sm max-w-none text-neutral-900",
              "prose-code:bg-black/5 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded",
            )}
            style={{ contain: "layout paint" }}
          >
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{data.text}</ReactMarkdown>
          </div>
        )}
      </div>

      {/* Connection handles */}
      <Handle type="source" position={Position.Right} style={{ background: "rgba(0,0,0,0.4)" }} />
      <Handle type="target" position={Position.Left} style={{ background: "rgba(0,0,0,0.4)" }} />
      <Handle type="source" position={Position.Bottom} style={{ background: "rgba(0,0,0,0.4)" }} />
      <Handle type="target" position={Position.Top} style={{ background: "rgba(0,0,0,0.4)" }} />
    </div>
  )
}

function hexToRgba(hex: string, alpha = 1) {
  let c = hex.replace("#", "")
  if (c.length === 3) {
    c = c
      .split("")
      .map((ch) => ch + ch)
      .join("")
  }
  const r = Number.parseInt(c.slice(0, 2), 16)
  const g = Number.parseInt(c.slice(2, 4), 16)
  const b = Number.parseInt(c.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
