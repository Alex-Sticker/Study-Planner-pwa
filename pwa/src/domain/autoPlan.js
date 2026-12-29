/**
 * Deterministic weekly auto-planner (zero AI tokens) linking CM/TD classes to indivisible >=120m study blocks.
 * Exact parity with reference/app/services/auto_plan.py.
 */
import { db as defaultDb, getSettings } from "../db/database.js";
import { createTask, findSlotOnDay } from "./checkin.js";
import { cancelRemindersForEvent, syncRemindersForDay } from "./reminders.js";
import { resolveSemesterId } from "./semesters.js";
import {
  addDays,
  addMinutes,
  dayRangeBounds,
  diffMinutes,
  nowDate,
  nowDateTime,
  nowIso,
  parseDate,
  parseIso,
  toIso,
  uuidHex,
  weekBounds,
  weekdayMon0,
} from "./timeUtils.js";

export async function autoPlanWeek(db = defaultDb, targetDate, { semesterId = null, extraFocus = null } = {}) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const sid = await resolveSemesterId(db, semesterId);
  const [monday, sunday] = weekBounds(parseDate(targetDate, tz));
  const [startS] = dayRangeBounds(monday, tz);
  const [, endS] = dayRangeBounds(sunday, tz);

  const subjects = await db.subjects.where("semester_id").equals(sid).toArray();
  const subjMap = new Map(subjects.map((s) => [Number(s.id), s]));

  const weekEvents = await db.calendar_events
    .where("[semester_id+start_at]")
    .between([sid, startS], [sid, endS], true, false)
    .toArray();
  const uniEvents = weekEvents
    .filter((ce) => ce.status === "active" && ["CM", "TD", "TP"].includes(ce.event_type))
    .sort((a, b) => a.start_at.localeCompare(b.start_at) || Number(a.id) - Number(b.id))
    .map((ce) => ({
      ...ce,
      subject_name: ce.subject_id != null ? subjMap.get(Number(ce.subject_id))?.name ?? null : null,
    }));

  const weekEventIds = new Set(weekEvents.map((e) => Number(e.id)));
  const allTasks = await db.tasks.where("semester_id").equals(sid).toArray();
  const linkedRows = allTasks.filter(
    (t) => t.linked_event_id != null && weekEventIds.has(Number(t.linked_event_id)) && t.status !== "cancelled"
  );
  const alreadyLinked = new Set(linkedRows.map((r) => Number(r.linked_event_id)));
  const pending = new Map();
  for (const r of linkedRows) {
    if (
      r.auto_plan_pending &&
      r.scheduled_event_id == null &&
      r.status === "not_started" &&
      !r.progress_pct &&
      !r.remaining_min_manual &&
      !r.actual_min
    ) {
      pending.set(Number(r.linked_event_id), { ...r });
    }
  }

  const preferred = Math.max(5, Math.trunc(Number(settings.default_block_min || 50)));
  const workload = Math.max(120, preferred);
  const weekdayCap = Math.trunc(Number(settings.weekday_study_limit_min || 240));
  const saturdayCap = Math.trunc(Number(settings.saturday_study_limit_min || 360));

  const changeGroupId = `ap_${uuidHex(10)}`;
  const nowDt = nowDateTime(tz);
  const nowS = toIso(nowDt, tz);

  const createdEventIds = [];
  const createdTaskIds = [];
  let baseCreatedCount = 0;
  let focusCreatedCount = 0;
  const affectedDates = new Set();
  const beforeTasks = [];
  const unplaced = [];
  let skipped = 0;

  for (const ev of uniEvents) {
    const eid = Number(ev.id);
    let remainder = pending.get(eid) || null;
    if (alreadyLinked.has(eid) && !remainder) {
      skipped += 1;
      continue;
    }

    const etype = ev.event_type;
    let blockType;
    let blockTitle;
    let actionText;
    let doneCriterion;

    if (etype === "CM") {
      blockType = "self_study";
      const subjLabel = ev.subject_name || String(ev.title || "").replace("CM ", "").trim();
      blockTitle = `${subjLabel}: разбор конспекта CM`;
      actionText = `Изучить конспект и выписать формулы к ${ev.title}`;
      doneCriterion = "Основные определения и формулы понятны без подсказки";
    } else if (etype === "TD") {
      blockType = "review";
      const subjLabel = ev.subject_name || String(ev.title || "").replace("TD ", "").trim();
      blockTitle = `${subjLabel}: практика после TD`;
      actionText = `Повторить метод и прорешать задачи из ${ev.title}`;
      doneCriterion = "Ключевые упражнения решены без подглядывания";
    } else {
      skipped += 1;
      continue;
    }

    const evStart = parseIso(ev.start_at, tz);
    const evEnd = parseIso(ev.end_at, tz);
    const padMin =
      ev.attendance_mode === "in_person"
        ? Math.trunc(Number(settings.commute_home_min || 30)) + Math.trunc(Number(settings.post_commute_rest_min || 60))
        : Math.trunc(Number(settings.default_break_min || 15));
    const afterClassDt = addMinutes(evEnd, padMin, tz);

    // For CM, prefer placing before a later TD of the same subject in the same week
    let dueDt = null;
    if (etype === "CM" && ev.subject_id != null) {
      for (const other of uniEvents) {
        if (
          other.event_type === "TD" &&
          other.subject_id != null &&
          Number(other.subject_id) === Number(ev.subject_id) &&
          parseIso(other.start_at, tz).epochMs > evEnd.epochMs
        ) {
          dueDt = parseIso(other.start_at, tz);
          break;
        }
      }
    }

    const lastDay = addDays(sunday, -1);
    const curDay = evStart.dateStr > nowDt.dateStr ? evStart.dateStr : nowDt.dateStr;
    let remaining = remainder ? Math.trunc(Number(remainder.remaining_min)) : workload;
    const taskData = {
      subject_id: ev.subject_id ?? null,
      linked_event_id: eid,
      title: blockTitle,
      action_text: actionText,
      material_ref: ev.title,
      done_criterion: doneCriterion,
      category: blockType,
      due_at: dueDt ? toIso(dueDt, tz) : null,
      priority_score: etype === "CM" ? 78.0 : 72.0,
      is_demo: Boolean(ev.is_demo),
    };
    let placedAny = false;

    async function createBlock(scanDay, sDt, eDt, dur) {
      remaining -= dur;
      placedAny = true;
      affectedDates.add(scanDay);

      const newEvId = Number(
        await db.calendar_events.add({
          semester_id: sid,
          source_layer: "auto_plan",
          subject_id: ev.subject_id ?? null,
          title: blockTitle,
          event_type: blockType,
          is_demo: Boolean(ev.is_demo),
          attendance_mode: "self_study",
          start_at: toIso(sDt, tz),
          end_at: toIso(eDt, tz),
          building: "",
          room: "",
          teacher: "",
          topic: ev.topic || "",
          materials: [],
          notes: `Автоплан недели (0 токенов ИИ) · после ${ev.title}`,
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
      createdEventIds.push(newEvId);
      baseCreatedCount += 1;

      if (remainder) {
        beforeTasks.push({ ...remainder });
        await db.tasks.update(remainder.id, {
          scheduled_event_id: newEvId,
          estimated_min: dur,
          remaining_min: dur,
          due_at: taskData.due_at,
          auto_plan_pending: 0,
          updated_at: nowS,
        });
        remainder = null;
      } else {
        const task = await createTask(db, { ...taskData, scheduled_event_id: newEvId, estimated_min: dur }, sid);
        createdTaskIds.push(Number(task.id));
      }
    }

    async function placeInWindow(startDay, endDay, latestLimit) {
      let scanDay = startDay;
      while (remaining && scanDay <= endDay) {
        const cap = weekdayMon0(scanDay) === 5 ? saturdayCap : weekdayCap;
        const fullSlot = await findSlotOnDay(db, scanDay, sid, remaining, true, cap, {}, [], {
          latestDt: latestLimit,
          earliestDt: afterClassDt,
          minimumMin: remaining,
        });
        if (fullSlot) {
          const [sDt, eDt] = fullSlot;
          const dur = diffMinutes(eDt, sDt, tz);
          await createBlock(scanDay, sDt, eDt, dur);
          return;
        }
        scanDay = addDays(scanDay, 1);
      }
    }

    if (dueDt) {
      const capDay = lastDay < dueDt.dateStr ? lastDay : dueDt.dateStr;
      await placeInWindow(curDay, capDay, dueDt);
    }
    if (remaining) {
      await placeInWindow(curDay, lastDay, null);
    }

    if (remaining) {
      if (!placedAny) skipped += 1;
      const expired = Boolean(dueDt && dueDt.epochMs <= nowDt.epochMs && curDay > lastDay);
      if (!remainder && (placedAny || (!expired && nowDt.dateStr <= lastDay))) {
        remainder = await createTask(db, { ...taskData, estimated_min: remaining }, sid);
        await db.tasks.update(remainder.id, { auto_plan_pending: 1 });
        createdTaskIds.push(Number(remainder.id));
      }
      unplaced.push({
        event_id: eid,
        title: blockTitle,
        remaining_min: remaining,
        task_id: remainder ? remainder.id : null,
        reason: expired ? "deadline_passed" : "no_slot",
      });
    }
  }

  // Optional extra focus subjects (Pass 1 unbroken, Pass 2 largest contiguous per day)
  const focusItems = Array.isArray(extraFocus) ? extraFocus : [];
  const weekEndDay = addDays(sunday, -1);
  const focusStartDay = monday > nowDt.dateStr ? monday : nowDt.dateStr;

  for (const raw of focusItems) {
    const rawMin = Math.trunc(Number(raw?.minutes || 0));
    if (rawMin < 15) continue;
    let remFocus = Math.min(1200, rawMin);
    let subjId = raw?.subject_id != null && raw.subject_id !== "" && Number(raw.subject_id) !== 0
      ? Number(raw.subject_id)
      : null;
    let subjLabel = String(raw?.subject_name || "").trim();
    if (subjId != null) {
      const sRow = await db.subjects.get(subjId);
      if (sRow) subjLabel = String(sRow.name);
      else subjId = null;
    }
    if (!subjLabel) subjLabel = "Фокус";
    const focusTitle = `${subjLabel}: доп. подготовка`;

    async function createFocusBlock(dayD, sDt, eDt, dur) {
      remFocus -= dur;
      affectedDates.add(dayD);
      const newEvId = Number(
        await db.calendar_events.add({
          semester_id: sid,
          source_layer: "auto_plan",
          subject_id: subjId,
          title: focusTitle,
          event_type: "self_study",
          is_demo: false,
          attendance_mode: "self_study",
          start_at: toIso(sDt, tz),
          end_at: toIso(eDt, tz),
          building: "",
          room: "",
          teacher: "",
          topic: subjLabel,
          materials: [],
          notes: `Доп. фокус недели (${rawMin} мин) · Автоплан (0 токенов ИИ)`,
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
      createdEventIds.push(newEvId);
      focusCreatedCount += 1;
      const task = await createTask(
        db,
        {
          subject_id: subjId,
          scheduled_event_id: newEvId,
          title: focusTitle,
          action_text: `Дополнительная подготовка: ${subjLabel}`,
          done_criterion: "Целевой блок доп. подготовки выполнен",
          category: "self_study",
          estimated_min: dur,
          priority_score: 82.0,
          is_demo: false,
        },
        sid
      );
      createdTaskIds.push(Number(task.id));
    }

    // Pass 1: try unbroken single block
    let curDay = focusStartDay;
    while (remFocus && curDay <= weekEndDay) {
      const cap = weekdayMon0(curDay) === 5 ? saturdayCap : weekdayCap;
      const fullSlot = await findSlotOnDay(db, curDay, sid, remFocus, true, cap, {}, [], { minimumMin: remFocus });
      if (fullSlot) {
        const [sDt, eDt] = fullSlot;
        await createFocusBlock(curDay, sDt, eDt, diffMinutes(eDt, sDt, tz));
        break;
      }
      curDay = addDays(curDay, 1);
    }

    // Pass 2: fallback largest contiguous block per day
    curDay = focusStartDay;
    while (remFocus && curDay <= weekEndDay) {
      const cap = weekdayMon0(curDay) === 5 ? saturdayCap : weekdayCap;
      const slot = await findSlotOnDay(db, curDay, sid, remFocus, true, cap, {}, [], {
        minimumMin: Math.min(30, remFocus),
      });
      if (!slot) {
        curDay = addDays(curDay, 1);
        continue;
      }
      let [sDt, eDt] = slot;
      let dur = diffMinutes(eDt, sDt, tz);
      if (remFocus - dur > 0 && remFocus - dur < 15 && dur > 30) {
        dur = remFocus - 15;
        eDt = addMinutes(sDt, dur, tz);
      }
      await createFocusBlock(curDay, sDt, eDt, dur);
    }

    if (remFocus) {
      unplaced.push({ event_id: null, title: focusTitle, remaining_min: remFocus, task_id: null, reason: "no_slot" });
    }
  }

  if (createdEventIds.length || createdTaskIds.length) {
    await db.change_history.add({
      change_group_id: changeGroupId,
      action_type: "auto_plan_week",
      description: `Автоплан недели (${monday}): ${createdEventIds.length} блок(а/ов)`,
      before_snapshot_json: JSON.stringify({
        semester_id: sid,
        events: [],
        tasks: beforeTasks,
        created_event_ids: createdEventIds,
        created_task_ids: createdTaskIds,
        dates: [...affectedDates].sort(),
      }),
      after_snapshot_json: JSON.stringify({
        created_event_ids: createdEventIds,
        created_task_ids: createdTaskIds,
      }),
      undone: false,
      created_at: nowS,
    });
    for (const dStr of [...affectedDates].sort()) {
      await syncRemindersForDay(db, dStr, sid);
    }
  }

  return {
    monday,
    sunday,
    created_count: createdEventIds.length,
    base_created_count: baseCreatedCount,
    focus_created_count: focusCreatedCount,
    created_event_ids: createdEventIds,
    created_task_ids: createdTaskIds,
    skipped_count: skipped,
    change_group_id: createdEventIds.length || createdTaskIds.length ? changeGroupId : null,
    unplaced,
    ai_tokens_used: 0,
  };
}

export async function consolidateFragmentedAutoPlanBlocks(db = defaultDb, semesterId = null) {
  const settings = await getSettings(db);
  const tz = settings.timezone;
  const nowS = nowIso(tz);
  const todayD = nowDate(tz);

  let allEvents = await db.calendar_events.toArray();
  const autoRows = allEvents
    .filter(
      (e) =>
        e.source_layer === "auto_plan" &&
        e.status === "active" &&
        (semesterId == null || Number(e.semester_id) === Number(semesterId))
    )
    .sort((a, b) => Number(a.semester_id) - Number(b.semester_id) || a.start_at.localeCompare(b.start_at) || Number(a.id) - Number(b.id));

  // Pass A: merge consecutive untouched fragments for same (sem, day, subject, type, title)
  const groups = new Map();
  for (const ev of autoRows) {
    const key = `${ev.semester_id}|${String(ev.start_at).slice(0, 10)}|${ev.subject_id ?? ""}|${ev.event_type}|${String(ev.title).trim()}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(ev);
  }

  let mergedGroups = 0;
  let removedEvents = 0;
  let removedTasks = 0;
  const affectedDays = new Set();

  for (const grp of groups.values()) {
    if (grp.length < 2) continue;
    const sid = Number(grp[0].semester_id);
    const dayStr = String(grp[0].start_at).slice(0, 10);
    const [dayStartS, dayEndS] = dayRangeBounds(dayStr, tz);
    const dayObstacles = (
      await db.calendar_events
        .where("[semester_id+start_at]")
        .between([sid, dayStartS], [sid, dayEndS], true, false)
        .toArray()
    ).filter(
      (ob) =>
        ob.status === "active" &&
        ob.source_layer !== "auto_sunday_prog" &&
        ob.event_type !== "commute_to" &&
        ob.event_type !== "commute_home" &&
        !(["CM", "TD", "TP"].includes(ob.event_type) && ob.attendance_mode === "self_study")
    );

    const runs = [[grp[0]]];
    for (const nxt of grp.slice(1)) {
      const prev = runs[runs.length - 1][runs[runs.length - 1].length - 1];
      const gapS = parseIso(prev.end_at, tz).epochMs;
      const gapE = parseIso(nxt.start_at, tz).epochMs;
      const runIds = new Set([...runs[runs.length - 1].map((x) => Number(x.id)), Number(nxt.id)]);
      const blocked = dayObstacles.some(
        (ob) =>
          !runIds.has(Number(ob.id)) &&
          parseIso(ob.start_at, tz).epochMs < gapE &&
          parseIso(ob.end_at, tz).epochMs > gapS
      );
      if (blocked) runs.push([nxt]);
      else runs[runs.length - 1].push(nxt);
    }

    for (const run of runs) {
      if (run.length < 2) continue;
      const tasksByEv = new Map();
      for (const ev of run) {
        const ts = (await db.tasks.where("scheduled_event_id").equals(ev.id).toArray()).sort((a, b) => Number(a.id) - Number(b.id));
        tasksByEv.set(Number(ev.id), ts);
      }
      const isUntouched = (evItem) =>
        (tasksByEv.get(Number(evItem.id)) || []).every(
          (t) =>
            t.status !== "done" &&
            t.status !== "cancelled" &&
            Number(t.progress_pct || 0) === 0 &&
            Number(t.actual_min || 0) === 0
        );

      if (!isUntouched(run[0])) continue;
      const mergeable = [run[0]];
      for (const extra of run.slice(1)) {
        if (isUntouched(extra)) mergeable.push(extra);
        else break;
      }
      if (mergeable.length < 2) continue;

      const totalMin = mergeable.reduce((acc, e) => acc + Math.max(5, diffMinutes(e.end_at, e.start_at, tz)), 0);
      const firstEv = mergeable[0];
      const newStart = parseIso(firstEv.start_at, tz);
      const newEnd = addMinutes(newStart, totalMin, tz);
      const mergeIds = new Set(mergeable.map((e) => Number(e.id)));
      const overlap = dayObstacles.some(
        (ob) =>
          !mergeIds.has(Number(ob.id)) &&
          parseIso(ob.start_at, tz).epochMs < newEnd.epochMs &&
          parseIso(ob.end_at, tz).epochMs > newStart.epochMs
      );
      if (overlap) continue;

      await db.calendar_events.update(firstEv.id, { end_at: toIso(newEnd, tz), updated_at: nowS });
      const firstTasks = tasksByEv.get(Number(firstEv.id)) || [];
      const leadTask = firstTasks[0] || null;
      let extraEst = 0;
      let extraRem = 0;
      for (const extraEv of mergeable.slice(1)) {
        await cancelRemindersForEvent(db, extraEv.id);
        for (const et of tasksByEv.get(Number(extraEv.id)) || []) {
          extraEst += Math.trunc(Number(et.estimated_min || 0));
          extraRem += Math.trunc(Number(et.remaining_min ?? et.estimated_min ?? 0));
          await db.tasks.delete(et.id);
          removedTasks += 1;
        }
        await db.calendar_events.delete(extraEv.id);
        removedEvents += 1;
      }
      if (leadTask && (extraEst || extraRem)) {
        await db.tasks.update(leadTask.id, {
          estimated_min: Math.trunc(Number(leadTask.estimated_min || 0)) + extraEst,
          remaining_min: Math.trunc(Number(leadTask.remaining_min ?? leadTask.estimated_min ?? 0)) + extraRem,
          updated_at: nowS,
        });
      }
      mergedGroups += 1;
      affectedDays.add(`${sid}|${dayStr}`);
    }
  }

  // Pass B: heal cross-day / <120m auto_plan stumps linked to the same CM/TD
  allEvents = await db.calendar_events.toArray();
  const evMap = new Map(allEvents.map((e) => [Number(e.id), e]));
  const allTasks = await db.tasks.toArray();
  const linkedGroups = new Map();

  for (const t of allTasks) {
    if (semesterId != null && Number(t.semester_id) !== Number(semesterId)) continue;
    if (t.status === "done" || t.status === "cancelled") continue;
    if (Number(t.progress_pct || 0) !== 0 || Number(t.actual_min || 0) !== 0 || t.remaining_min_manual) continue;
    if (t.linked_event_id == null) continue;
    const le = evMap.get(Number(t.linked_event_id));
    if (!le || (le.event_type !== "CM" && le.event_type !== "TD")) continue;
    const ce = t.scheduled_event_id != null ? evMap.get(Number(t.scheduled_event_id)) : null;
    const key = `${t.semester_id}|${t.linked_event_id}`;
    if (!linkedGroups.has(key)) linkedGroups.set(key, []);
    linkedGroups.get(key).push({ task: t, le, ce });
  }

  const weekdayCap = Math.trunc(Number(settings.weekday_study_limit_min || 240));
  const saturdayCap = Math.trunc(Number(settings.saturday_study_limit_min || 360));
  let healedGroups = 0;

  for (const items of linkedGroups.values()) {
    items.sort((a, b) => Number(a.task.id) - Number(b.task.id));
    const schedItems = items.filter((it) => it.ce != null);
    if (!schedItems.length) continue;
    if (schedItems.some((it) => it.ce.source_layer !== "auto_plan" || it.ce.status !== "active")) continue;
    const hasShort = schedItems.some((it) => diffMinutes(it.ce.end_at, it.ce.start_at, tz) < 120);
    if (items.length < 2 && !hasShort) continue;

    const sid = Number(items[0].task.semester_id);
    const totalMin = Math.max(
      120,
      items.reduce((acc, it) => acc + Math.trunc(Number(it.task.remaining_min ?? it.task.estimated_min ?? 0)), 0)
    );
    const lead = items[0];
    const oldEvIds = [...new Set(schedItems.map((it) => Number(it.ce.id)))].sort((a, b) => a - b);
    const oldDates = new Set(schedItems.map((it) => String(it.ce.start_at).slice(0, 10)));

    for (const oldEid of oldEvIds) {
      await cancelRemindersForEvent(db, oldEid);
      await db.calendar_events.delete(oldEid);
      removedEvents += 1;
    }

    const evEnd = parseIso(lead.le.end_at, tz);
    const evDate = parseIso(lead.le.start_at, tz).dateStr;
    const padMin =
      lead.le.attendance_mode === "in_person"
        ? Math.trunc(Number(settings.commute_home_min || 30)) + Math.trunc(Number(settings.post_commute_rest_min || 60))
        : Math.trunc(Number(settings.default_break_min || 15));
    const afterClassDt = addMinutes(evEnd, padMin, tz);
    const [, sunday] = weekBounds(evDate);
    const lastDay = addDays(sunday, -1);
    let scanDay = evDate > todayD ? evDate : todayD;

    let placedSlot = null;
    let placedDay = null;
    while (scanDay <= lastDay) {
      const cap = weekdayMon0(scanDay) === 5 ? saturdayCap : weekdayCap;
      const slot = await findSlotOnDay(db, scanDay, sid, totalMin, true, cap, {}, [], {
        earliestDt: afterClassDt,
        minimumMin: totalMin,
      });
      if (slot) {
        placedSlot = slot;
        placedDay = scanDay;
        break;
      }
      scanDay = addDays(scanDay, 1);
    }

    if (placedSlot && placedDay) {
      const [sDt, eDt] = placedSlot;
      const newEvId = Number(
        await db.calendar_events.add({
          semester_id: sid,
          source_layer: "auto_plan",
          subject_id: lead.task.subject_id ?? null,
          title: lead.task.title,
          event_type: lead.task.category === "review" ? "review" : "self_study",
          is_demo: Boolean(lead.task.is_demo),
          attendance_mode: "self_study",
          start_at: toIso(sDt, tz),
          end_at: toIso(eDt, tz),
          building: "",
          room: "",
          teacher: "",
          topic: lead.le.topic || "",
          materials: [],
          notes: `Автоплан недели (0 токенов ИИ) · после ${lead.le.title}`,
          status: "active",
          attendance_status: "normal",
          moved_to_event_id: null,
          moved_from_event_id: null,
          pinned: false,
          series_id: null,
          external_uid: null,
          change_group_id: `heal_${uuidHex(8)}`,
          created_at: nowS,
          updated_at: nowS,
        })
      );
      await db.tasks.update(lead.task.id, {
        scheduled_event_id: newEvId,
        estimated_min: totalMin,
        remaining_min: totalMin,
        auto_plan_pending: 0,
        updated_at: nowS,
      });
      affectedDays.add(`${sid}|${placedDay}`);
    } else {
      await db.tasks.update(lead.task.id, {
        scheduled_event_id: null,
        estimated_min: totalMin,
        remaining_min: totalMin,
        auto_plan_pending: 1,
        updated_at: nowS,
      });
    }

    for (const extra of items.slice(1)) {
      await db.tasks.delete(extra.task.id);
      removedTasks += 1;
    }
    for (const ds of oldDates) affectedDays.add(`${sid}|${ds}`);
    healedGroups += 1;
    mergedGroups += 1;
  }

  if (mergedGroups || healedGroups) {
    for (const entry of [...affectedDays].sort()) {
      const [sidS, dayStr] = entry.split("|");
      await syncRemindersForDay(db, dayStr, Number(sidS));
    }
  }

  return {
    merged_groups: mergedGroups,
    healed_groups: healedGroups,
    removed_events: removedEvents,
    removed_tasks: removedTasks,
  };
}
