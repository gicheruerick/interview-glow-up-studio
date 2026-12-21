import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Loader2,
  MessageSquareText,
  Mic,
  PhoneOff,
  RotateCcw,
  Send,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Brand } from "@/components/brand";
import { ControlButton } from "@/components/interview/control-button";
import { INTERVIEWER_PORTRAITS } from "@/components/interviewer-portrait";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useInterview } from "@/hooks/use-interview";
import { useRecorder } from "@/hooks/use-recorder";
import { useSpeaker } from "@/hooks/use-speaker";
import { ApiError, apiFetch } from "@/lib/api-client";
import {
  ANSWER_MAX,
  aiErrorMessage,
  focusLabel,
  interviewProgress,
  interviewerInfo,
  levelLabel,
  type InterviewMessage,
  type InterviewSetup,
} from "@/lib/interview";
import { saveInterview } from "@/lib/interviews.functions";
import { JOB_DESCRIPTION_KEY } from "@/lib/job-description";
import { cn } from "@/lib/utils";

type RoomSetup = Omit<InterviewSetup, "jobDescription">;

function VoiceBars({ className }: { className?: string }) {
  return (
    <span className={cn("flex h-3.5 items-end gap-0.5", className)} aria-hidden="true">
      {[0, 0.15, 0.3].map((delay) => (
        <span key={delay} className="voice-bar h-full w-0.5 rounded-full bg-current" style={{ animationDelay: `${delay}s` }} />
      ))}
    </span>
  );
}

function formatClock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function InterviewRoom({ setup: roomSetup }: { setup: RoomSetup }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const person = interviewerInfo(roomSetup.interviewer);

  const [jobDescription, setJobDescription] = useState("");
  useEffect(() => {
    setJobDescription(sessionStorage.getItem(JOB_DESCRIPTION_KEY) ?? "");
  }, []);
  const setup = useMemo<InterviewSetup>(() => ({ ...roomSetup, jobDescription }), [roomSetup, jobDescription]);

  const [joined, setJoined] = useState(false);
  const [voiceOn, setVoiceOn] = useState(roomSetup.mode === "speak");
  const [panelOpen, setPanelOpen] = useState(true);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const voiceOnRef = useRef(voiceOn);
  voiceOnRef.current = voiceOn;

  const warnedVoice = useRef(false);
  const onSpeakerError = useCallback(() => {
    if (warnedVoice.current) return;
    warnedVoice.current = true;
    toast.error(`${person.name}'s voice couldn't be played. The question is on screen.`);
  }, [person.name]);
  const speaker = useSpeaker(roomSetup.interviewer, onSpeakerError);
  const speakRef = useRef(speaker.speak);
  speakRef.current = speaker.speak;

  const onInterviewerDone = useCallback((message: InterviewMessage) => {
    if (voiceOnRef.current) void speakRef.current(message.id, message.content);
    textareaRef.current?.focus();
  }, []);
  const interview = useInterview(setup, onInterviewerDone);
  const recorder = useRecorder();

  const progress = interviewProgress(interview.messages, setup.count);
  const working = interview.status === "submitted" || interview.status === "streaming";
  const lastInterviewerMessage = [...interview.messages].reverse().find((m) => m.role === "assistant");
  const interviewerTalking = interview.status === "streaming" || speaker.state === "playing";

  // Camera self-view
  const [cameraOn, setCameraOn] = useState(false);
  const cameraStream = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stopCamera = useCallback(() => {
    cameraStream.current?.getTracks().forEach((track) => track.stop());
    cameraStream.current = null;
    setCameraOn(false);
  }, []);
  async function toggleCamera() {
    if (cameraOn) return stopCamera();
    try {
      cameraStream.current = await navigator.mediaDevices.getUserMedia({ video: { width: 640 } });
      setCameraOn(true);
    } catch {
      toast.error("Your camera isn't available. Check the browser's camera permission.");
    }
  }
  useEffect(() => {
    if (cameraOn && videoRef.current) videoRef.current.srcObject = cameraStream.current;
  }, [cameraOn, joined]);
  useEffect(() => stopCamera, [stopCamera]);

  // Finishing: save the interview, write feedback, open the report.
  const save = useServerFn(saveInterview);
  const finish = useMutation({
    mutationFn: () =>
      save({ data: { setup, messages: interview.messages.map(({ role, content }) => ({ role, content })) } }),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ["interviews"] });
      if (!result.id) {
        toast.error("Your interview couldn't be saved. Please try again.");
        return;
      }
      if (!result.ok) toast.error(aiErrorMessage(result.error));
      sessionStorage.removeItem(JOB_DESCRIPTION_KEY);
      void navigate({ to: "/interviews/$id", params: { id: result.id }, replace: true });
    },
    onError: () => toast.error("Your interview couldn't be saved. Please try again."),
  });

  function leaveCall() {
    speaker.stop();
    recorder.cancel();
    stopCamera();
  }

  function handleFinish() {
    leaveCall();
    finish.mutate();
  }

  function join() {
    setJoined(true);
    void interview.start();
  }

  function sendAnswer(text: string) {
    if (progress.allAnswered || working) return false;
    speaker.stop();
    return interview.answer(text.slice(0, ANSWER_MAX));
  }

  async function toggleRecording() {
    if (recorder.state === "idle") {
      speaker.stop();
      const problem = await recorder.start();
      if (problem === "denied") toast.error("Microphone access was blocked. Allow it in your browser, or type your answer.");
      if (problem === "unsupported") toast.error("This browser can't record audio. Type your answer instead.");
      return;
    }
    const audio = await recorder.stop();
    if (!audio || audio.size < 1024) {
      toast.error("That recording was too short to hear. Try again.");
      return;
    }
    setTranscribing(true);
    try {
      const form = new FormData();
      form.append("audio", audio, audio.type.includes("mp4") ? "answer.mp4" : "answer.webm");
      const response = await apiFetch("/api/transcribe", { method: "POST", body: form });
      const { text } = (await response.json()) as { text: string };
      if (!text.trim()) toast.error("No speech was heard in that recording. Try again.");
      else sendAnswer(text);
    } catch (e) {
      toast.error(
        e instanceof ApiError && e.code !== "failed"
          ? aiErrorMessage(e.code)
          : "Your answer couldn't be turned into text. Try again or type it.",
      );
    } finally {
      setTranscribing(false);
    }
  }

  function toggleVoice() {
    if (voiceOn) speaker.stop();
    setVoiceOn(!voiceOn);
  }

  const selfTile = (
    <div className="absolute right-3 top-3 aspect-video w-28 overflow-hidden rounded-xl border border-ink-foreground/15 bg-ink-soft shadow-card sm:w-44">
      {cameraOn ? (
        <video ref={videoRef} autoPlay muted playsInline className="size-full -scale-x-100 object-cover" />
      ) : (
        <div className="flex size-full items-center justify-center">
          <span className="flex size-10 items-center justify-center rounded-full bg-primary font-mono text-base font-medium uppercase text-primary-foreground sm:size-12">
            {user?.name.charAt(0) || "Y"}
          </span>
        </div>
      )}
      <span className="absolute bottom-1 left-1.5 rounded bg-ink/70 px-1.5 py-0.5 text-[10px] text-ink-foreground">You</span>
    </div>
  );

  const header = (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 px-4">
      <Link to="/dashboard" aria-label="prepme — your interviews" onClick={leaveCall}>
        <Brand />
      </Link>
      <p className="min-w-0 truncate text-sm text-ink-muted">
        <span className="text-ink-foreground">{setup.role}</span> · {focusLabel(setup.focus)} · {levelLabel(setup.level)}
      </p>
    </header>
  );

  if (!joined) {
    return (
      <div className="flex min-h-dvh flex-col bg-ink text-ink-foreground">
        {header}
        <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="relative aspect-video overflow-hidden rounded-2xl bg-ink-soft">
            <img src={INTERVIEWER_PORTRAITS[setup.interviewer]} alt={`${person.name}, your interviewer`} className="size-full object-cover" />
            <span className="absolute bottom-3 left-3 rounded-md bg-ink/75 px-2 py-1 text-xs font-medium">
              {person.name} · Interviewer
            </span>
            {selfTile}
          </div>
          <div>
            <p className="eyebrow text-highlight">Ready when you are</p>
            <h1 className="mt-3 text-4xl font-medium">{person.name} is waiting in the room</h1>
            <p className="mt-4 text-ink-muted">
              {setup.count} questions for a {setup.role} role.{" "}
              {voiceOn
                ? `${person.name} will speak each question. Answer with your microphone or type in the chat.`
                : "Questions appear as captions. Type your answers in the chat, or use your microphone."}
            </p>
            <div className="mt-6 flex flex-wrap items-end gap-5">
              <ControlButton
                icon={voiceOn ? <Volume2 /> : <VolumeX />}
                label={voiceOn ? "Voice on" : "Voice off"}
                tone={voiceOn ? "default" : "muted"}
                aria-pressed={voiceOn}
                onClick={toggleVoice}
              />
              <ControlButton
                icon={cameraOn ? <Video /> : <VideoOff />}
                label={cameraOn ? "Camera on" : "Camera off"}
                tone={cameraOn ? "default" : "muted"}
                aria-pressed={cameraOn}
                onClick={() => void toggleCamera()}
              />
            </div>
            <Button size="lg" className="mt-8 h-12 px-7 text-base" onClick={join}>
              Join interview
            </Button>
            <p className="mt-4 text-sm text-ink-muted">Your camera is only shown to you. It's never recorded or saved.</p>
          </div>
        </main>
      </div>
    );
  }

  const micLabel = transcribing ? "Sending…" : recorder.state === "recording" ? `Send · ${formatClock(recorder.seconds)}` : "Answer";
  const canAnswer = !progress.allAnswered && !working && interview.status !== "error" && !finish.isPending;

  return (
    <div className="flex h-dvh flex-col bg-ink text-ink-foreground">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 px-4">
        <Brand />
        <div className="flex min-w-0 items-center gap-3">
          <p className="hidden min-w-0 truncate text-sm text-ink-muted sm:block">{setup.role}</p>
          <div
            className="flex items-center gap-2 rounded-full bg-ink-soft px-3 py-1.5"
            role="status"
            aria-label={`Question ${progress.questionNumber} of ${setup.count}`}
          >
            <span className="font-mono text-xs">
              Question {progress.questionNumber} of {setup.count}
            </span>
            <span className="flex gap-1" aria-hidden="true">
              {Array.from({ length: setup.count }, (_, i) => (
                <span key={i} className={cn("size-1.5 rounded-full", i < progress.answered ? "bg-highlight" : "bg-ink-foreground/25")} />
              ))}
            </span>
          </div>
        </div>
      </header>

      <main className={cn("grid min-h-0 flex-1 gap-3 px-3", panelOpen ? "grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-1" : "grid-rows-1")}>
        <section
          className={cn(
            "relative overflow-hidden rounded-2xl bg-ink-soft ring-2 transition-shadow",
            interviewerTalking ? "ring-highlight" : "ring-transparent",
            panelOpen ? "aspect-video max-h-[42dvh] w-full lg:aspect-auto lg:max-h-none" : "",
          )}
          aria-label={`${person.name}, your interviewer`}
        >
          <img src={INTERVIEWER_PORTRAITS[setup.interviewer]} alt="" className="absolute inset-0 size-full object-cover" />
          <span className="absolute left-3 top-3 flex items-center gap-2 rounded-md bg-ink/75 px-2 py-1 text-xs font-medium">
            {interviewerTalking && <VoiceBars className="text-highlight" />}
            {person.name} · Interviewer
          </span>
          {selfTile}
          <div className="absolute inset-x-3 bottom-3 flex justify-center" aria-live="polite">
            {interview.status === "submitted" || speaker.state === "loading" ? (
              <p className="rounded-xl bg-ink/80 px-4 py-2.5 text-sm backdrop-blur-sm">
                <Shimmer>{interview.status === "submitted" ? `${person.name} is thinking…` : `${person.name} is about to speak…`}</Shimmer>
              </p>
            ) : lastInterviewerMessage ? (
              <p className="max-h-[45%] max-w-3xl overflow-y-auto rounded-xl bg-ink/80 px-4 py-3 text-sm leading-relaxed backdrop-blur-sm sm:text-base">
                {lastInterviewerMessage.content}
              </p>
            ) : null}
          </div>
        </section>

        {panelOpen && (
          <aside className="flex min-h-0 flex-col overflow-hidden rounded-2xl bg-card text-card-foreground" aria-label="Chat">
            <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
              <h2 className="font-sans text-sm font-semibold tracking-normal">Chat</h2>
              <span className="eyebrow text-muted-foreground">Saved with your interview</span>
            </div>
            <Conversation className="min-h-0">
              <ConversationContent className="gap-5 p-4">
                {interview.messages.map((message) => (
                  <Message key={message.id} from={message.role}>
                    {message.role === "assistant" && (
                      <span className="eyebrow text-muted-foreground">{person.name}</span>
                    )}
                    <MessageContent className="text-[0.9375rem] leading-relaxed group-[.is-user]:rounded-2xl group-[.is-user]:rounded-br-sm group-[.is-user]:bg-ink group-[.is-user]:text-ink-foreground">
                      {message.role === "assistant" ? (
                        <MessageResponse>{message.content}</MessageResponse>
                      ) : (
                        <p className="whitespace-pre-wrap">{message.content}</p>
                      )}
                    </MessageContent>
                    {message.role === "assistant" && voiceOn && message.id === lastInterviewerMessage?.id && !working && (
                      <button
                        type="button"
                        onClick={() => void speaker.speak(message.id, message.content)}
                        className="flex w-fit cursor-pointer items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground focus-visible:outline-hidden focus-visible:underline"
                      >
                        <RotateCcw className="size-3" /> Hear it again
                      </button>
                    )}
                  </Message>
                ))}
                {interview.status === "submitted" && (
                  <Message from="assistant">
                    <Shimmer className="text-sm">{`${person.name} is thinking…`}</Shimmer>
                  </Message>
                )}
                {interview.status === "error" && interview.error && (
                  <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
                    <p>{aiErrorMessage(interview.error)}</p>
                    <Button size="sm" variant="outline" className="mt-3" onClick={() => void interview.retry()}>
                      <RotateCcw /> Try again
                    </Button>
                  </div>
                )}
              </ConversationContent>
              <ConversationScrollButton />
            </Conversation>

            <div className="shrink-0 border-t border-border p-3">
              {progress.closed ? (
                <div className="grid gap-2 p-1 text-center">
                  <p className="text-sm text-muted-foreground">That's every question answered.</p>
                  <Button size="lg" disabled={finish.isPending} onClick={handleFinish}>
                    {finish.isPending ? <Loader2 className="animate-spin" /> : null}
                    {finish.isPending ? "Writing your feedback…" : "Get my feedback"}
                  </Button>
                </div>
              ) : (
                <PromptInput
                  onSubmit={(message) => {
                    if (!message.text.trim()) return Promise.reject(new Error("empty"));
                    return sendAnswer(message.text) ? undefined : Promise.reject(new Error("busy"));
                  }}
                >
                  <PromptInputTextarea
                    ref={textareaRef}
                    autoFocus
                    maxLength={ANSWER_MAX}
                    disabled={finish.isPending}
                    aria-label="Your answer"
                    placeholder={progress.allAnswered ? "Interview finished" : "Type your answer…"}
                  />
                  <PromptInputFooter className="justify-between">
                    <span className="pl-1 text-xs text-muted-foreground">Enter to send · Shift+Enter for a new line</span>
                    <PromptInputSubmit
                      status={interview.status === "ready" ? "ready" : interview.status}
                      disabled={!canAnswer || recorder.state === "recording" || transcribing}
                      aria-label="Send answer"
                    />
                  </PromptInputFooter>
                </PromptInput>
              )}
            </div>
          </aside>
        )}
      </main>

      <footer className="flex shrink-0 items-start justify-center gap-4 px-3 py-3 sm:gap-6">
        <ControlButton
          wide
          icon={
            transcribing ? (
              <Loader2 className="animate-spin" />
            ) : recorder.state === "recording" ? (
              <>
                <Send /> Send answer
              </>
            ) : (
              <>
                <Mic /> Speak
              </>
            )
          }
          label={micLabel}
          tone={recorder.state === "recording" ? "danger" : "active"}
          disabled={!canAnswer || transcribing}
          onClick={() => void toggleRecording()}
        />
        <ControlButton
          icon={voiceOn ? <Volume2 /> : <VolumeX />}
          label={voiceOn ? "Voice on" : "Voice off"}
          tone={voiceOn ? "default" : "muted"}
          aria-pressed={voiceOn}
          onClick={toggleVoice}
        />
        <ControlButton
          icon={cameraOn ? <Video /> : <VideoOff />}
          label={cameraOn ? "Camera on" : "Camera off"}
          tone={cameraOn ? "default" : "muted"}
          aria-pressed={cameraOn}
          onClick={() => void toggleCamera()}
        />
        <ControlButton
          icon={<MessageSquareText />}
          label="Chat"
          tone={panelOpen ? "default" : "muted"}
          aria-pressed={panelOpen}
          onClick={() => setPanelOpen(!panelOpen)}
        />
        <ControlButton
          icon={<PhoneOff />}
          label="End"
          tone="danger"
          disabled={finish.isPending}
          onClick={() => setConfirmEnd(true)}
        />
      </footer>

      <AlertDialog open={confirmEnd} onOpenChange={setConfirmEnd}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End the interview?</AlertDialogTitle>
            <AlertDialogDescription>
              {progress.answered > 0
                ? `You've answered ${progress.answered} of ${setup.count} questions. You'll get feedback on the answers you gave.`
                : "You haven't answered a question yet, so there's nothing to give feedback on. This interview won't be saved."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep going</AlertDialogCancel>
            {progress.answered > 0 ? (
              <AlertDialogAction onClick={handleFinish}>End and get feedback</AlertDialogAction>
            ) : (
              <AlertDialogAction
                onClick={() => {
                  leaveCall();
                  void navigate({ to: "/dashboard" });
                }}
              >
                Leave
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {finish.isPending && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-ink/90 px-6 text-center backdrop-blur-sm" role="status">
          <Loader2 className="size-8 animate-spin text-highlight" />
          <p className="font-display text-3xl">Writing your feedback…</p>
          <p className="max-w-sm text-ink-muted">Going through each answer to find where it went wrong and how to fix it. This takes a few seconds.</p>
        </div>
      )}
    </div>
  );
}
