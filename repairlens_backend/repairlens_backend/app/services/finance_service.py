"""Cost estimate, repair-vs-replace and quotation maths.

All arithmetic is done here in Python, not by the AI, so numbers are consistent.
"""
from app.core.categories import DEFAULT_LIFESPAN_YEARS, TYPICAL_LIFESPAN_YEARS
from app.schemas.models import CostEstimateAI, QuotationAI, RepairDecisionIn

ESTIMATE_DISCLAIMER = (
    "Indicative range from general knowledge, not live market prices. Real costs vary by "
    "technician, city, parts, brand and the device's actual condition. Get at least one written quote."
)


def build_estimate(ai: CostEstimateAI, currency: str) -> dict:
    p_low, p_high = sorted([ai.parts_low, ai.parts_high])
    l_low, l_high = sorted([ai.labour_low, ai.labour_high])
    return {
        "currency": currency.upper(),
        "parts_low": round(p_low),
        "parts_high": round(p_high),
        "labour_low": round(l_low),
        "labour_high": round(l_high),
        "total_low": round(p_low + l_low),
        "total_high": round(p_high + l_high),
        "factors": ai.factors,
        "assumptions": ai.assumptions,
        "confidence_note": ai.confidence_note,
        "disclaimer": ESTIMATE_DISCLAIMER,
    }


def decide(d: RepairDecisionIn) -> dict:
    """Transparent rule-based comparison. Not AI. Every rule used is listed in `reasons`."""
    ratio = d.repair_cost / d.replacement_cost
    lifespan = TYPICAL_LIFESPAN_YEARS.get(d.device_name, DEFAULT_LIFESPAN_YEARS)
    assumptions = [
        f"Typical lifespan for this kind of device is taken as about {lifespan} years (a rough general assumption).",
        "Replacement cost is the price you entered for a comparable new device.",
        "The repair is assumed to fix the problem fully.",
    ]
    reasons: list[str] = []
    missing: list[str] = []
    score = 0  # positive favours repair, negative favours replace

    reasons.append(f"The repair costs {ratio:.0%} of a comparable new device.")
    if ratio < 0.30:
        score += 2
    elif ratio < 0.50:
        score += 1
    elif ratio < 0.70:
        score -= 1
    else:
        score -= 2

    if d.age_years is None:
        missing.append("device age")
    else:
        used = d.age_years / lifespan
        reasons.append(f"At {d.age_years:g} years old it has used about {min(used, 9.99):.0%} of a typical {lifespan}-year life.")
        if used < 0.5:
            score += 1
        elif used >= 0.9:
            score -= 2
        elif used >= 0.7:
            score -= 1

    if d.previous_repairs >= 2:
        reasons.append(f"It has already needed {d.previous_repairs} earlier repairs, which suggests more faults may follow.")
        score -= 1
    elif d.previous_repairs == 1:
        reasons.append("It has had one earlier repair.")

    if d.condition == "poor":
        reasons.append("You described its overall condition as poor.")
        score -= 1
    elif d.condition == "good":
        reasons.append("You described its overall condition as good.")
        score += 1
    elif d.condition is None:
        missing.append("overall condition")

    if d.warranty_active:
        reasons.append("It is still under warranty, so the repair may be free or discounted. Check with the manufacturer first.")
        score += 3

    if ratio < 0.15 or d.warranty_active:
        verdict = "repair"
    elif d.age_years is None and ratio >= 0.30:
        verdict = "not_enough_information"
    elif score >= 2:
        verdict = "repair"
    elif score <= -2:
        verdict = "replace"
    else:
        verdict = "borderline"

    headline = {
        "repair": "Repairing looks like the more sensible choice.",
        "replace": "Replacing looks like the more sensible choice.",
        "borderline": "This is close to a coin-flip. Other factors may decide it.",
        "not_enough_information": "There is not enough information to give a fair recommendation yet.",
    }[verdict]

    return {
        "verdict": verdict,
        "headline": headline,
        "currency": d.currency.upper(),
        "repair_cost": d.repair_cost,
        "replacement_cost": d.replacement_cost,
        "repair_to_replacement_ratio": round(ratio, 3),
        "savings_if_repaired": round(d.replacement_cost - d.repair_cost),
        "reasons": reasons,
        "assumptions": assumptions,
        "missing_information": missing,
        "note": "This is a rule-of-thumb comparison, not a guarantee. Also consider energy efficiency, new-model features and how much you rely on the device.",
    }


def analyse_quotation(ai: QuotationAI, est_low: float | None, est_high: float | None) -> dict:
    parts = sum(i.amount for i in ai.line_items if i.kind == "part")
    labour = sum(i.amount for i in ai.line_items if i.kind == "labour")
    other = sum(i.amount for i in ai.line_items if i.kind == "other")
    computed = parts + labour + other

    total_check = None
    if ai.stated_total is not None and ai.line_items:
        diff = round(ai.stated_total - computed, 2)
        if abs(diff) <= 1:
            total_check = "The printed total matches the sum of the listed lines."
        else:
            total_check = (
                f"The printed total ({ai.stated_total:g}) differs from the sum of the listed lines "
                f"({computed:g}) by {abs(diff):g}. This can be tax, discounts or a missed line. Worth asking about."
            )

    comparison = None
    total = ai.stated_total if ai.stated_total is not None else (computed or None)
    if total and est_low is not None and est_high is not None and est_high >= est_low > -1:
        if total < est_low:
            comparison = "This quotation is below the indicative range. That can be fine, but confirm what is included."
        elif total <= est_high:
            comparison = "This quotation is within the indicative range."
        else:
            comparison = (
                "This quotation is above the indicative range. That alone does not mean anything is wrong "
                "(range is only a rough guide). Use the questions below to understand the difference."
            )

    out = ai.model_dump()
    out.update(
        {
            "parts_total": round(parts, 2),
            "labour_total": round(labour, 2),
            "other_total": round(other, 2),
            "computed_total": round(computed, 2),
            "total_check": total_check,
            "estimate_comparison": comparison,
            "disclaimer": "Automated reading of a document. Check every figure against the original before deciding.",
        }
    )
    return out
