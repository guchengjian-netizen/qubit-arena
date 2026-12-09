import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const userId=await currentUserId();
  if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const [individual,teamMembers]=await Promise.all([
    db.registration.findMany({where:{userId},orderBy:{createdAt:"desc"},include:{competition:{select:{id:true,title:true,slug:true}},team:{select:{id:true,name:true}}}}),
    db.teamMember.findMany({where:{userId},select:{teamId:true}}),
  ]);
  const teamIds=teamMembers.map(m=>m.teamId);
  const teamRegistrations=teamIds.length?await db.registration.findMany({where:{teamId:{in:teamIds}},orderBy:{createdAt:"desc"},include:{competition:{select:{id:true,title:true,slug:true}},team:{select:{id:true,name:true}}}}):[];
  const data=[...individual,...teamRegistrations].filter((item,index,all)=>all.findIndex(x=>x.id===item.id)===index).sort((a,b)=>b.createdAt.getTime()-a.createdAt.getTime());
  return NextResponse.json({data});
}
