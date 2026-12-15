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
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { ImageUploadField } from '../../components/ImageUploadField';
import { EmptyState } from '../../components/EmptyState';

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

const getApiBase = () => {
  if (typeof window !== 'undefined') {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (!isLocal) return 'https://ieee-stb-kiet.onrender.com/api';
  }
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  return envUrl || 'http://localhost:5000/api';
};

export default function PublicationsAdminPage() {
  const { isSuperAdmin, hasPermission, user, loading: authLoading } = useAuth();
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

  const fetchItems = async () => {
    try {
      setLoading(true);
      const res = await api.get('/publications/admin/all');
      if (res.success) {
        setItems(res.data || []);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load publications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchItems();
    }
  }, [authLoading, user]);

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
      alert('Please either upload a PDF file or enter a PDF URL.');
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
        await api.post(`/publications/${savedId}/pdf`, formData);
      }

      setIsModalOpen(false);
      resetForm();
      fetchItems();
    } catch (err: any) {
      alert(err.message || 'Failed to save publication');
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
      alert(err.message || 'Failed to delete publication');
    }
  };

  const totalReads = items.reduce((acc, i) => acc + (i.readCount || 0), 0);
  const totalDownloads = items.reduce((acc, i) => acc + (i.downloadCount || 0), 0);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-ieee-blue" />
              Digital Magazines &amp; PDF Flipbooks
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Free-tier safe PDF hosting (stored in MongoDB with 0 Cloudinary bandwidth) + live read &amp; download counters.
            </p>
          </div>

          {(isSuperAdmin || hasPermission('publications', 'create')) && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 bg-ieee-blue hover:bg-ieee-dark text-white rounded-lg text-xs font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              Add Magazine / PDF
            </button>
          )}
        </div>

        {/* Summary Analytics Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Editions</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{items.length}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ieee-blue flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" /> Total Flipbook Reads
            </p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{totalReads}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> Total PDF Downloads
            </p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{totalDownloads}</p>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 text-red-700 rounded-lg border border-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center p-12">
            <Loader2 className="w-8 h-8 text-ieee-blue animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No Digital Magazines Added Yet"
            description="Upload a PDF (up to 14 MB free in database) or link an external PDF to showcase it as a 3D page-turning book."
            actionLabel="Add Magazine / PDF"
            onAction={openCreateModal}
          />
        ) : (
          <div className="space-y-4">
            {items.map((item) => {
              const resolvedPdfHref = item.pdfUrl?.startsWith('/')
                ? `${getApiBase()}${item.pdfUrl}`
                : item.pdfUrl;
              return (
                <div
                  key={item._id}
                  className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-slate-300 transition"
                >
                  <div className="flex items-start gap-4 flex-1">
                    {item.coverImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.coverImageUrl}
                        alt={item.title}
                        className="w-16 h-22 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-22 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-ieee-blue shrink-0">
                        <BookOpen className="w-6 h-6" />
                      </div>
                    )}

                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {item.edition && (
                          <span className="text-[11px] font-bold text-ieee-blue bg-blue-50 px-2 py-0.5 rounded">
                            {item.edition}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.isPublished
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.isPublished ? 'Published' : 'Draft'}
                        </span>
                        {item.hasStoredPdf && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700">
                            Hosted in Free DB
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                      {item.description && (
                        <p className="text-xs text-slate-600 line-clamp-2">{item.description}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold">
                        <span className="inline-flex items-center gap-1.5 text-ieee-blue bg-blue-50 px-2.5 py-1 rounded-md">
                          <Eye className="w-3.5 h-3.5" /> {item.readCount || 0} Reads
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
                          <Download className="w-3.5 h-3.5" /> {item.downloadCount || 0} Downloads
                        </span>
                        {resolvedPdfHref && (
                          <a
                            href={resolvedPdfHref}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-slate-500 hover:text-ieee-blue"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> Preview PDF
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {(isSuperAdmin || hasPermission('publications', 'edit')) && (
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="p-2 rounded-lg text-slate-600 hover:text-ieee-blue hover:bg-blue-50 transition"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}
                    {(isSuperAdmin || hasPermission('publications', 'delete')) && (
                      <button
                        type="button"
                        onClick={() => handleDelete(item._id, item.title)}
                        className="p-2 rounded-lg text-slate-600 hover:text-red-600 hover:bg-red-50 transition"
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
            <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
                <h2 className="text-base font-bold text-slate-900">
                  {editingId ? 'Edit Digital Magazine' : 'Add Digital Magazine / PDF'}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. IEEE STB KIET Annual Chronicle 2026"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Edition / Tag
                    </label>
                    <input
                      type="text"
                      value={edition}
                      onChange={(e) => setEdition(e.target.value)}
                      placeholder="Vol. 1 · 2026"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Page Count (Opt.)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={pageCount}
                      onChange={(e) => setPageCount(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Priority Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={orderIndex}
                      onChange={(e) => setOrderIndex(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Short Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Highlights of what's inside this magazine or booklet..."
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-ieee-blue"
                  />
                </div>

                {/* Upload PDF directly to MongoDB (0 Cloudinary Bandwidth!) */}
                <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-ieee-blue">
                    Upload PDF File (≤ 14 MB · Zero Cloudinary Bandwidth!)
                  </label>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-blue-300 text-xs font-bold text-ieee-blue hover:bg-blue-50 cursor-pointer transition">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{selectedPdfFile ? selectedPdfFile.name : 'Choose PDF File'}</span>
                      <input
                        type="file"
                        accept="application/pdf"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          if (file && file.size > 14 * 1024 * 1024) {
                            alert('File exceeds 14 MB. Please compress under 14 MB or paste an external PDF URL below.');
                            e.target.value = '';
                            return;
                          }
                          setSelectedPdfFile(file);
                        }}
                      />
                    </label>
                    {selectedPdfFile && (
                      <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Ready ({(selectedPdfFile.size / (1024 * 1024)).toFixed(2)} MB)
                      </span>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Or paste External PDF URL (if &gt;14 MB):
                    </label>
                    <input
                      type="text"
                      value={pdfUrl}
                      onChange={(e) => setPdfUrl(e.target.value)}
                      placeholder="/publications/.../pdf or https://..."
                      className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 bg-white"
                    />
                  </div>
                </div>

                <ImageUploadField
                  label="Custom Book Cover Image (Optional — auto-renders Page 1 if blank)"
                  value={coverImageUrl}
                  onChange={setCoverImageUrl}
                  folder="publications"
                />

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="rounded border-slate-300 text-ieee-blue focus:ring-ieee-blue"
                  />
                  Publish on Public Home Page
                </label>

                <div className="pt-2 flex justify-end gap-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-5 py-2 bg-ieee-blue hover:bg-ieee-dark text-white rounded-lg text-xs font-bold shadow-sm transition disabled:opacity-50"
                  >
                    {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{saving ? 'Saving...' : 'Save Magazine'}</span>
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
