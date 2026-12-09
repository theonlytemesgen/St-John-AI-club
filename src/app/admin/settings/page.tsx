import {requireSuperAdmin} from "@/lib/auth";
import {updateSetting} from "@/app/actions";
export const dynamic="force-dynamic";
export default async function Settings(){
 const admin=await requireSuperAdmin();
 const {data,error}=await admin.supabase.from("website_settings").select("*").order("setting_key");
 const settings=data??[];
 const membershipOpen=settings.find(x=>x.setting_key==="membership_applications_open")?.setting_value!=="false";
 const submissionsOpen=settings.find(x=>x.setting_key==="project_submissions_open")?.setting_value!=="false";
 return <><div className="eyebrow">Super Admin only</div><h1>Website settings</h1><p className="muted">Control public participation forms and manage verified contact details, social URLs, and site configuration. Never store secrets here.</p>
 {error&&<div className="notice danger">{error.message}</div>}
 <div className="card" style={{margin:"22px 0"}}><h2>Participation controls</h2><p className="muted">Open or close public forms without changing code. Closing a form prevents new submissions; existing records remain available to administrators.</p>
  <div className="formgrid">
   <form action={updateSetting} className="field"><input type="hidden" name="setting_key" value="membership_applications_open"/><label>Membership applications</label><select name="setting_value" defaultValue={membershipOpen?"true":"false"}><option value="true">Open</option><option value="false">Closed</option></select><button className="btn">Save membership setting</button></form>
   <form action={updateSetting} className="field"><input type="hidden" name="setting_key" value="project_submissions_open"/><label>Project submissions</label><select name="setting_value" defaultValue={submissionsOpen?"true":"false"}><option value="true">Open</option><option value="false">Closed</option></select><button className="btn">Save project setting</button></form>
  </div>
 </div>
 <div className="card"><h2>Add or update setting</h2><form action={updateSetting}><div className="field"><label>Setting key (e.g. contact_email)</label><input name="setting_key" required pattern="[A-Za-z0-9_.-]{2,80}"/></div><div className="field"><label>Value</label><textarea name="setting_value" maxLength={2000} required/></div><button className="btn">Save setting</button></form></div>
 <h2 style={{marginTop:28}}>Current settings</h2><div className="tablewrap"><table className="adminTable"><thead><tr><th>Key</th><th>Value</th><th>Updated</th></tr></thead><tbody>{settings.map((x:any)=><tr key={x.id}><td>{x.setting_key}</td><td>{x.setting_value}</td><td>{new Date(x.updated_at).toLocaleString()}</td></tr>)}</tbody></table></div></>;
}
