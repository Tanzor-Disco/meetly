export interface Task {
  title: string
  owner?: string
  deadline?: string
  done?: boolean
}
export interface Minutes {
  summary: string
  tasks: Task[]
}
export interface Meeting extends Minutes {
  id: number
  text: string
}

export const example = `Аня: Давайте выпустим первую версию в пятницу. Я подготовлю макет.
Борис: Согласен. Я проверю форму регистрации и отправлю отчёт до четверга.
Лена: Отлично, тогда в пятницу после запуска соберём обратную связь. Составить список вопросов для пользователей тоже нужно, пока без ответственного.`

export const limit = 40000
export const count = (text: string) => Array.from(text).length

export function validate(text: string) {
  if (!text.trim()) return 'Введите текст встречи или вставьте пример.'
  if (count(text) > limit) return 'Сократите текст до 40 000 символов.'
  return ''
}

export function markdown({ summary, tasks }: Minutes) {
  return [
    '## Резюме встречи',
    '',
    summary,
    '',
    '## Задачи',
    '',
    ...(tasks.length
      ? tasks.map((t) => {
          const line = [t.title, t.owner, t.deadline].filter(Boolean).join(' — ')
          return `- [${t.done ? 'x' : ' '}] ${line}`
        })
      : ['Задачи не обсуждались.']),
  ].join('\n')
}

export async function summarize(text: string): Promise<Minutes> {
  let response: Response
  try {
    response = await fetch('/api/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(75000),
    })
  } catch {
    throw new Error('Сервер не ответил. Проверьте подключение и повторите запрос.')
  }
  if (response.status === 429) throw new Error('Слишком много запросов. Повторите через минуту.')
  const data = await response.json().catch(() => null)
  if (!response.ok || !data?.summary || !Array.isArray(data.tasks)) {
    throw new Error(data?.error || 'Не удалось получить итоги. Попробуйте ещё раз.')
  }
  return data
}

const historyKey = 'meetly.history.v1'
export function readHistory(): Meeting[] {
  try {
    const items = JSON.parse(localStorage.getItem(historyKey) || '[]')
    if (Array.isArray(items))
      return items.filter(
        (m) =>
          typeof m?.summary === 'string' && typeof m.text === 'string' && Array.isArray(m.tasks),
      )
  } catch {
    /* Storage may be unavailable in a private window. */
  }
  return []
}

export function saveHistory(items: Meeting[]) {
  try {
    localStorage.setItem(historyKey, JSON.stringify(items))
    return true
  } catch {
    return false
  }
}
