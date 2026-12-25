"""Regenerate test/fixtures/espn/core_v2_oracle.json.gz: sdv-py's own typed ESPN parsers
(``PARSERS`` below; sdv-py #1540, #1676) on each real capture in test/fixtures/espn/ whose
name starts with one of its prefixes. A parser that returns a dict of tables is stored
under ``frames``.

test/parsers/espn-core-v2.test.js compares the JS parsers to it cell by cell. Run it
with sportsdataverse-py checked out at the vendor pin (tools/codegen/vendor.yaml
``source.ref``), as for tools/parity/golf_oracle.py:

    git -C <sdv-py> worktree add --detach <scratch> <source.ref>
    cd <scratch> && uv sync
    uv run python <sdv-js>/tools/parity/espn_core_v2_oracle.py
"""

from __future__ import annotations

import gzip
import json
import sys
import warnings
from pathlib import Path

JS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(JS / "tools"))

from sdv_py_pin import pinned_checkout, vendor_pin  # noqa: E402

ESPN = JS / "test" / "fixtures" / "espn"
PARSERS = {
    "athlete_bio_": "parse_athlete_bio",
    "athlete_career_stats_": "parse_athlete_career_stats",
    "athlete_eventlog_": "parse_athlete_eventlog",
    "athlete_vs_athlete_": "parse_athlete_vs_athlete",
    "draft_": "parse_site_draft",
    "event_competitor_leaders_": "parse_core_leaders",
    "event_leaders_": "parse_core_leaders",
    "event_play_personnel_": "parse_event_play_personnel",
    "leaders_core_": "parse_core_leaders",
    "league_calendar_": "parse_league_calendar",
    "season_draft_rounds_": "parse_draft_rounds",
    "season_qbr_": "parse_season_qbr",
    "season_type_leaders_": "parse_core_leaders",
    "statistics_league_": "parse_statistics_league",
    "team_depthcharts_": "parse_team_depthcharts",
    "transactions_": "parse_transactions",
}


def table(df) -> dict:
    return {
        "columns": df.columns,
        "dtypes": [str(d) for d in df.dtypes],
        "rows": df.to_dicts(),
    }


def main() -> None:
    ref, _ = pinned_checkout(vendor_pin())
    import sportsdataverse._common_espn_parsers as parsers

    result = {
        "_provenance": f"sportsdataverse-py@{ref} Core v2 parsers; tools/parity/espn_core_v2_oracle.py"
    }
    for path in sorted(ESPN.glob("*.json.gz")):
        name = next(
            (fn for prefix, fn in PARSERS.items() if path.name.startswith(prefix)), None
        )
        if path.name.startswith("summary_"):
            raw = json.loads(gzip.decompress(path.read_bytes()))
            result.setdefault("_summary_boxscore", {})[path.name] = {
                side: table(getattr(parsers, f"parse_summary_boxscore_{side}")(raw)) for side in ("player", "team")
            }
        if name is None:
            continue
        with warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always")
            out = getattr(parsers, name)(json.loads(gzip.decompress(path.read_bytes())))
        result[path.name] = {
            "parser": name,
            **(
                {"frames": {k: table(v) for k, v in out.items()}}
                if isinstance(out, dict)
                else table(out)
            ),
            "warnings": [str(w.message) for w in caught],
        }
    text = json.dumps(result, indent=1, ensure_ascii=False, allow_nan=False) + "\n"
    (ESPN / "core_v2_oracle.json.gz").write_bytes(
        gzip.compress(text.encode("utf-8"), compresslevel=9, mtime=0)
    )
    print(f"core v2: {sum(not k.startswith('_') for k in result)} captures, {len(result['_summary_boxscore'])} summaries")


if __name__ == "__main__":
    main()
