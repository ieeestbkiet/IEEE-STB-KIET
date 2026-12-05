'use client';

import React, { useEffect, useState } from 'react';
import { Calendar, Plus, Edit2, Trash2, Loader2, Save, MapPin } from 'lucide-react';
import { api } from '../../lib/api';
import { asArray, toLocalDatetimeInput } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import {
  DashboardModal,
  ErrorNotice,
  FIELD_INPUT_CLASS,
  MediaUploadInput,
} from './DashboardShared';

interface EventItem {
  _id: string;
  title: string;
  description: string;
  coverImage: string;
  eventDate: string;
  venue: string;
  mode: 'online' | 'offline' | 'hybrid';
  registrationLink?: string;
  status: 'upcoming' | 'ongoing' | 'past';
  isPublished: boolean;
}

export const EventsWorkspace: React.FC = () => {
  const { isSuperAdmin, hasPermission } = useAuth();
  const canCreate = isSuperAdmin || hasPermission('events', 'create');
  const canEdit = isSuperAdmin || hasPermission('events', 'edit');
  const canDelete = isSuperAdmin || hasPermission('events', 'delete');
  const canPublish = isSuperAdmin || hasPermission('events', 'publish');

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [venue, setVenue] = useState('Campus Auditorium');
  const [mode, setMode] = useState<'online' | 'offline' | 'hybrid'>('offline');
  const [registrationLink, setRegistrationLink] = useState('');
  const [status, setStatus] = useState<'upcoming' | 'ongoing' | 'past'>('upcoming');
  const [isPublished, setIsPublished] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/events/admin/all');
      if (res.success && res.data) {
        setEvents(asArray(res.data));
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCoverImage('');
    setEventDate(toLocalDatetimeInput());
    setVenue('KIET Auditorium');
    setMode('offline');
    setRegistrationLink('');
    setStatus('upcoming');
    setIsPublished(canPublish);
    setModalOpen(true);
  };

  const openEdit = (item: EventItem) => {
    setEditingId(item._id);
    setTitle(item.title);
    setDescription(item.description);
    setCoverImage(item.coverImage);
    setEventDate(item.eventDate ? toLocalDatetimeInput(item.eventDate) : '');
    setVenue(item.venue || '');
    setMode(item.mode || 'offline');
    setRegistrationLink(item.registrationLink || '');
    setStatus(item.status || 'upcoming');
    setIsPublished(item.isPublished);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !eventDate) {
      alert('Title, Description, and Date are required');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        coverImage,
        eventDate: new Date(eventDate).toISOString(),
        venue: venue.trim(),
        mode,
        registrationLink: registrationLink.trim(),
        status,
        isPublished,
      };
      if (editingId) {
        await api.put(`/events/${editingId}`, payload);
      } else {
        await api.post('/events', payload);
      }
      setModalOpen(false);
      await fetchEvents();
    } catch (err: any) {
      alert(err.message || 'Failed to save event');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, eventTitle: string) => {
    if (!confirm(`Delete event "${eventTitle}"?`)) return;
    try {
      await api.delete(`/events/${id}`);
      await fetchEvents();
    } catch (err: any) {
      alert(err.message || 'Failed to delete event');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-ieee-blue" />
            <span>Events &amp; Workshops</span>
          </h4>
          <p className="text-xs text-slate-500">
            Create and manage IEEE hackathons, guest sessions, and seminar cards.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openCreate}
            className="neu-btn-primary px-4 py-2 rounded-xl text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Event</span>
          </button>
        )}
      </div>

      <ErrorNotice message={error} />

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 text-ieee-blue animate-spin" />
        </div>
      ) : events.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-8 neu-inset rounded-2xl">
          No events found yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((evt) => (
            <div
              key={evt._id}
              className="neu-card-sm rounded-2xl overflow-hidden border border-white/70 flex flex-col justify-between bg-[#e8edf5]"
            >
              <div>
                <div className="h-40 w-full bg-slate-200 relative overflow-hidden">
                  {evt.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={evt.coverImage} alt={evt.title} className="w-full h-full object-cover object-top" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-500">
                      No Cover
                    </div>
                  )}
                  <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-slate-950/75 text-white text-[10px] font-bold uppercase">
                    {evt.status}
                  </span>
                </div>
                <div className="p-4 space-y-1.5">
                  <p className="text-[11px] font-bold text-ieee-blue">
                    {new Date(evt.eventDate).toLocaleDateString()}
                  </p>
                  <h5 className="text-sm font-extrabold text-slate-900 line-clamp-2">{evt.title}</h5>
                  {evt.venue && (
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 line-clamp-1">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span>{evt.venue}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="px-4 py-3 border-t border-slate-300/40 flex items-center justify-between text-[11px]">
                <span className="text-slate-500 font-semibold">
                  {evt.isPublished ? 'Published' : 'Hidden'}
                </span>
                <div className="flex items-center gap-1.5">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openEdit(evt)}
                      className="neu-btn px-2.5 py-1 rounded-lg text-slate-700 hover:text-ieee-blue font-bold inline-flex items-center gap-1"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(evt._id, evt.title)}
                      className="neu-btn p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                      title="Delete event"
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
        title={editingId ? 'Edit Event' : 'Create Event'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <MediaUploadInput
            label="Event Cover Photo"
            value={coverImage}
            onChange={setCoverImage}
            folder="events"
          />

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Event Title *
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
                Date &amp; Time *
              </label>
              <input
                type="datetime-local"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className={FIELD_INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Venue
              </label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className={FIELD_INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className={FIELD_INPUT_CLASS}
              >
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="past">Past</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Mode
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as any)}
                className={FIELD_INPUT_CLASS}
              >
                <option value="offline">Offline</option>
                <option value="online">Online</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Registration URL
              </label>
              <input
                type="url"
                value={registrationLink}
                onChange={(e) => setRegistrationLink(e.target.value)}
                placeholder="https://..."
                className={FIELD_INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Description *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={FIELD_INPUT_CLASS}
            />
          </div>

          {canPublish && (
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="rounded text-ieee-blue"
              />
              <span>Visible on public Events &amp; Home carousel</span>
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
              <span>{editingId ? 'Update Event' : 'Create Event'}</span>
            </button>
          </div>
        </form>
      </DashboardModal>
    </div>
  );
};
