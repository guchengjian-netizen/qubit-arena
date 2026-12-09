import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { TeamMemberRole, InvitationStatus, TeamStatus } from "@prisma/client";

export async function POST(_request:Request,{params}:{params:Promise<{token:string}>}) {
  const userId=await currentUserId();
  if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const {token}=await params;
  const tokenHash=createHash("sha256").update(token).digest("hex");
  try {
    const team=await db.$transaction(async tx=>{
      const invitation=await tx.teamInvitation.findUnique({where:{tokenHash},include:{team:{include:{competition:true,members:true}}}});
      if(!invitation||invitation.status!==InvitationStatus.PENDING||invitation.expiresAt<=new Date())throw new Error("INVITATION_EXPIRED");
      if(invitation.team.status!==TeamStatus.ACTIVE)throw new Error("TEAM_CLOSED");
      const user=await tx.user.findUnique({where:{id:userId},select:{email:true}});
      if(invitation.inviteeEmail&&invitation.inviteeEmail.toLowerCase()!==user?.email.toLowerCase())throw new Error("WRONG_INVITEE");
      const claimed=await tx.teamInvitation.updateMany({where:{id:invitation.id,status:InvitationStatus.PENDING,expiresAt:{gt:new Date()}},data:{status:InvitationStatus.ACCEPTED}});
      if(!claimed.count)throw new Error("INVITATION_EXPIRED");
      const members=await tx.teamMember.count({where:{teamId:invitation.teamId}});
      if(members>=invitation.team.competition.teamMaxSize)throw new Error("TEAM_FULL");
      await tx.teamMember.create({data:{teamId:invitation.teamId,competitionId:invitation.team.competitionId,userId,role:TeamMemberRole.MEMBER}});
      return {id:invitation.team.id,name:invitation.team.name,competitionId:invitation.team.competitionId};
    });
    return NextResponse.json({data:team});
  } catch(error) {
    const code=error instanceof Error?error.message:"";
    if(code==="INVITATION_EXPIRED")return NextResponse.json({error:{code,message:"邀请已失效"}},{status:410});
    if(code==="TEAM_FULL"||code==="TEAM_CLOSED"||code==="WRONG_INVITEE")return NextResponse.json({error:{code,message:"当前账号无法接受此邀请"}},{status:409});
    if(typeof error==="object"&&error!==null&&"code"in error&&error.code==="P2002")return NextResponse.json({error:{code:"CONFLICT",message:"你已加入本赛事的队伍"}},{status:409});
    return NextResponse.json({error:{code:"INTERNAL_ERROR",message:"接受邀请失败"}},{status:500});
  }
}
