import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Upload, Link as LinkIcon, X } from 'lucide-react';
import { teasersApi } from '../../api/teasers.api';
import { campaignsApi } from '../../api/campaigns.api';
import { mediaApi } from '../../api/media.api';
import { dictionariesApi } from '../../api/dictionaries.api';
import { useAccount } from '../../context/AccountContext';
import { useToast } from '../../context/ToastContext';
import { AppApiError } from '../../api/client';

export function CreateTeaserPage() {
  const { selectedClientId } = useAccount();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [campaignId, setCampaignId] = useState(searchParams.get('campaignId') || '');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [imageSource, setImageSource] = useState<'url' | 'device'>('url');
  const [mediaUrl, setMediaUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [description, setDescription] = useState('');
  const [callToActionId, setCallToActionId] = useState('');
  const [adType, setAdType] = useState('');
  const [price, setPrice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const campaignsQuery = useQuery({
    queryKey: ['teaser-create-local-campaigns', selectedClientId],
    queryFn: () => campaignsApi.listLocal(selectedClientId),
    enabled: Boolean(selectedClientId)
  });

  const ctaQuery = useQuery({
    queryKey: ['dict-cta', selectedClientId, campaignId],
    queryFn: () => dictionariesApi.getCallToActions(Number(campaignId), selectedClientId),
    enabled: Boolean(selectedClientId && campaignId)
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
    if (filePreview) URL.revokeObjectURL(filePreview);
    setFilePreview(file ? URL.createObjectURL(file) : null);
  };

  const handleRemoveFile = () => {
    if (filePreview) URL.revokeObjectURL(filePreview);
    setSelectedFile(null);
    setFilePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientId) return;

    setSubmitting(true);
    try {
      let resolvedMediaId: number | undefined;

      if (imageSource === 'device') {
        if (!selectedFile) {
          showToast('Please select an image file from your device', 'error');
          setSubmitting(false);
          return;
        }
        const uploaded = await mediaApi.uploadFile(selectedFile, selectedClientId);
        resolvedMediaId = uploaded.id;
      }

      const payload: Record<string, unknown> = {
        campaignId: Number(campaignId),
        title: title.trim(),
        url: url.trim(),
        ...(resolvedMediaId ? { mediaId: resolvedMediaId } : { mediaUrl: mediaUrl.trim() })
      };
      if (description.trim()) payload.description = description.trim();
      if (callToActionId) payload.callToActionId = Number(callToActionId);
      if (adType) payload.adType = adType;
      if (price) payload.price = Number(price);

      const res = await teasersApi.create(payload, selectedClientId);
      showToast(`Teaser #${res.mgid.id} created`, 'success');
      navigate(`/teasers/${res.mgid.id}`);
    } catch (err) {
      showToast(err instanceof AppApiError ? err.message : 'Failed to create teaser', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <button
        onClick={() => navigate('/teasers')}
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Teasers
      </button>

      <div>
        <h1 className="text-xl font-bold text-slate-900">Create Teaser</h1>
        <p className="text-sm text-slate-500">Provide an image URL or upload an image from your device</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Campaign *</label>
          <select
            required
            value={campaignId}
            onChange={(e) => setCampaignId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Select campaign...</option>
            {(campaignsQuery.data || []).map((c) => (
              <option key={c.mgidCampaignId} value={c.mgidCampaignId}>
                {c.name} (#{c.mgidCampaignId})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Teaser Title *</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="Catchy headline"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Landing Page URL *</label>
          <input
            required
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="https://example.com/offer"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-slate-700">Creative Image *</label>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setImageSource('url')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md ${
                  imageSource === 'url' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'
                }`}
              >
                <LinkIcon className="w-3.5 h-3.5" /> Image URL
              </button>
              <button
                type="button"
                onClick={() => setImageSource('device')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md ${
                  imageSource === 'device' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600'
                }`}
              >
                <Upload className="w-3.5 h-3.5" /> Upload from Device
              </button>
            </div>
          </div>

          {imageSource === 'url' ? (
            <>
              <input
                required
                type="url"
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="https://cdn.example.com/image.jpg"
              />
              {mediaUrl && (
                <img
                  src={mediaUrl}
                  alt="Preview"
                  className="mt-2 h-24 rounded-lg border border-slate-200 object-cover"
                  onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                />
              )}
            </>
          ) : (
            <div>
              <input
                ref={fileInputRef}
                required={!selectedFile}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              {filePreview && (
                <div className="mt-2 inline-flex items-start gap-2">
                  <img
                    src={filePreview}
                    alt="Device preview"
                    className="h-24 rounded-lg border border-slate-200 object-cover"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <X className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-sm font-medium text-slate-700">Description</label>
            <span className="text-xs text-slate-400">{description.length}/90</span>
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={90}
            rows={2}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Call to Action <span className="text-xs font-normal text-slate-400">(Optional)</span>
            </label>
            <select
              value={callToActionId}
              onChange={(e) => setCallToActionId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">None</option>
              {(ctaQuery.data || []).map((cta) => (
                <option key={cta.id} value={cta.id}>
                  {cta.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Ad Type <span className="text-xs font-normal text-slate-400">(Optional)</span>
            </label>
            <select
              value={adType}
              onChange={(e) => setAdType(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">Unassigned</option>
              <option value="pg">PG</option>
              <option value="r">R</option>
              <option value="nc17">NC-17</option>
              <option value="nsfw">NSFW</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              CPC Price (₹ INR) <span className="text-xs font-normal text-slate-400">(Optional)</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/teasers')}
            className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? 'Creating...' : 'Create Teaser'}
          </button>
        </div>
      </form>
    </div>
  );
}
