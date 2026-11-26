"""parsieval: deterministic Persian & bilingual LLM output quality evaluator."""

__version__ = "1.0.0"

from .metrics import EvalIssue, EvalReport, compare_outputs, evaluate_text

__all__ = ["__version__", "EvalIssue", "EvalReport", "evaluate_text", "compare_outputs"]
