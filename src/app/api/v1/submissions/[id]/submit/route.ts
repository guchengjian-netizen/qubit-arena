import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { SubmissionStatus, TeamMemberRole } from "@prisma/client";

export async function POST(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const userId=await currentUserId();if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const {id}=await params;
  const item=await db.submission.findUnique({where:{id},include:{stage:true,team:{include:{members:{where:{userId}}}}}});
  if(!item)return NextResponse.json({error:{code:"NOT_FOUND",message:"作品不存在"}},{status:404});
  const author=item.teamId?item.team?.members.some(m=>m.role===TeamMemberRole.CAPTAIN):item.participantUserId===userId;
  if(!author)return NextResponse.json({error:{code:"FORBIDDEN",message:"只有作品作者或队长可以提交"}},{status:403});
  if(item.status!==SubmissionStatus.DRAFT)return NextResponse.json({error:{code:"INVALID_STATE_TRANSITION",message:"该作品已提交"}},{status:422});
  const now=new Date();
  if(item.stage.startsAt&&now<item.stage.startsAt)return NextResponse.json({error:{code:"INVALID_STATE_TRANSITION",message:"提交阶段尚未开始"}},{status:422});
  if(item.stage.endsAt&&now>item.stage.endsAt)return NextResponse.json({error:{code:"INVALID_STATE_TRANSITION",message:"提交截止时间已过"}},{status:422});
  const result=await db.submission.updateMany({where:{id,status:SubmissionStatus.DRAFT},data:{status:SubmissionStatus.SUBMITTED,submittedAt:now}});
  if(!result.count)return NextResponse.json({error:{code:"CONFLICT",message:"作品状态已变化"}},{status:409});
  return NextResponse.json({data:await db.submission.findUnique({where:{id}})});
}
