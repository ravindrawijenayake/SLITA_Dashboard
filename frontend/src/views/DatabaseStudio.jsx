import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { MetricCard } from '../components/MetricCard';
import { Modal } from '../components/Modal';
import {
  Database,
  Terminal,
  Table as TableIcon,
  Play,
  Download,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  Edit,
  ShieldAlert,
  Save,
  ChevronRight,
  Filter,
  FileCode,
  HardDrive
} from 'lucide-react';

export function DatabaseStudio() {
  const { currentUser, isSuperAdmin } = useAuth();
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [tableData, setTableData] = useState({ rows: [], totalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('browser'); // 'browser' | 'sql'

  // SQL Console state
  const [sqlQuery, setSqlQuery] = useState('SELECT * FROM users LIMIT 10;');
  const [queryResult, setQueryResult] = useState(null);
  const [executing, setExecuting] = useState(false);

  // Row Edit state
  const [editingRow, setEditingRow] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [editModalOpen, setEditModalOpen] = useState(false);

  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    loadTables();
  }, []);

  async function loadTables() {
    setLoading(true);
    try {
      const res = await api.get('/database/tables');
      setTables(res.data || []);
      if (!selectedTable && res.data?.length > 0) {
        loadTableRows(res.data[0].name);
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.error || err.message });
    } finally {
      setLoading(false);
    }
  }

  async function loadTableRows(tableName) {
    setSelectedTable(tableName);
    try {
      const res = await api.get(`/database/tables/${tableName}`);
      setTableData(res.data);
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.error || err.message });
    }
  }

  async function handleRunSql(e) {
    if (e) e.preventDefault();
    if (!sqlQuery.trim()) return;

    setExecuting(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await api.post('/database/query', { sql: sqlQuery });
      setQueryResult(res.data);
      setFeedback({
        type: 'success',
        message: `Command executed: ${res.data.command} in ${res.data.durationMs}ms (${res.data.rowCount} rows affected/returned)`
      });
      loadTables(); // Refresh counts if table was modified
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || err.message
      });
      setQueryResult(null);
    } finally {
      setExecuting(false);
    }
  }

  function handleOpenEditRow(row) {
    setEditingRow(row);
    setEditFormData({ ...row });
    setEditModalOpen(true);
  }

  async function handleSaveRow(e) {
    e.preventDefault();
    try {
      await api.put(`/database/tables/${selectedTable}/${editingRow.id}`, editFormData);
      setFeedback({ type: 'success', message: `Row ID ${editingRow.id} updated in ${selectedTable}.` });
      setEditModalOpen(false);
      loadTableRows(selectedTable);
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.error || err.message });
    }
  }

  async function handleExportDatabase() {
    try {
      const res = await api.get('/database/export');
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(res.data, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `slita_backup_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      setFeedback({ type: 'success', message: 'Full database snapshot downloaded successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.error || err.message });
    }
  }

  if (!isSuperAdmin) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h2 className="text-base font-bold text-slate-900">Super Administrator Authority Required</h2>
        <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
          Direct database access, raw SQL execution, and schema modification are exclusively reserved for the Director General (DG) and dedicated IT Officer.
        </p>
      </div>
    );
  }

  const currentTableObj = tables.find(t => t.name === selectedTable);
  const totalDbRows = tables.reduce((acc, curr) => acc + (curr.rowCount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-2xl text-white shadow-xl border border-indigo-900/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30 uppercase tracking-widest flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" /> Super Admin Authority Only
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-400/30 uppercase tracking-widest">
              PGlite v16 Embedded
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Database className="w-7 h-7 text-indigo-400" />
            Institutional Database Management Studio
          </h1>
          <p className="text-xs text-indigo-200/80 mt-1">
            Direct database access for the Director General & dedicated IT Officer. Inspect tables, modify records, execute SQL queries, and export full backups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={loadTables}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700/80 rounded-xl text-xs font-semibold cursor-pointer transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            onClick={handleExportDatabase}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer transition-all"
          >
            <Download className="w-3.5 h-3.5" /> Backup DB (JSON)
          </button>
        </div>
      </div>

      {feedback.message && (
        <div className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
          feedback.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          {feedback.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" /> : <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />}
          <span className="font-mono">{feedback.message}</span>
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Active Database Tables"
          value={tables.length}
          subtitle="PostgreSQL public schema"
          icon={TableIcon}
          color="indigo"
        />
        <MetricCard
          title="Total Institutional Records"
          value={totalDbRows}
          subtitle="Across all SLITA entities"
          icon={HardDrive}
          color="sky"
        />
        <MetricCard
          title="Database Engine"
          value="PGlite v16"
          subtitle="Embedded ACID compliant"
          icon={Database}
          color="emerald"
        />
        <MetricCard
          title="Audit Security State"
          value="Trigger Enforced"
          subtitle="All modifications logged"
          icon={ShieldAlert}
          color="purple"
        />
      </div>

      {/* Mode Switcher Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex border-b border-slate-200 px-6 py-3 bg-slate-50/50 gap-2">
          <button
            onClick={() => setActiveTab('browser')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'browser'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <TableIcon className="w-3.5 h-3.5" />
            Table Browser & Record Editor
          </button>
          <button
            onClick={() => setActiveTab('sql')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'sql'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            Direct SQL Console & Query Runner
          </button>
        </div>

        {/* TAB 1: Table Browser & Row Editor */}
        {activeTab === 'browser' && (
          <div className="p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Left: Table List */}
            <div className="space-y-1.5">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                SLITA Tables ({tables.length})
              </h3>
              <div className="space-y-1 max-h-[600px] overflow-y-auto pr-1">
                {tables.map((t) => {
                  const isSelected = selectedTable === t.name;
                  return (
                    <button
                      key={t.name}
                      onClick={() => loadTableRows(t.name)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs flex items-center justify-between transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-600 text-white font-bold shadow-md'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate font-mono">
                        <TableIcon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                        <span className="truncate">{t.name}</span>
                      </div>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                        isSelected ? 'bg-indigo-700/60 text-indigo-100' : 'bg-slate-200 text-slate-600'
                      }`}>
                        {t.rowCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Table Data Rows */}
            <div className="lg:col-span-3 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-mono flex items-center gap-2">
                    <span className="text-indigo-600">TABLE</span> {selectedTable}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {tableData.totalCount} total rows recorded in database | Showing first {tableData.rows?.length || 0}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setSqlQuery(`SELECT * FROM "${selectedTable}" LIMIT 20;`);
                    setActiveTab('sql');
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  <Terminal className="w-3.5 h-3.5" /> Query in SQL Console
                </button>
              </div>

              {/* Table Data Render */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-[500px]">
                <table className="w-full text-left border-collapse font-mono text-[11px]">
                  <thead className="sticky top-0 bg-slate-900 text-white z-10">
                    <tr>
                      <th className="py-2.5 px-3 w-16 text-center">Action</th>
                      {currentTableObj?.columns?.map((c) => (
                        <th key={c.column_name} className="py-2.5 px-3 whitespace-nowrap">
                          {c.column_name}
                          <span className="text-[9px] text-slate-400 block font-normal font-sans">
                            {c.data_type}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {tableData.rows?.length === 0 ? (
                      <tr>
                        <td colSpan={(currentTableObj?.columns?.length || 0) + 1} className="py-12 text-center text-slate-400">
                          Table is currently empty.
                        </td>
                      </tr>
                    ) : (
                      tableData.rows?.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50 transition-colors">
                          <td className="py-2 px-3 text-center">
                            <button
                              onClick={() => handleOpenEditRow(row)}
                              className="px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded text-[10px] cursor-pointer flex items-center gap-1 mx-auto"
                            >
                              <Edit className="w-2.5 h-2.5" /> Edit
                            </button>
                          </td>
                          {currentTableObj?.columns?.map((c) => {
                            const val = row[c.column_name];
                            return (
                              <td key={c.column_name} className="py-2 px-3 whitespace-nowrap text-slate-700 max-w-xs truncate">
                                {val === null ? (
                                  <span className="text-slate-300 italic">null</span>
                                ) : typeof val === 'object' ? (
                                  JSON.stringify(val)
                                ) : (
                                  String(val)
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Direct SQL Query Runner */}
        {activeTab === 'sql' && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-indigo-600" />
                  Interactive SQL Command Console
                </h3>
                <p className="text-xs text-slate-500">
                  Execute direct queries on the SLITA database. All mutations are permanently logged in the audit trail.
                </p>
              </div>

              {/* Sample Queries */}
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-400">Quick Snippets:</span>
                <button
                  onClick={() => setSqlQuery('SELECT id, full_name, email, designation, rank_level FROM users ORDER BY rank_level DESC;')}
                  className="px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded text-slate-700 cursor-pointer"
                >
                  Staff Hierarchy
                </button>
                <button
                  onClick={() => setSqlQuery('SELECT c.code, c.title, u.full_name as coordinator, c.fee_per_participant, c.enrolled_participants FROM courses c JOIN users u ON c.coordinator_id = u.id;')}
                  className="px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded text-slate-700 cursor-pointer"
                >
                  Courses & Coordinators
                </button>
                <button
                  onClick={() => setSqlQuery('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 20;')}
                  className="px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded text-slate-700 cursor-pointer"
                >
                  Recent Audits
                </button>
              </div>
            </div>

            <form onSubmit={handleRunSql} className="space-y-3">
              <div className="relative">
                <textarea
                  rows={5}
                  value={sqlQuery}
                  onChange={(e) => setSqlQuery(e.target.value)}
                  placeholder="Enter PostgreSQL query..."
                  className="w-full p-4 bg-slate-900 text-indigo-200 font-mono text-xs rounded-xl border border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  Tip: Supports full PostgreSQL syntax (SELECT, UPDATE, INSERT, ALTER, VACUUM).
                </span>
                <button
                  type="submit"
                  disabled={executing}
                  className="flex items-center gap-1.5 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-500/20 cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {executing ? 'Executing...' : 'Run Query'}
                </button>
              </div>
            </form>

            {/* Query Results */}
            {queryResult && (
              <div className="space-y-2 mt-4 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>Results: {queryResult.rowCount} rows ({queryResult.durationMs}ms)</span>
                  <span className="font-mono text-slate-500">{queryResult.command}</span>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-[400px]">
                  <table className="w-full text-left border-collapse font-mono text-[11px]">
                    <thead className="sticky top-0 bg-slate-800 text-white z-10">
                      <tr>
                        {queryResult.fields?.map((f) => (
                          <th key={f} className="py-2 px-3 whitespace-nowrap">{f}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {queryResult.rows?.length === 0 ? (
                        <tr>
                          <td colSpan={queryResult.fields?.length || 1} className="py-8 text-center text-slate-400">
                            Command executed successfully with no rows returned.
                          </td>
                        </tr>
                      ) : (
                        queryResult.rows?.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 transition-colors">
                            {queryResult.fields?.map((f) => (
                              <td key={f} className="py-2 px-3 whitespace-nowrap max-w-xs truncate text-slate-700">
                                {row[f] === null ? (
                                  <span className="text-slate-300 italic">null</span>
                                ) : typeof row[f] === 'object' ? (
                                  JSON.stringify(row[f])
                                ) : (
                                  String(row[f])
                                )}
                              </td>
                            ))}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal: Direct Row Editor */}
      {editModalOpen && editingRow && (
        <Modal
          title={`Edit Record in "${selectedTable}" (ID: ${editingRow.id})`}
          onClose={() => setEditModalOpen(false)}
        >
          <form onSubmit={handleSaveRow} className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
            <p className="text-xs text-slate-500 mb-2">
              Super Admin direct record editor. Modify any attribute directly in PostgreSQL.
            </p>

            {Object.keys(editingRow).map((key) => {
              if (key === 'id' || key === 'created_at') return null;
              const val = editFormData[key];
              return (
                <div key={key}>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1 font-mono">
                    {key}
                  </label>
                  <input
                    type="text"
                    value={val === null || val === undefined ? '' : String(val)}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, [key]: e.target.value }))}
                    className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-mono"
                  />
                </div>
              );
            })}

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Save Record
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
