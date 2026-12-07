"use client";
import { useEffect } from "react";
import { Btn, LinkBtn } from "@/components/ui";

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => console.error(error), [error]);
  return <main className="grid min-h-[70dvh] place-items-center px-6 text-center"><div><h1 className="font-display text-[32px] text-white">This page stopped working</h1><p className="mx-auto mt-2 max-w-md text-silver">Your data is safe. Reload to carry on. If it keeps happening, download a backup from Settings first.</p><div className="mt-6 flex justify-center gap-3"><Btn onClick={() => location.reload()}>Reload</Btn><LinkBtn v="line" href="/app/settings?tab=backups">Open backups</LinkBtn></div></div></main>;
}
