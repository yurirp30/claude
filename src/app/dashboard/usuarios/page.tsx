"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

export default function DashboardUsuariosPage() {
  const { data: session } = useSession();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);
  const [form, setForm] = useState({ nome: "", email: "", senha: "", role: "seller" });

  const fetchUsers = () => {
    if (!session?.user?.tenantId) return;
    fetch(`/api/users?tenantId=${session.user.tenantId}`)
      .then((r) => r.json())
      .then((data) => { setUsers(data); setLoading(false); });
  };

  useEffect(() => { fetchUsers(); }, [session]);

  const handleSubmit = async () => {
    if (editUser) {
      await fetch(`/api/users/${editUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: form.nome, email: form.email, role: form.role }),
      });
    } else {
      await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: form.nome, email: form.email, senha: form.senha, role: form.role, tenantId: session?.user?.tenantId }),
      });
    }
    setShowModal(false);
    setEditUser(null);
    setForm({ nome: "", email: "", senha: "", role: "seller" });
    fetchUsers();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este usuário?")) return;
    await fetch(`/api/users/${id}`, { method: "DELETE" });
    fetchUsers();
  };

  const roleColors: Record<string, string> = { owner: "bg-purple-50 text-purple-700", manager: "bg-blue-50 text-blue-700", seller: "bg-gray-100 text-gray-700" };
  const roleLabels: Record<string, string> = { owner: "Proprietário", manager: "Gerente", seller: "Vendedor" };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Usuários</h1>
        <button onClick={() => { setEditUser(null); setForm({ nome: "", email: "", senha: "", role: "seller" }); setShowModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          Novo Usuário
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead><tr className="text-left text-sm text-gray-500 border-b bg-gray-50"><th className="px-6 py-3">Nome</th><th className="px-6 py-3">Email</th><th className="px-6 py-3">Cargo</th><th className="px-6 py-3">Ações</th></tr></thead>
          <tbody className="divide-y divide-gray-50">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-medium">{user.nome}</td>
                <td className="px-6 py-4 text-gray-500">{user.email}</td>
                <td className="px-6 py-4"><span className={`px-2 py-1 rounded text-xs font-medium ${roleColors[user.role] || "bg-gray-100"}`}>{roleLabels[user.role] || user.role}</span></td>
                <td className="px-6 py-4 space-x-2">
                  <button onClick={() => { setEditUser(user); setForm({ nome: user.nome, email: user.email, senha: "", role: user.role }); setShowModal(true); }} className="text-blue-600 hover:text-blue-800 text-sm">Editar</button>
                  <button onClick={() => handleDelete(user.id)} className="text-red-600 hover:text-red-800 text-sm">Excluir</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && <div className="p-8 text-center text-gray-400">Nenhum usuário cadastrado.</div>}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold mb-4">{editUser ? "Editar Usuário" : "Novo Usuário"}</h2>
            <div className="space-y-3">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Nome</label><input type="text" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              {!editUser && <div><label className="block text-sm font-medium text-gray-700 mb-1">Senha</label><input type="password" value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cargo</label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="owner">Proprietário</option>
                  <option value="manager">Gerente</option>
                  <option value="seller">Vendedor</option>
                </select>
              </div>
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
