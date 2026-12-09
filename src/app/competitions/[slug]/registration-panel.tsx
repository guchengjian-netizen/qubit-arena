"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type Team={id:string;name:string};
export default function RegistrationPanel({competitionId,participationMode}:{competitionId:string;participationMode:string}) {
  const [user,setUser]=useState(false);
  const [teams,setTeams]=useState<Team[]>([]);
  const [teamId,setTeamId]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [teamName,setTeamName]=useState("");

  useEffect(()=>{
    fetch("/api/v1/me").then(r=>{setUser(r.ok);if(r.ok)return fetch("/api/v1/me/teams?competitionId="+competitionId).then(x=>x.json()).then(v=>setTeams(v.data??[]));});
  },[competitionId]);

  async function createTeam(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setMessage("");
    const r=await fetch("/api/v1/competitions/"+competitionId+"/teams",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({name:teamName})});
    const x=await r.json();if(!r.ok){setMessage(x.error?.message??"创建队伍失败");return;}
    setTeams([...teams,x.data]);setTeamId(x.data.id);setTeamName("");setMessage("队伍已创建，可以继续报名。");
  }
  async function register(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setMessage("");
    const body:Record<string,unknown>={};
    if(teamId)body.teamId=teamId;
    const r=await fetch("/api/v1/competitions/"+competitionId+"/registrations",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
    const x=await r.json();setBusy(false);
    setMessage(r.ok?"报名已提交。":(x.error?.message??"报名失败"));
  }
  if(!user)return <section style={box}><h2>报名参赛</h2><p>登录后即可报名。</p><Link href="/auth">登录 / 注册 →</Link></section>;
  const teamOnly=participationMode==="TEAM";
  return <section style={box}><h2>报名参赛</h2>
    {(teamOnly||participationMode==="BOTH")&&<><label>选择队伍
      <select value={teamId} onChange={e=>setTeamId(e.target.value)} style={field}><option value="">个人报名</option>{teams.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
    </label><form onSubmit={createTeam} style={{display:"flex",gap:8,marginTop:12}}>
      <input value={teamName} onChange={e=>setTeamName(e.target.value)} placeholder="新队伍名称" minLength={2} maxLength={80} style={field}/>
      <button style={secondary}>创建队伍</button>
    </form></>}
    <form onSubmit={register} style={{marginTop:14}}>
      {teamOnly&&!teamId?<p>团队赛请先创建或选择队伍，再提交报名。</p>:null}
      <button disabled={busy||(teamOnly&&!teamId)} style={primary}>{busy?"提交中…":"确认报名"}</button>
    </form>
    {message&&<p role="status">{message}</p>}
  </section>;
}
const box={background:"white",border:"1px solid #e5eaf2",borderRadius:18,padding:24,marginTop:28} as const;
const field={padding:11,border:"1px solid #dce2eb",borderRadius:10,font:"inherit",marginTop:8} as const;
const primary={padding:12,border:0,borderRadius:10,background:"#315efb",color:"white",cursor:"pointer"} as const;
const secondary={padding:11,border:"1px solid #dce2eb",borderRadius:10,background:"white",cursor:"pointer"} as const;
