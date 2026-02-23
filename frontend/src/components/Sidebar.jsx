import React from 'react'
import { useState, useRef } from 'react'
import { uploadDocument, buildGraph } from '../utils/api.js'

export default function Sidebar({ onGraphUpdated }) {
  const [isDragging, setIsDragging] = useState(false)
  const [uploads, setUploads] = useState([])
  const [textInput, setTextInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState('')
  const fileRef = useRef()

  const handleFiles = async (files) => {
    for (const file of files) {
      setLoading(true)
      setStatus(`Processing ${file.name}...`)
      try {
        const result = await uploadDocument(file)
        setUploads(prev => [...prev, {
          name: file.name,
          entities: result.data?.entities_created || 0,
          relationships: result.data?.relationships_created || 0,
          status: 'done'
        }])
        setStatus(`✓ ${file.name} processed`)
        onGraphUpdated()
      } catch (e) {
        setStatus(`✗ Error: ${e.message}`)
        setUploads(prev => [...prev, { name: file.name, status: 'error' }])
      } finally {
        setLoading(false)
      }
    }
  }

  const handleTextBuild = async () => {
    if (!textInput.trim()) return
    setLoading(true)
    setStatus('Building graph from text...')
    try {
      const result = await buildGraph(textInput)
      setStatus(`✓ Built: ${result.data?.entities_created} entities`)
      onGraphUpdated()
      setTextInput('')
    } catch (e) {
      setStatus(`✗ Error: ${e.message}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <aside style={{
      width: 280,
      background: 'var(--bg-deep)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      flexShrink: 0,
    }}>
      <div style={{ padding: '16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{
          fontFamily: 'var(--font-display)',
          fontSize: 11,
          fontWeight: 700,
          color: 'var(--text-muted)',
          letterSpacing: '0.15em',
          marginBottom: 12
        }}>INGEST DATA</div>

        {/* Drop Zone */}
        <div
          onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={e => {
            e.preventDefault()
            setIsDragging(false)
            handleFiles([...e.dataTransfer.files])
          }}
          onClick={() => fileRef.current?.click()}
          style={{
            border: `2px dashed ${isDragging ? 'var(--accent-cyan)' : 'var(--border)'}`,
            borderRadius: 10,
            padding: '20px 16px',
            textAlign: 'center',
            cursor: 'pointer',
            background: isDragging ? 'rgba(0,212,255,0.05)' : 'transparent',
            transition: 'all 0.2s',
            marginBottom: 12
          }}
        >
          <div style={{ fontSize: 24, marginBottom: 8 }}>⬆</div>
          <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>Drop PDF or TXT</div>
          <div style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 4 }}>or click to browse</div>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept=".pdf,.txt,.md"
            onChange={e => handleFiles([...e.target.files])}
            style={{ display: 'none' }}
          />
        </div>

        {/* Text Input */}
        <div style={{ marginBottom: 8 }}>
          <textarea
            value={textInput}
            onChange={e => setTextInput(e.target.value)}
            placeholder="Or paste text to build knowledge graph..."
            style={{
              width: '100%',
              height: 80,
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: '8px 10px',
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              resize: 'none',
              outline: 'none',
            }}
          />
          <button
            onClick={handleTextBuild}
            disabled={loading || !textInput.trim()}
            style={{
              width: '100%',
              padding: '8px',
              marginTop: 6,
              background: loading ? 'var(--bg-elevated)' : 'linear-gradient(135deg, var(--accent-blue), var(--accent-purple))',
              border: 'none',
              borderRadius: 8,
              color: 'white',
              fontFamily: 'var(--font-mono)',
              fontSize: 12,
              cursor: loading ? 'wait' : 'pointer',
              opacity: loading || !textInput.trim() ? 0.5 : 1,
              transition: 'all 0.2s',
              letterSpacing: '0.05em'
            }}
          >
            {loading ? '◌ PROCESSING...' : '⬡ BUILD GRAPH'}
          </button>
        </div>

        {status && (
          <div style={{
            fontSize: 11,
            color: status.startsWith('✓') ? 'var(--accent-green)' : status.startsWith('✗') ? '#ff6b6b' : 'var(--text-secondary)',
            padding: '6px 8px',
            background: 'var(--bg-surface)',
            borderRadius: 6,
            borderLeft: `2px solid ${status.startsWith('✓') ? 'var(--accent-green)' : status.startsWith('✗') ? '#ff6b6b' : 'var(--accent-cyan)'}`,
          }}>
            {status}
          </div>
        )}
      </div>

      {/* Upload History */}
      <div style={{ flex: 1, overflow: 'auto', padding: 16 }}>
        <div style={{
          fontFamily: 'var(--font-display)',
          fontSize: 11,
          fontWeight: 700,
          color: 'var(--text-muted)',
          letterSpacing: '0.15em',
          marginBottom: 10
        }}>PROCESSED FILES</div>

        {uploads.length === 0 && (
          <div style={{ color: 'var(--text-muted)', fontSize: 11, fontStyle: 'italic' }}>
            No files processed yet
          </div>
        )}

        {uploads.map((u, i) => (
          <div key={i} style={{
            padding: '8px 10px',
            background: 'var(--bg-surface)',
            borderRadius: 8,
            marginBottom: 6,
            borderLeft: `2px solid ${u.status === 'done' ? 'var(--accent-green)' : '#ff6b6b'}`
          }}>
            <div style={{ color: 'var(--text-primary)', fontSize: 11, fontWeight: 700, marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {u.status === 'done' ? '✓' : '✗'} {u.name}
            </div>
            {u.status === 'done' && (
              <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                {u.entities} entities · {u.relationships} relations
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Quick Stats */}
      <div style={{
        padding: 16,
        borderTop: '1px solid var(--border)',
        background: 'var(--bg-surface)'
      }}>
        <div style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.1em', marginBottom: 8 }}>QUICK TIPS</div>
        {[
          'Upload PDFs to extract knowledge',
          'Ask questions in natural language',
          'View graph to explore connections',
        ].map((tip, i) => (
          <div key={i} style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4 }}>
            › {tip}
          </div>
        ))}
      </div>
    </aside>
  )
}