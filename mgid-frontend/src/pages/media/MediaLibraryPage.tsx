import { useState } from 'react';
import { Upload, Copy, Check } from 'lucide-react';
import { mediaApi } from '../../api/media.api';
import { useAccount } from '../../context/AccountContext';
import { useToast } from '../../context/ToastContext';
import { AppApiError } from '../../api/client';
import type { MediaAsset } from '../../types/mgid';

export function MediaLibraryPage() {
  const { selectedClientId } = useAccount();
  const { showToast } = useToast();

  const [url, setUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [assets, setAssets] = useState<MediaAsset[]>(() => {
    try {
      const saved = localStorage.getItem('adbliss_mgid_media');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientId) {
      showToast('Please connect an MGID account first', 'error');
      return;
    }
    setUploading(true);
    try {
      const asset = await mediaApi.upload(url.trim(), selectedClientId);
      const updated = [asset, ...assets];
      setAssets(updated);
      localStorage.setItem('adbliss_mgid_media', JSON.stringify(updated));
      setUrl('');
      showToast(`Media #${asset.id} uploaded`, 'success');
    } catch (err) {
      showToast(err instanceof AppApiError ? err.message : 'Media upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const copyLink = (asset: MediaAsset) => {
    navigator.clipboard.writeText(asset.link);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Media Library</h1>
        <p className="text-sm text-slate-500">Upload images by URL to your MGID media library</p>
      </div>

      <form onSubmit={handleUpload} className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row gap-3">
        <input
          type="url"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com/creative-image.jpg"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={uploading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          <Upload className="w-4 h-4" /> {uploading ? 'Uploading...' : 'Upload Media'}
        </button>
      </form>

      {assets.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
          No media uploaded in this session yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {assets.map((asset) => (
            <div key={asset.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <img src={asset.link} alt={`Media ${asset.id}`} className="w-full h-40 object-cover bg-slate-100" />
              <div className="p-4 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">Media #{asset.id}</p>
                  <p className="text-xs text-slate-500 truncate">{asset.type}</p>
                </div>
                <button
                  onClick={() => copyLink(asset)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {copiedId === asset.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedId === asset.id ? 'Copied' : 'Copy URL'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
