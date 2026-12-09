"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type Competition = { id:string; title:string; slug:string; status:string; description?:string };
export default function OrganizerPage() {
  const [items,setItems] = useState<Competition[]>([]);
  const [user,setUser] = useState<{displayName:string}|null>(null);
  const [error,setError] = useState("");
  const [created,setCreated] = useState("");
  const [notice,setNotice] = useState("");

  useEffect(() => {
    fetch("/api/v1/me").then(async r => { if(!r.ok){window.location.href="/auth";return null;} return r.json(); }).then(x=>x&&setUser(x.data));
    fetch("/api/v1/me/competitions").then(async r=>r.ok?r.json():{data:[]}).then(x=>setItems(x.data));
  }, []);

  async function create(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setError("");setCreated("");
    const form=event.currentTarget;
    const body=Object.fromEntries(new FormData(form));
    const response=await fetch("/api/v1/competitions",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
    const result=await response.json();
    if(!response.ok){setError(result.error?.message??"创建失败");return;}
    setCreated(result.data.title);setItems([result.data,...items]);form.reset();
  }

  async function publish(id:string) {
    setNotice("");setError("");
    const response=await fetch("/api/v1/competitions/"+id+"/publish",{method:"POST"});
    const result=await response.json();
    if(!response.ok){setError(result.error?.message??"无法发布");return;}
    setItems(items.map(x=>x.id===id?{...x,status:result.data.status}:x));
    setNotice("赛事已发布。");
  }

  async function saveDescription(id:string, description:string) {
    setNotice("");setError("");
    const response=await fetch("/api/v1/competitions/"+id,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({description})});
    const result=await response.json();
    if(!response.ok){setError(result.error?.message??"保存失败");return;}
    setItems(items.map(x=>x.id===id?{...x,description}:x));
    setNotice("赛事介绍已保存。");
  }

  return <main style={{maxWidth:900,margin:"0 auto",padding:32}}>
    <Link href="/">← 返回首页</Link><h1>赛事工作台</h1><p>{user ? "你好，"+user.displayName : "正在加载…"}</p>
    <section style={{background:"white",padding:24,borderRadius:18,marginTop:24}}>
      <h2>创建赛事草稿</h2><form onSubmit={create} style={{display:"grid",gap:12}}>
        <input name="title" placeholder="赛事名称" required minLength={3} maxLength={120} style={field}/>
        <input name="slug" placeholder="网址标识，例如 quantum-sprint" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" style={field}/>
        <textarea name="summary" placeholder="一句话介绍" maxLength={300} style={field}/>
        <button style={primary}>创建草稿</button>
      </form>
      {error&&<p role="alert">{error}</p>}{created&&<p role="status">已创建「{created}」草稿。</p>}{notice&&<p role="status">{notice}</p>}
    </section>
    <h2 style={{marginTop:36}}>我管理的赛事</h2>
    {items.map(x=><article key={x.id} style={{background:"white",padding:18,borderRadius:14,marginTop:10}}>
      <strong>{x.title}</strong><span style={{marginLeft:12,color:"#68738a"}}>{x.status}</span><p>/{x.slug}</p>
      {x.status==="DRAFT"&&<><textarea aria-label={x.title+"赛事介绍"} defaultValue={x.description??""} placeholder="赛事介绍（至少20字后可发布）" onBlur={e=>{if(e.target.value!==x.description)void saveDescription(x.id,e.target.value);}} style={{...field,width:"100%",minHeight:90}}/><button onClick={()=>void publish(x.id)} style={{...primary,marginTop:10}}>检查并发布</button></>}
      {x.status!=="DRAFT"&&<Link href={"/competitions/"+x.slug}>查看公开页 →</Link>}
    </article>)}
    {!items.length&&<p>还没有赛事草稿。</p>}
  </main>;
}
const field={padding:12,border:"1px solid #dce2eb",borderRadius:10,font:"inherit"} as const;
const primary={padding:13,border:0,borderRadius:10,background:"#315efb",color:"white",cursor:"pointer"} as const;
