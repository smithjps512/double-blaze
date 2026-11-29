import type { Metadata } from "next";
import { access } from "@/lib/auth";
import { BellScreen } from "@/components/BellScreen";
import { DemoBanner } from "@/components/DemoBanner";
import { NotSetUp } from "@/components/NotSetUp";

export const metadata: Metadata = { title: "Bell" };
export const dynamic = "force-dynamic";

/** The monitor in the serving area, facing staff. */
export default async function BellPage() {
  const a = await access(["bell"]);
  if (!a.ok) return <NotSetUp screen="bell monitor" />;
  return (
    <>
      <DemoBanner />
      <BellScreen />
    </>
  );
}
