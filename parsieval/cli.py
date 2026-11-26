"""CLI entry point for parsieval."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from . import __version__
from .metrics import compare_outputs, evaluate_text


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="parsieval", description="Offline Persian & bilingual LLM output evaluator.")
    p.add_argument("--version", action="version", version=f"parsieval {__version__}")
    sub = p.add_subparsers(dest="cmd", required=True)

    s = sub.add_parser("score", help="grade a text/response file (- for stdin)")
    s.add_argument("file")
    s.add_argument("--expect-json", action="store_true")
    s.add_argument("--min-score", type=int, default=80)
    s.add_argument("--strict", action="store_true", help="exit 1 if score < --min-score or any error")
    s.add_argument("--json", action="store_true")

    c = sub.add_parser("compare", help="compare two model output files side-by-side")
    c.add_argument("file_a")
    c.add_argument("file_b")
    c.add_argument("--expect-json", action="store_true")
    c.add_argument("--json", action="store_true")
    return p


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    if args.cmd == "score":
        text = sys.stdin.read() if args.file == "-" else Path(args.file).read_text(encoding="utf-8")
        rep = evaluate_text(text, expect_json=args.expect_json)
        if args.json:
            print(json.dumps(rep.to_dict(), ensure_ascii=False, indent=2))
        else:
            print(f"score: {rep.score}/100  persian_chars={rep.persian_chars}  zwnj={rep.zwnj_count}  issues={len(rep.issues)}")
            for iss in rep.issues:
                print(f"  [{iss.severity.upper()}] {iss.code} ({iss.count}): {iss.message}")
        if args.strict and (rep.score < args.min_score or any(i.severity == "error" for i in rep.issues)):
            return 1
        return 0

    a_txt = Path(args.file_a).read_text(encoding="utf-8")
    b_txt = Path(args.file_b).read_text(encoding="utf-8")
    cmp_res = compare_outputs(a_txt, b_txt, expect_json=args.expect_json)
    if args.json:
        print(json.dumps(cmp_res, ensure_ascii=False, indent=2))
    else:
        print(f"winner: {cmp_res['winner']} (A={cmp_res['A']['score']}, B={cmp_res['B']['score']})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
