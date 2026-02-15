"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

export default function AdminAssetsPage() {
  const { data: session } = useSession();
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editAsset, setEditAsset] = useState<any>(null);
  const [form, setForm] = useState({ tipo: "ishihara", nome: "", url: "", gabarito: "", ordem: 0 });

  const fetchAssets = () => {
    fetch("/api/assets").then((r) => r.json()).then((data) => { setAssets(data); setLoading(false); });
  };

  useEffect(() => {
    if (session?.user?.role === "admin") fetchAssets();
  }, [session]);

  const handleSubmit = async () => {
    if (editAsset) {
      await fetch(`/api/assets/${editAsset.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    } else {
      await fetch("/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    }
    setShowModal(false);
    setEditAsset(null);
    setForm({ tipo: "ishihara", nome: "", url: "", gabarito: "", ordem: 0 });
    fetchAssets();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza?")) return;
    await fetch(`/api/assets/${id}`, { method: "DELETE" });
    fetchAssets();
  };

  const tipos = ["ishihara", "snellen_longe", "snellen_perto", "duocromia"];
  const tipoLabels: Record<string, string> = { ishihara: "Ishihara", snellen_longe: "Snellen Longe", snellen_perto: "Snellen Perto", duocromia: "Duocromia" };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Assets</h1>
        <button onClick={() => { setEditAsset(null); setForm({ tipo: "ishihara", nome: "", url: "", gabarito: "", ordem: 0 }); setShowModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          Novo Asset
        </button>
      </div>

      {tipos.map((tipo) => {
        const tipoAssets = assets.filter((a) => a.tipo === tipo);
        if (tipoAssets.length === 0) return null;
        return (
          <div key={tipo} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold mb-4">{tipoLabels[tipo]}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tipoAssets.sort((a: any, b: any) => a.ordem - b.ordem).map((asset: any) => (
                <div key={asset.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="aspect-video bg-gray-100 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                    {asset.url ? (
                      <img src={asset.url} alt={asset.nome} className="max-h-full object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                    ) : (
                      <span className="text-gray-400 text-sm">Sem imagem</span>
                    )}
                  </div>
                  <h3 className="font-medium text-sm">{asset.nome}</h3>
                  <p className="text-xs text-gray-500 mt-1">Gabarito: <span className="font-mono bg-gray-100 px-1 rounded">{asset.gabarito || "N/A"}</span></p>
                  <p className="text-xs text-gray-400 mt-1">Ordem: {asset.ordem}</p>
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => { setEditAsset(asset); setForm({ tipo: asset.tipo, nome: asset.nome, url: asset.url || "", gabarito: asset.gabarito || "", ordem: asset.ordem }); setShowModal(true); }} className="text-xs text-blue-600 hover:text-blue-800">Editar</button>
                    <button onClick={() => handleDelete(asset.id)} className="text-xs text-red-600 hover:text-red-800">Excluir</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {assets.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center text-gray-400">
          Nenhum asset cadastrado. Clique em &quot;Novo Asset&quot; para começar.
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold mb-4">{editAsset ? "Editar Asset" : "Novo Asset"}</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                  {tipos.map((t) => <option key={t} value={t}>{tipoLabels[t]}</option>)}
                </select>
              </div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Nome</label><input type="text" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">URL da Imagem</label><input type="text" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Gabarito</label><input type="text" value={form.gabarito} onChange={(e) => setForm({ ...form, gabarito: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Ordem</label><input type="number" value={form.ordem} onChange={(e) => setForm({ ...form, ordem: parseInt(e.target.value) || 0 })} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
              <button onClick={handleSubmit} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Salvar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
