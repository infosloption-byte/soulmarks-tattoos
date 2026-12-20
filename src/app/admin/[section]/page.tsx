import { notFound } from "next/navigation";
import AdminWorkspace from "../admin-workspace";
export default async function AdminModulePage({params}:{params:Promise<{section:string}>}){
const {section}=await params;
if(!["analytics","portfolio","media","inquiries","settings","security"].includes(section)) notFound();
return <AdminWorkspace section={section}/>;
}
