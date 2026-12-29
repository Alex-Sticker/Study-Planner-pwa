/**
 * Timezone & DST utilities anchored to Europe/Paris (or configured IANA timezone).
 * Mirrors reference/app/time_utils.py with minute-precision offset ISO output
 * (e.g. "2027-01-18T08:00+01:00" in CET, "2027-07-15T08:00+02:00" in CEST)
 * and injectable clock for deterministic parity testing.
 */

export const DEFAULT_TIMEZONE = "Europe/Paris";

let _nowProvider = () => Date.now();
let _activeTimeZone = DEFAULT_TIMEZONE;

export function setNowProvider(fn) {
  _nowProvider = typeof fn === "function" ? fn : () => Date.now();
}

export function resetNowProvider() {
  _nowProvider = () => Date.now();
}

export function setActiveTimeZone(tz) {
  _activeTimeZone = typeof tz === "string" && tz.trim() ? tz.trim() : DEFAULT_TIMEZONE;
}

export function getActiveTimeZone() {
  return _activeTimeZone;
}

function pad2(n) {
  return String(Math.floor(Math.abs(n))).padStart(2, "0");
}

function pad4(n) {
  return String(n).padStart(4, "0");
}

export function formatOffsetMinutes(offsetMin) {
  const sign = offsetMin >= 0 ? "+" : "-";
  const abs = Math.abs(Math.trunc(offsetMin));
  return `${sign}${pad2(Math.floor(abs / 60))}:${pad2(abs % 60)}`;
}

function lastSundayOfMonth(year, month1Based) {
  const lastDay = new Date(Date.UTC(year, month1Based, 0));
  const wdMon0 = (lastDay.getUTCDay() + 6) % 7;
  const offset = (wdMon0 + 1) % 7;
  return lastDay.getUTCDate() - offset;
}

function parisFallbackOffsetMinutes(epochMs) {
  const d = new Date(epochMs);
  const y = d.getUTCFullYear();
  const startUtc = Date.UTC(y, 2, lastSundayOfMonth(y, 3), 1, 0, 0);
  const endUtc = Date.UTC(y, 9, lastSundayOfMonth(y, 10), 1, 0, 0);
  return epochMs >= startUtc && epochMs < endUtc ? 120 : 60;
}

function getLocalParts(epochMs, tz = _activeTimeZone) {
  try {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const map = {};
    for (const p of fmt.formatToParts(new Date(epochMs))) {
      map[p.type] = p.value;
    }
    const hourRaw = Number(map.hour);
    return {
      year: Number(map.year),
      month: Number(map.month),
      day: Number(map.day),
      hour: hourRaw === 24 ? 0 : hourRaw,
      minute: Number(map.minute),
      second: Number(map.second),
    };
  } catch {
    const off = tz === "UTC" ? 0 : parisFallbackOffsetMinutes(epochMs);
    const shifted = new Date(epochMs + off * 60000);
    return {
      year: shifted.getUTCFullYear(),
      month: shifted.getUTCMonth() + 1,
      day: shifted.getUTCDate(),
      hour: shifted.getUTCHours(),
      minute: shifted.getUTCMinutes(),
      second: shifted.getUTCSeconds(),
    };
  }
}

export function getTzOffsetMinutes(epochMs, tz = _activeTimeZone) {
  if (tz === "UTC" || tz === "Etc/UTC") return 0;
  try {
    const parts = getLocalParts(epochMs, tz);
    const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
    const truncated = Math.floor(epochMs / 1000) * 1000;
    return Math.round((asUtc - truncated) / 60000);
  } catch {
    if (tz === DEFAULT_TIMEZONE) return parisFallbackOffsetMinutes(epochMs);
    return 0;
  }
}

export function wallToEpochMs(year, month, day, hour = 0, minute = 0, second = 0, tz = _activeTimeZone) {
  const targetUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  // First estimate using offset at targetUtc
  let off1 = getTzOffsetMinutes(targetUtc, tz);
  let guess = targetUtc - off1 * 60000;
  const off2 = getTzOffsetMinutes(guess, tz);
  if (off2 !== off1) {
    // Check if target falls in ambiguous fall-back hour; prefer fold=0 (earlier instant, matching Python)
    const guess2 = targetUtc - off2 * 60000;
    const p1 = getLocalParts(guess, tz);
    const p2 = getLocalParts(guess2, tz);
    const match1 = p1.year === year && p1.month === month && p1.day === day && p1.hour === hour && p1.minute === minute;
    const match2 = p2.year === year && p2.month === month && p2.day === day && p2.hour === hour && p2.minute === minute;
    if (match1 && match2) return Math.min(guess, guess2);
    if (match2) return guess2;
    if (match1) return guess;
    // Non-existent spring-forward wall time: use earlier offset (consistent with Python fold=0)
    guess = targetUtc - Math.min(off1, off2) * 60000;
  }
  return guess;
}

function buildDt(epochMs, tz = _activeTimeZone) {
  const parts = getLocalParts(epochMs, tz);
  const offsetMin = getTzOffsetMinutes(epochMs, tz);
  const dateStr = `${pad4(parts.year)}-${pad2(parts.month)}-${pad2(parts.day)}`;
  const hhmm = `${pad2(parts.hour)}:${pad2(parts.minute)}`;
  const weekday = weekdayMon0(dateStr);
  return {
    epochMs,
    tz,
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    second: parts.second,
    offsetMin,
    dateStr,
    hhmm,
    weekday,
    isoWeek: isoWeekNumber(dateStr),
  };
}

export function nowEpochMs() {
  return _nowProvider();
}

export function nowDateTime(tz = _activeTimeZone) {
  return buildDt(_nowProvider(), tz);
}

export function nowDate(tz = _activeTimeZone) {
  return nowDateTime(tz).dateStr;
}

export function nowIso(tz = _activeTimeZone) {
  return toIso(nowDateTime(tz), tz);
}

export function parseIso(value, tz = _activeTimeZone) {
  if (value && typeof value === "object" && typeof value.epochMs === "number") {
    return value.tz === tz ? value : buildDt(value.epochMs, tz);
  }
  if (value instanceof Date) {
    return buildDt(value.getTime(), tz);
  }
  const raw = String(value || "").trim();
  if (!raw) throw new Error("Empty ISO datetime string.");

  // Check if explicit timezone offset or Z is present
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?)?(Z|[+-]\d{2}:?\d{2})?$/i.exec(raw);
  if (!m) {
    const parsed = Date.parse(raw);
    if (!Number.isFinite(parsed)) throw new Error(`Invalid ISO datetime: ${raw}`);
    return buildDt(parsed, tz);
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = m[4] != null ? Number(m[4]) : 0;
  const minute = m[5] != null ? Number(m[5]) : 0;
  const second = m[6] != null ? Number(m[6]) : 0;
  const ms = m[7] != null ? Number(m[7].slice(0, 3).padEnd(3, "0")) : 0;
  const tzPart = m[8];

  if (tzPart) {
    let offsetMin = 0;
    if (tzPart.toUpperCase() !== "Z") {
      const sign = tzPart[0] === "-" ? -1 : 1;
      const clean = tzPart.slice(1).replace(":", "");
      offsetMin = sign * (Number(clean.slice(0, 2)) * 60 + Number(clean.slice(2, 4)));
    }
    const epochMs = Date.UTC(year, month - 1, day, hour, minute, second, ms) - offsetMin * 60000;
    return buildDt(epochMs, tz);
  }

  const epochMs = wallToEpochMs(year, month, day, hour, minute, second, tz) + ms;
  return buildDt(epochMs, tz);
}

export function toIso(dtOrValue, tz = _activeTimeZone) {
  const dt = parseIso(dtOrValue, tz);
  return `${dt.dateStr}T${dt.hhmm}${formatOffsetMinutes(dt.offsetMin)}`;
}

export function parseDate(value, tz = _activeTimeZone) {
  if (value && typeof value === "object" && typeof value.dateStr === "string") {
    return value.tz === tz ? value.dateStr : buildDt(value.epochMs, tz).dateStr;
  }
  if (value instanceof Date) {
    return buildDt(value.getTime(), tz).dateStr;
  }
  const raw = String(value || "").trim();
  if (raw.includes("T") || raw.includes(" ")) {
    return parseIso(raw, tz).dateStr;
  }
  const dPart = raw.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dPart)) {
    throw new Error(`Invalid date string: ${value}`);
  }
  return dPart;
}

export function parseHhmm(hhmm) {
  const parts = String(hhmm || "").trim().split(":");
  if (parts.length !== 2) throw new Error(`Invalid HH:MM time: ${hhmm}`);
  const hour = Number(parts[0]);
  const minute = Number(parts[1]);
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error(`Invalid HH:MM time: ${hhmm}`);
  }
  return { hour, minute };
}

export function minutesOfDay(hhmmOrDt, tz = _activeTimeZone) {
  if (hhmmOrDt && typeof hhmmOrDt === "object" && typeof hhmmOrDt.epochMs === "number") {
    const dt = parseIso(hhmmOrDt, tz);
    return dt.hour * 60 + dt.minute;
  }
  if (hhmmOrDt instanceof Date) {
    const dt = buildDt(hhmmOrDt.getTime(), tz);
    return dt.hour * 60 + dt.minute;
  }
  const s = String(hhmmOrDt || "").trim();
  if (s.includes("T") || s.length > 5) {
    const dt = parseIso(s, tz);
    return dt.hour * 60 + dt.minute;
  }
  const { hour, minute } = parseHhmm(s);
  return hour * 60 + minute;
}

export function dayIso(dateVal, hhmm = "00:00", tz = _activeTimeZone) {
  const dStr = parseDate(dateVal, tz);
  const [y, m, d] = dStr.split("-").map(Number);
  const { hour, minute } = parseHhmm(hhmm);
  const epochMs = wallToEpochMs(y, m, d, hour, minute, 0, tz);
  return buildDt(epochMs, tz);
}

export function dayRangeBounds(dateVal, tz = _activeTimeZone) {
  const dStr = parseDate(dateVal, tz);
  const startDt = dayIso(dStr, "00:00", tz);
  const endDt = dayIso(addDays(dStr, 1), "00:00", tz);
  return [toIso(startDt, tz), toIso(endDt, tz)];
}

export function addDays(dateVal, deltaDays) {
  const dStr = parseDate(dateVal);
  const [y, m, d] = dStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + Math.trunc(deltaDays));
  return `${pad4(dt.getUTCFullYear())}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

export function diffDays(aDate, bDate) {
  // Returns (aDate - bDate) in whole calendar days
  return dateOrdinal(aDate) - dateOrdinal(bDate);
}

export function addMinutes(dtOrValue, deltaMinutes, tz = _activeTimeZone) {
  const dt = parseIso(dtOrValue, tz);
  return buildDt(dt.epochMs + Math.round(deltaMinutes) * 60000, tz);
}

export function diffSeconds(a, b, tz = _activeTimeZone) {
  const da = parseIso(a, tz);
  const db = parseIso(b, tz);
  return (da.epochMs - db.epochMs) / 1000;
}

export function diffMinutes(a, b, tz = _activeTimeZone) {
  // Matches Python int((a - b).total_seconds() // 60)
  return Math.floor(diffSeconds(a, b, tz) / 60);
}

export function weekdayMon0(dateVal) {
  const dStr = parseDate(dateVal);
  const [y, m, d] = dStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (dt.getUTCDay() + 6) % 7;
}

export function isoWeekNumber(dateVal) {
  const dStr = parseDate(dateVal);
  const [y, m, d] = dStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  return Math.ceil((((dt - yearStart) / 86400000) + 1) / 7);
}

export function weekBounds(dateVal) {
  const dStr = parseDate(dateVal);
  const wd = weekdayMon0(dStr);
  const mon = addDays(dStr, -wd);
  return [mon, addDays(mon, 6)];
}

export function dateOrdinal(dateVal) {
  // Exact match to Python datetime.date.toordinal() (1970-01-01 == 719163)
  const dStr = parseDate(dateVal);
  const [y, m, d] = dStr.split("-").map(Number);
  const epochDays = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  return epochDays + 719163;
}

export function overlaps(aStart, aEnd, bStart, bEnd, tz = _activeTimeZone) {
  const s1 = parseIso(aStart, tz).epochMs;
  const e1 = parseIso(aEnd, tz).epochMs;
  const s2 = parseIso(bStart, tz).epochMs;
  const e2 = parseIso(bEnd, tz).epochMs;
  return s1 < e2 && s2 < e1;
}

export function isQuietTime(dtOrValue, quietStart, quietEnd, tz = _activeTimeZone) {
  const cur = minutesOfDay(dtOrValue, tz);
  const qs = minutesOfDay(quietStart, tz);
  const qe = minutesOfDay(quietEnd, tz);
  if (qs === qe) return false;
  if (qs < qe) return cur >= qs && cur < qe;
  return cur >= qs || cur < qe;
}

export function formatShortDate(dateVal) {
  const dStr = parseDate(dateVal);
  return `${dStr.slice(8, 10)}.${dStr.slice(5, 7)}`;
}

export function daysInMonth(year, month1Based) {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

export function roundHalfToEven(value, decimals = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  const factor = Math.pow(10, decimals);
  const scaled = num * factor;
  const floored = Math.floor(scaled);
  const diff = scaled - floored;
  const eps = 1e-12;
  let rounded;
  if (Math.abs(diff - 0.5) <= eps) {
    rounded = floored % 2 === 0 ? floored : floored + 1;
  } else if (diff > 0.5) {
    rounded = floored + 1;
  } else {
    rounded = floored;
  }
  const res = decimals === 0 ? rounded : rounded / factor;
  return Object.is(res, -0) ? 0 : res;
}

export function uuidHex(length = 12) {
  const bytes = new Uint8Array(Math.ceil(length / 2));
  if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").slice(0, length);
}

export function ceilingMinute(dtOrValue, tz = _activeTimeZone) {
  const dt = parseIso(dtOrValue, tz);
  if (dt.second !== 0 || dt.epochMs % 60000 !== 0) {
    const nextMinMs = (Math.floor(dt.epochMs / 60000) + 1) * 60000;
    return buildDt(nextMinMs, tz);
  }
  return dt;
}
