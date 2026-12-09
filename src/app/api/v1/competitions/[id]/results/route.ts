import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  const competition=await db.competition.findUnique({where:{id},select:{status:true}});
  if(!competition||competition.status!=="COMPLETED")return NextResponse.json({error:{code:"NOT_FOUND",message:"赛事结果尚未公开"}},{status:404});
  // Public results remain disabled until an explicit result snapshot is published.
  return NextResponse.json({error:{code:"NOT_FOUND",message:"赛事结果尚未公开"}},{status:404});
}
