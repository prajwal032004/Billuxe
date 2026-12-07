import { addDays, addMonths, today, uid } from "./format";
import { copyDoc, emptyBusiness, emptyData, firstOfMonth as firstDay, newDoc, partyOf, receiptFor } from "./docs";
import type { Business, Client, Data, Doc, DocType, Line, Product } from "./types";

const CH = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** Sample GSTINs carry a valid check digit so validation behaves as it would with real ones. */
const gst = (body: string) => { let s = 0; for (let i = 0; i < 14; i++) { const p = CH.indexOf(body[i]) * (i % 2 ? 2 : 1); s += Math.floor(p / 36) + (p % 36); } return body + CH[(36 - (s % 36)) % 36]; };

export const SAMPLE_BIZ: Business = {
  ...emptyBusiness(), name: "Rangoli Studio", tagline: "Brand and interior design", contact: "Ira Menon", email: "hello@rangoli.example", phone: "+91 98200 00000", website: "rangoli.example",
  gstin: gst("27AAKCS4821M1Z"), pan: "AAKCS4821M", line1: "14 Mathuradas Mill Lane, Lower Parel", city: "Mumbai", state: "Maharashtra", pin: "400013", signatory: "Ira Menon",
  bankName: "Sagar Bank", accountName: "Rangoli Studio", accountNo: "0042 1180 5567", ifsc: "SAGR0000421", branch: "Lower Parel", upi: "rangoli@upi",
};
const C = (name: string, contact: string, city: string, state: string, pin: string, line1: string, g: string, o: Partial<Client> = {}): Client => ({
  id: uid(), kind: "client", name, contact, email: `${contact.replace("Dr ", "").split(" ")[0].toLowerCase()}@${name.split(" ")[0].toLowerCase()}.example`, phone: "+91 90000 00000", gstin: g && gst(g), pan: g.slice(2, 12),
  line1, line2: "", city, state, pin, country: "India", currency: "INR", termsDays: 15, notes: "", createdAt: Date.now(), ...o,
});
const P = (name: string, desc: string, rate: number, unit: string, hsn: string, tax = 18, kind: Product["kind"] = "service"): Product => ({ id: uid(), kind, name, desc, sku: "", hsn, unit, rate, tax, createdAt: Date.now() });
const L = (p: Product, qty: number, o: Partial<Line> = {}): Line => ({ id: uid(), productId: p.id, name: p.name, desc: p.desc, hsn: p.hsn, qty, unit: p.unit, rate: p.rate, disc: 0, tax: p.tax, ...o });
const catalogue = () => [
  P("Brand identity", "Logo, colour, type and a 24-page guideline", 85000, "project", "998391"), P("Interior concept", "Two directions with material boards", 60000, "room", "998391"),
  P("Site supervision", "On-site visits during fit-out", 4500, "day", "998339"), P("Packaging design", "Dieline, artwork and print files", 32000, "SKU", "998391"),
  P("Wayfinding signage", "Brushed steel, installed", 7800, "pc", "8310", 18, "product"), P("Art prints", "Giclée on cotton rag, framed", 5400, "pc", "4911", 12, "product"),
  P("Copywriting", "Website and launch copy", 2800, "hour", "998397"), P("Printed brochures", "150 gsm, saddle-stitched", 42, "pc", "4901", 5, "product"),
];
const NUM: Record<DocType, string> = { invoice: "INV-0148", quotation: "QT-0061", estimate: "EST-0033", proposal: "PRO-0012", receipt: "RCT-0090", purchase_order: "PO-0027", credit_note: "CN-0008" };
/** The document every template preview is drawn with. Dates are fixed so server and client markup match. */
export function sampleDoc(type: DocType = "invoice", templateId = "plain-sight"): Doc {
  const l = (id: string, name: string, desc: string, hsn: string, qty: number, unit: string, rate: number, tax = 18): Line => ({ id, name, desc, hsn, qty, unit, rate, disc: 0, tax });
  return {
    ...newDoc(emptyData(), type), id: "sample", number: NUM[type], status: "sent", date: "2026-11-04", dueDate: type === "receipt" || type === "credit_note" ? "" : "2026-11-19", reference: "RH-2207",
    client: partyOf(C("Rajwada Hotels", "Rohan Dalal", "Bengaluru", "Karnataka", "560001", "8 Residency Road", "29AAFCJ7719Q1Z")), templateId, createdAt: 0, updatedAt: 0,
    lines: [l("a", "Brand identity", "Logo, colour, type and guidelines", "998391", 1, "project", 85000), l("b", "Room signage", "Brushed steel, installed", "8310", 24, "pc", 1450), l("c", "Site supervision", "On-site visits during fit-out", "998339", 6, "day", 4500), l("d", "Framed art prints", "Giclée on cotton rag", "4911", 8, "pc", 2400, 12)],
    content: type === "proposal" ? [{ id: "p1", title: "Overview", body: "Rajwada is opening its third property and wants every guest touchpoint, from key card to corridor, to feel like one place." }, { id: "p2", title: "Timeline", body: "Identity in weeks 1 to 4. Signage and print in weeks 5 to 9. On-site fit-out in week 10." }] : [],
    discount: { type: "percent", value: 5 }, notes: "Thank you for trusting us with the new property.", terms: "Payment within 15 days of the invoice date.\nOwnership of final artwork transfers on full payment.",
  };
}

export function demoData(): Data {
  const d = emptyData(), t = today();
  d.settings = { ...d.settings, onboarded: true, business: SAMPLE_BIZ, terms: "Payment within 15 days of the invoice date.\nOwnership of final artwork transfers on full payment." };
  const cl = [
    C("Rajwada Hotels", "Rohan Dalal", "Bengaluru", "Karnataka", "560001", "8 Residency Road", "29AAFCJ7719Q1Z"), C("Kaveri Foods", "Meera Shah", "Mumbai", "Maharashtra", "400050", "22 Hill Road, Bandra", "27AABCC3310K1Z"),
    C("Ashwini Clinics", "Dr Anil Rao", "Pune", "Maharashtra", "411001", "5 Camp Street", "27AAGCN9087R1Z", { termsDays: 30 }), C("Saraswati Books", "Leela Nair", "Kochi", "Kerala", "682001", "3 Princess Street", "32AADCT5521B1Z"),
    C("Phulwari Gardens", "Sana Qureshi", "Delhi", "Delhi", "110003", "41 Lodhi Colony", ""), C("Malabar Spice Co", "Arjun Pillai", "Austin", "", "78701", "600 Congress Avenue", "", { country: "United States", currency: "USD", termsDays: 30 }),
  ];
  const vd = [C("Shilpi Signs", "Imran Khan", "Thane", "Maharashtra", "400601", "Plot 9, Wagle Estate", "27AAHFP2204D1Z", { kind: "vendor" }), C("Kalam Press", "Devika Iyer", "Mumbai", "Maharashtra", "400011", "7 Sun Mill Compound", "27AAJCP6618L1Z", { kind: "vendor" })];
  const p = catalogue();
  d.clients = [...cl, ...vd];
  d.products = p;
  d.projects = [
    { id: uid(), name: "Rajwada Bengaluru opening", clientId: cl[0].id, status: "active", start: addMonths(t, -3), end: addMonths(t, 2), budget: 640000, notes: "Third property. Identity, signage and rooms.", milestones: [{ id: uid(), title: "Identity signed off", due: addMonths(t, -2), amount: 120000, done: true }, { id: uid(), title: "Signage installed", due: addDays(t, 9), amount: 190000, done: false }, { id: uid(), title: "Rooms handed over", due: addMonths(t, 2), amount: 160000, done: false }], createdAt: Date.now() },
    { id: uid(), name: "Kaveri packaging range", clientId: cl[1].id, status: "active", start: addMonths(t, -2), end: addMonths(t, 1), budget: 260000, notes: "", milestones: [{ id: uid(), title: "First six SKUs", due: addDays(t, 16), amount: 96000, done: false }], createdAt: Date.now() },
    { id: uid(), name: "Ashwini reception refit", clientId: cl[2].id, status: "completed", start: addMonths(t, -8), end: addMonths(t, -4), budget: 310000, notes: "", milestones: [], createdAt: Date.now() },
  ];
  const tpl = ["plain-sight", "meridian", "maison", "bento", "quiet-grid"], [j, q, n] = d.projects.map((x) => x.id);
  const inv = (m: number, day: number, c: Client, lines: Line[], paid: number, o: Partial<Doc> = {}) => {
    const want = addDays(firstDay(m), day), date = want > t ? t : want;
    const doc: Doc = { ...newDoc(d, "invoice"), date, dueDate: addDays(date, c.termsDays), status: "sent", clientId: c.id, client: partyOf(c), currency: c.currency, fx: c.currency === "USD" ? 84 : 1, lines, templateId: tpl[d.docs.length % 5], ...o };
    d.docs.unshift(doc);
    d.settings.numbering.invoice.next++;
    if (!paid) return;
    const net = lines.reduce((a, l) => a + l.qty * l.rate * (1 + l.tax / 100), 0), pd = addDays(date, 11);
    d.payments.unshift({ id: uid(), docId: doc.id, date: pd > t ? t : pd, amount: Math.round(net * paid * 100) / 100, method: m % 2 ? "UPI" : "Bank transfer", ref: `TXN${40210 + d.docs.length * 37}`, notes: "", createdAt: Date.now() });
  };
  inv(-8, 6, cl[2], [L(p[1], 2), L(p[2], 6)], 1, { projectId: n });
  inv(-7, 10, cl[2], [L(p[1], 1), L(p[4], 8)], 1, { projectId: n });
  inv(-7, 18, cl[4], [L(p[0], 1)], 1);
  inv(-6, 4, cl[3], [L(p[6], 24), L(p[7], 900)], 1);
  inv(-5, 12, cl[1], [L(p[3], 4)], 1);
  inv(-5, 20, cl[2], [L(p[2], 14)], 1, { projectId: n });
  inv(-4, 7, cl[4], [L(p[5], 12), L(p[6], 10)], 1);
  inv(-3, 9, cl[0], [L(p[0], 1), L(p[1], 1)], 1, { projectId: j });
  inv(-3, 21, cl[5], [L(p[0], 1, { rate: 2400, tax: 0 })], 1);
  inv(-2, 5, cl[0], [L(p[4], 24)], 1, { projectId: j });
  inv(-2, 15, cl[1], [L(p[3], 3)], 1, { projectId: q });
  inv(-1, 3, cl[0], [L(p[2], 9), L(p[5], 8)], 0.5, { projectId: j });
  inv(-1, 8, cl[3], [L(p[7], 1500), L(p[6], 12)], 0);
  inv(-1, 22, cl[1], [L(p[3], 3)], 0, { projectId: q });
  inv(0, 1, cl[4], [L(p[6], 18)], 0);
  inv(0, 2, cl[5], [L(p[3], 2, { rate: 650, tax: 0 })], 0);
  inv(0, 3, cl[2], [L(p[1], 1)], 0, { status: "draft" });
  const other = (type: DocType, c: Client, lines: Line[], o: Partial<Doc>) => { d.docs.unshift({ ...newDoc(d, type), clientId: c.id, client: partyOf(c), lines, ...o }); d.settings.numbering[type].next++; };
  other("quotation", cl[2], [L(p[0], 1), L(p[4], 12)], { status: "sent", date: addDays(t, -6), dueDate: addDays(t, 24) });
  other("estimate", cl[4], [L(p[1], 3)], { status: "accepted", date: addDays(t, -20), dueDate: addDays(t, 10) });
  other("proposal", cl[3], [L(p[0], 1), L(p[6], 40)], { status: "sent", date: addDays(t, -3), dueDate: addDays(t, 27), content: [{ id: uid(), title: "Overview", body: "Saraswati is turning its reading room into an events space. We propose one identity that carries both the shop and the programme." }, { id: uid(), title: "Scope of work", body: "A refreshed wordmark and signage family.\nA monthly programme template your team can edit.\nLaunch copy for the site and window." }, { id: uid(), title: "Timeline", body: "Six weeks from approval, with a review every second Friday." }] });
  other("purchase_order", vd[0], [L(p[4], 24, { rate: 4100 })], { status: "sent", date: addDays(t, -8), dueDate: addDays(t, 6), projectId: j });
  other("purchase_order", vd[1], [L(p[7], 1500, { rate: 21 })], { status: "received", date: addDays(t, -32), dueDate: addDays(t, -18) });
  const paidInv = d.docs.find((x) => x.id === d.payments[0].docId)!;
  d.docs.unshift(receiptFor(d, d.payments[0], paidInv));
  d.settings.numbering.receipt.next++;
  const src = d.docs.find((x) => x.type === "invoice" && x.client.name === "Saraswati Books")!;
  d.docs.unshift({ ...copyDoc(d, src, "credit_note"), status: "issued", lines: [L(p[7], 100)], notes: "100 brochures arrived creased." });
  d.settings.numbering.credit_note.next++;
  const ex = (m: number, day: number, vendor: string, category: string, desc: string, amount: number, tax = 0, projectId?: string) => { const x = addDays(firstDay(m), day); d.expenses.unshift({ id: uid(), date: x > t ? t : x, vendor, vendorId: vd.find((v) => v.name === vendor)?.id, category, desc, amount, tax, method: "Bank transfer", projectId, createdAt: Date.now() }); };
  for (let m = -8; m <= 0; m++) { ex(m, 1, "Deccan Estates", "Rent", "Studio rent", 28000, 5040); ex(m, 4, "Software subscriptions", "Software", "Design and accounting tools", 6400, 1152); }
  ex(-7, 12, "Shilpi Signs", "Contractors", "Reception signage", 33000, 5940, n);
  ex(-5, 9, "Kalam Press", "Contractors", "Brochure print run", 18900, 945);
  ex(-3, 14, "Railways", "Travel", "Bengaluru site visits", 14200, 0, j);
  ex(-2, 11, "Shilpi Signs", "Contractors", "Room signs, batch one", 98400, 17712, j);
  ex(-1, 16, "Chitra Frames", "Equipment", "Frames for eight prints", 21600, 3888, j);
  ex(-1, 24, "Irani Café", "Meals", "Client lunch", 3150, 158);
  const R = (title: string, date: string, repeat: "monthly" | "yearly", kind: "reminder" | "renewal", notes = "", clientId?: string) => ({ id: uid(), title, date, repeat, kind, notes, clientId, doneDates: [], createdAt: Date.now() });
  d.reminders = [R("GSTR-3B filing", firstDay(0).slice(0, 8) + "20", "monthly", "reminder"), R("Domain renewal", addDays(t, 12), "yearly", "renewal", "rangoli.example"), R("Ashwini annual retainer", addDays(t, 21), "yearly", "renewal", "", cl[2].id)];
  return d;
}
