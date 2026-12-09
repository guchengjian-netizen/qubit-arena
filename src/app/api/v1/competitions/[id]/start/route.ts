import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { CompetitionStatus } from "@prisma/client";

export async function POST(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const userId=await currentUserId();if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const {id}=await params;
  const member=await db.competitionMembership.findUnique({where:{competitionId_userId:{competitionId:id,userId}},select:{role:true}});
  if(!member||!["OWNER","ADMIN","OPERATOR"].includes(member.role))return NextResponse.json({error:{code:"FORBIDDEN",message:"无权开始赛事"}},{status:403});
  const item=await db.competition.findUnique({where:{id},include:{stages:{orderBy:{sortOrder:"asc"}}}});
  if(!item)return NextResponse.json({error:{code:"NOT_FOUND",message:"赛事不存在"}},{status:404});
  if(item.status!==CompetitionStatus.REGISTRATION_OPEN)return NextResponse.json({error:{code:"INVALID_STATE_TRANSITION",message:"需先开放报名"}},{status:422});
  const now=new Date();
  const firstCompetitionStage=item.stages.find(s=>s.type!=="registration");
  if(!firstCompetitionStage)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"请先配置比赛阶段"}},{status:400});
  if(firstCompetitionStage.startsAt&&firstCompetitionStage.startsAt>now)return NextResponse.json({error:{code:"INVALID_STATE_TRANSITION",message:"比赛阶段尚未开始"}},{status:422});
  const changed=await db.competition.updateMany({where:{id,status:CompetitionStatus.REGISTRATION_OPEN},data:{status:CompetitionStatus.IN_PROGRESS}});
  if(!changed.count)return NextResponse.json({error:{code:"CONFLICT",message:"赛事状态已变化"}},{status:409});
  return NextResponse.json({data:await db.competition.findUnique({where:{id}})});
}
