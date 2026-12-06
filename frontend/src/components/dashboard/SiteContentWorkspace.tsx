'use client';

import React, { useEffect, useState } from 'react';
import { FileText, Loader2, Save, CheckCircle2 } from 'lucide-react';
import { api } from '../../lib/api';
import { asArray } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { ErrorNotice, FIELD_INPUT_CLASS, MediaUploadInput } from './DashboardShared';

interface SiteContentRow {
  _id: string;
  group: string;
  key: string;
  label: string;
  value: string;
  type: 'text' | 'textarea' | 'image' | 'image_url' | 'url' | 'color' | 'boolean' | 'email';
  description?: string;
}

export const SiteContentWorkspace: React.FC = () => {
  const { isSuperAdmin, hasPermission } = useAuth();
  const canEdit = isSuperAdmin || hasPermission('site_content', 'edit');

  const [items, setItems] = useState<SiteContentRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchContent = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/content');
      if (res.success && res.data) {
        const list = asArray<SiteContentRow>(res.data);
        setItems(list);
        const initDrafts: Record<string, string> = {};
        list.forEach((it) => {
          initDrafts[it._id] = it.value || '';
        });
        setDrafts(initDrafts);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load dynamic site content');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContent();
  }, []);

  const handleSave = async (item: SiteContentRow) => {
    setSavingId(item._id);
    setError(null);
    try {
      const nextValue = drafts[item._id] ?? '';
      await api.put(`/content/${item._id}`, { value: nextValue });
      setItems((prev) => prev.map((it) => (it._id === item._id ? { ...it, value: nextValue } : it)));
      setSavedId(item._id);
      setTimeout(() => setSavedId((curr) => (curr === item._id ? null : curr)), 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to update content slot');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h4 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
          <FileText className="w-4 h-4 text-ieee-blue" />
          <span>Site Content &amp; Hero Graphics</span>
        </h4>
        <p className="text-xs text-slate-500">
          Update public homepage hero banners, branch headlines, and visual links.
        </p>
      </div>

      <ErrorNotice message={error} />

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 text-ieee-blue animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-8 neu-inset rounded-2xl">
          No editable content slots configured yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => {
            const val = drafts[item._id] ?? '';
            const dirty = val !== (item.value || '');
            return (
              <div
                key={item._id}
                className="neu-card-sm rounded-2xl p-4 bg-[#e8edf5] flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-ieee-blue neu-pill px-2.5 py-0.5">
                      {item.group}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{item.key}</span>
                  </div>
                  <p className="text-xs font-extrabold text-slate-900">{item.label}</p>
                  {item.description && (
                    <p className="text-[11px] text-slate-500">{item.description}</p>
                  )}

                  {item.type === 'image' || item.type === 'image_url' ? (
                    <MediaUploadInput
                      label="Graphic / Photo"
                      value={val}
                      onChange={(url) => setDrafts((prev) => ({ ...prev, [item._id]: url }))}
                      folder={`content/${item.group}`}
                    />
                  ) : item.type === 'textarea' ? (
                    <textarea
                      rows={3}
                      disabled={!canEdit}
                      value={val}
                      onChange={(e) => setDrafts((prev) => ({ ...prev, [item._id]: e.target.value }))}
                      className={FIELD_INPUT_CLASS}
                    />
                  ) : (
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={val}
                      onChange={(e) => setDrafts((prev) => ({ ...prev, [item._id]: e.target.value }))}
                      className={FIELD_INPUT_CLASS}
                    />
                  )}
                </div>

                {canEdit && (
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      disabled={savingId === item._id || (!dirty && savedId !== item._id)}
                      onClick={() => handleSave(item)}
                      className="neu-btn-primary px-3.5 py-1.5 rounded-xl text-[11px] font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {savingId === item._id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : savedId === item._id ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      <span>{savedId === item._id ? 'Saved' : 'Save Slot'}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
