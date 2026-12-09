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
  try{
    await db.$transaction(async tx=>{
      await tx.$queryRaw`SELECT "id" FROM "Team" WHERE "id" = ${id} FOR UPDATE`;
      const team=await tx.team.findUnique({where:{id}});
      if(!team)throw new Error("NOT_FOUND");
      if(team.captainUserId!==userId)throw new Error("FORBIDDEN");
      const next=await tx.teamMember.findUnique({where:{teamId_userId:{teamId:id,userId:parsed.data.newCaptainUserId}}});
      if(!next)throw new Error("INVALID_NEXT_CAPTAIN");
      await tx.team.update({where:{id},data:{captainUserId:next.userId}});
      await tx.teamMember.update({where:{teamId_userId:{teamId:id,userId}},data:{role:TeamMemberRole.MEMBER}});
      await tx.teamMember.update({where:{teamId_userId:{teamId:id,userId:next.userId}},data:{role:TeamMemberRole.CAPTAIN}});
    });
    return NextResponse.json({data:{transferred:true}});
  }catch(error){
    const code=error instanceof Error?error.message:"";
    if(code==="NOT_FOUND")return NextResponse.json({error:{code,message:"队伍不存在"}},{status:404});
    if(code==="FORBIDDEN")return NextResponse.json({error:{code,message:"只有当前队长可以移交队长"}},{status:403});
    if(code==="INVALID_NEXT_CAPTAIN")return NextResponse.json({error:{code:"VALIDATION_ERROR",message:"新队长必须是现有队员"}},{status:400});
    return NextResponse.json({error:{code:"INTERNAL_ERROR",message:"队长移交失败"}},{status:500});
  }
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
