"use client";

import { useSession } from "next-auth/react";
import { useRouter, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  MessageCircle,
  ChevronDown,
  User,
  Phone,
  Mail,
  Calendar,
  Eye,
  Palette,
  Clock,
} from "lucide-react";

interface TestSession {
  id: string;
  completedAcuidade?: boolean;
  anamneseData?: Record<string, string>;
  ishiharaAcertos?: number;
  snellenLongeAcertou?: boolean;
  snellenLongeResposta?: string;
  snellenPertoAcertou?: boolean;
  snellenPertoResposta?: string;
  duocromiaResposta?: string;
  scoreFinal?: number;
  riscoNivel?: string;
  recomendacao?: string;
}

interface VisagismoResult {
  id: string;
  fotoOriginalUrl?: string;
  dossieImageUrl?: string;
  formatoRosto?: string;
  paleta?: string;
  recomendacoes?: string;
}

interface EventRecord {
  id: string;
  type: string;
  createdAt: string;
  meta?: Record<string, string>;
}

interface LeadDetail {
  id: string;
  nome: string;
  telefone?: string;
  email?: string;
  idade?: number;
  sexo?: string;
  status: string;
  recomendacaoConsulta?: string;
  createdAt: string;
  testSessions?: TestSession[];
  visagismoResults?: VisagismoResult[];
  events?: EventRecord[];
}

const STATUS_OPTIONS = [
  { value: "novo", label: "Novo", color: "bg-blue-100 text-blue-700" },
  { value: "contatado", label: "Contatado", color: "bg-yellow-100 text-yellow-700" },
  { value: "agendado", label: "Agendado", color: "bg-purple-100 text-purple-700" },
  { value: "venda", label: "Venda", color: "bg-green-100 text-green-700" },
  { value: "perdido", label: "Lead Perdido", color: "bg-red-100 text-red-700" },
];

const EVENT_LABELS: Record<string, string> = {
  session_started: "Sessão iniciada",
  step_completed: "Etapa concluída",
  acuidade_completed: "Acuidade concluída",
  visagismo_completed: "Visagismo concluído",
  lead_created: "Lead criado",
  lead_status_changed: "Status alterado",
};

const TABS = [
  { key: "resumo", label: "Resumo" },
  { key: "acuidade", label: "Acuidade" },
  { key: "visagismo", label: "Visagismo" },
  { key: "historico", label: "Histórico" },
];

export default function LeadDetailPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const params = useParams();
  const leadId = params.leadId as string;

  const [lead, setLead] = useState<LeadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("resumo");
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);

  useEffect(() => {
    async function fetchLead() {
      try {
        const res = await fetch(`/api/leads/${leadId}`);
        if (res.ok) {
          const data = await res.json();
          setLead(data);
        }
      } catch (err) {
        console.error("Erro ao carregar lead:", err);
      } finally {
        setLoading(false);
      }
    }
    if (leadId) fetchLead();
  }, [leadId]);

  const updateStatus = async (newStatus: string) => {
    if (!lead) return;
    try {
      const res = await fetch(`/api/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setLead({ ...lead, status: newStatus });
      }
    } catch (err) {
      console.error("Erro ao atualizar status:", err);
    }
    setShowStatusDropdown(false);
  };

  const openWhatsApp = () => {
    if (!lead?.telefone) return;
    const cleaned = lead.telefone.replace(/\D/g, "");
    window.open(`https://wa.me/${cleaned}`, "_blank");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500">Lead não encontrado</p>
        <button
          onClick={() => router.push("/dashboard/leads")}
          className="mt-4 text-blue-600 hover:underline text-sm"
        >
          Voltar para leads
        </button>
      </div>
    );
  }

  const statusOpt = STATUS_OPTIONS.find((s) => s.value === lead.status);
  const testSession = lead.testSessions?.[0];
  const visagismo = lead.visagismoResults?.[0];
  const events = (lead.events || []).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => router.push("/dashboard/leads")}
          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{lead.nome}</h1>
          <p className="text-sm text-gray-500">
            Criado em{" "}
            {new Date(lead.createdAt).toLocaleDateString("pt-BR", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="flex gap-6">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.key
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Resumo Tab */}
      {activeTab === "resumo" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Informações do Lead
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-50 rounded-lg">
                  <User className="w-4 h-4 text-gray-400" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Nome</p>
                  <p className="text-sm font-medium text-gray-900">
                    {lead.nome}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-50 rounded-lg">
                  <Phone className="w-4 h-4 text-gray-400" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Telefone</p>
                  <p className="text-sm font-medium text-gray-900">
                    {lead.telefone || "-"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-50 rounded-lg">
                  <Mail className="w-4 h-4 text-gray-400" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="text-sm font-medium text-gray-900">
                    {lead.email || "-"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-50 rounded-lg">
                  <Calendar className="w-4 h-4 text-gray-400" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Idade / Sexo</p>
                  <p className="text-sm font-medium text-gray-900">
                    {lead.idade ? `${lead.idade} anos` : "-"}
                    {lead.sexo ? ` / ${lead.sexo}` : ""}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {/* Status Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-sm font-medium text-gray-500 mb-3">
                Status
              </h3>
              <div className="relative">
                <button
                  onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${
                    statusOpt?.color || "bg-gray-100 text-gray-700"
                  }`}
                >
                  {statusOpt?.label || lead.status}
                  <ChevronDown className="w-3 h-3" />
                </button>
                {showStatusDropdown && (
                  <div className="absolute top-full left-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10">
                    {STATUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => updateStatus(opt.value)}
                        className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 transition-colors"
                      >
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${opt.color}`}
                        >
                          {opt.label}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {lead.recomendacaoConsulta && (
                <div className="mt-4">
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    Recomendação
                  </h3>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                      lead.recomendacaoConsulta === "urgente"
                        ? "bg-red-100 text-red-700"
                        : lead.recomendacaoConsulta === "recomendada"
                        ? "bg-yellow-100 text-yellow-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {lead.recomendacaoConsulta.charAt(0).toUpperCase() +
                      lead.recomendacaoConsulta.slice(1)}
                  </span>
                </div>
              )}
            </div>

            {/* Actions Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-sm font-medium text-gray-500 mb-3">
                Ações
              </h3>
              <div className="space-y-2">
                {lead.telefone && (
                  <button
                    onClick={openWhatsApp}
                    className="flex items-center gap-2 w-full px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Acuidade Tab */}
      {activeTab === "acuidade" && (
        <div>
          {!testSession ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <Eye className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">Teste não realizado</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Anamnese */}
              {testSession.anamneseData && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Anamnese
                  </h3>
                  <div className="space-y-2">
                    {Object.entries(testSession.anamneseData).map(
                      ([key, value]) => (
                        <div key={key} className="flex justify-between py-2 border-b border-gray-50">
                          <span className="text-sm text-gray-500">{key}</span>
                          <span className="text-sm font-medium text-gray-900">
                            {value}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* Ishihara */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Ishihara (Daltonismo)
                </h3>
                <p className="text-sm text-gray-600">
                  Resultado:{" "}
                  <span className="font-medium">
                    {testSession.ishiharaAcertos ?? "-"}/3 acertos
                  </span>
                </p>
              </div>

              {/* Snellen Longe */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Snellen - Longe
                </h3>
                <div className="flex gap-6">
                  <div>
                    <p className="text-xs text-gray-500">Resultado</p>
                    <p className="text-sm font-medium">
                      {testSession.snellenLongeAcertou === true
                        ? "Acertou"
                        : testSession.snellenLongeAcertou === false
                        ? "Errou"
                        : "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Resposta digitada</p>
                    <p className="text-sm font-medium font-mono">
                      {testSession.snellenLongeResposta || "-"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Snellen Perto */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Snellen - Perto
                </h3>
                <div className="flex gap-6">
                  <div>
                    <p className="text-xs text-gray-500">Resultado</p>
                    <p className="text-sm font-medium">
                      {testSession.snellenPertoAcertou === true
                        ? "Acertou"
                        : testSession.snellenPertoAcertou === false
                        ? "Errou"
                        : "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Resposta digitada</p>
                    <p className="text-sm font-medium font-mono">
                      {testSession.snellenPertoResposta || "-"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Duocromia */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Duocromia
                </h3>
                <p className="text-sm text-gray-600">
                  Resposta:{" "}
                  <span className="font-medium">
                    {testSession.duocromiaResposta || "-"}
                  </span>
                </p>
              </div>

              {/* Score Final */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Resultado Final
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Score</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {testSession.scoreFinal ?? "-"}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Nível de Risco</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {testSession.riscoNivel || "-"}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Recomendação</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {testSession.recomendacao || "-"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Visagismo Tab */}
      {activeTab === "visagismo" && (
        <div>
          {!visagismo ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <Palette className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">Visagismo não realizado</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {visagismo.fotoOriginalUrl && (
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Foto Original
                    </h3>
                    <img
                      src={visagismo.fotoOriginalUrl}
                      alt="Foto original"
                      className="rounded-lg w-full max-h-80 object-cover"
                    />
                  </div>
                )}
                {visagismo.dossieImageUrl && (
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Dossiê
                    </h3>
                    <img
                      src={visagismo.dossieImageUrl}
                      alt="Dossiê visagismo"
                      className="rounded-lg w-full max-h-80 object-cover"
                    />
                  </div>
                )}
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Análise
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500">Formato do Rosto</p>
                    <p className="text-sm font-medium text-gray-900 mt-1">
                      {visagismo.formatoRosto || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Paleta</p>
                    <p className="text-sm font-medium text-gray-900 mt-1">
                      {visagismo.paleta || "-"}
                    </p>
                  </div>
                </div>
                {visagismo.recomendacoes && (
                  <div className="mt-4">
                    <p className="text-xs text-gray-500">Recomendações</p>
                    <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">
                      {visagismo.recomendacoes}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Historico Tab */}
      {activeTab === "historico" && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Histórico de Eventos
          </h2>
          {events.length === 0 ? (
            <div className="text-center py-12">
              <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">Nenhum evento registrado</p>
            </div>
          ) : (
            <div className="space-y-0 divide-y divide-gray-100">
              {events.map((event) => (
                <div key={event.id} className="flex items-start gap-4 py-4">
                  <div className="p-2 bg-gray-50 rounded-lg mt-0.5">
                    <Clock className="w-4 h-4 text-gray-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {EVENT_LABELS[event.type] || event.type}
                    </p>
                    {event.meta && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        {Object.entries(event.meta)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(" | ")}
                      </p>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 whitespace-nowrap">
                    {new Date(event.createdAt).toLocaleDateString("pt-BR", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
