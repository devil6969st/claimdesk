"""Export every OpenCode session from the local opencode.db, unedited.

Writes, per session:
  ai-logs/<date>_<time>_<slug>_<shortid>.json   full fidelity: metadata, messages, parts
  ai-logs/<date>_<time>_<slug>_<shortid>.md     readable rendering of the same data

Nothing is summarised, filtered or reordered: messages keep their stored seq,
parts their stored ordinal, and the JSON carries the stored `data` payloads
unchanged. The Markdown only adds headings, and puts long reasoning/tool output
inside <details> so a human can skim; the text is still all there.
"""
import json
import re
import sqlite3
import sys
from datetime import datetime
from pathlib import Path

DB = Path(sys.argv[1] if len(sys.argv) > 1 else "opencode.db")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "ai-logs")
OUT.mkdir(parents=True, exist_ok=True)

conn = sqlite3.connect(DB)
conn.row_factory = sqlite3.Row


def local(ms):
    if not ms:
        return ""
    return datetime.fromtimestamp(ms / 1000).strftime("%Y-%m-%d %H:%M:%S")


def stamp(ms):
    if not ms:
        return ""
    return datetime.fromtimestamp(ms / 1000).strftime("%H:%M:%S")


def slugify(text, limit=40):
    s = re.sub(r"[^a-z0-9]+", "-", (text or "session").lower()).strip("-")
    return (s[:limit].rstrip("-")) or "session"


def fence(text, lang="text"):
    """Put text in a code fence that its own backticks cannot break."""
    longest = max((len(m) for m in re.findall(r"`+", text)), default=0)
    fence_str = "`" * max(3, longest + 1)
    return f"{fence_str}{lang}\n{text}\n{fence_str}"


def render_part(part):
    data = part["data"]
    if isinstance(data, str):
        data = safe_json(data)
    typ = part["type"]
    if typ == "text":
        return data.get("text", "") + "\n"
    if typ == "reasoning":
        body = data.get("text", "")
        return ("<details><summary>Reasoning</summary>\n\n"
                + body + "\n\n</details>\n")
    if typ == "tool":
        state = data.get("state") or {}
        status = state.get("status", "")
        name = data.get("name", "tool")
        head = f"**Tool call `{name}`** — status: `{status}`"
        input_ = state.get("input")
        out = []
        out.append(head)
        if input_ is not None:
            out.append("\nInput:\n\n" + fence(json.dumps(input_, ensure_ascii=False, indent=2), "json"))
        content = state.get("content") or []
        texts = []
        for item in content:
            if isinstance(item, dict) and item.get("type") == "text":
                texts.append(item.get("text", ""))
            elif isinstance(item, str):
                texts.append(item)
        output = "\n\n".join(texts)
        if output:
            out.append("\nOutput:\n\n<details><summary>Show tool output</summary>\n\n"
                       + fence(output)
                       + "\n</details>")
        if state.get("title"):
            out.append(f"\n_{state['title']}_")
        return "\n".join(out) + "\n"
    return fence(json.dumps(data, ensure_ascii=False, indent=2), "json")


def safe_json(value):
    return json.loads(value) if value else {}


sessions = conn.execute(
    "SELECT * FROM session_v2 ORDER BY time_created"
).fetchall()

index = []
for sess in sessions:
    sid = sess["id"]
    created = sess["time_created"] or 0
    base = f"{datetime.fromtimestamp(created/1000):%Y-%m-%d_%H%M}_{slugify(sess['title'])}_{sid[-6:].lower()}"
    msgs = conn.execute(
        "SELECT * FROM session_message WHERE session_id = ? ORDER BY seq, time_created",
        (sid,),
    ).fetchall()

    payload = {
        "exported_from": "opencode.db (local OpenCode session store)",
        "export_note": "Complete and unedited: messages in stored seq order, parts in "
                       "stored ordinal order, payloads exactly as stored.",
        "session": {
            "id": sid,
            "project_id": sess["project_id"],
            "parent_id": sess["parent_id"],
            "title": sess["title"],
            "slug": sess["slug"],
            "directory": sess["directory"],
            "agent": sess["agent"],
            "model": safe_json(sess["model"]),
            "version": sess["version"],
            "time_created": local(sess["time_created"]),
            "time_updated": local(sess["time_updated"]),
            "cost": sess["cost"],
            "tokens": {
                "input": sess["tokens_input"],
                "output": sess["tokens_output"],
                "reasoning": sess["tokens_reasoning"],
                "cache_read": sess["tokens_cache_read"],
                "cache_write": sess["tokens_cache_write"],
            },
        },
        "messages": [],
    }

    md = [
        f"# {sess['title']}",
        "",
        f"- Session: `{sid}`",
        f"- Started: {local(sess['time_created'])} (local time)",
        f"- Last activity: {local(sess['time_updated'])}",
        f"- Agent: `{sess['agent']}` · model: `{safe_json(sess['model']).get('providerID','')}/"
        f"{safe_json(sess['model']).get('id','')}`",
        f"- Directory: `{sess['directory']}`",
        f"- Messages: {len(msgs)}",
        "",
        "> Exported unedited from the local OpenCode session store. Messages appear in "
        "their stored order; reasoning and tool output are collapsed for reading only.",
        "",
        "---",
        "",
    ]

    for msg in msgs:
        parts = conn.execute(
            "SELECT * FROM session_part WHERE message_id = ? ORDER BY ordinal",
            (msg["id"],),
        ).fetchall()
        mdata = safe_json(msg["data"])
        payload["messages"].append({
            "id": msg["id"],
            "type": msg["type"],
            "seq": msg["seq"],
            "time_created": local(msg["time_created"]),
            "time_updated": local(msg["time_updated"]),
            "data": mdata,
            "parts": [{"ordinal": p["ordinal"], "type": p["type"],
                       "call_id": p["call_id"], "data": safe_json(p["data"])}
                      for p in parts],
        })

        kind = msg["type"]
        md.append(f"### [{msg['seq']}] {kind.upper()} · {stamp(msg['time_created'])}")
        if kind == "user" and mdata.get("metadata", {}).get("displayText"):
            md.append("")
            md.append(mdata["metadata"]["displayText"].strip())
            md.append("")
        elif kind in ("compaction", "synthetic"):
            note = mdata.get("metadata", {}).get("displayText") or mdata.get("summary") or ""
            if note:
                md.append("")
                md.append(note.strip())
                md.append("")
        for part in parts:
            md.append(render_part(part))
        md.append("")

    (OUT / f"{base}.json").write_text(
        json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    (OUT / f"{base}.md").write_text("\n".join(md), encoding="utf-8")
    index.append((base, sess["title"], len(msgs), local(sess["time_created"]),
                  local(sess["time_updated"]), sid))

# index
lines = [
    "# AI session logs",
    "",
    "Exported from the local OpenCode session store with `tools/export_sessions.py`.",
    "Nothing is summarised or removed: each `.json` is the stored metadata, messages and",
    "parts in their stored order, and each `.md` is a readable rendering of the same data",
    "(reasoning and tool output collapsed for skimming only).",
    "",
    "| Session | Messages | Started | Last activity | Files |",
    "| ------- | -------- | ------- | ------------- | ----- |",
]
for base, title, n, started, updated, sid in index:
    lines.append(f"| {title} (`{sid}`) | {n} | {started} | {updated} | "
                 f"`{base}.json` · `{base}.md` |")
lines += [
    "",
    "The store was captured while the last session was still running, so it ends at the",
    "time shown above; re-run the exporter to refresh it.",
]
(OUT / "README.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

print(f"exported {len(index)} sessions to {OUT}")
for base, title, n, started, updated, sid in index:
    print(f"  {base}  ({n} messages, {started} -> {updated})")
