"""Track actual completed scheduled runs, not manual/push-triggered refreshes."""
from datetime import timedelta, timezone
from zoneinfo import ZoneInfo

DENVER = ZoneInfo("America/Denver")

def edition_run_metadata(previous, started, completed, trigger):
    history = [x for x in previous.get("scheduledRuns", []) if isinstance(x, dict) and "scheduledAt" in x]
    if trigger == "schedule":
        start = started.astimezone(timezone.utc)
        slots = [start.replace(hour=h, minute=0, second=0, microsecond=0) for h in (1, 13)]
        slots += [s - timedelta(days=1) for s in slots]
        scheduled = max(s for s in slots if s <= start)
        run = 1 if scheduled.hour == 13 else 2
        day = scheduled.astimezone(DENVER).date().isoformat()
        record = {"day": day, "run": run, "scheduledAt": scheduled.isoformat(), "completedAt": completed.isoformat()}
        history = [x for x in history if not (x.get("day") == day and x.get("run") == run)] + [record]
    return {"collectionTrigger": trigger if trigger in ("schedule", "workflow_dispatch", "push") else "unknown", "scheduledRuns": sorted(history, key=lambda x: x["scheduledAt"])[-14:]}
