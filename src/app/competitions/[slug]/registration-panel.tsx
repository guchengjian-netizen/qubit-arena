"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type Team={id:string;name:string};
export default function RegistrationPanel({competitionId,participationMode}:{competitionId:string;participationMode:string}) {
  const [user,setUser]=useState(false);
  const [teams,setTeams]=useState<Team[]>([]);
  const [teamId,setTeamId]=useState("");
  const [kind,setKind]=useState<"individual"|"team">(participationMode==="TEAM"?"team":"individual");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [teamName,setTeamName]=useState("");
  const [inviteUrl,setInviteUrl]=useState("");
  const [inviteEmail,setInviteEmail]=useState("");

  useEffect(()=>{
    fetch("/api/v1/me").then(r=>{setUser(r.ok);if(r.ok)return fetch("/api/v1/me/teams?competitionId="+competitionId).then(x=>x.json()).then(v=>setTeams(v.data??[]));});
  },[competitionId]);

  async function createTeam(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setMessage("");
    const r=await fetch("/api/v1/competitions/"+competitionId+"/teams",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({name:teamName})});
    const x=await r.json();if(!r.ok){setMessage(x.error?.message??"创建队伍失败");return;}
    setTeams([...teams,x.data]);setTeamId(x.data.id);setTeamName("");setKind("team");setMessage("队伍已创建。");
  }
  async function invite(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setMessage("");
    const r=await fetch("/api/v1/teams/"+teamId+"/invitations",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(inviteEmail?{email:inviteEmail}:{})});
    const x=await r.json();if(!r.ok){setMessage(x.error?.message??"邀请创建失败");return;}
    setInviteUrl(x.data.inviteUrl);setMessage("邀请链接已生成，请复制并分享给队友。");
  }
  async function register(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setMessage("");
    const body:Record<string,unknown>={};
    if(kind==="team")body.teamId=teamId;
    const r=await fetch("/api/v1/competitions/"+competitionId+"/registrations",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
    const x=await r.json();setBusy(false);
    setMessage(r.ok?"报名已提交。":(x.error?.message??"报名失败"));
  }
  if(!user)return <section style={box}><h2>报名参赛</h2><p>登录后即可报名。</p><Link href={"/auth?returnTo="+encodeURIComponent("/competitions")}>登录 / 注册 →</Link></section>;
  const canIndividual=participationMode!=="TEAM";
  const canTeam=participationMode!=="INDIVIDUAL";
  return <section style={box}><h2>报名参赛</h2>
    {canIndividual&&<label style={{marginRight:18}}><input type="radio" checked={kind==="individual"} onChange={()=>setKind("individual")}/> 个人参赛</label>}
    {canTeam&&<label><input type="radio" checked={kind==="team"} onChange={()=>setKind("team")}/> 团队参赛</label>}
    {kind==="team"&&<><label style={{display:"block",marginTop:14}}>选择队伍
      <select value={teamId} onChange={e=>{setTeamId(e.target.value);setInviteUrl("");}} style={field}><option value="">请选择队伍</option>{teams.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
    </label><form onSubmit={createTeam} style={{display:"flex",gap:8,marginTop:12}}>
      <input value={teamName} onChange={e=>setTeamName(e.target.value)} placeholder="新队伍名称" required minLength={2} maxLength={80} style={field}/>
      <button style={secondary}>创建队伍</button>
    </form>
    {teamId&&<form onSubmit={invite} style={{display:"flex",gap:8,marginTop:12}}>
      <input type="email" value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} placeholder="队友邮箱（可选）" style={field}/>
      <button style={secondary}>生成邀请链接</button>
    </form>}
    {inviteUrl&&<input readOnly value={inviteUrl} onFocus={e=>e.currentTarget.select()} aria-label="队伍邀请链接" style={{...field,width:"100%"}}/>}
    </>}
    <form onSubmit={register} style={{marginTop:14}}>
      <button disabled={busy||(kind==="team"&&!teamId)} style={primary}>{busy?"提交中…":"确认报名"}</button>
    </form>
    {message&&<p role="status">{message}</p>}
  </section>;
}
const box={background:"white",border:"1px solid #e5eaf2",borderRadius:18,padding:24,marginTop:28} as const;
const field={padding:11,border:"1px solid #dce2eb",borderRadius:10,font:"inherit",marginTop:8} as const;
const primary={padding:12,border:0,borderRadius:10,background:"#315efb",color:"white",cursor:"pointer"} as const;
const secondary={padding:11,border:"1px solid #dce2eb",borderRadius:10,background:"white",cursor:"pointer"} as const;
