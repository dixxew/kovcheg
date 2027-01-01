import { test } from 'node:test'
import assert from 'node:assert/strict'
import { adopt, unavailable } from '../src/research'
import { fresh, stats, advance, rules, stage } from '../src/world'
import { system } from '../src/economy'
import { restore } from '../src/save'
test('Программы оплачиваются один раз, зависят друг от друга и открывают пойму', () => {
  const w = fresh(0)
  w.science = 400
  assert.match(unavailable(w, 2), /Ловцы тумана/)
  adopt(w, 2)
  assert.equal(w.science, 400)
  adopt(w, 1)
  adopt(w, 1)
  assert.equal(w.science, 360)
  assert.equal(system(w).water, 1320)
  adopt(w, 2)
  assert.equal(stats(w).fields, 2)
  assert.equal(stage(w, 0), 1)
  advance(w, rules.day * 5)
  assert.deepEqual(restore(JSON.stringify(w)), w)
})
