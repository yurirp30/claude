"use client";

import { useRouter, useParams } from "next/navigation";
import { useEffect, useRef, useState, useCallback } from "react";
import { Upload, Loader2, Camera, AlertCircle } from "lucide-react";

interface SessionData {
  id: string;
  tenantId: string;
  leadId: string;
  etapaAtual: string;
  respostasVisagismo?: string;
}

export default function VisagismoUploadPage() {
  const router = useRouter();
  const params = useParams();
  const sessionId = params.sessionId as string;

  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function fetchSession() {
      try {
        const res = await fetch(`/api/sessions/${sessionId}`);
        if (!res.ok) throw new Error("Sessão não encontrada");
        const data = await res.json();
        setSession(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao carregar sessão");
      } finally {
        setLoading(false);
      }
    }
    fetchSession();
  }, [sessionId]);

  const handleFile = useCallback((selectedFile: File) => {
    if (!selectedFile.type.startsWith("image/")) {
      setError("Por favor, selecione apenas arquivos de imagem.");
      return;
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("A imagem deve ter no máximo 10MB.");
      return;
    }
    setError(null);
    setFile(selectedFile);
    const objectUrl = URL.createObjectURL(selectedFile);
    setPreview(objectUrl);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) handleFile(droppedFile);
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) handleFile(selectedFile);
  };

  const handleSubmit = async () => {
    if (!file || !session) return;

    setUploading(true);
    setError(null);

    try {
      // Upload the photo
      const formData = new FormData();
      formData.append("file", file);
      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      if (!uploadRes.ok) throw new Error("Falha ao enviar a foto");
      const { url: uploadedUrl } = await uploadRes.json();

      // Update session with photo URL and current step
      const respostasVisagismo = JSON.stringify({ fotoUrl: uploadedUrl });
      const patchRes = await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          etapaAtual: "visagismo_perguntas",
          respostasVisagismo,
        }),
      });
      if (!patchRes.ok) throw new Error("Falha ao atualizar sessão");

      // Post step_completed event
      await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          type: "step_completed",
          meta: { step: "visagismo_upload", fotoUrl: uploadedUrl },
        }),
      });

      // Navigate to questions page
      router.push(`/visagismo/perguntas/${sessionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar foto");
      setUploading(false);
    }
  };

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error && !session) {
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

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 mb-4">
            <Camera className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Análise de Visagismo
          </h1>
          <p className="text-gray-600 text-sm leading-relaxed">
            Envie uma foto frontal bem iluminada para recomendarmos o melhor
            estilo de óculos para você.
          </p>
        </div>

        {/* Upload Card */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-6">
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold">
              1
            </div>
            <span className="text-sm font-medium text-gray-700">
              Enviar foto
            </span>
            <div className="flex-1 h-px bg-gray-200 mx-2" />
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-gray-200 text-gray-400 text-xs font-bold">
              2
            </div>
            <span className="text-sm text-gray-400">Perguntas</span>
            <div className="flex-1 h-px bg-gray-200 mx-2" />
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-gray-200 text-gray-400 text-xs font-bold">
              3
            </div>
            <span className="text-sm text-gray-400">Resultado</span>
          </div>

          {/* Drop zone */}
          {!preview ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all duration-200 ${
                isDragOver
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-300 hover:border-blue-400 hover:bg-gray-50"
              }`}
            >
              <Upload
                className={`w-12 h-12 mx-auto mb-4 transition-colors ${
                  isDragOver ? "text-blue-500" : "text-gray-400"
                }`}
              />
              <p className="text-gray-700 font-medium mb-1">
                Arraste sua foto aqui ou clique para selecionar
              </p>
              <p className="text-gray-400 text-sm">
                Formatos aceitos: JPG, PNG, WebP (máx. 10MB)
              </p>
            </div>
          ) : (
            <div className="relative rounded-xl overflow-hidden bg-gray-100">
              <img
                src={preview}
                alt="Preview da foto"
                className="w-full h-64 object-cover rounded-xl"
              />
              <button
                onClick={() => {
                  setFile(null);
                  if (preview) URL.revokeObjectURL(preview);
                  setPreview(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm text-gray-700 rounded-full px-3 py-1 text-sm font-medium shadow hover:bg-white transition-colors"
              >
                Trocar foto
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleInputChange}
            className="hidden"
          />

          {/* Error message */}
          {error && (
            <div className="mt-4 flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-lg p-3">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Submit button */}
          <button
            onClick={handleSubmit}
            disabled={!file || uploading}
            className={`w-full mt-6 py-3 px-6 rounded-xl font-semibold text-white text-sm transition-all duration-200 flex items-center justify-center gap-2 ${
              !file || uploading
                ? "bg-gray-300 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700 active:scale-[0.98] shadow-md hover:shadow-lg"
            }`}
          >
            {uploading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Enviando...
              </>
            ) : (
              "Enviar e Continuar"
            )}
          </button>
        </div>

        {/* Footer hint */}
        <p className="text-center text-xs text-gray-400 mt-6">
          Sua foto é usada apenas para análise de visagismo e não será
          compartilhada.
        </p>
      </div>
    </div>
  );
}
