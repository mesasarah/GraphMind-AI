import React, { useState, useRef, useEffect } from 'react'
import { queryGraph } from '../utils/api.js'

const EXAMPLE_QUERIES = [
  'What entities are in the knowledge graph?',
  'Show me all relationships between concepts',
  'Who works for which organizations?',
  'What topics are mentioned most?',
]

const CONVERSATION_ID = `session-${Date.now()}`

function Message({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div style={{
      display: 'flex', flexDirection: isUser ? 'row-reverse' : 'row',
      gap: 12, marginBottom: 20,
    }}>
      <div style={{
        width: 32, height: 32, borderRadius: isUser ? 8 : 10, flexShrink: 0,
        background: isUser
          ? 'linear-gradient(135deg, #8b5cf6, #0088ff)'
          : 'linear-gradient(135deg, var(--accent-cyan), var(--accent-blue))',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
      }}>
        {isUser ? '◎' : '⬡'}
      </div>
      <div style={{ maxWidth: '75%' }}>
        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4, textAlign: isUser ? 'right' : 'left' }}>
          {isUser ? 'YOU' : 'GRAPHMIND AI'}
        </div>
        <div style={{
          padding: '12px 16px',
          background: isUser ? 'var(--bg-elevated)' : 'var(--bg-surface)',
          border: `1px solid ${isUser ? 'var(--accent-purple)' : 'var(--border)'}`,
          borderRadius: isUser ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
          color: 'var(--text-primary)', fontSize: 13, lineHeight: 1.7,
        }}>
          {msg.content}
        </div>
        {msg.cypher && (
          <details style={{ marginTop: 8 }}>
            <summary style={{ cursor: 'pointer', fontSize: 11, color: 'var(--text-muted)' }}>
              ◈ View Cypher Query
            </summary>
            <div style={{
              padding: '8px 12px', marginTop: 6,
              background: 'var(--bg-void)', border: '1px solid var(--border)',
              borderRadius: 8, fontFamily: 'var(--font-mono)',
              fontSize: 11, color: 'var(--accent-cyan)', whiteSpace: 'pre-wrap',
            }}>
              {msg.cypher}
            </div>
          </details>
        )}
        {msg.confidence !== undefined && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>CONFIDENCE</span>
            <div style={{ width: 80, height: 3, background: 'var(--bg-elevated)', borderRadius: 2 }}>
              <div style={{
                width: `${msg.confidence * 100}%`, height: '100%', borderRadius: 2,
                background: msg.confidence > 0.7 ? 'var(--accent-green)' : 'var(--accent-orange)',
              }} />
            </div>
            <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>{Math.round(msg.confidence * 100)}%</span>
          </div>
        )}
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
      <div style={{
        width: 32, height: 32, borderRadius: 10,
        background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-blue))',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
      }}>⬡</div>
      <div style={{
        padding: '14px 18px', background: 'var(--bg-surface)',
        border: '1px solid var(--border)', borderRadius: '4px 16px 16px 16px',
        display: 'flex', gap: 6, alignItems: 'center',
      }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 7, height: 7, borderRadius: '50%',
            background: 'var(--accent-cyan)',
            animation: `pulse-glow 1.2s ease infinite`,
            animationDelay: `${i * 0.2}s`,
          }} />
        ))}
      </div>
    </div>
  )
}

export default function ChatPanel() {
  const [messages, setMessages] = useState([{
    role: 'assistant',
    content: 'Welcome to GraphMind AI! Upload documents or paste text in the sidebar to build your knowledge graph, then ask me anything about the data.',
  }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (text) => {
    const q = text || input
    if (!q.trim() || loading) return
    setMessages(prev => [...prev, { role: 'user', content: q }])
    setInput('')
    setLoading(true)
    try {
      const result = await queryGraph(q, CONVERSATION_ID)
      const explanation = result.data?.explanation || 'No response generated.'
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: explanation.replace(/\[Confidence:.*?\]/g, '').trim(),
        cypher: result.data?.cypher,
        confidence: result.data?.confidence,
      }])
    } catch (e) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Error: ${e.message}. Make sure the backend is running on port 8000.`,
      }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-void)' }}>
      <div style={{ flex: 1, overflow: 'auto', padding: '20px 24px' }}>
        {messages.map((msg, i) => <Message key={i} msg={msg} />)}
        {loading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {messages.length <= 1 && (
        <div style={{ padding: '0 24px 12px', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {EXAMPLE_QUERIES.map((q, i) => (
            <button key={i} onClick={() => sendMessage(q)} style={{
              padding: '6px 12px', background: 'var(--bg-surface)',
              border: '1px solid var(--border)', borderRadius: 20,
              color: 'var(--text-secondary)', fontSize: 11,
              cursor: 'pointer', fontFamily: 'var(--font-mono)',
            }}>{q}</button>
          ))}
        </div>
      )}

      <div style={{ padding: '12px 24px 16px', borderTop: '1px solid var(--border)', background: 'var(--bg-deep)' }}>
        <div style={{
          display: 'flex', gap: 10, background: 'var(--bg-surface)',
          border: '1px solid var(--border)', borderRadius: 14, padding: '8px 12px',
        }}>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
            placeholder="Ask anything about your knowledge graph..."
            rows={1}
            style={{
              flex: 1, background: 'transparent', border: 'none', outline: 'none',
              color: 'var(--text-primary)', fontFamily: 'var(--font-mono)',
              fontSize: 13, resize: 'none', lineHeight: 1.5,
            }}
          />
          <button onClick={() => sendMessage()} disabled={loading || !input.trim()} style={{
            width: 36, height: 36, borderRadius: 10, border: 'none',
            background: input.trim() && !loading
              ? 'linear-gradient(135deg, var(--accent-cyan), var(--accent-blue))'
              : 'var(--bg-elevated)',
            cursor: input.trim() && !loading ? 'pointer' : 'not-allowed',
            color: 'white', fontSize: 16, flexShrink: 0,
          }}>
            {loading ? '◌' : '▶'}
          </button>
        </div>
        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 6, textAlign: 'center' }}>
          Enter to send · Shift+Enter for new line · Powered by Llama3 + Neo4j
        </div>
      </div>
    </div>
  )
}