// Mirrors backend/app/schemas.py
export type Certainty =
  | "OBSERVED_DIFFERENCE"
  | "NEEDS_CLARIFICATION"
  | "INSUFFICIENT_EVIDENCE"
  | "OFFICIAL_INFORMATION"
  | "NO_ISSUE_IDENTIFIED";

export interface Finding {
  rule_id: string;
  code: string;
  category: string;
  title: string;
  explanation: string;
  evidence: { label: string; value: string; origin: "reported" | "unknown" }[];
  certainty: Certainty;
  recommended_action: string;
  rule_version: string;
  checked_at: string;
}

export interface AnalysisResult {
  findings: Finding[];
  recommendations: { id: string; priority: number; title: string; detail: string; source_ids: string[] }[];
  completeness: { ready_for_report: boolean; missing_information: string[]; optional_information: string[] };
  warnings: string[];
  rule_version: string;
  disclaimer: string;
}

export interface Source {
  id: string;
  title: string;
  publisher: string;
  url: string;
  publication_date: string | null;
  last_verified_at: string;
  note: string;
}

export type DocumentType = "ringkasan" | "surat_permohonan";

export interface ReportDraft {
  document_type: DocumentType;
  reference: string;
  sections: { heading: string; body: string }[];
}

export interface ChatResponse {
  answer: string;
  sources: Source[];
  mode: "ai" | "panduan";
  notices: string[];
}

export interface CaseCreated {
  case_id: string;
  case_reference: string;
  access_token: string;
  expires_at: string;
}

export type CasePayload = Record<string, string | number | string[] | null>;
