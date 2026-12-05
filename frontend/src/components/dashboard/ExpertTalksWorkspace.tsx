'use client';

import React, { useEffect, useState } from 'react';
import { Video, Plus, Edit2, Trash2, Upload, Loader2, Save, Eye, EyeOff } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import {
  DashboardModal,
  ErrorNotice,
  FIELD_INPUT_CLASS,
  MediaUploadInput,
} from './DashboardShared';

interface ExpertTalkItem {
  _id: string;
  title: string;
  guestName: string;
  guestDesignation: string;
  topic: string;
  videoUrl: string;
  thumbnailUrl: string;
  durationLabel: string;
  durationSeconds: number;
  orderIndex: number;
  isVisible: boolean;
}

const MAX_VIDEO_BYTES = 500 * 1024 * 1024;

const formatSeconds = (totalSeconds: number): string => {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '';
  const rounded = Math.round(totalSeconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${secs < 10 ? `0${secs}` : secs}`;
};

const derivePosterFromVideoUrl = (videoUrl: string): string => {
  const clean = videoUrl.trim();
  const marker = '/video/upload/';
  if (!clean.includes('res.cloudinary.com') || !clean.includes(marker)) return '';
  const [prefix, rest] = clean.split(marker);
  const replaced = rest.replace(/\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i, '.jpg');
  const jpgPath = replaced === rest ? `${rest}.jpg` : replaced;
  return `${prefix}${marker}so_1,f_jpg,q_auto/${jpgPath}`;
};

const readLocalVideoDuration = (file: File): Promise<number> =>
  new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.onloadedmetadata = () => {
      const secs = Number.isFinite(probe.duration) ? Math.round(probe.duration) : 0;
      URL.revokeObjectURL(objectUrl);
      resolve(secs);
    };
    probe.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(0);
    };
    probe.src = objectUrl;
  });

const uploadDirectToCloudinary = (
  file: File,
  sig: { cloudName: string; apiKey: string; timestamp: number; signature: string; folder: string },
  onProgress: (pct: number) => void
): Promise<string> =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${sig.cloudName}/video/upload`);
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
    };
    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && parsed.secure_url) {
          onProgress(100);
          resolve(parsed.secure_url);
        } else {
          reject(new Error(parsed.error?.message || `Cloudinary upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error('Invalid upload response'));
      }
    };
    xhr.onerror = () => reject(new Error('Network error during upload'));
    const fd = new FormData();
    fd.append('file', file);
    fd.append('api_key', String(sig.apiKey));
    fd.append('timestamp', String(sig.timestamp));
    fd.append('signature', String(sig.signature));
    fd.append('folder', sig.folder);
    xhr.send(fd);
  });

export const ExpertTalksWorkspace: React.FC = () => {
  const { isSuperAdmin, hasPermission } = useAuth();
  const canCreate = isSuperAdmin || hasPermission('expert_talks', 'create');
  const canEdit = isSuperAdmin || hasPermission('expert_talks', 'edit');
  const canDelete = isSuperAdmin || hasPermission('expert_talks', 'delete');

  const [talks, setTalks] = useState<ExpertTalkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestDesignation, setGuestDesignation] = useState('');
  const [topic, setTopic] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [durationLabel, setDurationLabel] = useState('');
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [orderIndex, setOrderIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchTalks = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/expert-talks/admin');
      if (res.success && res.data) setTalks(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load Expert Talks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTalks();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setGuestName('');
    setGuestDesignation('');
    setTopic('');
    setVideoUrl('');
    setThumbnailUrl('');
    setDurationLabel('');
    setDurationSeconds(0);
    setOrderIndex(talks.length);
    setIsVisible(true);
    setUploadErr(null);
    setUploadProgress(0);
    setModalOpen(true);
  };

  const openEdit = (t: ExpertTalkItem) => {
    setEditingId(t._id);
    setTitle(t.title);
    setGuestName(t.guestName);
    setGuestDesignation(t.guestDesignation || '');
    setTopic(t.topic || '');
    setVideoUrl(t.videoUrl);
    setThumbnailUrl(t.thumbnailUrl || '');
    setDurationLabel(t.durationLabel || '');
    setDurationSeconds(t.durationSeconds || 0);
    setOrderIndex(t.orderIndex || 0);
    setIsVisible(t.isVisible);
    setUploadErr(null);
    setUploadProgress(0);
    setModalOpen(true);
  };

  const handleVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadErr(null);
    if (!file.type.startsWith('video/')) {
      setUploadErr('Please select a valid video file (MP4, WebM, MOV).');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setUploadErr('Video exceeds 500 MB upload limit.');
      return;
    }

    setUploadingVideo(true);
    setUploadProgress(5);
    try {
      const secs = await readLocalVideoDuration(file);
      if (secs > 0) {
        setDurationSeconds(secs);
        setDurationLabel(formatSeconds(secs));
      }
      const sigRes = await api.post('/expert-talks/upload-signature', {});
      const sig = sigRes?.data;
      let uploadedUrl = '';
      if (sig?.mode === 'cloudinary' && sig.cloudName && sig.signature) {
        uploadedUrl = await uploadDirectToCloudinary(file, sig, setUploadProgress);
      } else {
        setUploadProgress(35);
        uploadedUrl = await api.upload(file, 'expert-talks');
        setUploadProgress(100);
      }
      setVideoUrl(uploadedUrl);
      if (!thumbnailUrl) {
        const poster = derivePosterFromVideoUrl(uploadedUrl);
        if (poster) setThumbnailUrl(poster);
      }
    } catch (err: any) {
      setUploadErr(err.message || 'Video upload failed');
    } finally {
      e.target.value = '';
      setUploadingVideo(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !guestName.trim() || !videoUrl.trim()) {
      alert('Talk Title, Guest Name, and Video are required');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        guestName: guestName.trim(),
        guestDesignation: guestDesignation.trim(),
        topic: topic.trim(),
        videoUrl: videoUrl.trim(),
        thumbnailUrl: thumbnailUrl.trim() || derivePosterFromVideoUrl(videoUrl.trim()),
        durationLabel: durationLabel.trim(),
        durationSeconds: Number(durationSeconds || 0),
        orderIndex: Number(orderIndex),
        isVisible,
      };
      if (editingId) {
        await api.put(`/expert-talks/${editingId}`, payload);
      } else {
        await api.post('/expert-talks', payload);
      }
      setModalOpen(false);
      await fetchTalks();
    } catch (err: any) {
      alert(err.message || 'Failed to save Expert Talk');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, talkTitle: string) => {
    if (!confirm(`Delete Expert Talk "${talkTitle}"?`)) return;
    try {
      await api.delete(`/expert-talks/${id}`);
      await fetchTalks();
    } catch (err: any) {
      alert(err.message || 'Failed to delete Expert Talk');
    }
  };

  const toggleVisibility = async (t: ExpertTalkItem) => {
    try {
      await api.put(`/expert-talks/${t._id}`, { isVisible: !t.isVisible });
      await fetchTalks();
    } catch (err: any) {
      alert(err.message || 'Failed to toggle visibility');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Video className="w-4 h-4 text-ieee-blue" />
            <span>Expert Talk Videos</span>
          </h4>
          <p className="text-xs text-slate-500">
            Upload guest discussion clips shown in the Home Expert Talk carousel.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openCreate}
            className="neu-btn-primary px-4 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Upload Talk Video</span>
          </button>
        )}
      </div>

      <ErrorNotice message={error} />

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 text-ieee-blue animate-spin" />
        </div>
      ) : talks.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-8 neu-inset rounded-2xl">
          No Expert Talk videos uploaded yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {talks.map((t) => (
            <div
              key={t._id}
              className="neu-card-sm rounded-2xl overflow-hidden border border-white/70 flex flex-col justify-between bg-[#e8edf5]"
            >
              <div>
                <div className="aspect-video bg-slate-950 relative">
                  <video
                    src={t.videoUrl}
                    poster={t.thumbnailUrl || undefined}
                    controls
                    preload="metadata"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="p-4 space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-bold">
                    <span className="text-slate-500">Order #{t.orderIndex}</span>
                    <span className={t.isVisible ? 'text-emerald-700' : 'text-slate-400'}>
                      {t.isVisible ? 'Live' : 'Hidden'}
                    </span>
                  </div>
                  <h5 className="text-sm font-extrabold text-slate-900 line-clamp-2">{t.title}</h5>
                  <p className="text-xs font-bold text-ieee-blue line-clamp-1">{t.guestName}</p>
                </div>
              </div>

              <div className="px-4 py-3 border-t border-slate-300/40 flex items-center justify-between gap-2 text-[11px]">
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => toggleVisibility(t)}
                    className="neu-btn px-2.5 py-1 rounded-lg font-bold text-slate-700 inline-flex items-center gap-1"
                  >
                    {t.isVisible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{t.isVisible ? 'Hide' : 'Show'}</span>
                  </button>
                )}
                <div className="flex items-center gap-1.5 ml-auto">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      className="neu-btn px-2.5 py-1 rounded-lg font-bold text-slate-700 hover:text-ieee-blue inline-flex items-center gap-1"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(t._id, t.title)}
                      className="neu-btn p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                      title="Delete talk"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <DashboardModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Expert Talk' : 'Upload Expert Talk'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Video Upload (up to 500 MB) *
            </label>
            <label className="flex flex-col items-center justify-center p-4 rounded-2xl neu-inset border border-dashed border-slate-300 cursor-pointer hover:border-ieee-blue text-center">
              {uploadingVideo ? (
                <div className="flex items-center gap-2 text-xs font-bold text-ieee-blue">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Uploading video... {uploadProgress}%</span>
                </div>
              ) : (
                <>
                  <Upload className="w-5 h-5 text-ieee-blue mb-1" />
                  <span className="text-xs font-bold text-slate-700">
                    {videoUrl ? 'Replace video file' : 'Select MP4 / WebM / MOV clip'}
                  </span>
                </>
              )}
              <input
                type="file"
                accept="video/*"
                onChange={handleVideoFileChange}
                disabled={uploadingVideo}
                className="hidden"
              />
            </label>
            {uploadErr && <p className="text-[11px] font-semibold text-red-600">{uploadErr}</p>}
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="Or paste video URL (https://...)"
              className={FIELD_INPUT_CLASS}
            />
          </div>

          <MediaUploadInput
            label="Custom Poster Image (Optional)"
            value={thumbnailUrl}
            onChange={setThumbnailUrl}
            folder="expert-talks"
          />

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Talk Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={FIELD_INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Guest Name *
              </label>
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className={FIELD_INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Guest Designation
              </label>
              <input
                type="text"
                value={guestDesignation}
                onChange={(e) => setGuestDesignation(e.target.value)}
                className={FIELD_INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Topic / Takeaway
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className={FIELD_INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Order Index
              </label>
              <input
                type="number"
                value={orderIndex}
                onChange={(e) => setOrderIndex(Number(e.target.value))}
                className={FIELD_INPUT_CLASS}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(e) => setIsVisible(e.target.checked)}
              className="rounded text-ieee-blue"
            />
            <span>Visible on public Expert Talk section</span>
          </label>

          <div className="pt-3 border-t border-slate-300/40 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="neu-btn px-4 py-2 rounded-xl text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingVideo}
              className="neu-btn-primary px-5 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{editingId ? 'Save Changes' : 'Publish Talk'}</span>
            </button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
};
