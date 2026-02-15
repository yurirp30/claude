"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";

/* ─── progress bar (reused shape across all pages) ─── */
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
                done
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200 text-gray-500"
              }`}
            >
              {step}
            </div>
            {step < total && (
              <div
                className={`w-6 h-0.5 ${
                  step < current ? "bg-blue-600" : "bg-gray-200"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ─── spinner ─── */
function Spinner() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent" />
    </div>
  );
}

export default function StartPage() {
  const router = useRouter();
  const params = useParams();
  const tenantSlug = params.tenantSlug as string;

  const [tenant, setTenant] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* form fields */
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [idade, setIdade] = useState("");
  const [sexo, setSexo] = useState("");
  const [lgpd, setLgpd] = useState(false);

  useEffect(() => {
    async function fetchTenant() {
      try {
        const res = await fetch(`/api/tenants?slug=${encodeURIComponent(tenantSlug)}`);
        if (!res.ok) throw new Error("not_found");
        const data = await res.json();
        /* API may return an array or single object */
        const t = Array.isArray(data) ? data[0] : data;
        if (!t) throw new Error("not_found");
        setTenant(t);
      } catch {
        setError("Ótica não encontrada.");
      } finally {
        setLoading(false);
      }
    }
    fetchTenant();
  }, [tenantSlug]);

  const valid =
    nome.trim() !== "" &&
    telefone.trim() !== "" &&
    email.trim() !== "" &&
    idade.trim() !== "" &&
    sexo !== "" &&
    lgpd;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || !tenant) return;
    setSubmitting(true);
    try {
      /* 1. Create lead */
      const leadRes = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantSlug,
          tenantId: tenant.id,
          nome: nome.trim(),
          telefone: telefone.trim(),
          email: email.trim(),
          idade: Number(idade),
          sexo,
        }),
      });
      if (!leadRes.ok) throw new Error("Erro ao salvar dados.");
      const lead = await leadRes.json();

      /* 2. Create session */
      const sessRes = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: tenant.id,
          leadId: lead.id,
        }),
      });
      if (!sessRes.ok) throw new Error("Erro ao iniciar sessão.");
      const session = await sessRes.json();

      /* 3. Events */
      const eventBase = {
        tenantId: tenant.id,
        leadId: lead.id,
        sessionId: session.id,
      };
      await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...eventBase, type: "lead_created" }),
      });
      await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...eventBase, type: "session_started" }),
      });

      /* 4. Redirect */
      router.push(`/teste/anamnese/${session.id}`);
    } catch (err: any) {
      setError(err.message ?? "Erro inesperado.");
      setSubmitting(false);
    }
  }

  if (loading) return <Spinner />;

  if (error && !tenant) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <p className="text-lg font-semibold text-gray-700 mb-2">Ótica não encontrada</p>
          <p className="text-sm text-gray-500">Verifique o link e tente novamente.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 px-4 py-8">
      <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 max-w-lg w-full">
        {/* logo */}
        <p className="text-center text-xl font-bold text-blue-600 tracking-tight mb-1">
          Optilead
        </p>
        {tenant && (
          <p className="text-center text-sm text-gray-500 mb-4">
            {tenant.nomeFantasia ?? tenant.nome}
          </p>
        )}

        <ProgressBar current={0} total={6} />
        <p className="text-center text-xs text-gray-400 mb-6">
          Preencha seus dados para iniciar o teste de visão.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* nome */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nome completo *</label>
            <input
              type="text"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Seu nome"
            />
          </div>

          {/* telefone */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Telefone / WhatsApp *</label>
            <input
              type="text"
              required
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="(11) 99999-9999"
            />
          </div>

          {/* email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">E-mail *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="seu@email.com"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* idade */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Idade *</label>
              <input
                type="number"
                required
                min={1}
                max={120}
                value={idade}
                onChange={(e) => setIdade(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Ex: 35"
              />
            </div>

            {/* sexo */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sexo *</label>
              <select
                required
                value={sexo}
                onChange={(e) => setSexo(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">Selecione</option>
                <option value="masculino">Masculino</option>
                <option value="feminino">Feminino</option>
                <option value="outro">Outro</option>
              </select>
            </div>
          </div>

          {/* LGPD */}
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={lgpd}
              onChange={(e) => setLgpd(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-xs text-gray-600">
              Concordo com a coleta de dados conforme a LGPD.
            </span>
          </label>

          <p className="text-[11px] text-gray-400 leading-snug">
            Este teste não substitui uma consulta oftalmológica profissional.
          </p>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <button
            type="submit"
            disabled={!valid || submitting}
            className="w-full rounded-lg bg-blue-600 text-white py-3 text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {submitting ? "Iniciando…" : "Começar Teste"}
          </button>
        </form>
      </div>
    </div>
  );
}
