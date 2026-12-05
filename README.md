<p align="center"><a href="https://mrzroot.github.io/parsieval/"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/mrz-banner-dark.svg"><img src=".github/assets/mrz-banner-light.svg" alt="parsieval (پارسی‌اِوَل): Persian & bilingual LLM eval" width="100%"></picture></a></p>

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
