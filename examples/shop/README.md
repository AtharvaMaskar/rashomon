# A shop, to try Rashomon on your own rules

- `src/discount.js`: what a customer pays for an order (CommonJS, loaded through `lib/index.js`).
- `rules.md`: one page of invented shop rules.
- `settings.example.json`: a run's settings that point the crew at the two.

**The fault here is planted for the demonstration.** A coupon larger than the goods takes the total
below zero, although the rules say a customer never pays less than nothing.

From the repository's folder, after the setup in the main README:

```sh
mkdir -p .night/logs .night/documents
cp examples/shop/rules.md .night/documents/shop-rules.md
cp examples/shop/settings.example.json .night/shop.json
cp -R examples/shop .night/shop-survey
node --env-file=.env src/watchdog.ts --run shop
```

This makes paid model calls, up to about the settings' `limitUsd`.

Keep `publish` at `false`: to write tests and plant bugs the crew uses the target's jest, and this
example has none. The report may say under "Went wrong" that the planted-bug survey could not run.

`node --test` in this folder runs the shop's own tests.
