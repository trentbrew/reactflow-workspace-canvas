"use client"
import { useMemo } from "react"
import { type NodeProps, NodeResizer, NodeToolbar, Handle, Position } from "reactflow"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { GripVertical, Plus, Minus, Heading } from "lucide-react"

export type TableData = {
  rows: string[][]
  hasHeader: boolean
  onChange?: (patch: Partial<TableData>) => void
}

type Props = NodeProps<TableData>

export default function TableNode({ data, selected }: Props) {
  const set = (patch: Partial<TableData>) => data.onChange?.(patch)

  const cols = useMemo(() => data.rows[0]?.length ?? 3, [data.rows])

  const addRow = () => {
    const next = data.rows.concat([Array.from({ length: cols }).map(() => "")])
    set({ rows: next })
  }
  const removeRow = () => {
    if (data.rows.length <= 1) return
    const next = data.rows.slice(0, -1)
    set({ rows: next })
  }
  const addCol = () => {
    const next = data.rows.map((r) => r.concat([""]))
    set({ rows: next })
  }
  const removeCol = () => {
    if (cols <= 1) return
    const next = data.rows.map((r) => r.slice(0, -1))
    set({ rows: next })
  }
  const toggleHeader = () => set({ hasHeader: !data.hasHeader })

  const onCellChange = (r: number, c: number, v: string) => {
    const next = data.rows.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? v : cell)) : row))
    set({ rows: next })
  }

  return (
    <div
      className={cn("h-full w-full rounded-lg shadow-md border overflow-hidden flex flex-col bg-white")}
      style={{
        contain: "layout paint size",
        contentVisibility: "auto",
        containIntrinsicSize: "640px 360px",
      }}
    >
      <NodeResizer
        isVisible={selected}
        color="#111827"
        minWidth={480}
        minHeight={240}
        handleStyle={{ width: 16, height: 16, borderRadius: 6, borderWidth: 2, background: "#ffffff" }}
        lineStyle={{ strokeWidth: 2 }}
      />
      <NodeToolbar isVisible={selected} position="top">
        <div className="flex items-center gap-1 bg-white/90 backdrop-blur rounded-md p-1 border">
          <Button variant="ghost" size="icon" onClick={addRow} title="Add row" aria-label="Add row">
            <Plus className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={removeRow} title="Remove last row" aria-label="Remove last row">
            <Minus className="h-4 w-4" />
          </Button>
          <div className="w-px h-6 bg-border mx-1" />
          <Button variant="ghost" size="icon" onClick={addCol} title="Add column" aria-label="Add column">
            <Plus className="h-4 w-4 rotate-90" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={removeCol}
            title="Remove last column"
            aria-label="Remove last column"
          >
            <Minus className="h-4 w-4 rotate-90" />
          </Button>
          <div className="w-px h-6 bg-border mx-1" />
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleHeader}
            title={data.hasHeader ? "Disable header row" : "Enable header row"}
            aria-label="Toggle header row"
          >
            <Heading className="h-4 w-4" />
          </Button>
        </div>
      </NodeToolbar>

      <div className="table-header cursor-grab active:cursor-grabbing select-none h-8 px-2 flex items-center gap-2 border-b/50 border-b bg-neutral-50">
        <GripVertical className="h-4 w-4 opacity-70" />
        <span className="text-xs font-medium">Table</span>
      </div>

      <div className="flex-1 overflow-auto p-2 bg-white">
        <table className="w-full border-collapse text-sm">
          <tbody>
            {data.rows.map((row, ri) => {
              const isHeader = data.hasHeader && ri === 0
              return (
                <tr key={`r-${ri}`} className={cn(ri % 2 === 1 ? "bg-neutral-50/50" : undefined)}>
                  {row.map((cell, ci) => (
                    <td key={`c-${ci}`} className={cn("border p-1 align-top")}>
                      {isHeader ? (
                        <input
                          className="w-full font-semibold outline-none bg-transparent px-1 py-1"
                          value={cell}
                          onChange={(e) => onCellChange(ri, ci, e.target.value)}
                          aria-label={`Header ${ci + 1}`}
                        />
                      ) : (
                        <input
                          className="w-full outline-none bg-transparent px-1 py-1"
                          value={cell}
                          onChange={(e) => onCellChange(ri, ci, e.target.value)}
                          aria-label={`Row ${ri + 1} column ${ci + 1}`}
                        />
                      )}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Connection handles */}
      <Handle type="source" position={Position.Right} style={{ background: "rgba(0,0,0,0.5)" }} />
      <Handle type="target" position={Position.Left} style={{ background: "rgba(0,0,0,0.5)" }} />
      <Handle type="source" position={Position.Bottom} style={{ background: "rgba(0,0,0,0.5)" }} />
      <Handle type="target" position={Position.Top} style={{ background: "rgba(0,0,0,0.5)" }} />
    </div>
  )
}
