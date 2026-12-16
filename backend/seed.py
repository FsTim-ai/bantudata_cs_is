"""Seeds official sources. With --demo, also stores one clearly labelled SIMULATION case."""

import sys

from app.cases import create_case
from app.config import get_settings
from app.db import OfficialSource, get_sessionmaker
from app.demo import DEMO_CASE
from app.schemas import CaseCreateRequest
from app.sources import SOURCES

with get_sessionmaker()() as session:
    for source in SOURCES.values():
        session.merge(OfficialSource(**source.model_dump()))
    session.commit()
    print(f"{len(SOURCES)} sumber resmi disimpan.")

    if "--demo" in sys.argv:
        if get_settings().app_env == "production":
            sys.exit("Data demo tidak boleh dibuat di production.")
        created = create_case(
            CaseCreateRequest(case=DEMO_CASE, consent_to_store=True), db=session, settings=get_settings()
        )
        print(f"[SIMULASI] Keluarga Demo A: case_id={created.case_id} token={created.access_token}")
