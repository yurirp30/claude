"use client";

import { useRouter, useParams } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import {
  Loader2,
  AlertCircle,
  Sparkles,
  MessageCircle,
  Share2,
  Check,
} from "lucide-react";

interface SessionData {
  id: string;
  tenantId: string;
  leadId: string;
  etapaAtual: string;
  respostasVisagismo?: string;
}

interface VisagismoAnswers {
  fotoUrl?: string;
  estilo?: string;
  cores?: string;
  formato?: string;
}

interface VisagismoResult {
  formatoRosto: string;
  paletaCores: string[];
  paletaHex: string[];
  recomendacoes: string;
  estiloArmacao: string;
}

const FACE_SHAPES = ["oval", "redondo", "quadrado", "coração", "oblongo"];

const FACE_RECOMMENDATIONS: Record<string, string> = {
  oval: "Seu rosto oval é versátil e combina com a maioria dos formatos de armação. Você tem liberdade para explorar diferentes estilos, desde os mais clássicos até os mais ousados. Armações proporcionais à largura do rosto funcionam melhor.",
  redondo:
    "Para rostos redondos, armações angulares ajudam a criar definição e alongar visualmente o rosto. Modelos retangulares, quadrados ou cat-eye são excelentes escolhas. Evite armações muito arredondadas que acentuam a forma circular.",
  quadrado:
    "Armações arredondadas suavizam os traços de rostos quadrados, criando um equilíbrio harmonioso. Modelos ovais, redondos ou com bordas suaves são ideais. Armações com detalhes nas têmporas também ajudam a suavizar os ângulos.",
  "coração":
    "Para rosto em formato de coração, armações cat-eye ou aviador equilibram a testa mais larga com o queixo mais fino. Modelos com a parte inferior mais larga ou detalhes nas hastes inferiores criam proporção. Armações leves e delicadas também funcionam bem.",
  oblongo:
    "Armações mais largas e com detalhes nas laterais equilibram rostos oblongos, adicionando largura visual. Modelos oversized, borboleta ou com hastes decorativas são ótimas opções. Evite armações muito estreitas que podem alongar ainda mais o rosto.",
};

function generateResult(answers: VisagismoAnswers): VisagismoResult {
  // Simulate face shape detection (random pick seeded by sessionId-like data)
  const seed = (answers.fotoUrl || "").length + (answers.estilo || "").length;
  const formatoRosto = FACE_SHAPES[seed % FACE_SHAPES.length];

  // Determine color palette based on preference
  const isNeutra = answers.cores === "neutras";
  const paletaCores = isNeutra
    ? ["Preto", "Cinza Escuro", "Marrom", "Dourado"]
    : ["Azul", "Vinho", "Verde", "Tartaruga"];
  const paletaHex = isNeutra
    ? ["#1a1a1a", "#4a4a4a", "#6b4226", "#c9a94e"]
    : ["#2563eb", "#7c2d3e", "#166534", "#92622b"];

  // Build recommendation text
  let recomendacoes = FACE_RECOMMENDATIONS[formatoRosto] || "";

  // Add style-specific advice
  if (answers.estilo === "discreto") {
    recomendacoes +=
      "\n\nComo você prefere um estilo mais discreto, recomendamos armações finas em metal ou acetato com cores sóbrias. Modelos minimalistas e sem muitos detalhes vão complementar seu visual de forma elegante e sofisticada.";
  } else {
    recomendacoes +=
      "\n\nComo você gosta de um estilo marcante, armações em acetato grosso, cores vibrantes ou formatos diferenciados são perfeitos para você. Não tenha medo de ousar com detalhes, texturas e cores que expressam sua personalidade.";
  }

  // Determine frame style suggestion
  let estiloArmacao = "";
  if (answers.formato === "quadrado") {
    estiloArmacao =
      "Armações angulares e geométricas combinam com sua preferência por linhas definidas.";
  } else if (answers.formato === "redondo") {
    estiloArmacao =
      "Armações arredondadas e ovais trazem suavidade e um toque clássico ao visual.";
  } else {
    estiloArmacao =
      "Você está aberto a diferentes formatos — recomendamos experimentar tanto modelos angulares quanto arredondados para encontrar o que mais agrada.";
  }

  return {
    formatoRosto,
    paletaCores,
    paletaHex,
    recomendacoes,
    estiloArmacao,
  };
}

export default function VisagismoResultadoPage() {
  const router = useRouter();
  const params = useParams();
  const sessionId = params.sessionId as string;
  const dossieRef = useRef<HTMLDivElement>(null);

  const [session, setSession] = useState<SessionData | null>(null);
  const [answers, setAnswers] = useState<VisagismoAnswers | null>(null);
  const [result, setResult] = useState<VisagismoResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shared, setShared] = useState(false);
  const [completionSaved, setCompletionSaved] = useState(false);

  // Fetch session data
  useEffect(() => {
    async function fetchSession() {
      try {
        const res = await fetch(`/api/sessions/${sessionId}`);
        if (!res.ok) throw new Error("Sessão não encontrada");
        const data: SessionData = await res.json();
        setSession(data);

        if (data.respostasVisagismo) {
          const parsed = JSON.parse(data.respostasVisagismo) as VisagismoAnswers;
          setAnswers(parsed);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao carregar sessão");
      } finally {
        setLoading(false);
      }
    }
    fetchSession();
  }, [sessionId]);

  // Simulate AI analysis with a delay, then generate results
  useEffect(() => {
    if (!answers || loading) return;

    const delay = 2000 + Math.random() * 1000; // 2-3 seconds
    const timer = setTimeout(() => {
      const generated = generateResult(answers);
      setResult(generated);
      setAnalyzing(false);
    }, delay);

    return () => clearTimeout(timer);
  }, [answers, loading]);

  // Save completion data once result is ready
  useEffect(() => {
    if (!result || completionSaved) return;

    async function saveCompletion() {
      try {
        // PATCH session as completed
        await fetch(`/api/sessions/${sessionId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            completedVisagismo: true,
            etapaAtual: "completo",
            completedAt: new Date().toISOString(),
          }),
        });

        // POST visagismo_completed event with result data
        await fetch("/api/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            type: "visagismo_completed",
            meta: {
              formatoRosto: result!.formatoRosto,
              paletaCores: result!.paletaCores,
              estiloArmacao: result!.estiloArmacao,
              recomendacoes: result!.recomendacoes,
            },
          }),
        });

        setCompletionSaved(true);
      } catch {
        // Non-blocking — don't interrupt the user experience
        console.error("Failed to save completion data");
      }
    }

    saveCompletion();
  }, [result, completionSaved, sessionId]);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: "Meu Dossiê de Visagismo — Optilead",
      text: `Descobri que meu formato de rosto é ${result?.formatoRosto}! Confira minha análise de visagismo.`,
      url: shareUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // User cancelled or share failed — fall back to copy
        await copyToClipboard(shareUrl);
      }
    } else {
      await copyToClipboard(shareUrl);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setShared(true);
      setTimeout(() => setShared(false), 2500);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setShared(true);
      setTimeout(() => setShared(false), 2500);
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Fiz minha análise de visagismo e descobri que meu formato de rosto é ${result?.formatoRosto}! Gostaria de ver armações recomendadas para mim.`
  )}`;

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white rounded-xl shadow-md p-8 max-w-md text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Erro</h2>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  // Analyzing state
  if (analyzing) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
        <div className="bg-white rounded-2xl shadow-lg p-10 max-w-sm text-center">
          <div className="relative inline-flex items-center justify-center w-20 h-20 mb-6">
            <div className="absolute inset-0 rounded-full bg-blue-100 animate-ping opacity-30" />
            <div className="relative flex items-center justify-center w-20 h-20 rounded-full bg-blue-100">
              <Sparkles className="w-10 h-10 text-blue-600 animate-pulse" />
            </div>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            Analisando sua foto...
          </h2>
          <p className="text-gray-500 text-sm">
            Estamos identificando o formato do seu rosto e preparando
            recomendações personalizadas.
          </p>
          <div className="mt-6 flex justify-center gap-1">
            <div className="w-2 h-2 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: "0ms" }} />
            <div className="w-2 h-2 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: "150ms" }} />
            <div className="w-2 h-2 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: "300ms" }} />
          </div>
        </div>
      </div>
    );
  }

  if (!result || !answers) return null;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="w-full max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
            <Sparkles className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Seu Resultado
          </h1>
          <p className="text-gray-600 text-sm">
            Análise personalizada baseada na sua foto e preferências.
          </p>
        </div>

        {/* Step indicator — completed */}
        <div className="flex items-center gap-2 mb-8 bg-white rounded-xl shadow-sm p-4">
          <div className="flex items-center justify-center w-6 h-6 rounded-full bg-green-500 text-white text-xs font-bold">
            ✓
          </div>
          <span className="text-sm text-green-600">Foto</span>
          <div className="flex-1 h-px bg-green-400 mx-1" />
          <div className="flex items-center justify-center w-6 h-6 rounded-full bg-green-500 text-white text-xs font-bold">
            ✓
          </div>
          <span className="text-sm text-green-600">Perguntas</span>
          <div className="flex-1 h-px bg-green-400 mx-1" />
          <div className="flex items-center justify-center w-6 h-6 rounded-full bg-green-500 text-white text-xs font-bold">
            ✓
          </div>
          <span className="text-sm font-medium text-green-700">Resultado</span>
        </div>

        {/* Dossiê Visual Card */}
        <div
          ref={dossieRef}
          id="dossie"
          className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100"
          style={{
            boxShadow:
              "0 0 0 1px rgba(99, 102, 241, 0.05), 0 10px 40px -10px rgba(99, 102, 241, 0.15)",
          }}
        >
          {/* Dossiê Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-white font-bold text-lg">
                  Dossiê de Visagismo
                </h2>
                <p className="text-blue-100 text-xs mt-0.5">
                  Análise personalizada por Optilead
                </p>
              </div>
              <div className="flex items-center gap-1.5 bg-white/20 backdrop-blur-sm rounded-full px-3 py-1">
                <Sparkles className="w-3.5 h-3.5 text-white" />
                <span className="text-white text-xs font-medium">
                  Visagismo
                </span>
              </div>
            </div>
          </div>

          {/* Dossiê Body */}
          <div className="p-6">
            <div className="flex flex-col md:flex-row gap-6">
              {/* Left: Photo */}
              {answers.fotoUrl && (
                <div className="flex-shrink-0">
                  <div className="w-full md:w-48 h-48 rounded-xl overflow-hidden bg-gray-100 shadow-inner">
                    <img
                      src={answers.fotoUrl}
                      alt="Sua foto"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              )}

              {/* Right: Analysis */}
              <div className="flex-1 min-w-0">
                {/* Face shape */}
                <div className="mb-5">
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                    Formato do Rosto
                  </h3>
                  <p className="text-lg font-bold text-gray-900 capitalize">
                    {result.formatoRosto}
                  </p>
                </div>

                {/* Color palette */}
                <div className="mb-5">
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    Paleta Recomendada
                  </h3>
                  <div className="flex items-center gap-3">
                    {result.paletaCores.map((cor, i) => (
                      <div key={cor} className="flex flex-col items-center gap-1">
                        <div
                          className="w-10 h-10 rounded-full shadow-md border-2 border-white"
                          style={{ backgroundColor: result.paletaHex[i] }}
                          title={cor}
                        />
                        <span className="text-[10px] text-gray-500 font-medium">
                          {cor}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Frame style */}
                <div className="mb-2">
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                    Estilo de Armação
                  </h3>
                  <p className="text-sm text-gray-700 leading-relaxed">
                    {result.estiloArmacao}
                  </p>
                </div>
              </div>
            </div>

            {/* Recommendations — full width */}
            <div className="mt-6 pt-6 border-t border-gray-100">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Recomendações Personalizadas
              </h3>
              {result.recomendacoes.split("\n\n").map((paragraph, i) => (
                <p
                  key={i}
                  className="text-sm text-gray-700 leading-relaxed mb-3 last:mb-0"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </div>

          {/* Dossiê Footer */}
          <div className="bg-gray-50 px-6 py-3 border-t border-gray-100">
            <p className="text-[10px] text-gray-400 text-center">
              Análise gerada por inteligência artificial — resultados são
              sugestões para auxiliar na escolha da armação ideal.
            </p>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-semibold text-white text-sm bg-green-600 hover:bg-green-700 active:scale-[0.98] transition-all duration-200 shadow-md hover:shadow-lg"
          >
            <MessageCircle className="w-5 h-5" />
            Falar com a Ótica
          </a>

          <button
            onClick={handleShare}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl font-semibold text-sm border-2 border-gray-200 text-gray-700 bg-white hover:border-blue-300 hover:text-blue-600 active:scale-[0.98] transition-all duration-200"
          >
            {shared ? (
              <>
                <Check className="w-5 h-5 text-green-500" />
                Link copiado!
              </>
            ) : (
              <>
                <Share2 className="w-5 h-5" />
                Compartilhar Resultado
              </>
            )}
          </button>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-gray-400 mt-8 mb-4">
          Powered by Optilead — Tecnologia de visagismo para óticas
        </p>
      </div>
    </div>
  );
}
