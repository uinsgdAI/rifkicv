import React, { useState } from 'react';
import { Check, Copy, Trash2, Upload } from 'lucide-react';
import type { MediaRecord } from '../../shared/types';
import { resizeImageToWebP } from '../utils/imageResize';
import { adminFetch } from './adminApi';

interface MediaManagerProps {
  media: MediaRecord[];
  token: string | null;
  onChanged: () => Promise<void>;
}

export function MediaManager({ media, token, onChanged }: MediaManagerProps) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [altEn, setAltEn] = useState('');
  const [altId, setAltId] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const handleFilePick = (file: File | null) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPEG, PNG, or WebP images are supported.');
      return;
    }
    setError(null);
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    handleFilePick(e.dataTransfer.files?.[0] || null);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Select an image file first.');
      return;
    }
    if (altEn.trim().length < 2 || altId.trim().length < 2) {
      setError('Both English and Indonesian alt texts are required.');
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const resized = await resizeImageToWebP(selectedFile, 1600, 0.86);
      const form = new FormData();
      form.append('file', new File([resized.blob], resized.fileName, { type: 'image/webp' }));
      form.append('alt_en', altEn.trim());
      form.append('alt_id', altId.trim());
      form.append('width', String(resized.width));
      form.append('height', String(resized.height));

      await adminFetch('/api/admin/media', token, {
        method: 'POST',
        body: form,
      });

      setSelectedFile(null);
      setAltEn('');
      setAltId('');
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await adminFetch(`/api/admin/media/${id}`, token, { method: 'DELETE' });
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleCopy = async (id: number, key: string) => {
    const url = `/api/media/${key}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleUpload}
        className="neo-card-sm rounded-2xl bg-white p-6 space-y-4"
      >
        <h3 className="font-display text-xl font-bold">Upload Image to R2 (Auto-WebP)</h3>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
            dragActive
              ? 'border-[#2438d6] bg-[#2438d6]/10'
              : 'border-[#10143a]/40 bg-[#f6f7ff]'
          }`}
        >
          <Upload className="w-6 h-6 mx-auto mb-2 text-[#2438d6]" />
          <p className="text-sm font-medium mb-2">
            {selectedFile
              ? `Selected: ${selectedFile.name}`
              : 'Drag and drop JPEG, PNG, or WebP here (max 5 MB)'}
          </p>
          <label className="inline-block px-4 py-2 bg-white border-2 border-[#10143a] rounded-full text-xs font-bold cursor-pointer hover:bg-[#ffd23f]">
            Choose File
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="media-alt-en" className="block font-mono text-xs mb-1">
              Alt Text (English) *
            </label>
            <input
              id="media-alt-en"
              type="text"
              required
              value={altEn}
              onChange={(e) => setAltEn(e.target.value)}
              placeholder="e.g. Summit view at Mount Papandayan"
              className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
            />
          </div>
          <div>
            <label htmlFor="media-alt-id" className="block font-mono text-xs mb-1">
              Alt Text (Indonesian) *
            </label>
            <input
              id="media-alt-id"
              type="text"
              required
              value={altId}
              onChange={(e) => setAltId(e.target.value)}
              placeholder="e.g. Pemandangan puncak Gunung Papandayan"
              className="w-full px-3 py-2 border-2 border-[#10143a] rounded-lg text-sm"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-[#dc2626]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={uploading}
          className="neo-btn px-5 py-2.5 bg-[#2438d6] text-white font-bold text-sm rounded-full cursor-pointer disabled:opacity-50"
        >
          {uploading ? 'Resizing & Uploading...' : 'Resize to WebP & Upload'}
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {media.map((m) => (
          <div key={m.id} className="neo-card-sm rounded-xl bg-white overflow-hidden">
            <img
              src={`/api/media/${m.r2_key}`}
              alt={m.alt_en}
              width={m.width}
              height={m.height}
              className="w-full aspect-[4/3] object-cover border-b-2 border-[#10143a]"
            />
            <div className="p-3.5 space-y-2">
              <p className="text-xs font-medium truncate">{m.alt_en}</p>
              <p className="font-mono text-[11px] text-[#10143a]/65 truncate">
                {m.width}×{m.height} · /api/media/{m.r2_key}
              </p>
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleCopy(m.id, m.r2_key)}
                  className="px-3 py-1.5 border border-[#10143a] rounded-full text-xs font-mono inline-flex items-center gap-1.5 hover:bg-[#ffd23f] cursor-pointer"
                >
                  {copiedId === m.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === m.id ? 'Copied' : 'Copy URL'}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete media ${m.alt_en}`}
                  onClick={() => handleDelete(m.id)}
                  className="p-1.5 text-[#dc2626] hover:bg-[#fee2e2] rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
