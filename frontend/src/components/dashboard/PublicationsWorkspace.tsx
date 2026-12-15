'use client';

import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Plus,
  Edit2,
  Trash2,
  X,
  Loader2,
  AlertCircle,
  Eye,
  Download,
  Upload,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api, getApiBaseUrl, getAuthToken } from '../../lib/api';

interface PublicationItem {
  _id: string;
  title: string;
  edition?: string;
  description?: string;
  coverImageUrl?: string;
  pdfUrl: string;
  hasStoredPdf: boolean;
  pageCount?: number;
  orderIndex: number;
  isPublished: boolean;
  readCount: number;
  downloadCount: number;
}

export const PublicationsWorkspace: React.FC = () => {
  const { isSuperAdmin, hasPermission } = useAuth();
  const [items, setItems] = useState<PublicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [edition, setEdition] = useState('');
  const [description, setDescription] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [selectedPdfFile, setSelectedPdfFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [orderIndex, setOrderIndex] = useState<number>(0);
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const canCreate = isSuperAdmin || hasPermission('publications', 'create');
  const canEdit = isSuperAdmin || hasPermission('publications', 'edit');
  const canDelete = isSuperAdmin || hasPermission('publications', 'delete');

  const fetchItems = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/publications/admin/all');
      if (res.success) {
        setItems(res.data || []);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load magazines');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const resetForm = () => {
    setTitle('');
    setEdition('');
    setDescription('');
    setCoverImageUrl('');
    setPdfUrl('');
    setSelectedPdfFile(null);
    setPageCount(0);
    setOrderIndex(items.length);
    setIsPublished(true);
    setEditingId(null);
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (item: PublicationItem) => {
    setTitle(item.title);
    setEdition(item.edition || '');
    setDescription(item.description || '');
    setCoverImageUrl(item.coverImageUrl || '');
    setPdfUrl(item.pdfUrl || '');
    setSelectedPdfFile(null);
    setPageCount(item.pageCount || 0);
    setOrderIndex(item.orderIndex || 0);
    setIsPublished(item.isPublished);
    setEditingId(item._id);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPdfFile && !pdfUrl.trim()) {
      alert('Please upload a PDF file or enter an external PDF URL.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        title,
        edition,
        description,
        coverImageUrl,
        pdfUrl: selectedPdfFile ? pdfUrl : pdfUrl.trim(),
        pageCount: Number(pageCount) || 0,
        orderIndex: Number(orderIndex) || 0,
        isPublished,
      };

      let savedId = editingId;
      if (editingId) {
        await api.put(`/publications/${editingId}`, payload);
      } else {
        const res = await api.post('/publications', payload);
        savedId = res.data?._id;
      }

      if (selectedPdfFile && savedId) {
        const formData = new FormData();
        formData.append('file', selectedPdfFile);
        const token = await getAuthToken();
        const uploadRes = await fetch(`${getApiBaseUrl()}/publications/${savedId}/pdf`, {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: formData,
        });
        const uploadJson = await uploadRes.json();
        if (!uploadRes.ok || !uploadJson.success) {
          throw new Error(uploadJson.message || 'Failed to upload PDF file');
        }
      }

      setIsModalOpen(false);
      resetForm();
      fetchItems();
    } catch (err: any) {
      alert(err.message || 'Failed to save magazine');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, itemTitle: string) => {
    if (!confirm(`Delete "${itemTitle}"?`)) return;
    try {
      await api.delete(`/publications/${id}`);
      fetchItems();
    } catch (err: any) {
      alert(err.message || 'Failed to delete magazine');
    }
  };

  const totalReads = items.reduce((acc, i) => acc + (i.readCount || 0), 0);
  const totalDownloads = items.reduce((acc, i) => acc + (i.downloadCount || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-ieee-blue" />
            Digital Magazines &amp; PDF Analytics
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Track live book opens &amp; PDF downloads. PDFs upload directly to MongoDB (zero Cloudinary cost).
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={openCreateModal}
            className="neu-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-ieee-blue"
          >
            <Plus className="w-4 h-4" />
            <span>Add Magazine / PDF</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-[#e8edf5] shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff]">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Editions</p>
          <p className="text-xl font-black text-slate-900 mt-0.5">{items.length}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#e8edf5] shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff]">
          <p className="text-[10px] font-bold uppercase tracking-wider text-ieee-blue flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" /> Total Flipbook Reads
          </p>
          <p className="text-xl font-black text-slate-900 mt-0.5">{totalReads}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#e8edf5] shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff]">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
            <Download className="w-3.5 h-3.5" /> Total PDF Downloads
          </p>
          <p className="text-xl font-black text-slate-900 mt-0.5">{totalDownloads}</p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs flex items-center gap-2 border border-red-200">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center p-10">
          <Loader2 className="w-7 h-7 text-ieee-blue animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <p className="text-xs text-slate-500 py-6 text-center">No magazines uploaded yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const pdfHref = item.pdfUrl?.startsWith('/') ? `${getApiBaseUrl()}${item.pdfUrl}` : item.pdfUrl;
            return (
              <div
                key={item._id}
                className="p-4 rounded-2xl bg-[#e8edf5] shadow-[4px_4px_10px_#c5d0e0,-4px_-4px_10px_#ffffff] border border-white/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {item.edition && (
                      <span className="text-[10px] font-extrabold text-ieee-blue bg-blue-50 px-2 py-0.5 rounded-full">
                        {item.edition}
                      </span>
                    )}
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/80 text-slate-700">
                      {item.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-slate-900">{item.title}</h4>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-bold pt-1">
                    <span className="inline-flex items-center gap-1 text-ieee-blue">
                      <Eye className="w-3.5 h-3.5" /> {item.readCount || 0} Reads
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <Download className="w-3.5 h-3.5" /> {item.downloadCount || 0} Downloads
                    </span>
                    {pdfHref && (
                      <a
                        href={pdfHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-slate-500 hover:text-ieee-blue"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> PDF
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="neu-btn p-2 rounded-xl text-slate-600 hover:text-ieee-blue"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(item._id, item.title)}
                      className="neu-btn p-2 rounded-xl text-slate-600 hover:text-red-600"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h4 className="text-sm font-bold text-slate-900">
                {editingId ? 'Edit Digital Magazine' : 'Add Digital Magazine'}
              </h4>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3 overflow-y-auto text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Edition</label>
                  <input
                    type="text"
                    value={edition}
                    onChange={(e) => setEdition(e.target.value)}
                    placeholder="Vol. 1 · 2026"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Order Index</label>
                  <input
                    type="number"
                    min={0}
                    value={orderIndex}
                    onChange={(e) => setOrderIndex(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                />
              </div>
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2">
                <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-blue-300 font-bold text-ieee-blue cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{selectedPdfFile ? selectedPdfFile.name : 'Choose PDF (≤ 14 MB)'}</span>
                  <input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      if (f && f.size > 14 * 1024 * 1024) {
                        alert('PDF must be under 14 MB or paste an external URL below.');
                        e.target.value = '';
                        return;
                      }
                      setSelectedPdfFile(f);
                    }}
                  />
                </label>
                {selectedPdfFile && (
                  <p className="text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Selected ({(selectedPdfFile.size / (1024 * 1024)).toFixed(2)} MB)
                  </p>
                )}
                <input
                  type="text"
                  value={pdfUrl}
                  onChange={(e) => setPdfUrl(e.target.value)}
                  placeholder="Or paste external PDF URL"
                  className="w-full border border-slate-300 rounded-lg px-3 py-1.5 bg-white text-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Cover Image URL (Optional)</label>
                <input
                  type="text"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="https://... (auto-renders Page 1 if blank)"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                />
              </div>
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
                Publish on Home Page
              </label>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded-lg bg-ieee-blue text-white font-bold disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Magazine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
