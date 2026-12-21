import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Brand } from "@/components/brand";
import { GoogleLogo } from "@/components/google-logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { lovable } from "@/integrations/lovable";
import maya from "@/assets/interviewer-female.jpg";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — prepme" },
      { name: "description", content: "Sign in to prepme to practise interviews and keep your scores." },
      { property: "og:title", content: "Sign in — prepme" },
      { property: "og:description", content: "Sign in to prepme to practise interviews and keep your scores." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [pending, setPending] = useState<"google" | "lovable" | null>(null);

  useEffect(() => {
    if (ready && user) void navigate({ to: "/dashboard", replace: true });
  }, [ready, user, navigate]);

  async function signIn(provider: "google" | "lovable") {
    setPending(provider);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin + "/auth" });
    if (result.error) {
      setPending(null);
      toast.error("Sign-in didn't complete. Please try again.");
      return;
    }
    if (result.redirected) return;
    void navigate({ to: "/dashboard", replace: true });
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link to="/" aria-label="prepme home">
          <Brand />
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <p className="eyebrow text-primary">Welcome</p>
          <h1 className="mt-3 text-4xl font-medium">Sign in to start practising</h1>
          <p className="mt-3 text-muted-foreground">
            Your interviews, scores and feedback are saved to your account so you can see yourself improve.
          </p>
          <div className="mt-8 grid gap-3">
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={pending !== null}
              onClick={() => void signIn("google")}
              className="h-11 justify-center gap-2.5 border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium text-[#1F1F1F] hover:bg-[#F2F2F2] hover:text-[#1F1F1F]"
            >
              <GoogleLogo />
              Continue with Google
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={pending !== null}
              onClick={() => void signIn("lovable")}
              className="h-11 justify-center gap-2.5 px-3 text-sm font-medium"
            >
              <LovableMark style={{ width: 18, height: 18 }} />
              Continue with Lovable
            </Button>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            New here? The same buttons create your account.
          </p>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <img src={maya} alt="" className="absolute inset-0 size-full object-cover opacity-70" />
        <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/40 to-transparent" />
        <blockquote className="absolute inset-x-12 bottom-12 text-ink-foreground">
          <p className="font-display text-3xl leading-snug">
            “Tell me about a time a project went off the rails — and what you did next.”
          </p>
          <footer className="eyebrow mt-4 text-ink-muted">Maya · your practice interviewer</footer>
        </blockquote>
      </div>
    </div>
  );
}
