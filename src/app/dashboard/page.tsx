"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import {
  Users,
  CalendarCheck,
  ClipboardCheck,
  AlertTriangle,
  ArrowRight,
  Copy,
  Check,
  Settings,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface Lead {
  id: string;
  nome: string;
  createdAt: string;
  status: string;
  recomendacaoConsulta?: string;
  testSessions?: Array<{ completedAcuidade?: boolean }>;
}

function generateDemoLineData(days: number) {
  const data = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    data.push({
      date: date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
      leads: Math.floor(Math.random() * 8) + 1,
    });
  }
  return data;
}

function generateDemoBarData() {
  const months = ["Set", "Out", "Nov", "Dez", "Jan", "Fev"];
  return months.map((m) => ({
    month: m,
    leads: Math.floor(Math.random() * 50) + 20,
    testes: Math.floor(Math.random() * 30) + 10,
  }));
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [lineRange, setLineRange] = useState<7 | 30>(30);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function fetchData() {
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
    }
    if (session?.user?.tenantId) {
      fetchData();
    } else {
      setLoading(false);
    }
  }, [session]);

  const stats = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const monthStr = now.toISOString().slice(0, 7);

    const leadsToday = leads.filter(
      (l) => l.createdAt && l.createdAt.slice(0, 10) === todayStr
    ).length;

    const leadsMonth = leads.filter(
      (l) => l.createdAt && l.createdAt.slice(0, 7) === monthStr
    ).length;

    const testesConcluidos = leads.filter(
      (l) =>
        l.testSessions &&
        l.testSessions.some((ts) => ts.completedAcuidade === true)
    ).length;

    const consultasIndicadas = leads.filter(
      (l) =>
        l.recomendacaoConsulta === "recomendada" ||
        l.recomendacaoConsulta === "urgente"
    ).length;

    return { leadsToday, leadsMonth, testesConcluidos, consultasIndicadas };
  }, [leads]);

  const lineData = useMemo(() => {
    if (leads.length === 0) return generateDemoLineData(lineRange);
    const now = new Date();
    const days: Record<string, number> = {};
    for (let i = lineRange - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      days[key] = 0;
    }
    leads.forEach((l) => {
      if (l.createdAt) {
        const key = l.createdAt.slice(0, 10);
        if (days[key] !== undefined) days[key]++;
      }
    });
    return Object.entries(days).map(([date, count]) => ({
      date: new Date(date).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
      }),
      leads: count,
    }));
  }, [leads, lineRange]);

  const barData = useMemo(() => {
    if (leads.length === 0) return generateDemoBarData();
    const now = new Date();
    const months: Array<{ key: string; label: string }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: d.toISOString().slice(0, 7),
        label: d.toLocaleDateString("pt-BR", { month: "short" }),
      });
    }
    return months.map((m) => {
      const monthLeads = leads.filter(
        (l) => l.createdAt && l.createdAt.slice(0, 7) === m.key
      );
      const monthTestes = monthLeads.filter(
        (l) =>
          l.testSessions &&
          l.testSessions.some((ts) => ts.completedAcuidade === true)
      );
      return {
        month: m.label,
        leads: monthLeads.length,
        testes: monthTestes.length,
      };
    });
  }, [leads]);

  const handleCopyLink = async () => {
    const slug = session?.user?.tenantSlug || "minha-otica";
    const url = `${window.location.origin}/teste/start/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      console.error("Falha ao copiar");
    }
  };

  const kpis = [
    {
      label: "Leads Hoje",
      value: stats.leadsToday,
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Leads no Mês",
      value: stats.leadsMonth,
      icon: CalendarCheck,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      label: "Testes Concluídos",
      value: stats.testesConcluidos,
      icon: ClipboardCheck,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
    {
      label: "Consultas Indicadas",
      value: stats.consultasIndicadas,
      icon: AlertTriangle,
      color: "text-orange-600",
      bg: "bg-orange-50",
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white rounded-xl shadow-sm border border-gray-100 p-6"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className={`p-2 rounded-lg ${kpi.bg}`}>
                  <Icon className={`w-5 h-5 ${kpi.color}`} />
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {loading ? "..." : kpi.value}
              </p>
              <p className="text-sm text-gray-500 mt-1">{kpi.label}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Line Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">
              Leads por dia
            </h2>
            <div className="flex gap-1">
              {([7, 30] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setLineRange(d)}
                  className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                    lineRange === d
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-500 hover:bg-gray-100"
                  }`}
                >
                  {d} dias
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={lineData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11 }}
                interval="preserveStartEnd"
              />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="leads"
                stroke="#2563eb"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Bar Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Visão mensal
          </h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="leads" name="Leads" fill="#2563eb" radius={[4, 4, 0, 0]} />
              <Bar dataKey="testes" name="Testes" fill="#16a34a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Quick Links */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Ações rápidas
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => router.push("/dashboard/leads")}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            <Users className="w-4 h-4" />
            Ver Leads
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
          >
            {copied ? (
              <Check className="w-4 h-4 text-green-600" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            {copied ? "Copiado!" : "Copiar Link do Teste"}
          </button>
          <button
            onClick={() => router.push("/dashboard/configuracoes")}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
          >
            <Settings className="w-4 h-4" />
            Configurar Pixel
          </button>
        </div>
      </div>
    </div>
  );
}
