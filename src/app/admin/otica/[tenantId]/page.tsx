"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

export default function OticaDetailPage() {
  const { tenantId } = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const [tenant, setTenant] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ nome: "", slug: "", cnpj: "", uf: "", cidade: "", whatsapp: "", pixelMeta: "", pixelGoogle: "", status: "" });

  useEffect(() => {
    if (session?.user?.role !== "admin") return;
    fetch(`/api/admin/tenants/${tenantId}`)
      .then((r) => r.json())
      .then((data) => {
        setTenant(data);
        setForm({
          nome: data.nome || "",
          slug: data.slug || "",
          cnpj: data.cnpj || "",
          uf: data.uf || "",
          cidade: data.cidade || "",
          whatsapp: data.whatsapp || "",
          pixelMeta: data.pixelMeta || "",
          pixelGoogle: data.pixelGoogle || "",
          status: data.status || "",
        });
        setLoading(false);
      });
  }, [tenantId, session]);

  const handleSave = async () => {
    setSaving(true);
    await fetch(`/api/admin/tenants/${tenantId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    alert("Salvo com sucesso!");
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;

  const statusColors: Record<string, string> = { trial: "bg-yellow-100 text-yellow-800", ativa: "bg-green-100 text-green-800", suspensa: "bg-red-100 text-red-800" };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/admin/oticas")} className="text-gray-400 hover:text-gray-600">&larr; Voltar</button>
          <h1 className="text-2xl font-bold text-gray-900">{tenant.nome}</h1>
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[tenant.status] || "bg-gray-100"}`}>{tenant.status}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Leads Total", value: tenant._count?.leads || 0 },
          { label: "Testes Total", value: tenant._count?.testSessions || 0 },
          { label: "Usuários", value: tenant._count?.users || 0 },
          { label: "Criado em", value: new Date(tenant.createdAt).toLocaleDateString("pt-BR") },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <p className="text-sm text-gray-500">{card.label}</p>
            <p className="text-2xl font-bold text-gray-900">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold mb-4">Editar Ótica</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { label: "Nome", key: "nome" },
            { label: "Slug", key: "slug" },
            { label: "CNPJ", key: "cnpj" },
            { label: "UF", key: "uf" },
            { label: "Cidade", key: "cidade" },
            { label: "WhatsApp", key: "whatsapp" },
            { label: "Pixel Meta", key: "pixelMeta" },
            { label: "Pixel Google", key: "pixelGoogle" },
          ].map((field) => (
            <div key={field.key}>
              <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
              <input
                type="text"
                value={(form as any)[field.key]}
                onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            >
              <option value="trial">Trial</option>
              <option value="ativa">Ativa</option>
              <option value="suspensa">Suspensa</option>
            </select>
          </div>
        </div>
        <button onClick={handleSave} disabled={saving} className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {saving ? "Salvando..." : "Salvar"}
        </button>
      </div>

      {tenant.users && tenant.users.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold mb-4">Usuários</h2>
          <table className="w-full">
            <thead><tr className="text-left text-sm text-gray-500 border-b"><th className="pb-2">Nome</th><th className="pb-2">Email</th><th className="pb-2">Cargo</th></tr></thead>
            <tbody className="divide-y divide-gray-50">
              {tenant.users.map((user: any) => (
                <tr key={user.id}><td className="py-2">{user.nome}</td><td className="py-2 text-gray-500">{user.email}</td><td className="py-2"><span className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs">{user.role}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
