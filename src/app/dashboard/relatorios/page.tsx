"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

export default function RelatoriosPage() {
  const { data: session } = useSession();
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(new Date().getMonth());
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    if (!session?.user?.tenantId) return;
    fetch(`/api/leads?tenantId=${session.user.tenantId}`)
      .then((r) => r.json())
      .then((data) => { setLeads(data); setLoading(false); });
  }, [session]);

  const filteredLeads = leads.filter((l) => {
    const d = new Date(l.createdAt);
    return d.getMonth() === month && d.getFullYear() === year;
  });

  const statusCounts = filteredLeads.reduce((acc: Record<string, number>, l) => {
    acc[l.status] = (acc[l.status] || 0) + 1;
    return acc;
  }, {});

  const totalLeads = filteredLeads.length;
  const statusLabels: Record<string, string> = { novo: "Novo", contatado: "Contatado", agendado: "Agendado", venda: "Venda", perdido: "Perdido" };

  const exportCSV = () => {
    const headers = "Nome,Email,Telefone,Status,Data\n";
    const rows = filteredLeads.map((l) => `"${l.nome}","${l.email}","${l.telefone}","${l.status}","${new Date(l.createdAt).toLocaleDateString("pt-BR")}"`).join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `relatorio-leads-${year}-${month + 1}.csv`;
    a.click();
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Relatórios</h1>
        <button onClick={exportCSV} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm">
          Exportar CSV
        </button>
      </div>

      <div className="flex gap-3">
        <select value={month} onChange={(e) => setMonth(parseInt(e.target.value))} className="px-3 py-2 border border-gray-200 rounded-lg text-sm">
          {["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"].map((m, i) => (
            <option key={i} value={i}>{m}</option>
          ))}
        </select>
        <select value={year} onChange={(e) => setYear(parseInt(e.target.value))} className="px-3 py-2 border border-gray-200 rounded-lg text-sm">
          {[2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <p className="text-sm text-gray-500">Total de Leads</p>
          <p className="text-3xl font-bold text-gray-900">{totalLeads}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <p className="text-sm text-gray-500">Vendas</p>
          <p className="text-3xl font-bold text-green-600">{statusCounts["venda"] || 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <p className="text-sm text-gray-500">Taxa de Conversão</p>
          <p className="text-3xl font-bold text-blue-600">
            {totalLeads > 0 ? Math.round(((statusCounts["venda"] || 0) / totalLeads) * 100) : 0}%
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold mb-4">Leads por Status</h2>
        <table className="w-full">
          <thead><tr className="text-left text-sm text-gray-500 border-b"><th className="pb-2">Status</th><th className="pb-2">Quantidade</th><th className="pb-2">%</th></tr></thead>
          <tbody className="divide-y divide-gray-50">
            {Object.entries(statusLabels).map(([key, label]) => (
              <tr key={key}>
                <td className="py-3">{label}</td>
                <td className="py-3 font-medium">{statusCounts[key] || 0}</td>
                <td className="py-3 text-gray-500">{totalLeads > 0 ? Math.round(((statusCounts[key] || 0) / totalLeads) * 100) : 0}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
