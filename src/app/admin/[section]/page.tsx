import { notFound, redirect } from "next/navigation";
import AdminWorkspace from "../admin-workspace";

export default async function AdminModulePage({ params, searchParams }: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { section } = await params;
  if (section === "analytics") redirect("/admin/");
  if (!["portfolio", "stories", "media", "inquiries", "settings", "security"].includes(section)) notFound();
  return <AdminWorkspace section={section} query={await searchParams}/>;
}
