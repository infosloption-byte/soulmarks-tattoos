import AdminWorkspace from "./admin-workspace";

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <AdminWorkspace query={await searchParams}/>;
}
