import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";
export const publicTables = ["research","projects","events","team_members","announcements","resources","gallery","research_questions","achievements"] as const;
export async function getPublicContent() {
 const supabase = await createClient();
 const service = createServiceClient();
 const [research,projects,events,team,news,resources,gallery,questions,achievements,settings,members] = await Promise.all([
  supabase.from("research").select("*").eq("visibility","public").eq("status","Published").order("publication_date",{ascending:false}),
  supabase.from("projects").select("*").eq("visibility","public").neq("status","Archived").order("created_at",{ascending:false}),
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
 const fraudX={id:"fraudx-club-featured",title:"FraudX — Multilingual Telecom Fraud Analysis",category:"AI & Cybersecurity",status:"In Progress",visibility:"public",featured:true,created_at:"2026-12-12T00:00:00.000Z",description:"A student-built prototype for examining suspicious SMS messages and call transcripts in English, Amharic, Afaan Oromo, and Tigrinya. FraudX explains the warning signals behind its rule-based risk score.",problem:"Telecom-related phishing and impersonation scams can pressure people into sharing account credentials, one-time codes, or payment information.",solution:"An explainable multilingual analysis interface that highlights suspicious language patterns, shows matched signals, and recommends cautious next steps. Scores are heuristic indicators, not calibrated probabilities.",technologies:["Next.js","JavaScript","Supabase","Rule-based text analysis"],team_members:"St. John AI Club project team",creator:"Temesgen Nunu",creator_role:"President, St. John AI Club",contact_email:"theonlytemesgen@gmail.com",github_url:"https://github.com/theonlytemesgen/Real-Time-AI-Telecom-Fraud-Interceptor",demo_url:"https://fraudx-pi.vercel.app"};
 const featuredProjects=[fraudX,...publicProjects.filter((x:any)=>x.id!=="fraudx-club-featured"&&x.title!=="FraudX — Multilingual Telecom Fraud Analysis")];
 return {research:publicResearch,projects:featuredProjects,events:publicEvents,team:publicTeam,news:publicNews,resources:publicResources,gallery:publicGallery,questions:questions.data??[],achievements:publicAchievements,settings:settingMap,memberCount:members.count??0};
}
