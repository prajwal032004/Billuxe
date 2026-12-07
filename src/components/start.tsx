"use client";
import { Loader2, Share, SquarePlus, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { saveBackup } from "@/lib/backup";
import { cx } from "@/lib/format";
import { allowed, answer, bytes, keepStorage, offline, type Kept } from "@/lib/keep";
import { useStore } from "@/lib/store";
import { Mark } from "./shell";
import { Btn } from "./ui";

interface InstallEvent extends Event { prompt: () => Promise<{ outcome: "accepted" | "dismissed" }> }
declare global { interface Window { __install?: InstallEvent | null } }
const NO = "bc-install-no", MONTH = 30 * 864e5;
const Card = ({ label, children, lift }: { label: string; children: ReactNode; lift: boolean }) => <aside role="dialog" aria-label={label} className={cx("sheet-in fixed inset-x-3 z-[70] overflow-hidden rounded-[10px] border border-slate bg-onyx p-5 text-silver before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-[linear-gradient(90deg,transparent,#e9dcb8,transparent)] sm:inset-x-auto sm:left-6 sm:w-[392px] sm:p-6", lift ? "bottom-[calc(76px+env(safe-area-inset-bottom))] md:bottom-6 md:left-[92px] lg:left-[272px]" : "bottom-[calc(12px+env(safe-area-inset-bottom))] sm:bottom-6")}><div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(50%_100%_at_50%_0,rgba(205,179,119,.13),transparent)]" /><div className="relative">{children}</div></aside>;
const H = ({ children }: { children: ReactNode }) => <h2 className="font-display text-[25px] leading-[1.15] text-white">{children}</h2>;

export const keptText = (k: Kept) => k.state === "kept" ? "Your browser won't clear your work to free up space. Clearing site data yourself still deletes it."
  : k.state === "soft" ? "Your work is being saved, but this browser hasn't promised to keep it when space runs low. Most do once you install the app or visit more often, and we'll ask again then."
  : "This browser is blocking storage, so nothing will be saved. Private windows often do this. Open Billuxe in a normal window.";

/** The first-visit question about saving, then (on phones) the offer to install. One at a time, and never over a dialog. */
export function Start() {
  const path = usePathname(), lift = path.startsWith("/app"), docs = useStore((s) => s.data.docs.length), [ask, setAsk] = useState(false), [busy, setBusy] = useState(false), [kept, setKept] = useState<Kept | null>(null), [install, setInstall] = useState<"" | "button" | "ios" | "menu">(""), [clear, setClear] = useState(true);
  useEffect(() => {
    const a = allowed();
    if (a === "yes") { void offline(); void navigator.storage?.persist?.().catch(() => {}); return; }
    if (!a) { const t = setTimeout(() => setAsk(true), 1200); return () => clearTimeout(t); }
  }, []);
  // Steps aside while any dialog is open.
  useEffect(() => { const look = () => setClear(!document.querySelector("dialog[open]")), t = setInterval(look, 400); look(); return () => clearInterval(t); }, []);
  useEffect(() => {
    let no = 0;
    try { no = +(localStorage.getItem(NO) ?? 0); } catch { /* ask */ }
    const phone = matchMedia("(max-width: 900px) and (pointer: coarse)").matches, inside = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
    if (!phone || inside || Date.now() - no < MONTH) return;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const t = setTimeout(() => setInstall(window.__install ? "button" : ios ? "ios" : "menu"), 10_000), late = () => setInstall((s) => (s ? "button" : s)), done = () => setInstall("");
    addEventListener("installready", late); addEventListener("appinstalled", done);
    return () => { clearTimeout(t); removeEventListener("installready", late); removeEventListener("appinstalled", done); };
  }, []);
  const notNow = () => { setInstall(""); try { localStorage.setItem(NO, String(Date.now())); } catch { /* asks again */ } };
  if (!clear) return null;
  if (ask) return (
    <Card label="Save your work on this device" lift={lift}>
      {kept ? (
        <div role="status"><H>{kept.state === "kept" ? <>Your work is <em>protected</em></> : kept.state === "soft" ? <>Saving is <em>on</em></> : <>Storage is <em>blocked</em></>}</H><p className="mt-2.5 text-sm">{keptText(kept)}</p>{kept.room > 0 && kept.state !== "blocked" && <p className="mt-3 border-t border-edge pt-3 text-[13px] tabular-nums text-fog">Using {bytes(kept.used)} of {bytes(kept.room)} available</p>}
          <div className="mt-5 flex gap-2"><Btn v="primary" onClick={() => setAsk(false)}>Done</Btn>{docs > 0 && <Btn v="quiet" onClick={saveBackup}>Download a backup</Btn>}</div></div>
      ) : (
        <><H>Keep your work <em>on this device</em></H><p className="mt-2.5 text-sm">Billuxe has no server, so your documents live in this browser. Allow storage and the browser is asked to protect them, with the app kept ready for offline.</p><p className="mt-2 text-[13px] text-fog">Clear your cache and your work goes with it.</p>
          <div className="mt-5 flex gap-2"><Btn v="primary" icon={busy ? Loader2 : undefined} disabled={busy} onClick={async () => { setBusy(true); try { setKept(await keepStorage()); } finally { setBusy(false); } }}>Allow storage</Btn><Btn v="quiet" onClick={() => { answer("later"); setAsk(false); }}>Not now</Btn></div></>
      )}
    </Card>
  );
  if (!install) return null;
  return (
    <Card label="Install Billuxe" lift={lift}>
      <div className="flex items-center gap-3.5"><Mark className="size-12 shrink-0" /><div className="min-w-0 flex-1"><H>Get the <em>app</em></H><p className="mt-1 text-[13px]">Billuxe on your home screen, full size</p></div><Btn sm v="quiet" icon={X} label="Not now" className="-mr-2 -mt-6" onClick={notNow} /></div>
      {install === "button" ? <Btn v="primary" className="mt-4 w-full" onClick={async () => { const e = window.__install; window.__install = null; if (!e) return setInstall("menu"); const { outcome } = await e.prompt(); if (outcome === "accepted") setInstall(""); else notNow(); }}>Install</Btn>
        : install === "ios" ? <ol className="mt-4 space-y-2 border-t border-edge pt-4 text-[13px] text-bone"><li className="flex items-center gap-2.5"><Share className="size-4 text-fog" strokeWidth={1.5} />Tap Share in your browser&apos;s toolbar</li><li className="flex items-center gap-2.5"><SquarePlus className="size-4 text-fog" strokeWidth={1.5} />Choose Add to Home Screen</li></ol>
        : <p className="mt-4 border-t border-edge pt-4 text-[13px] text-bone">Open your browser&apos;s menu and choose Install app or Add to Home screen.</p>}
    </Card>
  );
}
