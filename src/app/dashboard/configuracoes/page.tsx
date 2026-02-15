"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

export default function ConfiguracoesPage() {
  const { data: session } = useSession();
  const [tenant, setTenant] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({ whatsapp: "", pixelMeta: "", pixelGoogle: "" });

  useEffect(() => {
    if (!session?.user?.tenantId) return;
    fetch(`/api/admin/tenants/${session.user.tenantId}`)
      .then((r) => r.json())
      .then((data) => {
        setTenant(data);
        setForm({
          whatsapp: data.whatsapp || "",
          pixelMeta: data.pixelMeta || "",
          pixelGoogle: data.pixelGoogle || "",
        });
        setLoading(false);
      });
  }, [session]);

  const handleSave = async () => {
    setSaving(true);
    await fetch(`/api/admin/tenants/${session?.user?.tenantId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    alert("Configurações salvas com sucesso!");
  };

  const copyLink = () => {
    const link = `${window.location.origin}/teste/start/${tenant?.slug}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Configurações</h1>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold mb-4">Link do Teste</h2>
        <p className="text-sm text-gray-500 mb-2">Compartilhe este link com seus clientes para iniciar o teste visual.</p>
        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={typeof window !== "undefined" ? `${window.location.origin}/teste/start/${tenant?.slug}` : `/teste/start/${tenant?.slug}`}
            className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-600"
          />
          <button onClick={copyLink} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm whitespace-nowrap">
            {copied ? "Copiado!" : "Copiar"}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold mb-4">WhatsApp</h2>
        <p className="text-sm text-gray-500 mb-2">Número que aparecerá no botão &quot;Falar com a Ótica&quot; dos resultados.</p>
        <input
          type="text"
          placeholder="5511999999999"
          value={form.whatsapp}
          onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
          className="w-full max-w-md px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold mb-4">Pixels de Rastreamento</h2>
        <div className="space-y-4 max-w-md">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pixel Meta (Facebook)</label>
            <input
              type="text"
              placeholder="ID do pixel Meta"
              value={form.pixelMeta}
              onChange={(e) => setForm({ ...form, pixelMeta: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pixel Google</label>
            <input
              type="text"
              placeholder="ID do pixel Google"
              value={form.pixelGoogle}
              onChange={(e) => setForm({ ...form, pixelGoogle: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>
      </div>

      <button onClick={handleSave} disabled={saving} className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
        {saving ? "Salvando..." : "Salvar Configurações"}
      </button>
    </div>
  );
}
