import AuthForm from "./auth-form";

export default async function AuthPage({searchParams}:{searchParams:Promise<{returnTo?:string}>}) {
  const params=await searchParams;
  return <AuthForm returnTo={params.returnTo??""}/>;
}
