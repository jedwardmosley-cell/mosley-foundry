import { redirect } from "next/navigation";

/** The FORGE opening now sits on Who I am, above the five letters. */
export default function ForgeIntro() {
  redirect("/identity#forge");
}
