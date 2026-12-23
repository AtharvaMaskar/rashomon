'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { priceOrder } = require('../lib/index.js');

test('the discount comes off before the coupon', () => {
  assert.equal(priceOrder({ price: 100, discountPercent: 10, coupon: 5 }).total, 85);
});

test('a small order pays for standard delivery', () => {
  assert.equal(priceOrder({ price: 20 }).total, 23.99);
});

test('collection is free', () => {
  assert.equal(priceOrder({ price: 20, delivery: 'collect' }).total, 20);
});
