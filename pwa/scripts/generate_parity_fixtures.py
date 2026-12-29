"""Generate deterministic synthetic parity fixtures from reference/app/* (read-only).

Uses an in-memory SQLite DB and stubs httpx so zero extra dependencies or network calls
are needed. Pins now_paris() to 2027-01-18T08:00+01:00 (Monday, CET winter).
"""

from __future__ import annotations

import json
import sys
import types
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REFERENCE_DIR = ROOT / "reference"
OUT_PATH = ROOT / "pwa" / "tests" / "parity" / "python-reference-fixtures.json"

# Stub httpx (imported at top-level of materials.py, transitively by events.py)
if "httpx" not in sys.modules:
    httpx_stub = types.ModuleType("httpx")
    httpx_stub.Client = object
    sys.modules["httpx"] = httpx_stub

sys.path.insert(0, str(REFERENCE_DIR))

from app import db as ref_db  # noqa: E402
from app import time_utils  # noqa: E402
from app.services import (  # noqa: E402
    auto_plan,
    checkin,
    commute,
    digest,
    events,
    exam_priority,
    grades,
    materials,
    motivation,
    persona_voice,
    progress_parser,
    reminders,
    seed_demo,
    semesters,
    sunday_programming,
    vacation,
)

FIXED_NOW = datetime(2027, 1, 18, 8, 0, 0, tzinfo=time_utils.PARIS_TZ)


def _pinned_now() -> datetime:
    return FIXED_NOW


for mod in (
    time_utils,
    ref_db,
    semesters,
    commute,
    events,
    checkin,
    auto_plan,
    vacation,
    exam_priority,
    grades,
    sunday_programming,
    reminders,
    digest,
    motivation,
    seed_demo,
):
    if hasattr(mod, "now_paris"):
        setattr(mod, "now_paris", _pinned_now)


def new_conn():
    conn = ref_db.connect_db(":memory:")
    ref_db.init_db(conn, ai_enabled=False)
    ref_db.update_settings(conn, {"ui_lang": "ru", "pet_persona": "vader"})
    return conn


def build_time_utils_fixture() -> dict:
    return {
        "fixed_now_iso": time_utils.to_iso(FIXED_NOW),
        "winter_iso": time_utils.to_iso(time_utils.day_iso("2027-01-18", "08:30")),
        "summer_iso": time_utils.to_iso(time_utils.day_iso("2027-07-15", "08:30")),
        "dst_spring_before": time_utils.to_iso(time_utils.day_iso("2027-03-28", "01:30")),
        "dst_spring_after": time_utils.to_iso(time_utils.day_iso("2027-03-28", "03:30")),
        "dst_fall_before": time_utils.to_iso(time_utils.day_iso("2027-10-31", "01:30")),
        "dst_fall_after": time_utils.to_iso(time_utils.day_iso("2027-10-31", "03:30")),
        "parse_utc_to_paris": time_utils.to_iso(time_utils.parse_iso("2027-07-15T12:00:00Z")),
        "week_bounds_2027_01_21": [d.isoformat() for d in time_utils.week_bounds("2027-01-21")],
        "overlaps_true": time_utils.overlaps(
            time_utils.day_iso("2027-01-18", "10:00"),
            time_utils.day_iso("2027-01-18", "12:00"),
            time_utils.day_iso("2027-01-18", "11:30"),
            time_utils.day_iso("2027-01-18", "13:00"),
        ),
        "overlaps_false_touch": time_utils.overlaps(
            time_utils.day_iso("2027-01-18", "10:00"),
            time_utils.day_iso("2027-01-18", "12:00"),
            time_utils.day_iso("2027-01-18", "12:00"),
            time_utils.day_iso("2027-01-18", "13:00"),
        ),
        "quiet_wrap_late": time_utils.is_quiet_time(time_utils.day_iso("2027-01-18", "23:45"), "23:30", "08:00"),
        "quiet_wrap_early": time_utils.is_quiet_time(time_utils.day_iso("2027-01-18", "07:59"), "23:30", "08:00"),
        "quiet_wrap_day": time_utils.is_quiet_time(time_utils.day_iso("2027-01-18", "08:00"), "23:30", "08:00"),
        "ordinal_2027_01_18": time_utils.parse_date("2027-01-18").toordinal(),
    }


def build_progress_parser_fixture() -> list[dict]:
    cases = [
        ("3 из 4", 60, None),
        ("3 з 4", 60, None),
        ("3/4", 60, None),
        ("2 of 5", 50, None),
        ("1 sur 3", 90, None),
        ("75%", 60, 22),
        (50, 45, None),
        (100, 60, 10),
        (0, 60, None),
        ("1/8", 50, None),
    ]
    out = []
    for raw, est, manual in cases:
        out.append({
            "input": raw,
            "estimated_min": est,
            "manual_remaining_min": manual,
            "expected": progress_parser.parse_progress_input(raw, est, manual),
        })
    return out


def build_seed_commute_exam_fixture() -> dict:
    conn = new_conn()
    seed_res = seed_demo.seed_demo_week(conn, reference_monday="2027-01-18")
    regimes = [commute.get_day_regime(conn, f"2027-01-{18 + i:02d}") for i in range(7)]
    mon_commutes = [
        {"event_type": e["event_type"], "start_at": e["start_at"], "end_at": e["end_at"]}
        for e in events.list_events_range(conn, "2027-01-18", "2027-01-18")
        if e["event_type"] in ("commute_to", "commute_home")
    ]
    # Add colliding exam within 4 days + missing coeff exam
    conn.execute(
        "INSERT INTO exams (semester_id, subject_id, title, exam_at, duration_min, room, weight, buffer_days, is_demo) VALUES (1, NULL, 'Colloque Chimie', '2027-01-29T14:00+01:00', 60, 'A1', NULL, 3, 0)"
    )
    conn.commit()
    prio = exam_priority.compute_exam_priorities(conn, ref_date="2027-01-18")
    sp_demo = sunday_programming.sync_sunday_programming(conn, "2027-01-24")

    # Digest & motivation quotes
    dig_ru = digest.build_tomorrow_digest(conn, "2027-01-18")
    ref_db.update_settings(conn, {"ui_lang": "uk", "pet_persona": "mando"})
    dig_uk = digest.build_tomorrow_digest(conn, "2027-01-18")
    ref_db.update_settings(conn, {"ui_lang": "fr", "pet_persona": "eiffel"})
    dig_fr = digest.build_tomorrow_digest(conn, "2027-01-18")

    quotes = {
        f"{p}:{lang}": motivation.get_daily_quote("2027-01-18", lang=lang, persona=p)["text"]
        for p in persona_voice.VALID_PERSONAS
        for lang in ("ru", "uk", "fr")
    }
    return {
        "seed": seed_res,
        "regimes": regimes,
        "mon_commutes": mon_commutes,
        "exam_priorities": prio,
        "sunday_prog_demo": {k: sp_demo[k] for k in ("sunday_date", "active", "reason", "language", "is_official_priority", "start_at", "end_at", "other_load_min")},
        "digest_ru": dig_ru["message_text"],
        "digest_uk": dig_uk["message_text"],
        "digest_fr": dig_fr["message_text"],
        "quotes": quotes,
    }


def build_grades_fixture() -> dict:
    conn = new_conn()
    s3 = semesters.create_semester(conn, "S3", "L2 S3", activate=False)
    semesters.complete_semester(conn, s3["id"], final_grade=13.5)
    conn.execute("INSERT INTO subjects (semester_id, name, ue_code, coefficient) VALUES (1, 'Physique', 'UE1', 2.0)")
    conn.execute("INSERT INTO subjects (semester_id, name, ue_code, coefficient) VALUES (1, 'Chimie', 'UE2', 1.0)")
    conn.commit()
    grades.create_grade(conn, {"subject_name": "Physique", "exam_title": "CC1", "score": 7.5, "max_score": 10, "weight": 1, "graded_at": "2027-01-10"})
    grades.create_grade(conn, {"subject_name": "Physique", "exam_title": "Partiel", "score": 17, "max_score": 20, "weight": 2, "graded_at": "2027-01-15"})
    grades.create_grade(conn, {"subject_name": "Chimie", "exam_title": "CC1", "score": 9, "max_score": 20, "weight": 1, "graded_at": "2027-01-12"})
    prog = grades.get_grades_progress(conn)
    return {
        "summary": prog["summary"],
        "subjects": [
            {
                "subject_name": s["subject_name"],
                "subject_coefficient": s["subject_coefficient"],
                "average_20": s["average_20"],
                "arithmetic_20": s["arithmetic_20"],
                "trend_delta": s["trend_delta"],
                "status": s["status"],
            }
            for s in prog["subjects"]
        ],
    }


def build_sunday_prog_fixture() -> dict:
    conn = new_conn()
    conn.execute("INSERT INTO subjects (semester_id, name, ue_code, is_in_official_schedule, is_programming) VALUES (1, 'SystemVerilog', 'Extra', 0, 1)")
    conn.execute("INSERT INTO subjects (semester_id, name, ue_code, is_in_official_schedule, is_programming) VALUES (1, 'Python', 'UE Info', 1, 1)")
    conn.commit()
    r1 = sunday_programming.sync_sunday_programming(conn, "2027-01-24")

    # Add 4h load on Sunday -> hidden
    events.create_event(conn, {"title": "Study Marathon", "event_type": "self_study", "start_at": "2027-01-24T10:00+01:00", "end_at": "2027-01-24T14:00+01:00"})
    r2 = sunday_programming.sync_sunday_programming(conn, "2027-01-24")

    # Disable
    ref_db.update_settings(conn, {"sunday_programming_enabled": False})
    r3 = sunday_programming.sync_sunday_programming(conn, "2027-01-24")
    return {
        "scheduled": {k: r1[k] for k in ("active", "reason", "language", "is_official_priority", "start_at", "end_at")},
        "overloaded": {k: r2[k] for k in ("active", "reason", "other_load_min")},
        "disabled": {k: r3[k] for k in ("active", "reason")},
    }


def build_events_undo_fixture() -> dict:
    conn = new_conn()
    cm = events.create_event(conn, {"title": "CM Physique", "event_type": "CM", "attendance_mode": "self_study", "start_at": "2027-01-19T08:30+01:00", "end_at": "2027-01-19T10:30+01:00"}, record_history=True)
    td = events.create_event(conn, {"title": "TD Physique", "event_type": "TD", "attendance_mode": "in_person", "start_at": "2027-01-19T10:45+01:00", "end_at": "2027-01-19T12:45+01:00", "room": "B204"}, record_history=True)
    conflicts_on_cm = len(events.find_conflicts(conn, "2027-01-19T09:00+01:00", "2027-01-19T10:00+01:00"))
    conflicts_on_td = len(events.find_conflicts(conn, "2027-01-19T11:00+01:00", "2027-01-19T12:00+01:00"))

    room_move = events.move_event(conn, td["id"], td["start_at"], td["end_at"], new_room="C301")
    task = checkin.create_task(conn, {"linked_event_id": td["id"], "title": "Prep TD", "estimated_min": 60})
    time_move = events.move_event(conn, td["id"], "2027-01-20T14:00+01:00", "2027-01-20T16:00+01:00")
    task_after_move = checkin.get_task(conn, task["id"])
    events.undo_change(conn, time_move["change_group_id"])
    task_after_undo = checkin.get_task(conn, task["id"])

    del_res = events.delete_event(conn, td["id"])
    task_after_delete = checkin.get_task(conn, task["id"])
    events.undo_change(conn, del_res["change_group_id"])
    task_after_del_undo = checkin.get_task(conn, task["id"])

    return {
        "conflicts_on_cm_self_study": conflicts_on_cm,
        "conflicts_on_td_in_person": conflicts_on_td,
        "room_move_in_place": room_move["in_place"],
        "room_move_room": room_move["event"]["room"],
        "time_move_old_status": time_move["old_event"]["status"],
        "time_move_new_start": time_move["new_event"]["start_at"],
        "task_relinked_to_new": task_after_move["linked_event_id"] == time_move["new_event"]["id"],
        "task_restored_to_old": task_after_undo["linked_event_id"] == td["id"],
        "task_unlinked_on_delete": task_after_delete["linked_event_id"] is None,
        "task_relinked_on_delete_undo": task_after_del_undo["linked_event_id"] == td["id"],
    }


def build_auto_plan_fixture() -> dict:
    conn = new_conn()
    conn.execute("INSERT INTO subjects (semester_id, name, ue_code) VALUES (1, 'Électronique', 'UE1')")
    conn.commit()
    events.create_event(conn, {"subject_id": 1, "title": "CM Électronique", "event_type": "CM", "attendance_mode": "self_study", "start_at": "2027-01-18T08:30+01:00", "end_at": "2027-01-18T10:30+01:00"})
    events.create_event(conn, {"subject_id": 1, "title": "TD Électronique", "event_type": "TD", "attendance_mode": "in_person", "start_at": "2027-01-20T10:45+01:00", "end_at": "2027-01-20T12:45+01:00"})
    events.create_event(conn, {"subject_id": 1, "title": "TP Électronique", "event_type": "TP", "attendance_mode": "in_person", "start_at": "2027-01-21T14:00+01:00", "end_at": "2027-01-21T16:00+01:00"})

    ap = auto_plan.auto_plan_week(conn, "2027-01-18", extra_focus=[{"subject_id": 1, "minutes": 90}])
    planned = [
        {"title": e["title"], "event_type": e["event_type"], "start_at": e["start_at"], "end_at": e["end_at"]}
        for e in events.list_events_range(conn, "2027-01-18", "2027-01-24")
        if e["source_layer"] == "auto_plan"
    ]

    # Fragmentation heal check (Pass A)
    conn2 = new_conn()
    e1 = events.create_event(conn2, {"source_layer": "auto_plan", "title": "Math: конспект", "event_type": "self_study", "start_at": "2027-01-19T14:00+01:00", "end_at": "2027-01-19T14:50+01:00"})
    e2 = events.create_event(conn2, {"source_layer": "auto_plan", "title": "Math: конспект", "event_type": "self_study", "start_at": "2027-01-19T15:05+01:00", "end_at": "2027-01-19T16:15+01:00"})
    checkin.create_task(conn2, {"scheduled_event_id": e1["id"], "title": "Math: конспект", "estimated_min": 50})
    checkin.create_task(conn2, {"scheduled_event_id": e2["id"], "title": "Math: конспект", "estimated_min": 70})
    heal_a = auto_plan.consolidate_fragmented_auto_plan_blocks(conn2)
    merged_evs = [
        {"start_at": e["start_at"], "end_at": e["end_at"]}
        for e in events.list_events_range(conn2, "2027-01-19", "2027-01-19")
        if e["source_layer"] == "auto_plan"
    ]
    return {
        "base_created_count": ap["base_created_count"],
        "focus_created_count": ap["focus_created_count"],
        "skipped_count": ap["skipped_count"],
        "planned_blocks": planned,
        "heal_pass_a": heal_a,
        "merged_events": merged_evs,
    }


def build_checkin_fixture() -> dict:
    conn = new_conn()
    ev1 = events.create_event(conn, {"title": "Study A", "event_type": "self_study", "start_at": "2027-01-18T14:00+01:00", "end_at": "2027-01-18T15:30+01:00"})
    ev2 = events.create_event(conn, {"title": "Study B", "event_type": "review", "start_at": "2027-01-18T16:00+01:00", "end_at": "2027-01-18T18:00+01:00"})
    t1 = checkin.create_task(conn, {"scheduled_event_id": ev1["id"], "title": "Task A", "estimated_min": 90, "due_at": "2027-01-20T12:00+01:00", "priority_score": 80})
    t2 = checkin.create_task(conn, {"scheduled_event_id": ev2["id"], "title": "Task B", "estimated_min": 120, "priority_score": 60})
    p1 = checkin.update_task_progress(conn, t1["id"], progress_input="1 из 3")
    chk = checkin.build_evening_checkin(conn, "2027-01-18")
    min_day = checkin.get_minimum_viable_day(conn, "2027-01-18")
    conf1 = checkin.confirm_reschedule_proposal(conn, "2027-01-18", idempotency_key="chk-idem-1")
    conf2 = checkin.confirm_reschedule_proposal(conn, "2027-01-18", idempotency_key="chk-idem-1")
    # Complete t1 -> releases its reserve event
    rel = checkin.update_task_progress(conn, t1["id"], progress_input=100)
    # Sick day on 2027-01-21
    events.create_event(conn, {"title": "Sick Target", "event_type": "self_study", "start_at": "2027-01-21T10:00+01:00", "end_at": "2027-01-21T11:00+01:00"})
    sick = checkin.activate_sick_day(conn, "2027-01-21", idempotency_key="sick-1")
    sick_replay = checkin.activate_sick_day(conn, "2027-01-21", idempotency_key="sick-1")
    return {
        "progress_1_of_3": {"pct": p1["task"]["progress_pct"], "rem": p1["task"]["remaining_min"]},
        "total_remaining_min": chk["total_remaining_min"],
        "proposals": [
            {"title": p["title"], "duration_min": p["duration_min"], "proposed_start": p["proposed_start"], "proposed_end": p["proposed_end"], "placement": p["placement"]}
            for p in chk["proposals"]
        ],
        "minimum_day_suggested_min": min_day["suggested_min"],
        "confirm_moved_count": conf1["moved_count"],
        "confirm_replay": conf2["already_applied"],
        "release_reserve_freed": rel["reserve_freed"],
        "sick_moved_blocks": sick["moved_blocks"],
        "sick_moved_start": sick["moved"][0]["start_at"] if sick["moved"] else None,
        "sick_replay": sick_replay["already_applied"],
    }


def build_vacation_fixture() -> dict:
    conn = new_conn()
    conn.execute("INSERT INTO subjects (semester_id, name, ue_code, is_in_official_schedule) VALUES (1, 'Optique', 'UE1', 1)")
    conn.execute("INSERT INTO subjects (semester_id, name, ue_code, is_in_official_schedule) VALUES (1, 'Chimie', 'UE2', 1)")
    conn.execute("INSERT INTO exams (semester_id, subject_id, title, exam_at, duration_min, weight, buffer_days, is_demo) VALUES (1, 1, 'Partiel Optique', '2027-02-10T09:00+01:00', 120, 2.0, 3, 0)")
    conn.execute("INSERT INTO exams (semester_id, subject_id, title, exam_at, duration_min, weight, buffer_days, is_demo) VALUES (1, 2, 'Exam Chimie', '2027-03-15T09:00+01:00', 120, 1.0, 3, 0)")
    conn.commit()
    vac = vacation.fill_vacation_days(conn, "2027-02-01", "2027-02-08", hours_per_day=6.0, rest_sunday=True, block_min=60)
    day1_blocks = [
        {"title": e["title"], "start_at": e["start_at"], "end_at": e["end_at"]}
        for e in events.list_events_range(conn, "2027-02-01", "2027-02-01")
        if e["source_layer"] == "vacation_plan"
    ]
    return {
        "days_filled": vac["days_filled"],
        "skipped_sundays": vac["skipped_sundays"],
        "created_count": vac["created_count"],
        "day1_blocks": day1_blocks,
    }


def build_subject_matcher_fixture() -> dict:
    titles = [
        "CM Électronique (EG A)",
        "TD 2 Mathématiques - S4",
        "TP de Physique (TP B)",
        "Partiel 1 : Chimie organique",
        "Examen",
    ]
    return {
        "extracted": {t: materials.extract_subject_name_from_title(t) for t in titles},
        "kinds": {
            "Partiel_1.pdf": materials._infer_display_kind("Examen", "Partiel 1 Physique", "Partiel_1.pdf"),
            "TD10.pdf": materials._infer_display_kind("PDF", "TD 10 Algebre", "TD10.pdf"),
            "Annales_2025.pdf": materials._infer_display_kind("PDF", "Annales 2025", "Annales_2025.pdf"),
        },
        "sorted_order": [
            f["title"]
            for f in materials.sort_material_files([
                {"id": 1, "kind": "PDF", "title": "TD 10", "filename": "td10.pdf"},
                {"id": 2, "kind": "PDF", "title": "TD 2", "filename": "td2.pdf"},
                {"id": 3, "kind": "Examen", "title": "Examen 2025", "filename": "ex.pdf"},
                {"id": 4, "kind": "Examen", "title": "Partiel 1", "filename": "p1.pdf"},
            ])
        ],
    }


def main() -> None:
    fixtures = {
        "time_utils": build_time_utils_fixture(),
        "progress_parser": build_progress_parser_fixture(),
        "seed_commute_exam": build_seed_commute_exam_fixture(),
        "grades": build_grades_fixture(),
        "sunday_programming": build_sunday_prog_fixture(),
        "events_undo": build_events_undo_fixture(),
        "auto_plan": build_auto_plan_fixture(),
        "checkin": build_checkin_fixture(),
        "vacation": build_vacation_fixture(),
        "subject_matcher": build_subject_matcher_fixture(),
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(fixtures, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {OUT_PATH} ({OUT_PATH.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
