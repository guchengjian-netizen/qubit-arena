import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { CompetitionStatus } from "@prisma/client";

export async function POST(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const userId=await currentUserId();
  if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const {id}=await params;
  const member=await db.competitionMembership.findUnique({where:{competitionId_userId:{competitionId:id,userId}},select:{role:true}});
  if(!member||!["OWNER","ADMIN","OPERATOR"].includes(member.role))return NextResponse.json({error:{code:"FORBIDDEN",message:"无权开放报名"}},{status:403});
  const item=await db.competition.findUnique({where:{id},include:{stages:true}});
  if(!item)return NextResponse.json({error:{code:"NOT_FOUND",message:"赛事不存在"}},{status:404});
  if(item.status!==CompetitionStatus.PUBLISHED)return NextResponse.json({error:{code:"INVALID_STATE_TRANSITION",message:"请先发布赛事"}},{status:422});
  const stage=item.stages.find(s=>s.type==="registration");
  if(!stage)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"请配置报名阶段"}},{status:400});
  const now=new Date();
  if(stage.endsAt&&stage.endsAt<=now)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"报名截止时间已过"}},{status:400});
  const updated=await db.competition.updateMany({where:{id,status:CompetitionStatus.PUBLISHED},data:{status:CompetitionStatus.REGISTRATION_OPEN}});
  if(!updated.count)return NextResponse.json({error:{code:"CONFLICT",message:"赛事状态已变化"}},{status:409});
  return NextResponse.json({data:await db.competition.findUnique({where:{id}})});
}
