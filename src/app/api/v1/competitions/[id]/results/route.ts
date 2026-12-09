import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  const competition=await db.competition.findFirst({where:{id,visibility:{in:["PUBLIC","UNLISTED"]},status:"COMPLETED"},select:{id:true}});
  if(!competition)return NextResponse.json({error:{code:"NOT_FOUND",message:"赛事结果尚未公开"}},{status:404});
  const submissions=await db.submission.findMany({where:{competitionId:id,status:"SUBMITTED"},select:{id:true,title:true,summary:true,team:{select:{name:true}},participant:{select:{displayName:true}}}});
  return NextResponse.json({data:submissions});
}
