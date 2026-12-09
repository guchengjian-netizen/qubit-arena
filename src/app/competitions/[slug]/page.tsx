import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import RegistrationPanel from "./registration-panel";

export const dynamic = "force-dynamic";

export default async function CompetitionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await db.competition.findFirst({
    where: { slug, status: { in: ["PUBLISHED", "REGISTRATION_OPEN", "IN_PROGRESS", "JUDGING", "COMPLETED"] }, visibility: { in: ["PUBLIC", "UNLISTED"] } },
    include: { stages: { orderBy: { sortOrder: "asc" } } },
  });
  if (!item) notFound();
  return <main style={{ maxWidth: 900, margin: "0 auto", padding: 32 }}>
    <Link href="/competitions">← 所有比赛</Link><p style={{ color: "#315efb" }}>{item.status}</p>
    <h1>{item.title}</h1><p>{item.summary}</p><section style={{ background: "white", borderRadius: 18, padding: 24, marginTop: 24, whiteSpace: "pre-wrap" }}>{item.description}</section>
    <h2>赛事阶段</h2>{item.stages.map((stage) => <article key={stage.id} style={{ borderLeft: "3px solid #315efb", padding: "4px 18px", margin: "18px 0" }}><strong>{stage.name}</strong><p>{stage.description}</p></article>)}
    {item.status==="PUBLISHED"||item.status==="REGISTRATION_OPEN" ? <RegistrationPanel competitionId={item.id} participationMode={item.participationMode}/> : <p>本赛事暂未开放报名。</p>}
  </main>;
}
