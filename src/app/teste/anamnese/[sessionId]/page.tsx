"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";

/* ─── shared components ─── */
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

/* ─── question types ─── */
interface RadioQuestionProps {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}
function RadioQuestion({ label, options, value, onChange }: RadioQuestionProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-gray-700">{label}</legend>
      <div className="space-y-1.5">
        {options.map((opt) => (
          <label
            key={opt}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer text-sm transition-colors ${
              value === opt
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-gray-200 hover:border-gray-300"
            }`}
          >
            <input
              type="radio"
              name={label}
              checked={value === opt}
              onChange={() => onChange(opt)}
              className="accent-blue-600"
            />
            {opt}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface CheckboxQuestionProps {
  label: string;
  options: string[];
  value: string[];
  onChange: (v: string[]) => void;
}
function CheckboxQuestion({ label, options, value, onChange }: CheckboxQuestionProps) {
  function toggle(opt: string) {
    if (opt === "Nenhum") {
      onChange(value.includes("Nenhum") ? [] : ["Nenhum"]);
      return;
    }
    const without = value.filter((v) => v !== "Nenhum");
    if (without.includes(opt)) {
      onChange(without.filter((v) => v !== opt));
    } else {
      onChange([...without, opt]);
    }
  }
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-gray-700">{label}</legend>
      <div className="space-y-1.5">
        {options.map((opt) => (
          <label
            key={opt}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer text-sm transition-colors ${
              value.includes(opt)
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-gray-200 hover:border-gray-300"
            }`}
          >
            <input
              type="checkbox"
              checked={value.includes(opt)}
              onChange={() => toggle(opt)}
              className="accent-blue-600"
            />
            {opt}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/* ─── page ─── */
export default function AnamnesePage() {
  const router = useRouter();
  const params = useParams();
  const sessionId = params.sessionId as string;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  /* answers */
  const [ultimoExame, setUltimoExame] = useState("");
  const [usaOculos, setUsaOculos] = useState("");
  const [comoTesta, setComoTesta] = useState("");
  const [sintomas, setSintomas] = useState<string[]>([]);
  const [desconforto, setDesconforto] = useState<string[]>([]);
  const [noite, setNoite] = useState<string[]>([]);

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

  const allAnswered =
    ultimoExame !== "" &&
    usaOculos !== "" &&
    comoTesta !== "" &&
    sintomas.length > 0 &&
    desconforto.length > 0 &&
    noite.length > 0;

  async function handleSubmit() {
    if (!allAnswered || !session) return;
    setSubmitting(true);
    try {
      const answers = {
        ultimoExame,
        usaOculos,
        comoTesta,
        sintomas,
        desconforto,
        noite,
      };

      await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          etapaAtual: "ishihara",
          respostasAnamnese: JSON.stringify(answers),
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
          meta: JSON.stringify({ step: "anamnese" }),
        }),
      });

      router.push(`/teste/ishihara/${sessionId}`);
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
        <ProgressBar current={1} total={6} />
        <p className="text-center text-xs text-gray-400 mb-6">
          Etapa 1 de 6 — Algumas perguntas rápidas para entender sua rotina visual.
        </p>

        <div className="space-y-5">
          <RadioQuestion
            label="Quando foi seu último exame de vista?"
            options={["Menos de 6 meses", "Cerca de 1 ano", "Mais de 2 anos", "Nunca fiz"]}
            value={ultimoExame}
            onChange={setUltimoExame}
          />

          <RadioQuestion
            label="Você usa óculos ou lentes?"
            options={["Sim", "Não"]}
            value={usaOculos}
            onChange={setUsaOculos}
          />

          <RadioQuestion
            label="Como está fazendo este teste?"
            options={["Com óculos", "Com lentes de contato", "Sem correção"]}
            value={comoTesta}
            onChange={setComoTesta}
          />

          <CheckboxQuestion
            label="Sente algum destes sintomas?"
            options={["Tontura", "Enjoo", "Dor de cabeça", "Nenhum"]}
            value={sintomas}
            onChange={setSintomas}
          />

          <CheckboxQuestion
            label="Sente algum desconforto nos olhos?"
            options={["Ardência", "Vermelhidão", "Coceira", "Lacrimejamento", "Dores", "Nenhum"]}
            value={desconforto}
            onChange={setDesconforto}
          />

          <CheckboxQuestion
            label="À noite, o que mais incomoda?"
            options={["Faróis de carro", "Brilho de telas", "Painel do carro", "Nenhum"]}
            value={noite}
            onChange={setNoite}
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
