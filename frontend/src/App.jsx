import React, { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar.jsx'
import ChatPanel from './components/ChatPanel.jsx'
import GraphView from './components/GraphView.jsx'
import StatusBar from './components/StatusBar.jsx'
import { getHealth } from './utils/api.js'

export default function App() {
  const [activeTab, setActiveTab] = useState('chat')
  const [health, setHealth] = useState(null)
  const [graphRefresh, setGraphRefresh] = useState(0)

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const h = await getHealth()
        setHealth(h)
      } catch {
        setHealth({ status: 'offline' })
      }
    }
    checkHealth()
    const interval = setInterval(checkHealth, 30000)
    return () => clearInterval(interval)
  }, [])

  const onGraphUpdated = () => {
    setGraphRefresh(r => r + 1)
    setActiveTab('graph')
  }

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      height: '100vh', background: 'var(--bg-void)', overflow: 'hidden'
    }}>
      <header style={{
        display: 'flex', alignItems: 'center', padding: '0 20px',
        height: '52px', background: 'var(--bg-deep)',
        borderBottom: '1px solid var(--border)', flexShrink: 0, zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 32, height: 32,
            background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-blue))',
            borderRadius: 8, display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: 16, boxShadow: 'var(--glow-cyan)'
          }}>⬡</div>
          <div>
            <div style={{
              fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 800,
              color: 'var(--accent-cyan)', letterSpacing: '-0.5px', lineHeight: 1,
            }}>GraphMind AI</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.1em' }}>
              KNOWLEDGE GRAPH INTELLIGENCE
            </div>
          </div>
        </div>

        <div style={{ marginLeft: 40, display: 'flex', gap: 4 }}>
          {['chat', 'graph'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{
              padding: '6px 18px',
              background: activeTab === tab ? 'var(--bg-elevated)' : 'transparent',
              border: `1px solid ${activeTab === tab ? 'var(--accent-cyan)' : 'transparent'}`,
              borderRadius: 6,
              color: activeTab === tab ? 'var(--accent-cyan)' : 'var(--text-muted)',
              fontFamily: 'var(--font-mono)', fontSize: 12, cursor: 'pointer',
              textTransform: 'uppercase', letterSpacing: '0.08em', transition: 'all 0.2s',
            }}>
              {tab === 'chat' ? '◉ Chat' : '◈ Graph'}
            </button>
          ))}
        </div>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 8, height: 8, borderRadius: '50%',
            background: health?.status === 'healthy' ? 'var(--accent-green)' : '#ff4444',
          }} />
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {health?.neo4j === 'connected' ? 'Neo4j Connected' : 'Demo Mode'}
          </span>
        </div>
      </header>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Sidebar onGraphUpdated={onGraphUpdated} />
        <main style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
          {activeTab === 'chat' ? (
            <ChatPanel />
          ) : (
            <GraphView refresh={graphRefresh} />
          )}
        </main>
      </div>

      <StatusBar health={health} />
    </div>
  )
}