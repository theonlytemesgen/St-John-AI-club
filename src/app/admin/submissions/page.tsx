import {requireAdmin} from "@/lib/auth";
import {reviewProjectSubmission} from "@/app/actions";
export const dynamic="force-dynamic";
export default async function Submissions({searchParams}:{searchParams:Promise<{q?:string;status?:string}>}){
 const p=await searchParams;const a=await requireAdmin();
 let query=a.supabase.from("project_submissions").select("*").order("created_at",{ascending:false}).limit(300);
 if(p.status&&["Submitted","Under Review","Accepted","Rejected"].includes(p.status))query=query.eq("status",p.status);
 if(p.q){const q=p.q.replaceAll(",","").replaceAll("%","");query=query.or(`project_title.ilike.%${q}%,submitter_name.ilike.%${q}%,email.ilike.%${q}%`);}
 const {data,error}=await query;
 return <><div className="eyebrow">Organizer portal / Project review</div><h1>Project submissions</h1><p className="muted">Review student projects, inspect demos and source links, and track decisions.</p>
 <div className="actionsSmall" style={{margin:"20px 0"}}><a className="btn secondary" href="/admin/export?type=submissions">Export CSV</a><a className="btn secondary" href="/admin">Dashboard overview</a></div>
 <form className="actionsSmall" method="get"><input name="q" placeholder="Search project, student or email" defaultValue={p.q??""} style={{background:"#0a1220",border:"1px solid #ffffff22",padding:10,color:"white",borderRadius:8}}/><select name="status" defaultValue={p.status??""} style={{background:"#0a1220",border:"1px solid #ffffff22",padding:10,color:"white",borderRadius:8}}><option value="">All statuses</option>{["Submitted","Under Review","Accepted","Rejected"].map(x=><option key={x}>{x}</option>)}</select><button className="btn">Filter</button></form>
 {error&&<div className="notice danger">{error.message}</div>}
 <div className="grid" style={{marginTop:20}}>{(data??[]).map((x:any)=><article className="card" key={x.id}><span className="tag">{x.status}</span><h3>{x.project_title}</h3><p><b>Submitter:</b> {x.submitter_name} · {x.grade}<br/>{x.email}{x.team_name?<> <br/><b>Team:</b> {x.team_name}</>:null}</p><p><b>Problem</b><br/>{x.problem}</p><p><b>Solution</b><br/>{x.solution}</p><p><b>AI tools</b><br/>{x.ai_tools||"Not specified"}</p><p><b>Team reflection</b><br/>{x.team_reflection}</p><p>{x.demo_url&&<a className="tag" href={x.demo_url} target="_blank" rel="noreferrer">Open demo ↗</a>} {x.repository_url&&<a className="tag" href={x.repository_url} target="_blank" rel="noreferrer">Source code ↗</a>}</p><p className="muted">Submitted {new Date(x.created_at).toLocaleString()}</p><form action={reviewProjectSubmission} className="actionsSmall"><input type="hidden" name="id" value={x.id}/><select name="status" defaultValue={x.status} style={{background:"#0a1220",border:"1px solid #ffffff22",padding:8,color:"white",borderRadius:7}}>{["Submitted","Under Review","Accepted","Rejected"].map(s=><option key={s}>{s}</option>)}</select><button className="smallbtn">Save status</button></form></article>)}</div>
 {!data?.length&&<p className="muted">No project submissions match this filter.</p>}</>;
}
