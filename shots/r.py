import os
R='src/app/app/'
def w(p,s):
    os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'w',encoding='utf8').write(s)
w(R+'layout.tsx','import type { ReactNode } from "react";\nimport { Shell } from "@/components/shell";\n\nexport default function AppLayout({ children }: { children: ReactNode }) { return <Shell>{children}</Shell>; }\n')
w(R+'page.tsx','import { redirect } from "next/navigation";\n\nexport default function App() { redirect("/app/dashboard"); }\n')
P=[
('dashboard','Dashboard','pages','Revenue, expenses, profit and what you are owed, at a glance.','Dashboard'),
('invoices','Invoices','pages','Create, send and track GST invoices with live preview and payments.','Invoices'),
('quotations','Quotations','pages','Quotations, estimates and proposals that turn into invoices.','Quotations & Estimates'),
('clients','Clients','pages','Your client list with statements, balances and history.','Clients'),
('clients/[id]','ClientPage','pages',None,'Client'),
('products','Products','pages','A price list with HSN codes and GST rates that fills in as you type.','Products & Services'),
('projects','Projects','pages','Milestones, budgets and real profit for every job.','Projects'),
('projects/[id]','ProjectPage','pages',None,'Project'),
('payments','Payments','pages','Record part or full payments, issue receipts and chase balances.','Payments'),
('expenses','Expenses','pages','Track spending by category, with bills attached and input GST counted.','Expenses'),
('purchases','Purchases','pages','Purchase orders and vendors, from order to expense.','Purchase Orders'),
('documents','Documents','pages','Every invoice, quote, receipt, order and credit note in one library.','Document Library'),
('templates','Templates','studio','Fifty document designs and a visual editor to make them yours.','Template Studio'),
('templates/[id]','StudioRoute','studio',None,'Design a template'),
('reports','Reports','pages','Profit and loss, GST summaries, receivables and sales, ready to export.','Reports & Analytics'),
('calendar','Calendar','pages','Due dates, quote expiries, milestones, renewals and reminders.','Business Calendar'),
('settings','Settings','settings','Business profile, GST, branding, fonts, numbering and backups.','Settings'),
]
for path,comp,mod,desc,title in P:
    d=f', description: "{desc}"' if desc else ''
    w(R+path+'/page.tsx',f'''import type {{ Metadata }} from "next";
import {{ Suspense }} from "react";
import {{ {comp} }} from "@/components/{mod}";

export const metadata: Metadata = {{ title: "{title}"{d} }};
export default function Page() {{ return <Suspense><{comp} /></Suspense>; }}
''')
for path,fb,al,t in [('invoices','invoice','["invoice"]','New invoice'),('quotations','quotation','["quotation", "estimate", "proposal"]','New quotation'),('purchases','purchase_order','["purchase_order"]','New purchase order'),('documents','credit_note','["credit_note", "receipt"]','New document')]:
    w(R+path+'/new/page.tsx',f'''import type {{ Metadata }} from "next";
import {{ NewDocRoute }} from "@/components/workspace";

export const metadata: Metadata = {{ title: "{t}" }};
export default function Page() {{ return <NewDocRoute fallback="{fb}" allowed={{{al}}} />; }}
''')
    w(R+path+'/[id]/page.tsx',f'''import type {{ Metadata }} from "next";
import {{ DocRoute }} from "@/components/workspace";

export const metadata: Metadata = {{ title: "{t.replace("New ","").capitalize()}" }};
export default function Page() {{ return <DocRoute />; }}
''')
