import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("pt-BR");
}

export function formatDateTime(date: Date | string): string {
  return new Date(date).toLocaleString("pt-BR");
}

export function calculateScore(session: {
  respostasIshihara?: string | null;
  respostasSnellenLonge?: string | null;
  respostasSnellenPerto?: string | null;
  respostasDuocromia?: string | null;
  respostasAnamnese?: string | null;
}): { score: number; riscoNivel: string; recomendacao: string } {
  let score = 0;

  // Ishihara errors
  if (session.respostasIshihara) {
    const ishihara = JSON.parse(session.respostasIshihara);
    const errors = ishihara.filter((r: { correct: boolean }) => !r.correct).length;
    if (errors >= 2) score += 2;
  }

  // Snellen longe
  if (session.respostasSnellenLonge) {
    const snellen = JSON.parse(session.respostasSnellenLonge);
    if (!snellen.acertou) score += 2;
  }

  // Snellen perto
  if (session.respostasSnellenPerto) {
    const snellen = JSON.parse(session.respostasSnellenPerto);
    if (!snellen.acertou) score += 2;
  }

  // Duocromia
  if (session.respostasDuocromia) {
    const duocromia = JSON.parse(session.respostasDuocromia);
    if (duocromia.resposta !== "igual") score += 1;
  }

  // Sintomas
  if (session.respostasAnamnese) {
    const anamnese = JSON.parse(session.respostasAnamnese);
    if (
      anamnese.sintomas?.includes("dor_cabeca") ||
      anamnese.sintomas?.includes("tontura")
    ) {
      score += 1;
    }
  }

  let riscoNivel: string;
  let recomendacao: string;
  if (score <= 1) {
    riscoNivel = "baixo";
    recomendacao = "suave";
  } else if (score <= 3) {
    riscoNivel = "medio";
    recomendacao = "recomendada";
  } else {
    riscoNivel = "alto";
    recomendacao = "urgente";
  }

  return { score, riscoNivel, recomendacao };
}

export const LEAD_STATUS_LABELS: Record<string, string> = {
  novo: "Novo",
  contatado: "Contatado",
  agendado: "Agendado",
  venda: "Venda",
  perdido: "Lead Perdido",
};

export const RISCO_LABELS: Record<string, string> = {
  baixo: "Baixo",
  medio: "Médio",
  alto: "Alto",
};

export const RECOMENDACAO_LABELS: Record<string, string> = {
  suave: "Consulta sugerida",
  recomendada: "Consulta recomendada",
  urgente: "Consulta urgente",
};

export const MOTIVO_PERDA_OPTIONS = [
  { value: "nao_respondeu", label: "Não respondeu" },
  { value: "sem_interesse", label: "Sem interesse" },
  { value: "fora_regiao", label: "Fora da região" },
  { value: "preco", label: "Preço" },
  { value: "outro", label: "Outro" },
];
