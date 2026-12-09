import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Qubit Arena｜量子科技竞赛社区",
  description: "发现前沿科技比赛，创建赛事并与社区共同成长。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
