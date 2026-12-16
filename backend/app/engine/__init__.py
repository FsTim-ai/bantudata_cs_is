from ..schemas import AnalysisResult, CaseInput
from .completeness import check_completeness
from .recommendations import recommend_next_steps
from .rules import RULE_VERSION, detect_issues
from .validation import collect_warnings

DISCLAIMER = (
    "Hasil ini adalah pemeriksaan mandiri berdasarkan keterangan Anda. BantuData bukan layanan resmi "
    "pemerintah, tidak mengakses DTSEN, dan tidak menentukan kelayakan bantuan."
)


def analyze(case: CaseInput) -> AnalysisResult:
    findings = detect_issues(case)
    return AnalysisResult(
        findings=findings,
        recommendations=recommend_next_steps(case, findings),
        completeness=check_completeness(case),
        warnings=collect_warnings(case),
        rule_version=RULE_VERSION,
        disclaimer=DISCLAIMER,
    )
