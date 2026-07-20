import React, { useState, useEffect, useRef } from 'react'

export default function App() {
  const [file, setFile] = useState(null)
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState('')
  const [result, setResult] = useState(null) // store backend response for display
  const [messages, setMessages] = useState([]) // conversation messages
  const [chatLoading, setChatLoading] = useState(false)
  const [chatInput, setChatInput] = useState('')
  const [ephemeral, setEphemeral] = useState(true) // privacy-first default
  const [sessionId, setSessionId] = useState(null) // ephemeral session id from backend
  const chatWindowRef = useRef(null)

  useEffect(() => {
    if (chatWindowRef.current) {
      chatWindowRef.current.scrollTop = chatWindowRef.current.scrollHeight
    }
  }, [messages])

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('Response copied to clipboard.')
    } catch (err) {
      console.error('Copy failed', err)
      setStatus('Copy failed. Please try again.')
    }
  }

  const sendChat = async () => {
    const question = chatInput.trim()
    if (!question) return
    setMessages(prev => [...prev, { role: 'user', text: question }])
    setChatLoading(true)
    setStatus('Asking...')

    try {
      const body = { question }
      if (sessionId) body.sessionId = sessionId
      const res = await fetch(`${API_URL}/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const txt = await res.text()
        throw new Error(txt || 'Server error')
      }
      const json = await res.json()
      setMessages(prev => [...prev, { role: 'assistant', text: json.answer, meta: { usedGenerator: json.usedGenerator, fromFile: json.fromFile } }])
      setChatInput('')
      setStatus('')
    } catch (err) {
      console.error(err)
      setStatus(err.message || 'Query failed')
    } finally {
      setChatLoading(false)
    }
  }

  // Use a relative path by default so Vite dev server proxy handles requests (avoids CORS).
  // Set VITE_API_URL for production builds if your API is on a different origin.
  const API_URL = import.meta.env.VITE_API_URL ?? '';

  const onFileChange = (e) => {
    setFile(e.target.files?.[0] ?? null)
    setStatus('')
  }

  const upload = async () => {
    if (!file) {
      setStatus('Please choose a PDF to upload.')
      return
    }

    setStatus('Uploading...')
    setResult(null)
    setMessages([])
    if (!ephemeral) setSessionId(null)
    const form = new FormData()
    // Backend expects field name 'pdf' and a 'question' parameter
    form.append('pdf', file)
    form.append('question', message || 'Please provide a concise summary of the document.')
    if (ephemeral) form.append('ephemeral', 'true')

    try {
      const res = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        body: form,
      })
      if (!res.ok) {
        const txt = await res.text()
        throw new Error(txt || 'Server error')
      }
      // Try to parse JSON safely
      let json = null
      try {
        json = await res.json()
      } catch (e) {
        const txt = await res.text()
        console.error('Failed to parse JSON response, raw text:', txt)
        throw new Error('Server returned non-JSON response: ' + txt)
      }

      setResult(json)
      setSessionId(json.sessionId ?? null)
      const initialMessages = []
      const promptText = message.trim() || 'Summarize the document.'
      if (promptText) {
        initialMessages.push({ role: 'user', text: promptText })
      }
      const assistantMessage = { role: 'assistant', text: json.answer ?? '', meta: { usedGenerator: json.usedGenerator, bestMatch: json.bestMatch } }
      initialMessages.push(assistantMessage)
      setMessages(initialMessages)
      setStatus('Upload successful — response loaded in chat.')
    } catch (err) {
      console.error(err)
      setStatus(err.message || 'Upload failed. Is the backend running?')
    }
  }

  return (
    <div className="page-root">
      <header className="nav">
        <div className="brand">AI PDF Chat</div>
        <nav className="nav-right">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <a href="/privacy.html">Privacy & Terms</a>
        </nav>
      </header>

      <main className="hero">
        <div className="hero-card">
          <h1>Turn your PDFs into a conversation.</h1>
          <p className="lead">Upload a PDF, then ask questions — the assistant reads and explains the content in plain language.</p>

          <div className="upload-row">
            <input type="file" accept="application/pdf" onChange={onFileChange} />
            <input type="text" placeholder="Ask a question (optional) — e.g. 'Summarize the document'" value={message} onChange={(e) => setMessage(e.target.value)} style={{ flex: 1, padding: '8px', borderRadius: '8px', border: '1px solid #d4d4d4', background: '#f4f1ea', color: '#1f2933' }} />
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 8, color: '#6b7280' }}>
              <input type="checkbox" checked={ephemeral} onChange={(e) => setEphemeral(e.target.checked)} />
              <span style={{ fontSize: 13 }}>Private session (do not store)</span>
            </label>
            <button className="cta" onClick={upload}>Upload & Start</button>
          </div>
          {ephemeral && (
            <div style={{ marginTop: 10, color: '#6b7280', fontSize: 13 }}>
              Private session enabled — document data is processed in memory and not stored long-term.
            </div>
          )}

          <p className="status">{status}</p>

          {result && (
            <div style={{ marginTop: 18, background: '#ffffff', padding: 12, borderRadius: 10, border: '1px solid #d4d4d4' }}>
              <h4 style={{ marginTop: 0, color: '#1f2933' }}>Response</h4>
              <div style={{ fontSize: 14, color: '#4b5563', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <span><strong>Used generator:</strong> {result.usedGenerator ?? 'N/A'}</span>
                <span><strong>Source:</strong> {result.source ?? 'document'}</span>
                {result.webFallback && <span style={{ color: '#374151' }}><strong>Web fallback enabled</strong></span>}
              </div>
              <div style={{ marginTop: 8, color: '#1f2933' }}><strong>Answer</strong>
                <pre style={{ whiteSpace: 'pre-wrap', margin: 0, color: '#1f2933' }}>{result.answer}</pre>
              </div>
              <div style={{ marginTop: 8, color: '#1f2933' }}><strong>Best match (truncated)</strong>
                <pre style={{ whiteSpace: 'pre-wrap', margin: 0, color: '#1f2933' }}>{result.bestMatch?.chunk}</pre>
              </div>
              <details style={{ marginTop: 8, color: '#4b5563' }}>
                <summary>Full JSON</summary>
                <pre style={{ whiteSpace: 'pre-wrap', color: '#4b5563' }}>{JSON.stringify(result, null, 2)}</pre>
              </details>
            </div>
          )}

          {/* Chat UI */}
          <div className="chat" style={{ marginTop: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, color: '#1f2933' }}>Conversation</h3>
              {sessionId && <span style={{ fontSize: 12, color: '#6b7280' }}>session: {sessionId.slice(0, 8)}...</span>}
            </div>
            <div ref={chatWindowRef} className="chat-window" style={{ maxHeight: 360, overflowY: 'auto', padding: 16, borderRadius: 14, background: '#ffffff', border: '1px solid #d4d4d4' }}>
              {messages.length === 0 && <div style={{ color: '#6b7280' }}>No conversation yet — upload a PDF to start.</div>}
              {messages.map((m, idx) => (
                <div key={idx} className={`message ${m.role}`} style={{ marginBottom: 14, display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  <div style={{ maxWidth: '82%' }}>
                    <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 6, textAlign: m.role === 'user' ? 'right' : 'left' }}>{m.role === 'user' ? 'You' : 'Assistant'}</div>
                    <div style={{ background: m.role === 'user' ? '#f4f1ea' : '#ffffff', padding: 16, borderRadius: 16, color: '#1f2933', border: '1px solid #d4d4d4' }}>
                      {m.role === 'assistant' && (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>
                          <button type="button" className="copy-btn" onClick={() => copyText(m.text)} style={{ background: '#f4f1ea', border: '1px solid #d4d4d4', color: '#1f2933', padding: '8px 12px', borderRadius: 10, cursor: 'pointer', fontSize: 12 }}>
                            Copy
                          </button>
                        </div>
                      )}
                      <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{m.text}</pre>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="chat-input-row" style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    sendChat()
                  }
                }}
                placeholder="Ask a follow-up question about the uploaded PDF"
                style={{ flex: 1, minWidth: 180, padding: 12, borderRadius: 12, border: '1px solid #d4d4d4', background: '#f4f1ea', color: '#1f2933' }}
              />
              <button className="cta" onClick={sendChat} disabled={chatLoading}>
                {chatLoading ? '...' : 'Send'}
              </button>

              {ephemeral && sessionId && (
                <button type="button" className="cta secondary" style={{ background: 'transparent', color: '#1f2933', border: '1px solid #d4d4d4', padding: '8px 12px', marginLeft: 8 }} onClick={async () => {
                  if (!sessionId) return;
                  if (!confirm('End private session? This will remove the ephemeral data on the server and clear the conversation locally.')) return;
                  setStatus('Ending private session...')
                  try {
                    const res = await fetch(`${API_URL}/session/${sessionId}`, { method: 'DELETE' })
                    if (!res.ok) { const txt = await res.text(); throw new Error(txt || 'Failed to delete session') }
                    await res.json()
                    setSessionId(null)
                    setMessages([])
                    setResult(null)
                    setStatus('Private session ended and conversation cleared.')
                  } catch (err) { console.error(err); setStatus(err.message || 'Could not end session') }
                }}>End private session</button>
              )}

            </div>
          </div>

          <section id="features" className="features">
            <div className="feature">
              <h3>Fast ingestion</h3>
              <p>Reliable file uploads with progress-friendly UI and lightweight parsing on the server.</p>
            </div>
            <div className="feature">
              <h3>Conversational answers</h3>
              <p>Ask anything about your document — summaries, clarifications, or citations.</p>
            </div>
            <div className="feature">
              <h3>Deploy-ready</h3>
              <p>Build and publish to Netlify, Vercel, or any static host with a simple build step.</p>
            </div>
          </section>

          <section id="how" className="how">
            <h4>How it works</h4>
            <p>This frontend uploads PDFs to the backend, which extracts text, indexes it, and serves a chat endpoint that answers queries using the document content and an LLM.</p>
            <p className="hint">Tip: Run the backend locally and use the frontend dev server (vite) to interact during development.</p>
          </section>

        </div>
      </main>

      <footer className="footer">
        <div>© {new Date().getFullYear()} AI PDF Chat — Built for clarity. Ready to deploy.</div>
      </footer>
    </div>
  )
}
