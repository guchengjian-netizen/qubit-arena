import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { RegistrationStatus, SubmissionStatus, TeamMemberRole } from "@prisma/client";

const schema=z.object({title:z.string().trim().min(3).max(160),summary:z.string().max(1000).optional().default(""),content:z.string().max(50000).optional().default(""),teamId:z.string().optional()});
export async function POST(request:Request,{params}:{params:Promise<{stageId:string}>}) {
  const userId=await currentUserId();if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const {stageId}=await params;const parsed=schema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"请检查作品标题和内容"}},{status:400});
  const stage=await db.competitionStage.findUnique({where:{id:stageId},include:{competition:true}});
  if(!stage)return NextResponse.json({error:{code:"NOT_FOUND",message:"赛事阶段不存在"}},{status:404});
  if(stage.competition.status!=="IN_PROGRESS")return NextResponse.json({error:{code:"INVALID_STATE_TRANSITION",message:"赛事当前未进入作品提交阶段"}},{status:422});
  const now=new Date();if((stage.startsAt&&now<stage.startsAt)||(stage.endsAt&&now>stage.endsAt))return NextResponse.json({error:{code:"INVALID_STATE_TRANSITION",message:"当前不在作品提交时间内"}},{status:422});
  let teamId:string|null=null;let participantUserId:string|null=userId;
  if(parsed.data.teamId){
    const team=await db.team.findUnique({where:{id:parsed.data.teamId},include:{members:{where:{userId}}}});
    if(!team||team.competitionId!==stage.competitionId||!team.members.some(x=>x.role===TeamMemberRole.CAPTAIN))return NextResponse.json({error:{code:"FORBIDDEN",message:"只有本赛事队长可以提交团队作品"}},{status:403});
    const registered=await db.registration.findFirst({where:{competitionId:stage.competitionId,teamId:team.id,status:RegistrationStatus.APPROVED}});
    if(!registered)return NextResponse.json({error:{code:"FORBIDDEN",message:"队伍尚未获得参赛资格"}},{status:403});
    teamId=team.id;participantUserId=null;
  }else{
    const registered=await db.registration.findFirst({where:{competitionId:stage.competitionId,userId,status:RegistrationStatus.APPROVED}});
    if(!registered)return NextResponse.json({error:{code:"FORBIDDEN",message:"你尚未获得参赛资格"}},{status:403});
  }
  try{
    const item=await db.submission.create({data:{competitionId:stage.competitionId,stageId,teamId,participantUserId,title:parsed.data.title,summary:parsed.data.summary,content:parsed.data.content}});
    return NextResponse.json({data:item},{status:201});
  }catch(error){
    if(typeof error==="object"&&error!==null&&"code"in error&&error.code==="P2002")return NextResponse.json({error:{code:"CONFLICT",message:"该参赛主体已在此阶段创建作品"}},{status:409});
    return NextResponse.json({error:{code:"INTERNAL_ERROR",message:"暂时无法创建作品"}},{status:500});
  }
}
