import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(request:Request) {
  const userId=await currentUserId();
  if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const competitionId=new URL(request.url).searchParams.get("competitionId");
  if(!competitionId)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"缺少赛事编号"}},{status:400});
  const memberships=await db.teamMember.findMany({
    where:{userId,competitionId,team:{status:"ACTIVE"}},
    select:{team:{select:{id:true,name:true}}},
  });
  return NextResponse.json({data:memberships.map(x=>x.team)});
}
