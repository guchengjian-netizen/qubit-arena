"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type Competition={id:string;title:string;slug:string;status:string;description?:string;participationMode:string;teamMinSize:number;teamMaxSize:number;registrationCapacity:number|null;registrationReviewRequired:boolean};
export default function OrganizerPage(){
  const [items,setItems]=useState<Competition[]>([]);const [user,setUser]=useState<{displayName:string}|null>(null);const [error,setError]=useState("");const [created,setCreated]=useState("");const [notice,setNotice]=useState("");
  useEffect(()=>{fetch("/api/v1/me").then(async r=>{if(!r.ok){window.location.href="/auth";return null;}return r.json();}).then(x=>x&&setUser(x.data));fetch("/api/v1/me/competitions").then(async r=>r.ok?r.json():{data:[]}).then(x=>setItems(x.data));},[]);
  async function create(event:FormEvent<HTMLFormElement>){event.preventDefault();setError("");setCreated("");const form=event.currentTarget;const response=await fetch("/api/v1/competitions",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(form)))});const result=await response.json();if(!response.ok){setError(result.error?.message??"创建失败");return;}setCreated(result.data.title);setItems([{...result.data,participationMode:"BOTH",teamMinSize:1,teamMaxSize:5,registrationCapacity:null,registrationReviewRequired:false},...items]);form.reset();}
  async function command(id:string,action:"publish"|"open-registration"|"start"){setNotice("");setError("");const response=await fetch("/api/v1/competitions/"+id+"/"+action,{method:"POST"});const result=await response.json();if(!response.ok){setError(result.error?.message??"操作失败");return;}setItems(items.map(x=>x.id===id?{...x,status:result.data.status}:x));setNotice(action==="publish"?"赛事页面已发布。":action==="open-registration"?"报名已开放。":"赛事已开始。");}
  async function save(id:string,form:HTMLFormElement){setNotice("");setError("");const raw=Object.fromEntries(new FormData(form));const body={...raw,teamMinSize:Number(raw.teamMinSize),teamMaxSize:Number(raw.teamMaxSize),registrationCapacity:raw.registrationCapacity?Number(raw.registrationCapacity):null,registrationReviewRequired:raw.registrationReviewRequired==="on",registrationStartsAt:raw.registrationStartsAt?new Date(String(raw.registrationStartsAt)).toISOString():null,registrationEndsAt:raw.registrationEndsAt?new Date(String(raw.registrationEndsAt)).toISOString():null};const response=await fetch("/api/v1/competitions/"+id,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify(body)});const result=await response.json();if(!response.ok){setError(result.error?.message??"保存失败");return;}setNotice("赛事配置已保存。");}
  return <main style={{maxWidth:900,margin:"0 auto",padding:32}}><Link href="/">← 返回首页</Link><h1>赛事工作台</h1><p>{user?"你好，"+user.displayName:"正在加载…"}</p>
    <section style={card}><h2>创建赛事草稿</h2><form onSubmit={create} style={grid}><input name="title" placeholder="赛事名称" required minLength={3} maxLength={120} style={field}/><input name="slug" placeholder="网址标识，例如 quantum-sprint" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" style={field}/><textarea name="summary" placeholder="一句话介绍" maxLength={300} style={field}/><button style={primary}>创建草稿</button></form>{created&&<p role="status">已创建「{created}」草稿。</p>}</section>
    {(error||notice)&&<p role={error?"alert":"status"}>{error||notice}</p>}<h2 style={{marginTop:36}}>我管理的赛事</h2>
    {items.map(x=><article key={x.id} style={card}><strong>{x.title}</strong><span style={{marginLeft:12,color:"#68738a"}}>{x.status}</span><p>/{x.slug}</p>
      {x.status==="DRAFT"&&<form onSubmit={e=>{e.preventDefault();void save(x.id,e.currentTarget);}} style={grid}>
        <label>赛事介绍<textarea name="description" defaultValue={x.description??""} placeholder="至少20字，介绍赛事目标与参与方式" style={{...field,minHeight:100}}/></label>
        <label>参赛方式<select name="participationMode" defaultValue={x.participationMode} style={field}><option value="INDIVIDUAL">个人</option><option value="TEAM">团队</option><option value="BOTH">个人或团队</option></select></label>
        <div style={{display:"flex",gap:12}}><label>队伍最少人数<input name="teamMinSize" type="number" min="1" max="20" defaultValue={x.teamMinSize} style={field}/></label><label>最多人数<input name="teamMaxSize" type="number" min="1" max="20" defaultValue={x.teamMaxSize} style={field}/></label></div>
        <label>报名名额（留空不限）<input name="registrationCapacity" type="number" min="1" defaultValue={x.registrationCapacity??""} style={field}/></label>
        <label><input name="registrationReviewRequired" type="checkbox" defaultChecked={x.registrationReviewRequired}/> 报名需要主办方审核</label>
        <label>报名开始时间<input name="registrationStartsAt" type="datetime-local" style={field}/></label><label>报名截止时间<input name="registrationEndsAt" type="datetime-local" style={field}/></label>
        <button style={secondary}>保存配置</button><button type="button" onClick={()=>void command(x.id,"publish")} style={primary}>发布赛事页面</button>
      </form>}
      {x.status==="PUBLISHED"&&<button onClick={()=>void command(x.id,"open-registration")} style={primary}>开放报名</button>}
      {x.status==="REGISTRATION_OPEN"&&<><button onClick={()=>void command(x.id,"start")} style={primary}>开始赛事</button><Link style={{marginLeft:14}} href={"/competitions/"+x.slug}>查看公开页 →</Link></>}
      {x.status==="IN_PROGRESS"&&<Link href="/me/submissions">查看参赛作品 →</Link>}
    </article>)}
    {!items.length&&<p>还没有赛事草稿。</p>}
  </main>;
}
const card={background:"white",padding:22,borderRadius:16,marginTop:12,border:"1px solid #e5eaf2"} as const;const grid={display:"grid",gap:12,marginTop:12} as const;const field={display:"block",width:"100%",padding:12,border:"1px solid #dce2eb",borderRadius:10,font:"inherit",marginTop:6} as const;const primary={padding:13,border:0,borderRadius:10,background:"#315efb",color:"white",cursor:"pointer"} as const;const secondary={padding:12,border:"1px solid #dce2eb",borderRadius:10,background:"white",cursor:"pointer"} as const;
