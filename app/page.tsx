"use client"

import type React from "react"

import "@/lib/patch-resize-observer"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  type Node,
  type Edge,
  type Connection,
  ReactFlowProvider,
  useReactFlow,
} from "reactflow"
import "reactflow/dist/style.css"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Plus, ImageIcon, VideoIcon, LinkIcon, UploadCloud, Table, Globe } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu"

import ResizeObserverErrorSuppressor from "@/components/resize-observer-error-suppressor"

import StickyNoteNode, { type StickyData, DEFAULT_NOTE_COLORS } from "@/components/sticky-note-node"
import ImageNode, { type ImageData } from "@/components/image-node"
import VideoNode, { type VideoData } from "@/components/video-node"
import TableNode, { type TableData } from "@/components/table-node"
import EmbedNode, { type EmbedData } from "@/components/embed-node"

// Storage keys
const STORAGE_KEY = "rf-sticky-notes:v3"

type AnyData = StickyData | ImageData | VideoData | TableData | EmbedData
type StoredGraph = {
  nodes: Node<AnyData>[]
  edges: Edge[]
}

function loadFromStorage(): StoredGraph | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as StoredGraph
  } catch {
    return null
  }
}

function saveToStorage(graph: StoredGraph) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(graph))
  } catch {
    // ignore
  }
}

function createNoteData(
  id: string,
  onPatch: (id: string, patch: Partial<StickyData>) => void,
  initial?: Partial<StickyData>,
): StickyData {
  return {
    text:
      initial?.text ??
      "## Sticky Note\n\n- Supports **Markdown** with _GFM_\n- Click the pencil to edit\n- Use the toolbar to format",
    color: initial?.color ?? DEFAULT_NOTE_COLORS[0],
    onChange: (patch) => onPatch(id, patch),
  }
}

function createImageData(
  id: string,
  onPatch: (id: string, patch: Partial<ImageData>) => void,
  initial?: Partial<ImageData>,
): ImageData {
  return {
    src: initial?.src ?? "/placeholder-image-node.png",
    caption: initial?.caption ?? "Image",
    fit: initial?.fit ?? "cover",
    onChange: (patch) => onPatch(id, patch),
  }
}

function createVideoData(
  id: string,
  onPatch: (id: string, patch: Partial<VideoData>) => void,
  initial?: Partial<VideoData>,
): VideoData {
  return {
    src: initial?.src ?? "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    caption: initial?.caption ?? "Video",
    autoplay: initial?.autoplay ?? false,
    loop: initial?.loop ?? false,
    muted: initial?.muted ?? true,
    controls: initial?.controls ?? true,
    onChange: (patch) => onPatch(id, patch),
  }
}

function createTableData(
  id: string,
  onPatch: (id: string, patch: Partial<TableData>) => void,
  initial?: Partial<TableData>,
): TableData {
  return {
    rows: initial?.rows ?? [
      ["Header 1", "Header 2", "Header 3"],
      ["Row 1", "Cell", "Cell"],
      ["Row 2", "Cell", "Cell"],
      ["Row 3", "Cell", "Cell"],
    ],
    hasHeader: initial?.hasHeader ?? true,
    onChange: (patch) => onPatch(id, patch),
  }
}

function createEmbedData(
  id: string,
  onPatch: (id: string, patch: Partial<EmbedData>) => void,
  initial?: Partial<EmbedData>,
): EmbedData {
  return {
    url: initial?.url ?? "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    title: initial?.title ?? "Embed",
    onChange: (patch) => onPatch(id, patch),
  }
}

function initialGraph(onPatchNote: (id: string, patch: Partial<StickyData>) => void): StoredGraph {
  const n1: Node<StickyData> = {
    id: "note-1",
    type: "sticky",
    position: { x: 100, y: 100 },
    data: createNoteData("note-1", onPatchNote, {
      text: "### Welcome!\n\nThis is a sticky note node.\n\n- Drag by the top bar\n- Resize from corners\n- Connect notes with edges\n\nTry the toolbar!",
      color: DEFAULT_NOTE_COLORS[0],
    }),
    width: 280,
    height: 220,
    dragHandle: ".sticky-header",
  }
  const n2: Node<StickyData> = {
    id: "note-2",
    type: "sticky",
    position: { x: 480, y: 260 },
    data: createNoteData("note-2", onPatchNote, {
      text: "> Pro tip: Toggle preview with the eye icon.\n\n`inline code` and ```\nblocks\n``` work too.",
      color: DEFAULT_NOTE_COLORS[2],
    }),
    width: 300,
    height: 200,
    dragHandle: ".sticky-header",
  }
  return { nodes: [n1, n2], edges: [] }
}

export default function Page() {
  return (
    <ReactFlowProvider>
      <Canvas />
    </ReactFlowProvider>
  )
}

function Canvas() {
  const { screenToFlowPosition, zoomIn, zoomOut } = useReactFlow()

  const [spacePanning, setSpacePanning] = useState(false)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault()
        setSpacePanning(true)
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault()
        setSpacePanning(false)
      }
    }
    window.addEventListener("keydown", down, { passive: false })
    window.addEventListener("keyup", up, { passive: false })
    return () => {
      window.removeEventListener("keydown", down as any)
      window.removeEventListener("keyup", up as any)
    }
  }, [])

  const onWheelZoom = useCallback(
    (e: React.WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        if (e.deltaY < 0) zoomIn({ duration: 0 })
        else zoomOut({ duration: 0 })
      }
    },
    [zoomIn, zoomOut],
  )

  const onPatchSticky = useCallback((id: string, patch: Partial<StickyData>) => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id !== id || n.type !== "sticky") return n
        return {
          ...n,
          data: {
            ...(n.data as StickyData),
            ...patch,
            onChange: (p: Partial<StickyData>) => onPatchSticky(id, p),
          },
        }
      }),
    )
  }, [])

  const onPatchImage = useCallback((id: string, patch: Partial<ImageData>) => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id !== id || n.type !== "image") return n
        return {
          ...n,
          data: {
            ...(n.data as ImageData),
            ...patch,
            onChange: (p: Partial<ImageData>) => onPatchImage(id, p),
          },
        }
      }),
    )
  }, [])

  const onPatchVideo = useCallback((id: string, patch: Partial<VideoData>) => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id !== id || n.type !== "video") return n
        return {
          ...n,
          data: {
            ...(n.data as VideoData),
            ...patch,
            onChange: (p: Partial<VideoData>) => onPatchVideo(id, p),
          },
        }
      }),
    )
  }, [])

  const onPatchTable = useCallback((id: string, patch: Partial<TableData>) => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id !== id || n.type !== "table") return n
        return {
          ...n,
          data: {
            ...(n.data as TableData),
            ...patch,
            onChange: (p: Partial<TableData>) => onPatchTable(id, p),
          },
        }
      }),
    )
  }, [])

  const onPatchEmbed = useCallback((id: string, patch: Partial<EmbedData>) => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id !== id || n.type !== "embed") return n
        return {
          ...n,
          data: {
            ...(n.data as EmbedData),
            ...patch,
            onChange: (p: Partial<EmbedData>) => onPatchEmbed(id, p),
          },
        }
      }),
    )
  }, [])

  // Load initial graph either from localStorage or fresh
  const stored = useMemo(() => loadFromStorage(), [])
  const initial = useMemo(() => (stored ? stored : initialGraph(onPatchSticky)), [stored, onPatchSticky])

  // Re-attach onChange after restoring from storage (functions are not serializable)
  const reviveNodes = useCallback(
    (nodes: Node<AnyData>[]) =>
      nodes.map((n) => {
        if (n.type === "sticky") {
          return {
            ...n,
            dragHandle: ".sticky-header",
            data: createNoteData(n.id, onPatchSticky, {
              text: (n.data as StickyData)?.text,
              color: (n.data as StickyData)?.color,
            }),
          }
        }
        if (n.type === "image") {
          return {
            ...n,
            dragHandle: ".media-header",
            style: {
              width: (n as any).style?.width ?? n.width ?? 560,
              height: (n as any).style?.height ?? n.height ?? 360,
            },
            width: n.width ?? 560,
            height: n.height ?? 360,
            data: createImageData(n.id, onPatchImage, {
              src: (n.data as ImageData)?.src,
              caption: (n.data as ImageData)?.caption,
              fit: (n.data as ImageData)?.fit,
            }),
          }
        }
        if (n.type === "video") {
          const d = n.data as VideoData
          return {
            ...n,
            dragHandle: ".media-header",
            style: {
              width: (n as any).style?.width ?? n.width ?? 640,
              height: (n as any).style?.height ?? n.height ?? 360,
            },
            width: n.width ?? 640,
            height: n.height ?? 360,
            data: createVideoData(n.id, onPatchVideo, {
              src: d?.src,
              caption: d?.caption,
              autoplay: d?.autoplay,
              loop: d?.loop,
              muted: d?.muted,
              controls: d?.controls,
            }),
          }
        }
        if (n.type === "table") {
          const d = n.data as TableData
          return {
            ...n,
            dragHandle: ".table-header",
            style: {
              width: (n as any).style?.width ?? n.width ?? 640,
              height: (n as any).style?.height ?? n.height ?? 360,
            },
            width: n.width ?? 640,
            height: n.height ?? 360,
            data: createTableData(n.id, onPatchTable, {
              rows: d?.rows,
              hasHeader: d?.hasHeader,
            }),
          }
        }
        if (n.type === "embed") {
          const d = n.data as EmbedData
          return {
            ...n,
            dragHandle: ".embed-header",
            style: {
              width: (n as any).style?.width ?? n.width ?? 960,
              height: (n as any).style?.height ?? n.height ?? 540,
            },
            width: n.width ?? 960,
            height: n.height ?? 540,
            data: createEmbedData(n.id, onPatchEmbed, {
              url: d?.url,
              title: d?.title,
            }),
          }
        }
        // Unknown type fallback
        return n
      }),
    [onPatchSticky, onPatchImage, onPatchVideo, onPatchTable, onPatchEmbed],
  )

  const [nodes, setNodes, onNodesChange] = useNodesState<AnyData>(reviveNodes(initial.nodes))
  const [edges, setEdges, onEdgesChange] = useEdgesState(initial.edges)

  useEffect(() => {
    // persist on every change, stripping function fields
    saveToStorage({
      nodes: nodes.map((n) => {
        if (n.type === "sticky") {
          const d = n.data as StickyData
          return { ...n, data: { text: d.text, color: d.color } as AnyData }
        }
        if (n.type === "image") {
          const d = n.data as ImageData
          return { ...n, data: { src: d.src, caption: d.caption, fit: d.fit } as AnyData }
        }
        if (n.type === "video") {
          const d = n.data as VideoData
          return {
            ...n,
            data: {
              src: d.src,
              caption: d.caption,
              autoplay: d.autoplay,
              loop: d.loop,
              muted: d.muted,
              controls: d.controls,
            } as AnyData,
          }
        }
        if (n.type === "table") {
          const d = n.data as TableData
          return { ...n, data: { rows: d.rows, hasHeader: d.hasHeader } as AnyData }
        }
        if (n.type === "embed") {
          const d = n.data as EmbedData
          return { ...n, data: { url: d.url, title: d.title } as AnyData }
        }
        return n
      }),
      edges,
    })
  }, [nodes, edges])

  const nodeTypes = useMemo(
    () => ({ sticky: StickyNoteNode, image: ImageNode, video: VideoNode, table: TableNode, embed: EmbedNode }),
    [],
  )

  const onConnect = useCallback(
    (params: Edge | Connection) => setEdges((eds) => addEdge({ ...params, animated: true }, eds)),
    [setEdges],
  )

  // Helpers to add nodes (with optional explicit position for drops)
  const addSticky = useCallback(() => {
    const id = `note-${crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)}`
    const pos = { x: 160 + Math.random() * 360, y: 120 + Math.random() * 200 }
    const color = DEFAULT_NOTE_COLORS[Math.floor(Math.random() * DEFAULT_NOTE_COLORS.length)]
    const newNode: Node<StickyData> = {
      id,
      type: "sticky",
      position: pos,
      data: createNoteData(id, onPatchSticky, {
        text: "New note\n\n- Click pencil to edit\n- Use toolbar or markdown",
        color,
      }),
      style: { width: 260, height: 180 },
      width: 260,
      height: 180,
      dragHandle: ".sticky-header",
    }
    setNodes((nds) => nds.concat(newNode as unknown as Node<AnyData>))
  }, [onPatchSticky, setNodes])

  const imageFileInputRef = useRef<HTMLInputElement>(null)
  const videoFileInputRef = useRef<HTMLInputElement>(null)

  const addImageAt = useCallback(
    (url: string, pos: { x: number; y: number }) => {
      const id = `img-${crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)}`
      const newNode: Node<ImageData> = {
        id,
        type: "image",
        position: pos,
        data: createImageData(id, onPatchImage, { src: url, caption: "Image" }),
        // Ensure React Flow respects initial size
        style: { width: 560, height: 360 },
        width: 560,
        height: 360,
        dragHandle: ".media-header",
      }
      setNodes((nds) => nds.concat(newNode as unknown as Node<AnyData>))
    },
    [onPatchImage, setNodes],
  )

  const addImageFromURL = useCallback(
    (url: string) => {
      const pos = { x: 200 + Math.random() * 320, y: 120 + Math.random() * 220 }
      addImageAt(url, pos)
    },
    [addImageAt],
  )

  const addVideoAt = useCallback(
    (url: string, pos: { x: number; y: number }) => {
      const id = `vid-${crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)}`
      const newNode = {
        id,
        type: "video",
        position: pos,
        data: createVideoData(id, onPatchVideo, { src: url, caption: "Video" }),
        style: { width: 640, height: 360 },
        width: 640,
        height: 360,
        dragHandle: ".media-header",
      }
      setNodes((nds) => nds.concat(newNode as unknown as Node<AnyData>))
    },
    [onPatchVideo, setNodes],
  )
  const addVideoFromURL = useCallback(
    (url: string) => {
      const pos = { x: 220 + Math.random() * 300, y: 140 + Math.random() * 220 }
      addVideoAt(url, pos)
    },
    [addVideoAt],
  )

  const addTable = useCallback(() => {
    const id = `tbl-${crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)}`
    const pos = { x: 180 + Math.random() * 320, y: 160 + Math.random() * 220 }
    const newNode: Node<TableData> = {
      id,
      type: "table",
      position: pos,
      data: createTableData(id, onPatchTable),
      style: { width: 640, height: 360 },
      width: 640,
      height: 360,
      dragHandle: ".table-header",
    }
    setNodes((nds) => nds.concat(newNode as unknown as Node<AnyData>))
  }, [onPatchTable, setNodes])

  const addEmbedAt = useCallback(
    (url: string, pos: { x: number; y: number }) => {
      const id = `emb-${crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)}`
      const newNode = {
        id,
        type: "embed",
        position: pos,
        data: createEmbedData(id, onPatchEmbed, { url, title: "Embed" }),
        // Larger default for embeds (16:9)
        style: { width: 960, height: 540 },
        width: 960,
        height: 540,
        dragHandle: ".embed-header",
      }
      setNodes((nds) => nds.concat(newNode as unknown as Node<AnyData>))
    },
    [onPatchEmbed, setNodes],
  )

  const addEmbed = useCallback(() => {
    const url = window.prompt("Paste an embed URL (YouTube, Figma, etc.)") || ""
    const pos = { x: 240 + Math.random() * 280, y: 180 + Math.random() * 220 }
    addEmbedAt(url, pos)
  }, [addEmbedAt])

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

  async function downscaleImageFile(file: File, maxDim = 1600): Promise<string> {
    const src = await readFileAsDataURL(file)
    const img = new Image()
    img.crossOrigin = "anonymous"
    const dataURL: string = await new Promise((resolve) => {
      img.onload = () => {
        const { width, height } = img
        const ratio = Math.min(1, maxDim / Math.max(width, height))
        const w = Math.round(width * ratio)
        const h = Math.round(height * ratio)
        const canvas = document.createElement("canvas")
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext("2d")
        if (!ctx) {
          resolve(src)
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL("image/jpeg", 0.9))
      }
      img.onerror = () => resolve(src)
      img.src = src
    })
    return dataURL
  }

  const handlePickImageFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      const dataURL = await downscaleImageFile(file, 1600)
      addImageFromURL(dataURL)
      e.target.value = ""
    },
    [addImageFromURL],
  )

  const handlePickVideoFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      const dataURL = await readFileAsDataURL(file)
      addVideoFromURL(dataURL)
      e.target.value = ""
    },
    [addVideoFromURL],
  )

  // Drag & Drop: allow dropping URLs and files directly on the canvas
  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy"
  }, [])

  function isDataUrl(text: string) {
    return /^data:([a-z]+\/[a-z0-9.+-]+);base64,/i.test(text.trim())
  }

  function fileKindFromName(name: string): "image" | "video" | null {
    const lower = name.toLowerCase()
    if (/\.(png|jpe?g|gif|webp|svg|bmp|avif|heic|heif)$/.test(lower)) return "image"
    if (/\.(mp4|webm|ogg|ogv|mov|m4v|mkv)$/.test(lower)) return "video"
    return null
  }

  function classifyFileByTypeOrName(file: File): "image" | "video" | null {
    if (file.type?.startsWith("image/")) return "image"
    if (file.type?.startsWith("video/")) return "video"
    return fileKindFromName(file.name)
  }

  function extractImageUrlFromHTML(html: string): string | null {
    try {
      const parser = new DOMParser()
      const doc = parser.parseFromString(html, "text/html")
      // Prefer explicit &lt;img src="..."&gt;
      const img = doc.querySelector("img[src]")
      if (img) {
        const src = img.getAttribute("src") || ""
        if (src) return src
      }
      // Fallback: OpenGraph image
      const og = doc.querySelector('meta[property="og:image"][content]')
      if (og) {
        const content = og.getAttribute("content") || ""
        if (content) return content
      }
      return null
    } catch {
      return null
    }
  }

  function isProbablyUrl(text: string) {
    const t = (text || "").trim()
    if (!t) return false
    if (isDataUrl(t)) return true
    try {
      const u = new URL(t)
      return !!u.protocol && !!u.hostname
    } catch {
      return false
    }
  }

  async function readUrlFromDataTransfer(dt: DataTransfer): Promise<string | null> {
    const direct = dt.getData("text/uri-list") || dt.getData("text/plain")
    if (direct && isProbablyUrl(direct)) return direct.trim()

    // Some drag sources provide HTML with an &lt;img&gt; or link
    const html = dt.getData("text/html")
    if (html) {
      const imgUrl = extractImageUrlFromHTML(html)
      if (imgUrl && isProbablyUrl(imgUrl)) return imgUrl
    }

    // Fallback to DataTransferItem.getAsString for string items
    if (dt.items && dt.items.length) {
      for (const item of Array.from(dt.items)) {
        if (item.kind === "string") {
          const type = item.type
          if (type === "text/uri-list" || type === "text/plain" || type === "text/html") {
            const text: string = await new Promise((resolve) => item.getAsString((s) => resolve(s || "")))
            if (type === "text/html") {
              const imgUrl = extractImageUrlFromHTML(text)
              if (imgUrl && isProbablyUrl(imgUrl)) return imgUrl
            }
            if (isProbablyUrl(text)) return text.trim()
          }
        }
      }
      return null
    }
  }

  const onDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault()
      const point = screenToFlowPosition({ x: e.clientX, y: e.clientY })

      const dt = e.dataTransfer
      if (!dt) return

      let handled = false

      // 1) Handle files (including those with missing MIME types)
      const files = Array.from(dt.files || [])
      if (files.length > 0) {
        let index = 0
        for (const file of files) {
          const kind = classifyFileByTypeOrName(file)
          const offset = { x: point.x + index * 24, y: point.y + index * 24 }
          if (kind === "image") {
            const dataURL = await downscaleImageFile(file, 1600)
            addImageAt(dataURL, offset)
            handled = true
            index++
          } else if (kind === "video") {
            const dataURL = await readFileAsDataURL(file)
            addVideoAt(dataURL, offset)
            handled = true
            index++
          }
        }
        if (handled) return
        // If none of the files were recognized, continue to attempt URL extraction below
      }

      // 2) Try to read a URL from the drag data (supports data: URLs too)
      const url = await readUrlFromDataTransfer(dt)
      if (url) {
        if (isDataUrl(url)) {
          if (url.startsWith("data:image/")) {
            addImageAt(url, point)
          } else if (url.startsWith("data:video/")) {
            addVideoAt(url, point)
          } else {
            addEmbedAt(url, point)
          }
          return
        }

        const kind = classifyUrl(url)
        if (kind === "image") addImageAt(url, point)
        else if (kind === "video") addVideoAt(url, point)
        else addEmbedAt(url, point)
      }
    },
    [screenToFlowPosition, addImageAt, addVideoAt, addEmbedAt],
  )

  function classifyUrl(url: string): "image" | "video" | null {
    if (/\.(png|jpe?g|gif|webp|svg|bmp|avif|heic|heif)$/.test(url.toLowerCase())) return "image"
    if (/\.(mp4|webm|ogg|ogv|mov|m4v|mkv)$/.test(url.toLowerCase())) return "video"
    return null
  }

  return (
    <main className="h-screen w-full flex flex-col">
      <ResizeObserverErrorSuppressor />
      <header className="h-14 border-b flex items-center gap-3 px-4">
        <Button onClick={addSticky} size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          Add note
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" size="sm" className="gap-2">
              <ImageIcon className="h-4 w-4" />
              Add image
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-44">
            <DropdownMenuLabel>Image source</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => imageFileInputRef.current?.click()} className="gap-2">
              <UploadCloud className="h-4 w-4" />
              Upload file
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                const url = window.prompt("Paste image URL")
                if (url) addImageFromURL(url)
              }}
              className="gap-2"
            >
              <LinkIcon className="h-4 w-4" />
              From URL
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" size="sm" className="gap-2">
              <VideoIcon className="h-4 w-4" />
              Add video
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-44">
            <DropdownMenuLabel>Video source</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => videoFileInputRef.current?.click()} className="gap-2">
              <UploadCloud className="h-4 w-4" />
              Upload file
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                const url = window.prompt("Paste video URL (mp4, webm, etc.)")
                if (url) addVideoFromURL(url)
              }}
              className="gap-2"
            >
              <LinkIcon className="h-4 w-4" />
              From URL
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button variant="secondary" size="sm" className="gap-2" onClick={addTable}>
          <Table className="h-4 w-4" />
          Add table
        </Button>

        <Button
          variant="secondary"
          size="sm"
          className="gap-2"
          onClick={addEmbed}
          title="Add an embedded URL (YouTube, Figma, etc.)"
        >
          <Globe className="h-4 w-4" />
          Add embed
        </Button>

        <input ref={imageFileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePickImageFile} />
        <input ref={videoFileInputRef} type="file" accept="video/*" className="hidden" onChange={handlePickVideoFile} />

        <Separator orientation="vertical" className="h-6" />
        <p className="text-sm text-muted-foreground">
          Drag on empty space to select · Hold Space to pan · Pinch to zoom · Cmd/Ctrl + scroll to zoom
        </p>
      </header>
      <div className="flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
          snapToGrid
          snapGrid={[12, 12]}
          proOptions={{ hideAttribution: true }}
          onDragOver={onDragOver}
          onDrop={onDrop}
          panOnScroll
          panOnScrollMode="free"
          zoomOnPinch
          zoomOnScroll={false}
          zoomOnDoubleClick={false}
          panOnDrag={spacePanning}
          selectionOnDrag={!spacePanning}
          selectionMode="partial"
          className={spacePanning ? "cursor-grab active:cursor-grabbing" : undefined}
          onWheel={onWheelZoom}
        >
          <Controls />
          <MiniMap pannable zoomable />
          <Background variant="dots" gap={16} size={1} />
        </ReactFlow>
      </div>
    </main>
  )
}
