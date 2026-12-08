import Link from "next/link";
import { LoginForm } from "@/components/login-form";
import { AuthShowcasePanel } from "@/components/auth/auth-showcase-panel";

export default function LoginPage() {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col p-6 md:p-10">
        <div className="flex justify-center md:justify-start">
          <Link href="/landing-page" className="font-heading text-xl font-bold text-foreground">
            Festix<span className="text-primary">.</span>
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm">
            <LoginForm />
          </div>
        </div>
      </div>

      <AuthShowcasePanel
        headline="Temukan event terbaik di sekitarmu."
        description="Bergabunglah dengan ribuan pengguna yang sudah menikmati kemudahan membeli tiket bersama Festix."
      />
    </div>
  );
}
