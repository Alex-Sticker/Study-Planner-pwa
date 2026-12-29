import "fake-indexeddb/auto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDatabase, initDatabase, updateSettings } from "../../src/db/database.js";
import { autoPlanWeek, consolidateFragmentedAutoPlanBlocks } from "../../src/domain/autoPlan.js";
import {
  activateSickDay,
  buildEveningCheckin,
  confirmRescheduleProposal,
  createTask,
  getMinimumViableDay,
  getTask,
  updateTaskProgress,
} from "../../src/domain/checkin.js";
import { getDayRegime } from "../../src/domain/commute.js";
import { buildTomorrowDigest } from "../../src/domain/digest.js";
import {
  createEvent,
  deleteEvent,
  findConflicts,
  listEventsRange,
  moveEvent,
  undoChange,
} from "../../src/domain/events.js";
import { computeExamPriorities } from "../../src/domain/examPriority.js";
import { createGrade, getGradesProgress } from "../../src/domain/grades.js";
import { getDailyQuote } from "../../src/domain/motivation.js";
import { VALID_PERSONAS } from "../../src/domain/personaVoice.js";
import { parseProgressInput } from "../../src/domain/progressParser.js";
import { seedDemoWeek } from "../../src/domain/seedDemo.js";
import { completeSemester, createSemester } from "../../src/domain/semesters.js";
import { extractSubjectNameFromTitle, inferDisplayKind, sortMaterialFiles } from "../../src/domain/subjectMatcher.js";
import { syncSundayProgramming } from "../../src/domain/sundayProgramming.js";
import {
  dateOrdinal,
  dayIso,
  isQuietTime,
  overlaps,
  parseIso,
  resetNowProvider,
  setActiveTimeZone,
  setNowProvider,
  toIso,
  weekBounds,
} from "../../src/domain/timeUtils.js";
import { fillVacationDays } from "../../src/domain/vacation.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES = JSON.parse(fs.readFileSync(path.join(__dirname, "python-reference-fixtures.json"), "utf8"));
const FIXED_NOW_MS = Date.parse("2027-01-18T08:00:00+01:00");

const openDbs = [];

async function makeDb() {
  const db = createDatabase(`sp_parity_${Date.now()}_${Math.random()}`);
  openDbs.push(db);
  await initDatabase(db, { requestPersist: false, defaultLang: "ru" });
  await updateSettings(db, { ui_lang: "ru", pet_persona: "vader" });
  return db;
}

beforeEach(() => {
  setActiveTimeZone("Europe/Paris");
  setNowProvider(() => FIXED_NOW_MS);
});

afterEach(async () => {
  resetNowProvider();
  setActiveTimeZone("Europe/Paris");
  while (openDbs.length) {
    const d = openDbs.pop();
    try {
      d.close();
      await Dexie.delete(d.name);
    } catch {
      // Ignore cleanup errors
    }
  }
});

describe("Python vs JS parity suite (reference/app/*)", () => {
  it("time_utils matches Python Europe/Paris + DST + ordinal", () => {
    const f = FIXTURES.time_utils;
    expect(toIso(new Date(FIXED_NOW_MS))).toBe(f.fixed_now_iso);
    expect(toIso(dayIso("2027-01-18", "08:30"))).toBe(f.winter_iso);
    expect(toIso(dayIso("2027-07-15", "08:30"))).toBe(f.summer_iso);
    expect(toIso(dayIso("2027-03-28", "01:30"))).toBe(f.dst_spring_before);
    expect(toIso(dayIso("2027-03-28", "03:30"))).toBe(f.dst_spring_after);
    expect(toIso(dayIso("2027-10-31", "01:30"))).toBe(f.dst_fall_before);
    expect(toIso(dayIso("2027-10-31", "03:30"))).toBe(f.dst_fall_after);
    expect(toIso(parseIso("2027-07-15T12:00:00Z"))).toBe(f.parse_utc_to_paris);
    expect(weekBounds("2027-01-21")).toEqual(f.week_bounds_2027_01_21);
    expect(overlaps(dayIso("2027-01-18", "10:00"), dayIso("2027-01-18", "12:00"), dayIso("2027-01-18", "11:30"), dayIso("2027-01-18", "13:00"))).toBe(f.overlaps_true);
    expect(overlaps(dayIso("2027-01-18", "10:00"), dayIso("2027-01-18", "12:00"), dayIso("2027-01-18", "12:00"), dayIso("2027-01-18", "13:00"))).toBe(f.overlaps_false_touch);
    expect(isQuietTime(dayIso("2027-01-18", "23:45"), "23:30", "08:00")).toBe(f.quiet_wrap_late);
    expect(isQuietTime(dayIso("2027-01-18", "07:59"), "23:30", "08:00")).toBe(f.quiet_wrap_early);
    expect(isQuietTime(dayIso("2027-01-18", "08:00"), "23:30", "08:00")).toBe(f.quiet_wrap_day);
    expect(dateOrdinal("2027-01-18")).toBe(f.ordinal_2027_01_18);
  });

  it("progress_parser matches Python across ratios, percentages, manual overrides, and banker rounding", () => {
    for (const c of FIXTURES.progress_parser) {
      expect(parseProgressInput(c.input, c.estimated_min, c.manual_remaining_min)).toEqual(c.expected);
    }
  });

  it("seed_demo, commute, exam_priority, sunday_programming, digest, and persona quotes match Python", async () => {
    const f = FIXTURES.seed_commute_exam;
    const db = await makeDb();
    const seedRes = await seedDemoWeek(db, "2027-01-18");
    expect(seedRes).toEqual(f.seed);

    const regimes = [];
    for (let i = 0; i < 7; i += 1) {
      regimes.push(await getDayRegime(db, `2027-01-${String(18 + i).padStart(2, "0")}`));
    }
    expect(regimes).toEqual(f.regimes);

    const monCommutes = (await listEventsRange(db, "2027-01-18", "2027-01-18"))
      .filter((e) => e.event_type === "commute_to" || e.event_type === "commute_home")
      .map((e) => ({ event_type: e.event_type, start_at: e.start_at, end_at: e.end_at }));
    expect(monCommutes).toEqual(f.mon_commutes);

    await db.exams.add({
      semester_id: 1,
      subject_id: null,
      title: "Colloque Chimie",
      exam_at: "2027-01-29T14:00+01:00",
      duration_min: 60,
      room: "A1",
      weight: null,
      buffer_days: 3,
      is_demo: false,
    });
    const prio = await computeExamPriorities(db, "2027-01-18");
    expect(prio).toEqual(f.exam_priorities);

    const spDemo = await syncSundayProgramming(db, "2027-01-24");
    const spPick = Object.fromEntries(
      ["sunday_date", "active", "reason", "language", "is_official_priority", "start_at", "end_at", "other_load_min"].map((k) => [k, spDemo[k]])
    );
    expect(spPick).toEqual(f.sunday_prog_demo);

    expect((await buildTomorrowDigest(db, "2027-01-18")).message_text).toBe(f.digest_ru);
    await updateSettings(db, { ui_lang: "uk", pet_persona: "mando" });
    expect((await buildTomorrowDigest(db, "2027-01-18")).message_text).toBe(f.digest_uk);
    await updateSettings(db, { ui_lang: "fr", pet_persona: "eiffel" });
    expect((await buildTomorrowDigest(db, "2027-01-18")).message_text).toBe(f.digest_fr);

    for (const p of VALID_PERSONAS) {
      for (const lang of ["ru", "uk", "fr"]) {
        expect(getDailyQuote("2027-01-18", lang, 0, p).text).toBe(f.quotes[`${p}:${lang}`]);
      }
    }
  });

  it("grades tracking, weighted means, and paired annual L2 average match Python", async () => {
    const f = FIXTURES.grades;
    const db = await makeDb();
    const s3 = await createSemester(db, "S3", "L2 S3", false);
    await completeSemester(db, s3.id, 13.5);
    await db.subjects.add({ semester_id: 1, name: "Physique", ue_code: "UE1", coefficient: 2.0, is_in_official_schedule: 1, is_programming: 0, absence_count: 0 });
    await db.subjects.add({ semester_id: 1, name: "Chimie", ue_code: "UE2", coefficient: 1.0, is_in_official_schedule: 1, is_programming: 0, absence_count: 0 });

    await createGrade(db, { subject_name: "Physique", exam_title: "CC1", score: 7.5, max_score: 10, weight: 1, graded_at: "2027-01-10" });
    await createGrade(db, { subject_name: "Physique", exam_title: "Partiel", score: 17, max_score: 20, weight: 2, graded_at: "2027-01-15" });
    await createGrade(db, { subject_name: "Chimie", exam_title: "CC1", score: 9, max_score: 20, weight: 1, graded_at: "2027-01-12" });

    const prog = await getGradesProgress(db);
    expect(prog.summary).toEqual(f.summary);
    expect(
      prog.subjects.map((s) => ({
        subject_name: s.subject_name,
        subject_coefficient: s.subject_coefficient,
        average_20: s.average_20,
        arithmetic_20: s.arithmetic_20,
        trend_delta: s.trend_delta,
        status: s.status,
      }))
    ).toEqual(f.subjects);
  });

  it("sunday_programming matches Python priority, >=4h hiding, and disabled state", async () => {
    const f = FIXTURES.sunday_programming;
    const db = await makeDb();
    await db.subjects.add({ semester_id: 1, name: "SystemVerilog", ue_code: "Extra", is_in_official_schedule: 0, is_programming: 1, absence_count: 0 });
    await db.subjects.add({ semester_id: 1, name: "Python", ue_code: "UE Info", is_in_official_schedule: 1, is_programming: 1, absence_count: 0 });

    const r1 = await syncSundayProgramming(db, "2027-01-24");
    expect({ active: r1.active, reason: r1.reason, language: r1.language, is_official_priority: r1.is_official_priority, start_at: r1.start_at, end_at: r1.end_at }).toEqual(f.scheduled);

    await createEvent(db, { title: "Study Marathon", event_type: "self_study", start_at: "2027-01-24T10:00+01:00", end_at: "2027-01-24T14:00+01:00" });
    const r2 = await syncSundayProgramming(db, "2027-01-24");
    expect({ active: r2.active, reason: r2.reason, other_load_min: r2.other_load_min }).toEqual(f.overloaded);

    await updateSettings(db, { sunday_programming_enabled: false });
    const r3 = await syncSundayProgramming(db, "2027-01-24");
    expect({ active: r3.active, reason: r3.reason }).toEqual(f.disabled);
  });

  it("events conflict checks, room-only move, ghost move, delete, and undo match Python", async () => {
    const f = FIXTURES.events_undo;
    const db = await makeDb();
    await createEvent(db, { title: "CM Physique", event_type: "CM", attendance_mode: "self_study", start_at: "2027-01-19T08:30+01:00", end_at: "2027-01-19T10:30+01:00" }, null, true);
    const td = await createEvent(db, { title: "TD Physique", event_type: "TD", attendance_mode: "in_person", start_at: "2027-01-19T10:45+01:00", end_at: "2027-01-19T12:45+01:00", room: "B204" }, null, true);

    expect((await findConflicts(db, "2027-01-19T09:00+01:00", "2027-01-19T10:00+01:00")).length).toBe(f.conflicts_on_cm_self_study);
    expect((await findConflicts(db, "2027-01-19T11:00+01:00", "2027-01-19T12:00+01:00")).length).toBe(f.conflicts_on_td_in_person);

    const roomMove = await moveEvent(db, td.id, td.start_at, td.end_at, { newRoom: "C301" });
    expect(roomMove.in_place).toBe(f.room_move_in_place);
    expect(roomMove.event.room).toBe(f.room_move_room);

    const task = await createTask(db, { linked_event_id: td.id, title: "Prep TD", estimated_min: 60 });
    const timeMove = await moveEvent(db, td.id, "2027-01-20T14:00+01:00", "2027-01-20T16:00+01:00");
    expect(timeMove.old_event.status).toBe(f.time_move_old_status);
    expect(timeMove.new_event.start_at).toBe(f.time_move_new_start);
    expect((await getTask(db, task.id)).linked_event_id === timeMove.new_event.id).toBe(f.task_relinked_to_new);

    await undoChange(db, timeMove.change_group_id);
    expect((await getTask(db, task.id)).linked_event_id === td.id).toBe(f.task_restored_to_old);

    const delRes = await deleteEvent(db, td.id);
    expect((await getTask(db, task.id)).linked_event_id === null).toBe(f.task_unlinked_on_delete);
    await undoChange(db, delRes.change_group_id);
    expect((await getTask(db, task.id)).linked_event_id === td.id).toBe(f.task_relinked_on_delete_undo);
  });

  it("auto_plan indivisible blocks, extra_focus, and fragmentation consolidation match Python", async () => {
    const f = FIXTURES.auto_plan;
    const db = await makeDb();
    const sidSubj = await db.subjects.add({ semester_id: 1, name: "Électronique", ue_code: "UE1", is_in_official_schedule: 1, is_programming: 0, absence_count: 0 });
    await createEvent(db, { subject_id: sidSubj, title: "CM Électronique", event_type: "CM", attendance_mode: "self_study", start_at: "2027-01-18T08:30+01:00", end_at: "2027-01-18T10:30+01:00" });
    await createEvent(db, { subject_id: sidSubj, title: "TD Électronique", event_type: "TD", attendance_mode: "in_person", start_at: "2027-01-20T10:45+01:00", end_at: "2027-01-20T12:45+01:00" });
    await createEvent(db, { subject_id: sidSubj, title: "TP Électronique", event_type: "TP", attendance_mode: "in_person", start_at: "2027-01-21T14:00+01:00", end_at: "2027-01-21T16:00+01:00" });

    const ap = await autoPlanWeek(db, "2027-01-18", { extraFocus: [{ subject_id: sidSubj, minutes: 90 }] });
    expect(ap.base_created_count).toBe(f.base_created_count);
    expect(ap.focus_created_count).toBe(f.focus_created_count);
    expect(ap.skipped_count).toBe(f.skipped_count);
    const planned = (await listEventsRange(db, "2027-01-18", "2027-01-24"))
      .filter((e) => e.source_layer === "auto_plan")
      .map((e) => ({ title: e.title, event_type: e.event_type, start_at: e.start_at, end_at: e.end_at }));
    expect(planned).toEqual(f.planned_blocks);

    const db2 = await makeDb();
    const e1 = await createEvent(db2, { source_layer: "auto_plan", title: "Math: конспект", event_type: "self_study", start_at: "2027-01-19T14:00+01:00", end_at: "2027-01-19T14:50+01:00" });
    const e2 = await createEvent(db2, { source_layer: "auto_plan", title: "Math: конспект", event_type: "self_study", start_at: "2027-01-19T15:05+01:00", end_at: "2027-01-19T16:15+01:00" });
    await createTask(db2, { scheduled_event_id: e1.id, title: "Math: конспект", estimated_min: 50 });
    await createTask(db2, { scheduled_event_id: e2.id, title: "Math: конспект", estimated_min: 70 });
    const healA = await consolidateFragmentedAutoPlanBlocks(db2);
    expect(healA).toEqual(f.heal_pass_a);
    const mergedEvs = (await listEventsRange(db2, "2027-01-19", "2027-01-19"))
      .filter((e) => e.source_layer === "auto_plan")
      .map((e) => ({ start_at: e.start_at, end_at: e.end_at }));
    expect(mergedEvs).toEqual(f.merged_events);
  });

  it("checkin proposals, confirm idempotency, reserve release, sick day, and minimum day match Python", async () => {
    const f = FIXTURES.checkin;
    const db = await makeDb();
    const ev1 = await createEvent(db, { title: "Study A", event_type: "self_study", start_at: "2027-01-18T14:00+01:00", end_at: "2027-01-18T15:30+01:00" });
    const ev2 = await createEvent(db, { title: "Study B", event_type: "review", start_at: "2027-01-18T16:00+01:00", end_at: "2027-01-18T18:00+01:00" });
    const t1 = await createTask(db, { scheduled_event_id: ev1.id, title: "Task A", estimated_min: 90, due_at: "2027-01-20T12:00+01:00", priority_score: 80 });
    await createTask(db, { scheduled_event_id: ev2.id, title: "Task B", estimated_min: 120, priority_score: 60 });

    const p1 = await updateTaskProgress(db, t1.id, { progressInput: "1 из 3" });
    expect({ pct: p1.task.progress_pct, rem: p1.task.remaining_min }).toEqual(f.progress_1_of_3);

    const chk = await buildEveningCheckin(db, "2027-01-18");
    expect(chk.total_remaining_min).toBe(f.total_remaining_min);
    expect(
      chk.proposals.map((p) => ({
        title: p.title,
        duration_min: p.duration_min,
        proposed_start: p.proposed_start,
        proposed_end: p.proposed_end,
        placement: p.placement,
      }))
    ).toEqual(f.proposals);

    const minDay = await getMinimumViableDay(db, "2027-01-18");
    expect(minDay.suggested_min).toBe(f.minimum_day_suggested_min);

    const conf1 = await confirmRescheduleProposal(db, "2027-01-18", { idempotencyKey: "chk-idem-1" });
    const conf2 = await confirmRescheduleProposal(db, "2027-01-18", { idempotencyKey: "chk-idem-1" });
    expect(conf1.moved_count).toBe(f.confirm_moved_count);
    expect(conf2.already_applied).toBe(f.confirm_replay);

    const rel = await updateTaskProgress(db, t1.id, { progressInput: 100 });
    expect(rel.reserve_freed).toBe(f.release_reserve_freed);

    await createEvent(db, { title: "Sick Target", event_type: "self_study", start_at: "2027-01-21T10:00+01:00", end_at: "2027-01-21T11:00+01:00" });
    const sick = await activateSickDay(db, "2027-01-21", { idempotencyKey: "sick-1" });
    const sickReplay = await activateSickDay(db, "2027-01-21", { idempotencyKey: "sick-1" });
    expect(sick.moved_blocks).toBe(f.sick_moved_blocks);
    expect(sick.moved[0]?.start_at || null).toBe(f.sick_moved_start);
    expect(sickReplay.already_applied).toBe(f.sick_replay);
  });

  it("vacation auto-filler (6h/day, Sun rest, lunch 13:00-14:00, exam rotation) matches Python", async () => {
    const f = FIXTURES.vacation;
    const db = await makeDb();
    const sOpt = await db.subjects.add({ semester_id: 1, name: "Optique", ue_code: "UE1", is_in_official_schedule: 1, is_programming: 0, absence_count: 0 });
    const sChim = await db.subjects.add({ semester_id: 1, name: "Chimie", ue_code: "UE2", is_in_official_schedule: 1, is_programming: 0, absence_count: 0 });
    await db.exams.add({ semester_id: 1, subject_id: sOpt, title: "Partiel Optique", exam_at: "2027-02-10T09:00+01:00", duration_min: 120, room: "", weight: 2.0, buffer_days: 3, is_demo: false });
    await db.exams.add({ semester_id: 1, subject_id: sChim, title: "Exam Chimie", exam_at: "2027-03-15T09:00+01:00", duration_min: 120, room: "", weight: 1.0, buffer_days: 3, is_demo: false });

    const vac = await fillVacationDays(db, "2027-02-01", "2027-02-08", { hoursPerDay: 6.0, restSunday: true, blockMin: 60 });
    expect(vac.days_filled).toBe(f.days_filled);
    expect(vac.skipped_sundays).toBe(f.skipped_sundays);
    expect(vac.created_count).toBe(f.created_count);

    const day1Blocks = (await listEventsRange(db, "2027-02-01", "2027-02-01"))
      .filter((e) => e.source_layer === "vacation_plan")
      .map((e) => ({ title: e.title, start_at: e.start_at, end_at: e.end_at }));
    expect(day1Blocks).toEqual(f.day1_blocks);
  });

  it("subjectMatcher extracts canonical subjects, classifies kinds, and sorts naturally like Python", () => {
    const f = FIXTURES.subject_matcher;
    for (const [title, expected] of Object.entries(f.extracted)) {
      expect(extractSubjectNameFromTitle(title)).toBe(expected);
    }
    expect(inferDisplayKind("Examen", "Partiel 1 Physique", "Partiel_1.pdf")).toBe(f.kinds["Partiel_1.pdf"]);
    expect(inferDisplayKind("PDF", "TD 10 Algebre", "TD10.pdf")).toBe(f.kinds["TD10.pdf"]);
    expect(inferDisplayKind("PDF", "Annales 2025", "Annales_2025.pdf")).toBe(f.kinds["Annales_2025.pdf"]);
    const sorted = sortMaterialFiles([
      { id: 1, kind: "PDF", title: "TD 10", filename: "td10.pdf" },
      { id: 2, kind: "PDF", title: "TD 2", filename: "td2.pdf" },
      { id: 3, kind: "Examen", title: "Examen 2025", filename: "ex.pdf" },
      { id: 4, kind: "Examen", title: "Partiel 1", filename: "p1.pdf" },
    ]).map((x) => x.title);
    expect(sorted).toEqual(f.sorted_order);
  });
});
