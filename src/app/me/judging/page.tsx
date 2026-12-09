"use client";

import { useEffect,useState } from "react";
import Link from "next/link";

type Criterion={id:string;name:string;description:string;maxScore:number};
type Task={id:string;status:string;submission:{id:string;title:string;summary:string;content:string;stage:{name:string};competition:{title:string}};rubric:{name:string;criteria:Criterion[]};review:{status:string;comments:string;scores:{criterionId:string;score:number;comment:string}[]} | null};
export default function JudgingPage(){
  const [tasks,setTasks]=useState<Task[]>([]);const [message,setMessage]=useState("");const [scores,setScores]=useState<Record<string,Record<string,string>>>({});const [comments,setComments]=useState<Record<string,string>>({});
  useEffect(()=>{fetch("/api/v1/me/judging").then(async r=>{if(!r.ok){window.location.href="/auth";return {data:[]};}return r.json();}).then(x=>setTasks(x.data));},[]);
  async function submit(task:Task){
    setMessage("");const current=scores[task.id]??Object.fromEntries(task.rubric.criteria.map(c=>[c.id,String(task.review?.scores.find(s=>s.criterionId===c.id)?.score??"")]));
    const payload={comments:comments[task.id]??task.review?.comments??"",scores:task.rubric.criteria.map(c=>({criterionId:c.id,score:Number(current[c.id]),comment:""}))};
    if(payload.scores.some(s=>!Number.isInteger(s.score))){setMessage("请填写所有评分项。");return;}
    const r=await fetch("/api/v1/judge-assignments/"+task.id+"/review",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});const x=await r.json();
    if(!r.ok){setMessage(x.error?.message??"提交评审失败");return;}
    setTasks(tasks.map(t=>t.id===task.id?{...t,status:"COMPLETED",review:{status:"SUBMITTED",comments:payload.comments,scores:payload.scores}}:t));setMessage("评审已提交。");
  }
  return <main style={{maxWidth:900,margin:"0 auto",padding:32}}><Link href="/">← Qubit Arena</Link><h1>评委工作台</h1>{message&&<p role="status">{message}</p>}
    {tasks.map(t=><article key={t.id} style={card}><small>{t.submission.competition.title} · {t.submission.stage.name}</small><h2>{t.submission.title}</h2><p>{t.submission.summary}</p><details><summary>查看作品内容</summary><div style={{whiteSpace:"pre-wrap"}}>{t.submission.content}</div></details><h3>{t.rubric.name}</h3>
      {t.rubric.criteria.map(c=><label key={c.id} style={{display:"block",marginTop:14}}>{c.name}（最高 {c.maxScore} 分）<p>{c.description}</p><input type="number" min="0" max={c.maxScore} disabled={t.status==="COMPLETED"} value={scores[t.id]?.[c.id]??t.review?.scores.find(s=>s.criterionId===c.id)?.score??""} onChange={e=>setScores({...scores,[t.id]:{...scores[t.id],[c.id]:e.target.value}})} style={field}/></label>)}
      <label style={{display:"block",marginTop:14}}>评审意见<textarea disabled={t.status==="COMPLETED"} maxLength={10000} value={comments[t.id]??t.review?.comments??""} onChange={e=>setComments({...comments,[t.id]:e.target.value})} style={{...field,width:"100%",minHeight:100}}/></label>
      {t.status!=="COMPLETED"&&<button onClick={()=>void submit(t)} style={primary}>提交评审</button>}
    </article>)}
    {!tasks.length&&<p>暂无分配给你的评审任务。</p>}
  </main>;
}
const card={background:"white",padding:24,border:"1px solid #e5eaf2",borderRadius:18,marginTop:18} as const;const field={padding:10,border:"1px solid #dce2eb",borderRadius:10,font:"inherit"} as const;const primary={padding:12,border:0,borderRadius:10,background:"#315efb",color:"white",marginTop:16,cursor:"pointer"} as const;
