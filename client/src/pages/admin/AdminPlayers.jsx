import { useState, useEffect } from 'react';
import { playerAPI } from '../../services/api';
import toast from 'react-hot-toast';

const roleBadge = { batsman: 'badge-batsman', bowler: 'badge-bowler', 'all-rounder': 'badge-all-rounder', wicketkeeper: 'badge-wicketkeeper', impact: 'badge-impact' };

export default function AdminPlayers() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ role: '', search: '' });
  const [showCreate, setShowCreate] = useState(false);
  const emptyForm = { name: '', role: 'batsman', iplTeam: '', basePrice: 1, injuryStatus: 'fit' };
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);

  useEffect(() => { loadPlayers(); }, [filter.role]);

  const loadPlayers = async () => {
    try {
      const res = await playerAPI.getAll({ role: filter.role, search: filter.search });
      setPlayers(res.data.data.players || []);
    } catch { toast.error('Failed'); } finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) { await playerAPI.update(editId, form); toast.success('Updated'); }
      else { await playerAPI.create(form); toast.success('Created'); }
      setShowCreate(false); setEditId(null); setForm(emptyForm); loadPlayers();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete player?')) return;
    try { await playerAPI.delete(id); toast.success('Deleted'); loadPlayers(); } catch { toast.error('Failed'); }
  };

  const handleInjury = async (id, status) => {
    try { await playerAPI.updateInjury(id, status); toast.success('Updated'); loadPlayers(); } catch { toast.error('Failed'); }
  };

  const startEdit = (p) => {
    setEditId(p._id);
    setForm({ name: p.name, role: p.role, iplTeam: p.iplTeam, basePrice: p.basePrice, injuryStatus: p.injuryStatus });
    setShowCreate(true);
  };

  const filtered = filter.search ? players.filter(p => p.name.toLowerCase().includes(filter.search.toLowerCase())) : players;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">⚾ Player Management</h1>
        <button onClick={() => { setShowCreate(!showCreate); setEditId(null); setForm(emptyForm); }} className="btn-accent text-sm">+ Add Player</button>
      </div>

      {showCreate && (
        <form onSubmit={handleSubmit} className="glass-card p-6 space-y-4 animate-slideUp">
          <h3 className="text-lg font-semibold text-white">{editId ? 'Edit Player' : 'Add Player'}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input className="input-field" placeholder="Name" required value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} />
            <select className="input-field" value={form.role} onChange={(e) => setForm({...form, role: e.target.value})}>
              <option value="batsman">Batsman</option><option value="bowler">Bowler</option>
              <option value="all-rounder">All-Rounder</option><option value="wicketkeeper">Wicketkeeper</option>
              <option value="impact">Impact Player</option>
            </select>
            <input className="input-field" placeholder="IPL Team" required value={form.iplTeam} onChange={(e) => setForm({...form, iplTeam: e.target.value})} />
            <input type="number" step="0.1" className="input-field" placeholder="Base Price (Cr)" value={form.basePrice} onChange={(e) => setForm({...form, basePrice: +e.target.value})} />
            <select className="input-field" value={form.injuryStatus} onChange={(e) => setForm({...form, injuryStatus: e.target.value})}>
              <option value="fit">Fit</option><option value="doubtful">Doubtful</option>
              <option value="injured">Injured</option><option value="unavailable">Unavailable</option>
            </select>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary">{editId ? 'Update' : 'Create'}</button>
            <button type="button" onClick={() => { setShowCreate(false); setEditId(null); }} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="glass-card p-4 flex flex-wrap gap-3">
        <input className="input-field max-w-xs" placeholder="Search players..." value={filter.search} onChange={(e) => setFilter({...filter, search: e.target.value})} />
        <select className="input-field w-40" value={filter.role} onChange={(e) => setFilter({...filter, role: e.target.value})}>
          <option value="">All Roles</option>
          <option value="batsman">Batsman</option><option value="bowler">Bowler</option>
          <option value="all-rounder">All-Rounder</option><option value="wicketkeeper">Wicketkeeper</option>
          <option value="impact">Impact</option>
        </select>
        <span className="text-sm text-gray-400 self-center">{filtered.length} players</span>
      </div>

      {loading ? <div className="flex justify-center p-8"><div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((p) => (
            <div key={p._id} className="glass-card p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className={`px-2 py-0.5 rounded-full text-xs text-white font-medium ${roleBadge[p.role]}`}>{p.role}</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${p.injuryStatus === 'fit' ? 'status-fit' : p.injuryStatus === 'doubtful' ? 'status-doubtful' : 'status-injured'}`}>
                  {p.injuryStatus}
                </span>
              </div>
              <h3 className="text-white font-semibold">{p.name}</h3>
              <p className="text-sm text-gray-500">{p.iplTeam} | ₹{p.basePrice} Cr</p>
              <p className="text-xs text-gray-600 mt-1">{p.lastMatchStats?.summary || 'No stats'}</p>
              <div className="flex flex-wrap gap-1 mt-3">
                <button onClick={() => startEdit(p)} className="px-2 py-1 text-xs text-blue-400 bg-blue-400/10 rounded hover:bg-blue-400/20">Edit</button>
                <select onChange={(e) => handleInjury(p._id, e.target.value)} value={p.injuryStatus} className="px-2 py-1 text-xs bg-white/5 text-gray-300 rounded border-0">
                  <option value="fit">Fit</option><option value="doubtful">Doubtful</option>
                  <option value="injured">Injured</option><option value="unavailable">Unavailable</option>
                </select>
                <button onClick={() => handleDelete(p._id)} className="px-2 py-1 text-xs text-red-400 bg-red-400/10 rounded hover:bg-red-400/20">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
