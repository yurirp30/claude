"use client";

import { useRouter, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, AlertCircle, ClipboardList } from "lucide-react";

interface SessionData {
  id: string;
  tenantId: string;
  leadId: string;
  etapaAtual: string;
  respostasVisagismo?: string;
}

interface Question {
  id: string;
  label: string;
  options: { value: string; label: string }[];
}

const questions: Question[] = [
  {
    id: "estilo",
    label: "Qual seu estilo preferido?",
    options: [
      {
        value: "discreto",
        label: "Discreto - Prefiro algo que não chame muita atenção",
      },
      {
        value: "marcante",
        label: "Marcante - Gosto que os óculos sejam um destaque",
      },
    ],
  },
  {
    id: "cores",
    label: "Quais cores você mais usa no dia a dia?",
    options: [
      { value: "neutras", label: "Neutras (preto, branco, cinza, bege)" },
      { value: "coloridas", label: "Coloridas (azul, vermelho, verde, etc)" },
    ],
  },
  {
    id: "formato",
    label: "Tem preferência por formato de armação?",
    options: [
      { value: "quadrado", label: "Quadrado/Angular" },
      { value: "redondo", label: "Redondo/Oval" },
      { value: "tanto_faz", label: "Tanto faz" },
    ],
  },
];

export default function VisagismoPerguntasPage() {
  const router = useRouter();
  const params = useParams();
  const sessionId = params.sessionId as string;

  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    async function fetchSession() {
      try {
        const res = await fetch(`/api/sessions/${sessionId}`);
        if (!res.ok) throw new Error("Sessão não encontrada");
        const data = await res.json();
        setSession(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao carregar sessão");
      } finally {
        setLoading(false);
      }
    }
    fetchSession();
  }, [sessionId]);

  const allAnswered = questions.every((q) => answers[q.id]);

  const handleSelect = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = async () => {
    if (!allAnswered || !session) return;

    setSubmitting(true);
    setError(null);

    try {
      // Parse existing visagismo data (contains fotoUrl from upload step)
      let existing: Record<string, unknown> = {};
      if (session.respostasVisagismo) {
        try {
          existing = JSON.parse(session.respostasVisagismo);
        } catch {
          // If parsing fails, start fresh
        }
      }

      // Merge answers with existing data
      const merged = {
        ...existing,
        estilo: answers.estilo,
        cores: answers.cores,
        formato: answers.formato,
      };

      // Update session
      const patchRes = await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          etapaAtual: "visagismo_resultado",
          respostasVisagismo: JSON.stringify(merged),
        }),
      });
      if (!patchRes.ok) throw new Error("Falha ao salvar respostas");

      // Post step_completed event
      await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          type: "step_completed",
          meta: {
            step: "visagismo_perguntas",
            answers: merged,
          },
        }),
      });

      // Navigate to result page
      router.push(`/visagismo/resultado/${sessionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar respostas");
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error && !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white rounded-xl shadow-md p-8 max-w-md text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Erro</h2>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 mb-4">
            <ClipboardList className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Personalização
          </h1>
          <p className="text-gray-600 text-sm leading-relaxed">
            Últimas perguntas para personalizar a recomendação de armação ideal
            para você.
          </p>
        </div>

        {/* Questions Card */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-6">
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-green-500 text-white text-xs font-bold">
              ✓
            </div>
            <span className="text-sm font-medium text-green-600">Foto</span>
            <div className="flex-1 h-px bg-green-400 mx-2" />
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold">
              2
            </div>
            <span className="text-sm font-medium text-gray-700">
              Perguntas
            </span>
            <div className="flex-1 h-px bg-gray-200 mx-2" />
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-gray-200 text-gray-400 text-xs font-bold">
              3
            </div>
            <span className="text-sm text-gray-400">Resultado</span>
          </div>

          {/* Questions */}
          <div className="space-y-8">
            {questions.map((question, qIndex) => (
              <div key={question.id}>
                <h3 className="text-sm font-semibold text-gray-800 mb-3">
                  {qIndex + 1}. {question.label}
                </h3>
                <div className="space-y-2">
                  {question.options.map((option) => {
                    const isSelected = answers[question.id] === option.value;
                    return (
                      <label
                        key={option.value}
                        className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all duration-150 ${
                          isSelected
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-100 hover:border-gray-200 hover:bg-gray-50"
                        }`}
                      >
                        <input
                          type="radio"
                          name={question.id}
                          value={option.value}
                          checked={isSelected}
                          onChange={() =>
                            handleSelect(question.id, option.value)
                          }
                          className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                        />
                        <span
                          className={`text-sm ${
                            isSelected
                              ? "text-blue-800 font-medium"
                              : "text-gray-700"
                          }`}
                        >
                          {option.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Error message */}
          {error && (
            <div className="mt-4 flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-lg p-3">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Submit button */}
          <button
            onClick={handleSubmit}
            disabled={!allAnswered || submitting}
            className={`w-full mt-8 py-3 px-6 rounded-xl font-semibold text-white text-sm transition-all duration-200 flex items-center justify-center gap-2 ${
              !allAnswered || submitting
                ? "bg-gray-300 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700 active:scale-[0.98] shadow-md hover:shadow-lg"
            }`}
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Salvando...
              </>
            ) : (
              "Ver Resultado"
            )}
          </button>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-gray-400 mt-6">
          Etapa 2 de 3 — Suas respostas ajudam a personalizar a recomendação.
        </p>
      </div>
    </div>
  );
}
