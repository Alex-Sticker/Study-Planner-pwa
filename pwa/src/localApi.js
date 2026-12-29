/**
 * Local IndexedDB API adapter for Study Planner PWA (Stage 2 foundation).
 * Replaces FastAPI /api/* calls with 100% client-side IndexedDB operations.
 * Stage 3 upgrades the domain scheduling/planning engines to exact 1:1 Python parity
 * verified by comparative Python-vs-JS test suites.
 */
import { BACKUP_TABLES, db as defaultDb, defaultSettingsRow, initDatabase, nowLocalIso } from "./db/database.js";

function pad2(n) {
  return String(n).padStart(2, "0");
}

function parseDateParts(isoDate) {
  const s = String(isoDate || nowLocalIso()).slice(0, 10);
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatUtcDate(dt) {
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

function addDays(isoDate, delta) {
  const dt = parseDateParts(isoDate);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return formatUtcDate(dt);
}

function weekdayMon0(isoDate) {
  const dt = parseDateParts(isoDate);
  return (dt.getUTCDay() + 6) % 7;
}

function weekBounds(isoDate) {
  const wd = weekdayMon0(isoDate);
  const mon = addDays(isoDate, -wd);
  return [mon, addDays(mon, 6)];
}

function isoWeekNumber(isoDate) {
  const dt = parseDateParts(isoDate);
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  return Math.ceil((((dt - yearStart) / 86400000) + 1) / 7);
}

function addMinutesIso(isoStr, mins) {
  const base = String(isoStr || "");
  const dPart = base.slice(0, 10);
  const tPart = base.slice(11, 16) || "00:00";
  const [hh, mm] = tPart.split(":").map(Number);
  const total = hh * 60 + mm + Math.round(mins);
  const dayOffset = Math.floor(total / 1440);
  const mod = ((total % 1440) + 1440) % 1440;
  return `${addDays(dPart, dayOffset)}T${pad2(Math.floor(mod / 60))}:${pad2(mod % 60)}`;
}

function minutesBetween(startIso, endIso) {
  const s = Date.parse(`${startIso.slice(0, 16)}:00Z`);
  const e = Date.parse(`${endIso.slice(0, 16)}:00Z`);
  return Math.max(0, Math.round((e - s) / 60000));
}

function semesterSortKey(code, id) {
  const m = /^([A-Za-z]+)\s*(\d+)$/.exec(String(code || "").trim());
  if (m) return [0, m[1].toUpperCase(), Number(m[2]), id];
  return [1, String(code || "").toUpperCase(), 0, id];
}

function httpError(status, detail) {
  const err = new Error(detail);
  err.status = status;
  return err;
}

export function createLocalApi(targetDb = defaultDb) {
  async function getSettings() {
    let row = await targetDb.settings.get(1);
    if (!row) {
      await initDatabase(targetDb, { requestPersist: false });
      row = await targetDb.settings.get(1);
    }
    return { ...row, ai_enabled: false };
  }

  async function getActiveSemester() {
    const settings = await getSettings();
    if (settings.active_semester_id) {
      const sem = await targetDb.semesters.get(Number(settings.active_semester_id));
      if (sem) return sem;
    }
    const all = await targetDb.semesters.toArray();
    if (all.length) {
      const sem = all[all.length - 1];
      await targetDb.settings.update(1, { active_semester_id: sem.id });
      return sem;
    }
    const id = await targetDb.semesters.add({
      code: "S4",
      title: "L2 Physique-Chimie · S4",
      status: "active",
      final_grade: null,
      completed_at: null,
      created_at: nowLocalIso(),
    });
    await targetDb.settings.update(1, { active_semester_id: id });
    return await targetDb.semesters.get(id);
  }

  async function listSemesters() {
    const settings = await getSettings();
    const rows = await targetDb.semesters.toArray();
    const events = await targetDb.calendar_events.toArray();
    const exams = await targetDb.exams.toArray();
    const result = rows.map((r) => ({
      ...r,
      is_current: r.id === settings.active_semester_id,
      event_count: events.filter(
        (e) =>
          e.semester_id === r.id &&
          e.status === "active" &&
          e.event_type !== "commute_to" &&
          e.event_type !== "commute_home"
      ).length,
      exam_count: exams.filter((x) => x.semester_id === r.id).length,
    }));
    result.sort((a, b) => {
      const ka = semesterSortKey(a.code, a.id);
      const kb = semesterSortKey(b.code, b.id);
      for (let i = 0; i < ka.length; i += 1) {
        if (ka[i] < kb[i]) return -1;
        if (ka[i] > kb[i]) return 1;
      }
      return 0;
    });
    if (result.length && !result.some((s) => s.is_current)) {
      result[result.length - 1].is_current = true;
    }
    return result;
  }

  async function getAiStatus() {
    const s = await getSettings();
    const today = nowLocalIso(s.timezone).slice(0, 10);
    const reqToday = s.ai_requests_date === today ? Number(s.ai_requests_today || 0) : 0;
    const budget = Number(s.ai_monthly_budget_usd || 0);
    const spent = Number(s.ai_spent_usd || 0);
    return {
      ai_enabled: false,
      has_api_key: false,
      needs_api_key: true,
      provider: "",
      provider_label: "",
      model: "",
      thinking_level: s.ai_thinking_level || "LOW",
      monthly_budget_usd: budget,
      spent_usd: Number(spent.toFixed(6)),
      remaining_usd: Math.max(0, Number((budget - spent).toFixed(6))),
      used_pct: budget > 0 ? Number(((spent / budget) * 100).toFixed(1)) : 100,
      daily_request_cap: Math.max(0, Number(s.ai_daily_request_cap || 0)),
      requests_today: reqToday,
      warning: budget > 0 && spent / budget >= 0.8,
      note: "BYOK AI will be connected in Stage 5. All local planning works offline without a key.",
    };
  }

  async function getChatProfile() {
    const s = await getSettings();
    return {
      personal: false,
      available: false,
      needs_api_key: true,
      demo: false,
      provider: "",
      provider_label: "",
      base_url: "",
      model: "",
      level: s.ai_thinking_level || "LOW",
      models: {},
      providers: [
        { id: "google", label: "Google Gemini" },
        { id: "openai", label: "OpenAI" },
        { id: "deepseek", label: "DeepSeek" },
        { id: "custom", label: "OpenAI-compatible" },
      ],
    };
  }

  async function listEventsRange(sid, startDate, endDateInclusive) {
    const startIso = `${startDate}T00:00`;
    const endIso = `${addDays(endDateInclusive, 1)}T00:00`;
    const subjects = await targetDb.subjects.where("semester_id").equals(sid).toArray();
    const subjMap = new Map(subjects.map((s) => [s.id, s]));
    const rows = await targetDb.calendar_events
      .where("[semester_id+start_at]")
      .between([sid, startIso], [sid, endIso], true, false)
      .toArray();
    return rows
      .sort((a, b) => a.start_at.localeCompare(b.start_at) || a.id - b.id)
      .map((ev) => {
        const sub = ev.subject_id != null ? subjMap.get(ev.subject_id) : null;
        return {
          ...ev,
          materials: Array.isArray(ev.materials) ? ev.materials : [],
          is_demo: Boolean(ev.is_demo),
          pinned: Boolean(ev.pinned),
          subject_name: sub ? sub.name : null,
          ue_code: sub ? sub.ue_code : "",
          subject_official: sub ? sub.is_in_official_schedule : 1,
          subject_absences: sub ? Number(sub.absence_count || 0) : 0,
        };
      });
  }

  async function examRowsAsEvents(sid, startDate, endDateInclusive) {
    const startIso = `${startDate}T00:00`;
    const endIso = `${addDays(endDateInclusive, 1)}T00:00`;
    const subjects = await targetDb.subjects.where("semester_id").equals(sid).toArray();
    const subjMap = new Map(subjects.map((s) => [s.id, s]));
    const exams = await targetDb.exams.where("semester_id").equals(sid).toArray();
    return exams
      .filter((e) => e.exam_at >= startIso && e.exam_at < endIso)
      .sort((a, b) => a.exam_at.localeCompare(b.exam_at))
      .map((e) => {
        const sub = e.subject_id != null ? subjMap.get(e.subject_id) : null;
        return {
          id: -Number(e.id),
          exam_id: Number(e.id),
          is_exam_record: true,
          semester_id: sid,
          source_layer: "exam",
          subject_id: e.subject_id,
          subject_name: sub ? sub.name : null,
          subject_absences: sub ? Number(sub.absence_count || 0) : 0,
          title: `★ ${e.title}`,
          event_type: "exam",
          attendance_mode: "in_person",
          start_at: e.exam_at.slice(0, 16),
          end_at: addMinutesIso(e.exam_at, Number(e.duration_min || 120)),
          room: e.room || "",
          building: "",
          status: "active",
          attendance_status: "normal",
          is_demo: Boolean(e.is_demo),
          pinned: true,
          weight: e.weight,
          buffer_days: e.buffer_days,
        };
      });
  }

  async function computeDayRegime(sid, isoDate) {
    const s = await getSettings();
    const dayEvs = await listEventsRange(sid, isoDate, isoDate);
    const inPerson = dayEvs.filter(
      (e) =>
        e.status === "active" &&
        e.attendance_mode === "in_person" &&
        ["CM", "TD", "TP", "exam", "control"].includes(e.event_type)
    );
    const nextEvs = await listEventsRange(sid, addDays(isoDate, 1), addDays(isoDate, 1));
    const nextInPerson = nextEvs.filter(
      (e) =>
        e.status === "active" &&
        e.attendance_mode === "in_person" &&
        ["CM", "TD", "TP", "exam", "control"].includes(e.event_type)
    );
    const isEarly =
      inPerson.length > 0 &&
      Number(inPerson[0].start_at.slice(11, 13)) * 60 + Number(inPerson[0].start_at.slice(14, 16)) <= 525;
    const nextIsEarly =
      nextInPerson.length > 0 &&
      Number(nextInPerson[0].start_at.slice(11, 13)) * 60 + Number(nextInPerson[0].start_at.slice(14, 16)) <= 525;

    const firstStart = inPerson.length ? inPerson[0].start_at : null;
    const lastEnd = inPerson.length ? inPerson.reduce((acc, e) => (e.end_at > acc ? e.end_at : acc), inPerson[0].end_at) : null;
    return {
      date: isoDate,
      is_early_morning: isEarly,
      wake_time: isEarly ? s.early_wake_time : s.normal_wake_time,
      recommended_sleep_start: nextIsEarly ? s.early_sleep_start : s.normal_sleep_start,
      evening_checkin_time: nextIsEarly ? s.evening_checkin_early : s.evening_checkin_normal,
      quiet_start: nextIsEarly ? s.early_quiet_start || "23:15" : s.quiet_start || "23:30",
      quiet_end: nextIsEarly ? s.early_quiet_end || "07:15" : s.quiet_end || "08:00",
      first_class_start: firstStart,
      last_class_end: lastEnd,
      leave_home_at: firstStart ? addMinutesIso(firstStart, -Number(s.commute_to_min || 40)) : null,
      next_day_early_morning: nextIsEarly,
      in_person_count: inPerson.length,
    };
  }

  async function computeExamPriorities(sid, refDate) {
    const s = await getSettings();
    const today = refDate ? String(refDate).slice(0, 10) : nowLocalIso(s.timezone).slice(0, 10);
    const exams = await targetDb.exams.where("semester_id").equals(sid).toArray();
    const subjects = await targetDb.subjects.where("semester_id").equals(sid).toArray();
    const tasks = await targetDb.tasks.where("semester_id").equals(sid).toArray();
    const subjMap = new Map(subjects.map((sub) => [sub.id, sub]));

    const items = [];
    const missing = [];
    const upcoming = [];

    for (const e of exams) {
      const eDate = String(e.exam_at || "").slice(0, 10);
      const daysLeft = Math.round((parseDateParts(eDate) - parseDateParts(today)) / 86400000);
      if (daysLeft < -1) continue;
      const sub = e.subject_id != null ? subjMap.get(e.subject_id) : null;
      const rawCoeff = e.weight != null ? e.weight : sub?.coefficient;
      const coeff = rawCoeff == null ? 1.0 : Math.max(0.5, Number(rawCoeff));
      if (rawCoeff == null) missing.push(sub?.name || e.title);
      const weakTopics = Array.isArray(sub?.weak_topics) ? sub.weak_topics : [];
      const openDebts = tasks.filter(
        (t) =>
          t.subject_id === e.subject_id &&
          ["not_started", "in_progress", "partial", "postponed", "repeat"].includes(t.status)
      ).length;
      const score = Number(
        ((100 / Math.max(1, daysLeft)) * coeff + weakTopics.length * 6 + Math.min(20, openDebts * 4)).toFixed(1)
      );
      const buf = Number(e.buffer_days ?? 3);
      let recommendedShare = 15;
      let phase = "Regular pace";
      if (daysLeft <= buf) {
        recommendedShare = 60;
        phase = "Final review & mock exam";
      } else if (daysLeft <= 14) {
        recommendedShare = 45;
        phase = "Top priority week";
      } else if (daysLeft <= 28) {
        recommendedShare = 25;
        phase = "Gradual ramp-up";
      }
      upcoming.push([eDate, e.title]);
      items.push({
        exam_id: e.id,
        subject_id: e.subject_id,
        subject_name: sub?.name || e.title,
        ue_code: sub?.ue_code || "",
        title: e.title,
        exam_at: e.exam_at,
        room: e.room || "",
        days_left: daysLeft,
        weight_used: coeff,
        weak_topics: weakTopics,
        open_debts: openDebts,
        priority_score: score,
        in_exam_buffer: daysLeft >= 0 && daysLeft <= buf,
        recommended_share_pct: recommendedShare,
        phase,
        is_demo: Boolean(e.is_demo),
      });
    }
    items.sort((a, b) => b.priority_score - a.priority_score);
    upcoming.sort((a, b) => a[0].localeCompare(b[0]));
    const collisions = [];
    for (let i = 0; i < upcoming.length - 1; i += 1) {
      const gap = Math.round((parseDateParts(upcoming[i + 1][0]) - parseDateParts(upcoming[i][0])) / 86400000);
      if (gap >= 0 && gap <= 4) {
        collisions.push(`${upcoming[i][1]} (${upcoming[i][0]}) & ${upcoming[i + 1][1]} (${upcoming[i + 1][0]}) — ${gap}d apart`);
      }
    }
    return {
      reference_date: today,
      formula: "score = (100 / max(1, days_left)) × weight + 6 × weak_topics + min(20, 4 × open_debts)",
      items,
      collisions,
      missing_data_notes: [...new Set(missing)],
    };
  }

  async function computeGradesProgress(sid) {
    const sem = await targetDb.semesters.get(sid);
    const grades = await targetDb.grades.where("semester_id").equals(sid).toArray();
    const subjects = (await targetDb.subjects.where("semester_id").equals(sid).toArray()).filter(
      (s) => s.ue_code !== "__SCHEDULE__"
    );
    const subjMap = new Map(subjects.map((s) => [s.id, s]));
    const groups = new Map();
    const flat = [];

    const sorted = [...grades].sort((a, b) => (a.graded_at || "").localeCompare(b.graded_at || "") || a.id - b.id);
    for (const g of sorted) {
      const maxS = Number(g.max_score || 20) > 0 ? Number(g.max_score || 20) : 20;
      const score = Number(g.score || 0);
      const weight = Number(g.weight || 1) > 0 ? Number(g.weight || 1) : 1;
      const score20 = Number(((score / maxS) * 20).toFixed(2));
      const linked = g.subject_id != null ? subjMap.get(g.subject_id) : null;
      const displayName = String(linked?.name || g.subject_name || "").trim();
      const key = g.subject_id != null ? `id:${g.subject_id}` : `name:${displayName.toLowerCase()}`;
      const item = { ...g, subject_name: displayName, score: Number(score.toFixed(2)), max_score: Number(maxS.toFixed(2)), score_20: score20, weight: Number(weight.toFixed(2)) };
      flat.push(item);
      if (!groups.has(key)) {
        const hasCoeff = linked?.coefficient != null && Number(linked.coefficient) > 0;
        groups.set(key, {
          subject_id: g.subject_id,
          subject_name: displayName,
          ue_code: linked?.ue_code || "",
          subject_coefficient: hasCoeff ? Number(Number(linked.coefficient).toFixed(2)) : 1.0,
          has_custom_coeff: hasCoeff,
          grades: [],
        });
      }
      groups.get(key).grades.push(item);
    }

    const subjectList = [];
    for (const grp of groups.values()) {
      const gs = grp.grades;
      const wSum = gs.reduce((a, x) => a + x.weight, 0);
      const weighted = wSum > 0 ? Number((gs.reduce((a, x) => a + x.score_20 * x.weight, 0) / wSum).toFixed(2)) : 0;
      const arith = gs.length ? Number((gs.reduce((a, x) => a + x.score_20, 0) / gs.length).toFixed(2)) : 0;
      const scores = gs.map((x) => x.score_20);
      subjectList.push({
        ...grp,
        average_20: weighted,
        arithmetic_20: arith,
        min_20: Math.min(...scores),
        max_20: Math.max(...scores),
        grade_count: gs.length,
        trend_delta: gs.length >= 2 ? Number((scores[scores.length - 1] - scores[0]).toFixed(2)) : null,
        status: weighted >= 14 ? "target" : weighted >= 10 ? "pass" : "risk",
      });
    }
    subjectList.sort((a, b) => a.subject_name.toLowerCase().localeCompare(b.subject_name.toLowerCase()));

    let overallWeighted = null;
    let overallArith = null;
    if (subjectList.length) {
      const cwSum = subjectList.reduce((a, s) => a + s.subject_coefficient, 0);
      overallWeighted = cwSum > 0 ? Number((subjectList.reduce((a, s) => a + s.average_20 * s.subject_coefficient, 0) / cwSum).toFixed(2)) : null;
      overallArith = Number((subjectList.reduce((a, s) => a + s.average_20, 0) / subjectList.length).toFixed(2));
    }
    const knownSet = new Set([...subjects.map((s) => s.name), ...subjectList.map((s) => s.subject_name)].filter(Boolean));
    return {
      semester: sem,
      summary: {
        overall_average_20: overallWeighted,
        overall_arithmetic_20: overallArith,
        uses_subject_coefficients: subjectList.some((s) => s.has_custom_coeff),
        annual_average_20: overallWeighted,
        annual_arithmetic_20: overallArith,
        annual_year_label: sem?.code ? `L${Math.ceil(Number((String(sem.code).match(/(\d+)/) || [0, 2])[1]) / 2)}` : "YEAR",
        annual_semesters: overallWeighted != null ? [{ id: sid, code: sem.code, title: sem.title, average_20: overallWeighted, arithmetic_20: overallArith, grade_count: flat.length, source: "grades" }] : [],
        total_grades: flat.length,
        total_subjects: subjectList.length,
        target_min: 14.0,
        target_max: 16.0,
        pass_threshold: 10.0,
        delta_to_14: overallWeighted != null ? Number((14 - overallWeighted).toFixed(2)) : null,
        delta_to_16: overallWeighted != null ? Number((16 - overallWeighted).toFixed(2)) : null,
        best_subject: subjectList.length ? subjectList.reduce((a, b) => (b.average_20 > a.average_20 ? b : a)) : null,
        lowest_subject: subjectList.length ? subjectList.reduce((a, b) => (b.average_20 < a.average_20 ? b : a)) : null,
        below_pass_count: subjectList.filter((s) => s.average_20 < 10).length,
      },
      subjects: subjectList,
      grades: flat,
      known_subjects: [...knownSet].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase())),
    };
  }

  async function recordHistory(actionType, description, beforeSnap, afterSnap = {}) {
    const gid = `chg_${Math.random().toString(36).slice(2, 12)}`;
    await targetDb.change_history.add({
      change_group_id: gid,
      action_type: actionType,
      description,
      before_snapshot_json: JSON.stringify(beforeSnap || {}),
      after_snapshot_json: JSON.stringify(afterSnap || {}),
      undone: false,
      created_at: nowLocalIso(),
    });
    return gid;
  }

  async function request(rawPath, opts = {}) {
    const method = String(opts.method || "GET").toUpperCase();
    const url = new URL(rawPath, "http://local.pwa");
    const pathname = url.pathname;
    const qp = url.searchParams;
    const body = opts.json !== undefined ? opts.json : (typeof opts.body === "string" ? JSON.parse(opts.body) : opts.body);

    const sem = await getActiveSemester();
    const sid = sem.id;
    const settings = await getSettings();
    const today = nowLocalIso(settings.timezone).slice(0, 10);

    // Health
    if (pathname === "/health" && method === "GET") {
      return { status: "ok", timezone: settings.timezone || "Europe/Paris", db_backend: "indexeddb", now: nowLocalIso(settings.timezone) };
    }

    // Settings
    if (pathname === "/api/settings" && method === "GET") {
      return { settings, chat: await getChatProfile() };
    }
    if (pathname === "/api/settings" && method === "PUT") {
      const patch = body && typeof body === "object" ? { ...body } : {};
      delete patch.ai_enabled;
      delete patch.ai_model;
      await targetDb.settings.update(1, { ...patch, updated_at: nowLocalIso(settings.timezone) });
      return { settings: await getSettings() };
    }

    // Semesters
    if (pathname === "/api/semesters" && method === "GET") {
      return { semesters: await listSemesters(), active: sem };
    }
    if (pathname === "/api/semesters" && method === "POST") {
      const code = String(body?.code || "").trim().toUpperCase().slice(0, 24);
      if (!code) throw httpError(400, "Semester code is required.");
      const existing = await targetDb.semesters.where("code").equals(code).first();
      if (existing) throw httpError(400, `Semester ${code} already exists.`);
      const id = await targetDb.semesters.add({
        code,
        title: String(body?.title || "").trim().slice(0, 100) || `Semester ${code}`,
        status: "active",
        final_grade: null,
        completed_at: null,
        created_at: nowLocalIso(settings.timezone),
      });
      if (body?.activate !== false) await targetDb.settings.update(1, { active_semester_id: id });
      return { semester: await targetDb.semesters.get(id), semesters: await listSemesters() };
    }
    let m;
    if ((m = /^\/api\/semesters\/(\d+)\/activate$/.exec(pathname)) && method === "POST") {
      const id = Number(m[1]);
      const target = await targetDb.semesters.get(id);
      if (!target) throw httpError(404, "Semester not found.");
      await targetDb.settings.update(1, { active_semester_id: id });
      return { active: target, semesters: await listSemesters() };
    }
    if ((m = /^\/api\/semesters\/(\d+)\/complete$/.exec(pathname)) && method === "POST") {
      const id = Number(m[1]);
      const target = await targetDb.semesters.get(id);
      if (!target) throw httpError(404, "Semester not found.");
      const fg = body?.final_grade != null ? Number(body.final_grade) : null;
      await targetDb.semesters.update(id, { status: "archived", final_grade: fg, completed_at: nowLocalIso(settings.timezone) });
      return { semester: await targetDb.semesters.get(id), semesters: await listSemesters() };
    }
    if ((m = /^\/api\/semesters\/(\d+)\/reopen$/.exec(pathname)) && method === "POST") {
      const id = Number(m[1]);
      const target = await targetDb.semesters.get(id);
      if (!target) throw httpError(404, "Semester not found.");
      await targetDb.semesters.update(id, { status: "active", final_grade: null, completed_at: null });
      await targetDb.settings.update(1, { active_semester_id: id });
      return { semester: await targetDb.semesters.get(id), semesters: await listSemesters() };
    }

    // Today / Week / Month
    if (pathname === "/api/today" && method === "GET") {
      const d = qp.get("target_date") || today;
      const [, sunday] = weekBounds(d);
      const events = [...(await listEventsRange(sid, d, d)), ...(await examRowsAsEvents(sid, d, d))].sort((a, b) => a.start_at.localeCompare(b.start_at));
      const allTasks = await targetDb.tasks.where("semester_id").equals(sid).toArray();
      const dayTasks = allTasks.filter((t) => t.status !== "cancelled" && ((t.due_at && t.due_at.startsWith(d)) || events.some((e) => e.id === t.scheduled_event_id)));
      const overdue = allTasks.filter((t) => t.status !== "done" && t.status !== "cancelled" && Number(t.progress_pct || 0) < 100 && !dayTasks.some((dt) => dt.id === t.id));
      const exams = await computeExamPriorities(sid, d);
      const regime = await computeDayRegime(sid, d);
      return {
        date: d,
        semester: sem,
        semesters: await listSemesters(),
        has_demo_data: (await targetDb.calendar_events.where("semester_id").equals(sid).toArray()).some((e) => e.is_demo),
        regime,
        uni_classes: events.filter((e) => ["CM", "TD", "TP", "exam", "control"].includes(e.event_type) && e.status === "active"),
        study_blocks: events.filter((e) => ["self_study", "review", "homework", "extra_course"].includes(e.event_type) && e.status === "active"),
        events,
        checkin: {
          date: d,
          sunday_date: sunday,
          persona: settings.pet_persona || "vader",
          tasks: dayTasks,
          total_remaining_min: dayTasks.filter((t) => t.status !== "done").reduce((a, t) => a + Number(t.remaining_min ?? t.estimated_min ?? 0), 0),
          proposals: [],
          overflow: [],
          sunday_free: true,
          sunday_already_min: 0,
          sunday_added_min: 0,
          sunday_remaining_reserve_min: Number(settings.sunday_soft_reserve_min || 120),
          sunday_soft_cap_min: Number(settings.sunday_soft_reserve_min || 120),
          sunday_exam_max_min: Number(settings.sunday_exam_max_min || 480),
          sunday_programming: { active: false, reason: "stage3_pending" },
          can_request_extended_sunday: false,
          deadline_warnings: [],
          repeat_warnings: [],
          message_text: "",
        },
        overdue_tasks: overdue,
        sunday_programming: { active: false, reason: "stage3_pending" },
        next_exam: exams.items[0] || null,
        ai_status: await getAiStatus(),
      };
    }

    if (pathname === "/api/week" && method === "GET") {
      const span = Math.max(1, Math.min(42, Number(qp.get("days") || 7)));
      const startParam = qp.get("start_date");
      const targetParam = qp.get("target_date");
      let monday;
      let rolling = false;
      if (startParam) {
        monday = startParam.slice(0, 10);
        rolling = true;
      } else {
        [monday] = weekBounds((targetParam || today).slice(0, 10));
      }
      const sunday = addDays(monday, span - 1);
      const events = [...(await listEventsRange(sid, monday, sunday)), ...(await examRowsAsEvents(sid, monday, sunday))].sort((a, b) => a.start_at.localeCompare(b.start_at));
      const days = [];
      for (let i = 0; i < span; i += 1) {
        const cur = addDays(monday, i);
        days.push({
          date: cur,
          weekday: weekdayMon0(cur),
          iso_week: isoWeekNumber(cur),
          regime: await computeDayRegime(sid, cur),
          events: events.filter((e) => e.start_at.startsWith(cur)),
        });
      }
      return {
        monday,
        sunday,
        iso_week: isoWeekNumber(monday),
        rolling,
        semester: sem,
        has_demo_data: events.some((e) => e.is_demo),
        sunday_programming: { active: false, reason: "stage3_pending" },
        days,
        events,
        palette: settings.palette,
      };
    }

    if (pathname === "/api/month" && method === "GET") {
      const y = Number(qp.get("year") || today.slice(0, 4));
      const mo = Number(qp.get("month") || today.slice(5, 7));
      const lastDay = new Date(Date.UTC(y, mo, 0)).getUTCDate();
      const startD = `${y}-${pad2(mo)}-01`;
      const endD = `${y}-${pad2(mo)}-${pad2(lastDay)}`;
      const events = (await listEventsRange(sid, startD, endD)).filter((e) => e.event_type !== "commute_to" && e.event_type !== "commute_home");
      const exams = (await targetDb.exams.where("semester_id").equals(sid).toArray()).filter(
        (e) => e.exam_at >= `${startD}T00:00` && e.exam_at < `${addDays(endD, 1)}T00:00`
      );
      return { year: y, month: mo, start_date: startD, end_date: endD, events, exams, palette: settings.palette };
    }

    // Subjects
    if (pathname === "/api/subjects" && method === "GET") {
      const rows = (await targetDb.subjects.where("semester_id").equals(sid).toArray()).filter((s) => s.ue_code !== "__SCHEDULE__");
      rows.sort((a, b) => String(a.name).localeCompare(String(b.name)));
      return { subjects: rows };
    }
    if (pathname === "/api/subjects" && method === "POST") {
      const name = String(body?.name || "").trim();
      if (!name) throw httpError(400, "Subject name is required.");
      const id = await targetDb.subjects.add({
        semester_id: sid,
        name,
        ue_code: String(body?.ue_code || "").trim(),
        coefficient: body?.coefficient ?? null,
        ects: body?.ects ?? null,
        is_in_official_schedule: body?.is_in_official_schedule !== false,
        is_programming: Boolean(body?.is_programming),
        cm_attendance_default: "self_study",
        difficulty: Number(body?.difficulty || 3),
        weak_topics: [],
        absence_count: 0,
      });
      return await targetDb.subjects.get(id);
    }
    if ((m = /^\/api\/subjects\/(\d+)\/absences$/.exec(pathname)) && method === "POST") {
      const id = Number(m[1]);
      const row = await targetDb.subjects.get(id);
      if (!row) throw httpError(404, "Subject not found.");
      const newCnt = body?.count != null ? Math.max(0, Number(body.count)) : Math.max(0, Number(row.absence_count || 0) + Number(body?.delta || 0));
      await targetDb.subjects.update(id, { absence_count: newCnt });
      return { subject_id: id, name: row.name, absence_count: newCnt, is_danger: newCnt >= Number(settings.absence_critical_threshold || 2) };
    }

    // Events
    if (pathname === "/api/events/conflicts" && method === "GET") {
      const startAt = qp.get("start_at") || "";
      const endAt = qp.get("end_at") || "";
      const excl = qp.get("exclude_event_id") ? Number(qp.get("exclude_event_id")) : null;
      const rows = await targetDb.calendar_events.where("semester_id").equals(sid).toArray();
      const conflicts = rows.filter(
        (e) =>
          e.id !== excl &&
          e.status === "active" &&
          e.source_layer !== "auto_sunday_prog" &&
          e.event_type !== "commute_to" &&
          e.event_type !== "commute_home" &&
          e.start_at < endAt &&
          e.end_at > startAt
      );
      return { conflicts, has_conflict: conflicts.length > 0 };
    }
    if (pathname === "/api/events" && method === "POST") {
      const nowS = nowLocalIso(settings.timezone);
      const etype = String(body?.event_type || "self_study");
      const att = body?.attendance_mode || (etype === "CM" ? settings.cm_attendance_default : etype === "TD" ? settings.td_attendance_default : etype === "TP" ? settings.tp_attendance_default : "self_study");
      const startAt = String(body?.start_at || "").slice(0, 16);
      const endAt = String(body?.end_at || "").slice(0, 16);
      if (!startAt || !endAt || endAt <= startAt) throw httpError(400, "End time must be after start time.");
      const id = await targetDb.calendar_events.add({
        semester_id: sid,
        source_layer: "user_override",
        subject_id: body?.subject_id ?? null,
        title: String(body?.title || "Event").trim(),
        event_type: etype,
        is_demo: false,
        attendance_mode: att,
        start_at: startAt,
        end_at: endAt,
        building: String(body?.building || ""),
        room: String(body?.room || ""),
        teacher: String(body?.teacher || ""),
        topic: String(body?.topic || ""),
        materials: [],
        notes: String(body?.notes || ""),
        status: "active",
        attendance_status: "normal",
        moved_to_event_id: null,
        moved_from_event_id: null,
        pinned: Boolean(body?.pinned),
        series_id: null,
        external_uid: null,
        change_group_id: null,
        created_at: nowS,
        updated_at: nowS,
      });
      const ev = await targetDb.calendar_events.get(id);
      await recordHistory("create_event", `Created: ${ev.title}`, { semester_id: sid, created_event_ids: [id], dates: [startAt.slice(0, 10)] }, { events: [ev] });
      return { event: ev, auto_plan: null };
    }
    if ((m = /^\/api\/events\/(\d+)\/move$/.exec(pathname)) && method === "POST") {
      const id = Number(m[1]);
      const old = await targetDb.calendar_events.get(id);
      if (!old) throw httpError(404, "Event not found.");
      const newStart = String(body?.new_start_at || old.start_at).slice(0, 16);
      const newEnd = String(body?.new_end_at || old.end_at).slice(0, 16);
      if (newEnd <= newStart) throw httpError(400, "End time must be after start time.");
      const finalRoom = body?.new_room != null ? String(body.new_room) : old.room;
      const finalBld = body?.new_building != null ? String(body.new_building) : old.building;
      if (newStart === old.start_at && newEnd === old.end_at) {
        await targetDb.calendar_events.update(id, { room: finalRoom, building: finalBld, updated_at: nowLocalIso(settings.timezone) });
        const upd = await targetDb.calendar_events.get(id);
        return { applied: true, in_place: true, event: upd, old_event: null, new_event: upd, conflicts: [], affected_tasks: [] };
      }
      const nowS = nowLocalIso(settings.timezone);
      const newId = await targetDb.calendar_events.add({
        ...old,
        id: undefined,
        start_at: newStart,
        end_at: newEnd,
        room: finalRoom,
        building: finalBld,
        moved_from_event_id: id,
        moved_to_event_id: null,
        status: "active",
        pinned: true,
        created_at: nowS,
        updated_at: nowS,
      });
      await targetDb.calendar_events.update(id, { status: "moved_from", moved_to_event_id: newId, updated_at: nowS });
      const gid = await recordHistory("move_event", `Moved: ${old.title}`, { semester_id: sid, events: [old], created_event_ids: [newId], moved_pairs: [[id, newId]], dates: [old.start_at.slice(0, 10), newStart.slice(0, 10)] }, {});
      return { applied: true, in_place: false, change_group_id: gid, old_event: await targetDb.calendar_events.get(id), new_event: await targetDb.calendar_events.get(newId), conflicts: [], affected_tasks: [] };
    }
    if ((m = /^\/api\/events\/(\d+)\/cancel$/.exec(pathname)) && method === "POST") {
      const id = Number(m[1]);
      const old = await targetDb.calendar_events.get(id);
      if (!old) throw httpError(404, "Event not found.");
      await targetDb.calendar_events.update(id, { status: "cancelled", updated_at: nowLocalIso(settings.timezone) });
      const gid = await recordHistory("cancel_event", `Cancelled: ${old.title}`, { semester_id: sid, events: [old], dates: [old.start_at.slice(0, 10)] }, {});
      return { change_group_id: gid, event: await targetDb.calendar_events.get(id) };
    }
    if ((m = /^\/api\/events\/(\d+)$/.exec(pathname)) && method === "DELETE") {
      const id = Number(m[1]);
      const old = await targetDb.calendar_events.get(id);
      if (!old) throw httpError(404, "Event not found.");
      await targetDb.calendar_events.delete(id);
      const gid = await recordHistory("delete_event", `Deleted: ${old.title}`, { semester_id: sid, deleted_events: [old], dates: [old.start_at.slice(0, 10)] }, {});
      return { deleted: true, id, title: old.title, status: old.status, change_group_id: gid };
    }
    if ((m = /^\/api\/events\/(\d+)\/absence$/.exec(pathname)) && method === "POST") {
      const id = Number(m[1]);
      const ev = await targetDb.calendar_events.get(id);
      if (!ev) throw httpError(404, "Event not found.");
      const curAbsent = ev.attendance_status === "absent";
      const nextAbsent = body?.absent == null ? !curAbsent : Boolean(body.absent);
      let absences = 0;
      await targetDb.calendar_events.update(id, { attendance_status: nextAbsent ? "absent" : "normal", updated_at: nowLocalIso(settings.timezone) });
      if (ev.subject_id != null) {
        const sub = await targetDb.subjects.get(ev.subject_id);
        if (sub) {
          absences = Math.max(0, Number(sub.absence_count || 0) + (nextAbsent === curAbsent ? 0 : nextAbsent ? 1 : -1));
          await targetDb.subjects.update(ev.subject_id, { absence_count: absences });
        }
      }
      return { event_id: id, subject_id: ev.subject_id, attendance_status: nextAbsent ? "absent" : "normal", subject_absences: absences, is_danger: absences >= Number(settings.absence_critical_threshold || 2) };
    }

    // Tasks
    if (pathname === "/api/tasks" && method === "GET") {
      let rows = await targetDb.tasks.where("semester_id").equals(sid).toArray();
      if (qp.get("status")) rows = rows.filter((t) => t.status === qp.get("status"));
      if (qp.get("subject_id")) rows = rows.filter((t) => String(t.subject_id) === qp.get("subject_id"));
      return { tasks: rows, today_date: today };
    }
    if (pathname === "/api/tasks" && method === "POST") {
      const nowS = nowLocalIso(settings.timezone);
      const est = Math.max(5, Number(body?.estimated_min || 45));
      const id = await targetDb.tasks.add({
        semester_id: sid,
        subject_id: body?.subject_id ?? null,
        linked_event_id: body?.linked_event_id ?? null,
        scheduled_event_id: body?.scheduled_event_id ?? null,
        reserve_event_id: null,
        title: String(body?.title || "").trim(),
        action_text: String(body?.action_text || ""),
        material_ref: String(body?.material_ref || ""),
        done_criterion: String(body?.done_criterion || ""),
        category: String(body?.category || "self_study"),
        estimated_min: est,
        progress_pct: 0,
        completed_units: null,
        total_units: null,
        remaining_min: est,
        remaining_min_manual: false,
        auto_plan_pending: 0,
        actual_min: 0,
        due_at: body?.due_at || null,
        status: "not_started",
        reschedule_count: 0,
        priority_score: Number(body?.priority_score || 0),
        is_demo: false,
        created_at: nowS,
        updated_at: nowS,
      });
      return { task: await targetDb.tasks.get(id) };
    }
    if ((m = /^\/api\/tasks\/(\d+)\/progress$/.exec(pathname)) && method === "POST") {
      const id = Number(m[1]);
      const t = await targetDb.tasks.get(id);
      if (!t) throw httpError(404, "Task not found.");
      let pct = Number(t.progress_pct || 0);
      if (body?.progress_input != null) {
        const sVal = String(body.progress_input).trim();
        const ratio = /^(\d+(?:[.,]\d+)?)\s*(?:из|з|of|sur|\/)\s*(\d+(?:[.,]\d+)?)$/i.exec(sVal);
        if (ratio) pct = Math.round((Number(ratio[1].replace(",", ".")) / Math.max(0.001, Number(ratio[2].replace(",", ".")))) * 100);
        else pct = Math.round(Number(sVal.replace("%", "").replace(",", ".")));
      }
      pct = Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 0));
      const approx = pct >= 100 ? 0 : Math.max(5, Math.round((Number(t.estimated_min || 45) * (100 - pct)) / 100));
      const rem = pct >= 100 ? 0 : body?.manual_remaining_min != null ? Math.max(0, Number(body.manual_remaining_min)) : approx;
      const status = body?.status || (pct >= 100 ? "done" : pct > 0 ? "partial" : "not_started");
      await targetDb.tasks.update(id, { progress_pct: pct, remaining_min: rem, remaining_min_manual: body?.manual_remaining_min != null, status, updated_at: nowLocalIso(settings.timezone) });
      return { task: await targetDb.tasks.get(id), approx_remaining_min: approx, released_reserve_date: null, reserve_freed: false, idempotent_replay: false };
    }

    // Grades
    if (pathname === "/api/grades" && method === "GET") return await computeGradesProgress(sid);
    if (pathname === "/api/grades" && method === "POST") {
      const nowS = nowLocalIso(settings.timezone);
      const maxS = Number(body?.max_score ?? 20);
      const score = Number(body?.score ?? 0);
      if (maxS <= 0 || score < 0 || score > maxS) throw httpError(400, "Invalid score range.");
      const id = await targetDb.grades.add({
        semester_id: sid,
        subject_id: body?.subject_id ?? null,
        subject_name: String(body?.subject_name || "").trim(),
        exam_title: String(body?.exam_title || "").trim() || "#1",
        score,
        max_score: maxS,
        weight: Math.max(0.01, Number(body?.weight ?? 1)),
        graded_at: String(body?.graded_at || today).slice(0, 10),
        notes: String(body?.notes || "").trim(),
        created_at: nowS,
        updated_at: nowS,
      });
      return { grade: await targetDb.grades.get(id), progress: await computeGradesProgress(sid) };
    }
    if ((m = /^\/api\/grades\/(\d+)$/.exec(pathname)) && method === "PUT") {
      const id = Number(m[1]);
      if (!(await targetDb.grades.get(id))) throw httpError(404, "Grade not found.");
      await targetDb.grades.update(id, { ...body, updated_at: nowLocalIso(settings.timezone) });
      return { grade: await targetDb.grades.get(id), progress: await computeGradesProgress(sid) };
    }
    if ((m = /^\/api\/grades\/(\d+)$/.exec(pathname)) && method === "DELETE") {
      const id = Number(m[1]);
      await targetDb.grades.delete(id);
      return { deleted: true, id, progress: await computeGradesProgress(sid) };
    }

    // Exams
    if (pathname === "/api/exams" && method === "GET") {
      const exams = (await targetDb.exams.where("semester_id").equals(sid).toArray()).sort((a, b) => a.exam_at.localeCompare(b.exam_at));
      return { exams };
    }
    if (pathname === "/api/exams" && method === "POST") {
      const id = await targetDb.exams.add({
        semester_id: sid,
        subject_id: body?.subject_id ?? null,
        title: String(body?.title || "").trim(),
        exam_at: String(body?.exam_at || "").slice(0, 16),
        duration_min: Number(body?.duration_min || 120),
        room: String(body?.room || ""),
        weight: body?.weight ?? null,
        buffer_days: Number(body?.buffer_days ?? 3),
        is_demo: false,
      });
      return await targetDb.exams.get(id);
    }
    if ((m = /^\/api\/exams\/(\d+)$/.exec(pathname)) && method === "DELETE") {
      const id = Number(m[1]);
      await targetDb.exams.delete(id);
      return { deleted: true, id };
    }
    if (pathname === "/api/exams/priorities" && method === "GET") {
      return await computeExamPriorities(sid, qp.get("ref_date"));
    }

    // Materials (Stage 4 upgrades PDF extraction & SHA-256)
    if (pathname === "/api/materials/folders" && method === "GET") {
      const subjects = (await targetDb.subjects.where("semester_id").equals(sid).toArray()).sort((a, b) => String(a.name).localeCompare(String(b.name)));
      const files = await targetDb.material_files.where("semester_id").equals(sid).toArray();
      const folders = subjects.map((s) => {
        const list = files.filter((f) => f.subject_id === s.id).map(({ file_b64, extracted_text, ...meta }) => ({ ...meta, has_text: Boolean(extracted_text) }));
        return { subject_id: s.id, subject_name: s.name, ue_code: s.ue_code || "", is_schedule_folder: s.ue_code === "__SCHEDULE__", file_count: list.length, files: list };
      });
      return { folders };
    }
    if ((m = /^\/api\/materials\/files\/(\d+)\/link$/.exec(pathname)) && method === "POST") {
      return { file_id: Number(m[1]), view_url: "", download_url: "" };
    }
    if ((m = /^\/api\/materials\/files\/(\d+)$/.exec(pathname)) && method === "DELETE") {
      const id = Number(m[1]);
      await targetDb.material_files.delete(id);
      return { deleted: true, id };
    }

    // History / Proposals / AI
    if (pathname === "/api/history" && method === "GET") {
      const limit = Math.max(1, Number(qp.get("limit") || 30));
      const rows = (await targetDb.change_history.orderBy("id").reverse().limit(limit).toArray());
      return { history: rows.map((r) => ({ id: r.id, change_group_id: r.change_group_id, action_type: r.action_type, description: r.description, undone: Boolean(r.undone), created_at: r.created_at })) };
    }
    if (pathname === "/api/history/clear" && method === "POST") {
      const cnt = await targetDb.change_history.count();
      await targetDb.change_history.clear();
      return { cleared: true, deleted: cnt };
    }
    if (pathname === "/api/proposals" && method === "GET") {
      const status = qp.get("status");
      let rows = await targetDb.pending_proposals.where("semester_id").equals(sid).toArray();
      if (status) rows = rows.filter((p) => p.status === status);
      return { proposals: rows.reverse() };
    }
    if (pathname === "/api/ai/status" && method === "GET") {
      return { status: await getAiStatus(), recent_usage: await targetDb.ai_usage_log.orderBy("id").reverse().limit(15).toArray() };
    }
    if (pathname === "/api/chat-profile" && method === "GET") return await getChatProfile();
    if (pathname === "/api/chat-profile" && method === "POST") return await getChatProfile();
    if (pathname === "/api/ai/chat" && method === "POST") {
      return {
        ai_used: false,
        ai_unavailable: true,
        needs_api_key: true,
        reply: "AI BYOK integration is scheduled for Stage 5. All local calendar, task, exam, and grade features work fully offline.",
        proposal: null,
      };
    }

    // Backup export / restore / wipe (NEVER includes vault_keys)
    if (pathname === "/api/backup/export" && method === "GET") {
      const tables = {};
      for (const tbl of BACKUP_TABLES) {
        tables[tbl] = await targetDb[tbl].toArray();
      }
      return { format: "study-planner-s4-backup", version: 2, exported_at: nowLocalIso(settings.timezone), tables };
    }
    if (pathname === "/api/backup/restore" && method === "POST") {
      if (!body || body.format !== "study-planner-s4-backup" || typeof body.tables !== "object") {
        throw httpError(400, "Invalid backup file format.");
      }
      const counts = {};
      await targetDb.transaction("rw", BACKUP_TABLES.map((t) => targetDb[t]).concat([targetDb.idempotency_keys]), async () => {
        for (const tbl of BACKUP_TABLES) await targetDb[tbl].clear();
        await targetDb.idempotency_keys.clear();
        for (const tbl of BACKUP_TABLES) {
          const rows = Array.isArray(body.tables[tbl]) ? body.tables[tbl] : [];
          if (rows.length) await targetDb[tbl].bulkPut(rows);
          counts[tbl] = rows.length;
        }
      });
      await initDatabase(targetDb, { requestPersist: false });
      return { restored: true, counts };
    }
    if (pathname === "/api/backup/wipe" && method === "POST") {
      await targetDb.transaction("rw", BACKUP_TABLES.map((t) => targetDb[t]).concat([targetDb.idempotency_keys]), async () => {
        for (const tbl of BACKUP_TABLES) await targetDb[tbl].clear();
        await targetDb.idempotency_keys.clear();
      });
      await initDatabase(targetDb, { defaultLang: settings.ui_lang || "en", requestPersist: false });
      return { wiped: true };
    }

    // Safe defaults for Stage 3 endpoints called during UI navigation
    if (pathname.startsWith("/api/checkin/") && pathname.endsWith("/minimum-day")) {
      return { date: today, task: null, message: "No open tasks for today." };
    }
    if (pathname.startsWith("/api/checkin/") && method === "GET") {
      return { date: today, tasks: [], total_remaining_min: 0, proposals: [], overflow: [], sunday_free: true, sunday_already_min: 0, sunday_added_min: 0, sunday_remaining_reserve_min: Number(settings.sunday_soft_reserve_min || 120), sunday_soft_cap_min: Number(settings.sunday_soft_reserve_min || 120), sunday_exam_max_min: Number(settings.sunday_exam_max_min || 480), sunday_programming: { active: false }, can_request_extended_sunday: false, deadline_warnings: [], repeat_warnings: [], message_text: "" };
    }
    if (pathname === "/api/demo/clear" && method === "POST") {
      return { cleared_events: 0 };
    }

    throw httpError(404, `Endpoint not yet implemented locally: ${method} ${pathname}`);
  }

  async function fetchMaterialBlob(fileId) {
    const row = await targetDb.material_files.get(Number(fileId));
    if (!row || !row.file_b64) throw httpError(404, "Material file not found.");
    const binary = atob(row.file_b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: row.mime_type || "application/pdf" });
  }

  return { request, fetchMaterialBlob, db: targetDb };
}

export const localApi = createLocalApi(defaultDb);
