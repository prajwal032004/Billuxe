import { LinkBtn } from "@/components/ui";

export default function NotFound() {
  return <main className="relative grid min-h-dvh place-items-center overflow-hidden px-6 text-center"><div className="relative"><p className="eyebrow mb-6">404</p><h1 className="font-display text-[44px] leading-tight text-white">No page at this address</h1><div className="mt-8 flex flex-wrap justify-center gap-3"><LinkBtn href="/app/dashboard">Open the studio</LinkBtn><LinkBtn v="line" href="/">Home</LinkBtn></div></div></main>;
}
