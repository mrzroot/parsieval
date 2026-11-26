"""Zero-dependency Persian and bilingual LLM response quality diagnostics."""

from __future__ import annotations

import json
import re
from dataclasses import asdict, dataclass, field
from typing import Any

_ZWNJ = "\u200c"
_ARABIC_YEH_KAF = re.compile(r"[\u064a\u0643\u0629]")  # Arabic ي, ك, ة
_PERSIAN_DIGIT = re.compile(r"[\u06f0-\u06f9]")
_ARABIC_INDIC_DIGIT = re.compile(r"[\u0660-\u0669]")
_ASCII_DIGIT = re.compile(r"(?<![A-Za-z0-9_:/.-])[0-9]+(?![A-Za-z0-9_.-])")
_BIDI_UNSAFE = re.compile(r"[\u202a-\u202e\u2066-\u2069]")
_PERSIAN_LETTERS = re.compile(r"[\u0600-\u06ff]")
_SPACE_AFFIX = re.compile(r"(?:\s|^)(?:ن?م[یي])\s+\S+|\S+\s+(?:ها|های|هایی|ام|ات|اش|ایم|اید|اند)(?=\s|$|[.،؛:])")


@dataclass
class EvalIssue:
    code: str
    severity: str
    count: int
    message: str
    sample: str = ""


@dataclass
class EvalReport:
    score: int
    persian_chars: int
    zwnj_count: int
    arabic_ye_kaf: int
    bidi_controls: int
    digit_styles: list[str]
    spaced_affixes: int
    json_valid: bool | None
    issues: list[EvalIssue] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "score": self.score,
            "persian_chars": self.persian_chars,
            "zwnj_count": self.zwnj_count,
            "arabic_ye_kaf": self.arabic_ye_kaf,
            "bidi_controls": self.bidi_controls,
            "digit_styles": self.digit_styles,
            "spaced_affixes": self.spaced_affixes,
            "json_valid": self.json_valid,
            "issues": [asdict(i) for i in self.issues],
        }


def evaluate_text(text: str, *, expect_json: bool = False) -> EvalReport:
    """Evaluate LLM output for Persian orthography, half-space fidelity, bidi safety, and digit consistency."""
    issues: list[EvalIssue] = []
    penalty = 0

    persian_chars = len(_PERSIAN_LETTERS.findall(text))
    zwnj_count = text.count(_ZWNJ)
    arabic_matches = _ARABIC_YEH_KAF.findall(text)
    bidi_matches = _BIDI_UNSAFE.findall(text)
    affix_matches = _SPACE_AFFIX.findall(text)

    if arabic_matches:
        p = min(25, len(arabic_matches) * 5)
        penalty += p
        issues.append(EvalIssue("ARABIC_YEH_KAF", "error", len(arabic_matches), "Arabic ي/ك/ة characters leaked instead of Persian ی/ک/ه.", "".join(arabic_matches[:6])))

    if bidi_matches:
        penalty += 25
        issues.append(EvalIssue("BIDI_TROJAN_CONTROL", "error", len(bidi_matches), "Unsafe bidi override/isolate control character detected (Trojan Source / RTL corruption risk)."))

    if affix_matches:
        p = min(20, len(affix_matches) * 4)
        penalty += p
        issues.append(EvalIssue("MISSING_ZWNJ_AFFIX", "warn", len(affix_matches), "Detached Persian prefix/suffix (e.g. 'می رود' instead of 'می‌رود').", affix_matches[0].strip()))

    styles: list[str] = []
    if _PERSIAN_DIGIT.search(text):
        styles.append("persian")
    if _ARABIC_INDIC_DIGIT.search(text):
        styles.append("arabic-indic")
    # Remove code fences/URLs before checking standalone prose ASCII digits
    prose = re.sub(r"```.*?```|https?://\S+|`[^`]+`", " ", text, flags=re.S)
    if _ASCII_DIGIT.search(prose):
        styles.append("ascii")
    if len(styles) > 1 or "arabic-indic" in styles:
        penalty += 15
        issues.append(EvalIssue("MIXED_DIGIT_SETS", "warn", len(styles), f"Inconsistent numeral sets in prose: {', '.join(styles)}."))

    json_valid: bool | None = None
    if expect_json:
        try:
            json.loads(text)
            json_valid = True
        except ValueError as exc:
            json_valid = False
            penalty += 30
            issues.append(EvalIssue("INVALID_JSON", "error", 1, f"Expected valid JSON output: {exc}"))

    score = max(0, 100 - penalty)
    return EvalReport(
        score=score,
        persian_chars=persian_chars,
        zwnj_count=zwnj_count,
        arabic_ye_kaf=len(arabic_matches),
        bidi_controls=len(bidi_matches),
        digit_styles=styles,
        spaced_affixes=len(affix_matches),
        json_valid=json_valid,
        issues=issues,
    )


def compare_outputs(candidate_a: str, candidate_b: str, *, expect_json: bool = False) -> dict[str, Any]:
    """Compare two model outputs and pick the cleaner Persian/bilingual response."""
    a = evaluate_text(candidate_a, expect_json=expect_json)
    b = evaluate_text(candidate_b, expect_json=expect_json)
    winner = "tie" if a.score == b.score else ("A" if a.score > b.score else "B")
    return {"winner": winner, "delta": a.score - b.score, "A": a.to_dict(), "B": b.to_dict()}
