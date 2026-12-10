import PublicPage from "../site-page";
export default function Page({searchParams}:{searchParams:Promise<{contact?:string}>}) { return <PublicPage pageKey="achievements" searchParams={searchParams}/>; }
