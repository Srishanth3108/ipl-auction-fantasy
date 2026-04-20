import { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionFilter, setActionFilter] = useState('');

  useEffect(() => { loadLogs(); }, [page, actionFilter]);

  const loadLogs = async () => {
    try {
      const res = await adminAPI.getAuditLogs({ page, limit: 30, action: actionFilter });
      setLogs(res.data.data.logs || []);
      setTotalPages(res.data.data.pagination?.pages || 1);
    } catch { toast.error('Failed'); } finally { setLoading(false); }
  };

  const actionColors = {
    login: 'text-green-400 bg-green-400/10', logout: 'text-gray-400 bg-gray-400/10',
    create_match: 'text-blue-400 bg-blue-400/10', update_match: 'text-cyan-400 bg-cyan-400/10', delete_match: 'text-red-400 bg-red-400/10',
    suspend_user: 'text-red-400 bg-red-400/10', activate_user: 'text-green-400 bg-green-400/10',
    create_admin: 'text-accent bg-accent/10', reset_password: 'text-purple-400 bg-purple-400/10',
    force_close_room: 'text-red-400 bg-red-400/10', import_players: 'text-blue-400 bg-blue-400/10',
    update_player: 'text-cyan-400 bg-cyan-400/10', update_injury: 'text-yellow-400 bg-yellow-400/10',
    distribute_rewards: 'text-green-400 bg-green-400/10', toggle_reauction: 'text-purple-400 bg-purple-400/10',
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <h1 className="text-2xl font-bold text-white">📋 Audit Logs</h1>

      <div className="glass-card p-4 flex flex-wrap gap-3">
        <select className="input-field w-48" value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}>
          <option value="">All Actions</option>
          {['login', 'logout', 'create_match', 'update_match', 'delete_match', 'create_admin', 'suspend_user', 'activate_user', 'reset_password', 'force_close_room', 'import_players', 'update_player', 'update_injury', 'distribute_rewards', 'toggle_reauction'].map(a => (
            <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>
          ))}
        </select>
      </div>

      {loading ? <div className="flex justify-center p-8"><div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div> : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left">
                  <th className="px-4 py-3 text-gray-400 font-medium">Time</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Admin</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Action</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Target</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log, i) => (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/3">
                    <td className="px-4 py-3 text-gray-400 text-xs font-mono whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                    <td className="px-4 py-3 text-white text-sm">{log.adminId?.username || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${actionColors[log.action] || 'text-gray-400 bg-gray-400/10'}`}>
                        {log.action?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{log.targetType}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs max-w-48 truncate">{JSON.stringify(log.details) !== '{}' ? JSON.stringify(log.details) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-between items-center px-4 py-3 border-t border-white/5">
            <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1} className="btn-outline text-xs disabled:opacity-30">Previous</button>
            <span className="text-sm text-gray-400">Page {page} of {totalPages}</span>
            <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page >= totalPages} className="btn-outline text-xs disabled:opacity-30">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
