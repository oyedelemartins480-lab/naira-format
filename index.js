/**
 * Every function works in kobo, as whole numbers. 0.1 + 0.2 is not 0.3 in
 * floating point, and money code is the worst place to find that out.
 */

function assertKobo(kobo) {
  if (!Number.isSafeInteger(kobo)) {
    throw new TypeError(`expected a whole number of kobo, got ${kobo}`);
  }
}

const group = (digits) => digits.replace(/\B(?=(\d{3})+$)/g, ",");

/**
 * 1250000 -> "₦12,500.00"
 * @param {number} kobo
 * @param {{ symbol?: string, trim?: boolean }} [options] trim drops ".00"
 */
export function format(kobo, { symbol = "₦", trim = false } = {}) {
  assertKobo(kobo);
  const abs = Math.abs(kobo);
  const cents = String(abs % 100).padStart(2, "0");
  const naira = group(String(Math.floor(abs / 100)));
  return `${kobo < 0 ? "-" : ""}${symbol}${naira}${trim && cents === "00" ? "" : `.${cents}`}`;
}

const UNITS = [[1e12, "t"], [1e9, "b"], [1e6, "m"], [1e3, "k"]];

/** 125000000 -> "₦1.2m". Rounds down, so a balance never looks bigger than it is. */
export function compact(kobo, { symbol = "₦" } = {}) {
  assertKobo(kobo);
  const abs = Math.abs(kobo);
  const sign = kobo < 0 ? "-" : "";
  for (const [size, suffix] of UNITS) {
    const unit = size * 100;
    if (abs >= unit) {
      const tenths = Math.floor(abs / (unit / 10));
      const whole = Math.floor(tenths / 10);
      return `${sign}${symbol}${whole}${tenths % 10 ? `.${tenths % 10}` : ""}${suffix}`;
    }
  }
  return format(kobo, { symbol, trim: true });
}

const MULTIPLIER = { k: 1e3, m: 1e6, b: 1e9, t: 1e12 };
const AMOUNT = /^(-?)(?:₦|NGN|N)?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?\s*([kmbt])?$/i;

/**
 * Read what a person typed: "₦12,500", "N1.5k", "2m". Returns kobo.
 * Throws when the text is not an amount or is more precise than one kobo.
 */
export function parse(text) {
  const match = AMOUNT.exec(String(text).trim());
  if (!match) throw new SyntaxError(`"${text}" is not an amount`);
  const [, sign, whole, fraction = "", suffix] = match;
  const places = Math.log10(MULTIPLIER[suffix?.toLowerCase()] ?? 1) + 2;
  const kept = fraction.slice(0, Math.round(places)).padEnd(Math.round(places), "0");
  if (/[1-9]/.test(fraction.slice(Math.round(places)))) {
    throw new RangeError(`"${text}" is more precise than one kobo`);
  }
  // Join digits as text instead of multiplying, so no float is ever involved.
  const kobo = Number(whole.replaceAll(",", "") + kept);
  if (!Number.isSafeInteger(kobo)) throw new RangeError(`"${text}" is too large`);
  return sign && kobo ? -kobo : kobo;
}

const ONES = ("zero one two three four five six seven eight nine ten eleven twelve thirteen " +
  "fourteen fifteen sixteen seventeen eighteen nineteen").split(" ");
const TENS = ". . twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const SCALES = ["", " thousand", " million", " billion", " trillion"];

function underThousand(n) {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const tail = rest < 20 ? ONES[rest] : TENS[Math.floor(rest / 10)] + (rest % 10 ? `-${ONES[rest % 10]}` : "");
  if (!hundreds) return tail;
  return `${ONES[hundreds]} hundred${rest ? ` and ${tail}` : ""}`;
}

function integerWords(n) {
  if (n === 0) return "zero";
  const parts = [];
  for (let scale = 0, left = n; left > 0; scale++, left = Math.floor(left / 1000)) {
    const chunk = left % 1000;
    if (chunk) parts.unshift({ chunk, scale });
  }
  return parts.map(({ chunk, scale }, i) => {
    const joiner = i === 0 ? "" : scale === 0 && chunk < 100 ? " and " : ", ";
    return joiner + underThousand(chunk) + SCALES[scale];
  }).join("");
}

/** 1250050 -> "Twelve thousand, five hundred naira, fifty kobo only" */
export function words(kobo, { only = true } = {}) {
  assertKobo(kobo);
  const abs = Math.abs(kobo);
  const naira = Math.floor(abs / 100);
  const rest = abs % 100;
  const parts = [];
  if (naira || !rest) parts.push(`${integerWords(naira)} naira`);
  if (rest) parts.push(`${integerWords(rest)} kobo`);
  const text = `${kobo < 0 ? "minus " : ""}${parts.join(", ")}${only ? " only" : ""}`;
  return text[0].toUpperCase() + text.slice(1);
}

/**
 * Share an amount without losing a kobo: split(10000, 3) -> [3334, 3333, 3333].
 * Pass weights to split unevenly: split(10000, [70, 30]).
 */
export function split(kobo, parts) {
  assertKobo(kobo);
  if (kobo < 0) throw new RangeError("cannot split a negative amount");
  const weights = Array.isArray(parts) ? parts : Array(parts).fill(1);
  const total = weights.reduce((a, b) => a + b, 0);
  if (!weights.length || !weights.every((w) => Number.isInteger(w) && w >= 0) || !total) {
    throw new RangeError("weights must be whole numbers, with at least one above zero");
  }
  const big = BigInt(kobo);
  const shares = weights.map((w) => Number((big * BigInt(w)) / BigInt(total)));
  let left = kobo - shares.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i = (i + 1) % shares.length) {
    if (weights[i]) { shares[i]++; left--; }
  }
  return shares;
}
