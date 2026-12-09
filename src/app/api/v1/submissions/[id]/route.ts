import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { SubmissionStatus, TeamMemberRole } from "@prisma/client";

const schema=z.object({title:z.string().trim().min(3).max(160).optional(),summary:z.string().max(1000).optional(),content:z.string().max(50000).optional()}).strict();
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const userId=await currentUserId();if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const {id}=await params;const item=await db.submission.findUnique({where:{id},include:{team:{include:{members:{where:{userId}}}}}});
  if(!item)return NextResponse.json({error:{code:"NOT_FOUND",message:"作品不存在"}},{status:404});
  const author=item.teamId?item.team?.members.some(m=>m.role===TeamMemberRole.CAPTAIN):item.participantUserId===userId;
  const judge=await db.judgeAssignment.findFirst({where:{submissionId:id,judgeUserId:userId}});
  if(!author&&!judge)return NextResponse.json({error:{code:"FORBIDDEN",message:"无权查看此作品"}},{status:403});
  return NextResponse.json({data:{id:item.id,title:item.title,summary:item.summary,content:item.content,status:item.status,submittedAt:item.submittedAt}});
}
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}) {
  const userId=await currentUserId();if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const {id}=await params;const parsed=schema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"作品内容格式不正确"}},{status:400});
  const item=await db.submission.findUnique({where:{id},include:{stage:true,team:{include:{members:{where:{userId}}}}}});
  if(!item)return NextResponse.json({error:{code:"NOT_FOUND",message:"作品不存在"}},{status:404});
  const author=item.teamId?item.team?.members.some(m=>m.role===TeamMemberRole.CAPTAIN):item.participantUserId===userId;
  if(!author)return NextResponse.json({error:{code:"FORBIDDEN",message:"只有作品作者或队长可以编辑"}},{status:403});
  if(item.status!==SubmissionStatus.DRAFT)return NextResponse.json({error:{code:"INVALID_STATE_TRANSITION",message:"作品提交后不能修改"}},{status:422});
  if(item.stage.endsAt&&new Date()>item.stage.endsAt)return NextResponse.json({error:{code:"INVALID_STATE_TRANSITION",message:"阶段截止后不能修改作品"}},{status:422});
  const updated=await db.submission.updateMany({where:{id,status:SubmissionStatus.DRAFT},data:parsed.data});
  if(!updated.count)return NextResponse.json({error:{code:"CONFLICT",message:"作品状态已变化"}},{status:409});
  return NextResponse.json({data:await db.submission.findUnique({where:{id}})});
}
