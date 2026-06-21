import React, { useEffect, useMemo, useRef, useState } from 'react'
import { CATS, SEED } from './data.js'
import { usingApi, loadMarkers, createMarker, updateMarker, deleteMarker, persistLocal } from './api.js'

const CAT_KEYS = Object.keys(CATS)
const stripId = ({ id, ...rest }) => rest

/* ------------------------------------------------------------------ Marker */
function Marker({ part, index, mode, dim, selected, onSelect, onDragEnd }) {
  const ref = useRef(null)
  const drag = useRef({ on: false, moved: false, sx: 0, sy: 0 })

  const onPointerDown = (e) => {
    if (mode !== 'edit') return
    e.preventDefault(); e.stopPropagation()
    drag.current = { on: true, moved: false, sx: e.clientX, sy: e.clientY }
    ref.current.classList.add('dragging')
    ref.current.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e) => {
    const d = drag.current
    if (!d.on) return
    if (Math.abs(e.clientX - d.sx) > 2 || Math.abs(e.clientY - d.sy) > 2) d.moved = true
    const stage = ref.current.parentElement.getBoundingClientRect()
    const x = Math.max(0, Math.min(100, ((e.clientX - stage.left) / stage.width) * 100))
    const y = Math.max(0, Math.min(100, ((e.clientY - stage.top) / stage.height) * 100))
    ref.current.style.left = x + '%'
    ref.current.style.top = y + '%'
    const co = ref.current.querySelector('.co')
    if (co) co.textContent = x.toFixed(1) + '% · ' + y.toFixed(1) + '%'
    ref.current._xy = { x, y }
  }
  const end = (e) => {
    const d = drag.current
    if (!d.on) return
    d.on = false
    ref.current.classList.remove('dragging')
    try { ref.current.releasePointerCapture(e.pointerId) } catch (_) {}
    if (d.moved && ref.current._xy) onDragEnd(part.id, ref.current._xy.x, ref.current._xy.y)
    else onSelect(part.id)
  }

  return (
    <button
      ref={ref}
      className={'mk' + (selected ? ' sel' : '') + (dim ? ' dim' : '')}
      style={{ left: part.x + '%', top: part.y + '%', '--c': CATS[part.cat]?.c || '#f4a126' }}
      aria-label={part.name}
      onMouseEnter={() => mode === 'inspect' && onSelect(part.id)}
      onFocus={() => mode === 'inspect' && onSelect(part.id)}
      onClick={(e) => { e.preventDefault(); if (mode === 'inspect') onSelect(part.id) }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <i />
      <span className="num">{String(index + 1).padStart(2, '0')}</span>
      <span className="co" />
    </button>
  )
}

/* --------------------------------------------------------------- Accordion */
function Accordion({ kind, title, icon, accent, tools, steps, safety }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={'acc' + (open ? ' open' : '')} style={{ '--ac': accent }}>
      <button className="acc-h" type="button" onClick={() => setOpen((o) => !o)}>
        <span className="ic">{icon}</span>
        <span className="lbl">{title}</span>
        <span className="ar">▾</span>
      </button>
      {open && (
        <div className="acc-b">
          {safety && <div className="safety"><b>⚠</b><span>{safety}</span></div>}
          <p className="need-h">Tools needed</p>
          <div className="tool-chips">
            {tools && tools.length ? tools.map((t, i) => <span key={i}>{t}</span>)
              : <span style={{ opacity: .6 }}>— none listed —</span>}
          </div>
          <p className="need-h">Steps</p>
          {steps && steps.length
            ? <ol className="steps">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
            : <p style={{ opacity: .6, fontSize: 12 }}>No steps added yet.</p>}
        </div>
      )}
    </div>
  )
}

/* ----------------------------------------------------------- InspectPanel */
function InspectPanel({ part, parts, filterCat, onSelect, onPrint }) {
  if (!part) {
    return (
      <div className="idle">
        <p><span className="hl">Hover a marker</span> to read what the part is, what it does, and the field note. Switch to <span className="hl">Edit</span> to add, move, or remove markers.</p>
        <MarkerList parts={parts} filterCat={filterCat} onSelect={onSelect} />
      </div>
    )
  }
  const cc = CATS[part.cat]
  const safety = 'Cool the vehicle, chock the wheels, and support it on rated jack stands — never just a jack. Capture any fluids and wear eye protection.'
  return (
    <div style={{ '--c': cc.c }}>
      <p className="ro-code">{cc.label.toUpperCase()}</p>
      <h2 className="ro-name">{part.name}</h2>
      <p className="ro-label">Function</p>
      <p className="ro-text">{part.fn || '—'}</p>
      <p className="ro-label">Field note</p>
      <p className="ro-note">{part.note || '—'}</p>
      {part.flag && (
        <div className={'flag ' + (part.ok ? 'ok' : 'warn')}>{part.ok ? '✓' : '!'} {part.flag}</div>
      )}
      <Accordion kind="rm" title="How to remove" icon="↧" accent="#ff7a3c" tools={part.rmTools} steps={part.rmSteps} safety={safety} />
      <Accordion kind="in" title="How to install" icon="↥" accent="#6ad08a" tools={part.inTools} steps={part.inSteps} />
      <button className="tbtn" type="button" style={{ marginTop: 14, width: '100%', justifyContent: 'center' }} onClick={() => onPrint(part)}>
        ⎙ Print remove + install sheet
      </button>
    </div>
  )
}

function MarkerList({ parts, filterCat, onSelect, onDelete }) {
  return (
    <div>
      {parts.map((p, i) => {
        if (filterCat !== 'all' && p.cat !== filterCat) return null
        return (
          <div className="listrow" key={p.id} style={{ '--c': CATS[p.cat].c }} onClick={() => onSelect(p.id)}>
            <span className="sw" />
            <span className="t">{String(i + 1).padStart(2, '0')}. {p.name}<small>{CATS[p.cat].label}</small></span>
            {onDelete && (
              <button className="delx" onClick={(e) => { e.stopPropagation(); onDelete(p.id) }}>DEL</button>
            )}
          </div>
        )
      })}
    </div>
  )
}

/* -------------------------------------------------------------- EditForm */
function EditForm({ part, onChange, onCommit, onDelete, onDone }) {
  const [f, setF] = useState({
    name: part.name, cat: part.cat, fn: part.fn, note: part.note, flag: part.flag,
    flagStatus: part.flag ? (part.ok ? 'ok' : 'warn') : 'none',
    rmTools: (part.rmTools || []).join(', '),
    rmSteps: (part.rmSteps || []).join('\n'),
    inTools: (part.inTools || []).join(', '),
    inSteps: (part.inSteps || []).join('\n'),
  })

  const csv = (v) => v.split(',').map((s) => s.trim()).filter(Boolean)
  const lines = (v) => v.split('\n').map((s) => s.trim()).filter(Boolean)

  const push = (next) => {
    setF(next)
    onChange({
      ...part,
      name: next.name, cat: next.cat, fn: next.fn, note: next.note,
      flag: next.flagStatus === 'none' ? '' : next.flag,
      ok: next.flagStatus === 'ok',
      rmTools: csv(next.rmTools), rmSteps: lines(next.rmSteps),
      inTools: csv(next.inTools), inSteps: lines(next.inSteps),
    })
  }
  const set = (k) => (e) => push({ ...f, [k]: e.target.value })

  return (
    <div>
      <div className="field"><label>Part name</label>
        <input value={f.name} onChange={set('name')} onBlur={onCommit} placeholder="e.g. Inner CV Boot" /></div>
      <div className="field"><label>Category</label>
        <select value={f.cat} onChange={(e) => { push({ ...f, cat: e.target.value }); onCommit() }}>
          {CAT_KEYS.map((k) => <option key={k} value={k}>{CATS[k].label}</option>)}
        </select></div>
      <div className="field"><label>Function — what it does</label>
        <textarea value={f.fn} onChange={set('fn')} onBlur={onCommit} placeholder="Describe the part…" /></div>
      <div className="field"><label>Field note — what you see</label>
        <textarea value={f.note} onChange={set('note')} onBlur={onCommit} placeholder="Condition / observation…" /></div>
      <div className="row2">
        <div className="field"><label>Status flag</label>
          <select value={f.flagStatus} onChange={(e) => { push({ ...f, flagStatus: e.target.value }); onCommit() }}>
            <option value="none">None</option>
            <option value="ok">OK (amber)</option>
            <option value="warn">Warning (red)</option>
          </select></div>
        <div className="field"><label>Flag label</label>
          <input value={f.flag} onChange={set('flag')} onBlur={onCommit} placeholder="e.g. POSSIBLE SEEP" /></div>
      </div>

      <div className="field"><label>Removal — tools (comma-separated)</label>
        <input value={f.rmTools} onChange={set('rmTools')} onBlur={onCommit} placeholder="Jack, socket set, pry bar" /></div>
      <div className="field"><label>Removal — steps (one per line)</label>
        <textarea value={f.rmSteps} onChange={set('rmSteps')} onBlur={onCommit} placeholder="One step per line…" /></div>
      <div className="field"><label>Install — tools (comma-separated)</label>
        <input value={f.inTools} onChange={set('inTools')} onBlur={onCommit} placeholder="Torque wrench, new gasket" /></div>
      <div className="field"><label>Install — steps (one per line)</label>
        <textarea value={f.inSteps} onChange={set('inSteps')} onBlur={onCommit} placeholder="One step per line…" /></div>

      <p className="formhint">Position: {part.x.toFixed(1)}% · {part.y.toFixed(1)}% — drag the circle to change it.</p>
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="tbtn danger" style={{ flex: 1 }} onClick={() => onDelete(part.id)}>🗑 Delete</button>
        <button className="tbtn" style={{ flex: 1 }} onClick={onDone}>Done</button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------- PrintSheet */
function PrintSheet({ part, index }) {
  if (!part) return <div id="printsheet" />
  const cc = CATS[part.cat]
  const toolLine = (a) => (a && a.length ? a.join(' · ') : '—')
  return (
    <div id="printsheet">
      <div className="ps-bar" style={{ background: cc.c }} />
      <div className="ps-cat">{cc.label.toUpperCase()} · MARKER {String(index + 1).padStart(2, '0')} · REF IMG-4346</div>
      <h1>{part.name}{part.flag ? <span className="ps-flag">{part.flag}</span> : null}</h1>
      <p className="ps-fn">{part.fn || '—'}</p>
      {part.note && <div className="ps-note"><b>Field note:</b> {part.note}</div>}
      <div className="ps-safety"><b>Safety:</b> Cool the vehicle, chock the wheels, and support it on rated jack stands. Catch fluids and wear eye protection. Torque values and bit sizes are general — verify against the service manual for your year/make/model.</div>
      <div className="ps-cols">
        <section>
          <h2 style={{ color: '#c2451c' }}>↧ How to remove</h2>
          <p className="ps-tools"><b>Tools needed</b><br />{toolLine(part.rmTools)}</p>
          {part.rmSteps?.length ? <ol>{part.rmSteps.map((s, i) => <li key={i}>{s}</li>)}</ol> : <p>No steps recorded.</p>}
        </section>
        <section>
          <h2 style={{ color: '#2f8a4f' }}>↥ How to install</h2>
          <p className="ps-tools"><b>Tools needed</b><br />{toolLine(part.inTools)}</p>
          {part.inSteps?.length ? <ol>{part.inSteps.map((s, i) => <li key={i}>{s}</li>)}</ol> : <p>No steps recorded.</p>}
        </section>
      </div>
      <div className="ps-foot">Generated from Undercarriage Marker Studio · {new Date().toLocaleDateString()}</div>
    </div>
  )
}

/* -------------------------------------------------------------------- App */
export default function App() {
  const [parts, setParts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [mode, setMode] = useState('inspect')
  const [selectedId, setSelectedId] = useState(null)
  const [placing, setPlacing] = useState(false)
  const [filterCat, setFilterCat] = useState('all')
  const [toast, setToast] = useState('')
  const [importOpen, setImportOpen] = useState(false)
  const [importText, setImportText] = useState('')

  const stageRef = useRef(null)
  const partsRef = useRef(parts)
  useEffect(() => { partsRef.current = parts }, [parts])

  // load once
  useEffect(() => {
    let alive = true
    loadMarkers()
      .then((list) => { if (alive) { setParts(list); setLoading(false) } })
      .catch((e) => { if (alive) { setError(String(e.message || e)); setLoading(false) } })
    return () => { alive = false }
  }, [])

  // persist (local mode only)
  useEffect(() => { if (!loading) persistLocal(parts) }, [parts, loading])

  // body classes
  useEffect(() => {
    document.body.classList.toggle('edit', mode === 'edit')
    document.body.classList.toggle('placing', placing)
  }, [mode, placing])

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2400) }
  const selected = useMemo(() => parts.find((p) => p.id === selectedId) || null, [parts, selectedId])
  const selectedIndex = useMemo(() => parts.findIndex((p) => p.id === selectedId), [parts, selectedId])

  // commit one marker to the server (no-op in local mode; effect persists instead)
  const commit = async (id) => {
    if (!usingApi) return
    const p = partsRef.current.find((x) => x.id === id)
    if (!p) return
    try { await updateMarker(id, stripId(p)) } catch (e) { flash('Save failed: ' + e.message) }
  }

  const select = (id) => setSelectedId(id)

  const updatePart = (next) => setParts((ps) => ps.map((p) => (p.id === next.id ? next : p)))

  const onDragEnd = async (id, x, y) => {
    const next = { ...partsRef.current.find((p) => p.id === id), x, y }
    updatePart(next)
    partsRef.current = partsRef.current.map((p) => (p.id === id ? next : p))
    commit(id)
  }

  const addAt = async (x, y) => {
    const base = {
      cat: filterCat === 'all' ? 'driveline' : filterCat, x, y, name: 'New marker',
      fn: '', note: '', flag: '', ok: false, rmTools: [], rmSteps: [], inTools: [], inSteps: [],
    }
    try {
      const created = await createMarker(base)
      setParts((ps) => [...ps, created])
      setSelectedId(created.id)
      setTimeout(() => {
        const el = document.querySelector('.field input')
        if (el) { el.focus(); el.select() }
      }, 30)
    } catch (e) { flash('Add failed: ' + e.message) }
  }

  const removeMarker = async (id) => {
    try {
      await deleteMarker(id)
      setParts((ps) => ps.filter((p) => p.id !== id))
      if (selectedId === id) setSelectedId(null)
    } catch (e) { flash('Delete failed: ' + e.message) }
  }

  const duplicate = async () => {
    if (!selected) return
    const copy = { ...stripId(selected), x: Math.min(100, selected.x + 4), y: Math.min(100, selected.y + 4), name: selected.name + ' copy' }
    try {
      const created = await createMarker(copy)
      setParts((ps) => [...ps, created])
      setSelectedId(created.id)
    } catch (e) { flash('Duplicate failed: ' + e.message) }
  }

  const switchMode = (m) => {
    setMode(m); setSelectedId(null)
    if (placing) setPlacing(false)
  }

  const startPlacing = () => { setMode('edit'); setSelectedId(null); setPlacing(true) }

  const onStageClick = (e) => {
    if (!placing) return
    if (e.target.closest('.mk')) return
    const r = stageRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100))
    const y = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100))
    setPlacing(false)
    addAt(x, y)
  }

  // keyboard: delete / escape in edit mode
  useEffect(() => {
    const onKey = (e) => {
      if (mode !== 'edit' || !selectedId) return
      const t = e.target.tagName
      if (t === 'INPUT' || t === 'TEXTAREA') return
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeMarker(selectedId) }
      if (e.key === 'Escape') setSelectedId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, selectedId])

  const exportJson = async () => {
    const out = parts.map((p) => ({
      name: p.name, cat: p.cat, x: +p.x.toFixed(1), y: +p.y.toFixed(1),
      fn: p.fn, note: p.note, flag: p.flag, ok: p.ok,
      rmTools: p.rmTools || [], rmSteps: p.rmSteps || [], inTools: p.inTools || [], inSteps: p.inSteps || [],
    }))
    const text = JSON.stringify(out, null, 2)
    try { await navigator.clipboard.writeText(text); flash('Exported to clipboard ✓') }
    catch (_) { console.log(text); flash('Export in console') }
  }

  const doImport = () => {
    try {
      const arr = JSON.parse(importText)
      if (!Array.isArray(arr)) throw new Error('not an array')
      const clean = arr.map((o, i) => ({
        id: 'imp' + i + '-' + Math.random().toString(36).slice(2, 7),
        cat: CATS[o.cat] ? o.cat : 'driveline',
        x: Math.max(0, Math.min(100, +o.x || 50)), y: Math.max(0, Math.min(100, +o.y || 50)),
        name: String(o.name || 'Marker'), fn: String(o.fn || ''), note: String(o.note || ''),
        flag: String(o.flag || ''), ok: !!o.ok,
        rmTools: Array.isArray(o.rmTools) ? o.rmTools.map(String) : [],
        rmSteps: Array.isArray(o.rmSteps) ? o.rmSteps.map(String) : [],
        inTools: Array.isArray(o.inTools) ? o.inTools.map(String) : [],
        inSteps: Array.isArray(o.inSteps) ? o.inSteps.map(String) : [],
      }))
      setParts(clean); setSelectedId(null); setImportOpen(false); setImportText('')
      flash('Imported ' + clean.length + ' markers ✓')
    } catch (_) {
      alert("Couldn't parse that JSON. Make sure it's an array exported from this studio.")
    }
  }

  const counts = useMemo(() => {
    const c = {}; parts.forEach((p) => { c[p.cat] = (c[p.cat] || 0) + 1 }); return c
  }, [parts])

  return (
    <div className="wrap">
      <header>
        <div>
          <p className="eyebrow"><span className="dot" />Marker Studio · React + Vite</p>
          <h1>Undercarriage<br /><span className="thin">Build &amp; Edit Part Markers</span></h1>
        </div>
        <div className="meta">
          REF <b>IMG-4346</b><br />
          MARKERS <b>{parts.length}</b><br />
          DATA <b className={'mode-pill ' + (usingApi ? 'api' : 'local')}>{usingApi ? 'SHARED (API)' : 'LOCAL'}</b>
        </div>
      </header>

      {error && <div className="banner err">Backend error: {error} — check VITE_API_URL and CORS, or remove .env to run locally.</div>}
      {loading && <div className="banner load">Loading markers…</div>}

      <div className="tools">
        <button className="tbtn primary" onClick={startPlacing}>＋ Add marker</button>
        <button className="tbtn danger" disabled={!(selected && mode === 'edit')} onClick={() => selected && removeMarker(selected.id)}>🗑 Delete selected</button>
        <button className="tbtn" disabled={!(selected && mode === 'edit')} onClick={duplicate}>⧉ Duplicate</button>
        <span style={{ flex: 1 }} />
        <button className="tbtn" onClick={exportJson}>⤓ Export JSON</button>
        <button className="tbtn" onClick={() => setImportOpen(true)}>⤒ Import JSON</button>
        {toast && <span className="thint">{toast}</span>}
      </div>

      <div className="chips">
        <button className={'chip' + (filterCat === 'all' ? ' on' : '')} style={{ '--cc': '#cfd4da' }} onClick={() => setFilterCat('all')}>
          <span className="sw" />All · {parts.length}
        </button>
        {CAT_KEYS.map((k) => (
          <button key={k} className={'chip' + (filterCat === k ? ' on' : '')} style={{ '--cc': CATS[k].c }} onClick={() => setFilterCat(k)}>
            <span className="sw" />{CATS[k].label} · {counts[k] || 0}
          </button>
        ))}
      </div>

      <div className="grid">
        <div className="stage" ref={stageRef} onClick={onStageClick} onMouseLeave={() => { if (mode === 'inspect') setSelectedId(null) }}>
          {placing && <div className="placebar">Click on the photo to drop the new marker</div>}
          <img src="/undercarriage.jpg" alt="Underside of a front-wheel-drive engine and transaxle" />
          {parts.map((p, i) => (
            <Marker
              key={p.id} part={p} index={i} mode={mode}
              dim={filterCat !== 'all' && p.cat !== filterCat}
              selected={p.id === selectedId}
              onSelect={select} onDragEnd={onDragEnd}
            />
          ))}
        </div>

        <aside className="readout">
          <div className="ro-top">
            <div className="tabs">
              <button className={'tab' + (mode === 'inspect' ? ' active' : '')} onClick={() => switchMode('inspect')}>Inspect</button>
              <button className={'tab' + (mode === 'edit' ? ' active' : '')} onClick={() => switchMode('edit')}>Edit</button>
            </div>
            <span className="live" style={{ color: selected ? 'var(--amber)' : 'var(--muted)' }}>
              <span />{mode === 'edit' ? (selected ? 'EDITING' : 'EDIT') : (selected ? 'LOCKED' : 'STANDBY')}
            </span>
          </div>
          <div className="ro-body">
            {mode === 'inspect'
              ? <InspectPanel part={selected} parts={parts} filterCat={filterCat} onSelect={select} onPrint={() => window.print()} />
              : selected
                ? <EditForm key={selected.id} part={selected} onChange={updatePart} onCommit={() => commit(selected.id)} onDelete={removeMarker} onDone={() => setSelectedId(null)} />
                : <div className="idle">
                    <p><span className="hl">Pick a marker</span> to edit it, drag any circle to reposition, or hit <span className="hl">＋ Add marker</span> and click the photo.</p>
                    <MarkerList parts={parts} filterCat={filterCat} onSelect={select} onDelete={removeMarker} />
                  </div>}
          </div>
        </aside>
      </div>

      <footer>
        <b>TIP</b> — Inspect = hover to read &amp; print. Edit = drag to move, click a marker to edit, or Add / Delete.
        Data mode is <b>{usingApi ? 'SHARED' : 'LOCAL'}</b>: {usingApi ? 'every change saves to the database for all visitors.' : 'changes save to this browser only. Set VITE_API_URL to go shared.'}
      </footer>

      <PrintSheet part={selected} index={selectedIndex} />

      {importOpen && (
        <div className="modal" onClick={(e) => { if (e.target.classList.contains('modal')) setImportOpen(false) }}>
          <div className="box">
            <h3>Import markers</h3>
            <p>Paste a JSON array exported from this studio. This replaces the current markers.</p>
            <textarea value={importText} onChange={(e) => setImportText(e.target.value)} placeholder='[ { "name": "...", "cat": "driveline", "x": 22.5, "y": 24.5, ... } ]' />
            <div className="acts">
              <button className="tbtn" onClick={() => setImportOpen(false)}>Cancel</button>
              <button className="tbtn primary" onClick={doImport}>Load</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
