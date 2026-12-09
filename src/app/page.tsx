import Link from "next/link";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [competitions, userId] = await Promise.all([
    db.competition.findMany({
      where: { status: { in: ["PUBLISHED", "REGISTRATION_OPEN", "IN_PROGRESS"] }, visibility: "PUBLIC" },
      orderBy: { createdAt: "desc" }, take: 6,
    }).catch(() => []),
    currentUserId(),
  ]);

  return <main style={{ maxWidth: 1120, margin: "0 auto", padding: "28px 24px 80px" }}>
    <nav style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 76 }}>
      <strong style={{ fontSize: 22 }}>◉ Qubit Arena</strong>
      <div style={{ display: "flex", gap: 24, color: "#68738a" }}>
        <Link href="/competitions">发现比赛</Link><Link href="/organizer">赛事工作台</Link>{userId ? <Link href="/organizer">我的工作台</Link> : <Link href="/auth">登录 / 注册</Link>}
      </div>
    </nav>
    <section style={{ borderRadius: 32, padding: "64px 58px", background: "linear-gradient(120deg,#d9f8ed,#e9edff 65%,#fff0d9)", minHeight: 300 }}>
      <p style={{ color: "#315efb", fontWeight: 700 }}>QUANTUM & FRONTIER TECH COMMUNITY</p>
      <h1 style={{ maxWidth: 720, fontSize: 54, lineHeight: 1.14, margin: "18px 0" }}>让好奇心，成为<br/>下一场创新的起点。</h1>
      <p style={{ color: "#4f5c74", fontSize: 18 }}>发现量子计算与前沿科技比赛，和同路人一起把想法做出来。</p>
      <div style={{ display: "flex", gap: 12, marginTop: 28 }}>
        <Link href="/competitions" style={{ background: "#315efb", color: "white", padding: "13px 20px", borderRadius: 12 }}>浏览比赛</Link>
        <Link href={userId ? "/organizer" : "/auth"} style={{ background: "white", padding: "13px 20px", borderRadius: 12 }}>发起一场比赛</Link>
      </div>
    </section>
    <section style={{ marginTop: 64 }}>
      <h2>正在发生的比赛</h2>
      {competitions.length === 0 ? <p style={{ color: "#68738a" }}>比赛即将上线，主办方可以先创建赛事草稿。</p> :
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 18 }}>
          {competitions.map((item) => <article key={item.id} style={{ padding: 22, border: "1px solid #e5eaf2", borderRadius: 18, background: "white" }}>
            <small>{item.status.replaceAll("_", " ")}</small><h3>{item.title}</h3><p>{item.summary}</p><Link href={`/competitions/${item.slug}`}>查看赛事 →</Link>
          </article>)}
        </div>}
    </section>
  </main>;
}