// "/login" — sign in (redirects to /dashboard if already authenticated).
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import LoginScreen from "@/components/screens/LoginScreen";

export const metadata = { title: "Sign in · linksx Studio" };

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");
  return (
    <div className="bx-route">
      <LoginScreen />
    </div>
  );
}
