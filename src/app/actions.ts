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

const nullableFields=new Set(["publication_date","pdf_url","external_url","problem","solution","image_url","github_url","demo_url","registration_url","responsibilities","interests","source_url","event_date","achievement_date","certificate_url","related_research_id"]);
function parseValue(key:string,value:FormDataEntryValue|null) {
 const raw=typeof value==="string"?value.trim():"";
 if (["featured","is_visible"].includes(key)) return raw==="true";
 if (["display_order"].includes(key)) {const n=raw===""?0:Number(raw);if(!Number.isInteger(n)||n<0||n>100000)throw new Error("display_order must be a non-negative whole number.");return n;}
 if (["authors","technologies","team_members"].includes(key)) return raw?raw.split("\n").map(x=>x.trim()).filter(Boolean):[];
 if (nullableFields.has(key)&&raw==="") return null;
 if(raw.length>20000)throw new Error(`${key} is too long.`);
 const urlFields=["image_url","pdf_url","external_url","github_url","demo_url","registration_url","source_url","resource_url","certificate_url"];
 if(urlFields.includes(key)&&raw){
  if(/^https?:\/\//i.test(raw)){let u:URL;try{u=new URL(raw)}catch{throw new Error(`${key} must be a valid URL.`)}if(!["https:","http:"].includes(u.protocol)||!u.hostname)throw new Error(`${key} must use a valid HTTP(S) URL.`);}
  else if(["external_url","github_url","demo_url","registration_url","source_url"].includes(key)||!/^[A-Za-z0-9][A-Za-z0-9 _./-]*$/.test(raw)||raw.includes("..")||raw.includes("\\")||raw.length>500)throw new Error(`${key} must be a valid storage path or HTTP(S) URL.`);
 }
 return raw;
}
export async function saveContent(formData:FormData) {
 const table=String(formData.get("table")) as ContentTable;
 if (!allowedTables.includes(table)) throw new Error("Unsupported content type.");
 const admin=table==="website_settings"?await requireSuperAdmin():await requireAdmin();
 const requiredByTable:Record<ContentTable,string[]>={research:["title"],projects:["title"],events:["title","event_date"],team_members:["name","position"],announcements:["title"],resources:["title","resource_url"],gallery:["image_url"],research_questions:["question"],achievements:["title"],website_settings:["setting_key","setting_value"]};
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
 const admin=await requireAdmin();
 const id=String(formData.get("id")||"").trim();
 const status=String(formData.get("status")||"");
 if(!id) throw new Error("Missing application ID.");
 if(!["Pending","Under Review","Approved","Rejected"].includes(status)) throw new Error("Invalid status.");

 // Use the service role only after the administrator session has been verified.
 const service=createServiceClient();
 const {data:target,error:targetError}=await service
  .from("membership_applications")
  .select("id,email,status")
  .eq("id",id)
  .single();
 if(targetError||!target) throw new Error("Application not found. Refresh the page and try again.");

 // The database allows only one active application per email. If an admin
 // approves an older rejected application after a duplicate was resubmitted,
 // close the newer pending/reviewing duplicate first. Never silently replace
 // an already-approved application.
 if(status==="Approved") {
  const email=String(target.email).trim().toLowerCase();
  const {data:otherApproved,error:approvedLookupError}=await service
   .from("membership_applications")
   .select("id")
   .eq("email",email)
   .neq("id",id)
   .eq("status","Approved")
   .limit(1);
  if(approvedLookupError) throw new Error("Could not check for an existing approved application.");
  if(otherApproved?.length) redirect("/admin/applications?error=already-approved");

  const {data:duplicates,error:duplicateLookupError}=await service
   .from("membership_applications")
   .select("id")
   .eq("email",email)
   .neq("id",id)
   .in("status",["Pending","Under Review"]);
  if(duplicateLookupError) throw new Error("Could not check for duplicate applications.");
  if(duplicates?.length) {
   const {error:closeError}=await service
    .from("membership_applications")
    .update({status:"Rejected",reviewed_at:new Date().toISOString()})
    .in("id",duplicates.map(row=>row.id));
   if(closeError) throw new Error("Could not resolve the duplicate application. No approval was made.");
   await admin.supabase.from("activity_logs").insert({
    admin_id:admin.user.id,
    action:"application_duplicate_closed",
    entity_type:"membership_applications",
    entity_id:id
   });
  }
 }

 const {data:updated,error}=await service
  .from("membership_applications")
  .update({status,reviewed_at:new Date().toISOString()})
  .eq("id",id)
  .select("id,status")
  .single();
 if(error) throw new Error(`Could not update membership application: ${error.message}`);
 if(!updated || updated.status!==status) throw new Error("The application status was not saved. Please refresh and try again.");

 const {error:logError}=await admin.supabase.from("activity_logs").insert({
  admin_id:admin.user.id,
  action:`application_${status.toLowerCase().replace(" ","_")}`,
  entity_type:"membership_applications",
  entity_id:id
 });
 if(logError) console.error("Membership status saved, but activity logging failed:",logError.message);

 revalidatePath("/admin/applications");
 revalidatePath("/admin");
 revalidatePath("/");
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
 if(error){
  const message=error.message.toLowerCase();
  if(message.includes("rate limit")||message.includes("too many requests")) redirect("/admin/administrators?invite=rate_limit");
  if(message.includes("already")||message.includes("registered")||message.includes("exists")) redirect("/admin/administrators?invite=exists");
  redirect("/admin/administrators?invite=failed");
 }
 if(!data.user) redirect("/admin/administrators?invite=failed");
 const {error:profileError}=await service.from("profiles").upsert({id:data.user.id,email,full_name,role});
 if(profileError) redirect("/admin/administrators?invite=profile");
 await admin.supabase.from("activity_logs").insert({admin_id:admin.user.id,action:"invite_admin",entity_type:"profiles",entity_id:data.user.id});
 revalidatePath("/admin/administrators");
 redirect("/admin/administrators?invite=sent");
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
 const {data:applicationSetting,error:applicationSettingError}=await service.from("website_settings").select("setting_value").eq("setting_key","membership_applications_open").maybeSingle();
 if(applicationSettingError) redirect("/join?error=failed");
 if(applicationSetting?.setting_value==="false") redirect("/join?error=closed");
 const rateAllowed=await consumeSubmissionLimits(parsed.data.email,"membership");
 if(rateAllowed===null) redirect("/join?error=failed");
 if(!rateAllowed) redirect("/join?error=rate");
 const {error}=await service.from("membership_applications").insert({full_name:parsed.data.full_name,email:parsed.data.email.toLowerCase(),grade:parsed.data.grade,interests:parsed.data.interests,skills:parsed.data.skills,motivation:parsed.data.motivation});
 if(error) redirect(`/join?error=${encodeURIComponent(error.code==="23505"?"duplicate":"failed")}`);
 redirect("/join?sent=1");
}

const contactMessageSchema=z.object({
 full_name:z.string().trim().min(2).max(100),
 email:z.string().trim().email().max(254),
 subject:z.string().trim().min(2).max(160),
 message:z.string().trim().min(10).max(3000),
 website:z.string().max(0).optional()
});
export async function submitContactMessage(formData:FormData){
 const parsed=contactMessageSchema.safeParse({
  full_name:formData.get("full_name"),email:formData.get("email"),subject:formData.get("subject"),
  message:formData.get("message"),website:formData.get("website")
 });
 if(!parsed.success) redirect("/contact?contact=invalid");
 if(parsed.data.website) redirect("/contact?contact=sent");
 const service=createServiceClient();
 const allowed=await consumeSubmissionLimits(parsed.data.email,"contact-message");
 if(allowed===null) redirect("/contact?contact=failed");
 if(!allowed) redirect("/contact?contact=rate");
 const {error}=await service.from("contact_messages").insert({
  full_name:parsed.data.full_name,email:parsed.data.email.toLowerCase(),
  subject:parsed.data.subject,message:parsed.data.message
 });
 if(error) redirect("/contact?contact=failed");
 redirect("/contact?contact=sent");
}
export async function updateContactMessageStatus(formData:FormData){
 const admin=await requireAdmin();
 const id=String(formData.get("id")||"");
 const status=z.enum(["New","Read","Replied","Archived"]).parse(String(formData.get("status")));
 if(!id) throw new Error("Missing message ID.");
 const {error}=await admin.supabase.from("contact_messages").update({status}).eq("id",id);
 if(error) throw new Error(error.message);
 await admin.supabase.from("activity_logs").insert({admin_id:admin.user.id,action:`contact_message_${status.toLowerCase()}`,entity_type:"contact_messages",entity_id:id});
 revalidatePath("/admin/messages");revalidatePath("/admin");
}

export async function updatePassword(formData:FormData) {
 const password=String(formData.get("password")); if(password.length<12) redirect("/admin/reset-password?error=weak");
 const supabase=await createClient(); const {error}=await supabase.auth.updateUser({password}); if(error) redirect("/admin/reset-password?error=failed"); redirect("/admin?password=updated");
}


const httpUrl=z.string().trim().url().max(1000).refine(value=>{const protocol=new URL(value).protocol;return protocol==="https:"||protocol==="http:";},"Only HTTP(S) URLs are allowed.");
const projectSubmissionSchema=z.object({
 submitter_name:z.string().trim().min(2).max(100),
 email:z.string().trim().email().max(254),
 grade:z.string().trim().min(1).max(30),
 project_title:z.string().trim().min(2).max(160),
 team_name:z.string().trim().max(120).optional().default(""),
 problem:z.string().trim().min(20).max(3000),
 solution:z.string().trim().min(20).max(3000),
 demo_url:httpUrl.optional().or(z.literal("")),
 repository_url:httpUrl.optional().or(z.literal("")),
 ai_tools:z.string().trim().max(1000).optional().default(""),
 team_reflection:z.string().trim().min(20).max(2000),
 website:z.string().max(0).optional()
});
const adminAccessRequestSchema=z.object({
 full_name:z.string().trim().min(2).max(100),
 email:z.string().trim().email().max(254),
 reason:z.string().trim().min(10).max(1000),
 website:z.string().max(0).optional()
});
async function consumeSubmissionLimits(email:string,scope:string):Promise<boolean|null>{
 const headerStore=await headers();
 // Prefer the platform-provided client IP; if unavailable, use the final proxy hop.
 const forwarded=headerStore.get("x-forwarded-for");
 const ip=headerStore.get("x-real-ip")||forwarded?.split(",").at(-1)?.trim()||"unknown";
 const keys=[
  createHash("sha256").update(`${scope}:ip:${ip}`).digest("hex"),
  createHash("sha256").update(`${scope}:email:${email.toLowerCase()}`).digest("hex")
 ];
 const service=createServiceClient();
 for(const p_key of keys){
  const {data,error}=await service.rpc("consume_membership_rate_limit",{p_key});
  if(error)return null;
  if(!data)return false;
 }
 return true;
}
export async function submitProjectSubmission(formData:FormData){
 const returnPath=formData.get("return_to")==="/submit-work"?"/submit-work":"/submit-project";
 const parsed=projectSubmissionSchema.safeParse({
  submitter_name:formData.get("submitter_name"),email:formData.get("email"),grade:formData.get("grade"),
  project_title:formData.get("project_title"),team_name:formData.get("team_name"),problem:formData.get("problem"),
  solution:formData.get("solution"),demo_url:formData.get("demo_url"),repository_url:formData.get("repository_url"),
  ai_tools:formData.get("ai_tools"),team_reflection:formData.get("team_reflection"),website:formData.get("website")
 });
 if(!parsed.success) redirect(returnPath+"?project=invalid");
 if(parsed.data.website) redirect(returnPath+"?project=sent");
 const service=createServiceClient();
 const {data:setting,error:settingError}=await service.from("website_settings").select("setting_value").eq("setting_key","project_submissions_open").maybeSingle();
 if(settingError) redirect(returnPath+"?project=failed");
 if(setting?.setting_value==="false") redirect(returnPath+"?project=closed");
 const allowed=await consumeSubmissionLimits(parsed.data.email,"project-submission");
 if(allowed===null) redirect(returnPath+"?project=failed");
 if(!allowed) redirect(returnPath+"?project=rate");
 const {error}=await service.from("project_submissions").insert({
  submitter_name:parsed.data.submitter_name,email:parsed.data.email.toLowerCase(),grade:parsed.data.grade,
  project_title:parsed.data.project_title,team_name:parsed.data.team_name||null,problem:parsed.data.problem,
  solution:parsed.data.solution,demo_url:parsed.data.demo_url||null,repository_url:parsed.data.repository_url||null,
  ai_tools:parsed.data.ai_tools,team_reflection:parsed.data.team_reflection
 });
 if(error) redirect(returnPath+"?project=failed");
 redirect(returnPath+"?project=sent");
}
export async function requestAdminAccess(formData:FormData){
 const parsed=adminAccessRequestSchema.safeParse({
  full_name:formData.get("full_name"),email:formData.get("email"),reason:formData.get("reason"),website:formData.get("website")
 });
 if(!parsed.success) redirect("/admin/request-access?error=invalid");
 if(parsed.data.website) redirect("/admin/request-access?sent=1");
 const service=createServiceClient();
 const email=parsed.data.email.toLowerCase();
 const {data:existingProfile,error:profileError}=await service.from("profiles").select("id").eq("email",email).maybeSingle();
 if(profileError) redirect("/admin/request-access?error=failed");
 if(existingProfile) redirect("/admin/request-access?error=already");
 const allowed=await consumeSubmissionLimits(email,"admin-access-request");
 if(allowed===null) redirect("/admin/request-access?error=failed");
 if(!allowed) redirect("/admin/request-access?error=rate");
 const {error}=await service.from("admin_access_requests").insert({full_name:parsed.data.full_name,email,reason:parsed.data.reason});
 if(error) redirect(`/admin/request-access?error=${error.code==="23505"?"pending":"failed"}`);
 redirect("/admin/request-access?sent=1");
}
export async function reviewProjectSubmission(formData:FormData){
 const admin=await requireAdmin();
 const id=String(formData.get("id")||"").trim();
 const status=z.enum(["Submitted","Under Review","Accepted","Rejected"]).parse(String(formData.get("status")||""));
 if(!id) throw new Error("Missing submission ID.");

 // Verify the administrator session first, then use the service client so
 // row-level security cannot silently prevent the status update.
 const service=createServiceClient();
 const {data:submission,error:submissionError}=await service
  .from("project_submissions")
  .select("*")
  .eq("id",id)
  .single();
 if(submissionError||!submission) throw new Error("Project submission not found. Refresh and try again.");

 const {data:updated,error}=await service
  .from("project_submissions")
  .update({status,reviewed_at:new Date().toISOString()})
  .eq("id",id)
  .select("id,status")
  .single();
 if(error) throw new Error(`Could not save project status: ${error.message}`);
 if(!updated || updated.status!==status) throw new Error("The project status was not saved. Refresh and try again.");

 // Keep the public project listing synchronized with the latest review decision.
 // Rejected submissions are unpublished; accepting them again republishes the same row.
 let projectQuery=service.from("projects").select("id").eq("title",submission.project_title).limit(1);
 if(submission.repository_url) projectQuery=projectQuery.eq("github_url",submission.repository_url);
 const {data:matchingProject,error:projectLookupError}=await projectQuery.maybeSingle();
 if(projectLookupError) throw new Error(`Could not check the public project listing: ${projectLookupError.message}`);

 if(status==="Accepted") {
  const projectPayload={
   title:submission.project_title,
   description:[submission.problem,submission.solution].filter(Boolean).join("\n\n"),
   problem:submission.problem,
   solution:submission.solution,
   technologies:submission.ai_tools?[submission.ai_tools]:[],
   team_members:submission.team_name?[submission.team_name,submission.submitter_name]:[submission.submitter_name],
   category:"Student project",
   github_url:submission.repository_url||null,
   demo_url:submission.demo_url||null,
   status:"Proposed",
   featured:true,
   visibility:"public"
  };
  const publishResult=matchingProject
   ? await service.from("projects").update(projectPayload).eq("id",matchingProject.id)
   : await service.from("projects").insert(projectPayload);
  if(publishResult.error) throw new Error(`Status was accepted, but the project could not be published: ${publishResult.error.message}`);
 } else if(status==="Rejected" && matchingProject) {
  const {error:unpublishError}=await service.from("projects").update({visibility:"private",featured:false}).eq("id",matchingProject.id);
  if(unpublishError) throw new Error(`Submission was rejected, but its public project could not be hidden: ${unpublishError.message}`);
 }

 const {error:logError}=await admin.supabase.from("activity_logs").insert({
  admin_id:admin.user.id,
  action:`project_submission_${status.toLowerCase().replaceAll(" ","_")}`,
  entity_type:"project_submissions",
  entity_id:id
 });
 if(logError) console.error("Project status saved, but activity logging failed:",logError.message);

 revalidatePath("/admin/submissions");
 revalidatePath("/admin");
 revalidatePath("/projects");
 revalidatePath("/");
}
export async function reviewAdminAccessRequest(formData:FormData){
 const admin=await requireSuperAdmin();
 const id=String(formData.get("id")||"");
 const decision=z.enum(["Approved","Rejected"]).parse(String(formData.get("status")));
 if(!id) throw new Error("Missing access request ID.");
 const {data:request,error:requestError}=await admin.supabase.from("admin_access_requests").select("id,full_name,email,status").eq("id",id).maybeSingle();
 if(requestError||!request) throw new Error("Access request not found.");
 if(request.status!=="Pending") throw new Error("This access request has already been reviewed.");
 if(decision==="Approved"){
  const service=createServiceClient();
  const {data:existing}=await service.from("profiles").select("id").eq("email",request.email.toLowerCase()).maybeSingle();
  if(!existing){
   const {data:invitation,error:inviteError}=await service.auth.admin.inviteUserByEmail(request.email,{data:{full_name:request.full_name}});
   if(inviteError) throw new Error(`Invitation could not be sent: ${inviteError.message}`);
   if(!invitation.user) throw new Error("Supabase did not return an invited user.");
   const {error:profileInsertError}=await service.from("profiles").upsert({id:invitation.user.id,full_name:request.full_name,email:request.email.toLowerCase(),role:"content_editor"});
   if(profileInsertError) throw new Error(profileInsertError.message);
  }
 }
 const {error}=await admin.supabase.from("admin_access_requests").update({status:decision,reviewed_at:new Date().toISOString(),reviewed_by:admin.user.id}).eq("id",id);
 if(error) throw new Error(error.message);
 await admin.supabase.from("activity_logs").insert({admin_id:admin.user.id,action:`admin_access_request_${decision.toLowerCase()}`,entity_type:"admin_access_requests",entity_id:id});
 revalidatePath("/admin/access-requests");revalidatePath("/admin/administrators");revalidatePath("/admin");
}

const researchSubmissionSchema=z.object({
 submitter_name:z.string().trim().min(2).max(100),
 email:z.string().trim().email().max(254),
 grade:z.string().trim().min(1).max(30),
 paper_title:z.string().trim().min(3).max(200),
 coauthors:z.string().trim().max(500).optional().default(""),
 research_area:z.string().trim().min(2).max(100),
 abstract:z.string().trim().min(50).max(5000),
 methodology:z.string().trim().max(5000).optional().default(""),
 paper_url:httpUrl,
 dataset_url:httpUrl.optional().or(z.literal("")),
 website:z.string().max(0).optional()
});
export async function submitResearchSubmission(formData:FormData){
 const parsed=researchSubmissionSchema.safeParse({
  submitter_name:formData.get("submitter_name"),email:formData.get("email"),grade:formData.get("grade"),
  paper_title:formData.get("paper_title"),coauthors:formData.get("coauthors"),research_area:formData.get("research_area"),
  abstract:formData.get("abstract"),methodology:formData.get("methodology"),paper_url:formData.get("paper_url"),
  dataset_url:formData.get("dataset_url"),website:formData.get("website")
 });
 if(!parsed.success) redirect("/submit-work?research=invalid");
 if(parsed.data.website) redirect("/submit-work?research=sent");
 const service=createServiceClient();
 const {data:setting,error:settingError}=await service.from("website_settings").select("setting_value").eq("setting_key","research_submissions_open").maybeSingle();
 if(settingError) redirect("/submit-work?research=failed");
 if(setting?.setting_value==="false") redirect("/submit-work?research=closed");
 const allowed=await consumeSubmissionLimits(parsed.data.email,"research-submission");
 if(allowed===null) redirect("/submit-work?research=failed");
 if(!allowed) redirect("/submit-work?research=rate");
 const {error}=await service.from("research_submissions").insert({
  submitter_name:parsed.data.submitter_name,email:parsed.data.email.toLowerCase(),grade:parsed.data.grade,
  paper_title:parsed.data.paper_title,coauthors:parsed.data.coauthors,research_area:parsed.data.research_area,
  abstract:parsed.data.abstract,methodology:parsed.data.methodology,paper_url:parsed.data.paper_url,
  dataset_url:parsed.data.dataset_url||null
 });
 if(error) redirect("/submit-work?research=failed");
 redirect("/submit-work?research=sent");
}
export async function reviewResearchSubmission(formData:FormData){
 const admin=await requireAdmin();
 const id=String(formData.get("id")||"");
 const status=z.enum(["Submitted","Under Review","Accepted","Rejected"]).parse(String(formData.get("status")));
 if(!id) throw new Error("Missing research submission ID.");
 const {error}=await admin.supabase.from("research_submissions").update({status,reviewed_at:new Date().toISOString()}).eq("id",id);
 if(error) throw new Error(error.message);
 await admin.supabase.from("activity_logs").insert({admin_id:admin.user.id,action:`research_submission_${status.toLowerCase().replaceAll(" ","_")}`,entity_type:"research_submissions",entity_id:id});
 revalidatePath("/admin/research-submissions");revalidatePath("/admin");
}
