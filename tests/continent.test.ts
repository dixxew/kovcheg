import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  borrow,
  relief,
  provision,
  type Campaign,
  conditions,
  founding,
  type Job,
  local,
  monthMs,
  network,
  order,
  rearrange,
  resettle,
  restoreCampaign,
  settle,
  start,
  study,
  syncCampaign,
} from '../src/continent'

function nextMonth(g: Campaign) {
  advance(g, monthMs - g.part)
}

function waitFor(g: Campaign, ready: () => boolean, goal: string) {
  for (let months = 0; months <= 120; months++) {
    if (ready()) return
    nextMonth(g)
  }
  const unmet = conditions(g, g.current)
    .filter(([ok]) => !ok)
    .map(([, text]) => text)
  assert.fail(
    `Город ${g.current + 1}, месяц ${g.month}, цель «${goal}». ${unmet.join(', ')}`,
  )
}

function build(g: Campaign, type: Job['type'], id = 0, kind = 0) {
  const city = g.cities[g.current]
  waitFor(
    g,
    () => {
      const error = order(g, type, id, kind)
      if (!error) return true
      assert.match(error, /^Нужно ещё/)
      return false
    },
    `строительство ${type} ${id}`,
  )
  assert.ok(city.job)
  advance(g, city.job.left)
  assert.equal(city.job, null)
}

function firstFloor(g: Campaign) {
  build(g, 'floor')
  for (const [id, kind] of [3, 9, 1, 2, 4, 10, 2, 0].entries())
    build(g, 'room', id, kind)
}

test('Этаж открывает восемь площадок и заселяется точно в момент сдачи', () => {
  const g = start(0)
  assert.ok(order(g, 'room', 0, 3))
  assert.ok(settle(g))
  assert.equal(order(g, 'floor'), '')
  assert.ok(order(g, 'floor'))
  assert.equal(g.cash, 940)
  advance(g, 7999)
  assert.equal(local(g, 0).n, 0)
  assert.equal(g.cities[0].job?.left, 1)
  advance(g, 1)
  assert.equal(local(g, 0).n, 50)
  assert.equal(g.cities[0].floors, 1)
  assert.ok(order(g, 'room', 8, 3))
  assert.ok(order(g, 'room', -1, 3))
  assert.ok(order(g, 'monument'))
  for (let level = 1; level <= 3; level++) {
    build(g, 'room', 7, 3)
    assert.equal(g.cities[0].rooms[7]?.level, level)
  }
  const before = structuredClone(g)
  assert.ok(order(g, 'room', 7, 3))
  assert.ok(order(g, 'room', 7, 4))
  assert.deepEqual(g, before)
})

test('Переезд сохраняет уровень, а занятое жильё нельзя отключить или снести', () => {
  const g = start(0)
  build(g, 'floor')
  for (const [id, kind] of [3, 9, 1, 2].entries()) build(g, 'room', id, kind)
  build(g, 'room', 3, 2)
  nextMonth(g)
  assert.ok(local(g, 0).n > 50)
  const before = structuredClone(g)
  assert.ok(rearrange(g, 3, 'toggle'))
  assert.ok(rearrange(g, 3, 'remove'))
  assert.ok(rearrange(g, 3, 0))
  assert.ok(rearrange(g, 3, 8))
  assert.deepEqual(g, before)
  assert.equal(rearrange(g, 3, 7), '')
  assert.equal(g.cities[0].rooms[3], null)
  assert.deepEqual(g.cities[0].rooms[7], before.cities[0].rooms[3])
  build(g, 'room', 3, 2)
  assert.equal(rearrange(g, 7, 'remove'), '')
  assert.ok(local(g, 0).capacity >= local(g, 0).n)
})

test('После загрузки офлайн-расчёт совпадает с пошаговым и не дублирует месяцы', () => {
  const g = start(0)
  firstFloor(g)
  assert.equal(order(g, 'site', 1), '')
  advance(g, 3000)
  const saved = restoreCampaign(JSON.stringify(g))
  assert.ok(saved)
  assert.deepEqual(saved, g)
  const now = 5 * monthMs + 1234
  syncCampaign(saved, now)
  for (let i = 0; i < 5; i++) advance(g, monthMs)
  advance(g, 1234)
  assert.deepEqual(saved, { ...g, time: now })
  syncCampaign(saved, now - 1000)
  syncCampaign(saved, now)
  assert.deepEqual(saved, { ...g, time: now })
  saved.paused = true
  syncCampaign(saved, now + monthMs)
  saved.paused = false
  syncCampaign(saved, now + monthMs)
  assert.deepEqual(saved, { ...g, time: now + monthMs })
})

test('Шесть городов достигают автономности и открывают все монументы без субсидий', () => {
  const g = start(0)
  for (let i = 0; i < 6; i++) {
    if (i > 0) {
      waitFor(
        g,
        () => g.cash >= founding[i] + 1000,
        'накопить на основание и застройку',
      )
      assert.equal(settle(g), '')
    }
    assert.equal(g.current, i)
    const city = g.cities[i]
    if (i > 0) city.grain = 0
    firstFloor(g)
    build(g, 'site', 1)
    for (let level = 2; level <= 3; level++) {
      for (const id of [1, 2, 0, 4]) build(g, 'room', id, city.rooms[id]!.kind)
    }
    for (let k = 0; k < 4; k++) {
      waitFor(g, () => study(g, k) === '', `изучить технологию ${k + 1}`)
    }
    build(g, 'floor')
    build(g, 'room', 8, 9)
    build(g, 'room', 9, 1)
    build(g, 'room', 10, 2)
    build(g, 'room', 11, 2)
    waitFor(g, () => city.certified, 'автономность')
    assert.equal(city.stable, 3)
    assert.equal(g.won, false)
    while (city.floors < i + 2) build(g, 'floor')
    const kind = [11, 9, 5, 3, 8, 0][i]
    const existing = city.rooms.findIndex((v) => v?.kind === kind)
    const slot = existing < 0 ? 12 : existing
    while ((city.rooms[slot]?.level ?? 0) < 2) build(g, 'room', slot, kind)
    build(g, 'monument')
    assert.ok(city.monument)
    assert.ok(order(g, 'monument'))
  }
  assert.equal(g.cities.length, 6)
  assert.ok(g.cities.every((c) => c.monument && c.certified))
  assert.ok(g.won)
  assert.ok(settle(g))
  assert.ok(network(g).net > 0)
  assert.deepEqual(restoreCampaign(JSON.stringify(g)), g)
})

test('Дефицит прерывает серию автономности, нужны три новых успешных месяца подряд', () => {
  const g = start(0)
  firstFloor(g)
  build(g, 'site', 1)
  build(g, 'room', 1, 9)
  build(g, 'room', 2, 1)
  nextMonth(g)
  assert.equal(study(g, 0), '')
  const city = g.cities[0]
  waitFor(g, () => city.stable === 2, 'два успешных месяца')
  assert.ok(settle(g))
  assert.equal(rearrange(g, 0, 'toggle'), '')
  nextMonth(g)
  assert.equal(city.stable, 0)
  assert.equal(rearrange(g, 0, 'toggle'), '')
  for (let month = 1; month <= 3; month++) {
    nextMonth(g)
    assert.equal(city.stable, month)
    assert.equal(city.certified, month === 3)
  }
  assert.ok(order(g, 'monument'))
})

test('Основная смена остаётся в городе при переселении работников и специалистов', () => {
  const g = start(0)
  firstFloor(g)
  const city = g.cities[0]
  assert.ok(resettle(g, true))
  assert.ok(resettle(g, false))
  advance(g, monthMs * 3)
  const { workers, experts } = city
  assert.equal(resettle(g, false), '')
  assert.equal(resettle(g, true), '')
  assert.equal(city.workers, workers - 10)
  assert.equal(city.experts, experts - 10)
})

test('Кредит выдаётся один раз до погашения, на 60-м месяце долг закрывается', () => {
  const g = start(0)
  assert.equal(borrow(g), '')
  assert.ok(borrow(g))
  assert.equal(g.cash, 1300)
  nextMonth(g)
  assert.equal(g.cash, 1292)
  assert.equal(g.debt, 295)
  advance(g, 58 * monthMs)
  assert.equal(g.term, 1)
  assert.ok(borrow(g))
  nextMonth(g)
  assert.equal(g.debt, 0)
  assert.equal(g.term, 0)
  assert.ok(Math.abs(g.cash - 908.5) < 1e-8)
  assert.equal(borrow(g), '')
})

test('Офлайн учитывает максимум семь суток и не возвращает пропущенное при повторном входе', () => {
  const g = start(0)
  const day = 86_400_000
  syncCampaign(g, day * 8)
  assert.equal(g.month, (7 * day) / monthMs)
  assert.equal(g.time, day * 8)
  syncCampaign(g, day * 8 + monthMs / 5, 5)
  assert.equal(g.month, (7 * day) / monthMs + 1)
})

test('Загрузка отклоняет неверный город, невозможную стройку и исследование без предков', () => {
  const g = start(0)
  assert.equal(order(g, 'floor'), '')
  const city = g.cities[0]
  assert.throws(() => restoreCampaign(JSON.stringify({ ...g, current: 1 })))
  assert.throws(() => restoreCampaign(JSON.stringify({ ...g, debt: 100 })))
  assert.throws(() => restoreCampaign(JSON.stringify({ ...g, part: monthMs })))
  for (const invalid of [
    { ...city, workers: 1 },
    { ...city, send: 0 },
    { ...city, job: { ...city.job, left: 8001 } },
    { ...city, studied: [3] },
    { ...city, studied: [0, 0] },
  ]) {
    assert.throws(() =>
      restoreCampaign(JSON.stringify({ ...g, cities: [invalid] })),
    )
  }
})

test('При совпадении сроков сдача этажа предшествует месячному расходу еды', () => {
  const g = start(0)
  advance(g, monthMs - 8000)
  assert.equal(order(g, 'floor'), '')
  advance(g, 8000)
  assert.equal(g.month, 1)
  assert.equal(g.part, 0)
  assert.equal(g.cities[0].food, 250)
  assert.equal(g.cities[0].job, null)
})

test('Седьмой этаж последний, при нехватке средств заказ сохраняет казну', () => {
  const g = start(0)
  firstFloor(g)
  build(g, 'site', 1)
  build(g, 'room', 1, 9)
  build(g, 'room', 2, 1)
  build(g, 'floor')
  const cash = g.cash
  assert.match(order(g, 'floor'), /Нужно ещё/)
  assert.equal(g.cash, cash)
  assert.equal(g.cities[0].job, null)
  for (let floor = 3; floor <= 7; floor++) build(g, 'floor')
  assert.equal(g.cities[0].floors, 7)
  assert.match(order(g, 'floor'), /Предел/)
  build(g, 'room', 55, 11)
  assert.ok(order(g, 'room', 56, 11))
})

test('Бригады работают параллельно, а грузовой маршрут требует двух терминалов', () => {
  const g = start(0)
  firstFloor(g)
  build(g, 'site', 1)
  build(g, 'room', 1, 9)
  build(g, 'room', 2, 1)
  nextMonth(g)
  assert.equal(study(g, 0), '')
  waitFor(
    g,
    () => g.cities[0].certified && g.cash >= 800,
    'подготовка второго города',
  )
  assert.equal(order(g, 'floor'), '')
  assert.equal(settle(g), '')
  build(g, 'floor')
  assert.equal(g.cities[0].job?.left, 4000)
  build(g, 'room', 0, 5)
  assert.equal(g.cities[0].floors, 2)
  g.current = 0
  g.cities[0].send = 1
  assert.equal(network(g).cities[1].received, 0)
  build(g, 'room', 8, 5)
  const [sender, receiver] = network(g).cities
  assert.equal(receiver.received, 50)
  assert.equal(sender.sent, receiver.received)
  assert.equal(receiver.balance, 0)
  assert.equal(rearrange(g, 8, 'toggle'), '')
  assert.equal(network(g).cities[1].received, 0)
})

test('Дорогая аренда снижает приток рабочих, дачи восстанавливают доступность', () => {
  const g = start(0)
  firstFloor(g)
  const c = g.cities[0]
  c.rent = 2
  const before = local(g, 0)
  build(g, 'site', 0)
  const after = local(g, 0)
  assert.ok(after.incoming > before.incoming)
  assert.equal(after.talent, before.talent)
  c.admit = false
  assert.equal(local(g, 0).incoming, 0)
})
test('Резерв покупается за 100 млн и хранится при нехватке складов', () => {
  const g = start(0)
  build(g, 'floor')
  const c = g.cities[0]
  assert.equal(provision(g), '')
  assert.equal(g.cash, 840)
  assert.equal(c.food, 900)
  nextMonth(g)
  assert.equal(c.food, 850)
})
test('Аванс помогает при пустой казне, долг учитывается при загрузке', () => {
  const g = start(0)
  borrow(g)
  g.cash = 0
  assert.equal(relief(g), '')
  assert.ok(relief(g))
  assert.equal(g.debt, 450)
  assert.equal(restoreCampaign(JSON.stringify(g)).cash, 150)
})
