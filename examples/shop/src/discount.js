'use strict';

const STANDARD_FEE = 3.99;
const EXPRESS_FEE = 7.99;
const FREE_DELIVERY_FROM = 40;

const toPenny = (amount) => Math.round(amount * 100) / 100;

function deliveryFee(goods, method) {
  if (method === 'collect') return 0;
  if (method === 'express') return EXPRESS_FEE;
  return goods >= FREE_DELIVERY_FROM ? 0 : STANDARD_FEE;
}

/** What a customer pays: the percentage discount first, then the coupon, then delivery. */
function priceOrder({ price, discountPercent = 0, coupon = 0, delivery = 'standard' }) {
  if (price < 0) throw new RangeError('price must not be negative');
  const percent = Math.min(Math.max(discountPercent, 0), 100);
  const discounted = toPenny(price * (1 - percent / 100));
  const goods = toPenny(discounted - Math.max(coupon, 0));
  const fee = deliveryFee(goods, delivery);
  return { discounted, delivery: fee, total: toPenny(goods + fee) };
}

module.exports = { priceOrder };
