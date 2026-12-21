import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, MessageSquareText, Mic, Target, TrendingUp, Video } from "lucide-react";
import { Brand } from "@/components/brand";
import { INTERVIEWER_PORTRAITS } from "@/components/interviewer-portrait";
import { ScoreRing } from "@/components/score-ring";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

const TITLE = "prepme — mock interviews that feel like the real call";
const DESCRIPTION =
  "Practise a realistic video-call interview for any job. Type or speak your answers, then see exactly where you went wrong and how to fix it.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const STEPS = [
  {
    icon: Target,
    title: "Name the job",
    body: "Type the role you're going for, pick your level and choose Maya or Daniel as your interviewer.",
  },
  {
    icon: Video,
    title: "Take the call",
    body: "Your interviewer asks one question at a time, face to face. Answer out loud or by typing.",
  },
  {
    icon: TrendingUp,
    title: "See what to fix",
    body: "Every answer gets a score, where it went wrong, how to improve it and a stronger version to learn from.",
  },
];

function StartLink({ children, size = "lg" }: { children: React.ReactNode; size?: "lg" | "sm" }) {
  const { user } = useAuth();
  return (
    <Button asChild size={size} className={size === "lg" ? "h-12 px-6 text-base" : undefined}>
      {user ? <Link to="/new">{children}</Link> : <Link to="/auth">{children}</Link>}
    </Button>
  );
}

function Index() {
  const { user } = useAuth();
  return (
    <div className="min-h-dvh overflow-x-clip">
      <header className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-3 px-5 py-4">
        <Link to="/" aria-label="prepme home">
          <Brand />
        </Link>
        {user ? (
          <Button asChild variant="outline" size="sm">
            <Link to="/dashboard">My interviews</Link>
          </Button>
        ) : (
          <Button asChild variant="outline" size="sm">
            <Link to="/auth">Sign in</Link>
          </Button>
        )}
      </header>

      <main>
        <section className="paper-grid border-y border-border">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:py-24">
            <div>
              <p className="eyebrow text-primary">Mock interviews for any job</p>
              <h1 className="mt-4 text-5xl font-medium leading-[1.02] sm:text-6xl">
                Do the interview <span className="marker">before</span> the interview.
              </h1>
              <p className="mt-6 max-w-lg text-lg text-muted-foreground">
                Sit across from a realistic interviewer on a video call, answer by voice or by typing, and find out
                exactly where you went wrong — and how to fix it — while it still doesn't count.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <StartLink>
                  Start a mock interview <ArrowRight />
                </StartLink>
                <span className="text-sm text-muted-foreground">Takes about 10 minutes</span>
              </div>
            </div>

            <div className="relative">
              <div className="overflow-hidden rounded-3xl bg-ink p-2.5 shadow-card">
                <div className="relative aspect-video overflow-hidden rounded-2xl">
                  <img
                    src={INTERVIEWER_PORTRAITS.female}
                    alt="Maya, a practice interviewer, on a video call"
                    width={1672}
                    height={941}
                    fetchPriority="high"
                    className="size-full object-cover"
                  />
                  <span className="absolute left-3 top-3 rounded-md bg-ink/75 px-2 py-1 text-xs font-medium text-ink-foreground">
                    Maya · Interviewer
                  </span>
                  <p className="absolute inset-x-3 bottom-3 rounded-xl bg-ink/80 px-4 py-3 text-sm leading-relaxed text-ink-foreground backdrop-blur-sm sm:text-base">
                    “Tell me about a time you disagreed with a decision at work. What did you do?”
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2 py-2.5 text-ink-muted">
                  <span className="flex size-9 items-center justify-center rounded-full bg-ink-soft">
                    <Mic className="size-4" />
                  </span>
                  <span className="flex size-9 items-center justify-center rounded-full bg-ink-soft">
                    <Video className="size-4" />
                  </span>
                  <span className="flex size-9 items-center justify-center rounded-full bg-ink-soft">
                    <MessageSquareText className="size-4" />
                  </span>
                </div>
              </div>
              <div className="absolute -bottom-10 -left-3 hidden w-64 rounded-2xl border border-border bg-card p-4 shadow-card sm:block lg:-left-10">
                <p className="eyebrow text-destructive">Where it went wrong</p>
                <p className="mt-2 text-sm leading-relaxed">
                  You described the disagreement but never said how it ended. Finish with the result.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20">
          <p className="eyebrow text-muted-foreground">How it works</p>
          <h2 className="mt-3 max-w-xl text-4xl font-medium">Three steps, no scheduling, no audience.</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="border-t border-foreground pt-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm text-muted-foreground">0{i + 1}</span>
                  <step.icon className="size-5 text-primary" aria-hidden="true" />
                </div>
                <h3 className="mt-6 text-2xl font-medium">{step.title}</h3>
                <p className="mt-2 text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-ink text-ink-foreground">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 lg:grid-cols-2">
            <div>
              <p className="eyebrow text-highlight">The feedback</p>
              <h2 className="mt-3 text-4xl font-medium">Honest about what went wrong. Specific about the fix.</h2>
              <p className="mt-5 max-w-md text-ink-muted">
                No vague “be more confident”. You get a score for the whole interview and for each answer, the exact
                weak spot, the steps to fix it and a stronger answer built from what you actually said. Every interview
                is saved, so you can watch your scores climb.
              </p>
            </div>
            <div className="rounded-3xl bg-card p-6 text-card-foreground shadow-card sm:p-8">
              <p className="eyebrow text-muted-foreground">Sample report</p>
              <div className="mt-4 flex flex-wrap items-center gap-6">
                <ScoreRing score={68} size={130} />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-2xl font-medium">Getting there</p>
                  <p className="mt-1 text-sm text-muted-foreground">Product Manager · Mid level · 5 questions</p>
                </div>
              </div>
              <dl className="mt-6 grid gap-4 border-t border-border pt-5 text-sm">
                <div>
                  <dt className="eyebrow text-destructive">Where it went wrong</dt>
                  <dd className="mt-1.5">Your prioritisation answer listed tasks but gave no reason for the order.</dd>
                </div>
                <div>
                  <dt className="eyebrow text-positive">How to improve</dt>
                  <dd className="mt-1.5">Name the one rule you used to rank them, then give the result it led to.</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-5 py-24 text-center">
          <h2 className="text-4xl font-medium sm:text-5xl">Your next interview is the practice one.</h2>
          <div className="mt-8 flex justify-center">
            <StartLink>
              Start a mock interview <ArrowRight />
            </StartLink>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-muted-foreground">
          <Brand className="text-foreground" />
          <p>Interviewers are AI-generated, not real people.</p>
        </div>
      </footer>
    </div>
  );
}
