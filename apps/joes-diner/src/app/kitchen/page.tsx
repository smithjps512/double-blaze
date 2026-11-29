import type { Metadata } from "next";
import { access } from "@/lib/auth";
import { DemoBanner } from "@/components/DemoBanner";
import { KitchenScreen } from "@/components/KitchenScreen";
import { NotSetUp } from "@/components/NotSetUp";

export const metadata: Metadata = { title: "Kitchen" };
export const dynamic = "force-dynamic";

/** The tablet at the pass. */
export default async function KitchenPage() {
  const a = await access(["kitchen"]);
  if (!a.ok) return <NotSetUp screen="kitchen" />;
  return (
    <>
      <DemoBanner />
      <KitchenScreen />
    </>
  );
}
