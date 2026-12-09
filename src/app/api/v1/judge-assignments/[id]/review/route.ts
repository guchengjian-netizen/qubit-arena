import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { ReviewStatus } from "@prisma/client";

const schema=z.object({comments:z.string().max(10000).optional().default(""),scores:z.array(z.object({criterionId:z.string().min(1),score:z.number().int().min(0),comment:z.string().max(2000).optional().default("")})).min(1).max(20)});
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}) {
  const userId=await currentUserId();if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const {id}=await params;const parsed=schema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"评分内容格式不正确"}},{status:400});
  const assignment=await db.judgeAssignment.findUnique({where:{id},include:{rubric:{include:{criteria:true}},review:true}});
  if(!assignment)return NextResponse.json({error:{code:"NOT_FOUND",message:"评审任务不存在"}},{status:404});
  if(assignment.judgeUserId!==userId)return NextResponse.json({error:{code:"FORBIDDEN",message:"该任务未分配给你"}},{status:403});
  if(assignment.review?.status===ReviewStatus.SUBMITTED)return NextResponse.json({error:{code:"CONFLICT",message:"评审已经提交"}},{status:409});
  const expected=new Set(assignment.rubric.criteria.map(c=>c.id));
  if(parsed.data.scores.length!==expected.size||new Set(parsed.data.scores.map(s=>s.criterionId)).size!==expected.size||parsed.data.scores.some(s=>!expected.has(s.criterionId)))return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"请为每个评分项填写且只填写一次分数"}},{status:400});
  const invalid=parsed.data.scores.find(s=>s.score>(assignment.rubric.criteria.find(c=>c.id===s.criterionId)?.maxScore??-1));
  if(invalid)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"评分超过该项最高分"}},{status:400});
  const review=await db.$transaction(async tx=>{
    const saved=await tx.review.upsert({where:{assignmentId:id},create:{assignmentId:id,judgeUserId:userId,status:ReviewStatus.SUBMITTED,comments:parsed.data.comments,submittedAt:new Date(),scores:{create:parsed.data.scores}},update:{status:ReviewStatus.SUBMITTED,comments:parsed.data.comments,submittedAt:new Date(),scores:{deleteMany:{},create:parsed.data.scores}}});
    await tx.judgeAssignment.update({where:{id},data:{status:"COMPLETED"}});
    return saved;
  });
  return NextResponse.json({data:review});
}
