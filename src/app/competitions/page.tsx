import Link from "next/link";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CompetitionsPage() {
  const items = await db.competition.findMany({
    where: { status: { in: ["PUBLISHED", "REGISTRATION_OPEN", "IN_PROGRESS"] }, visibility: "PUBLIC" },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return <main style={{ maxWidth: 1000, margin: "0 auto", padding: 32 }}>
    <Link href="/">← 返回首页</Link><h1>发现比赛</h1><p>探索量子计算与前沿科技赛事。</p>
    {items.length === 0 ? <p>暂时没有公开比赛。</p> : items.map((item) => <article key={item.id} style={{ background: "white", border: "1px solid #e5eaf2", borderRadius: 16, padding: 22, marginTop: 16 }}>
      <small>{item.status}</small><h2>{item.title}</h2><p>{item.summary}</p><Link href={`/competitions/${item.slug}`}>查看比赛 →</Link>
    </article>)}
  </main>;
}
