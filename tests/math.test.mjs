import assert from 'node:assert/strict'
import test from 'node:test'
import { convert, dose, infusion, parsePositive, weightChange } from '../src/math.ts'

test('parsePositive accepts Persian, Arabic and English decimals', () => {
  for (const raw of ['12.75', ' ۱۲٫۷۵ ', '١٢٫٧٥', '۱۲.۷۵', '12٫75']) {
    assert.equal(parsePositive(raw), 12.75)
  }
  assert.equal(parsePositive('۳'), 3)
  assert.equal(parsePositive('٫۵'), 0.5)
})

test('parsePositive rejects incomplete, ambiguous or non-positive input', () => {
  for (const raw of [
    '', ' ', '.', '۱.', '۰', '٠٫٠٠', '-1', '−۳', '+2', '۱–۲', '2-4', '3/4',
    '۱٬۰۰۰', '1,000', '0,5', '۱/۲', '۱٫۲.۳', '1 2', '1\n2', '1e3', '0x10',
    'Infinity', 'NaN', '3 mg', '9'.repeat(400), '0.' + '0'.repeat(400) + '1',
  ]) assert.equal(parsePositive(raw), null, raw)
})

test('dose preserves fractional results without rounding', () => {
  assert.deepEqual(dose(0.125, 3, 16), { mg: 0.375, ml: 0.0234375 })
})

test('infusion distinguishes hours and minutes, preserving fractional rates', () => {
  assert.deepEqual(infusion(45, 1.5, 15), { mlPerHour: 30, dropsPerMinute: 7.5 })
})

test('weightChange uses the initial weight as the baseline', () => {
  assert.deepEqual(weightChange(40, 50), { grams: 10, percent: 25 })
  assert.deepEqual(weightChange(50, 40), { grams: -10, percent: -20 })
  assert.deepEqual(weightChange(50, 50), { grams: 0, percent: 0 })
})

test('every calculator rejects invalid arguments in each position', () => {
  for (const fn of [dose, infusion, weightChange]) {
    for (let i = 0; i < fn.length; i++) {
      for (const invalid of [0, -1, NaN, Infinity, -Infinity, '2', null, undefined]) {
        const args = Array(fn.length).fill(1)
        args[i] = invalid
        assert.throws(() => fn(...args), RangeError)
      }
    }
  }
})

test('convert handles metric and avoirdupois mass, volume and signed temperatures', () => {
  assert.equal(convert(1, 'kg', 'mcg'), 1e9)
  assert.equal(convert(1, 'mg', 'mcg'), 1000)
  assert.equal(convert(1, 'lb', 'g'), 453.59237)
  assert.equal(convert(16, 'oz', 'lb'), 1)
  assert.equal(convert(1, 'oz', 'g'), 28.349523125)
  assert.equal(convert(1, 'L', 'µL'), 1e6)
  assert.equal(convert(1000, 'µL', 'mL'), 1)
  assert.equal(convert(0, 'mL', 'L'), 0)
  assert.equal(convert(-40, 'F', 'C'), -40)
  assert.equal(convert(-10, 'C', 'F'), 14)
  assert.equal(convert(32, 'F', 'C'), 0)
  assert.equal(convert(100, 'C', 'F'), 212)
  assert.equal(convert(-5, 'F', 'F'), -5)
})

test('convert round-trips all compatible units', () => {
  for (const units of [['kg', 'g', 'mg', 'mcg', 'lb', 'oz'], ['L', 'mL', 'µL'], ['C', 'F']]) {
    for (const from of units) for (const to of units) {
      const restored = convert(convert(1.25, from, to), to, from)
      assert.ok(Math.abs(restored - 1.25) < 1e-12, from + ' to ' + to)
    }
  }
})

test('convert rejects unknown or incompatible units and invalid values', () => {
  for (const pair of [['g', 'L'], ['C', 'mg'], ['mL', 'F'], ['K', 'K'], ['constructor', 'kg']]) {
    assert.throws(() => convert(1, ...pair), RangeError)
  }
  for (const invalid of [Infinity, NaN, -Infinity, '1', null]) {
    assert.throws(() => convert(invalid, 'C', 'C'), RangeError)
    assert.throws(() => convert(invalid, 'kg', 'oz'), RangeError)
  }
  assert.throws(() => convert(-1, 'kg', 'lb'), RangeError)
  assert.throws(() => convert(-1, 'L', 'mL'), RangeError)
})

test('overflow and positive quantities underflowing to zero fail explicitly', () => {
  const max = Number.MAX_VALUE
  const min = Number.MIN_VALUE
  for (const calculate of [
    () => dose(max, 2, 1),
    () => dose(1, 1, min),
    () => dose(min, 0.5, 1),
    () => infusion(max, 0.5, 1),
    () => infusion(max, 1, 100),
    () => weightChange(min, 1),
    () => convert(max, 'C', 'F'),
    () => convert(max, 'kg', 'mg'),
    () => convert(min, 'mg', 'kg'),
  ]) assert.throws(calculate, RangeError)
})
