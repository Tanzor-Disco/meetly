import { useState } from 'react'
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Copy,
  Download,
  ListChecks,
  Plus,
  TextAlignStart,
  UserRound,
} from 'lucide-react'
import { markdown, type Meeting } from './meeting'

type Props = {
  meeting: Meeting
  edit: () => void
  reset: () => void
  change: (item: Meeting) => void
}

export function Results({ meeting, edit, reset, change }: Props) {
  const [notice, setNotice] = useState('')
  const { summary, tasks } = meeting
  async function copy() {
    try {
      await navigator.clipboard.writeText(markdown(meeting))
      setNotice('Скопировано')
    } catch {
      setNotice('Копирование недоступно. Скачайте файл Markdown.')
    }
    setTimeout(() => setNotice(''), 3000)
  }

  function download() {
    const url = URL.createObjectURL(
      new Blob([markdown(meeting)], { type: 'text/markdown;charset=utf-8' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'meetly-' + meeting.id + '.md'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <section className="card result">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>
          <span className="tile">
            <TextAlignStart />
          </span>
          Резюме встречи
        </h2>
        <div className="flex gap-2">
          <button onClick={copy} className="secondary">
            <Copy />
            Копировать
          </button>
          <button
            onClick={download}
            className="secondary"
            aria-label="Скачать Markdown"
            title="Скачать Markdown"
          >
            <Download />
          </button>
        </div>
      </div>
      <div role="status" className="notice">
        {notice}
      </div>
      <p className="summary">{summary}</p>
      <h2>
        <span className="tile">
          <ListChecks />
        </span>
        Задачи <small>{tasks.length}</small>
      </h2>
      {tasks.length === 0 && <p className="summary">Задачи не обсуждались.</p>}
      <ul className="mt-4 grid gap-2">
        {tasks.map((task, i) => (
          <li key={i}>
            <label className="task">
              <input
                type="checkbox"
                checked={!!task.done}
                onChange={() =>
                  change({
                    ...meeting,
                    tasks: tasks.map((t, j) => (i === j ? { ...t, done: !t.done } : t)),
                  })
                }
              />
              <span className={task.done ? 'line-through opacity-60' : ''}>{task.title}</span>
              <span className="meta">
                {task.owner && (
                  <span>
                    <UserRound />
                    {task.owner}
                  </span>
                )}
                {task.deadline && (
                  <span>
                    <CalendarDays />
                    {task.deadline}
                  </span>
                )}
                {task.done && <Check />}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className="actions">
        <button onClick={edit} className="flat">
          <ArrowLeft />К тексту
        </button>
        <button onClick={reset} className="primary">
          <Plus />
          Новая встреча
        </button>
      </div>
    </section>
  )
}
