def sub(f,*prs):
    s=open(f,encoding='utf8').read()
    for a,b in prs:
        assert a in s,(f,a[:80]); s=s.replace(a,b)
    open(f,'w',encoding='utf8',newline='\n').write(s)
sub('src/components/story.tsx',
('lg:snap-end lg:flex-col lg:pt-[7vh]','lg:snap-start lg:scroll-mt-16 lg:flex-col lg:pt-[7vh]'),
('scrub(p.parentElement!.parentElement!, "top 85%", "top 20%")','scrub(p.parentElement!.parentElement!, "top 95%", "top 42%")'),
('wide ? "bottom 74%"','wide ? "bottom 82%"'),
('lg:gap-[9vw]','lg:gap-[6vw]'),('lg:w-[min(36vw,','lg:w-[min(30vw,460px,'),
('Four companions to Billcraft. None of them needs an account.','Four more free tools that sit well beside Billcraft.'),
('lg:text-[clamp(38px,min(5vw,7.4vh),70px)]"','lg:text-[clamp(38px,min(5vw,7.4vh),70px)] short:text-[38px]"'),
('"h-11 overflow-hidden rounded-lg"','"h-11 overflow-hidden rounded-lg short:h-8"'),
('panel = "pop p-4 lg:absolute lg:w-[232px]"','panel = "pop p-4 short:p-3 lg:absolute lg:w-[232px]"'),('<h3 className="mb-3 text-[13px] text-fog">{s}</h3>','<h3 className="mb-3 text-[13px] text-fog short:mb-1.5">{s}</h3>'),
('lg:py-[min(0.7vh,6px)]','lg:py-[min(0.7vh,6px)] short:py-0.5 short:text-[15px]'),
)
sub('src/components/landing.tsx',('relative mt-8 flex flex-wrap items-center justify-between','relative mt-8 flex flex-wrap items-center justify-between lg:bg-obsidian short:mt-5 short:py-4'))

s=open('src/components/landing.tsx',encoding='utf8').read()
i=s.index('      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{list.map'); j=s.index('</ul></section>',i)
s=s[:i]+"""      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{list.map((d) => <li key={d.id} className="card relative p-4 transition-colors hover:bg-carbon"><Link href={docHref(d)} aria-label={`Open ${d.number}`} className="absolute inset-0 rounded-[10px]" />
        <div className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate font-medium text-white">{d.number}</span><Status s={rows.get(d.id)!.status} /><span className="relative -my-1.5 -mr-2"><Menu sm v="quiet" label={`${d.number} actions`} items={[{ label: "Open", icon: FileText, href: docHref(d) }, { label: "Edit", icon: Pencil, href: `${docHref(d)}?edit=1` }, { label: "Duplicate", icon: Copy, onClick: () => { const c = copyDoc(actions().data, d); actions().saveDoc(c); actions().toast(`${c.number} created`); } }, { label: "Delete", icon: Trash2, danger: true, sep: true, onClick: () => actions().remove("docs", [d.id], `${d.number} deleted`) }]} /></span></div>
        <span className="mt-1 block truncate text-silver">{d.client.name || "No client yet"}</span><span className="mt-3 flex justify-between text-[13px] text-fog"><span>{ago(d.updatedAt)}</span><span className="tabular-nums">{money(rows.get(d.id)!.calc.total, d.currency)}</span></span></li>)}
        {list.length < 4 && <li><Link href="/app/invoices/new" className="flex h-full min-h-[106px] items-center justify-center gap-2 rounded-[10px] border border-dashed border-slate text-silver transition-colors hover:border-steel hover:text-white"><Plus className="size-4" strokeWidth={1.5} />New invoice</Link></li>}"""+s[j:]
s=s.replace('import { DOC, docHref','import { copyDoc, DOC, docHref').replace('import { useStore }','import { actions, useStore }').replace('Clock, CreditCard,','Clock, Copy, CreditCard,').replace('Package, Presentation,','Package, Pencil, Plus, Presentation,').replace('ShoppingCart, Users,','ShoppingCart, Trash2, Users,').replace('Status, Tile }','Status, Tile, Toasts }')
a='      <SiteFooter />
    </div>
  );
}

export function PublicGallery'; assert a in s
s=s.replace(a,'      <SiteFooter /><Toasts />
    </div>
  );
}

export function PublicGallery')
open('src/components/landing.tsx','w',encoding='utf8',newline='
').write(s)
