"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { headers } from "next/headers";
import { createHash } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireSuperAdmin } from "@/lib/auth";
import { allowedTables, contentFields, type ContentTable, membershipSchema } from "@/lib/validators";

const nullableFields=new Set(["publication_date","pdf_url","external_url","problem","solution","image_url","github_url","demo_url","registration_url","responsibilities","interests","source_url","event_date","related_research_id"]);
function parseValue(key:string,value:FormDataEntryValue|null) {
 const raw=typeof value==="string"?value.trim():"";
 if (["featured","is_visible"].includes(key)) return raw==="true";
 if (["display_order"].includes(key)) {const n=raw===""?0:Number(raw);if(!Number.isInteger(n)||n<0||n>100000)throw new Error("display_order must be a non-negative whole number.");return n;}
 if (["authors","technologies","team_members"].includes(key)) return raw?raw.split("\n").map(x=>x.trim()).filter(Boolean):[];
 if (nullableFields.has(key)&&raw==="") return null;
 if(raw.length>20000)throw new Error(`${key} is too long.`);
 if (["image_url","pdf_url","resource_url"].includes(key)&&raw&&!/^https?:\/\//i.test(raw)){if(raw.startsWith("/")||raw.includes("..")||raw.includes("\\")||raw.length>500)throw new Error(`${key} must be a valid storage path or HTTP(S) URL.`);}
 if (["image_url","pdf_url","external_url","github_url","demo_url","registration_url","source_url","resource_url"].includes(key)&&raw&&/^https?:\/\//i.test(raw)){let u:URL;try{u=new URL(raw)}catch{throw new Error(`${key} must be a valid URL.`)}if(!["https:","http:"].includes(u.protocol))throw new Error(`${key} must use HTTPS or HTTP.`);}
 if (["external_url","github_url","demo_url","registration_url","source_url"].includes(key)&&raw&&!/^https?:\/\//i.test(raw))throw new Error(`${key} must be an HTTP(S) URL.`);
 return raw;
}
export async function saveContent(formData:FormData) {
 const table=String(formData.get("table")) as ContentTable;
 if (!allowedTables.includes(table)) throw new Error("Unsupported content type.");
 const admin=table==="website_settings"?await requireSuperAdmin():await requireAdmin();
 const requiredByTable:Record<ContentTable,string[]>={research:["title"],projects:["title"],events:["title","event_date"],team_members:["name","position"],announcements:["title"],resources:["title","resource_url"],gallery:["image_url"],research_questions:["question"],website_settings:["setting_key","setting_value"]};
 for(const field of requiredByTable[table]) if(!String(formData.get(field)||"").trim()) throw new Error(`${field} is required.`);
 const id=String(formData.get("id")||"");
 const payload:Record<string,unknown>={};
 for (const field of contentFields[table]) payload[field]=parseValue(field,formData.get(field));
 const clean=z.record(z.string(),z.unknown()).parse(payload);
 const result=id?await admin.supabase.from(table).update(clean).eq("id",id):await admin.supabase.from(table).insert(clean);
 if(result.error) throw new Error(result.error.message);
 await admin.supabase.from("activity_logs").insert({admin_id:admin.user.id,action:id?"update":"create",entity_type:table,entity_id:id||null});
 revalidatePath("/"); revalidatePath("/admin"); revalidatePath(`/admin/content/${table}`);
 redirect(`/admin/content/${table}?saved=1`);
}
export async function deleteContent(formData:FormData) {
 const table=String(formData.get("table")) as ContentTable; const id=String(formData.get("id"));
 if(!allowedTables.includes(table)||!id) throw new Error("Invalid delete request.");
 const admin=table==="website_settings"?await requireSuperAdmin():await requireAdmin();
 const {error}=await admin.supabase.from(table).delete().eq("id",id); if(error) throw new Error(error.message);
 await admin.supabase.from("activity_logs").insert({admin_id:admin.user.id,action:"delete",entity_type:table,entity_id:id});
 revalidatePath("/"); revalidatePath(`/admin/content/${table}`); redirect(`/admin/content/${table}?deleted=1`);
}
export async function reviewApplication(formData:FormData) {
 const admin=await requireAdmin(); const id=String(formData.get("id")); const status=String(formData.get("status"));
 if(!["Pending","Under Review","Approved","Rejected"].includes(status)) throw new Error("Invalid status.");
 const {error}=await admin.supabase.from("membership_applications").update({status,reviewed_at:new Date().toISOString()}).eq("id",id); if(error) throw new Error(error.message);
 await admin.supabase.from("activity_logs").insert({admin_id:admin.user.id,action:`application_${status.toLowerCase().replace(" ","_")}`,entity_type:"membership_applications",entity_id:id});
 revalidatePath("/admin/applications"); revalidatePath("/");
}
export async function updateSetting(formData:FormData) {
 const admin=await requireSuperAdmin(); const key=String(formData.get("setting_key")); const value=String(formData.get("setting_value"));
 if(!/^[a-z0-9_.-]{2,80}$/i.test(key)||value.length>2000) throw new Error("Invalid setting.");
 const {error}=await admin.supabase.from("website_settings").upsert({setting_key:key,setting_value:value},{onConflict:"setting_key"}); if(error) throw new Error(error.message);
 await admin.supabase.from("activity_logs").insert({admin_id:admin.user.id,action:"update_setting",entity_type:"website_settings",entity_id:key});
 revalidatePath("/"); revalidatePath("/admin/settings");
}
export async function inviteAdmin(formData:FormData) {
 const admin=await requireSuperAdmin();
 const email=z.string().email().parse(String(formData.get("email"))).toLowerCase();
 const full_name=z.string().min(2).max(100).parse(String(formData.get("full_name")));
 const role=z.enum(["content_editor","super_admin"]).parse(String(formData.get("role")));
 const service=createServiceClient();
 const {data,error}=await service.auth.admin.inviteUserByEmail(email,{data:{full_name}});
 if(error) throw new Error(error.message);
 if(data.user){const {error:profileError}=await service.from("profiles").upsert({id:data.user.id,email,full_name,role}); if(profileError) throw new Error(profileError.message);}
 await admin.supabase.from("activity_logs").insert({admin_id:admin.user.id,action:"invite_admin",entity_type:"profiles",entity_id:data.user?.id??null});
 revalidatePath("/admin/administrators");
}

export async function changeAdminRole(formData:FormData) {
 const admin=await requireSuperAdmin(); const id=String(formData.get("id")); const role=z.enum(["super_admin","content_editor"]).parse(String(formData.get("role")));
 if(!id||id===admin.user.id) throw new Error("You cannot change your own administrator role.");
 const {data:target}=await admin.supabase.from("profiles").select("role").eq("id",id).maybeSingle();
 if(!target) throw new Error("Administrator not found.");
 if(target.role==="super_admin"&&role!=="super_admin") {const {count}=await admin.supabase.from("profiles").select("id",{count:"exact",head:true}).eq("role","super_admin");if((count??0)<=1)throw new Error("At least one Super Admin must remain.");}
 const {error}=await admin.supabase.from("profiles").update({role}).eq("id",id);if(error)throw new Error(error.message);
 await admin.supabase.from("activity_logs").insert({admin_id:admin.user.id,action:"change_admin_role",entity_type:"profiles",entity_id:id});revalidatePath("/admin/administrators");
}
export async function removeAdmin(formData:FormData) {
 const admin=await requireSuperAdmin(); const id=String(formData.get("id"));
 if(!id||id===admin.user.id) throw new Error("You cannot remove your own administrator account.");
 const {data:target}=await admin.supabase.from("profiles").select("role").eq("id",id).maybeSingle();if(!target)throw new Error("Administrator not found.");
 if(target.role==="super_admin"){const {count}=await admin.supabase.from("profiles").select("id",{count:"exact",head:true}).eq("role","super_admin");if((count??0)<=1)throw new Error("At least one Super Admin must remain.");}
 const service=createServiceClient();const {error}=await service.auth.admin.deleteUser(id);if(error)throw new Error(error.message);
 await admin.supabase.from("activity_logs").insert({admin_id:admin.user.id,action:"remove_admin",entity_type:"profiles",entity_id:id});revalidatePath("/admin/administrators");
}

export async function submitMembership(formData:FormData) {
 const parsed=membershipSchema.safeParse({full_name:formData.get("full_name"),email:formData.get("email"),grade:formData.get("grade"),interests:formData.get("interests"),skills:formData.get("skills"),motivation:formData.get("motivation"),website:formData.get("website")});
 if(!parsed.success) redirect("/join?error=invalid");
 if(parsed.data.website) redirect("/join?sent=1");
 const service=createServiceClient();
 const headerStore=await headers();
 const ip=(headerStore.get("x-forwarded-for")||headerStore.get("x-real-ip")||"unknown").split(",")[0].trim();
 const rateKey=createHash("sha256").update(`${ip}:${parsed.data.email.toLowerCase()}`).digest("hex");
 const {data:rateAllowed,error:rateError}=await service.rpc("consume_membership_rate_limit",{p_key:rateKey});
 if(rateError) redirect("/join?error=failed");
 if(!rateAllowed) redirect("/join?error=rate");
 const {error}=await service.from("membership_applications").insert({full_name:parsed.data.full_name,email:parsed.data.email.toLowerCase(),grade:parsed.data.grade,interests:parsed.data.interests,skills:parsed.data.skills,motivation:parsed.data.motivation});
 if(error) redirect(`/join?error=${encodeURIComponent(error.code==="23505"?"duplicate":"failed")}`);
 redirect("/join?sent=1");
}
export async function updatePassword(formData:FormData) {
 const password=String(formData.get("password")); if(password.length<12) redirect("/admin/reset-password?error=weak");
 const supabase=await createClient(); const {error}=await supabase.auth.updateUser({password}); if(error) redirect("/admin/reset-password?error=failed"); redirect("/admin?password=updated");
}
