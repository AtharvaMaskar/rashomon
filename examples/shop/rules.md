# Shop pricing rules

These rules are invented for this example. They say what a customer pays for one order.
All amounts are in pounds.

## Order of the steps

The price of an order is worked out in this order: first the percentage discount comes off the
price, then the coupon comes off what is left, then the delivery fee is added. The result is the
total the customer pays.

## Price

The price is the price of the goods before anything comes off. An order with a price below zero
is refused with an error.

## Percentage discount

A percentage discount is taken off the price, and the discounted price is rounded to the nearest
penny. A discount below 0% counts as 0%. A discount above 100% counts as 100%. With no discount
given, the discount is 0%.

## Coupon

A coupon is a fixed amount of money off. It comes off the discounted price, never off the price
before the discount. A coupon below zero counts as zero. With no coupon given, the coupon is zero.
A coupon has no cash value: any part of it that is not needed is lost.

## Delivery

There are three ways to get an order. Standard delivery costs £3.99. It is free when the goods,
after the discount and the coupon, come to £40 or more. Express delivery always costs £7.99.
Collection from the shop is always free. With no way given, the order goes by standard delivery.
The delivery fee is charged even when the goods themselves cost nothing. A coupon does not pay
for delivery.

## What a customer pays

A customer never pays less than nothing. The shop never owes money for an order. The total is
given to the penny.
