import { notFound, redirect } from "next/navigation";
import AdminWorkspace from "../admin-workspace";
export default async function AdminModulePage({params}:{params:Promise<{section:string}>}){
const {section}=await params;
if(section==="analytics") redirect("/admin/");
if(!["portfolio","media","inquiries","settings","security"].includes(section)) notFound();
return <AdminWorkspace section={section}/>;
}
