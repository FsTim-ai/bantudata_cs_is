"""Detection of NIK / KK numbers (16 digits) so they are never accepted, stored or forwarded."""

import re

# 16 digits, optionally separated by spaces, dots or dashes.
_ID_NUMBER = re.compile(r"(?<!\d)\d(?:[ .\-]?\d){15}(?!\d)")

ID_NUMBER_MESSAGE = (
    "Jangan tuliskan NIK atau nomor KK (16 angka). "
    "Jika petugas memerlukannya, tunjukkan dokumen asli secara langsung."
)


def contains_id_number(text: str) -> bool:
    return bool(_ID_NUMBER.search(text))


def redact_id_numbers(text: str) -> str:
    return _ID_NUMBER.sub("[nomor identitas disembunyikan]", text)
