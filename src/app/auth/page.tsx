"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function AuthPage() {
  const [mode,setMode]=useState<"login"|"register">("login");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const search=useSearchParams();
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setMessage("");
    const values=Object.fromEntries(new FormData(event.currentTarget));
    const response=await fetch("/api/v1/auth/"+mode,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(values)});
    const result=await response.json();setBusy(false);
    if(!response.ok){setMessage(result.error?.message??"操作失败，请重试");return;}
    const returnTo=search.get("returnTo");
    window.location.href=returnTo&&returnTo.startsWith("/")&&!returnTo.startsWith("//")?returnTo:"/organizer";
  }
  return <main style={{maxWidth:460,margin:"70px auto",padding:28,background:"white",borderRadius:20}}>
    <Link href="/">← Qubit Arena</Link><h1>{mode==="login"?"欢迎回来":"创建账号"}</h1>
    <form onSubmit={submit} style={{display:"grid",gap:14}}>
      {mode==="register"&&<label>昵称<input required name="displayName" maxLength={80} style={input}/></label>}
      <label>邮箱<input required name="email" type="email" maxLength={254} style={input}/></label>
      <label>密码<input required name="password" type="password" minLength={mode==="register"?12:1} maxLength={128} style={input}/></label>
      <button disabled={busy} style={button}>{busy?"请稍候…":mode==="login"?"登录":"注册并登录"}</button>
    </form>
    {message&&<p role="alert">{message}</p>}
    <p><button onClick={()=>{setMode(mode==="login"?"register":"login");setMessage("");}} style={{border:0,background:"none",color:"#315efb",cursor:"pointer"}}>{mode==="login"?"还没有账号？注册":"已有账号？登录"}</button></p>
  </main>;
}
const input={display:"block",width:"100%",marginTop:6,padding:12,border:"1px solid #dce2eb",borderRadius:10} as const;
const button={padding:13,border:0,borderRadius:10,background:"#315efb",color:"white",cursor:"pointer"} as const;
