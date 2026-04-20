import { useState, useEffect } from 'react';
import { matchAPI } from '../../services/api';
import toast from 'react-hot-toast';

export default function AdminMatches() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editId, setEditId] = useState(null);
  const emptyForm = { matchName: '', team1: '', team2: '', venue: '', tossTime: '', matchStartTime: '', auctionCutoff: '', reAuctionEnabled: false };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => { loadMatches(); }, []);

  const loadMatches = async () => {
    try { const res = await matchAPI.getAll(); setMatches(res.data.data.matches || []); } catch { toast.error('Failed'); } finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await matchAPI.update(editId, form);
        toast.success('Match updated');
      } else {
        await matchAPI.create(form);
        toast.success('Match created');
      }
      setShowCreate(false); setEditId(null); setForm(emptyForm); loadMatches();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this match?')) return;
    try { await matchAPI.delete(id); toast.success('Deleted'); loadMatches(); } catch { toast.error('Failed'); }
  };

  const handleToggleReAuction = async (id) => {
    try { await matchAPI.toggleReAuction(id); toast.success('Toggled'); loadMatches(); } catch { toast.error('Failed'); }
  };

  const startEdit = (m) => {
    setEditId(m._id);
    setForm({
      matchName: m.matchName, team1: m.team1, team2: m.team2, venue: m.venue,
      tossTime: m.tossTime?.slice(0, 16) || '', matchStartTime: m.matchStartTime?.slice(0, 16) || '',
      auctionCutoff: m.auctionCutoff?.slice(0, 16) || '', reAuctionEnabled: m.reAuctionEnabled
    });
    setShowCreate(true);
  };

  const statusColors = { scheduled: 'text-blue-400 bg-blue-400/10', live: 'text-green-400 bg-green-400/10', completed: 'text-gray-400 bg-gray-400/10', cancelled: 'text-red-400 bg-red-400/10' };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">🏏 Match Management</h1>
        <button onClick={() => { setShowCreate(!showCreate); setEditId(null); setForm(emptyForm); }} className="btn-accent text-sm">+ Create Match</button>
      </div>

      {showCreate && (
        <form onSubmit={handleSubmit} className="glass-card p-6 space-y-4 animate-slideUp">
          <h3 className="text-lg font-semibold text-white">{editId ? 'Edit Match' : 'Create Match'}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input className="input-field" placeholder="Match Name (e.g. CSK vs MI)" required value={form.matchName} onChange={(e) => setForm({...form, matchName: e.target.value})} />
            <input className="input-field" placeholder="Venue" required value={form.venue} onChange={(e) => setForm({...form, venue: e.target.value})} />
            <input className="input-field" placeholder="Team 1" required value={form.team1} onChange={(e) => setForm({...form, team1: e.target.value})} />
            <input className="input-field" placeholder="Team 2" required value={form.team2} onChange={(e) => setForm({...form, team2: e.target.value})} />
            <div><label className="text-xs text-gray-400">Toss Time</label><input type="datetime-local" className="input-field mt-1" required value={form.tossTime} onChange={(e) => setForm({...form, tossTime: e.target.value})} /></div>
            <div><label className="text-xs text-gray-400">Match Start</label><input type="datetime-local" className="input-field mt-1" required value={form.matchStartTime} onChange={(e) => setForm({...form, matchStartTime: e.target.value})} /></div>
            <div><label className="text-xs text-gray-400">Auction Cutoff</label><input type="datetime-local" className="input-field mt-1" required value={form.auctionCutoff} onChange={(e) => setForm({...form, auctionCutoff: e.target.value})} /></div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.reAuctionEnabled} onChange={(e) => setForm({...form, reAuctionEnabled: e.target.checked})} className="w-4 h-4 rounded" />
              <span className="text-sm text-gray-300">Enable Re-Auction</span>
            </label>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary">{editId ? 'Update' : 'Create'}</button>
            <button type="button" onClick={() => { setShowCreate(false); setEditId(null); }} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      {loading ? <div className="flex justify-center p-8"><div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div> : (
        <div className="space-y-3">
          {matches.map((m) => (
            <div key={m._id} className="glass-card p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[m.status] || ''}`}>{m.status}</span>
                  {m.reAuctionEnabled && <span className="px-2 py-0.5 rounded-full text-xs text-purple-400 bg-purple-400/10">Re-Auction</span>}
                </div>
                <h3 className="text-white font-semibold">{m.matchName}</h3>
                <p className="text-sm text-gray-500">🏟️ {m.venue} | {new Date(m.matchStartTime).toLocaleString('en-IN')}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => handleToggleReAuction(m._id)} className="px-3 py-1.5 text-xs text-purple-400 bg-purple-400/10 rounded-lg hover:bg-purple-400/20">
                  {m.reAuctionEnabled ? 'Disable' : 'Enable'} Re-Auction
                </button>
                <button onClick={() => startEdit(m)} className="px-3 py-1.5 text-xs text-ipl-blue-light bg-ipl-blue/10 rounded-lg hover:bg-ipl-blue/20">Edit</button>
                <button onClick={() => handleDelete(m._id)} className="px-3 py-1.5 text-xs text-red-400 bg-red-400/10 rounded-lg hover:bg-red-400/20">Delete</button>
              </div>
            </div>
          ))}
          {matches.length === 0 && <div className="glass-card p-8 text-center text-gray-400">No matches created yet.</div>}
        </div>
      )}
    </div>
  );
}
