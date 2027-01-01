import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cost, goods, quote, repayment } from '../src/exchange'
import { discoveries, prerequisite } from '../src/discoveries'

function profit(good: number, volume: number) {
  return volume * (quote(good, volume) - cost(good))
}

function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≠ ${expected}`)
}

test('Зерно дешевеет по общему объёму поставок, включая дробные партии', () => {
  close(profit(0, 40), 26)
  close(profit(0, 80), 4)
  close(profit(0, 120), -40)
  const exports = [34.5, 5.5, 20, 20]
  const total = exports.reduce((sum, volume) => sum + volume, 0)
  const margin = quote(0, total) - cost(0)
  close(
    exports.reduce((sum, volume) => sum + volume * margin, 0),
    4,
  )
})

test('У каждого товара цена непрерывно снижается, при избытке возникает убыток', () => {
  assert.equal(goods.length, 6)
  for (const good of goods.keys()) {
    assert.ok(quote(good, 0) > cost(good))
    assert.ok(quote(good, 20) > quote(good, 20.25))
    assert.ok(quote(good, 20.25) > quote(good, 21))
    assert.ok(quote(good, 200) > 0 && profit(good, 200) < 0)
    if (good === 0) continue
    for (let volume = 20; volume <= 40; volume += 0.5) {
      assert.ok(profit(good, volume) >= 35 && profit(good, volume) <= 90)
    }
  }
})

test('Сеть из шести городов финансирует расширение за счёт местных товаров', () => {
  // Долина оставляет в резерве 600 из начальной тысячи. Новые города
  // сразу продают по 30 партий. Считаем только экспорт, без городских расходов.
  let reserve = 1000
  let income = profit(0, 40)
  const months: number[] = []
  for (const [i, funding] of [400, 650, 1000, 1500, 2100].entries()) {
    const wait = Math.max(0, Math.ceil((funding - reserve) / income))
    months.push(wait)
    reserve += wait * income - funding
    income += profit(i + 1, 30)
  }
  assert.deepEqual(months, [0, 1, 7, 8, 7])
  close(income, 361.13461538461536)
  assert.ok(income - profit(0, 40) + profit(0, 120) < 300)
})

test('За 24 платежа возвращается весь долг, проценты уменьшаются вместе с остатком', () => {
  let debt = 400
  let paidInterest = 0
  for (let months = 24; months > 0; months--) {
    const { principal, interest } = repayment(debt, months)
    close(principal, 400 / 24)
    close(interest, debt * 0.01)
    debt -= principal
    paidInterest += interest
  }
  close(debt, 0)
  close(paidInterest, 50)
  assert.deepEqual(repayment(0, 0), { principal: 0, interest: 0 })
  assert.deepEqual(repayment(3.5, 1), { principal: 3.5, interest: 0.035 })
})

test('Профильный выпуск открывает две независимые ветви и общую сетевую технологию', () => {
  assert.equal(discoveries.length, goods.length)
  assert.equal(
    new Set(discoveries.flat().map((d) => d.name)).size,
    goods.length * 4,
  )
  for (const [region, branch] of discoveries.entries()) {
    assert.ok(branch[0].effect.includes(goods[region]))
    assert.deepEqual(
      branch.map((d) => d.parents),
      [[], [0], [0], [1, 2]],
    )
    assert.deepEqual(
      branch.map((d) => d.requirement),
      [10, 30, 50, 100],
    )
    for (const [i, tech] of branch.entries()) {
      const { parents, science, requirement } = tech
      assert.equal(science, [5, 10, 15, 30][i] + region)
      assert.equal(prerequisite(region, i, parents, science, requirement), '')
      assert.match(
        prerequisite(region, i, parents, science, requirement - 0.01),
        /партий/,
      )
      assert.match(
        prerequisite(region, i, parents, science - 1, requirement),
        /науки/,
      )
      assert.equal(
        prerequisite(region, i, [...parents, i], science, requirement),
        'Уже изучено',
      )
      for (const missing of parents) {
        const known = parents.filter((p) => p !== missing)
        assert.ok(
          prerequisite(region, i, known, science, requirement).includes(
            branch[missing].name,
          ),
        )
      }
    }
  }
})
