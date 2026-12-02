"""Renders the 'Official Decree of Jesterhood' certificate as a PDF (reportlab)."""

import io
import math
from datetime import datetime

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfgen import canvas

OBSIDIAN = HexColor("#0D0D0F")
IVORY = HexColor("#F7F5F0")
GOLD = HexColor("#C5A059")
GOLD_BRIGHT = HexColor("#DFBD75")
MUTED = HexColor("#A8A49A")
SEAL_RED = HexColor("#8E1F1F")


def _seal(c: canvas.Canvas, cx: float, cy: float, r: float) -> None:
    c.setStrokeColor(GOLD)
    c.setLineWidth(1.2)
    c.circle(cx, cy, r)
    c.setLineWidth(0.5)
    c.circle(cx, cy, r - 6)
    # radiating rays
    for i in range(48):
        a = 2 * math.pi * i / 48
        c.line(cx + (r - 12) * math.cos(a), cy + (r - 12) * math.sin(a),
               cx + (r - 18) * math.cos(a), cy + (r - 18) * math.sin(a))
    # triangle
    tr = r * 0.55
    pts = [(cx + tr * math.cos(math.pi / 2 + k * 2 * math.pi / 3),
            cy + tr * math.sin(math.pi / 2 + k * 2 * math.pi / 3)) for k in range(3)]
    p = c.beginPath()
    p.moveTo(*pts[0])
    p.lineTo(*pts[1])
    p.lineTo(*pts[2])
    p.close()
    c.setLineWidth(1)
    c.drawPath(p, stroke=1, fill=0)
    # eye
    ew = tr * 0.55
    ey = cy - tr * 0.12
    eye = c.beginPath()
    eye.moveTo(cx - ew, ey)
    eye.curveTo(cx - ew * 0.4, ey + ew * 0.55, cx + ew * 0.4, ey + ew * 0.55, cx + ew, ey)
    eye.curveTo(cx + ew * 0.4, ey - ew * 0.55, cx - ew * 0.4, ey - ew * 0.55, cx - ew, ey)
    c.drawPath(eye, stroke=1, fill=0)
    c.setFillColor(GOLD)
    c.circle(cx, ey, ew * 0.22, stroke=0, fill=1)


def _wax(c: canvas.Canvas, cx: float, cy: float, r: float) -> None:
    c.setFillColor(SEAL_RED)
    c.setStrokeColor(GOLD)
    c.setLineWidth(0.8)
    c.circle(cx, cy, r, stroke=1, fill=1)
    c.setFillColor(GOLD_BRIGHT)
    c.setFont("Times-Bold", 13)
    c.drawCentredString(cx, cy - 4, "NSIU")
    c.setFont("Courier", 5.5)
    c.drawCentredString(cx, cy - 13, "SIGILLUM")


def render_decree(name: str, decree_no: str, joined_at: datetime) -> bytes:
    buf = io.BytesIO()
    w, h = landscape(A4)
    c = canvas.Canvas(buf, pagesize=(w, h))
    c.setTitle(f"Official Decree of Jesterhood — {name}")

    c.setFillColor(OBSIDIAN)
    c.rect(0, 0, w, h, stroke=0, fill=1)

    # Double hairline frame + corner ornaments
    c.setStrokeColor(GOLD)
    c.setLineWidth(1.5)
    c.rect(24, 24, w - 48, h - 48)
    c.setLineWidth(0.4)
    c.rect(34, 34, w - 68, h - 68)
    for x, y in [(34, 34), (w - 34, 34), (34, h - 34), (w - 34, h - 34)]:
        c.setLineWidth(0.6)
        c.circle(x, y, 6)
        c.line(x - 12, y, x + 12, y)
        c.line(x, y - 12, x, y + 12)

    cx = w / 2
    _seal(c, cx, h - 110, 46)

    c.setFillColor(MUTED)
    c.setFont("Courier", 8)
    c.drawCentredString(cx, h - 178, "N E W   S O C I E T Y   O F   I L L U M I N A T I   U N I T E D")

    c.setFillColor(GOLD_BRIGHT)
    c.setFont("Times-Italic", 40)
    c.drawCentredString(cx, h - 230, "Official Decree of Jesterhood")

    c.setStrokeColor(GOLD)
    c.setLineWidth(0.4)
    c.line(cx - 160, h - 248, cx + 160, h - 248)

    c.setFillColor(MUTED)
    c.setFont("Times-Italic", 13)
    c.drawCentredString(cx, h - 278, "Be it known throughout the Realm and its adjoining group chats that")

    c.setFillColor(IVORY)
    c.setFont("Times-Bold", 36)
    c.drawCentredString(cx, h - 326, name)

    c.setFillColor(MUTED)
    c.setFont("Times-Italic", 13)
    lines = [
        "having pledged unwavering loyalty to His Permanent Majesty, Emperor Hunter Gunn,",
        "is hereby inducted into the Court at the rank of JESTER, with all the privileges,",
        "obligations, and absolutely none of the authority pertaining thereto.",
    ]
    for i, ln in enumerate(lines):
        c.drawCentredString(cx, h - 360 - i * 18, ln)

    # Footer: date / seal / decree no
    base = 88
    c.setStrokeColor(GOLD)
    c.setLineWidth(0.4)
    c.line(110, base + 14, 300, base + 14)
    c.line(w - 300, base + 14, w - 110, base + 14)
    c.setFillColor(IVORY)
    c.setFont("Times-Roman", 13)
    c.drawCentredString(205, base + 20, joined_at.strftime("%d %B %Y"))
    c.drawCentredString(w - 205, base + 20, decree_no)
    c.setFillColor(GOLD)
    c.setFont("Courier", 7)
    c.drawCentredString(205, base, "DATE OF INDUCTION")
    c.drawCentredString(w - 205, base, "DECREE NUMBER")

    _wax(c, cx, base + 14, 30)
    c.setFillColor(MUTED)
    c.setFont("Times-Italic", 9)
    c.drawCentredString(cx, 42, "In Absurditate Veritas")

    c.showPage()
    c.save()
    return buf.getvalue()
