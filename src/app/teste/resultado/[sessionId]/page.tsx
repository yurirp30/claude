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

/* ─── score calculation ─── */
function calculateResults(session: any) {
  let score = 0;

  /* Ishihara */
  let ishiharaAcertos = 0;
  let ishiharaResults: any[] = [];
  try {
    ishiharaResults = JSON.parse(session.respostasIshihara ?? "[]");
    ishiharaAcertos = ishiharaResults.filter((r: any) => r.correct).length;
    const ishiharaErros = ishiharaResults.length - ishiharaAcertos;
    if (ishiharaErros >= 2) score += 2;
  } catch {}

  /* Snellen Longe */
  let snellenLongeAcertou = false;
  try {
    const sl = JSON.parse(session.respostasSnellenLonge ?? "{}");
    snellenLongeAcertou = sl.acertou === true;
    if (!snellenLongeAcertou) score += 2;
  } catch {}

  /* Snellen Perto */
  let snellenPertoAcertou = false;
  try {
    const sp = JSON.parse(session.respostasSnellenPerto ?? "{}");
    snellenPertoAcertou = sp.acertou === true;
    if (!snellenPertoAcertou) score += 2;
  } catch {}

  /* Duocromia */
  let duocromiaResposta = "";
  try {
    const dc = JSON.parse(session.respostasDuocromia ?? "{}");
    duocromiaResposta = dc.resposta ?? "";
    if (duocromiaResposta !== "igual") score += 1;
  } catch {}

  /* Anamnese symptoms */
  try {
    const an = JSON.parse(session.respostasAnamnese ?? "{}");
    const sintomas: string[] = an.sintomas ?? [];
    if (
      sintomas.includes("Dor de cabeça") ||
      sintomas.includes("Tontura")
    ) {
      score += 1;
    }
  } catch {}

  /* risk level */
  let riscoNivel: "baixo" | "medio" | "alto";
  let recomendacaoConsulta: "suave" | "recomendada" | "urgente";
  if (score <= 1) {
    riscoNivel = "baixo";
    recomendacaoConsulta = "suave";
  } else if (score <= 3) {
    riscoNivel = "medio";
    recomendacaoConsulta = "recomendada";
  } else {
    riscoNivel = "alto";
    recomendacaoConsulta = "urgente";
  }

  return {
    score,
    riscoNivel,
    recomendacaoConsulta,
    ishiharaAcertos,
    ishiharaTotal: ishiharaResults.length || 3,
    snellenLongeAcertou,
    snellenPertoAcertou,
    duocromiaResposta,
  };
}

/* ─── result card ─── */
function ResultCard({
  title,
  value,
  color,
}: {
  title: string;
  value: string;
  color: "green" | "yellow" | "red" | "blue" | "gray";
}) {
  const colorClasses = {
    green: "bg-green-50 border-green-200 text-green-700",
    yellow: "bg-yellow-50 border-yellow-200 text-yellow-700",
    red: "bg-red-50 border-red-200 text-red-700",
    blue: "bg-blue-50 border-blue-200 text-blue-700",
    gray: "bg-gray-50 border-gray-200 text-gray-700",
  };
  return (
    <div className={`rounded-xl border p-4 ${colorClasses[color]}`}>
      <p className="text-xs font-medium opacity-70 mb-1">{title}</p>
      <p className="text-sm font-semibold">{value}</p>
    </div>
  );
}

/* ─── page ─── */
export default function ResultadoPage() {
  const router = useRouter();
  const params = useParams();
  const sessionId = params.sessionId as string;

  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<any>(null);
  const [results, setResults] = useState<ReturnType<typeof calculateResults> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/sessions/${sessionId}`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        setSession(data);
        const calc = calculateResults(data);
        setResults(calc);
      } catch {
        setError("Sessão não encontrada.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [sessionId]);

  /* save score once */
  useEffect(() => {
    if (!session || !results || saved) return;
    async function save() {
      try {
        await fetch(`/api/sessions/${sessionId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            etapaAtual: "visagismo_upload",
            scoreFinal: results!.score,
            riscoNivel: results!.riscoNivel,
            recomendacaoConsulta: results!.recomendacaoConsulta,
            completedAcuidade: true,
          }),
        });

        await fetch("/api/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenantId: session.tenantId,
            leadId: session.leadId,
            sessionId: session.id,
            type: "acuidade_completed",
            meta: JSON.stringify({
              score: results!.score,
              riscoNivel: results!.riscoNivel,
            }),
          }),
        });

        setSaved(true);
      } catch {
        /* silent - non-critical */
      }
    }
    save();
  }, [session, results, saved, sessionId]);

  if (loading) return <Spinner />;
  if (error || !session || !results) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <p className="text-lg font-semibold text-gray-700">{error ?? "Erro inesperado."}</p>
        </div>
      </div>
    );
  }

  const recMessages = {
    suave:
      "Seus olhos parecem saudáveis! Uma visita ao oftalmologista é sempre uma boa ideia para manter tudo em dia.",
    recomendada:
      "Identificamos alguns pontos de atenção. Recomendamos agendar uma consulta com um oftalmologista em breve.",
    urgente:
      "Nosso teste identificou sinais importantes. É muito recomendável que você consulte um oftalmologista o mais rápido possível.",
  };

  const recColors = {
    suave: "bg-green-50 border-green-300 text-green-800",
    recomendada: "bg-yellow-50 border-yellow-300 text-yellow-800",
    urgente: "bg-red-50 border-red-300 text-red-800",
  };

  const recBadgeColors = {
    suave: "bg-green-100 text-green-700",
    recomendada: "bg-yellow-100 text-yellow-700",
    urgente: "bg-red-100 text-red-700",
  };

  const recLabels = {
    suave: "Risco Baixo",
    recomendada: "Atenção Recomendada",
    urgente: "Atenção Urgente",
  };

  /* WhatsApp message */
  const waText = encodeURIComponent(
    "Olá! Fiz o teste de acuidade visual pelo Optilead e gostaria de agendar uma consulta."
  );
  /* use a placeholder phone - in production, tenant phone would be used */
  const waLink = `https://wa.me/?text=${waText}`;

  const duocromiaLabel =
    results.duocromiaResposta === "verde"
      ? "Verde mais nítido"
      : results.duocromiaResposta === "vermelho"
      ? "Vermelho mais nítido"
      : "Ambos iguais";

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 px-4 py-8">
      <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 max-w-lg w-full">
        <p className="text-center text-xl font-bold text-blue-600 tracking-tight mb-1">Optilead</p>
        <ProgressBar current={6} total={6} />
        <h1 className="text-center text-lg font-bold text-gray-800 mt-2 mb-4">Seu Resultado</h1>

        {/* result cards grid */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <ResultCard
            title="Cores (Ishihara)"
            value={`${results.ishiharaAcertos}/${results.ishiharaTotal} acertos`}
            color={results.ishiharaAcertos === results.ishiharaTotal ? "green" : "red"}
          />
          <ResultCard
            title="Visão de Longe"
            value={results.snellenLongeAcertou ? "Acertou" : "Errou"}
            color={results.snellenLongeAcertou ? "green" : "red"}
          />
          <ResultCard
            title="Visão de Perto"
            value={results.snellenPertoAcertou ? "Acertou" : "Errou"}
            color={results.snellenPertoAcertou ? "green" : "red"}
          />
          <ResultCard
            title="Conforto Visual"
            value={duocromiaLabel}
            color={results.duocromiaResposta === "igual" ? "green" : "yellow"}
          />
        </div>

        {/* recommendation card */}
        <div className={`rounded-xl border-2 p-5 mb-6 ${recColors[results.recomendacaoConsulta]}`}>
          <div className="flex items-center gap-2 mb-2">
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                recBadgeColors[results.recomendacaoConsulta]
              }`}
            >
              {recLabels[results.recomendacaoConsulta]}
            </span>
            <span className="text-xs opacity-60">Score: {results.score}</span>
          </div>
          <p className="text-sm leading-relaxed">
            {recMessages[results.recomendacaoConsulta]}
          </p>
        </div>

        <p className="text-[11px] text-gray-400 text-center mb-4">
          Este teste não substitui uma consulta oftalmológica profissional.
        </p>

        {/* CTA buttons */}
        <div className="space-y-3">
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center rounded-lg bg-green-600 text-white py-3 text-sm font-semibold hover:bg-green-700 transition-colors"
          >
            Falar com a Ótica
          </a>
          <button
            onClick={() => router.push(`/visagismo/upload/${sessionId}`)}
            className="w-full rounded-lg bg-blue-600 text-white py-3 text-sm font-semibold hover:bg-blue-700 transition-colors"
          >
            Fazer Visagismo
          </button>
        </div>
      </div>
    </div>
  );
}
