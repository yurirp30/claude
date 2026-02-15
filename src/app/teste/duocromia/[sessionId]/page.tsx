"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";

function ProgressBar({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center justify-center gap-1 mb-2">
      {Array.from({ length: total }, (_, i) => {
        const step = i + 1;
        const done = step <= current;
        return (
          <div key={step} className="flex items-center gap-1">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                done ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-500"
              }`}
            >
              {step}
            </div>
            {step < total && (
              <div className={`w-6 h-0.5 ${step < current ? "bg-blue-600" : "bg-gray-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent" />
    </div>
  );
}

export default function DuocromiaPage() {
  const router = useRouter();
  const params = useParams();
  const sessionId = params.sessionId as string;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const [resposta, setResposta] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/sessions/${sessionId}`);
        if (!res.ok) throw new Error();
        setSession(await res.json());
      } catch {
        setError("Sessão não encontrada.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [sessionId]);

  const allAnswered = resposta !== "";

  async function handleSubmit() {
    if (!allAnswered || !session) return;
    setSubmitting(true);
    try {
      const mapped =
        resposta === "Verde (esquerda)"
          ? "verde"
          : resposta === "Vermelho (direita)"
          ? "vermelho"
          : "igual";

      await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          etapaAtual: "resultado",
          respostasDuocromia: JSON.stringify({ resposta: mapped }),
        }),
      });

      await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: session.tenantId,
          leadId: session.leadId,
          sessionId: session.id,
          type: "step_completed",
          meta: JSON.stringify({ step: "duocromia" }),
        }),
      });

      router.push(`/teste/resultado/${sessionId}`);
    } catch {
      setError("Erro ao salvar. Tente novamente.");
      setSubmitting(false);
    }
  }

  if (loading) return <Spinner />;
  if (error && !session) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <p className="text-lg font-semibold text-gray-700">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 px-4 py-8">
      <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 max-w-lg w-full">
        <p className="text-center text-xl font-bold text-blue-600 tracking-tight mb-1">Optilead</p>
        <ProgressBar current={5} total={6} />
        <p className="text-center text-xs text-gray-400 mb-6">
          Etapa 5 de 6 — Compare os dois lados e escolha qual parece mais confortável para seus olhos.
        </p>

        {/* Duochrome test */}
        <div className="rounded-xl overflow-hidden border-2 border-gray-200 mb-6">
          <div className="flex h-48">
            {/* Green side */}
            <div
              className="flex-1 flex items-center justify-center"
              style={{ backgroundColor: "#22c55e" }}
            >
              <span className="text-5xl font-black text-black select-none tracking-widest">
                A O
              </span>
            </div>
            {/* Red side */}
            <div
              className="flex-1 flex items-center justify-center"
              style={{ backgroundColor: "#ef4444" }}
            >
              <span className="text-5xl font-black text-black select-none tracking-widest">
                A O
              </span>
            </div>
          </div>
          <div className="flex text-xs text-gray-500 font-medium">
            <div className="flex-1 text-center py-1 bg-green-50">Verde</div>
            <div className="flex-1 text-center py-1 bg-red-50">Vermelho</div>
          </div>
        </div>

        <p className="text-sm font-medium text-gray-700 mb-3">
          Em qual lado as letras parecem mais nítidas ou confortáveis?
        </p>

        <div className="space-y-2 mb-4">
          {["Verde (esquerda)", "Vermelho (direita)", "Igual"].map((opt) => (
            <label
              key={opt}
              className={`flex items-center gap-2 rounded-lg border px-4 py-3 cursor-pointer text-sm transition-colors ${
                resposta === opt
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <input
                type="radio"
                name="duocromia"
                checked={resposta === opt}
                onChange={() => setResposta(opt)}
                className="accent-blue-600"
              />
              {opt}
            </label>
          ))}
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 mt-2">{error}</p>
        )}

        <button
          onClick={handleSubmit}
          disabled={!allAnswered || submitting}
          className="w-full mt-4 rounded-lg bg-blue-600 text-white py-3 text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {submitting ? "Salvando…" : "Próximo"}
        </button>
      </div>
    </div>
  );
}
