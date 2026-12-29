/**
 * Parse RU/UK/FR/EN exercise progress inputs and compute approximate remaining time.
 * Exact parity with reference/app/services/progress_parser.py.
 */
import { roundHalfToEven } from "./timeUtils.js";

const RATIO_RE = /^\s*(\d+(?:[.,]\d+)?)\s*(?:из|з|of|sur|\/)\s*(\d+(?:[.,]\d+)?)\s*$/i;
const PCT_RE = /^\s*(\d+(?:[.,]\d+)?)\s*%?\s*$/;

export function parseProgressInput(rawValue, estimatedMin, manualRemainingMin = null) {
  const est = Math.max(5, Math.trunc(Number(estimatedMin || 45)));
  let completedUnits = null;
  let totalUnits = null;
  let pct;

  if (typeof rawValue === "number" && Number.isFinite(rawValue)) {
    pct = roundHalfToEven(rawValue, 0);
  } else {
    const text = String(rawValue ?? "").trim();
    if (!text) {
      throw new Error("Пустое значение прогресса.");
    }
    const mRatio = RATIO_RE.exec(text);
    if (mRatio) {
      let doneVal = Number(mRatio[1].replace(",", "."));
      const totalVal = Number(mRatio[2].replace(",", "."));
      if (!Number.isFinite(totalVal) || totalVal <= 0) {
        throw new Error("Общее количество упражнений должно быть больше 0.");
      }
      doneVal = Math.max(0, Math.min(doneVal, totalVal));
      pct = roundHalfToEven((doneVal / totalVal) * 100, 0);
      completedUnits = roundHalfToEven(doneVal, 0);
      totalUnits = roundHalfToEven(totalVal, 0);
    } else {
      const mPct = PCT_RE.exec(text);
      if (!mPct) {
        throw new Error(
          "Не удалось распознать прогресс. Введите число 0–100, процент (75%) или формат «3 из 4» / «3 з 4» / «3/4»."
        );
      }
      pct = roundHalfToEven(Number(mPct[1].replace(",", ".")), 0);
    }
  }

  pct = Math.max(0, Math.min(100, pct));

  let approxRemaining;
  let finalRemaining;
  let isManual;

  if (pct >= 100) {
    approxRemaining = 0;
    finalRemaining = 0;
    isManual = 0;
  } else {
    approxRemaining = Math.max(5, roundHalfToEven((est * (100 - pct)) / 100, 0));
    if (manualRemainingMin !== null && manualRemainingMin !== undefined) {
      finalRemaining = Math.max(0, Math.trunc(Number(manualRemainingMin)));
      isManual = 1;
    } else {
      finalRemaining = approxRemaining;
      isManual = 0;
    }
  }

  return {
    progress_pct: pct,
    completed_units: completedUnits,
    total_units: totalUnits,
    approx_remaining_min: approxRemaining,
    remaining_min: finalRemaining,
    remaining_min_manual: isManual,
  };
}
