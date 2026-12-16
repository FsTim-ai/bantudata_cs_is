import asyncio
import logging
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from . import cases
from .assistant.service import answer_question
from .config import Settings, get_settings
from .db import get_sessionmaker, purge_expired
from .engine import analyze
from .reports.builder import build_draft
from .reports.pdf import render_pdf
from .schemas import AnalysisResult, CaseInput, ChatRequest, ChatResponse, DraftRequest, ReportDraft, Source
from .sources import SOURCES

log = logging.getLogger("bantudata")

MAX_BODY_BYTES = 256 * 1024
_hits: dict[tuple[str, str], deque] = defaultdict(deque)


def reset_rate_limits() -> None:
    _hits.clear()


def _rate_limited(ip: str, bucket: str, limit: int) -> bool:
    now = time.monotonic()
    if len(_hits) > 10_000:
        _hits.clear()
    window = _hits[(ip, bucket)]
    while window and now - window[0] > 60:
        window.popleft()
    if len(window) >= limit:
        return True
    window.append(now)
    return False


def _error(status: int, message: str, errors: list | None = None) -> JSONResponse:
    return JSONResponse({"detail": message, "errors": errors or []}, status_code=status)


PURGE_INTERVAL_SECONDS = 3600


def _purge() -> None:
    try:
        with get_sessionmaker()() as session:
            purge_expired(session)
    except SQLAlchemyError:
        log.warning("Database belum siap. Jalankan: alembic upgrade head")


async def _purge_regularly() -> None:
    # Retention must hold even when nobody is using the application.
    while True:
        await asyncio.to_thread(_purge)
        await asyncio.sleep(PURGE_INTERVAL_SECONDS)


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Runs even when new storage is disabled, so previously saved cases still expire.
    task = asyncio.create_task(_purge_regularly())
    yield
    task.cancel()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="BantuData API",
        version="1.0.0",
        description="Pemeriksaan mandiri bantuan sosial. Bukan layanan pemerintah dan tidak terhubung ke DTSEN.",
        lifespan=lifespan,
    )

    @app.middleware("http")
    async def guard(request: Request, call_next):
        if request.method in {"POST", "PUT", "PATCH"}:
            length = request.headers.get("content-length")
            if length is None or not length.isdigit():
                return _error(411, "Ukuran permintaan tidak diketahui.")
            if int(length) > MAX_BODY_BYTES:
                return _error(413, "Permintaan terlalu besar.")
            # JSON only: file uploads are not accepted anywhere in this application.
            media_type = request.headers.get("content-type", "").split(";")[0].strip().lower()
            if int(length) and media_type != "application/json":
                return _error(415, "Hanya data JSON yang diterima. Unggah dokumen tidak didukung.")

        if request.url.path.startswith("/api/") and request.method != "OPTIONS":
            current = get_settings()
            is_ai = request.url.path.startswith("/api/v1/assistant")
            limit = current.ai_rate_limit_per_minute if is_ai else current.rate_limit_per_minute
            ip = request.client.host if request.client else "unknown"
            if _rate_limited(ip, "ai" if is_ai else "api", limit):
                return _error(429, "Terlalu banyak permintaan. Coba lagi sebentar.")

        response: Response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["X-Frame-Options"] = "DENY"
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    # Added last so CORS headers are also present on the error responses above.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.frontend_url.rstrip("/")],
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Content-Type", "X-Case-Token"],
        expose_headers=["Content-Disposition"],
    )

    @app.exception_handler(RequestValidationError)
    async def invalid_input(_: Request, error: RequestValidationError):
        # Never echo the submitted values back: they may contain personal data.
        details = [
            {
                "field": ".".join(str(part) for part in e["loc"] if part not in ("body", "case")),
                "message": e["msg"].removeprefix("Value error, "),
            }
            for e in error.errors()
        ]
        return _error(422, "Periksa kembali isian Anda.", details)

    @app.exception_handler(Exception)
    async def unexpected(_: Request, error: Exception):
        log.error("Unhandled error: %s", type(error).__name__)
        return _error(500, "Terjadi kesalahan di server. Coba lagi.")

    @app.get("/health", tags=["Sistem"])
    def health(current: Settings = Depends(get_settings)):
        return {"status": "ok", "ai": current.ai_available, "storage": current.allow_case_storage}

    @app.post("/api/v1/analyze", response_model=AnalysisResult, tags=["Pemeriksaan anonim"])
    def analyze_anonymous(case: CaseInput):
        """Runs the rule engine without storing anything."""
        return analyze(case)

    @app.post("/api/v1/reports/draft", response_model=ReportDraft, tags=["Dokumen"])
    def report_draft(payload: DraftRequest):
        return build_draft(payload.case, payload.document_type, payload.reference)

    @app.post("/api/v1/reports/pdf", tags=["Dokumen"], response_class=Response)
    def report_pdf(draft: ReportDraft):
        return Response(
            render_pdf(draft),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="bantudata-{draft.reference}.pdf"'},
        )

    @app.post("/api/v1/assistant/chat", response_model=ChatResponse, tags=["Asisten"])
    def chat(payload: ChatRequest, current: Settings = Depends(get_settings)):
        return answer_question(payload.question, current)

    @app.get("/api/v1/sources", response_model=list[Source], tags=["Sumber"])
    def sources():
        return list(SOURCES.values())

    app.include_router(cases.router)
    return app


app = create_app()
