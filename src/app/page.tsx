import { SiteNav, FocusCards } from "./components";
import { getPublicContent } from "@/lib/content";
import { ArrowRight, ArrowUpRight, Atom, BookOpen, CalendarDays, Code2, Users } from "lucide-react";
export const dynamic="force-dynamic";
export default async function Home(){
 const d=await getPublicContent();
 const sections=[
  {href:"/about",title:"About",description:"Our mission, values, and six areas of focus.",icon:Atom},
  {href:"/projects",title:"Projects",description:"Student-built software, experiments, and prototypes.",icon:Code2},
  {href:"/research",title:"Research",description:"Research questions, investigations, and publications.",icon:BookOpen},
  {href:"/events",title:"Events",description:"Workshops, conferences, activities, and competitions.",icon:CalendarDays},
  {href:"/join",title:"Join",description:"Become part of our student research community.",icon:Users}
 ];
 return <><SiteNav/><main>
 <section className="hero"><div className="container heroContent">
 <div className="eyebrow">STUDENT-LED RESEARCH & INNOVATION · ADDIS ABABA, ETHIOPIA</div>
 <h1><span className="gradient">Exploring Intelligence.</span><br/>Engineering Tomorrow.</h1>
 <p className="lead">A student-led community exploring artificial intelligence, advancing scientific knowledge, and building innovative technologies.</p>
 <p className="muted">St. John Baptist De La Salle Catholic School</p>
 <div className="actions"><a className="btn" href="/projects">Explore our projects <ArrowRight size={16}/></a><a className="btn secondary" href="/join">Join the club <ArrowUpRight size={16}/></a></div>
 <div style={{marginTop:54,display:"flex",gap:28,flexWrap:"wrap",fontSize:12}}><span>01 / QUESTION</span><span>02 / INVESTIGATE</span><span>03 / BUILD</span><span>04 / SHARE</span></div>
 </div></section>
 <section className="section" id="explore"><div className="container">
 <div className="sectionhead"><div className="eyebrow">EXPLORE THE CLUB</div><h2>Ideas become meaningful work.</h2><p>Learn about the club, explore our work, and find a way to contribute.</p></div>
 <div className="grid">{sections.map(({href,title,description,icon:Icon})=><article className="card" key={href}><div className="iconbox"><Icon/></div><h3>{title}</h3><p>{description}</p><a className="tag" href={href}>Explore {title.toLowerCase()} <ArrowUpRight size={13}/></a></article>)}</div>
 </div></section>
 <section className="section"><div className="container"><div className="sectionhead"><div className="eyebrow">OUR FOCUS</div><h2>Six fields. One curiosity.</h2><p>Our work connects foundational understanding with practical experimentation.</p></div><FocusCards/></div></section>
 <section className="section"><div className="container"><div className="card" style={{textAlign:"center",padding:40}}><div className="eyebrow">GET INVOLVED</div><h2>Have a question worth exploring?</h2><p className="muted">Join a community that learns, researches, and builds together.</p><div className="actions" style={{justifyContent:"center"}}><a className="btn" href="/join">Apply to join <ArrowUpRight size={15}/></a><a className="btn secondary" href="/submit-work">Submit your work</a></div></div></div></section>
 </main><footer className="footer"><div className="container" style={{display:"flex",justifyContent:"space-between",gap:18,flexWrap:"wrap"}}><span>© {new Date().getFullYear()} AI Club · Addis Ababa, Ethiopia</span><div className="pillnav"><a href="/team">Team</a><a href="/news">News</a><a href="/resources">Resources</a><a href="/achievements">Achievements</a><a href="/contact">Contact</a><a href="/submit-work">Submit Work</a><a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Use</a></div></div></footer></>;
}