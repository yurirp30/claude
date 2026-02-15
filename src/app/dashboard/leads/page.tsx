"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo, useCallback } from "react";
import {
  Search,
  List,
  Columns3,
  MessageCircle,
  Eye,
  ChevronDown,
  GripVertical,
  X,
} from "lucide-react";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";

interface Lead {
  id: string;
  nome: string;
  telefone?: string;
  email?: string;
  createdAt: string;
  status: string;
  recomendacaoConsulta?: string;
}

const STATUS_OPTIONS = [
  { value: "novo", label: "Novo", color: "bg-blue-100 text-blue-700" },
  { value: "contatado", label: "Contatado", color: "bg-yellow-100 text-yellow-700" },
  { value: "agendado", label: "Agendado", color: "bg-purple-100 text-purple-700" },
  { value: "venda", label: "Venda", color: "bg-green-100 text-green-700" },
  { value: "perdido", label: "Lead Perdido", color: "bg-red-100 text-red-700" },
];

const RECOMENDACAO_COLORS: Record<string, string> = {
  normal: "bg-green-100 text-green-700",
  recomendada: "bg-yellow-100 text-yellow-700",
  urgente: "bg-red-100 text-red-700",
};

const MOTIVOS_PERDA = [
  "Não respondeu",
  "Sem interesse",
  "Fora da região",
  "Preço",
  "Outro",
];

function StatusBadge({ status }: { status: string }) {
  const opt = STATUS_OPTIONS.find((s) => s.value === status);
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        opt?.color || "bg-gray-100 text-gray-700"
      }`}
    >
      {opt?.label || status}
    </span>
  );
}

function RecomendacaoBadge({ value }: { value?: string }) {
  if (!value) return <span className="text-xs text-gray-400">-</span>;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        RECOMENDACAO_COLORS[value] || "bg-gray-100 text-gray-700"
      }`}
    >
      {value.charAt(0).toUpperCase() + value.slice(1)}
    </span>
  );
}

export default function LeadsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"list" | "kanban">("list");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [showPerdidoModal, setShowPerdidoModal] = useState(false);
  const [pendingPerdidoLead, setPendingPerdidoLead] = useState<string | null>(null);
  const [motivoPerda, setMotivoPerda] = useState(MOTIVOS_PERDA[0]);

  const fetchLeads = useCallback(async () => {
    try {
      const tenantId = session?.user?.tenantId;
      if (!tenantId) return;
      const res = await fetch(`/api/leads?tenantId=${tenantId}`);
      if (res.ok) {
        const data = await res.json();
        setLeads(Array.isArray(data) ? data : data.leads || []);
      }
    } catch (err) {
      console.error("Erro ao carregar leads:", err);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (session?.user?.tenantId) fetchLeads();
    else setLoading(false);
  }, [session, fetchLeads]);

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      const matchSearch =
        !search || l.nome?.toLowerCase().includes(search.toLowerCase());
      const matchStatus =
        statusFilter === "todos" || l.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [leads, search, statusFilter]);

  const kanbanColumns = useMemo(() => {
    const columns: Record<string, Lead[]> = {};
    STATUS_OPTIONS.forEach((s) => {
      columns[s.value] = [];
    });
    filteredLeads.forEach((l) => {
      const col = columns[l.status];
      if (col) col.push(l);
      else if (columns["novo"]) columns["novo"].push(l);
    });
    return columns;
  }, [filteredLeads]);

  const updateLeadStatus = async (
    leadId: string,
    newStatus: string,
    extra?: Record<string, string>
  ) => {
    try {
      const res = await fetch(`/api/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, ...extra }),
      });
      if (res.ok) {
        setLeads((prev) =>
          prev.map((l) =>
            l.id === leadId ? { ...l, status: newStatus, ...extra } : l
          )
        );
      }
    } catch (err) {
      console.error("Erro ao atualizar lead:", err);
    }
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const leadId = result.draggableId;
    const newStatus = result.destination.droppableId;
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || lead.status === newStatus) return;

    if (newStatus === "perdido") {
      setPendingPerdidoLead(leadId);
      setShowPerdidoModal(true);
      return;
    }

    updateLeadStatus(leadId, newStatus);
  };

  const confirmPerdido = () => {
    if (pendingPerdidoLead) {
      updateLeadStatus(pendingPerdidoLead, "perdido", {
        motivoPerda: motivoPerda,
      });
    }
    setShowPerdidoModal(false);
    setPendingPerdidoLead(null);
    setMotivoPerda(MOTIVOS_PERDA[0]);
  };

  const openWhatsApp = (phone?: string) => {
    if (!phone) return;
    const cleaned = phone.replace(/\D/g, "");
    window.open(`https://wa.me/${cleaned}`, "_blank");
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Leads</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setView("list")}
            className={`p-2 rounded-lg transition-colors ${
              view === "list"
                ? "bg-blue-100 text-blue-600"
                : "text-gray-400 hover:bg-gray-100"
            }`}
          >
            <List className="w-5 h-5" />
          </button>
          <button
            onClick={() => setView("kanban")}
            className={`p-2 rounded-lg transition-colors ${
              view === "kanban"
                ? "bg-blue-100 text-blue-600"
                : "text-gray-400 hover:bg-gray-100"
            }`}
          >
            <Columns3 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por nome..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>
        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="appearance-none pl-4 pr-10 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
          >
            <option value="todos">Todos os status</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : view === "list" ? (
        /* List View */
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">
                    Nome
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">
                    Data
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">
                    Status
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">
                    Recomendação
                  </th>
                  <th className="text-right text-xs font-medium text-gray-500 uppercase tracking-wider px-6 py-3">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="text-center py-12 text-gray-400 text-sm"
                    >
                      Nenhum lead encontrado
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => (
                    <tr
                      key={lead.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium text-gray-900">
                          {lead.nome}
                        </p>
                        {lead.telefone && (
                          <p className="text-xs text-gray-500">
                            {lead.telefone}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(lead.createdAt).toLocaleDateString("pt-BR")}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={lead.status} />
                      </td>
                      <td className="px-6 py-4">
                        <RecomendacaoBadge value={lead.recomendacaoConsulta} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {lead.telefone && (
                            <button
                              onClick={() => openWhatsApp(lead.telefone)}
                              className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                              title="WhatsApp"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() =>
                              router.push(`/dashboard/lead/${lead.id}`)
                            }
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Ver detalhes"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Kanban View */
        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="flex gap-4 overflow-x-auto pb-4">
            {STATUS_OPTIONS.map((col) => (
              <Droppable key={col.value} droppableId={col.value}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`flex-shrink-0 w-64 rounded-xl transition-colors ${
                      snapshot.isDraggingOver ? "bg-blue-50" : "bg-gray-100"
                    }`}
                  >
                    <div className="p-3 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-gray-700">
                        {col.label}
                      </h3>
                      <span className="text-xs bg-white text-gray-500 px-2 py-0.5 rounded-full font-medium">
                        {kanbanColumns[col.value]?.length || 0}
                      </span>
                    </div>
                    <div className="p-2 space-y-2 min-h-[200px]">
                      {kanbanColumns[col.value]?.map((lead, index) => (
                        <Draggable
                          key={lead.id}
                          draggableId={lead.id}
                          index={index}
                        >
                          {(dragProvided, dragSnapshot) => (
                            <div
                              ref={dragProvided.innerRef}
                              {...dragProvided.draggableProps}
                              {...dragProvided.dragHandleProps}
                              className={`bg-white rounded-lg p-3 border border-gray-200 cursor-grab active:cursor-grabbing transition-shadow ${
                                dragSnapshot.isDragging ? "shadow-lg" : "shadow-sm"
                              }`}
                              onClick={() =>
                                router.push(`/dashboard/lead/${lead.id}`)
                              }
                            >
                              <div className="flex items-start gap-2">
                                <GripVertical className="w-4 h-4 text-gray-300 mt-0.5 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-gray-900 truncate">
                                    {lead.nome}
                                  </p>
                                  <p className="text-xs text-gray-400 mt-1">
                                    {new Date(lead.createdAt).toLocaleDateString(
                                      "pt-BR"
                                    )}
                                  </p>
                                  <div className="mt-2">
                                    <RecomendacaoBadge
                                      value={lead.recomendacaoConsulta}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  </div>
                )}
              </Droppable>
            ))}
          </div>
        </DragDropContext>
      )}

      {/* Motivo da Perda Modal */}
      {showPerdidoModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Motivo da perda
              </h3>
              <button
                onClick={() => {
                  setShowPerdidoModal(false);
                  setPendingPerdidoLead(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-4">
              Selecione o motivo pelo qual este lead foi perdido:
            </p>
            <select
              value={motivoPerda}
              onChange={(e) => setMotivoPerda(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none mb-6"
            >
              {MOTIVOS_PERDA.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowPerdidoModal(false);
                  setPendingPerdidoLead(null);
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={confirmPerdido}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
