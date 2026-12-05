'use client';

import React, { useEffect, useState } from 'react';
import {
  Share2,
  Plus,
  Edit2,
  Trash2,
  ExternalLink,
  Loader2,
  Save,
} from 'lucide-react';
import { api } from '../../lib/api';
import { asArray, toLocalDatetimeInput } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import {
  DashboardModal,
  ErrorNotice,
  FIELD_INPUT_CLASS,
  MediaUploadInput,
} from './DashboardShared';

interface SocialPostItem {
  _id: string;
  caption: string;
  imageUrl: string;
  postUrl: string;
  platform: 'instagram' | 'linkedin' | 'x' | 'facebook' | 'other';
  postedAt: string;
  isPublished: boolean;
}

export const SocialWorkspace: React.FC = () => {
  const { isSuperAdmin, hasPermission } = useAuth();
  const canCreate = isSuperAdmin || hasPermission('social_posts', 'create');
  const canEdit = isSuperAdmin || hasPermission('social_posts', 'edit');
  const canDelete = isSuperAdmin || hasPermission('social_posts', 'delete');
  const canPublish = isSuperAdmin || hasPermission('social_posts', 'publish');

  const [posts, setPosts] = useState<SocialPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [postUrl, setPostUrl] = useState('');
  const [platform, setPlatform] = useState<'instagram' | 'linkedin' | 'x' | 'facebook' | 'other'>('instagram');
  const [postedAt, setPostedAt] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchPosts = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/social/admin/all');
      if (res.success && res.data) {
        setPosts(asArray(res.data));
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load social posts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setCaption('');
    setImageUrl('');
    setPostUrl('');
    setPlatform('instagram');
    setPostedAt(toLocalDatetimeInput());
    setIsPublished(canPublish);
    setModalOpen(true);
  };

  const openEdit = (item: SocialPostItem) => {
    setEditingId(item._id);
    setCaption(item.caption);
    setImageUrl(item.imageUrl);
    setPostUrl(item.postUrl);
    setPlatform(item.platform);
    setPostedAt(item.postedAt ? toLocalDatetimeInput(item.postedAt) : '');
    setIsPublished(item.isPublished);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim() || !imageUrl || !postUrl.trim()) {
      alert('Caption, Image, and Post URL are required');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        caption: caption.trim(),
        imageUrl,
        postUrl: postUrl.trim(),
        platform,
        postedAt: postedAt ? new Date(postedAt).toISOString() : new Date().toISOString(),
        isPublished,
      };
      if (editingId) {
        await api.put(`/social/${editingId}`, payload);
      } else {
        await api.post('/social', payload);
      }
      setModalOpen(false);
      await fetchPosts();
    } catch (err: any) {
      alert(err.message || 'Failed to save post');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this highlight post from "What\'s Happening at IEEE"?')) return;
    try {
      await api.delete(`/social/${id}`);
      await fetchPosts();
    } catch (err: any) {
      alert(err.message || 'Failed to delete post');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Share2 className="w-4 h-4 text-pink-600" />
            <span>What&apos;s Happening at IEEE — Social Updates</span>
          </h4>
          <p className="text-xs text-slate-500">
            Publish flyers, captions, and links directly to the Home &amp; Social Hub feeds.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openCreate}
            className="neu-btn-primary px-4 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Insight Post</span>
          </button>
        )}
      </div>

      <ErrorNotice message={error} />

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 text-ieee-blue animate-spin" />
        </div>
      ) : posts.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-8 neu-inset rounded-2xl">
          No social posts yet. {canCreate ? 'Click "Add Insight Post" to publish the first update.' : ''}
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {posts.map((post) => (
            <div
              key={post._id}
              className="neu-card-sm rounded-2xl overflow-hidden border border-white/70 flex flex-col justify-between bg-[#e8edf5]"
            >
              <div>
                <div className="h-44 w-full bg-slate-200 relative overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={post.imageUrl} alt={post.caption} className="w-full h-full object-cover" />
                  <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-slate-950/75 text-white text-[10px] font-bold uppercase">
                    {post.platform}
                  </span>
                </div>
                <div className="p-4 space-y-1.5">
                  <p className="text-xs text-slate-800 line-clamp-3 leading-relaxed font-medium">
                    {post.caption}
                  </p>
                  <a
                    href={post.postUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-ieee-blue hover:underline"
                  >
                    <span>Open Link</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <div className="px-4 py-3 border-t border-slate-300/40 flex items-center justify-between text-[11px]">
                <span className="text-slate-500 font-medium">
                  {post.isPublished ? 'Published' : 'Draft'} •{' '}
                  {new Date(post.postedAt).toLocaleDateString()}
                </span>
                <div className="flex items-center gap-1.5">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openEdit(post)}
                      className="neu-btn px-2.5 py-1 rounded-lg text-slate-700 hover:text-ieee-blue font-bold inline-flex items-center gap-1"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(post._id)}
                      className="neu-btn p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                      title="Delete post"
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
        title={editingId ? 'Edit Social Highlight' : 'Create "What\'s Happening" Post'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <MediaUploadInput
            label="Post Graphic / Flyer *"
            value={imageUrl}
            onChange={setImageUrl}
            folder="social"
            helperText="PNG or JPG event banner"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Platform
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as any)}
                className={FIELD_INPUT_CLASS}
              >
                <option value="instagram">Instagram</option>
                <option value="linkedin">LinkedIn</option>
                <option value="x">X (Twitter)</option>
                <option value="facebook">Facebook</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Posted Date
              </label>
              <input
                type="datetime-local"
                value={postedAt}
                onChange={(e) => setPostedAt(e.target.value)}
                className={FIELD_INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Original Post URL *
            </label>
            <input
              type="url"
              required
              value={postUrl}
              onChange={(e) => setPostUrl(e.target.value)}
              placeholder="https://www.instagram.com/p/..."
              className={FIELD_INPUT_CLASS}
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Caption *
            </label>
            <textarea
              required
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Share the update visible on the website..."
              className={FIELD_INPUT_CLASS}
            />
          </div>

          {canPublish && (
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="rounded text-ieee-blue focus:ring-ieee-blue"
              />
              <span>Visible on public Home &amp; Social Hub</span>
            </label>
          )}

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
              disabled={submitting}
              className="neu-btn-primary px-5 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{editingId ? 'Save Changes' : 'Publish Post'}</span>
            </button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
};
