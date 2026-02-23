import React from 'react'
import { useState, useEffect, useCallback, useRef } from 'react'
import { getGraphData, clearGraph } from '../utils/api.js'

const NODE_COLORS = {
  Person: '#ff7b00',
  Organization: '#0088ff',
  Concept: '#8b5cf6',
  Topic: '#00ff88',
  Entity: '#00d4ff',
}

const NODE_RADIUS = 30

export default function GraphView({ refresh }) {
  const [graphData, setGraphData] = useState({ nodes: [], edges: [] })
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 })
  const [dragging, setDragging] = useState(null)
  const [positions, setPositions] = useState({})
  const svgRef = useRef()
  const isPanning = useRef(false)
  const lastPan = useRef(null)

  const loadGraph = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getGraphData()
      const data = res.data || { nodes: [], edges: [] }
      setGraphData(data)
      setStats(res.stats)

      // Compute initial positions (force-directed-ish layout)
      const newPositions = {}
      const n = data.nodes.length
      data.nodes.forEach((node, i) => {
        const angle = (i / n) * 2 * Math.PI
        const r = Math.min(200, 60 + n * 10)
        newPositions[node.id] = {
          x: 400 + r * Math.cos(angle),
          y: 300 + r * Math.sin(angle)
        }
      })
      setPositions(newPositions)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadGraph() }, [loadGraph, refresh])

  const handleWheel = (e) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? 0.9 : 1.1
    setTransform(t => ({ ...t, scale: Math.min(3, Math.max(0.2, t.scale * delta)) }))
  }

  const handleMouseDown = (e) => {
    if (e.target === svgRef.current || e.target.tagName === 'rect') {
      isPanning.current = true
      lastPan.current = { x: e.clientX, y: e.clientY }
    }
  }

  const handleMouseMove = (e) => {
    if (isPanning.current && lastPan.current) {
      const dx = e.clientX - lastPan.current.x
      const dy = e.clientY - lastPan.current.y
      setTransform(t => ({ ...t, x: t.x + dx, y: t.y + dy }))
      lastPan.current = { x: e.clientX, y: e.clientY }
    }
    if (dragging) {
      const svg = svgRef.current
      const rect = svg.getBoundingClientRect()
      const x = (e.clientX - rect.left - transform.x) / transform.scale
      const y = (e.clientY - rect.top - transform.y) / transform.scale
      setPositions(prev => ({ ...prev, [dragging]: { x, y } }))
    }
  }

  const handleMouseUp = () => {
    isPanning.current = false
    lastPan.current = null
    setDragging(null)
  }

  const handleClear = async () => {
    if (!confirm('Clear entire knowledge graph?')) return
    await clearGraph()
    setGraphData({ nodes: [], edges: [] })
    setStats(null)
    setPositions({})
  }

  const { nodes, edges } = graphData

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Toolbar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 20px',
        background: 'var(--bg-deep)',
        borderBottom: '1px solid var(--border)',
        flexShrink: 0
      }}>
        <div style={{
          fontFamily: 'var(--font-display)',
          fontSize: 11,
          fontWeight: 700,
          color: 'var(--text-muted)',
          letterSpacing: '0.15em'
        }}>KNOWLEDGE GRAPH</div>

        {stats && (
          <div style={{ display: 'flex', gap: 16, marginLeft: 16 }}>
            {[
              { label: 'NODES', value: stats.nodes, color: 'var(--accent-cyan)' },
              { label: 'EDGES', value: stats.relationships, color: 'var(--accent-purple)' },
            ].map(s => (
              <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 16, fontWeight: 700, color: s.color, fontFamily: 'var(--font-display)' }}>{s.value}</span>
                <span style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.1em' }}>{s.label}</span>
              </div>
            ))}
          </div>
        )}

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          {/* Legend */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginRight: 12 }}>
            {Object.entries(NODE_COLORS).map(([type, color]) => (
              <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{type}</span>
              </div>
            ))}
          </div>

          <button onClick={loadGraph} style={{
            padding: '6px 14px', background: 'var(--bg-elevated)',
            border: '1px solid var(--border)', borderRadius: 6,
            color: 'var(--text-secondary)', fontSize: 11,
            cursor: 'pointer', fontFamily: 'var(--font-mono)'
          }}>↻ REFRESH</button>

          <button onClick={handleClear} style={{
            padding: '6px 14px', background: 'transparent',
            border: '1px solid #ff4444', borderRadius: 6,
            color: '#ff6b6b', fontSize: 11,
            cursor: 'pointer', fontFamily: 'var(--font-mono)'
          }}>⊗ CLEAR</button>
        </div>
      </div>

      {/* Graph Canvas */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', background: 'var(--bg-void)' }}>
        {/* Grid bg */}
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(30,58,95,0.4)" strokeWidth="0.5"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>

        {loading && (
          <div style={{
            position: 'absolute', inset: 0, display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            background: 'rgba(2,4,8,0.8)', zIndex: 10
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: 48, height: 48, margin: '0 auto 16px',
                border: '2px solid var(--border)',
                borderTop: '2px solid var(--accent-cyan)',
                borderRadius: '50%',
                animation: 'spin-slow 1s linear infinite'
              }} />
              <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>Loading Graph...</div>
            </div>
          </div>
        )}

        {!loading && nodes.length === 0 && (
          <div style={{
            position: 'absolute', inset: 0, display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            flexDirection: 'column', gap: 16
          }}>
            <div style={{ fontSize: 64, opacity: 0.2 }}>⬡</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>No graph data yet</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>Upload documents to build your knowledge graph</div>
          </div>
        )}

        <svg
          ref={svgRef}
          style={{ width: '100%', height: '100%', cursor: isPanning.current ? 'grabbing' : 'grab' }}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <defs>
            <marker id="arrow" markerWidth="8" markerHeight="8" refX="8" refY="3" orient="auto">
              <path d="M0,0 L0,6 L8,3 z" fill="rgba(42,80,128,0.8)" />
            </marker>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
              <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>

          <g transform={`translate(${transform.x},${transform.y}) scale(${transform.scale})`}>
            {/* Edges */}
            {edges.map(edge => {
              const src = positions[edge.source]
              const tgt = positions[edge.target]
              if (!src || !tgt) return null
              const dx = tgt.x - src.x
              const dy = tgt.y - src.y
              const len = Math.sqrt(dx*dx + dy*dy)
              if (len === 0) return null
              const mx = (src.x + tgt.x) / 2
              const my = (src.y + tgt.y) / 2
              return (
                <g key={edge.id}>
                  <line
                    x1={src.x} y1={src.y} x2={tgt.x} y2={tgt.y}
                    stroke="rgba(42,80,128,0.6)"
                    strokeWidth={1.5}
                    markerEnd="url(#arrow)"
                  />
                  <text x={mx} y={my} fill="var(--text-muted)" fontSize={9}
                    textAnchor="middle" dominantBaseline="middle"
                    style={{ pointerEvents: 'none', fontFamily: 'var(--font-mono)' }}
                  >
                    {edge.type}
                  </text>
                </g>
              )
            })}

            {/* Nodes */}
            {nodes.map(node => {
              const pos = positions[node.id]
              if (!pos) return null
              const color = NODE_COLORS[node.type] || NODE_COLORS.Entity
              const isSelected = selected?.id === node.id
              return (
                <g key={node.id}
                  transform={`translate(${pos.x},${pos.y})`}
                  style={{ cursor: 'pointer' }}
                  onMouseDown={e => { e.stopPropagation(); setDragging(node.id) }}
                  onClick={() => setSelected(isSelected ? null : node)}
                >
                  {/* Glow ring */}
                  {isSelected && (
                    <circle r={NODE_RADIUS + 8} fill="none"
                      stroke={color} strokeWidth={1.5} opacity={0.4}
                      filter="url(#glow)"
                    />
                  )}
                  {/* Node circle */}
                  <circle
                    r={NODE_RADIUS}
                    fill={`${color}22`}
                    stroke={color}
                    strokeWidth={isSelected ? 2.5 : 1.5}
                    filter={isSelected ? "url(#glow)" : undefined}
                  />
                  {/* Label */}
                  <text
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={color}
                    fontSize={10}
                    fontWeight={700}
                    style={{ pointerEvents: 'none', fontFamily: 'var(--font-mono)' }}
                  >
                    {node.name.length > 10 ? node.name.slice(0, 9) + '…' : node.name}
                  </text>
                  {/* Type badge */}
                  <text
                    y={NODE_RADIUS + 12}
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize={8}
                    style={{ pointerEvents: 'none', fontFamily: 'var(--font-mono)' }}
                  >
                    {node.type}
                  </text>
                </g>
              )
            })}
          </g>
        </svg>

        {/* Selected Node Panel */}
        {selected && (
          <div style={{
            position: 'absolute', top: 16, right: 16,
            width: 240,
            background: 'var(--bg-surface)',
            border: `1px solid ${NODE_COLORS[selected.type] || 'var(--border)'}`,
            borderRadius: 12,
            padding: 16,
            boxShadow: `0 0 24px ${NODE_COLORS[selected.type] || 'var(--border)'}33`
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <div style={{
                fontFamily: 'var(--font-display)', fontWeight: 700,
                color: NODE_COLORS[selected.type] || 'var(--accent-cyan)', fontSize: 14
              }}>{selected.name}</div>
              <button onClick={() => setSelected(null)} style={{
                background: 'none', border: 'none',
                color: 'var(--text-muted)', cursor: 'pointer', fontSize: 14
              }}>×</button>
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 8 }}>
              TYPE: {selected.type}
            </div>
            {selected.properties?.description && (
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {selected.properties.description}
              </div>
            )}
          </div>
        )}

        {/* Zoom controls */}
        <div style={{
          position: 'absolute', bottom: 16, right: 16,
          display: 'flex', gap: 4
        }}>
          {[
            { label: '+', action: () => setTransform(t => ({ ...t, scale: Math.min(3, t.scale * 1.2) })) },
            { label: '−', action: () => setTransform(t => ({ ...t, scale: Math.max(0.2, t.scale * 0.8) })) },
            { label: '⊡', action: () => setTransform({ x: 0, y: 0, scale: 1 }) },
          ].map(btn => (
            <button key={btn.label} onClick={btn.action} style={{
              width: 32, height: 32,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              fontSize: 16,
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>{btn.label}</button>
          ))}
        </div>
      </div>
    </div>
  )
}