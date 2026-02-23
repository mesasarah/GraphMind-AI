import React from 'react'
export default function StatusBar({ health }) {
  const neo4j = health?.neo4j === 'connected'
  const online = health?.status === 'healthy'

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      padding: '4px 20px',
      background: 'var(--bg-void)',
      borderTop: '1px solid var(--border)',
      flexShrink: 0,
      height: 28,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{
          width: 6, height: 6, borderRadius: '50%',
          background: neo4j ? 'var(--accent-green)' : '#ff4444',
          boxShadow: `0 0 6px ${neo4j ? 'var(--accent-green)' : '#ff4444'}`
        }} />
        <span style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.08em' }}>
          NEO4J {neo4j ? 'CONNECTED' : 'DISCONNECTED'}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{
          width: 6, height: 6, borderRadius: '50%',
          background: 'var(--accent-orange)',
          boxShadow: '0 0 6px var(--accent-orange)'
        }} />
        <span style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.08em' }}>
          LLAMA3 via OLLAMA
        </span>
      </div>

      <div style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-muted)' }}>
        GraphMind AI v1.0 · Knowledge Graph Intelligence
      </div>
    </div>
  )
}