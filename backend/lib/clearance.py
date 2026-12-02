"""Clearance tiers: loyalty thresholds and the abilities they unlock. Mirrored in frontend/src/lib/court.ts."""

MOTTO_MIN = 25
VOTE_MIN = 50
PARDON_MIN = 75
GAZETTE_MIN = 90
SCRUTINY_BELOW = 40
PARDON_RESTORES_TO = 40.0
PLEDGE_BONUS = 2.0
DIRECTIVE_BONUS = 10.0


def clamp(score: float) -> float:
    return round(max(0.0, min(100.0, score)), 1)
