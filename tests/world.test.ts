import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  build,
  decide,
  fresh,
  pending,
  reason,
  rules,
  stage,
  stats,
  sync,
} from '../src/world'
import { restore } from '../src/save'
const day = rules.day
function city(kind = 1) {
  const w = fresh(0)
  build(w, 6, kind)
  advance(w, rules.build)
  return w
}
test('Поставки покрывают дефицит. Избыток поступает на склад', () => {
  const w = fresh()
  assert.deepEqual(stats(w), {
    capacity: 5000,
    power: 60,
    load: 48,
    food: 30,
    need: 50,
    imports: 20,
    fields: 3,
    happy: 72,
  })
  advance(w, day)
  assert.equal(w.stock, 300)
  for (const i of [6, 7]) {
    build(w, i, 1)
    advance(w, rules.build)
  }
  advance(w, day)
  assert.equal(w.stock, 304.3)
  assert.equal(stats(w).fields, 0)
  assert.ok(stats(w).load > stats(w).power)
  build(w, 3, 3)
  advance(w, rules.build)
  assert.ok(stats(w).load < stats(w).power)
})
test('Одна бригада и ровно одно завершение после загрузки', () => {
  let w = fresh()
  build(w, 6, 0)
  advance(w, rules.build - 1)
  assert.match(reason(w, 6, 1), /занята/)
  build(w, 6, 1)
  assert.equal(w.slots.length, 0)
  w = restore(JSON.stringify(w))
  advance(w, 1)
  assert.deepEqual(w.slots, [0])
  advance(w, day * 100)
  assert.deepEqual(w.slots, [0])
  assert.equal(w.log.filter((e) => e.text.includes('завершены')).length, 1)
  assert.equal(stats(w).happy, 91)
})
test('Без земли нет предложения. Восстановление ждёт решения и приводит цапель', () => {
  assert.equal(pending(city(2)), -1)
  const w = city()
  assert.equal(stats(w).fields, 1)
  advance(w, day * 360)
  assert.equal(pending(w), 0)
  assert.equal(stage(w, 0), 1)
  decide(w, 0, 1)
  advance(w, day * 179)
  assert.equal(stage(w, 0), 3)
  assert.ok(!w.log.some((e) => e.text.includes('цапли')))
  advance(w, day)
  assert.ok(w.log.some((e) => e.text.includes('цапли') && e.root === 1))
  advance(w, day * 90)
  assert.equal(stage(w, 0), 4)
  assert.deepEqual(restore(JSON.stringify(w)), w)
})
test('Жильё увеличивает спрос, рост безопасно останавливается', () => {
  const w = city(2)
  advance(w, day * 90)
  assert.equal(w.people, 5600)
  assert.equal(stats(w).imports, 17)
  build(w, 1, 1)
  advance(w, day * 30)
  assert.ok(w.people === 5600)
})
test('Пауза, дробный шаг, повторное открытие, откат часов и предел отсутствия', () => {
  const w = fresh(10)
  w.paused = true
  sync(w, day + 10)
  assert.equal(w.day, 0)
  w.paused = false
  sync(w, day + 25)
  sync(w, 0)
  sync(w, day + 25)
  assert.equal(w.part, 15)
  sync(w, day + 25 + rules.absence * 2)
  assert.equal(w.day, 2520)
  assert.equal(w.part, 15)
  const next = restore(JSON.stringify(w))
  sync(next, w.stamp)
  assert.deepEqual(w, next)
})
test('Одинаковые шаги в открытой вкладке и одним пересчётом', () => {
  const w = fresh(0)
  build(w, 6, 2)
  const other = structuredClone(w)
  for (let t = 1000; t <= 60 * day; t += 1000) sync(w, t)
  sync(other, 60 * day)
  assert.deepEqual(w, other)
})
test('Импорт отклоняет несовместимые и повреждённые состояния', () => {
  const w = city()
  for (const changes of [
    { version: 2 },
    { part: day },
    { slots: [9] },
    { land: [] },
    { job: { left: 0 } },
    { stock: -1 },
    { people: 7000 },
    { log: [{}] },
  ])
    assert.throws(() => restore(JSON.stringify({ ...w, ...changes })))
})
test('Даже позднее решение даёт отложенный результат, отказ меняет исход', () => {
  const w = city(0)
  advance(w, day * 120)
  decide(w, 0, 1)
  decide(w, 1, 1)
  decide(w, 2, 1)
  advance(w, day * 29)
  assert.ok(!w.flags.includes('school'))
  advance(w, day)
  assert.ok(w.flags.includes('school'))
  advance(w, day * 8)
  assert.ok(w.flags.includes('play'))
  const dry = city()
  decide(dry, 0, 2)
  advance(dry, day * 270)
  assert.equal(stage(dry, 0), 4)
  assert.ok(!dry.log.some((e) => e.text.includes('цапли')))
})
