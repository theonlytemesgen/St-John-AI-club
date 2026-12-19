import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";
export const publicTables = ["research","projects","events","team_members","announcements","resources","gallery","research_questions","achievements"] as const;
export async function getPublicContent() {
 const supabase = await createClient();
 const service = createServiceClient();
 const [research,projects,events,team,news,resources,gallery,questions,achievements,settings,members] = await Promise.all([
  supabase.from("research").select("*").eq("visibility","public").eq("status","Published").order("publication_date",{ascending:false}),
  supabase.from("projects").select("*").eq("visibility","public").neq("status","Archived").order("featured",{ascending:false}).order("created_at",{ascending:false}),
  supabase.from("events").select("*").eq("visibility","public").not("status","in","(Cancelled,Archived)").order("event_date",{ascending:true}),
  supabase.from("team_members").select("*").eq("is_visible",true).order("display_order"),
  supabase.from("announcements").select("*").eq("status","Published").order("publication_date",{ascending:false}),
  supabase.from("resources").select("*").eq("visibility","public").order("created_at",{ascending:false}),
  supabase.from("gallery").select("*").eq("visibility","public").order("event_date",{ascending:false}),
  supabase.from("research_questions").select("*").eq("visibility","public").order("created_at",{ascending:false}),
  supabase.from("achievements").select("*").eq("visibility","public").order("achievement_date",{ascending:false}),
  supabase.from("website_settings").select("setting_key,setting_value"),
  service.from("membership_applications").select("id",{count:"exact",head:true}).eq("status","Approved")
 ]);
 const results=[research,projects,events,team,news,resources,gallery,questions,achievements,settings,members];
 const failed=results.find((r:any)=>r.error);
 if(failed?.error) throw new Error(failed.error.message);
 const settingMap = Object.fromEntries((settings.data ?? []).map((x:any)=>[x.setting_key,x.setting_value]));
 async function signed(bucket:string,value:string|null){if(!value)return null;if(/^https?:\/\//i.test(value))return value;const {data,error}=await service.storage.from(bucket).createSignedUrl(value,3600);return error?null:data.signedUrl;}
 const [publicResearch,publicProjects,publicEvents,publicTeam,publicNews,publicGallery]=await Promise.all([
  Promise.all((research.data??[]).map(async (x:any)=>({...x,pdf_url:await signed("research-papers",x.pdf_url)}))),
  Promise.all((projects.data??[]).map(async (x:any)=>({...x,image_url:await signed("project-images",x.image_url)}))),
  Promise.all((events.data??[]).map(async (x:any)=>({...x,image_url:await signed("event-images",x.image_url)}))),
  Promise.all((team.data??[]).map(async (x:any)=>({...x,image_url:await signed("team-images",x.image_url)}))),
  Promise.all((news.data??[]).map(async (x:any)=>({...x,image_url:await signed("gallery-images",x.image_url)}))),
  Promise.all((gallery.data??[]).map(async (x:any)=>({...x,image_url:await signed("gallery-images",x.image_url)})))
 ]);
 const publicResources=await Promise.all((resources.data??[]).map(async (x:any)=>({...x,resource_url:await signed("research-papers",x.resource_url)})));
 const publicAchievements=await Promise.all((achievements.data??[]).map(async (x:any)=>({...x,image_url:await signed("gallery-images",x.image_url),certificate_url:await signed("research-papers",x.certificate_url)})));
 return {research:publicResearch,projects:publicProjects,events:publicEvents,team:publicTeam,news:publicNews,resources:publicResources,gallery:publicGallery,questions:questions.data??[],achievements:publicAchievements,settings:settingMap,memberCount:members.count??0};
}
