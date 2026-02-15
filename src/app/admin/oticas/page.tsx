"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Search, Plus, X } from "lucide-react";

interface Tenant {
  id: string;
  nome: string;
  slug: string;
  uf: string;
  cidade: string;
  status: "trial" | "ativa" | "suspensa";
  leadsMes: number;
  testesMes: number;
  createdAt: string;
}

function generateDemoTenants(): Tenant[] {
  const names = [
    { nome: "Ótica Visão Clara", cidade: "São Paulo", uf: "SP" },
    { nome: "Ótica Olhar Digital", cidade: "Rio de Janeiro", uf: "RJ" },
    { nome: "Ótica Lentes Express", cidade: "Belo Horizonte", uf: "MG" },
    { nome: "Ótica Boa Vista", cidade: "Salvador", uf: "BA" },
    { nome: "Ótica Premium", cidade: "Porto Alegre", uf: "RS" },
    { nome: "Ótica Solar", cidade: "Curitiba", uf: "PR" },
    { nome: "Ótica Cristal", cidade: "Recife", uf: "PE" },
    { nome: "Ótica Nova Era", cidade: "Fortaleza", uf: "CE" },
    { nome: "Ótica Central", cidade: "Florianópolis", uf: "SC" },
    { nome: "Ótica Moderna", cidade: "Goiânia", uf: "GO" },
    { nome: "Ótica Luz", cidade: "Brasília", uf: "DF" },
    { nome: "Ótica Horizonte", cidade: "Campinas", uf: "SP" },
  ];
  const statuses: Tenant["status"][] = ["ativa", "ativa", "ativa", "trial", "suspensa"];
  return names.map((n, i) => ({
    id: `tenant-${i + 1}`,
    nome: n.nome,
    slug: n.nome.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-"),
    uf: n.uf,
    cidade: n.cidade,
    status: statuses[i % statuses.length],
    leadsMes: Math.floor(Math.random() * 100) + 10,
    testesMes: Math.floor(Math.random() * 150) + 20,
    createdAt: new Date(
      2025,
      Math.floor(Math.random() * 12),
      Math.floor(Math.random() * 28) + 1
    ).toISOString(),
  }));
}

const statusConfig = {
  trial: { label: "Trial", bg: "bg-yellow-100", text: "text-yellow-800" },
  ativa: { label: "Ativa", bg: "bg-green-100", text: "text-green-800" },
  suspensa: { label: "Suspensa", bg: "bg-red-100", text: "text-red-800" },
};

export default function OticasPage() {
  const { data: session } = useSession();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    nome: "",
    slug: "",
    uf: "",
    cidade: "",
    status: "trial" as Tenant["status"],
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function fetchTenants() {
      try {
        const res = await fetch("/api/admin/tenants");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setTenants(data);
          } else {
            setTenants(generateDemoTenants());
          }
        } else {
          setTenants(generateDemoTenants());
        }
      } catch {
        setTenants(generateDemoTenants());
      } finally {
        setLoading(false);
      }
    }
    fetchTenants();
  }, []);

  const filtered = useMemo(() => {
    return tenants.filter((t) => {
      const matchesSearch = t.nome
        .toLowerCase()
        .includes(search.toLowerCase());
      const matchesStatus =
        statusFilter === "all" || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [tenants, search, statusFilter]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        const newTenant = await res.json();
        setTenants((prev) => [
          ...prev,
          { ...newTenant, leadsMes: 0, testesMes: 0 },
        ]);
      }
    } catch {
      // Silently handle - in demo mode
    } finally {
      setSaving(false);
      setShowModal(false);
      setFormData({ nome: "", slug: "", uf: "", cidade: "", status: "trial" });
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Óticas</h1>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Nova Ótica
        </button>
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por nome..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-200 py-2 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="all">Todos os status</option>
          <option value="trial">Trial</option>
          <option value="ativa">Ativa</option>
          <option value="suspensa">Suspensa</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-6 py-3 font-medium text-gray-500">Nome</th>
                <th className="px-6 py-3 font-medium text-gray-500">UF</th>
                <th className="px-6 py-3 font-medium text-gray-500">Status</th>
                <th className="px-6 py-3 font-medium text-gray-500 text-right">
                  Leads/mês
                </th>
                <th className="px-6 py-3 font-medium text-gray-500 text-right">
                  Testes/mês
                </th>
                <th className="px-6 py-3 font-medium text-gray-500">
                  Criado em
                </th>
                <th className="px-6 py-3 font-medium text-gray-500">Ação</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((tenant) => {
                const sc = statusConfig[tenant.status];
                return (
                  <tr
                    key={tenant.id}
                    className="border-b border-gray-50 hover:bg-gray-50"
                  >
                    <td className="px-6 py-4 font-medium text-gray-900">
                      {tenant.nome}
                    </td>
                    <td className="px-6 py-4 text-gray-500">{tenant.uf}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${sc.bg} ${sc.text}`}
                      >
                        {sc.label}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right text-gray-700">
                      {tenant.leadsMes}
                    </td>
                    <td className="px-6 py-4 text-right text-gray-700">
                      {tenant.testesMes}
                    </td>
                    <td className="px-6 py-4 text-gray-500">
                      {new Date(tenant.createdAt).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        href={`/admin/otica/${tenant.id}`}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        Ver
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-12 text-center text-gray-400"
                  >
                    Nenhuma ótica encontrada.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                Nova Ótica
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Nome
                </label>
                <input
                  type="text"
                  required
                  value={formData.nome}
                  onChange={(e) =>
                    setFormData({ ...formData, nome: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Slug
                </label>
                <input
                  type="text"
                  required
                  value={formData.slug}
                  onChange={(e) =>
                    setFormData({ ...formData, slug: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    UF
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={2}
                    value={formData.uf}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        uf: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Cidade
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.cidade}
                    onChange={(e) =>
                      setFormData({ ...formData, cidade: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      status: e.target.value as Tenant["status"],
                    })
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="trial">Trial</option>
                  <option value="ativa">Ativa</option>
                  <option value="suspensa">Suspensa</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? "Salvando..." : "Criar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
