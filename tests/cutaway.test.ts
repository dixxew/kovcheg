import { test } from 'node:test'
import assert from 'node:assert/strict'
import { floorOf, level, visible, pick } from '../src/cutaway'
import { fresh, build, advance, rules } from '../src/world'
test('Одиночный осмотр не сбрасывает скрытые этажи', () => {
  const state = { solo: 0, hidden: new Set([2, 4, 5]), angle: 23 }
  assert.deepEqual(visible(state), [1, 3, 6, 7])
  state.solo = 2
  assert.deepEqual(visible(state), [2])
  state.solo = 0
  assert.deepEqual(visible(state), [1, 3, 6, 7])
})
test('Террасы и пристройки остаются на своих этажах при застройке', () => {
  const w = fresh()
  for (const i of [6, 7, 8]) {
    const sectors = () => level(w, floorOf(i)).sectors
    assert.equal(sectors().at(-1)?.kind, -1)
    build(w, i, 1)
    assert.match(sectors().at(-1)!.title, /Стройка/)
    advance(w, rules.build)
    assert.equal(sectors().at(-1)?.kind, 1)
  }
  for (let i = 0; i < 9; i++)
    assert.ok(level(w, floorOf(i)).sectors.some((s) => s.site === i))
})
test('Попадание в проекцию учитывает перекрывающиеся поверхности', () => {
  const a = {
    floor: 3,
    sector: 0,
    points: [
      [0, 2],
      [5, 0],
      [10, 2],
      [5, 4],
    ] as [number, number][],
  }
  assert.equal(pick([a], 0, 0), undefined)
  assert.equal(pick([a, { ...a, floor: 4 }], 5, 2)?.floor, 4)
})
