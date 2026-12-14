import { SiteNav, FocusCards } from "./components";
import { getPublicContent } from "@/lib/content";
import { ArrowRight, ArrowUpRight, Atom, BookOpen, CalendarDays, Code2, Users } from "lucide-react";
export const dynamic="force-dynamic";

export default async function Home(){
 const d=await getPublicContent();
 const sections=[
  {href:"/about",title:"About the club",description:"Our mission, values, and the people who make this community.",icon:Atom},
  {href:"/projects",title:"Projects",description:"Student-built software, experiments, and practical prototypes.",icon:Code2},
  {href:"/research",title:"Research",description:"Questions, investigations, and work shared by our members.",icon:BookOpen},
  {href:"/events",title:"Events",description:"Workshops, conferences, club activities, and competitions.",icon:CalendarDays},
  {href:"/join",title:"Join us",description:"Bring your interests, ideas, and willingness to learn.",icon:Users}
 ];
 const featured=d.projects.slice(0,2);
 const latestNews=d.news.slice(0,3);
 const upcoming=d.events.filter((event:any)=>new Date(event.event_date)>=new Date()).slice(0,2);
 return <><SiteNav/><main>
  <section className="hero"><div className="container heroContent"><div className="home-hero-layout">
   <div className="home-hero-copy">
    <div className="eyebrow">ST. JOHN BAPTIST DE LA SALLE CATHOLIC SCHOOL · ADDIS ABABA</div>
    <h1><span className="gradient">Learning together.</span><br/>Making a difference.</h1>
    <p className="lead">The St. John AI Club is a student community for exploring artificial intelligence, science, and technology. We learn from one another, investigate real questions, and work on ideas that can be useful beyond the classroom.</p>
    <div className="actions"><a className="btn" href="/about">Discover the club <ArrowRight size={16}/></a><a className="btn secondary" href="/join">How to join <ArrowUpRight size={16}/></a></div>
    <p className="home-schoolline">A student-led community at St. John Baptist De La Salle Catholic School.</p>
   </div>
   <aside className="home-aside"><div className="eyebrow">HOW WE WORK</div><h2>Curiosity becomes progress when we share it.</h2><p>Our members learn, investigate, create, and share what they discover.</p>
    <ol className="home-steps"><li className="home-step"><strong>01</strong><span>Ask thoughtful questions</span></li><li className="home-step"><strong>02</strong><span>Learn and investigate</span></li><li className="home-step"><strong>03</strong><span>Build and test ideas</span></li><li className="home-step"><strong>04</strong><span>Share what we learn</span></li></ol>
   </aside>
  </div></div></section>
  <section className="section" id="explore"><div className="container">
   <div className="sectionhead"><div className="eyebrow">EXPLORE THE CLUB</div><h2>A place to learn, contribute, and grow.</h2><p>Find out what we do and explore the different ways students can take part.</p></div>
   <div className="home-links-grid">{sections.map(({href,title,description})=><article className="home-link-item" key={href}><h3>{title}</h3><p>{description}</p><a href={href}>Explore <ArrowUpRight size={13}/></a></article>)}</div>
  </div></section>
  <section className="section"><div className="container">
   <div className="sectionhead"><div className="eyebrow">OUR AREAS OF INTEREST</div><h2>Technology is broad. So is our curiosity.</h2><p>Members explore a range of subjects, from the foundations of computing to scientific research and emerging technologies.</p></div>
   <FocusCards/>
  </div></section>
  <section className="section"><div className="container">
   <div className="sectionhead"><div className="eyebrow">STUDENT WORK</div><h2>Ideas are worth exploring.</h2><p>See what our members are working on. Projects are presented with their current status and limitations.</p></div>
   <div className="home-featured">{featured.map((project:any)=><article className="home-featured-item" key={project.id}><span className="tag">{project.category??project.status??"Club project"}</span><h3>{project.title}</h3><p>{project.description}</p><a href="/projects">View project details <ArrowUpRight size={14}/></a></article>)}</div>
   <div className="actions"><a className="btn secondary" href="/projects">See all projects</a><a className="btn secondary" href="/submit-project">Submit a project</a></div>
  </div></section>
  {(latestNews.length>0||upcoming.length>0)&&<section className="section"><div className="container">
   <div className="sectionhead"><div className="eyebrow">AROUND THE CLUB</div><h2>News and activities</h2><p>Updates and opportunities from our student community.</p></div>
   {latestNews.length>0&&<div className="home-news-list">{latestNews.map((item:any)=><article className="home-news-item" key={item.id}><time>{item.publication_date?new Date(item.publication_date).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}):"Club update"}</time><div><h3>{item.title}</h3><p>{item.description??item.summary??""}</p></div></article>)}</div>}
   {upcoming.length>0&&<div style={{marginTop:30}}><h3 style={{fontSize:22,color:"#304637"}}>Coming up</h3><div className="home-news-list">{upcoming.map((event:any)=><article className="home-news-item" key={event.id}><time>{new Date(event.event_date).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}</time><div><h3>{event.title}</h3><p>{event.description??event.location??"Club activity"}</p></div></article>)}</div></div>}
   <div className="actions"><a className="btn secondary" href="/events">View events</a><a className="btn secondary" href="/news">More news</a></div>
  </div></section>}
  <section className="section"><div className="container"><div className="card" style={{padding:36}}><div className="eyebrow">TAKE PART</div><h2 style={{fontSize:32,color:"#2b4032"}}>Have an idea or a question?</h2><p className="muted">You do not need to know everything before you begin. Bring your curiosity and learn alongside other students.</p><div className="actions"><a className="btn" href="/join">Find out how to join <ArrowUpRight size={15}/></a><a className="btn secondary" href="/contact">Contact the club</a></div></div></div></section>
 </main><footer className="footer"><div className="container" style={{display:"flex",justifyContent:"space-between",gap:18,flexWrap:"wrap"}}><span>© {new Date().getFullYear()} AI Club · St. John Baptist De La Salle Catholic School</span><div className="pillnav"><a href="/team">Team</a><a href="/news">News</a><a href="/resources">Resources</a><a href="/achievements">Achievements</a><a href="/contact">Contact</a><a href="/submit-work">Submit Work</a><a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Use</a></div></div></footer></>;
}
