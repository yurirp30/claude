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

export default function SnellenLongePage() {
  const router = useRouter();
  const params = useParams();
  const sessionId = params.sessionId as string;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const [dificuldades, setDificuldades] = useState<string[]>([]);
  const [input, setInput] = useState("");

  const dificuldadeOptions = [
    "Cinema/Teatro",
    "Escola/Trabalho",
    "TV",
    "Placas/Outdoor",
    "Rua/Ônibus",
    "Nenhum",
  ];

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

  function toggleDificuldade(opt: string) {
    if (opt === "Nenhum") {
      setDificuldades((prev) => (prev.includes("Nenhum") ? [] : ["Nenhum"]));
      return;
    }
    setDificuldades((prev) => {
      const without = prev.filter((v) => v !== "Nenhum");
      return without.includes(opt) ? without.filter((v) => v !== opt) : [...without, opt];
    });
  }

  const allAnswered = dificuldades.length > 0 && input.trim().length > 0;

  async function handleSubmit() {
    if (!allAnswered || !session) return;
    setSubmitting(true);
    try {
      const normalized = input.toUpperCase().replace(/\s/g, "");
      const acertou = normalized === "TOZ";

      await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          etapaAtual: "snellen_perto",
          respostasSnellenLonge: JSON.stringify({
            dificuldades,
            input: input.trim(),
            gabarito: "TOZ",
            acertou,
          }),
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
          meta: JSON.stringify({ step: "snellen_longe" }),
        }),
      });

      router.push(`/teste/snellen-perto/${sessionId}`);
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
        <ProgressBar current={3} total={6} />
        <p className="text-center text-xs text-gray-400 mb-6">
          Etapa 3 de 6 — Vamos avaliar sua visão para longe. Posicione-se a 3 metros da tela.
        </p>

        {/* Dificuldades */}
        <fieldset className="space-y-2 mb-6">
          <legend className="text-sm font-medium text-gray-700">
            Em quais ambientes você tem maior dificuldade?
          </legend>
          <div className="grid grid-cols-2 gap-1.5">
            {dificuldadeOptions.map((opt) => (
              <label
                key={opt}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer text-sm transition-colors ${
                  dificuldades.includes(opt)
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <input
                  type="checkbox"
                  checked={dificuldades.includes(opt)}
                  onChange={() => toggleDificuldade(opt)}
                  className="accent-blue-600"
                />
                {opt}
              </label>
            ))}
          </div>
        </fieldset>

        {/* Snellen chart */}
        <div className="bg-white border-2 border-gray-200 rounded-xl p-6 mb-4 text-center font-mono select-none">
          <p className="text-6xl font-bold text-gray-900 leading-tight">E</p>
          <p className="text-5xl font-bold text-gray-900 leading-tight mt-1">F P</p>
          <p className="text-4xl font-bold text-gray-900 leading-tight mt-1 text-blue-600">
            T O Z
          </p>
          <p className="text-3xl font-bold text-gray-900 leading-tight mt-1">L P E D</p>
          <p className="text-2xl font-bold text-gray-900 leading-tight mt-1">P E C F D</p>
        </div>

        <p className="text-sm text-gray-600 mb-2 text-center">
          <span className="inline-block bg-blue-100 text-blue-700 rounded px-2 py-0.5 text-xs font-medium">
            ↑ Linha destacada
          </span>{" "}
          Digite as letras da linha 3 (da esquerda para a direita):
        </p>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ex: TOZ"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-center uppercase tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
        />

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
