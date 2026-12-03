export interface Device {
  id: string;
  device_name: string;
  category: string;
  brand: string | null;
  model: string | null;
  purchase_date: string | null;
  warranty_status: "active" | "expired" | "unknown" | null;
  warranty_expiry: string | null;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  devices: string[];
}

export type SafetyLevel = "basic" | "caution" | "professional_only";

export interface DiagnosisResult {
  problem_summary: string;
  device_identification: { category: string; device: string; confidence: number };
  visual_findings: { directly_visible: string[]; may_be_inferred: string[]; cannot_be_confirmed: string[] };
  possible_causes: { cause: string; explanation: string; confidence: number; evidence: string[] }[];
  recommended_actions: { action: string; safety_level: SafetyLevel; professional_required: boolean }[];
  professional_help_required: boolean;
  safety_warnings: string[];
  follow_up_questions: string[];
  limitations: string[];
}

export type DiagnosisStatus = "pending" | "processing" | "completed" | "failed";

export interface Diagnosis {
  id: string;
  device_id: string | null;
  symptoms: string;
  status: DiagnosisStatus;
  error: string | null;
  ai_result: DiagnosisResult | null;
  request_context?: { category?: string; device_name?: string; brand?: string; model?: string; error_code?: string; age_years?: number | null };
  image_urls?: string[];
  created_at: string;
}

export interface CostEstimate {
  currency: string;
  parts_low: number;
  parts_high: number;
  labour_low: number;
  labour_high: number;
  total_low: number;
  total_high: number;
  factors: string[];
  assumptions: string[];
  confidence_note: string;
  disclaimer: string;
}

export interface RepairDecision {
  verdict: "repair" | "replace" | "borderline" | "not_enough_information";
  headline: string;
  currency: string;
  repair_cost: number;
  replacement_cost: number;
  repair_to_replacement_ratio: number;
  savings_if_repaired: number;
  reasons: string[];
  assumptions: string[];
  missing_information: string[];
  note: string;
}

export interface QuotationAnalysis {
  readable: boolean;
  vendor: string;
  currency: string;
  line_items: { description: string; kind: "part" | "labour" | "other"; quantity: number; amount: number }[];
  stated_total: number | null;
  unclear_items: string[];
  flagged_items: { item: string; reason: string }[];
  missing_details: string[];
  questions_for_technician: string[];
  summary: string;
  parts_total: number;
  labour_total: number;
  other_total: number;
  computed_total: number;
  total_check: string | null;
  estimate_comparison: string | null;
  disclaimer: string;
}

export interface Quotation {
  id: string;
  diagnosis_id: string | null;
  total_cost: number | null;
  parts_cost: number | null;
  labour_cost: number | null;
  analysis: QuotationAnalysis;
  created_at: string;
}

export interface RepairRecord {
  id: string;
  device_id: string;
  repair_details: string;
  actual_cost: number | null;
  repair_date: string | null;
  avoided_replacement: boolean;
  created_at: string;
}

export interface Reminder {
  id: string;
  device_id: string | null;
  title: string;
  due_date: string;
  notes: string | null;
  done: boolean;
}

export interface ChatMessage {
  id?: string;
  role: "user" | "assistant";
  content: string;
}
