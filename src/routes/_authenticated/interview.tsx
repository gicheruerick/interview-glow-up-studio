import { Link, createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { AppHeader } from "@/components/app-header";
import { InterviewRoom } from "@/components/interview/interview-room";
import { Button } from "@/components/ui/button";
import { normalizeSetup } from "@/lib/interview";

const searchSchema = z.object({
  role: z.string().default("").catch(""),
  focus: z.string().default("mixed").catch("mixed"),
  level: z.string().default("mid").catch("mid"),
  count: z.number().default(5).catch(5),
  mode: z.string().default("type").catch("type"),
  who: z.string().default("female").catch("female"),
});

export const Route = createFileRoute("/_authenticated/interview")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Interview room — prepme" },
      { name: "description", content: "Your mock interview, face to face with your practice interviewer." },
      { property: "og:title", content: "Interview room — prepme" },
      { property: "og:description", content: "Your mock interview, face to face with your practice interviewer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: InterviewPage,
});

function InterviewPage() {
  const search = Route.useSearch();
  const setup = normalizeSetup(search);

  if (!setup) {
    return (
      <div className="min-h-dvh">
        <AppHeader />
        <main className="mx-auto max-w-xl px-5 py-20 text-center">
          <h1 className="text-3xl font-medium">Choose a job first</h1>
          <p className="mt-3 text-muted-foreground">An interview needs a job to interview for.</p>
          <Button asChild className="mt-6">
            <Link to="/new">Set up an interview</Link>
          </Button>
        </main>
      </div>
    );
  }

  // A different setup is a different interview, so start from a clean room.
  return <InterviewRoom key={JSON.stringify(setup)} setup={setup} />;
}
