import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";

const schema=z.object({name:z.string().trim().min(2).max(120),criteria:z.array(z.object({name:z.string().trim().min(1).max(120),description:z.string().max(1000).optional().default(""),maxScore:z.number().int().min(1).max(100),sortOrder:z.number().int().min(0)})).min(1).max(20)});
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}) {
  const userId=await currentUserId();if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const {id}=await params;const member=await db.competitionMembership.findUnique({where:{competitionId_userId:{competitionId:id,userId}},select:{role:true}});
  if(!member||!["OWNER","ADMIN"].includes(member.role))return NextResponse.json({error:{code:"FORBIDDEN",message:"只有负责人或管理员可以配置评审标准"}},{status:403});
  const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"评审标准格式不正确"}},{status:400});
  const latest=await db.judgingRubric.findFirst({where:{competitionId:id},orderBy:{version:"desc"},select:{version:true}});
  const rubric=await db.judgingRubric.create({data:{competitionId:id,version:(latest?.version??0)+1,name:parsed.data.name,criteria:{create:parsed.data.criteria}},include:{criteria:{orderBy:{sortOrder:"asc"}}}});
  return NextResponse.json({data:rubric},{status:201});
}
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;const rubrics=await db.judgingRubric.findMany({where:{competitionId:id,isPublished:true},include:{criteria:{orderBy:{sortOrder:"asc"}}},orderBy:{version:"desc"}});
  return NextResponse.json({data:rubrics});
}
