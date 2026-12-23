import { expect, test } from 'vitest'
import { validate, markdown } from './meeting'

test('rejects whitespace and counts Unicode code points', () => {
  expect(validate(' \t\n ')).toBeTruthy()
  expect(validate('😀'.repeat(40000))).toBe('')
  expect(validate('я'.repeat(40001))).toBeTruthy()
})

test('exports an explicit empty state', () => {
  expect(markdown({ summary: 'Разговор', tasks: [] })).toContain('Задачи не обсуждались.')
})

test('omits missing metadata and includes checklist progress', () => {
  const result = markdown({
    summary: 'Релиз в пятницу',
    tasks: [
      { title: 'Проверить форму', owner: 'Борис', done: true },
      { title: 'Обновить инструкцию' },
    ],
  })
  expect(result.split('## Задачи')[1].trim()).toBe(
    '- [x] Проверить форму — Борис\n- [ ] Обновить инструкцию',
  )
})
