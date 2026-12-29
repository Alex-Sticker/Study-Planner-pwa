/**
 * Deterministic vacation auto-filler (default 6h study/day Mon-Sat, Sunday rest, 13:00-14:00 lunch, 0 AI tokens).
 * Exact parity with reference/app/services/vacation.py.
 */
import { db as defaultDb, getSettings } from "../db/database.js";
import { createTask } from "./checkin.js";
import { computeExamPriorities } from "./examPriority.js";
import { syncRemindersForDay } from "./reminders.js";
import { resolveSemesterId } from "./semesters.js";
import {
  addDays,
  addMinutes,
  dayIso,
  dayRangeBounds,
  diffDays,
  diffSeconds,
  nowIso,
  parseDate,
  parseIso,
  roundHalfToEven,
  toIso,
  uuidHex,
  weekdayMon0,
} from "./timeUtils.js";

const FALLBACK_TOPICS = [
  ["Повторение конспектов CM", "review"],
  ["Практика задач TD", "self_study"],
  ["Разбор сложных тем и ошибок", "review"],
  ["Подготовка к контрольным / annales", "self_study"],
];

async function buildTopicPool(db, sid, refDate) {
  const pool = [];
  const examData = await computeExamPriorities(db, refDate, sid);
  for (const it of examData.items || []) {
    const share = Number(it.recommended_share_pct || 0);
    const reps = share >= 45 ? 3 : share >= 25 ? 2 : 1;
    const subjLabel = it.subject_name || it.title || "Экзамен";
    for (let i = 0; i < reps; i += 1) {
      pool.push({
        subject_id: it.subject_id ?? null,
        title: `Каникулы · ${subjLabel}: подготовка`,
        event_type: "review",
        action_text: `Подготовка к «${it.title}» (теория и практика без подсказок)`,
      });
    }
  }
  if (pool.length) return pool;

  const subs = (await db.subjects.where("semester_id").equals(sid).toArray())
    .filter((s) => Boolean(s.is_in_official_schedule))
    .sort((a, b) => Number(a.id) - Number(b.id));
  for (const r of subs) {
    pool.push({
      subject_id: Number(r.id),
      title: `Каникулы · ${r.name}: повторение`,
      event_type: "self_study",
      action_text: `Повторение теории и решение задач по ${r.name}`,
    });
  }
  if (pool.length) return pool;

  for (const [label, evType] of FALLBACK_TOPICS) {
    pool.push({ subject_id: null, title: `Каникулы · ${label}`, event_type: evType, action_text: label });
  }
  return pool;
}

function findVacationSlot(dayD, durMin, busy, tz, breakMin = 15) {
  const lunchStart = dayIso(dayD, "13:00", tz).epochMs;
  const lunchEnd = dayIso(dayD, "14:00", tz);
  let cand = dayIso(dayD, "09:30", tz);
  const dayEndMs = dayIso(dayD, "20:30", tz).epochMs;

  for (let i = 0; i < 40; i += 1) {
    const candEnd = addMinutes(cand, durMin, tz);
    if (candEnd.epochMs > dayEndMs) return null;
    if (cand.epochMs < lunchEnd.epochMs && candEnd.epochMs > lunchStart) {
      cand = lunchEnd;
      continue;
    }
    const hit = busy.find(([bs, be]) => cand.epochMs < be.epochMs && candEnd.epochMs > bs.epochMs);
    if (hit) {
      cand = addMinutes(hit[1], breakMin, tz);
      continue;
    }
    return [cand, candEnd];
  }
  return null;
}

export async function fillVacationDays(
  db = defaultDb,
  startDate,
  endDate,
  { hoursPerDay = 6.0, restSunday = true, blockMin = 60, semesterId = null } = {}
) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sd = parseDate(startDate, tz);
  const ed = parseDate(endDate, tz);
  if (ed < sd) throw new Error("Дата конца каникул не может быть раньше даты начала.");
  const totalDays = diffDays(ed, sd) + 1;
  if (totalDays > 60) throw new Error("За один раз можно заполнить максимум 60 дней каникул.");

  const sid = await resolveSemesterId(db, semesterId);
  const hrs = Math.max(1.0, Math.min(10.0, Number(hoursPerDay)));
  const targetMin = roundHalfToEven(hrs * 60, 0);
  const blk = Math.max(30, Math.min(90, Math.trunc(Number(blockMin))));

  const topicPool = await buildTopicPool(db, sid, sd);
  let topicIdx = 0;
  const changeGroupId = `vac_${uuidHex(10)}`;
  const nowS = nowIso(tz);

  const createdEventIds = [];
  const createdTaskIds = [];
  const affectedDates = [];
  let skippedSundays = 0;
  let daysFilled = 0;

  let curD = sd;
  while (curD <= ed) {
    if (restSunday && weekdayMon0(curD) === 6) {
      skippedSundays += 1;
      curD = addDays(curD, 1);
      continue;
    }

    const [dayStartS, dayEndS] = dayRangeBounds(curD, tz);
    const rows = (
      await db.calendar_events
        .where("[semester_id+start_at]")
        .between([sid, dayStartS], [sid, dayEndS], true, false)
        .toArray()
    )
      .filter(
        (r) =>
          r.status === "active" &&
          r.source_layer !== "auto_sunday_prog" &&
          r.event_type !== "commute_to" &&
          r.event_type !== "commute_home"
      )
      .sort((a, b) => a.start_at.localeCompare(b.start_at));

    const busy = [];
    let existingStudyMin = 0;
    for (const r of rows) {
      const evS = parseIso(r.start_at, tz);
      const evE = parseIso(r.end_at, tz);
      busy.push([evS, evE]);
      if (["self_study", "review", "homework", "extra_course"].includes(r.event_type)) {
        existingStudyMin += Math.max(0, roundHalfToEven(diffSeconds(evE, evS, tz) / 60, 0));
      }
    }

    let remaining = targetMin - existingStudyMin;
    let dayCreated = 0;
    while (remaining >= 30) {
      const dur = Math.min(blk, remaining);
      const slot = findVacationSlot(curD, dur, busy, tz);
      if (!slot) break;
      const [sDt, eDt] = slot;
      busy.push([sDt, eDt]);
      busy.sort((a, b) => a[0].epochMs - b[0].epochMs);

      const topic = topicPool[topicIdx % topicPool.length];
      topicIdx += 1;

      const evId = Number(
        await db.calendar_events.add({
          semester_id: sid,
          source_layer: "vacation_plan",
          subject_id: topic.subject_id,
          title: topic.title,
          event_type: topic.event_type,
          is_demo: false,
          attendance_mode: "self_study",
          start_at: toIso(sDt, tz),
          end_at: toIso(eDt, tz),
          building: "",
          room: "",
          teacher: "",
          topic: topic.action_text,
          materials: [],
          notes: `Автозаполнение каникул (${hrs} ч/день, Вс — отдых)`,
          status: "active",
          attendance_status: "normal",
          moved_to_event_id: null,
          moved_from_event_id: null,
          pinned: false,
          series_id: null,
          external_uid: null,
          change_group_id: changeGroupId,
          created_at: nowS,
          updated_at: nowS,
        })
      );
      createdEventIds.push(evId);

      const task = await createTask(
        db,
        {
          subject_id: topic.subject_id,
          scheduled_event_id: evId,
          title: topic.title,
          action_text: topic.action_text,
          category: topic.event_type,
          estimated_min: dur,
          remaining_min: dur,
          due_at: toIso(eDt, tz),
          priority_score: 65.0,
          is_demo: false,
        },
        sid
      );
      createdTaskIds.push(Number(task.id));
      remaining -= dur;
      dayCreated += 1;
    }

    if (dayCreated > 0) {
      daysFilled += 1;
      affectedDates.push(curD);
    }
    curD = addDays(curD, 1);
  }

  if (createdEventIds.length) {
    await db.change_history.add({
      change_group_id: changeGroupId,
      action_type: "vacation_plan",
      description: `Каникулы (${sd} — ${ed}): ${daysFilled} дн., ${createdEventIds.length} блок(а/ов), Вс отдых`,
      before_snapshot_json: JSON.stringify({
        semester_id: sid,
        events: [],
        tasks: [],
        created_event_ids: createdEventIds,
        created_task_ids: createdTaskIds,
        dates: affectedDates,
      }),
      after_snapshot_json: JSON.stringify({
        created_event_ids: createdEventIds,
        created_task_ids: createdTaskIds,
      }),
      undone: false,
      created_at: nowS,
    });
    for (const dStr of affectedDates) {
      await syncRemindersForDay(db, dStr, sid);
    }
  }

  return {
    start_date: sd,
    end_date: ed,
    hours_per_day: hrs,
    rest_sunday: restSunday,
    days_filled: daysFilled,
    skipped_sundays: skippedSundays,
    created_count: createdEventIds.length,
    created_event_ids: createdEventIds,
    created_task_ids: createdTaskIds,
    change_group_id: createdEventIds.length ? changeGroupId : null,
    ai_tokens_used: 0,
  };
}
