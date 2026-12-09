import { submitProjectSubmission } from "@/app/actions";
import { createServiceClient } from "@/lib/supabase/admin";

export const dynamic="force-dynamic";
export default async function SubmitProject({searchParams}:{searchParams:Promise<{sent?:string;error?:string}>}){
 const p=await searchParams;
 const service=createServiceClient();
 const {data:setting,error:settingError}=await service.from("website_settings").select("setting_value").eq("setting_key","project_submissions_open").maybeSingle();
 const isOpen=!settingError&&setting?.setting_value!=="false";
 return <main className="container" style={{padding:"70px 0",maxWidth:820}}>
  <a href="/#projects" className="tag">← Back to projects</a>
  <div className="sectionhead" style={{marginTop:30}}><div className="eyebrow">St. John AI Club / Project portal</div><h2>Submit a project</h2><p>Share a project your team has built. Include the problem, your solution, a working demo or source-code link, and an honest reflection on how AI contributed.</p></div>
  {p.sent&&<div className="notice">Your project has been submitted. Thank you for sharing your work.</div>}
  {p.error&&<div className="notice danger">{p.error==="invalid"?"Please check the required fields and try again.":p.error==="closed"?"Project submissions are currently closed.":p.error==="rate"?"Too many attempts. Please try again later.":"We could not submit your project. Please try again later."}</div>}
  {!isOpen?<div className="card"><h3>Submissions are closed</h3><p className="muted">The club will announce when the project submission window opens.</p></div>:<form action={submitProjectSubmission} className="card">
   <div className="formgrid">
    <div className="field"><label>Your full name *</label><input name="submitter_name" required minLength={2} maxLength={100}/></div>
    <div className="field"><label>Email address *</label><input name="email" type="email" required maxLength={254}/></div>
    <div className="field"><label>Grade *</label><input name="grade" required maxLength={30} placeholder="e.g. Grade 11"/></div>
    <div className="field"><label>Project title *</label><input name="project_title" required minLength={2} maxLength={160}/></div>
    <div className="field wide"><label>Team name (if applicable)</label><input name="team_name" maxLength={120}/></div>
    <div className="field wide"><label>What problem are you addressing? *</label><textarea name="problem" required minLength={20} maxLength={3000}/></div>
    <div className="field wide"><label>Describe your solution and how it works *</label><textarea name="solution" required minLength={20} maxLength={3000}/></div>
    <div className="field"><label>Working demo URL</label><input name="demo_url" type="url" placeholder="https://..."/></div>
    <div className="field"><label>Source code / GitHub URL</label><input name="repository_url" type="url" placeholder="https://github.com/..."/></div>
    <div className="field wide"><label>AI tools used</label><textarea name="ai_tools" maxLength={1000} placeholder="List tools and briefly explain how you used them."/></div>
    <div className="field wide"><label>Team reflection *</label><textarea name="team_reflection" required minLength={20} maxLength={2000} placeholder="What did you build yourselves, what did you learn, and what would you improve?"/></div>
    <div style={{position:"absolute",left:"-10000px"}} aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
   </div>
   <p className="muted" style={{fontSize:12}}>Submit only work you are authorized to share. Do not include private personal information. Club administrators can view submissions for review.</p>
   <button className="btn" type="submit">Submit project</button>
  </form>}
 </main>;
}
