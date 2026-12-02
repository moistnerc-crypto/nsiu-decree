import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { apiPost } from "@/lib/api";
import { errorMessage, type OkOut } from "@/lib/court";

export const COUNCIL_KEY = "nsiu-council-code";

/** Access-code form for the High Council Chancellery. Stores the verified code for the session. */
export default function CouncilGate({ onUnlock }: { onUnlock: (code: string) => void }) {
  const [code, setCode] = useState("");
  const verify = useMutation({
    mutationFn: (c: string) => apiPost<OkOut>("/council/verify", { code: c }),
    onSuccess: () => {
      sessionStorage.setItem(COUNCIL_KEY, code);
      toast.success("The High Council convenes. Executive override granted.");
      onUnlock(code);
    },
    onError: (e) => toast.error(errorMessage(e, "Access denied.")),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    verify.mutate(code);
  };
  return (
    <form onSubmit={submit} className="text-center" data-testid="council-gate-form">
      <p className="mono-code text-[10px] text-gold">Executive Override · Level Ω</p>
      <h2 className="mt-3 font-heading text-4xl text-ivory">High Council Chancellery</h2>
      <p className="mx-auto mt-3 max-w-xs text-sm text-platinum">
        Present the access code of the High Council. Unauthorised attempts will be noted, laminated, and ignored.
      </p>
      <Input
        type="password"
        inputMode="numeric"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Access code"
        autoFocus
        data-testid="council-code-input"
        className="mt-8 rounded-none border-0 border-b border-gold/30 bg-transparent text-center font-mono tracking-[0.5em] text-ivory focus-visible:border-gold focus-visible:ring-0"
      />
      <button
        type="submit"
        disabled={verify.isPending || !code}
        data-testid="council-unlock-button"
        className="mt-8 w-full border border-gold py-4 mono-code text-xs text-gold-bright transition-[background-color,color] duration-300 hover:bg-gold hover:text-obsidian disabled:opacity-40"
      >
        {verify.isPending ? "Convening…" : "Convene the Council"}
      </button>
    </form>
  );
}
