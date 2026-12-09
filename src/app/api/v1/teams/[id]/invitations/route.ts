import { randomBytes, createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { InvitationStatus, TeamMemberRole, TeamStatus } from "@prisma/client";

const schema=z.object({email:z.string().email().max(254).optional()});
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}) {
  const userId=await currentUserId();
  if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const {id}=await params;
  const parsed=schema.safeParse(await request.json().catch(()=>({})));
  if(!parsed.success)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"邮箱格式不正确"}},{status:400});
  const team=await db.team.findUnique({where:{id},include:{competition:true,members:true}});
  if(!team)return NextResponse.json({error:{code:"NOT_FOUND",message:"队伍不存在"}},{status:404});
  if(team.captainUserId!==userId||!team.members.some(m=>m.userId===userId&&m.role===TeamMemberRole.CAPTAIN))return NextResponse.json({error:{code:"FORBIDDEN",message:"只有队长可以邀请成员"}},{status:403});
  if(team.status!==TeamStatus.ACTIVE)return NextResponse.json({error:{code:"CONFLICT",message:"队伍已关闭"}},{status:409});
  if(team.members.length>=team.competition.teamMaxSize)return NextResponse.json({error:{code:"CONFLICT",message:"队伍人数已达上限"}},{status:409});
  const token=randomBytes(32).toString("base64url");
  const tokenHash=createHash("sha256").update(token).digest("hex");
  const invitation=await db.teamInvitation.create({data:{teamId:id,tokenHash,inviteeEmail:parsed.data.email?.toLowerCase(),expiresAt:new Date(Date.now()+7*24*60*60*1000)}});
  const origin=process.env.APP_URL??new URL(request.url).origin;
  return NextResponse.json({data:{id:invitation.id,expiresAt:invitation.expiresAt,inviteUrl:origin+"/team-invitations/"+token}},{status:201});
}
