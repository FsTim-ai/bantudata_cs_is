"""PDF rendering. The title and the non-official notice are set here and cannot be edited away."""

from datetime import date
from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

from ..schemas import DocumentType, ReportDraft
from .builder import TITLES, format_date

# Bitstream Vera ships with reportlab, so output is identical on Windows and Linux.
pdfmetrics.registerFont(TTFont("Vera", "Vera.ttf"))
pdfmetrics.registerFont(TTFont("VeraBd", "VeraBd.ttf"))
_GLYPHS = pdfmetrics.getFont("Vera").face.charToGlyph

NOTICE = (
    "Dokumen ini adalah ringkasan mandiri yang dibuat warga dengan bantuan BantuData. Bukan dokumen "
    "resmi pemerintah, bukan keputusan kelayakan bantuan, dan belum dikirim ke instansi mana pun."
)
FOOTER = "Dibuat mandiri. Bukan dokumen resmi pemerintah."
# Editing aids on screen; a printed letter does not carry these headings.
_LETTER_HIDDEN_HEADINGS = {"Tujuan surat", "Pembuka", "Penutup"}

_TITLE = ParagraphStyle("title", fontName="VeraBd", fontSize=14, leading=19, spaceAfter=4)
_META = ParagraphStyle("meta", fontName="Vera", fontSize=8.5, leading=12, textColor=HexColor("#444444"))
_HEADING = ParagraphStyle("heading", fontName="VeraBd", fontSize=10.5, leading=14, spaceBefore=10, spaceAfter=4)
_BODY = ParagraphStyle("body", fontName="Vera", fontSize=9.5, leading=14)


def _safe(text: str) -> str:
    return escape("".join(c if c == "\n" or ord(c) in _GLYPHS else "?" for c in text))


def render_pdf(draft: ReportDraft) -> bytes:
    buffer = BytesIO()
    title = TITLES[draft.document_type]
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=20 * mm,
        rightMargin=20 * mm,
        topMargin=18 * mm,
        bottomMargin=20 * mm,
        title=title,
        author="BantuData (dokumen mandiri)",
    )

    def footer(canvas, document):
        canvas.setFont("Vera", 7.5)
        canvas.drawString(20 * mm, 10 * mm, f"{FOOTER} Ref. {draft.reference}")
        canvas.drawRightString(A4[0] - 20 * mm, 10 * mm, f"Halaman {document.page}")

    story = [
        Paragraph(title, _TITLE),
        Paragraph(f"Referensi internal: {draft.reference}. Dibuat: {format_date(date.today())}.", _META),
        Paragraph(NOTICE, _META),
        Spacer(1, 4 * mm),
    ]
    for section in draft.sections:
        if draft.document_type == DocumentType.LETTER and section.heading in _LETTER_HIDDEN_HEADINGS:
            story.append(Spacer(1, 4 * mm))
        else:
            story.append(Paragraph(_safe(section.heading), _HEADING))
        # One paragraph per line so long sections can break across pages.
        for line in section.body.split("\n"):
            story.append(Paragraph(_safe(line), _BODY) if line.strip() else Spacer(1, 3 * mm))

    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    return buffer.getvalue()
