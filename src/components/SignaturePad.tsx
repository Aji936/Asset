import React, { useRef, useState } from 'react';
import { Eraser, PenTool, Stamp, Upload } from 'lucide-react';

interface SignaturePadProps {
  title: string;
  nameValue: string;
  onNameChange: (val: string) => void;
  namePlaceholder: string;
  signatureData: string;
  onSignatureChange: (dataUrl: string) => void;
  stampData: string;
  onStampChange: (dataUrl: string) => void;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({
  title,
  nameValue,
  onNameChange,
  namePlaceholder,
  signatureData,
  onSignatureChange,
  stampData,
  onStampChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [mode, setMode] = useState<'draw' | 'upload'>('draw');

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getPos(e);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    setDrawing(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!drawing) return;
    setDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    onSignatureChange(canvas.toDataURL('image/png'));
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    onSignatureChange('');
  };

  const readImageFile = (file: File | undefined, cb: (dataUrl: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') cb(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-slate-700">{title}</span>
        <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setMode('draw')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-medium cursor-pointer ${
              mode === 'draw' ? 'bg-blue-600 text-white' : 'text-slate-600'
            }`}
          >
            <PenTool className="h-3 w-3" />
            Tulis
          </button>
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-medium cursor-pointer ${
              mode === 'upload' ? 'bg-blue-600 text-white' : 'text-slate-600'
            }`}
          >
            <Upload className="h-3 w-3" />
            Upload
          </button>
        </div>
      </div>

      <input
        type="text"
        value={nameValue}
        onChange={(e) => onNameChange(e.target.value)}
        placeholder={namePlaceholder}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-500 outline-none"
      />

      {mode === 'draw' ? (
        <div className="space-y-1.5">
          <div className="relative rounded-lg border border-dashed border-slate-300 bg-white overflow-hidden">
            <canvas
              ref={canvasRef}
              width={400}
              height={130}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-28 touch-none cursor-crosshair block"
            />
            {!signatureData && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
                Goreskan tanda tangan di sini
              </div>
            )}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={clearCanvas}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-rose-600 cursor-pointer"
            >
              <Eraser className="h-3 w-3" />
              Hapus TTD
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <label className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 bg-white py-4 px-3 text-xs text-slate-500 hover:border-blue-400 hover:bg-blue-50/30 cursor-pointer transition-colors">
            <Upload className="h-4 w-4 text-slate-400" />
            <span>Pilih gambar tanda tangan (PNG/JPG)</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => readImageFile(e.target.files?.[0], onSignatureChange)}
            />
          </label>
          {signatureData && (
            <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg p-2">
              <img src={signatureData} alt="Preview TTD" className="h-12 object-contain" />
              <button
                type="button"
                onClick={() => onSignatureChange('')}
                className="text-xs text-rose-600 hover:underline cursor-pointer"
              >
                Hapus
              </button>
            </div>
          )}
        </div>
      )}

      {/* Optional Stamp Upload */}
      <div className="pt-1 border-t border-slate-200/70 flex items-center justify-between gap-2">
        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-700 cursor-pointer">
          <Stamp className="h-3.5 w-3.5" />
          <span>{stampData ? 'Ganti Stempel' : 'Upload Stempel (Opsional)'}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => readImageFile(e.target.files?.[0], onStampChange)}
          />
        </label>
        {stampData && (
          <div className="flex items-center gap-2">
            <img src={stampData} alt="Preview Stempel" className="h-8 w-8 object-contain rounded border border-slate-200 bg-white" />
            <button
              type="button"
              onClick={() => onStampChange('')}
              className="text-[11px] text-rose-600 hover:underline cursor-pointer"
            >
              Hapus
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
