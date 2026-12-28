"use client";

import React, { useEffect, useRef, useState } from "react";

type VarkScores = Record<string, number>;
type ChatMessage = { role: "assistant" | "user"; text: string };
type RecommendationData = {
  strategies?: string[];
  tools?: string[];
  personalized_tips?: string[];
  learning_styles?: string[];
};
type FinalResult = {
  scores: VarkScores;
  dominant: string;
  confidence?: number;
  learningStyles: string[];
  recommendations: { data?: RecommendationData } | null;
};
type Phase = "quiz" | "elaborate" | "followup" | "concluded";

const VARK_KEYS = ["visual", "auditory", "reading", "kinesthetic"];

function getLearningStyles(scores: VarkScores): string[] {
  const highest = Math.max(...VARK_KEYS.map((key) => scores[key] ?? 0));
  return VARK_KEYS.filter((key) => highest - (scores[key] ?? 0) <= 10);
}

async function readResponse(response: Response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      data?.details ||
        data?.detail ||
        data?.error ||
        `Backend returned HTTP ${response.status}`,
    );
  }
  return data;
}

const ChatPopup: React.FC = () => {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("quiz");
  const [questionNumber, setQuestionNumber] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [followupsRemaining, setFollowupsRemaining] = useState(3);
  const [finalResult, setFinalResult] = useState<FinalResult | null>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    transcriptRef.current?.scrollTo({
      top: transcriptRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, finalResult, loading]);

  const addMessage = (role: ChatMessage["role"], text: string) => {
    setMessages((current) => [...current, { role, text }]);
  };

  const fetchRecommendations = async (
    scores: VarkScores,
    dominant: string,
    learningStyles: string[],
  ) => {
    const response = await fetch("/api/study-space/v1/recommendations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vark_result: { ...scores, dominant, learning_styles: learningStyles },
      }),
    });
    const data = await readResponse(response);
    if (data?.status === "error") {
      throw new Error(
        data.message || "Could not generate study recommendations.",
      );
    }
    return data;
  };

  const handleResult = async (
    result: Record<string, unknown>,
    clarificationAvailable = true,
  ) => {
    if (result.status === "low_confidence") {
      const confidence =
        typeof result.confidence === "number" ? result.confidence : 0;
      if (clarificationAvailable) {
        addMessage(
          "assistant",
          `I need one more detail before I can make a reliable profile (${confidence}% confidence). What study method helps information stick for you, and what do you usually do with it? You can mention examples like diagrams, discussion, notes, or practice.`,
        );
        setPhase("elaborate");
      } else {
        addMessage(
          "assistant",
          "I still don’t have enough detail to make a reliable profile. Your answers weren’t saved as a result. Start a new quiz and add a little more detail to each answer.",
        );
        setPhase("concluded");
      }
      return;
    }

    if (result.status === "incomplete") {
      const missing =
        (result.missing as string[] | undefined)?.join(", ") ||
        "some VARK areas";
      addMessage(
        "assistant",
        `I couldn't complete the profile (${missing}). Please start a new quiz.`,
      );
      setPhase("concluded");
      return;
    }

    if (result.status === "error") {
      addMessage(
        "assistant",
        `Could not score your answers: ${String(result.message || "Unknown error")}`,
      );
      setPhase("concluded");
      return;
    }

    if (result.status === "success" || result.status === "exists") {
      const scores = result.scores as VarkScores | undefined;
      if (!scores || typeof scores !== "object") {
        throw new Error("Backend response is missing VARK scores.");
      }
      const dominant =
        typeof result.dominant === "string" ? result.dominant : "";
      const learningStyles =
        Array.isArray(result.learning_styles) &&
        result.learning_styles.length > 0
          ? (result.learning_styles as string[])
          : getLearningStyles(scores);
      let recommendations: FinalResult["recommendations"] = null;
      try {
        recommendations = await fetchRecommendations(
          scores,
          dominant,
          learningStyles,
        );
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        addMessage(
          "assistant",
          `Your profile was saved, but recommendations could not load: ${detail}`,
        );
      }

      setFinalResult({
        scores,
        dominant,
        confidence:
          typeof result.confidence === "number" ? result.confidence : undefined,
        learningStyles,
        recommendations,
      });
      setFollowupsRemaining(3);
      addMessage(
        "assistant",
        `Your profile is ready. Your strongest learning mix is ${learningStyles
          .map((style) => style.charAt(0).toUpperCase() + style.slice(1))
          .join(
            " + ",
          )}. Ask up to 3 questions about your results or study strategies.`,
      );
      setPhase("followup");
    }
  };

  const startQuiz = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/study-space/v1/quiz/start", {
        method: "POST",
      });
      const data = await readResponse(response);
      if (!data?.session_id || typeof data.question !== "string") {
        throw new Error(
          "Backend response is missing the quiz session or first question.",
        );
      }
      setSessionId(data.session_id);
      setQuestionNumber(1);
      setTotalQuestions(
        typeof data.total_questions === "number" ? data.total_questions : 5,
      );
      setFollowupsRemaining(
        typeof data.max_followups === "number" ? data.max_followups : 3,
      );
      addMessage("assistant", data.question);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      addMessage("assistant", `Couldn't start the quiz: ${detail}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    const userText = message.trim();
    if (!userText || loading) return;
    addMessage("user", userText);
    setMessage("");
    setLoading(true);

    try {
      if (["quit", "exit"].includes(userText.toLowerCase())) {
        addMessage(
          "assistant",
          "Thanks for spending time with Study Space. Good luck with your next study session!",
        );
        setPhase("concluded");
        return;
      }

      if (
        phase === "elaborate" &&
        ["done", "finished"].includes(userText.toLowerCase())
      ) {
        addMessage(
          "assistant",
          "No problem. Your quiz is paused without a result. Start a new quiz whenever you're ready.",
        );
        setPhase("concluded");
        return;
      }

      if (!sessionId) {
        throw new Error(
          "Your quiz session is missing. Start a new session and try again.",
        );
      }

      if (phase === "quiz") {
        const response = await fetch("/api/study-space/v1/quiz/answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: sessionId, answer: userText }),
        });
        const data = await readResponse(response);
        if (!data?.status || (!data.result && data.status !== "in_progress")) {
          throw new Error(
            "Backend returned an incomplete quiz answer response.",
          );
        }

        if (data.status === "in_progress") {
          setQuestionNumber(data.question_number);
          setTotalQuestions(data.total_questions ?? totalQuestions);
          addMessage("assistant", data.question);
        } else {
          await handleResult(data.result, data.clarification_available);
        }
        return;
      }

      if (phase === "elaborate") {
        const response = await fetch("/api/study-space/v1/quiz/elaborate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: sessionId, answer: userText }),
        });
        const data = await readResponse(response);
        await handleResult(data.result, data.clarification_available);
        return;
      }

      if (phase === "followup") {
        if (["done", "finished"].includes(userText.toLowerCase())) {
          addMessage(
            "assistant",
            "Thanks for exploring your learning profile. Your results and tips are ready above.",
          );
          setPhase("concluded");
          return;
        }

        const response = await fetch("/api/study-space/v1/quiz/followup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: sessionId, question: userText }),
        });
        const data = await readResponse(response);
        setFollowupsRemaining(
          typeof data.followups_remaining === "number"
            ? data.followups_remaining
            : Math.max(0, followupsRemaining - 1),
        );
        addMessage(
          "assistant",
          data.answer || "I couldn't generate an answer right now.",
        );
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      addMessage("assistant", `Couldn't connect to the backend: ${detail}`);
    } finally {
      setLoading(false);
    }
  };

  const resetSession = () => {
    setSessionId(null);
    setMessages([]);
    setPhase("quiz");
    setQuestionNumber(0);
    setTotalQuestions(5);
    setFollowupsRemaining(3);
    setMessage("");
    setFinalResult(null);
  };

  const progress = totalQuestions
    ? Math.min((questionNumber / totalQuestions) * 100, 100)
    : 0;

  return (
    <section aria-labelledby="quiz-title" className="mx-auto w-full max-w-5xl">
      <div className="mb-5 text-left sm:mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-200/80">
          Your personal study map
        </p>
        <h2
          id="quiz-title"
          className="mt-2 text-2xl font-semibold text-white sm:text-3xl"
        >
          Find your learning mix
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
          Five thoughtful prompts turn your real study habits into practical
          ideas—not a fixed label.
        </p>
      </div>

      <div className="overflow-hidden rounded-3xl border border-white/10 bg-slate-950/70 text-left shadow-[0_24px_80px_rgba(4,8,28,0.5)] backdrop-blur-xl">
        <div className="flex flex-col gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div>
            <p className="text-sm font-semibold text-white">
              Study Space guide
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Private, focused, and built around your answers
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-slate-300">
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">
              5 questions
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">
              About 2 minutes
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">
              Mixed styles welcome
            </span>
          </div>
        </div>

        {(phase === "quiz" || phase === "elaborate") && questionNumber > 0 && (
          <div className="px-4 pt-5 sm:px-7">
            <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
              <span>
                {phase === "elaborate"
                  ? "One quick clarification"
                  : "Your progress"}
              </span>
              <span>
                {questionNumber} of {totalQuestions}
              </span>
            </div>
            <div
              aria-label={`Question ${questionNumber} of ${totalQuestions}`}
              aria-valuemax={totalQuestions}
              aria-valuemin={0}
              aria-valuenow={questionNumber}
              className="h-1.5 overflow-hidden rounded-full bg-white/10"
              role="progressbar"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-violet-400 transition-[width] duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <div
          aria-live="polite"
          className="max-h-[34rem] min-h-64 space-y-4 overflow-y-auto px-4 py-5 sm:min-h-80 sm:px-7 sm:py-7"
          ref={transcriptRef}
          role="log"
        >
          {messages.length === 0 && (
            <div className="grid gap-6 py-3 sm:grid-cols-[1.2fr_0.8fr] sm:items-center">
              <div>
                <p className="text-xl font-medium text-white">
                  A better study rhythm starts with noticing.
                </p>
                <p className="mt-3 text-sm leading-6 text-slate-300">
                  Share what actually helps you understand, remember, and use
                  new ideas. Your results will reflect your strongest
                  combination of visual, auditory, reading, and hands-on
                  approaches.
                </p>
              </div>
              <div className="rounded-2xl border border-violet-300/15 bg-violet-300/[0.06] p-4">
                <p className="text-sm font-medium text-violet-100">
                  A small note
                </p>
                <p className="mt-2 text-xs leading-5 text-slate-300">
                  People often use more than one way to learn. Treat your
                  profile as a flexible starting point.
                </p>
              </div>
            </div>
          )}

          {messages.map((item, index) => (
            <div
              key={`${item.role}-${index}`}
              className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-4 py-3 sm:max-w-[82%] ${
                  item.role === "user"
                    ? "rounded-br-md bg-violet-400/20 text-violet-50"
                    : "rounded-bl-md border border-white/[0.07] bg-white/[0.045] text-slate-200"
                }`}
              >
                <p className="whitespace-pre-wrap text-sm leading-6">
                  {item.text}
                </p>
              </div>
            </div>
          ))}

          {finalResult && (
            <div className="rounded-2xl border border-cyan-200/15 bg-gradient-to-br from-cyan-300/[0.08] to-violet-300/[0.08] p-4 sm:p-6">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-100/80">
                    Your profile
                  </p>
                  <h3 className="mt-1 text-xl font-semibold text-white">
                    {finalResult.learningStyles
                      .map(
                        (style) =>
                          style.charAt(0).toUpperCase() + style.slice(1),
                      )
                      .join(" + ")}{" "}
                    learner
                  </h3>
                  <p className="mt-1 text-xs text-slate-300">
                    {finalResult.learningStyles.length > 1
                      ? "A blended profile: combine these approaches when you study."
                      : `${finalResult.dominant} is your strongest signal; other approaches can still help.`}
                  </p>
                </div>
                {finalResult.confidence !== undefined && (
                  <span className="w-fit rounded-full border border-white/10 bg-slate-950/30 px-3 py-1.5 text-xs text-slate-300">
                    Profile confidence {finalResult.confidence}%
                  </span>
                )}
              </div>

              <div className="mt-5 space-y-3">
                {VARK_KEYS.map((key) => {
                  const score = Math.max(
                    0,
                    Math.min(100, finalResult.scores[key] ?? 0),
                  );
                  return (
                    <div
                      key={key}
                      className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-3"
                    >
                      <span className="text-xs capitalize text-slate-300">
                        {key}
                      </span>
                      <div className="h-2 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-violet-400"
                          style={{ width: `${score}%` }}
                        />
                      </div>
                      <span className="text-right text-xs tabular-nums text-slate-300">
                        {score}%
                      </span>
                    </div>
                  );
                })}
              </div>

              {finalResult.recommendations?.data && (
                <div className="mt-6 grid gap-5 border-t border-white/10 pt-5 md:grid-cols-2">
                  <div>
                    <h4 className="text-sm font-semibold text-white">
                      Strategies for your whole profile
                    </h4>
                    <ul className="mt-2 space-y-2 text-sm leading-5 text-slate-300">
                      {(finalResult.recommendations.data.personalized_tips
                        ?.length
                        ? finalResult.recommendations.data.personalized_tips
                        : finalResult.recommendations.data.strategies || []
                      )
                        .slice(0, 4)
                        .map((tip, index) => (
                          <li key={`${index}-${tip}`} className="flex gap-2">
                            <span className="text-cyan-200" aria-hidden="true">
                              ✦
                            </span>
                            <span>{tip}</span>
                          </li>
                        ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-white">
                      Helpful tools
                    </h4>
                    <p className="mt-2 text-sm leading-5 text-slate-300">
                      {(finalResult.recommendations.data.tools || []).join(
                        " · ",
                      ) || "Try a mix of notes, audio, visuals, and practice."}
                    </p>
                    <p className="mt-4 text-xs leading-5 text-slate-400">
                      Use these as experiments. Keep what works for the topic
                      and moment.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {loading && (
            <p className="text-sm text-slate-400" role="status">
              Thinking through your answers…
            </p>
          )}
          {phase === "followup" && followupsRemaining > 0 && (
            <p className="text-xs text-slate-400">
              {followupsRemaining}{" "}
              {followupsRemaining === 1 ? "question" : "questions"} left for
              this profile.
            </p>
          )}
          {phase === "followup" && followupsRemaining === 0 && (
            <p className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-300">
              That’s the end of this profile’s chat. Your results and study tips
              are ready above.
            </p>
          )}
          {phase === "concluded" && messages.length > 0 && (
            <p className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-slate-400">
              This session has ended. Start a new session whenever you’re ready.
            </p>
          )}
        </div>

        <div className="border-t border-white/10 bg-slate-950/40 p-4 sm:px-7 sm:py-5">
          {messages.length === 0 ? (
            <button
              className="w-full rounded-xl bg-gradient-to-r from-cyan-200 to-violet-300 px-5 py-3.5 text-sm font-semibold text-slate-950 transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
              disabled={loading}
              onClick={startQuiz}
              type="button"
            >
              {loading ? "Starting…" : "Begin the quiz"}
            </button>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="min-w-0 flex-1">
                <label className="sr-only" htmlFor="study-space-answer">
                  Your answer
                </label>
                <textarea
                  id="study-space-answer"
                  className="min-h-12 w-full resize-y rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm leading-5 text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-200/50 focus:ring-2 focus:ring-cyan-200/10 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={
                    loading ||
                    phase === "concluded" ||
                    (phase === "followup" && followupsRemaining === 0)
                  }
                  maxLength={1200}
                  onChange={(event) => setMessage(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey && !loading) {
                      event.preventDefault();
                      void handleSend();
                    }
                  }}
                  placeholder={
                    phase === "followup"
                      ? "Ask about your profile or study tips…"
                      : phase === "elaborate"
                        ? "Add one detail, or type “done” to stop…"
                        : phase === "concluded"
                          ? "This session has ended."
                          : "Share your answer… (Shift + Enter for a new line)"
                  }
                  value={message}
                />
                <p className="mt-1 text-right text-[11px] text-slate-500">
                  {message.length}/1200
                </p>
              </div>
              <button
                className="rounded-xl bg-gradient-to-r from-cyan-200 to-violet-300 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:self-start"
                disabled={
                  loading ||
                  !message.trim() ||
                  phase === "concluded" ||
                  (phase === "followup" && followupsRemaining === 0)
                }
                onClick={() => void handleSend()}
                type="button"
              >
                Send
              </button>
            </div>
          )}

          <button
            className="mt-3 w-full rounded-xl border border-white/10 px-4 py-2.5 text-xs font-medium text-slate-300 transition hover:border-white/25 hover:bg-white/[0.04] sm:w-auto"
            disabled={loading}
            onClick={resetSession}
            type="button"
          >
            Start a new session
          </button>
        </div>
      </div>
    </section>
  );
};

export default ChatPopup;
