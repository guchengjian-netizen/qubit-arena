"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type Stage={id:string;name:string;competitionId:string;competition:{id:string;title:string;slug:string}};
type Participant={key:string;competitionId:string;competitionTitle:string;label:string;teamId:string|null};
type Submission={id:string;title:string;status:string;stage:{name:string};competition:{title:string;slug:string}};
export default function MySubmissions(){
  const [stages,setStages]=useState<Stage[]>([]);const [participants,setParticipants]=useState<Participant[]>([]);const [items,setItems]=useState<Submission[]>([]);
  const [participantKey,setParticipantKey]=useState("");const [stageId,setStageId]=useState("");const [message,setMessage]=useState("");
  useEffect(()=>{fetch("/api/v1/me/submissions").then(async r=>{if(!r.ok){window.location.href="/auth";return {data:[],stages:[],participants:[]};}return r.json();}).then(x=>{setStages(x.stages);setItems(x.data);setParticipants(x.participants);});},[]);
  const selected=participants.find(p=>p.key===participantKey);
  const availableStages=selected?stages.filter(s=>s.competitionId===selected.competitionId):[];
  async function create(e:FormEvent<HTMLFormElement>){e.preventDefault();setMessage("");if(!selected||!stageId){setMessage("请选择参赛主体和比赛阶段。");return;}const form=e.currentTarget;const body={...Object.fromEntries(new FormData(form)),...(selected.teamId?{teamId:selected.teamId}:{})};const r=await fetch("/api/v1/stages/"+stageId+"/submissions",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});const x=await r.json();if(!r.ok){setMessage(x.error?.message??"创建失败");return;}setItems([x.data,...items]);form.reset();setMessage("作品草稿已创建。");}
  async function submit(id:string){const r=await fetch("/api/v1/submissions/"+id+"/submit",{method:"POST"});const x=await r.json();if(!r.ok){setMessage(x.error?.message??"提交失败");return;}setItems(items.map(v=>v.id===id?{...v,status:"SUBMITTED"}:v));setMessage("作品已提交。");}
  return <main style={{maxWidth:900,margin:"0 auto",padding:32}}><Link href="/">← Qubit Arena</Link><h1>我的作品</h1>
    <section style={card}><h2>创建作品草稿</h2><form onSubmit={create} style={grid}>
      <select required value={participantKey} onChange={e=>{setParticipantKey(e.target.value);setStageId("");}} style={field}><option value="">选择个人或队伍参赛身份</option>{participants.map(p=><option key={p.key} value={p.key}>{p.competitionTitle} · {p.label}</option>)}</select>
      <select required value={stageId} onChange={e=>setStageId(e.target.value)} style={field}><option value="">选择比赛阶段</option>{availableStages.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>
      <input required name="title" minLength={3} maxLength={160} placeholder="作品名称" style={field}/><input name="summary" maxLength={1000} placeholder="作品简介" style={field}/><textarea name="content" maxLength={50000} placeholder="作品说明、方案或链接" style={{...field,minHeight:130}}/>
      <button disabled={!selected||!stageId} style={primary}>保存作品草稿</button>
    </form>{message&&<p role="status">{message}</p>}</section>
    <h2>已创建作品</h2>{items.map(x=><article key={x.id} style={card}><strong>{x.title}</strong><p>{x.competition.title} · {x.stage.name} · {x.status}</p>{x.status==="DRAFT"&&<button onClick={()=>void submit(x.id)} style={primary}>正式提交</button>}</article>)}
    {!items.length&&<p>还没有作品草稿。</p>}
  </main>;
}
const card={background:"white",padding:22,border:"1px solid #e5eaf2",borderRadius:16,marginTop:14} as const;
const grid={display:"grid",gap:12} as const;
const field={padding:12,border:"1px solid #dce2eb",borderRadius:10,font:"inherit"} as const;
const primary={padding:12,border:0,borderRadius:10,background:"#315efb",color:"white",cursor:"pointer"} as const;
