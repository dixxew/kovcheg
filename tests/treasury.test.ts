import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  fresh,
  advance,
  build,
  buyScience,
  commission,
  cancelWorks,
  rules,
  rush,
  stats,
  sync,
} from '../src/world'
import { restore } from '../src/save'

test('Казна учитывает день только один раз и проверяет лимиты покупок', () => {
  const w = fresh(0)
  sync(w, rules.day)
  sync(w, rules.day)
  assert.equal(w.cash, 344)
  const initial = w.science
  assert.ok(buyScience(w))
  assert.equal(w.science, initial + 30)
  assert.equal(w.cash, 264)
  w.science = 480
  assert.equal(buyScience(w), false)
  assert.equal(w.cash, 264)
  w.cash = 0
  build(w, 9, 1)
  assert.equal(w.job, null)
})
test('Ферма делит бригаду с городом, сохраняется и освобождает землю', () => {
  const w = fresh(0)
  build(w, 9, 1)
  build(w, 6, 1)
  assert.equal(w.cash, 200)
  const saved = restore(JSON.stringify(w))
  sync(saved, rules.build)
  advance(w, rules.build / 2)
  advance(w, rules.build / 2)
  assert.deepEqual(saved, { ...w, stamp: rules.build })
  assert.equal(stats(w).food, 34)
  assert.equal(stats(w).fields, 2)
  build(w, 9, 1)
  assert.equal(w.job, null)
  assert.equal(rush(w), false)
  assert.equal(w.cash, 200)
  build(w, 10, 1)
  assert.ok(rush(w))
  assert.equal(w.cash, 20)
  assert.deepEqual(restore(JSON.stringify(w)).farms, [0, 1])
})
test('Отмена возвращает цену улучшения, ускорение завершает один раз', () => {
  const w = fresh(0)
  commission(w, 32, 1)
  assert.equal(w.cash, 230)
  const saved = restore(JSON.stringify(w))
  cancelWorks(saved)
  assert.equal(saved.cash, 320)
  assert.equal(saved.spent, 0)
  assert.ok(rush(w))
  advance(w, rules.build)
  assert.equal(w.sectors[32].level, 2)
  assert.equal(w.cash, 170)
  assert.equal(w.spent, 150)
})
test('Импорт проверяет бюджет и участки, старые миры получают казну', () => {
  const w = fresh()
  for (const change of [{ cash: -1 }, { farms: [1, 1] }, { farms: [3] }])
    assert.throws(() => restore(JSON.stringify({ ...w, ...change })))
  assert.deepEqual(
    restore(
      JSON.stringify({
        ...w,
        farms: undefined,
        spent: undefined,
        cash: undefined,
      }),
    ),
    w,
  )
})
