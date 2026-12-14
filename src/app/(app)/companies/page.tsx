import { redirect } from "next/navigation";

/** Legacy route — permanent redirect handled in next.config; keep as safety net. */
export default function CompaniesLegacyPage() {
  redirect("/configuracion");
}
