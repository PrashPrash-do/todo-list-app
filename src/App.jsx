import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

// Lets tasks glide to their new places where the browser supports view transitions.
const glide = (change) => {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) change()
  else document.startViewTransition(() => flushSync(change))
}

const CATEGORIES = ['Personal', 'Study', 'Work', 'Health']
const load = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage unavailable */ } }

export default function App() {
  const [tasks, setRaw] = useState(() => load('taskflow.tasks', []))
  const [dark, setDark] = useState(() => load('taskflow.dark', false))
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [filter, setFilter] = useState('All')
  const [dragId, setDragId] = useState(null)

  const setTasks = (next) => glide(() => setRaw(next))

  useEffect(() => save('taskflow.tasks', tasks), [tasks])
  useEffect(() => { save('taskflow.dark', dark); document.documentElement.classList.toggle('dark', dark) }, [dark])

  const add = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setTasks([...tasks, { id: Date.now(), title: title.trim(), category, done: false }])
    setTitle('')
  }
  const update = (id, patch) => setTasks(tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  const move = (fromId, toId) => {
    const from = tasks.findIndex((t) => t.id === fromId)
    const to = tasks.findIndex((t) => t.id === toId)
    if (from < 0 || to < 0 || from === to) return
    const next = [...tasks]
    next.splice(to, 0, ...next.splice(from, 1))
    setTasks(next)
  }

  const shown = tasks.filter((t) => filter === 'All' || t.category === filter)
  const done = tasks.filter((t) => t.done).length
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0
  const field = 'rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2'

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {percent === 100 && <div className="burst" aria-hidden="true">{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ '--a': `${i * 10}deg`, '--d': `${120 + (i % 4) * 55}px`, '--c': ['#10b981', '#4f46e5', '#f59e0b', '#ec4899'][i % 4] }} />)}</div>}
      <main className="mx-auto max-w-xl px-4 py-8">
        <header className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">TaskFlow</h1>
          <button className={field} onClick={() => setDark(!dark)}>{dark ? 'Light' : 'Dark'} mode</button>
        </header>

        <p className="mt-6 text-sm">{done} of {tasks.length} done ({percent}%)</p>
        <div className="mt-1 h-2 rounded-full bg-slate-300 dark:bg-slate-800">
          <div className="h-2 rounded-full bg-emerald-500 transition-all" style={{ width: `${percent}%` }} />
        </div>

        <form onSubmit={add} className="mt-6 flex flex-wrap gap-2">
          <input className={`${field} min-w-0 flex-1`} placeholder="What needs doing?" aria-label="New task" value={title} onChange={(e) => setTitle(e.target.value)} />
          <select className={field} aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <button className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white">Add</button>
        </form>

        <nav className="mt-4 flex flex-wrap gap-2 text-sm">
          {['All', ...CATEGORIES].map((c) => (
            <button key={c} onClick={() => glide(() => setFilter(c))} className={`rounded-full px-3 py-1 ${filter === c ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-800'}`}>{c}</button>
          ))}
        </nav>

        <ul className="mt-4 space-y-2">
          {shown.map((t, i) => (
            <li key={t.id} style={{ viewTransitionName: `t${t.id}` }} draggable onDragStart={() => setDragId(t.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => move(dragId, t.id)}
              className="flex cursor-grab items-center gap-3 rounded-lg bg-white p-3 shadow-sm dark:bg-slate-900">
              <input type="checkbox" className="h-5 w-5" aria-label={`Mark ${t.title} done`} checked={t.done} onChange={() => update(t.id, { done: !t.done })} />
              <span className={`min-w-0 flex-1 break-words ${t.done ? 'text-slate-400 line-through' : ''}`}>{t.title}</span>
              <span className="text-xs text-slate-500">{t.category}</span>
              <button aria-label="Move up" disabled={i === 0} className="disabled:opacity-30" onClick={() => move(t.id, shown[i - 1].id)}>↑</button>
              <button aria-label="Move down" disabled={i === shown.length - 1} className="disabled:opacity-30" onClick={() => move(t.id, shown[i + 1].id)}>↓</button>
              <button aria-label={`Delete ${t.title}`} className="text-red-500" onClick={() => setTasks(tasks.filter((x) => x.id !== t.id))}>✕</button>
            </li>
          ))}
        </ul>
        {!shown.length && <p className="mt-8 text-center text-slate-500">No tasks here yet. Add one above.</p>}
      </main>
    </div>
  )
}
