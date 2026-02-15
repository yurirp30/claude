"use client";

import React, { useState, FormEvent } from "react";
import Link from "next/link";
import { Share2, Eye, Users, CheckCircle, BarChart3, Monitor, ShieldCheck } from "lucide-react";

const UF_OPTIONS = [
  "AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT",
  "PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO",
];

export default function LandingPage() {
  const [form, setForm] = useState({
    nome: "",
    whatsapp: "",
    email: "",
    nomeOtica: "",
    uf: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Erro ao enviar. Tente novamente.");
      setSubmitted(true);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Erro ao enviar. Tente novamente.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-gray-800">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-6 py-4">
          <span className="font-bold text-2xl text-blue-600">Optilead</span>
          <Link
            href="/login"
            className="text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
          >
            Entrar
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-white py-20 px-6">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold leading-tight text-gray-900 mb-6">
            Transforme visitantes em pacientes com triagem visual inteligente
          </h1>
          <p className="text-lg md:text-xl text-gray-600 max-w-3xl mx-auto mb-10">
            Teste de acuidade visual e visagismo que gera leads qualificados para sua ótica.
          </p>
          <a
            href="#interesse"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-4 rounded-lg text-lg transition-colors"
          >
            Quero usar na minha ótica
          </a>
        </div>
      </section>

      {/* Como funciona */}
      <section className="bg-gray-50 py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Como funciona</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: <Share2 className="w-10 h-10 text-blue-600" />,
                title: "Compartilhe o link",
                desc: "Envie o link personalizado da sua ótica para seus clientes via WhatsApp, redes sociais ou no ponto de venda.",
              },
              {
                icon: <Eye className="w-10 h-10 text-blue-600" />,
                title: "Cliente faz o teste",
                desc: "O cliente realiza o teste de acuidade visual ou visagismo de forma rápida e interativa pelo celular.",
              },
              {
                icon: <Users className="w-10 h-10 text-blue-600" />,
                title: "Receba o lead",
                desc: "Os dados e resultados do cliente chegam direto no seu dashboard, prontos para conversão.",
              },
            ].map((step, i) => (
              <div
                key={i}
                className="bg-white rounded-xl shadow-sm p-8 text-center flex flex-col items-center"
              >
                <div className="mb-4">{step.icon}</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{step.title}</h3>
                <p className="text-gray-600">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Módulos do MVP */}
      <section className="bg-white py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Módulos do MVP</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-8">
              <div className="flex items-center gap-3 mb-4">
                <CheckCircle className="w-8 h-8 text-blue-600" />
                <h3 className="text-xl font-semibold text-gray-900">Acuidade Visual</h3>
              </div>
              <p className="text-gray-600">
                Teste de triagem em 6 etapas: calibração de distância, teste monocular (olho
                direito e esquerdo), teste binocular, questionário de sintomas e coleta de dados
                para geração do lead. Resultados instantâneos com recomendação personalizada.
              </p>
            </div>
            <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-8">
              <div className="flex items-center gap-3 mb-4">
                <Monitor className="w-8 h-8 text-blue-600" />
                <h3 className="text-xl font-semibold text-gray-900">Visagismo</h3>
              </div>
              <p className="text-gray-600">
                O cliente envia uma foto do rosto e recebe uma recomendação de armação ideal com
                base em inteligência artificial. Analisa formato do rosto, proporções e estilo para
                sugerir os modelos mais adequados da sua ótica.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Dashboard e Leads */}
      <section className="bg-gray-50 py-20 px-6">
        <div className="max-w-6xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">Dashboard e Leads</h2>
          <div className="flex justify-center mb-8">
            <BarChart3 className="w-12 h-12 text-blue-600" />
          </div>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            Acompanhe seus leads em tempo real com um painel Kanban intuitivo. Visualize gráficos
            de conversão, filtre por período, status e origem. Gerencie o funil completo — do
            primeiro clique até o agendamento da consulta — tudo em um só lugar.
          </p>
        </div>
      </section>

      {/* Tracking */}
      <section className="bg-white py-20 px-6">
        <div className="max-w-6xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">Tracking</h2>
          <div className="flex justify-center mb-8">
            <ShieldCheck className="w-12 h-12 text-blue-600" />
          </div>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            Integração nativa com pixels do Meta (Facebook/Instagram) e Google Ads. Acompanhe
            eventos de conversão, otimize campanhas e mensure o ROI de cada canal diretamente na
            plataforma.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-gray-50 py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Perguntas Frequentes
          </h2>
          <div className="max-w-3xl mx-auto space-y-4">
            {[
              {
                q: "Substitui consulta oftalmológica?",
                a: "Não. Este é um teste de triagem visual que indica a necessidade de uma avaliação profissional. Ele não substitui o exame oftalmológico completo, mas ajuda a identificar possíveis problemas e encaminhar o cliente para o especialista.",
              },
              {
                q: "Como os leads chegam?",
                a: "Cada ótica recebe um link único e personalizado. Quando o cliente completa o teste por esse link, seus dados e resultados aparecem automaticamente no dashboard da ótica em tempo real.",
              },
              {
                q: "Posso personalizar?",
                a: "Sim, com logo e cores da sua ótica. O teste e a página de resultados podem ser personalizados para manter a identidade visual da sua marca.",
              },
              {
                q: "Quanto custa?",
                a: "Entre em contato para conhecer nossos planos. Temos opções para óticas de todos os tamanhos, desde lojas individuais até redes com múltiplas unidades.",
              },
              {
                q: "LGPD?",
                a: "Todos os dados são coletados com consentimento explícito do usuário. Seguimos rigorosamente a Lei Geral de Proteção de Dados, com termos de uso claros e opção de exclusão de dados a qualquer momento.",
              },
            ].map((item, i) => (
              <details
                key={i}
                className="bg-white rounded-xl shadow-sm border border-gray-100 group"
              >
                <summary className="cursor-pointer px-6 py-4 font-semibold text-gray-900 list-none flex items-center justify-between">
                  {item.q}
                  <span className="text-blue-600 ml-2 group-open:rotate-45 transition-transform text-xl">+</span>
                </summary>
                <div className="px-6 pb-4 text-gray-600">{item.a}</div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Interest Form */}
      <section id="interesse" className="bg-white py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-4">
            Tenho interesse
          </h2>
          <p className="text-center text-gray-600 mb-10">
            Preencha o formulário e entraremos em contato.
          </p>
          <div className="max-w-lg mx-auto">
            {submitted ? (
              <div className="bg-green-50 border border-green-200 rounded-xl p-8 text-center">
                <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-green-800 mb-2">Enviado com sucesso!</h3>
                <p className="text-green-700">
                  Obrigado pelo interesse. Entraremos em contato em breve.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="nome" className="block text-sm font-medium text-gray-700 mb-1">
                    Nome
                  </label>
                  <input
                    id="nome"
                    name="nome"
                    type="text"
                    required
                    value={form.nome}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Seu nome completo"
                  />
                </div>
                <div>
                  <label htmlFor="whatsapp" className="block text-sm font-medium text-gray-700 mb-1">
                    WhatsApp
                  </label>
                  <input
                    id="whatsapp"
                    name="whatsapp"
                    type="tel"
                    required
                    value={form.whatsapp}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="(00) 00000-0000"
                  />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                    E-mail
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="seu@email.com"
                  />
                </div>
                <div>
                  <label htmlFor="nomeOtica" className="block text-sm font-medium text-gray-700 mb-1">
                    Nome da Ótica
                  </label>
                  <input
                    id="nomeOtica"
                    name="nomeOtica"
                    type="text"
                    required
                    value={form.nomeOtica}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Nome da sua ótica"
                  />
                </div>
                <div>
                  <label htmlFor="uf" className="block text-sm font-medium text-gray-700 mb-1">
                    UF
                  </label>
                  <select
                    id="uf"
                    name="uf"
                    required
                    value={form.uf}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                  >
                    <option value="">Selecione o estado</option>
                    {UF_OPTIONS.map((uf) => (
                      <option key={uf} value={uf}>
                        {uf}
                      </option>
                    ))}
                  </select>
                </div>
                {error && (
                  <p className="text-red-600 text-sm">{error}</p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-lg transition-colors"
                >
                  {submitting ? "Enviando..." : "Enviar"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm">&copy; 2025 Optilead. Todos os direitos reservados.</p>
          <div className="flex gap-6 text-sm">
            <Link href="/termos" className="hover:text-white transition-colors">
              Termos
            </Link>
            <Link href="/politica" className="hover:text-white transition-colors">
              Política
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
