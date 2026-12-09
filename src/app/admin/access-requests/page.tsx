import {requireSuperAdmin} from "@/lib/auth";
import {reviewAdminAccessRequest} from "@/app/actions";
export const dynamic="force-dynamic";
export default async function AccessRequests({searchParams}:{searchParams:Promise<{status?:string}>}){
 const p=await searchParams;const a=await requireSuperAdmin();
 let query=a.supabase.from("admin_access_requests").select("*").order("created_at",{ascending:false}).limit(200);
 if(p.status&&["Pending","Approved","Rejected"].includes(p.status))query=query.eq("status",p.status);
 const {data,error}=await query;
 return <><div className="eyebrow">Super Admin only / Organizer access</div><h1>Admin access requests</h1><p className="muted">Review requests before granting dashboard access. Approval sends a Supabase invitation and creates a Content Editor account; access is never automatic.</p>
 <form className="actionsSmall" method="get" style={{margin:"20px 0"}}><select name="status" defaultValue={p.status??""} style={{background:"#0a1220",border:"1px solid #ffffff22",padding:10,color:"white",borderRadius:8}}><option value="">All requests</option>{["Pending","Approved","Rejected"].map(s=><option key={s}>{s}</option>)}</select><button className="btn">Filter</button></form>
 {error&&<div className="notice danger">{error.message}</div>}
 <div className="grid">{(data??[]).map((x:any)=><article className="card" key={x.id}><span className="tag">{x.status}</span><h3>{x.full_name}</h3><p>{x.email}</p><p><b>Reason for request</b><br/>{x.reason}</p><p className="muted">Submitted {new Date(x.created_at).toLocaleString()}</p>{x.status==="Pending"&&<div className="actionsSmall"><form action={reviewAdminAccessRequest}><input type="hidden" name="id" value={x.id}/><input type="hidden" name="status" value="Approved"/><button className="btn">Approve & invite</button></form><form action={reviewAdminAccessRequest}><input type="hidden" name="id" value={x.id}/><input type="hidden" name="status" value="Rejected"/><button className="smallbtn dangerbtn">Reject</button></form></div>}</article>)}</div>
 {!data?.length&&<p className="muted">No access requests match this filter.</p>}</>;
}
