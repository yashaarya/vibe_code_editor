import { auth } from "@/auth";
import { redirect } from "next/navigation";

import SignOutButton from "./sign-out-button";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/auth/sign-in?callbackUrl=%2Fdashboard");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gray-100 px-4 py-10">
      <section className="w-full max-w-lg rounded-xl bg-card p-8 text-center text-card-foreground shadow-sm ring-1 ring-foreground/10">
        <h1 className="text-2xl font-semibold">Your dashboard</h1>
        <p className="mt-2 text-muted-foreground">
          Welcome{session.user.name ? `, ${session.user.name}` : ""}. You are
          signed in.
        </p>
        <div className="mt-6 flex justify-center">
          <SignOutButton />
        </div>
      </section>
    </main>
  );
}
