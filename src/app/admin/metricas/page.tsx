"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface MetricsData {
  oticasPorUF: { uf: string; count: number }[];
  leadsPorUF: { uf: string; count: number }[];
  testesPorTipo: { acuidade: number; visagismo: number };
  taxaConclusao: number;
  topOticas: {
    posicao: number;
    nome: string;
    uf: string;
    leadsMes: number;
    testesMes: number;
  }[];
}

function generateDemoMetrics(): MetricsData {
  const ufs = [
    { uf: "SP", weight: 1.0 },
    { uf: "RJ", weight: 0.7 },
    { uf: "MG", weight: 0.6 },
    { uf: "BA", weight: 0.4 },
    { uf: "RS", weight: 0.45 },
    { uf: "PR", weight: 0.42 },
    { uf: "PE", weight: 0.3 },
    { uf: "CE", weight: 0.28 },
    { uf: "SC", weight: 0.35 },
    { uf: "GO", weight: 0.25 },
    { uf: "DF", weight: 0.2 },
    { uf: "PA", weight: 0.18 },
  ];

  const oticasPorUF = ufs.map((u) => ({
    uf: u.uf,
    count: Math.floor(u.weight * 30 + Math.random() * 10),
  }));

  const leadsPorUF = ufs.map((u) => ({
    uf: u.uf,
    count: Math.floor(u.weight * 500 + Math.random() * 200),
  }));

  const nomes = [
    "Ótica Visão Clara",
    "Ótica Olhar Digital",
    "Ótica Lentes Express",
    "Ótica Boa Vista",
    "Ótica Premium",
    "Ótica Solar",
    "Ótica Cristal",
    "Ótica Nova Era",
    "Ótica Central",
    "Ótica Moderna",
  ];

  const topOticas = nomes.map((nome, i) => ({
    posicao: i + 1,
    nome,
    uf: ufs[i % ufs.length].uf,
    leadsMes: Math.floor(Math.random() * 120) + 30 - i * 8,
    testesMes: Math.floor(Math.random() * 200) + 50 - i * 12,
  }));

  return {
    oticasPorUF,
    leadsPorUF,
    testesPorTipo: { acuidade: 5230, visagismo: 3313 },
    taxaConclusao: 72.4,
    topOticas,
  };
}

const DONUT_COLORS = ["#3B82F6", "#22C55E"];

export default function MetricasPage() {
  const { data: session } = useSession();
  const [data, setData] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("/api/admin/metrics");
        if (res.ok) {
          const json = await res.json();
          if (json && json.oticasPorUF) {
            setData(json);
          } else {
            setData(generateDemoMetrics());
          }
        } else {
          setData(generateDemoMetrics());
        }
      } catch {
        setData(generateDemoMetrics());
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  const donutData = [
    { name: "Acuidade", value: data.testesPorTipo.acuidade },
    { name: "Visagismo", value: data.testesPorTipo.visagismo },
  ];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Métricas</h1>

      {/* Top row: Taxa de conclusão + Testes por tipo */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Taxa de conclusão */}
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm text-center">
          <h2 className="mb-2 text-sm font-medium text-gray-500">
            Taxa média de conclusão
          </h2>
          <p className="text-5xl font-bold text-blue-600">
            {data.taxaConclusao.toFixed(1)}%
          </p>
          <p className="mt-2 text-xs text-gray-400">
            acuidade_completed / session_started
          </p>
        </div>

        {/* Testes por tipo - Donut */}
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Testes por tipo
          </h2>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={donutData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={75}
                paddingAngle={4}
                dataKey="value"
              >
                {donutData.map((_, index) => (
                  <Cell key={index} fill={DONUT_COLORS[index]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Testes por tipo - Cards */}
        <div className="flex flex-col gap-4">
          <div className="flex-1 rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Acuidade Visual</p>
            <p className="mt-1 text-3xl font-bold text-blue-600">
              {data.testesPorTipo.acuidade.toLocaleString("pt-BR")}
            </p>
          </div>
          <div className="flex-1 rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Visagismo</p>
            <p className="mt-1 text-3xl font-bold text-green-600">
              {data.testesPorTipo.visagismo.toLocaleString("pt-BR")}
            </p>
          </div>
        </div>
      </div>

      {/* Charts: Óticas por UF + Leads por UF */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Óticas por UF
          </h2>
          <ResponsiveContainer width="100%" height={360}>
            <BarChart data={data.oticasPorUF} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" fontSize={12} />
              <YAxis dataKey="uf" type="category" fontSize={12} width={40} />
              <Tooltip />
              <Bar dataKey="count" name="Óticas" fill="#6366F1" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Leads por UF
          </h2>
          <ResponsiveContainer width="100%" height={360}>
            <BarChart data={data.leadsPorUF} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" fontSize={12} />
              <YAxis dataKey="uf" type="category" fontSize={12} width={40} />
              <Tooltip />
              <Bar dataKey="count" name="Leads" fill="#F59E0B" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Óticas Table */}
      <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          Top Óticas
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="pb-3 pr-4 font-medium text-gray-500">#</th>
                <th className="pb-3 pr-4 font-medium text-gray-500">Nome</th>
                <th className="pb-3 pr-4 font-medium text-gray-500">UF</th>
                <th className="pb-3 pr-4 font-medium text-gray-500 text-right">
                  Leads no mês
                </th>
                <th className="pb-3 font-medium text-gray-500 text-right">
                  Testes no mês
                </th>
              </tr>
            </thead>
            <tbody>
              {data.topOticas.map((otica) => (
                <tr
                  key={otica.posicao}
                  className="border-b border-gray-50 hover:bg-gray-50"
                >
                  <td className="py-3 pr-4 font-medium text-gray-900">
                    {otica.posicao}
                  </td>
                  <td className="py-3 pr-4 text-gray-700">{otica.nome}</td>
                  <td className="py-3 pr-4 text-gray-500">{otica.uf}</td>
                  <td className="py-3 pr-4 text-right text-gray-700">
                    {otica.leadsMes}
                  </td>
                  <td className="py-3 text-right text-gray-700">
                    {otica.testesMes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
