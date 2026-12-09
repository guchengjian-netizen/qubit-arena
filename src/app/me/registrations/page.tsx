import Link from "next/link";
import { currentUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";

export const dynamic="force-dynamic";
export default async function MyRegistrationsPage(){
  const userId=await currentUserId();if(!userId)redirect("/auth");
  const [individual,memberships]=await Promise.all([
    db.registration.findMany({where:{userId},orderBy:{createdAt:"desc"},include:{competition:{select:{title:true,slug:true}},team:{select:{name:true}}}}),
    db.teamMember.findMany({where:{userId},select:{teamId:true}}),
  ]);
  const teamIds=memberships.map(x=>x.teamId);
  const teamEntries=teamIds.length?await db.registration.findMany({where:{teamId:{in:teamIds}},orderBy:{createdAt:"desc"},include:{competition:{select:{title:true,slug:true}},team:{select:{name:true}}}}):[];
  const entries=[...individual,...teamEntries].filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i).sort((a,b)=>b.createdAt.getTime()-a.createdAt.getTime());
  return <main style={{maxWidth:900,margin:"0 auto",padding:32}}><Link href="/">← Qubit Arena</Link><h1>我的参赛</h1>
    {entries.length?entries.map(x=><article key={x.id} style={{background:"white",padding:20,border:"1px solid #e5eaf2",borderRadius:16,marginTop:14}}>
      <h2>{x.competition.title}</h2><p>报名状态：{x.status==="APPROVED"?"已确认":x.status==="SUBMITTED"?"审核中":x.status==="REJECTED"?"未通过":"已撤回"}{x.team?" · 队伍："+x.team.name:" · 个人参赛"}</p><Link href={"/competitions/"+x.competition.slug}>查看比赛 →</Link>
    </article>):<p>你还没有报名比赛。<Link href="/competitions">去发现比赛 →</Link></p>}
  </main>;
}
