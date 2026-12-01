import { redirect } from "next/navigation";

/** People live in My system now, with the routines: this address opens that section. */
export default async function NetworkPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role } = await searchParams;
  redirect(role ? `/road?role=${encodeURIComponent(role)}#add` : "/road#people");
}
