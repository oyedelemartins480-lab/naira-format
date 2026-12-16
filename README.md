<p align="center"><img src="assets/banner.svg" alt="naira-format" width="100%"></p>

[![CI](https://github.com/oyedelemartins480-lab/naira-format/actions/workflows/ci.yml/badge.svg)](https://github.com/oyedelemartins480-lab/naira-format/actions/workflows/ci.yml) ![JavaScript ESM](https://img.shields.io/badge/JavaScript%20ESM-fbbf24?style=flat&labelColor=0e131b) ![zero dependencies](https://img.shields.io/badge/zero%20dependencies-fbbf24?style=flat&labelColor=0e131b) [![MIT](https://img.shields.io/badge/licence-MIT-8b98a9?style=flat)](LICENSE)

Money bugs are quiet. A total is one kobo off, a three-way split doesn't add up, someone types "1.5k" and your form says invalid. This is a small set of functions that gets naira right.

```js
import { format, compact, parse, words, split } from "naira-format";

format(1250000)          // "₦12,500.00"
compact(125000000)       // "₦1.2m"
parse("N1.5k")           // 150000
words(1250050)           // "Twelve thousand, five hundred naira, fifty kobo only"
split(1000000, 3)        // [333334, 333333, 333333]
```

**Every amount is in kobo, as a whole number.** It's the same convention Paystack's API uses, so values can go straight through.

## Install

```bash
npm install github:oyedelemartins480-lab/naira-format
```

Works in Node and in any bundler or modern browser. There is nothing to build.

## What each one is for

| Function | Use it for |
| --- | --- |
| `format(kobo, { trim, symbol })` | Prices, balances, receipts. `trim` hides `.00` |
| `compact(kobo)` | Dashboards and cards with little room |
| `parse(text)` | What a person typed into an amount box |
| `words(kobo, { only })` | Invoices, cheques, receipts |
| `split(kobo, 3)` or `split(kobo, [70, 30])` | Sharing a bill, or a commission |

## Why whole kobo

```console
$ node -e "console.log(0.1 + 0.2, 1.15 * 100, 4.35 * 100)"
0.30000000000000004 114.99999999999999 434.99999999999994
```

Computers can't store most decimals exactly. Whole numbers don't have that problem. If you pass `12.5` by mistake, you get a `TypeError` straight away instead of a wrong receipt later.

## Behaviour you might not expect

- **`compact` rounds down.** ₦1,290,000 shows as `₦1.2m`. Telling someone they have more than they do is worse than telling them less.
- **`parse` refuses to guess.** `12,50` could mean 12.50 or a typo for 12,500, so it throws. It also throws on `1.005`, because half a kobo doesn't exist.
- **`split` never loses a kobo.** Leftovers go to the first people in the list. The tests check 500 random amounts.

Amounts up to about ₦90 trillion are exact.

## Run the tests

```bash
npm test
```

## Licence

MIT. See [LICENSE](LICENSE).

---

Built by [Martins Oyedele](https://wmars.live) in Lagos, Nigeria.
