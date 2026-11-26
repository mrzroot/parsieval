"""Tests for parsieval Persian/bilingual LLM evaluation metrics and CLI."""

from __future__ import annotations

import json
from pathlib import Path

from parsieval import compare_outputs, evaluate_text
from parsieval.cli import main


def test_clean_persian_scores_100_and_corrupted_fails() -> None:
    good = "این سامانه درخواست‌ها را با دقت ۱۲۰ موردی بررسی می‌کند و وضعیت را در `POST /v1/eval` ثبت می‌کند."
    clean = evaluate_text(good)
    assert clean.score == 100
    assert clean.zwnj_count >= 2
    assert clean.issues == []

    bad = "اين كتاب مي رود و تعداد 12 و ۱۲ و \u202eخطر دارد."
    bad_rep = evaluate_text(bad)
    codes = {i.code for i in bad_rep.issues}
    assert bad_rep.score < 60
    assert {"ARABIC_YEH_KAF", "BIDI_TROJAN_CONTROL", "MISSING_ZWNJ_AFFIX", "MIXED_DIGIT_SETS"} <= codes


def test_compare_and_cli_strict_json(tmp_path: Path, capsys) -> None:
    good_f = tmp_path / "good.txt"
    bad_f = tmp_path / "bad.txt"
    good_f.write_text("گزارش‌ها آماده می‌شود.", encoding="utf-8")
    bad_f.write_text("گزارش ها اماده مي شود ي ك", encoding="utf-8")

    cmp_res = compare_outputs(good_f.read_text(encoding="utf-8"), bad_f.read_text(encoding="utf-8"))
    assert cmp_res["winner"] == "A"

    assert main(["score", str(bad_f), "--strict", "--json"]) == 1
    out = json.loads(capsys.readouterr().out)
    assert out["arabic_ye_kaf"] == 3
