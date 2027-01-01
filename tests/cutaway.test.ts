import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  visible,
  toggleFloor,
  floorOf,
  floorForSector,
  sectorAngle,
} from '../src/cutaway'
test('Одиночный осмотр не сбрасывает скрытые этажи', () => {
  const hidden = new Set([2, 4, 5])
  assert.deepEqual(visible(0, hidden), [1, 3, 6, 7])
  assert.deepEqual(visible(2, hidden), [2])
  assert.deepEqual(visible(0, hidden), [1, 3, 6, 7])
  for (const n of [1, 3, 6]) toggleFloor(hidden, n)
  assert.equal(toggleFloor(hidden, 7), false)
  assert.deepEqual(visible(0, hidden), [7])
})
test('Адреса секторов террас совпадают с моделью здания', () => {
  for (const [i, id] of [48, 39, 31].entries())
    assert.equal(floorForSector(id), floorOf(6 + i))
  for (let i = 0; i < 56; i++) {
    assert.equal(Math.floor((sectorAngle(i) * 4) / Math.PI), i % 8)
    assert.equal(floorForSector(i), Math.floor(i / 8) + 1)
  }
})
