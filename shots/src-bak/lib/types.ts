export type DocType = "invoice" | "quotation" | "estimate" | "proposal" | "receipt" | "purchase_order" | "credit_note";
export type DocStatus = "draft" | "sent" | "accepted" | "declined" | "received" | "issued" | "void";
/** What people see: stored status combined with payments and dates. */
export type LiveStatus = DocStatus | "partial" | "paid" | "overdue" | "expired";

export interface Address { line1: string; line2: string; city: string; state: string; pin: string; country: string }
export interface Party extends Address {
  name: string; contact: string; email: string; phone: string; gstin: string; pan: string;
}
export interface Client extends Party {
  id: string; kind: "client" | "vendor"; currency: string; termsDays: number; notes: string; createdAt: number;
}
export interface Product {
  id: string; kind: "product" | "service"; name: string; desc: string; sku: string; hsn: string; unit: string;
  rate: number; tax: number; createdAt: number;
}
export interface Line {
  id: string; productId?: string; name: string; desc: string; hsn: string; qty: number; unit: string;
  rate: number; disc: number; tax: number;
}
export interface Discount { type: "percent" | "flat"; value: number }
export interface CustomField { id: string; label: string; value: string }
export interface ContentBlock { id: string; title: string; body: string }
export interface Activity { at: number; text: string }

export interface Doc {
  id: string; type: DocType; number: string; status: DocStatus; title: string;
  date: string; dueDate: string; reference: string;
  clientId?: string; client: Party; projectId?: string;
  lines: Line[]; discount: Discount; shipping: number; roundOff: boolean;
  taxMode: "exclusive" | "inclusive" | "none";
  supply: "auto" | "intra" | "inter"; placeOfSupply: string; reverseCharge: boolean;
  currency: string; fx: number;
  content: ContentBlock[]; notes: string; terms: string; fields: CustomField[];
  templateId: string; style?: StylePatch;
  /** Quote an invoice came from, invoice a credit note applies to, and so on. */
  sourceId?: string; paymentId?: string;
  activity: Activity[]; createdAt: number; updatedAt: number;
}
export interface Payment { id: string; docId: string; date: string; amount: number; method: string; ref: string; notes: string; createdAt: number }
export interface Expense {
  id: string; date: string; vendorId?: string; vendor: string; category: string; desc: string; amount: number; tax: number;
  method: string; projectId?: string; docId?: string; receipt?: string; receiptName?: string; createdAt: number;
}
export interface Milestone { id: string; title: string; due: string; amount: number; done: boolean; docId?: string }
export interface Project {
  id: string; name: string; clientId?: string; status: "active" | "on_hold" | "completed"; start: string; end: string;
  budget: number; notes: string; milestones: Milestone[]; createdAt: number;
}
export interface Reminder { id: string; title: string; date: string; repeat: "none" | "monthly" | "quarterly" | "yearly"; kind: "reminder" | "renewal"; clientId?: string; notes: string; doneDates: string[]; createdAt: number }

export interface Business extends Party {
  tagline: string; website: string; logo: string; signature: string; signatory: string;
  taxRegime: "gst" | "vat" | "none";
  bankName: string; accountName: string; accountNo: string; ifsc: string; branch: string; upi: string; payLink: string;
}
export interface Numbering { prefix: string; next: number; pad: number }
export interface Settings {
  business: Business; numbering: Record<DocType, Numbering>;
  templates: Record<DocType, string>; currency: string; dueDays: number; validDays: number; defaultTax: number;
  dateFormat: "dd MMM yyyy" | "dd/MM/yyyy" | "MM/dd/yyyy" | "yyyy-MM-dd"; roundOff: boolean;
  notes: string; terms: string; useBrandColor: boolean; brandColor: string; autoSnapshot: boolean;
  onboarded: boolean; favourites: string[]; categories: string[];
}

/* ---------- document styling ---------- */
export type SectionType = "header" | "meta" | "parties" | "content" | "items" | "totals" | "tax" | "payment" | "notes" | "terms" | "signature" | "text" | "divider" | "spacer" | "cover";
export interface Section {
  id: string; type: SectionType; v?: string; span?: number; zone?: "main" | "side"; hidden?: boolean; bottom?: boolean;
  /** Starts a new page. */
  brk?: boolean;
  /** Per-section overrides set in the studio. */
  mt?: number; pad?: number; bg?: string; border?: boolean; align?: "left" | "center" | "right"; title?: string; body?: string;
}
export type ColKey = "index" | "name" | "hsn" | "qty" | "rate" | "disc" | "taxable" | "tax" | "cgst" | "sgst" | "igst" | "amount";
export interface Column { key: ColKey; on: boolean; w?: number }
export interface DocStyle {
  fonts: { head: string; body: string };
  colors: { accent: string; ink: string; muted: string; paper: string; soft: string };
  scale: number; margin: { t: number; r: number; b: number; l: number };
  gap: number; rowPad: number; radius: number; border: number; logo: number; showLogo: boolean; showFooter: boolean;
  watermark: string; footer: string;
  /** What tops every page after the first. */
  cont: "slim" | "band" | "full" | "none";
  /** Shrinks text until the document takes one page (plus any pages asked for). */
  fit: boolean;
  sections: Section[]; columns: Column[]; labels: Record<string, string>;
}
export type StylePatch = Partial<Omit<DocStyle, "fonts" | "colors" | "margin">> & { fonts?: Partial<DocStyle["fonts"]>; colors?: Partial<DocStyle["colors"]>; margin?: Partial<DocStyle["margin"]> };
export interface CustomTemplate { id: string; name: string; baseId: string; style: StylePatch; createdAt: number; updatedAt: number }

/** A font the user uploaded, kept as a data URL so it travels with backups and PDFs. */
export interface CustomFont { id: string; family: string; file: string; data: string; createdAt: number }

export interface Data {
  version: 1; fonts: CustomFont[]; docs: Doc[]; clients: Client[]; products: Product[]; payments: Payment[]; expenses: Expense[];
  projects: Project[]; reminders: Reminder[]; templates: CustomTemplate[]; settings: Settings;
}
