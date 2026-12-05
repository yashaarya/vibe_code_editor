import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-100 py-2">
      <Button asChild>
        <Link href="/auth/sign-in">Get Started</Link>
      </Button>
    </div>
  );
}
