import json
import os
import sqlite3
from datetime import datetime, timezone

DB_PATH = os.environ.get(
    "ESCAPE404_DB_PATH",
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "escape404.db"),
)

DEFAULT_STATE = {
    "version": 1,
    "currentChapter": "CHAPTER 1 - THE TERMINAL",
    "evidence": {
        "voice_transcript_01": False,
        "trial_observation": False,
        "subject_405_note": False,
        "personal_memory": False,
    },
    "solved": {
        "ch1": False,
        "ch2": False,
        "archive405": False,
        "ch3": False,
    },
    "power": {
        "ch1_breaker": False,
        "ch2_relay": False,
        "ch3_sync": False,
    },
    "inventory": [],
    "archive405Unlocked": False,
    "endingReached": None,
    "playerPosition": {"x": 0, "y": 1.7, "z": 0},
}


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS game_saves (
                slot_id TEXT PRIMARY KEY,
                state_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def load_save(slot_id="default"):
    init_db()
    with get_connection() as conn:
        row = conn.execute(
            "SELECT state_json, updated_at FROM game_saves WHERE slot_id = ?",
            (slot_id,),
        ).fetchone()
    if not row:
        return None
    try:
        data = json.loads(row["state_json"])
        if not isinstance(data, dict):
            return None
        return {
            **DEFAULT_STATE,
            **data,
            "evidence": {**DEFAULT_STATE["evidence"], **data.get("evidence", {})},
            "solved": {**DEFAULT_STATE["solved"], **data.get("solved", {})},
            "power": {**DEFAULT_STATE["power"], **data.get("power", {})},
            "inventory": data.get("inventory", []),
            "updatedAt": row["updated_at"],
        }
    except (ValueError, TypeError):
        return None


def upsert_save(state, slot_id="default"):
    init_db()
    now = datetime.now(timezone.utc).isoformat()
    merged = {
        **DEFAULT_STATE,
        **(state if isinstance(state, dict) else {}),
    }
    payload = json.dumps(merged)
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO game_saves (slot_id, state_json, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(slot_id) DO UPDATE SET
                state_json = excluded.state_json,
                updated_at = excluded.updated_at
            """,
            (slot_id, payload, now),
        )
        conn.commit()
    return {"ok": True, "updatedAt": now}


def reset_save(slot_id="default"):
    init_db()
    with get_connection() as conn:
        conn.execute("DELETE FROM game_saves WHERE slot_id = ?", (slot_id,))
        conn.commit()
    return {"ok": True}
