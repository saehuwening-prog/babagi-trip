#!/usr/bin/env python3
"""Prepare an isolated Supabase CLI workdir without changing tracked migrations.

BABAGI historically has duplicate four-digit migration prefixes. The CLI requires
unique migration versions, so this CI-only copy assigns monotonically increasing
versions while preserving the original filename sort order and SQL contents.
"""
from pathlib import Path
import shutil

source = Path("supabase/migrations")
target = Path("/tmp/babagi-supabase-ci")
migrations = sorted(source.glob("*.sql"), key=lambda p: p.name)
if not migrations:
    raise SystemExit("No Supabase migrations found")

target.mkdir(parents=True, exist_ok=True)
for index, migration in enumerate(migrations, start=1):
    version = f"202612040000{index:02d}"
    destination = target / f"{version}_{migration.stem}.sql"
    shutil.copyfile(migration, destination)

print(f"Prepared {len(migrations)} migrations in isolated CI workdir.")
for path in sorted(target.glob("*.sql")):
    print(path.name)
