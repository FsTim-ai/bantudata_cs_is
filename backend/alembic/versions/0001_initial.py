"""initial schema"""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

TABLES = (
    "cases",
    "household_profiles",
    "assistance_histories",
    "case_findings",
    "report_metadata",
    "official_sources",
)


def _case_id(**kwargs):
    return sa.Column("case_id", sa.Uuid, sa.ForeignKey("cases.id", ondelete="CASCADE"), nullable=False, **kwargs)


def _text(name, length, nullable=False):
    return sa.Column(name, sa.String(length), nullable=nullable)


def _time(name):
    return sa.Column(name, sa.DateTime(timezone=True), nullable=False)


def upgrade() -> None:
    op.create_table(
        "cases",
        sa.Column("id", sa.Uuid, primary_key=True),
        sa.Column("case_reference", sa.String(24), nullable=False, unique=True),
        _text("access_token_hash", 64),
        _text("status", 20),
        _text("province", 60),
        _text("regency", 80),
        _text("district", 80, True),
        _text("village", 80, True),
        _time("created_at"),
        _time("updated_at"),
        _time("retention_expires_at"),
        sa.CheckConstraint("status IN ('draft','analyzed','report_generated','closed')", name="ck_cases_status"),
    )
    op.create_index("ix_cases_retention_expires_at", "cases", ["retention_expires_at"])

    op.create_table(
        "household_profiles",
        _case_id(primary_key=True),
        sa.Column("household_size", sa.Integer, nullable=False),
        sa.Column("dependent_count", sa.Integer),
        _text("residence_status", 20),
        _text("employment_type", 100, True),
        _text("employment_status", 20),
        sa.Column("income_monthly", sa.Integer),
        sa.Column("expenses_monthly", sa.Integer),
        _text("housing_condition", 20),
        sa.Column("economic_notes", sa.Text),
        _text("family_members_changed", 8),
        _text("job_or_income_changed", 8),
        _text("admin_data_issue", 8),
        sa.Column("change_notes", sa.Text),
        sa.Column("desil", sa.Integer),
        _text("desil_source", 20),
        _text("has_supporting_documents", 8),
        sa.Column("documents", sa.JSON, nullable=False),
        sa.CheckConstraint("household_size BETWEEN 1 AND 30", name="ck_profile_size"),
        sa.CheckConstraint("income_monthly IS NULL OR income_monthly >= 0", name="ck_profile_income"),
        sa.CheckConstraint("desil IS NULL OR desil BETWEEN 1 AND 10", name="ck_profile_desil"),
    )

    op.create_table(
        "assistance_histories",
        sa.Column("id", sa.Uuid, primary_key=True),
        _case_id(),
        _text("assistance_type", 20, True),
        _text("previously_received", 8),
        _text("last_received_period", 7, True),
        _text("reported_current_status", 16),
        _text("status_source", 24),
        _text("official_check", 8),
        sa.Column("official_check_result", sa.Text),
        sa.Column("status_checked_at", sa.Date),
    )

    op.create_table(
        "case_findings",
        sa.Column("id", sa.Uuid, primary_key=True),
        _case_id(),
        _text("rule_id", 8),
        _text("code", 48),
        _text("category", 80),
        _text("title", 120),
        sa.Column("evidence_summary", sa.JSON, nullable=False),
        sa.Column("explanation", sa.Text, nullable=False),
        _text("certainty_status", 24),
        sa.Column("recommended_action", sa.Text, nullable=False),
        _text("rule_version", 16),
        _time("created_at"),
    )

    op.create_table(
        "report_metadata",
        sa.Column("id", sa.Uuid, primary_key=True),
        _case_id(),
        _text("document_type", 24),
        _time("generated_at"),
        _time("expires_at"),
    )

    for table in ("assistance_histories", "case_findings", "report_metadata"):
        op.create_index(f"ix_{table}_case_id", table, ["case_id"])

    op.create_table(
        "official_sources",
        sa.Column("id", sa.String(40), primary_key=True),
        _text("title", 200),
        _text("publisher", 100),
        _text("url", 300),
        sa.Column("publication_date", sa.Date),
        sa.Column("last_verified_at", sa.Date, nullable=False),
        sa.Column("note", sa.Text, nullable=False),
    )

    # On Supabase the public schema is reachable through the REST API. RLS with no policies denies
    # every anon/authenticated request; the backend connects as the table owner and is unaffected.
    if op.get_context().dialect.name == "postgresql":
        for table in TABLES:
            op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    for table in reversed(TABLES):
        op.drop_table(table)
