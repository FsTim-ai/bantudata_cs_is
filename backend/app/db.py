"""Database models. Data is stored only when the user explicitly asks for it."""

import uuid
from datetime import UTC, date, datetime
from functools import lru_cache

from sqlalchemy import (
    JSON,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    Uuid,
    create_engine,
    delete,
    event,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship, sessionmaker

from .config import get_settings


def utcnow() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    pass


def _case_fk():
    return mapped_column(ForeignKey("cases.id", ondelete="CASCADE"), index=True, nullable=False)


class Case(Base):
    __tablename__ = "cases"
    __table_args__ = (
        CheckConstraint("status IN ('draft','analyzed','report_generated','closed')", name="ck_cases_status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    case_reference: Mapped[str] = mapped_column(String(24), unique=True)
    # SHA-256 of the secret token given to the creator. The UUID alone grants nothing.
    access_token_hash: Mapped[str] = mapped_column(String(64))
    status: Mapped[str] = mapped_column(String(20), default="draft")
    province: Mapped[str] = mapped_column(String(60))
    regency: Mapped[str] = mapped_column(String(80))
    district: Mapped[str | None] = mapped_column(String(80))
    village: Mapped[str | None] = mapped_column(String(80))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
    retention_expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)

    profile: Mapped["HouseholdProfile"] = relationship(cascade="all, delete-orphan", passive_deletes=True)
    histories: Mapped[list["AssistanceHistory"]] = relationship(cascade="all, delete-orphan", passive_deletes=True)
    findings: Mapped[list["CaseFinding"]] = relationship(cascade="all, delete-orphan", passive_deletes=True)
    reports: Mapped[list["ReportMetadata"]] = relationship(cascade="all, delete-orphan", passive_deletes=True)


class HouseholdProfile(Base):
    """NULL means unknown. Zero income is stored as 0."""

    __tablename__ = "household_profiles"
    __table_args__ = (
        CheckConstraint("household_size BETWEEN 1 AND 30", name="ck_profile_size"),
        CheckConstraint("income_monthly IS NULL OR income_monthly >= 0", name="ck_profile_income"),
        CheckConstraint("desil IS NULL OR desil BETWEEN 1 AND 10", name="ck_profile_desil"),
    )

    case_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("cases.id", ondelete="CASCADE"), primary_key=True)
    household_size: Mapped[int] = mapped_column(Integer)
    dependent_count: Mapped[int | None] = mapped_column(Integer)
    residence_status: Mapped[str] = mapped_column(String(20))
    employment_type: Mapped[str | None] = mapped_column(String(100))
    employment_status: Mapped[str] = mapped_column(String(20))
    income_monthly: Mapped[int | None] = mapped_column(Integer)
    expenses_monthly: Mapped[int | None] = mapped_column(Integer)
    housing_condition: Mapped[str] = mapped_column(String(20))
    economic_notes: Mapped[str | None] = mapped_column(Text)
    family_members_changed: Mapped[str] = mapped_column(String(8))
    job_or_income_changed: Mapped[str] = mapped_column(String(8))
    admin_data_issue: Mapped[str] = mapped_column(String(8))
    change_notes: Mapped[str | None] = mapped_column(Text)
    desil: Mapped[int | None] = mapped_column(Integer)
    desil_source: Mapped[str] = mapped_column(String(20))
    has_supporting_documents: Mapped[str] = mapped_column(String(8))
    documents: Mapped[list[str]] = mapped_column(JSON)


class AssistanceHistory(Base):
    """One row per assistance type; a single row with NULL type when none was named."""

    __tablename__ = "assistance_histories"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    case_id: Mapped[uuid.UUID] = _case_fk()
    assistance_type: Mapped[str | None] = mapped_column(String(20))
    previously_received: Mapped[str] = mapped_column(String(8))
    last_received_period: Mapped[str | None] = mapped_column(String(7))
    reported_current_status: Mapped[str] = mapped_column(String(16))
    status_source: Mapped[str] = mapped_column(String(24))
    official_check: Mapped[str] = mapped_column(String(8))
    official_check_result: Mapped[str | None] = mapped_column(Text)
    status_checked_at: Mapped[date | None] = mapped_column(Date)


class CaseFinding(Base):
    __tablename__ = "case_findings"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    case_id: Mapped[uuid.UUID] = _case_fk()
    rule_id: Mapped[str] = mapped_column(String(8))
    code: Mapped[str] = mapped_column(String(48))
    category: Mapped[str] = mapped_column(String(80))
    title: Mapped[str] = mapped_column(String(120))
    evidence_summary: Mapped[list[dict]] = mapped_column(JSON)
    explanation: Mapped[str] = mapped_column(Text)
    certainty_status: Mapped[str] = mapped_column(String(24))
    recommended_action: Mapped[str] = mapped_column(Text)
    rule_version: Mapped[str] = mapped_column(String(16))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class ReportMetadata(Base):
    """No document content or file is stored; PDFs are rendered on demand."""

    __tablename__ = "report_metadata"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    case_id: Mapped[uuid.UUID] = _case_fk()
    document_type: Mapped[str] = mapped_column(String(24))
    generated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class OfficialSource(Base):
    __tablename__ = "official_sources"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    publisher: Mapped[str] = mapped_column(String(100))
    url: Mapped[str] = mapped_column(String(300))
    publication_date: Mapped[date | None] = mapped_column(Date)
    last_verified_at: Mapped[date] = mapped_column(Date)
    note: Mapped[str] = mapped_column(Text)


@lru_cache
def get_sessionmaker() -> sessionmaker[Session]:
    url = get_settings().sqlalchemy_url
    # hide_parameters keeps case data out of database error messages and logs.
    engine = create_engine(url, pool_pre_ping=True, hide_parameters=True)
    if url.startswith("sqlite"):
        # SQLite ignores ON DELETE CASCADE unless this is switched on.
        event.listen(engine, "connect", lambda conn, _: conn.execute("PRAGMA foreign_keys=ON"))
    return sessionmaker(engine, expire_on_commit=False)


def get_db():
    with get_sessionmaker()() as session:
        yield session


def purge_expired(session: Session) -> int:
    deleted = session.execute(delete(Case).where(Case.retention_expires_at <= utcnow())).rowcount
    session.commit()
    return deleted
