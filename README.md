# parsieval

> **Offline Persian & bilingual LLM output evaluator — ZWNJ fidelity, `ي/ك` leakage, bidi safety, and digit consistency.**

Standard English LLM graders miss the exact failures that ruin Persian AI responses: dropped ZWNJ half-spaces (`می رود`), Arabic `ي/ك/ة` leakage, mixed Latin/Persian/Arabic-Indic numerals, and dangerous bidi control characters (`U+202E`). `parsieval` scores outputs offline in milliseconds and compares model candidates A vs B.

## Install & Usage

```bash
pip install git+https://github.com/mrzroot/parsieval
parsieval score output.txt --strict --json
parsieval compare model_a.txt model_b.txt --json
```

- **Zero runtime dependencies** (Python 3.9+ stdlib only)
- **Live Demo:** https://mrzroot.github.io/parsieval/
- **License:** MIT
