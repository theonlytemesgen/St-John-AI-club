import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export type AdminRole = "super_admin" | "content_editor";
export async function getAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("id,full_name,email,role").eq("id", user.id).maybeSingle();
  if (!profile || !["super_admin", "content_editor"].includes(profile.role)) return null;
  return { supabase, user, profile: profile as {id:string;full_name:string;email:string;role:AdminRole} };
}
export async function requireAdmin() { const admin = await getAdmin(); if (!admin) redirect("/admin/login"); return admin; }
export async function requireSuperAdmin() { const admin = await requireAdmin(); if (admin.profile.role !== "super_admin") redirect("/admin?error=forbidden"); return admin; }
