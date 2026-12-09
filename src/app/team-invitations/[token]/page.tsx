"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function InvitationPage() {
  const params=useParams<{token:string}>();
  const [message,setMessage]=useState("正在验证邀请…");
  const [done,setDone]=useState(false);
  useEffect(()=>{
    fetch("/api/v1/me").then(r=>{if(!r.ok){setMessage("请先登录后接受队伍邀请。");return null;}return fetch("/api/v1/team-invitations/"+encodeURIComponent(params.token)+"/accept",{method:"POST"}).then(async x=>{const data=await x.json();if(!x.ok){setMessage(data.error?.message??"邀请无法接受");return;}setMessage("已加入队伍："+data.data.name);setDone(true);});});
  },[params.token]);
  return <main style={{maxWidth:600,margin:"90px auto",padding:28,background:"white",borderRadius:20}}>
    <Link href="/">Qubit Arena</Link><h1>队伍邀请</h1><p role="status">{message}</p>
    {!done&&<Link href="/auth">前往登录 / 注册</Link>}
    {done&&<Link href="/competitions">发现更多比赛 →</Link>}
  </main>;
}
