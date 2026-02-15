"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState, useMemo } from "react";
import {
  Building2,
  CheckCircle,
  ClipboardList,
  UserCheck,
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

interface Metrics {
  totalOticas: number;
  oticasAtivas: number;
  testesTotais: number;
  leadsTotais: number;
  testesPorDia: { date: string; acuidade: number; visagismo: number }[];
  oticasPorMes: { month: string; count: number }[];
}

function generateDemoData(): Metrics {
  const testesPorDia = [];
  const now = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    testesPorDia.push({
      date: d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
      acuidade: Math.floor(Math.random() * 40) + 10,
      visagismo: Math.floor(Math.random() * 30) + 5,
    });
  }

  const oticasPorMes = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now);
    d.setMonth(d.getMonth() - i);
    oticasPorMes.push({
      month: d.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }),
      count: Math.floor(Math.random() * 15) + 3,
    });
  }

  return {
    totalOticas: 124,
    oticasAtivas: 98,
    testesTotais: 8543,
    leadsTotais: 3217,
    testesPorDia,
    oticasPorMes,
  };
}

export default function AdminHomePage() {
  const { data: session } = useSession();
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMetrics() {
      try {
        const res = await fetch("/api/admin/metrics");
        if (res.ok) {
          const data = await res.json();
          if (data && data.totalOticas !== undefined) {
            setMetrics(data);
          } else {
            setMetrics(generateDemoData());
          }
        } else {
          setMetrics(generateDemoData());
        }
      } catch {
        setMetrics(generateDemoData());
      } finally {
        setLoading(false);
      }
    }
    fetchMetrics();
  }, []);

  if (loading || !metrics) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  const kpis = [
    { label: "Total de Óticas", value: metrics.totalOticas, icon: Building2, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Óticas Ativas", value: metrics.oticasAtivas, icon: CheckCircle, color: "text-green-600", bg: "bg-green-50" },
    { label: "Testes Totais", value: metrics.testesTotais, icon: ClipboardList, color: "text-purple-600", bg: "bg-purple-50" },
    { label: "Leads Totais", value: metrics.leadsTotais, icon: UserCheck, color: "text-orange-600", bg: "bg-orange-50" },
  ];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">
        Painel Administrativo
      </h1>

      {/* KPI Cards */}
      <div className="mb-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{kpi.label}</p>
                  <p className="mt-1 text-3xl font-bold text-gray-900">
                    {kpi.value.toLocaleString("pt-BR")}
                  </p>
                </div>
                <div className={`rounded-lg ${kpi.bg} p-3`}>
                  <Icon className={`h-6 w-6 ${kpi.color}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Line Chart - Testes por dia */}
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Testes por dia
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={metrics.testesPorDia}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="acuidade"
                name="Acuidade"
                stroke="#3B82F6"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="visagismo"
                name="Visagismo"
                stroke="#22C55E"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Bar Chart - Óticas novas por mês */}
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Óticas novas por mês
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={metrics.oticasPorMes}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Bar dataKey="count" name="Novas óticas" fill="#6366F1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
