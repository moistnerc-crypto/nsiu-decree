import { Link } from "react-router-dom";
import { SignIn, SignUp } from "@clerk/react";
import Crest from "@/components/Crest";

/** Shared shell for Clerk's sign-in / sign-up cards. */
export default function AuthPage({ mode }: { mode: "sign-in" | "sign-up" }) {
  return (
    <div className="flex min-h-svh bg-obsidian text-ivory">
      <aside className="relative hidden w-[44%] flex-col justify-between overflow-hidden border-r border-gold/20 p-14 lg:flex">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_40%_45%,rgba(197,160,89,0.12)_0%,rgba(13,13,15,0)_60%)]" />
        <Link to="/" className="mono-code relative text-[10px] text-platinum hover:text-gold" data-testid="auth-back-link">
          ← Return to the Court
        </Link>
        <div className="relative">
          <Crest spin className="w-64" />
          <h1 className="mt-10 font-heading text-5xl font-light leading-tight">
            {mode === "sign-in" ? "Welcome back," : "Present yourself,"}
            <br />
            <span className="italic gold-text">{mode === "sign-in" ? "loyal member." : "aspiring Jester."}</span>
          </h1>
        </div>
        <p className="mono-code relative text-[9px] text-platinum">Identity verified by Imperial Charter</p>
      </aside>
      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-12">
        <Link to="/" className="mono-code text-[10px] text-platinum hover:text-gold lg:hidden" data-testid="auth-back-link-mobile">
          ← Return to the Court
        </Link>
        {mode === "sign-in" ? (
          <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" withSignUp />
        ) : (
          <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" />
        )}
      </main>
    </div>
  );
}
