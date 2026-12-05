import { auth } from "@/auth";
import { redirect } from "next/navigation";

import SignInForm from "./sign-in-form";

type SignInSearchParams = {
  callbackUrl?: string | string[];
  error?: string | string[];
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<SignInSearchParams>;
}) {
  const session = await auth();
  if (session?.user) {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const callbackUrl =
    typeof params.callbackUrl === "string" &&
    params.callbackUrl.startsWith("/") &&
    !params.callbackUrl.startsWith("//")
      ? params.callbackUrl
      : "/dashboard";

  return (
    <SignInForm
      callbackUrl={callbackUrl}
      error={typeof params.error === "string" ? params.error : undefined}
    />
  );
}
