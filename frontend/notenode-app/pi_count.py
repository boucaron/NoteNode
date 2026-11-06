
#!/usr/bin/env python3

import json
from pathlib import Path
from collections import defaultdict

# SESSION_DIR = Path(r"C:\Users\admin\.pi\agent\sessions\--C--msys64-home-admin-github-boucaron-NoteNode--") 
SESSION_DIR = Path(r"C:\Users\admin\.pi\agent\sessions")


totals = defaultdict(int)
session_count = 0

for file in SESSION_DIR.rglob("*.jsonl"):
    session_count += 1

    with file.open(encoding="utf-8") as f:
        for line in f:
            try:
                entry = json.loads(line)
            except json.JSONDecodeError:
                continue

            # Usage is generally stored on assistant messages.
            if entry.get("type") != "message":
                continue

            message = entry.get("message", {})
            if message.get("role") != "assistant":
                continue

            usage = message.get("usage", {})
            if not usage:
                continue

            for key in (
                "input",
                "output",
                "cacheRead",
                "cacheWrite",
            ):
                totals[key] += usage.get(key, 0) or 0

print(f"Sessions scanned: {session_count}")
print("-" * 35)
print(f"Input tokens:      {totals['input']:>15,}")
print(f"Output tokens:     {totals['output']:>15,}")
print(f"Cache read:        {totals['cacheRead']:>15,}")
print(f"Cache write:       {totals['cacheWrite']:>15,}")
print("-" * 35)

total = sum(totals.values())
print(f"Total tokens:      {total:>15,}")
