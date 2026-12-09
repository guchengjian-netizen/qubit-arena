import { randomBytes, createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { CompetitionStatus, ParticipationMode, TeamMemberRole } from "@prisma/client";

const schema=z.object({name:z.string().trim().min(2).max(80)});
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}) {
  const userId=await currentUserId();
  if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const {id}=await params;
  const parsed=schema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"队伍名称需为 2–80 个字符"}},{status:400});
  const competition=await db.competition.findUnique({where:{id}});
  if(!competition||![CompetitionStatus.PUBLISHED,CompetitionStatus.REGISTRATION_OPEN].includes(competition.status))return NextResponse.json({error:{code:"NOT_FOUND",message:"赛事暂不可组队"}},{status:404});
  if(competition.participationMode===ParticipationMode.INDIVIDUAL)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"该赛事仅支持个人参赛"}},{status:400});
  const token=randomBytes(32).toString("base64url");
  const tokenHash=createHash("sha256").update(token).digest("hex");
  try {
    const team=await db.$transaction(async tx=>{
      const existing=await tx.teamMember.findUnique({where:{competitionId_userId:{competitionId:id,userId}}});
      if(existing)throw new Error("ALREADY_IN_TEAM");
      const created=await tx.team.create({data:{competitionId:id,name:parsed.data.name,normalizedName:parsed.data.name.normalize("NFKC").trim().toLowerCase(),captainUserId:userId,members:{create:{competitionId:id,userId,role:TeamMemberRole.CAPTAIN}},invitations:{create:{tokenHash,expiresAt:new Date(Date.now()+7*24*60*60*1000)}}},select:{id:true,name:true,competitionId:true,createdAt:true}});
      return created;
    });
    return NextResponse.json({data:{...team,invitationToken:token}},{status:201});
  } catch(error) {
    if(error instanceof Error&&error.message==="ALREADY_IN_TEAM")return NextResponse.json({error:{code:"CONFLICT",message:"你已在本赛事的队伍中"}},{status:409});
    if(typeof error==="object"&&error!==null&&"code"in error&&error.code==="P2002")return NextResponse.json({error:{code:"CONFLICT",message:"队伍名称已被使用或你已加入队伍"}},{status:409});
    return NextResponse.json({error:{code:"INTERNAL_ERROR",message:"暂时无法创建队伍"}},{status:500});
  }
}
