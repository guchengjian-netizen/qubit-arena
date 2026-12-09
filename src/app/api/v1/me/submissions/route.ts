import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { RegistrationStatus, CompetitionStatus } from "@prisma/client";

export async function GET(){
  const userId=await currentUserId();if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const [individualRegs,teamMemberships]=await Promise.all([
    db.registration.findMany({where:{userId,status:RegistrationStatus.APPROVED},select:{competitionId:true,competition:{select:{id:true,title:true,slug:true}}}}),
    db.teamMember.findMany({where:{userId},select:{teamId:true,team:{select:{id:true,name:true,competitionId:true,competition:{select:{id:true,title:true,slug:true}}}}}}),
  ]);
  const competitionIds=[...new Set([...individualRegs.map(r=>r.competitionId),...teamMemberships.map(m=>m.team.competitionId)])];
  const [stages,individual,teams]=await Promise.all([
    db.competitionStage.findMany({where:{competitionId:{in:competitionIds},competition:{status:CompetitionStatus.IN_PROGRESS}},include:{competition:{select:{id:true,title:true,slug:true}}},orderBy:[{competitionId:"asc"},{sortOrder:"asc"}]}),
    db.submission.findMany({where:{participantUserId:userId},include:{stage:{select:{name:true}},competition:{select:{title:true,slug:true}}},orderBy:{updatedAt:"desc"}}),
    db.submission.findMany({where:{teamId:{in:teamMemberships.map(m=>m.teamId)}},include:{stage:{select:{name:true}},competition:{select:{title:true,slug:true}}},orderBy:{updatedAt:"desc"}}),
  ]);
  const data=[...individual,...teams].filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i);
  const participants=[
    ...individualRegs.map(r=>({key:"individual:"+r.competitionId,competitionId:r.competitionId,competitionTitle:r.competition.title,label:"个人参赛",teamId:null})),
    ...teamMemberships.map(m=>({key:"team:"+m.teamId,competitionId:m.team.competitionId,competitionTitle:m.team.competition.title,label:"队伍："+m.team.name,teamId:m.teamId})),
  ];
  return NextResponse.json({data,stages,participants});
}
