"""SIMULATION data: "Keluarga Demo A" is fictional."""

from .schemas import CaseInput

DEMO_CASE = CaseInput(
    province="Jawa Tengah",
    regency="Kabupaten Simulasi",
    village="Sukacontoh",
    household_size=4,
    income_monthly=1_200_000,
    previously_received="yes",
    assistance_types=["pkh"],
    current_status="not_receiving",
    official_check="no",
)
