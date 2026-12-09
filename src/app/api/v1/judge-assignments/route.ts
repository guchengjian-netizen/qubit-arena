import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { MembershipRole } from "@prisma/client";

const schema=z.object({submissionId:z.string().min(1),judgeUserId:z.string().min(1),rubricId:z.string().min(1)});
export async function POST(request:Request) {
  const userId=await currentUserId();if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"评委分配信息不完整"}},{status:400});
  const submission=await db.submission.findUnique({where:{id:parsed.data.submissionId},select:{competitionId:true,status:true}});
  if(!submission)return NextResponse.json({error:{code:"NOT_FOUND",message:"作品不存在"}},{status:404});
  const manager=await db.competitionMembership.findUnique({where:{competitionId_userId:{competitionId:submission.competitionId,userId}},select:{role:true}});
  if(!manager||![MembershipRole.OWNER,MembershipRole.ADMIN].includes(manager.role))return NextResponse.json({error:{code:"FORBIDDEN",message:"只有负责人或管理员可以分配评委"}},{status:403});
  const [judge,rubric]=await Promise.all([
    db.competitionMembership.findUnique({where:{competitionId_userId:{competitionId:submission.competitionId,userId:parsed.data.judgeUserId}},select:{role:true}}),
    db.judgingRubric.findUnique({where:{id:parsed.data.rubricId},select:{competitionId:true,isPublished:true}}),
  ]);
  if(!judge||judge.role!==MembershipRole.JUDGE)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"指定用户不是本赛事评委"}},{status:400});
  if(!rubric||rubric.competitionId!==submission.competitionId||!rubric.isPublished)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"请使用本赛事已发布的评审标准"}},{status:400});
  const assignment=await db.judgeAssignment.create({data:{submissionId:parsed.data.submissionId,judgeUserId:parsed.data.judgeUserId,rubricId:parsed.data.rubricId}});
  return NextResponse.json({data:assignment},{status:201});
}
