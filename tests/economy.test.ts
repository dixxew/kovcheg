import { test } from 'node:test'
import assert from 'node:assert/strict'
import { kinds, layout, project, system, terraceIds } from '../src/economy'
import {
  advance,
  build,
  cancelWorks,
  commission,
  decide,
  fresh,
  pending,
  rules,
  setMode,
  setPolicy,
  stats,
  sync,
} from '../src/world'
import { restore } from '../src/save'

test('Старая долина получает рабочие сектора без изменения баланса и времени', () => {
  const w = fresh(71)
  build(w, 6, 1)
  advance(w, rules.build)
  const raw = JSON.parse(JSON.stringify(w))
  for (const key of ['works', 'materials', 'science', 'sectors', 'policies'])
    delete raw[key]
  const loaded = restore(JSON.stringify(raw))
  assert.deepEqual(loaded, w)
  assert.equal(kinds(loaded).length, 56)
  assert.equal(kinds(loaded)[48], 1)
  assert.equal(loaded.land[0], 0)
})
test('Смена режима теплиц отражается на земле, воде и энергопотреблении', () => {
  const w = fresh()
  const initial = system(w)
  const [a, b] = [32, 33]
  setMode(w, a, 2)
  setMode(w, b, 2)
  const next = system(w)
  assert.equal(next.food - initial.food, 6)
  assert.equal(next.thirst - initial.thirst, 60)
  assert.equal(next.load - initial.load, 4)
  assert.equal(stats(w).fields, 2)
  assert.equal(w.log[w.roots[0]].sector, b)
  decide(w, 0, 1)
  setMode(w, b, 1)
  assert.equal(w.land[0], -1)
  assert.equal(w.flood, 0)
  assert.deepEqual(restore(JSON.stringify(w)), w)
})
test('Переустройство блокирует бригаду, отмена возвращает ресурсы и исходный сектор', () => {
  const w = fresh()
  commission(w, 0, 2)
  assert.equal(kinds(w)[0], -1)
  assert.equal(w.materials, 116)
  build(w, 6, 1)
  assert.equal(w.job, null)
  commission(w, 1, 6)
  assert.equal(w.works?.id, 0)
  const loaded = restore(JSON.stringify(w))
  cancelWorks(loaded)
  cancelWorks(loaded)
  assert.equal(loaded.materials, 160)
  assert.equal(kinds(loaded)[0], layout[0])
  for (const id of terraceIds) commission(loaded, id, 0)
  assert.equal(loaded.works, null)
})
test('Этапы перестройки завершаются один раз и одинаково по часам или одним шагом', () => {
  const w = fresh(0)
  commission(w, 6, 1)
  const other = restore(JSON.stringify(w))
  const duration = w.works!.duration
  sync(w, duration - 1)
  assert.equal(kinds(w)[6], -1)
  sync(w, duration)
  assert.equal(kinds(w)[6], 1)
  for (let i = 1; i <= 180; i++) sync(w, i * rules.day)
  sync(other, 180 * rules.day)
  assert.deepEqual(w, other)
  assert.equal(system(w).food, 46.8)
  assert.equal(stats(w).fields, 1)
  assert.equal(w.log.filter((e) => e.text.includes('Сектор открыт')).length, 1)
})
test('Жильё защищено от выселения, а третий уровень требует исследований', () => {
  const w = fresh()
  assert.match(project(w, 24, 3).why, /переселения/)
  commission(w, 24, 3)
  assert.equal(w.works, null)
  commission(w, 24, 2)
  advance(w, rules.build)
  assert.equal(stats(w).capacity, 5150)
  assert.match(project(w, 24, 2).why, /исследований/)
  advance(w, rules.day * 10)
  commission(w, 24, 2)
  advance(w, rules.build)
  assert.equal(stats(w).capacity, 5300)
  assert.match(project(w, 24, 2).why, /максимальный/)
  assert.equal(w.science, 11.4)
})
test('Грузовой дефицит расходует склад и включает экстренные поставки', () => {
  const w = fresh()
  for (const id of [0, 1, 2, 7]) setMode(w, id, 0)
  assert.equal(system(w).dailyFood, -2)
  w.stock = 2
  advance(w, 2 * rules.day)
  assert.equal(w.stock, 0)
  assert.equal(system(w).shortage, 1)
  assert.ok(w.flags.includes('backup'))
  assert.equal(w.people, 5000)
  setMode(w, 0, 2)
  assert.equal(system(w).shortage, 0)
})
test('Городские правила меняют скорость заселения, спрос и выпуск', () => {
  const w = fresh()
  build(w, 6, 2)
  advance(w, rules.build)
  setPolicy(w, 0, 0)
  advance(w, rules.day)
  assert.equal(w.people, 5000)
  setPolicy(w, 0, 2)
  advance(w, rules.day)
  assert.equal(w.people, 5030)
  const s = system(w)
  setPolicy(w, 1, 0)
  assert.equal(system(w).load, s.load - 4)
  setPolicy(w, 2, 2)
  assert.ok(system(w).research > s.research)
  assert.ok(system(w).production < s.production)
  assert.deepEqual(restore(JSON.stringify(w)), w)
})
test('Решение по лаборатории применяется однократно', () => {
  const w = fresh()
  advance(w, 20 * rules.day)
  decide(w, 0, 1)
  assert.equal(pending(w), 3)
  const initial = system(w).happy
  decide(w, 3, 1)
  decide(w, 3, 1)
  assert.equal(system(w).happy, initial + 3)
  assert.equal(pending(w), -1)
})
test('При загрузке нельзя подменить цену, уровень или назначение особой террасы', () => {
  const w = fresh()
  commission(w, 0, 1)
  const raw = JSON.stringify(w)
  for (const edit of [
    (x: typeof w) => (x.works!.cost = 0),
    (x: typeof w) => (x.sectors[48].kind = 1),
    (x: typeof w) => (x.sectors[0].level = 4),
    (x: typeof w) => (x.works!.id = 1),
  ]) {
    const fake = JSON.parse(raw)
    edit(fake)
    assert.throws(() => restore(JSON.stringify(fake)))
  }
})

test('Ферма на террасе сохраняет уровни, режим и единственный урожай', () => {
  const w = fresh(0)
  build(w, 6, 1)
  advance(w, rules.build)
  assert.equal(system(w).food, 42)
  assert.equal(w.sectors[48].kind, 1)
  const legacy = structuredClone(w)
  legacy.sectors[48].kind = -1
  assert.deepEqual(restore(JSON.stringify(legacy)), w)
  commission(w, 48, 4)
  assert.equal(w.works, null)
  commission(w, 48, 1)
  assert.deepEqual(restore(JSON.stringify(w)), w)
  advance(w, 24000)
  assert.equal(system(w).food, 48)
  setMode(w, 48, 2)
  assert.equal(system(w).food, 57)
  assert.equal(stats(w).fields, 0)
  w.science = 40
  commission(w, 48, 1)
  advance(w, 36000)
  assert.equal(system(w).food, 66)
  assert.equal(w.sectors[48].level, 3)
  assert.deepEqual(restore(JSON.stringify(w)), w)
})

test('Работников хватает на обычный режим, нехватка снижает выпуск', () => {
  const w = fresh()
  const initial = system(w)
  assert.equal(initial.staff.available, 2500)
  assert.deepEqual(initial.staff.assigned, initial.staff.jobs)
  for (const s of w.sectors) if (s.kind >= 0) s.mode = 2
  const { staff, production, research } = system(w)
  assert.ok(staff.required > staff.available)
  assert.equal(
    staff.assigned.reduce((a, b) => a + b, 0),
    staff.available,
  )
  assert.ok(staff.assigned.every((v, i) => v <= staff.jobs[i]))
  assert.ok(production < 1 + (initial.production - 1) * 1.5)
  assert.ok(research < initial.research * 1.5)
})
test('Стаж смены, остановка, возврат к работе и история за месяц', () => {
  const w = fresh(0)
  advance(w, 31 * rules.day)
  assert.equal(w.history.length, 30)
  assert.equal(w.practice[32], 30)
  assert.equal(system(w).food, 39)
  setMode(w, 32, 3)
  assert.equal(system(w).staff.jobs[32], 0)
  assert.equal(system(w).food, 31.2)
  assert.equal(w.practice[32], 15)
  advance(w, 3 * rules.day)
  assert.equal(w.practice[32], 15)
  setMode(w, 32, 1)
  assert.equal(w.practice[32], 8)
  assert.equal(w.practice[33], 30)
  assert.deepEqual(restore(JSON.stringify(w)), w)
  setMode(w, 24, 3)
  assert.equal(w.sectors[24].mode, 1)
})
test('Свободная смена распределяется автоматически при нехватке людей', () => {
  const w = fresh(0)
  w.sectors.forEach((s, i) => {
    if (s.kind >= 0) setMode(w, i, 2)
  })
  const before = system(w).staff
  setMode(w, 32, 3)
  const after = system(w).staff
  assert.equal(after.assigned[32], 0)
  assert.ok(after.staffing > before.staffing)
  assert.equal(after.employed, before.employed)
  assert.ok(after.assigned.filter((v, i) => v > before.assigned[i]).length > 20)
  assert.deepEqual(restore(JSON.stringify(w)), w)
})
test('Старая смена с дефицитом сохраняет город при изменении потребности в полях', () => {
  const w = fresh(0)
  w.sectors.forEach((s, i) => {
    if (s.kind === 4) s.level = 3
    if (s.kind >= 0) setMode(w, i, 2)
  })
  const legacy = JSON.parse(JSON.stringify(w))
  delete legacy.practice
  delete legacy.history
  legacy.land = [0, 0, -1]
  legacy.roots = [0, 0, -1]
  const loaded = restore(JSON.stringify(legacy))
  assert.equal(stats(loaded).fields, 2)
  assert.equal(loaded.land[1], -1)
  assert.deepEqual(restore(JSON.stringify(loaded)), loaded)
})
