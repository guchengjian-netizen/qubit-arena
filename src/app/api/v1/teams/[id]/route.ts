import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { InvitationStatus, TeamMemberRole, TeamStatus } from "@prisma/client";

const transferSchema=z.object({newCaptainUserId:z.string().min(1)});
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const userId=await currentUserId();if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const {id}=await params;
  const member=await db.teamMember.findUnique({where:{teamId_userId:{teamId:id,userId}}});
  if(!member)return NextResponse.json({error:{code:"NOT_FOUND",message:"队伍不存在"}},{status:404});
  const team=await db.team.findUnique({where:{id},select:{id:true,name:true,status:true,competitionId:true,captainUserId:true,members:{select:{user:{select:{id:true,displayName:true}},role:true,joinedAt:true}}}});
  return NextResponse.json({data:team});
}
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}) {
  const userId=await currentUserId();if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const {id}=await params;const parsed=transferSchema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"请选择新队长"}},{status:400});
  const team=await db.team.findUnique({where:{id}});
  if(!team)return NextResponse.json({error:{code:"NOT_FOUND",message:"队伍不存在"}},{status:404});
  if(team.captainUserId!==userId)return NextResponse.json({error:{code:"FORBIDDEN",message:"只有当前队长可以移交队长"}},{status:403});
  const nextMember=await db.teamMember.findUnique({where:{teamId_userId:{teamId:id,userId:parsed.data.newCaptainUserId}}});
  if(!nextMember)return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"新队长必须是现有队员"}},{status:400});
  await db.$transaction([
    db.team.update({where:{id},data:{captainUserId:nextMember.userId}}),
    db.teamMember.update({where:{teamId_userId:{teamId:id,userId}},data:{role:TeamMemberRole.MEMBER}}),
    db.teamMember.update({where:{teamId_userId:{teamId:id,userId:nextMember.userId}},data:{role:TeamMemberRole.CAPTAIN}}),
  ]);
  return NextResponse.json({data:{transferred:true}});
}
export async function DELETE(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const userId=await currentUserId();if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const {id}=await params;
  const team=await db.team.findUnique({where:{id},include:{members:true}});
  const member=team?.members.find(m=>m.userId===userId);
  if(!team||!member)return NextResponse.json({error:{code:"NOT_FOUND",message:"队伍不存在"}},{status:404});
  if(member.role===TeamMemberRole.CAPTAIN)return NextResponse.json({error:{code:"CONFLICT",message:"队长请先移交队长后再离队"}},{status:409});
  await db.$transaction(async tx=>{
    await tx.teamMember.delete({where:{teamId_userId:{teamId:id,userId}}});
    const remaining=await tx.teamMember.count({where:{teamId:id}});
    if(!remaining){await tx.team.update({where:{id},data:{status:TeamStatus.DISBANDED}});await tx.teamInvitation.updateMany({where:{teamId:id,status:InvitationStatus.PENDING},data:{status:InvitationStatus.REVOKED}});}
  });
  return NextResponse.json({data:{left:true}});
}
