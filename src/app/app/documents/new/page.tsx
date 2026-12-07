import type { Metadata } from "next";
import { NewDocRoute } from "@/components/workspace";

export const metadata: Metadata = { title: "New document" };
export default function Page() { return <NewDocRoute fallback="credit_note" allowed={["credit_note", "receipt"]} />; }
