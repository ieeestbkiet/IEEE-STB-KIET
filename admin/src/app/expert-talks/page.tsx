'use client';

import React, { useEffect, useState } from 'react';
import {
  Video,
  Plus,
  Edit2,
  Trash2,
  Upload,
  Loader2,
  Save,
  X,
  Clock,
  AlertCircle,
  Eye,
  EyeOff,
  UserCheck,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { ImageUploadField } from '../../components/ImageUploadField';
import { EmptyState } from '../../components/EmptyState';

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

const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB Cloudinary video tier cap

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
  signatureData: {
    cloudName: string;
    apiKey: string;
    timestamp: number;
    signature: string;
    folder: string;
  },
  onProgress: (pct: number) => void
): Promise<string> =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${signatureData.cloudName}/video/upload`);
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) {
        onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
      }
    };
    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && parsed.secure_url) {
          onProgress(100);
          resolve(parsed.secure_url);
        } else {
          reject(new Error(parsed.error?.message || `Cloudinary video upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error('Invalid response from Cloudinary video upload'));
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading video'));

    const fd = new FormData();
    fd.append('file', file);
    fd.append('api_key', String(signatureData.apiKey));
    fd.append('timestamp', String(signatureData.timestamp));
    fd.append('signature', String(signatureData.signature));
    fd.append('folder', signatureData.folder);
    xhr.send(fd);
  });

export default function ExpertTalksAdminPage() {
  const { isSuperAdmin, hasPermission, user, loading: authLoading } = useAuth();
  const [talks, setTalks] = useState<ExpertTalkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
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
  const [durationWarning, setDurationWarning] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canCreate = isSuperAdmin || hasPermission('expert_talks', 'create');
  const canEdit = isSuperAdmin || hasPermission('expert_talks', 'edit');
  const canDelete = isSuperAdmin || hasPermission('expert_talks', 'delete');

  const fetchTalks = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/expert-talks/admin');
      if (res.success && res.data) {
        setTalks(res.data);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load Expert Talks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchTalks();
    }
  }, [authLoading, user]);

  const openCreateModal = () => {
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
    setUploadProgress(0);
    setDurationWarning(null);
    setUploadError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: ExpertTalkItem) => {
    setEditingId(item._id);
    setTitle(item.title);
    setGuestName(item.guestName);
    setGuestDesignation(item.guestDesignation || '');
    setTopic(item.topic || '');
    setVideoUrl(item.videoUrl);
    setThumbnailUrl(item.thumbnailUrl || '');
    setDurationLabel(item.durationLabel || '');
    setDurationSeconds(item.durationSeconds || 0);
    setOrderIndex(item.orderIndex ?? 0);
    setIsVisible(item.isVisible);
    setUploadProgress(0);
    setDurationWarning(null);
    setUploadError(null);
    setIsModalOpen(true);
  };

  const handleVideoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;

    setUploadError(null);
    setDurationWarning(null);

    if (!file.type.startsWith('video/')) {
      setUploadError('Please select a valid video file (MP4, WebM, or MOV).');
      inputEl.value = '';
      return;
    }

    if (file.size > MAX_VIDEO_BYTES) {
      setUploadError('Video file exceeds 100 MB. Please trim or compress your 60-90s clip.');
      inputEl.value = '';
      return;
    }

    setUploadingVideo(true);
    setUploadProgress(5);

    try {
      const detectedSeconds = await readLocalVideoDuration(file);
      if (detectedSeconds > 0) {
        setDurationSeconds(detectedSeconds);
        setDurationLabel(formatSeconds(detectedSeconds));
        if (detectedSeconds > 110) {
          setDurationWarning(
            `Detected clip length is ${formatSeconds(detectedSeconds)} (recommended 60-90 sec for smooth playback).`
          );
        }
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
        const autoPoster = derivePosterFromVideoUrl(uploadedUrl);
        if (autoPoster) setThumbnailUrl(autoPoster);
      }
    } catch (err: any) {
      setUploadError(err.message || 'Video upload failed');
    } finally {
      setUploadingVideo(false);
      inputEl.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !guestName.trim() || !videoUrl.trim()) {
      alert('Talk Title, Guest Name, and Video File/URL are required');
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

      setIsModalOpen(false);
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

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Video className="w-6 h-6 text-ieee-blue" />
              Expert Talks (60-90s Guest Discussions)
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Upload short guest insight clips (60-90 sec). Section stays hidden on Home until at least 1 visible talk is published.
            </p>
          </div>

          {canCreate && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 bg-ieee-blue hover:bg-ieee-dark text-white rounded-lg text-xs font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add Expert Talk</span>
            </button>
          )}
        </div>

        {error && (
          <div className="p-4 bg-red-50 text-red-700 rounded-lg border border-red-200 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => fetchTalks()}
              className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-700 rounded text-[11px] font-bold border border-slate-300 transition"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center p-12">
            <Loader2 className="w-8 h-8 text-ieee-blue animate-spin" />
          </div>
        ) : talks.length === 0 ? (
          <EmptyState
            icon={Video}
            title="No Expert Talks Uploaded Yet"
            description="Upload a 60-90 second guest discussion clip to automatically activate the Expert Talk showcase directly below Events on the Home page."
            actionLabel={canCreate ? 'Add First Expert Talk' : undefined}
            onAction={canCreate ? openCreateModal : undefined}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {talks.map((talk) => (
              <div
                key={talk._id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between hover:border-slate-300 transition"
              >
                <div>
                  <div className="relative aspect-video bg-slate-900 overflow-hidden">
                    <video
                      src={talk.videoUrl}
                      poster={talk.thumbnailUrl || undefined}
                      controls
                      preload="metadata"
                      className="w-full h-full object-contain bg-black"
                    />
                    {talk.durationLabel && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-slate-950/75 text-white text-[10px] font-bold flex items-center gap-1 pointer-events-none">
                        <Clock className="w-3 h-3" />
                        <span>{talk.durationLabel}</span>
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-slate-400">Queue Rank #{talk.orderIndex}</span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          talk.isVisible ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        {talk.isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{talk.isVisible ? 'Visible on Home' : 'Hidden'}</span>
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 line-clamp-2">{talk.title}</h3>

                    <div className="flex items-center gap-1.5 text-xs font-semibold text-ieee-blue">
                      <UserCheck className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{talk.guestName}</span>
                    </div>
                    {talk.guestDesignation && (
                      <p className="text-[11px] text-slate-500 truncate">{talk.guestDesignation}</p>
                    )}
                    {talk.topic && (
                      <p className="text-xs text-slate-600 line-clamp-2 pt-1">{talk.topic}</p>
                    )}
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openEditModal(talk)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition flex items-center gap-1.5"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(talk._id, talk.title)}
                      className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition"
                      title="Delete Talk"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create / Edit Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
                <div className="flex items-center gap-2">
                  <Video className="w-5 h-5 text-ieee-blue" />
                  <h2 className="text-base font-bold text-slate-900">
                    {editingId ? 'Edit Expert Talk' : 'Upload Expert Talk Video'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto">
                {/* Direct Cloudinary Video Uploader */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Discussion Video File (MP4 / WebM / MOV, up to 100 MB) *
                  </label>

                  {videoUrl ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-950 overflow-hidden relative">
                      <video
                        src={videoUrl}
                        poster={thumbnailUrl || undefined}
                        controls
                        className="w-full max-h-56 object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => setVideoUrl('')}
                        className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold shadow"
                      >
                        Replace Video
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-slate-300 hover:border-ieee-blue rounded-xl cursor-pointer bg-slate-50 transition">
                      <div className="flex flex-col items-center justify-center p-4 text-center">
                        {uploadingVideo ? (
                          <div className="w-full max-w-xs space-y-2">
                            <div className="flex items-center justify-center gap-2 text-xs font-bold text-ieee-blue">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Uploading video... {uploadProgress}%</span>
                            </div>
                            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-ieee-blue transition-all duration-200"
                                style={{ width: `${uploadProgress}%` }}
                              />
                            </div>
                          </div>
                        ) : (
                          <>
                            <Upload className="w-6 h-6 mb-2 text-ieee-blue" />
                            <p className="text-xs font-bold text-slate-700">
                              Click to select 60-90s guest discussion video
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Direct upload to Cloudinary • Poster frame generated automatically
                            </p>
                          </>
                        )}
                      </div>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        onChange={handleVideoFileSelect}
                        disabled={uploadingVideo}
                        className="hidden"
                      />
                    </label>
                  )}

                  {durationWarning && (
                    <p className="text-[11px] text-amber-700 font-semibold bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                      {durationWarning}
                    </p>
                  )}
                  {uploadError && <p className="text-xs text-red-600 font-bold">{uploadError}</p>}

                  <input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="Or paste hosted video URL (https://res.cloudinary.com/...mp4)"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Talk Title *
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Future of Embedded AI & Edge Robotics"
                      required
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Duration Label
                    </label>
                    <input
                      type="text"
                      value={durationLabel}
                      onChange={(e) => setDurationLabel(e.target.value)}
                      placeholder="e.g. 1:15 (auto-filled on upload)"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Guest Name *
                    </label>
                    <input
                      type="text"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="e.g. Dr. Arvind Sharma"
                      required
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Guest Designation / Company
                    </label>
                    <input
                      type="text"
                      value={guestDesignation}
                      onChange={(e) => setGuestDesignation(e.target.value)}
                      placeholder="e.g. Principal Architect, Intel India"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Discussion Summary (1-2 lines)
                  </label>
                  <textarea
                    rows={2}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Key takeaway discussed during this 60-90s session..."
                    className="w-full border border-slate-300 rounded-lg p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                  />
                </div>

                <ImageUploadField
                  label="Custom Thumbnail Image (Optional)"
                  value={thumbnailUrl}
                  onChange={setThumbnailUrl}
                  folder="expert-talks/posters"
                  helperText="Auto-generated from video frame if left blank, or upload a custom 16:9 poster."
                />

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Queue Order Index
                    </label>
                    <input
                      type="number"
                      value={orderIndex}
                      onChange={(e) => setOrderIndex(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-6">
                    <input
                      type="checkbox"
                      id="talkVisibleCheck"
                      checked={isVisible}
                      onChange={(e) => setIsVisible(e.target.checked)}
                      className="w-4 h-4 text-ieee-blue rounded border-slate-300 focus:ring-ieee-blue"
                    />
                    <label htmlFor="talkVisibleCheck" className="text-xs font-semibold text-slate-700">
                      Visible on Website
                    </label>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || uploadingVideo}
                    className="px-5 py-2 bg-ieee-blue hover:bg-ieee-dark text-white rounded-lg text-xs font-semibold shadow flex items-center gap-2 transition disabled:opacity-50"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>Save Expert Talk</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
