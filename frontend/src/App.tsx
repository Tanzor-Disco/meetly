import { useRef, useState } from 'react'
import {
  AlertCircle,
  FileText,
  History,
  LoaderCircle,
  LockKeyhole,
  Moon,
  Paperclip,
  Sparkles,
  Sun,
  Trash2,
  WandSparkles,
  X,
} from 'lucide-react'
import {
  count,
  example,
  limit,
  readHistory,
  saveHistory,
  summarize,
  validate,
  type Meeting,
} from './meeting'
import { Results } from './Results'
import { Waves } from './Waves'

function App() {
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('meetly.theme') === 'dark'
    } catch {
      return false
    }
  })
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(false)
  const [meeting, setMeeting] = useState<Meeting>()
  const [history, setHistory] = useState(readHistory)
  const [remember, setRemember] = useState(() => {
    try {
      return localStorage.getItem('meetly.remember') !== 'off'
    } catch {
      return false
    }
  })
  const [storageError, setStorageError] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  function updateHistory(items: Meeting[]) {
    setHistory(items)
    setStorageError(!saveHistory(items))
  }

  function change(item: Meeting) {
    setMeeting(item)
    if (history.some((m) => m.id === item.id)) {
      updateHistory(history.map((m) => (m.id === item.id ? item : m)))
    }
  }

  function edit(value: string) {
    setError('')
    setRetry(false)
    setText(value)
    setMeeting(undefined)
  }

  async function run() {
    if (loading) return
    const warning = validate(text)
    if (warning) {
      setError(warning)
      input.current?.focus()
      return
    }
    setError('')
    setLoading(true)
    try {
      const result = await summarize(text)
      const item = { ...result, text, id: Date.now() }
      setMeeting(item)
      if (remember) updateHistory([item, ...history].slice(0, 10))
      window.scrollTo(0, 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось обработать встречу.')
      setRetry(true)
    } finally {
      setLoading(false)
    }
  }

  async function importText(file?: File) {
    if (!file) return
    if (!/\.txt$/i.test(file.name) || file.size > 160000) {
      setError('Выберите файл .txt в UTF-8 размером до 160 КБ.')
      return
    }
    try {
      const value = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
      if (value.trim()) edit(value)
      else setError('Файл пуст. Выберите другой файл.')
    } catch {
      setError('Не удалось прочитать файл. Сохраните текст в UTF-8.')
    }
  }

  return (
    <div className={'app' + (dark ? ' dark' : '')}>
      <header>
        <nav>
          <div className="brand">
            <img src="/mark.svg" width="38" height="38" alt="" />
            Meetly
          </div>
          <div className="flex items-center gap-3">
            <button
              className="secondary"
              onClick={() => dialog.current?.showModal()}
              disabled={loading}
            >
              <History />
              История
            </button>
            <button
              className="theme"
              aria-label={dark ? 'Светлая тема' : 'Тёмная тема'}
              onClick={() => {
                setDark(!dark)
                try {
                  localStorage.setItem('meetly.theme', dark ? 'light' : 'dark')
                } catch {
                  /* Session only. */
                }
              }}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
          </div>
        </nav>
      </header>
      <Waves />
      <main>
        <div className="hero">
          <h1>Итоги встречи{!meeting && <span> за минуту</span>}</h1>
          <p>
            {meeting
              ? 'Проверьте детали и отметьте выполненные задачи.'
              : 'Вставьте расшифровку встречи, чтобы получить краткое резюме и список задач.'}
          </p>
        </div>
        {meeting ? (
          <Results
            key={meeting.id}
            meeting={meeting}
            change={change}
            edit={() => edit(meeting.text)}
            reset={() => edit('')}
          />
        ) : (
          <section className="card" aria-busy={loading}>
            <div className="editor-head">
              <h2>
                <span className="tile">
                  <FileText />
                </span>
                <label htmlFor="transcript">Текст встречи</label>
              </h2>
              {!text.trim() ? (
                <button className="sample" onClick={() => edit(example)} disabled={loading}>
                  <WandSparkles />
                  Вставить пример
                </button>
              ) : (
                <button className="flat" disabled={loading} onClick={() => edit('')}>
                  <X />
                  Очистить
                </button>
              )}
            </div>
            <div className={'field' + (error && !retry ? ' invalid' : '')}>
              <textarea
                id="transcript"
                ref={input}
                value={text}
                readOnly={loading}
                placeholder="Вставьте текст встречи сюда…"
                aria-invalid={!!error && !retry}
                onChange={(e) => edit(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault()
                    void run()
                  }
                }}
              />
              <div className="tools">
                <input
                  hidden
                  type="file"
                  ref={fileInput}
                  accept=".txt,text/plain"
                  onChange={(e) => {
                    void importText(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
                <button
                  className="flat"
                  disabled={loading}
                  onClick={() => fileInput.current?.click()}
                >
                  <Paperclip />
                  Загрузить .txt
                </button>
                <span className={count(text) > limit ? 'danger' : ''}>
                  {count(text).toLocaleString('ru-RU')} / 40 000
                </span>
              </div>
            </div>
            {error && (
              <p role="alert" className="danger flex gap-2 mt-4">
                <AlertCircle />
                {error}
              </p>
            )}
            <div className="actions">
              <span className="privacy">
                <LockKeyhole />
                Текст не хранится на сервере Meetly
              </span>
              <button className="primary" onClick={run} disabled={loading}>
                {loading ? (
                  <>
                    <LoaderCircle className="animate-spin" />
                    Подводим итоги…
                  </>
                ) : (
                  <>
                    <Sparkles />
                    {retry ? 'Попробовать снова' : 'Подвести итоги'}
                  </>
                )}
              </button>
            </div>
          </section>
        )}
        {storageError && (
          <p role="alert" className="danger mt-4">
            Не удалось обновить историю в браузере.
          </p>
        )}
        <p className="foot">
          {meeting
            ? 'Итоги составлены с помощью DeepSeek'
            : 'При обработке текст отправляется в DeepSeek'}
        </p>
      </main>
      <dialog ref={dialog} aria-labelledby="history-title">
        <div className="flex items-center justify-between">
          <h2 id="history-title">
            <History />
            История встреч
          </h2>
          <button className="theme" aria-label="Закрыть" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <label className="remember">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => {
              setRemember(e.target.checked)
              try {
                localStorage.setItem('meetly.remember', e.target.checked ? 'on' : 'off')
              } catch {
                setStorageError(true)
              }
            }}
          />
          Сохранять последние 10 встреч в этом браузере
        </label>
        {!history.length && <p className="empty">Здесь появятся итоги ваших встреч.</p>}
        {history.map((item) => (
          <div className="entry" key={item.id}>
            <button
              className="open"
              onClick={() => {
                setMeeting(item)
                dialog.current?.close()
                window.scrollTo(0, 0)
              }}
            >
              <small>{new Date(item.id).toLocaleString('ru-RU')}</small>
              <span className="line-clamp-2">{item.summary}</span>
            </button>
            <button
              className="theme"
              aria-label="Удалить встречу"
              onClick={() => updateHistory(history.filter((m) => m.id !== item.id))}
            >
              <Trash2 />
            </button>
          </div>
        ))}
      </dialog>
    </div>
  )
}
export default App
