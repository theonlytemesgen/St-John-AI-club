import {getAdmin} from "@/lib/auth";
const quote=(value:unknown)=>{const text=String(value??"");const safe=/^[\\s\\u0000-\\u001f]*[=+@-]/.test(text)?"'"+text:text;return '"'+safe.replaceAll('"','""')+'"';};
export async function GET(request:Request){
 const admin=await getAdmin();
 if(!admin)return new Response("Unauthorized",{status:401});
 const type=new URL(request.url).searchParams.get("type");
 const superOnly=type==="access-requests";
 if(!["applications","submissions","access-requests"].includes(type||""))return new Response("Invalid export type",{status:400});
 if(superOnly&&admin.profile.role!=="super_admin")return new Response("Forbidden",{status:403});
 const table=type==="applications"?"membership_applications":type==="submissions"?"project_submissions":"admin_access_requests";
 const {data,error}=await admin.supabase.from(table).select("*").order("created_at",{ascending:false}).limit(5000);
 if(error)return new Response("Could not export records",{status:500});
 const rows=data??[];
 const columns=type==="applications"?["created_at","full_name","email","grade","interests","skills","motivation","status"]:type==="submissions"?["created_at","submitter_name","email","grade","project_title","team_name","problem","solution","demo_url","repository_url","ai_tools","team_reflection","status"]:["created_at","full_name","email","reason","status","reviewed_at"];
 const csv=[columns.map(quote).join(","),...rows.map((row:any)=>columns.map(key=>quote(row[key])).join(","))].join("\r\n");
 return new Response("\uFEFF"+csv,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":`attachment; filename="st-john-ai-club-${type}.csv"`,"Cache-Control":"no-store, max-age=0"}});
}
