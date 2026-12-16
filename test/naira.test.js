import assert from "node:assert/strict";
import { test } from "node:test";
import { compact, format, parse, split, words } from "../index.js";

test("format", () => {
  assert.equal(format(1250000), "₦12,500.00");
  assert.equal(format(5), "₦0.05");
  assert.equal(format(-123456789), "-₦1,234,567.89");
  assert.equal(format(1250000, { trim: true }), "₦12,500");
  assert.equal(format(1250050, { trim: true, symbol: "NGN " }), "NGN 12,500.50");
});

test("compact never rounds up", () => {
  const cases = { 99900: "₦999", 100000: "₦1k", 125000000: "₦1.2m", 99999999: "₦999.9k", 150000000000: "₦1.5b" };
  for (const [kobo, text] of Object.entries(cases)) assert.equal(compact(Number(kobo)), text);
});

test("parse accepts what people type", () => {
  const cases = {
    "₦12,500.00": 1250000, "12500": 1250000, "N1.5k": 150000, "ngn 2m": 200000000, "0.5": 50,
    "-₦3": -300, " 1,000,000.5 ": 100000050, "1.2345k": 123450, "2.50000": 250,
  };
  for (const [text, kobo] of Object.entries(cases)) assert.equal(parse(text), kobo, text);
});

test("parse refuses to guess", () => {
  for (const bad of ["", "abc", "12,50", "1.2.3", "₦", "1,00,000", "5kk", "$5"]) {
    assert.throws(() => parse(bad), SyntaxError, bad);
  }
  assert.throws(() => parse("1.005"), RangeError);
  assert.throws(() => parse("99999t"), RangeError);
});

test("words", () => {
  const cases = {
    0: "Zero naira only", 50: "Fifty kobo only", 100: "One naira only",
    1250050: "Twelve thousand, five hundred naira, fifty kobo only",
    100500: "One thousand and five naira only",
    12100: "One hundred and twenty-one naira only",
    100000100: "One million and one naira only",
    123456700: "One million, two hundred and thirty-four thousand, five hundred and sixty-seven naira only",
  };
  for (const [kobo, text] of Object.entries(cases)) assert.equal(words(Number(kobo)), text);
});

test("split always adds back up", () => {
  assert.deepEqual(split(10000, 3), [3334, 3333, 3333]);
  assert.deepEqual(split(10000, [70, 30]), [7000, 3000]);
  assert.deepEqual(split(1, [0, 1, 1]), [0, 1, 0]);
  for (let i = 0; i < 500; i++) {
    const amount = Math.floor(Math.random() * 1e12);
    const n = 1 + (i % 17);
    assert.equal(split(amount, n).reduce((a, b) => a + b), amount);
  }
});

test("format and parse are opposites", () => {
  for (let i = 0; i < 500; i++) {
    const kobo = Math.floor((Math.random() - 0.5) * 1e14);
    assert.equal(parse(format(kobo)), kobo);
  }
});

test("naira passed by mistake is caught", () => {
  assert.throws(() => format(12.5), TypeError);
  assert.throws(() => words("100"), TypeError);
});
