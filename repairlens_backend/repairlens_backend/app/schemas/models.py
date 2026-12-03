"""Pydantic schemas: request bodies and the validated shape of AI output.

AI output is untrusted, so the AI models are lenient on missing fields but strict on types.
"""
from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field


def _conf(v):
    try:
        f = float(v)
    except (TypeError, ValueError):
        return 0.0
    if f > 1:
        f = f / 100
    return max(0.0, min(1.0, f))


def _str(v):
    return "" if v is None else str(v)


def _list_str(v):
    if v is None:
        return []
    if isinstance(v, str):
        return [v]
    return [str(x) for x in v]


def _safety(v):
    return v if v in ("basic", "caution", "professional_only") else "caution"


def _num(v):
    try:
        return max(0.0, float(v))
    except (TypeError, ValueError):
        return 0.0


Conf = Annotated[float, BeforeValidator(_conf)]
Str = Annotated[str, BeforeValidator(_str)]
StrList = Annotated[list[str], BeforeValidator(_list_str)]
Num = Annotated[float, BeforeValidator(_num)]


class _Lenient(BaseModel):
    model_config = ConfigDict(extra="ignore")


# ---------------- Diagnosis (AI output) ----------------
class DeviceIdentification(_Lenient):
    category: Str = ""
    device: Str = ""
    confidence: Conf = 0.0


class VisualFindings(_Lenient):
    directly_visible: StrList = []
    may_be_inferred: StrList = []
    cannot_be_confirmed: StrList = []


class PossibleCause(_Lenient):
    cause: Str
    explanation: Str = ""
    confidence: Conf = 0.0
    evidence: StrList = []


class RecommendedAction(_Lenient):
    action: Str
    safety_level: Annotated[Literal["basic", "caution", "professional_only"], BeforeValidator(_safety)] = "caution"
    professional_required: bool = False


class DiagnosisResult(_Lenient):
    problem_summary: Str
    device_identification: DeviceIdentification = DeviceIdentification()
    visual_findings: VisualFindings = VisualFindings()
    possible_causes: list[PossibleCause] = Field(min_length=1)
    recommended_actions: list[RecommendedAction] = []
    professional_help_required: bool = False
    safety_warnings: StrList = []
    follow_up_questions: StrList = []
    limitations: StrList = []


# ---------------- Devices ----------------
class DeviceIn(BaseModel):
    device_name: str = Field(min_length=1, max_length=120)
    category: str = Field(min_length=1, max_length=60)
    brand: str | None = Field(default=None, max_length=80)
    model: str | None = Field(default=None, max_length=80)
    purchase_date: date | None = None
    warranty_status: Literal["active", "expired", "unknown"] | None = "unknown"
    warranty_expiry: date | None = None


# ---------------- Cost estimate ----------------
class CostEstimateIn(BaseModel):
    category: str = Field(min_length=1, max_length=60)
    device_name: str = Field(min_length=1, max_length=120)
    brand: str | None = Field(default=None, max_length=80)
    model: str | None = Field(default=None, max_length=80)
    problem: str = Field(min_length=3, max_length=1000)
    suspected_component: str | None = Field(default=None, max_length=200)
    location: str | None = Field(default=None, max_length=120)
    currency: str = Field(default="INR", min_length=3, max_length=3)


class CostEstimateAI(_Lenient):
    parts_low: Num = 0
    parts_high: Num = 0
    labour_low: Num = 0
    labour_high: Num = 0
    factors: StrList = []
    assumptions: StrList = []
    confidence_note: Str = ""


# ---------------- Repair decision ----------------
class RepairDecisionIn(BaseModel):
    device_name: str = Field(min_length=1, max_length=120)
    category: str | None = None
    age_years: float | None = Field(default=None, ge=0, le=60)
    repair_cost: float = Field(gt=0)
    replacement_cost: float = Field(gt=0)
    warranty_active: bool = False
    previous_repairs: int = Field(default=0, ge=0, le=50)
    condition: Literal["good", "fair", "poor"] | None = None
    currency: str = Field(default="INR", min_length=3, max_length=3)


# ---------------- Quotation (AI output) ----------------
class LineItem(_Lenient):
    description: Str
    kind: Literal["part", "labour", "other"] = "other"
    quantity: Num = 1
    amount: Num = 0


class FlaggedItem(_Lenient):
    item: Str
    reason: Str = ""


class QuotationAI(_Lenient):
    readable: bool = True
    vendor: Str = ""
    currency: Str = ""
    line_items: list[LineItem] = []
    stated_total: float | None = None
    unclear_items: StrList = []
    flagged_items: list[FlaggedItem] = []
    missing_details: StrList = []
    questions_for_technician: StrList = []
    summary: Str = ""


# ---------------- Repair history / reminders / chat ----------------
class RepairHistoryIn(BaseModel):
    device_id: UUID
    repair_details: str = Field(min_length=2, max_length=1000)
    actual_cost: float | None = Field(default=None, ge=0)
    repair_date: date | None = None
    avoided_replacement: bool = True


class ReminderIn(BaseModel):
    device_id: UUID | None = None
    title: str = Field(min_length=1, max_length=160)
    due_date: date
    notes: str | None = Field(default=None, max_length=500)


class ReminderUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=160)
    due_date: date | None = None
    notes: str | None = Field(default=None, max_length=500)
    done: bool | None = None


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    diagnosis_id: UUID | None = None
    device_id: UUID | None = None


class ChatAI(_Lenient):
    reply: Str
    follow_up_questions: StrList = []
