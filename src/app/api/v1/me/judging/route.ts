import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(){
  const userId=await currentUserId();if(!userId)return NextResponse.json({error:{code:"UNAUTHENTICATED",message:"请先登录"}},{status:401});
  const data=await db.judgeAssignment.findMany({where:{judgeUserId:userId},orderBy:{createdAt:"desc"},select:{id:true,status:true,submission:{select:{id:true,title:true,summary:true,content:true,stage:{select:{name:true}},competition:{select:{title:true}}},},rubric:{select:{id:true,name:true,version:true,criteria:{orderBy:{sortOrder:"asc"},select:{id:true,name:true,description:true,maxScore:true,sortOrder:true}}}},review:{select:{id:true,status:true,comments:true,submittedAt:true,scores:{select:{criterionId:true,score:true,comment:true}}}}}});
  return NextResponse.json({data});
}
