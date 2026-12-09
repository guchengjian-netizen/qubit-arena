import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";

export async function POST(_request:Request,{params}:{params:Promise<{rubricId:string}>}) {
  const userId=await currentUserId();if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const {rubricId}=await params;const rubric=await db.judgingRubric.findUnique({where:{id:rubricId},include:{criteria:true}});
  if(!rubric)return NextResponse.json({error:{code:"NOT_FOUND",message:"评审标准不存在"}},{status:404});
  const member=await db.competitionMembership.findUnique({where:{competitionId_userId:{competitionId:rubric.competitionId,userId}},select:{role:true}});
  if(!member||!["OWNER","ADMIN"].includes(member.role))return NextResponse.json({error:{code:"FORBIDDEN",message:"无权发布评审标准"}},{status:403});
  if(!rubric.criteria.length)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"至少需要一个评分项"}},{status:400});
  await db.judgingRubric.update({where:{id:rubricId},data:{isPublished:true}});
  return NextResponse.json({data:{published:true}});
}
