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

/* ─── Ishihara plate simulation ─── */
interface PlateProps {
  plateNumber: number;
  bgGradient: string;
  dotColors: string[];
  hiddenNumber: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}

function IshiharaPlate({ plateNumber, bgGradient, dotColors, hiddenNumber, options, value, onChange }: PlateProps) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-gray-700">Placa {plateNumber}: Qual número você vê?</p>
      <div className="flex justify-center">
        <div
          className="w-48 h-48 rounded-full flex items-center justify-center relative overflow-hidden"
          style={{ background: bgGradient }}
        >
          {/* dot pattern overlay */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `radial-gradient(circle 4px, ${dotColors[0]} 60%, transparent 60%), radial-gradient(circle 3px, ${dotColors[1]} 60%, transparent 60%)`,
              backgroundSize: "12px 12px, 18px 18px",
              backgroundPosition: "0 0, 6px 6px",
              opacity: 0.6,
            }}
          />
          <span
            className="relative text-5xl font-black select-none"
            style={{
              color: dotColors[2] ?? dotColors[0],
              textShadow: `0 0 8px ${dotColors[2] ?? dotColors[0]}`,
              opacity: 0.75,
            }}
          >
            {hiddenNumber}
          </span>
        </div>
      </div>
      <div className="flex gap-2 justify-center">
        {options.map((opt) => (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            className={`px-5 py-2 rounded-lg border text-sm font-medium transition-colors ${
              value === opt
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-gray-200 hover:border-gray-300 text-gray-600"
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── page ─── */
export default function IshiharaPage() {
  const router = useRouter();
  const params = useParams();
  const sessionId = params.sessionId as string;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const [plate1, setPlate1] = useState("");
  const [plate2, setPlate2] = useState("");
  const [plate3, setPlate3] = useState("");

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

  const allAnswered = plate1 !== "" && plate2 !== "" && plate3 !== "";

  async function handleSubmit() {
    if (!allAnswered || !session) return;
    setSubmitting(true);
    try {
      const results = [
        { plate: 1, answer: plate1, correct: plate1 === "12" },
        { plate: 2, answer: plate2, correct: plate2 === "8" },
        { plate: 3, answer: plate3, correct: plate3 === "6" },
      ];

      await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          etapaAtual: "snellen_longe",
          respostasIshihara: JSON.stringify(results),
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
          meta: JSON.stringify({ step: "ishihara" }),
        }),
      });

      router.push(`/teste/snellen-longe/${sessionId}`);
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
        <ProgressBar current={2} total={6} />
        <p className="text-center text-xs text-gray-400 mb-6">
          Etapa 2 de 6 — Este teste avalia como você percebe algumas cores. Responda o que você realmente vê.
        </p>

        <div className="space-y-8">
          <IshiharaPlate
            plateNumber={1}
            bgGradient="radial-gradient(circle, #86efac 0%, #22c55e 50%, #166534 100%)"
            dotColors={["#f97316", "#eab308", "#c2410c"]}
            hiddenNumber="12"
            options={["12", "17", "Nenhum"]}
            value={plate1}
            onChange={setPlate1}
          />

          <IshiharaPlate
            plateNumber={2}
            bgGradient="radial-gradient(circle, #fdba74 0%, #f97316 50%, #c2410c 100%)"
            dotColors={["#22c55e", "#86efac", "#15803d"]}
            hiddenNumber="8"
            options={["8", "3", "Nenhum"]}
            value={plate2}
            onChange={setPlate2}
          />

          <IshiharaPlate
            plateNumber={3}
            bgGradient="radial-gradient(circle, #fca5a5 0%, #ef4444 40%, #22c55e 60%, #166534 100%)"
            dotColors={["#eab308", "#f59e0b", "#a16207"]}
            hiddenNumber="6"
            options={["6", "5", "Nenhum"]}
            value={plate3}
            onChange={setPlate3}
          />
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 mt-4">{error}</p>
        )}

        <button
          onClick={handleSubmit}
          disabled={!allAnswered || submitting}
          className="w-full mt-6 rounded-lg bg-blue-600 text-white py-3 text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {submitting ? "Salvando…" : "Próximo"}
        </button>
      </div>
    </div>
  );
}
