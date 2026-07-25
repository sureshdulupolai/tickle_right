import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api';
import { formatKolkataTime } from '../../utils/date';

export default function LeadList() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [centreFilter, setCentreFilter] = useState('');
  const [isArchived, setIsArchived] = useState(false);

  useEffect(() => {
    fetchLeads();
  }, [page, statusFilter, centreFilter, isArchived]);

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const res = await api.get('leads/', {
        params: {
          page,
          status: statusFilter,
          preferred_centre: centreFilter,
          is_archived: isArchived
        }
      });
      setLeads(res.data.results);
      setTotalPages(Math.ceil(res.data.count / 10));
    } catch (error) {
      console.error('Error fetching leads', error);
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = () => {
    const params = new URLSearchParams({
      status: statusFilter,
      preferred_centre: centreFilter
    });
    window.open(`http://127.0.0.1:8000/api/leads/export/?${params.toString()}`);
  };

  const isOverdue = (lead) => {
    if (!lead.next_follow_up_date || lead.status === 'Converted' || lead.status === 'Lost') return false;
    return new Date(lead.next_follow_up_date) < new Date();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Leads</h1>
        <div className="space-x-3">
          <button onClick={exportCSV} className="px-4 py-2 border rounded text-gray-700 hover:bg-gray-50">
            Export CSV
          </button>
          <Link to="/leads/new" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
            Add Lead
          </Link>
        </div>
      </div>

      <div className="flex space-x-4 mb-4">
        <select 
          className="border rounded p-2 bg-white"
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
        >
          <option value="">All Statuses</option>
          <option value="New">New</option>
          <option value="Contacted">Contacted</option>
          <option value="Demo Scheduled">Demo Scheduled</option>
          <option value="Demo Completed">Demo Completed</option>
          <option value="Converted">Converted</option>
          <option value="Lost">Lost</option>
        </select>
        
        <select 
          className="border rounded p-2 bg-white"
          value={centreFilter}
          onChange={(e) => { setCentreFilter(e.target.value); setPage(1); }}
        >
          <option value="">All Centres</option>
          <option value="Downtown">Downtown</option>
          <option value="Westside">Westside</option>
          <option value="East End">East End</option>
          <option value="North Hills">North Hills</option>
        </select>
        
        <select 
          className="border rounded p-2 bg-white ml-auto"
          value={isArchived ? 'archived' : 'active'}
          onChange={(e) => { setIsArchived(e.target.value === 'archived'); setPage(1); }}
        >
          <option value="active">Active Leads</option>
          <option value="archived">Archived Leads</option>
        </select>
      </div>

      <div className="bg-white border rounded-lg shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading...</div>
        ) : (
          <table className="w-full text-left text-sm text-gray-700">
            <thead className="bg-gray-50 border-b text-gray-900">
              <tr>
                <th className="p-4 font-medium">Child Name</th>
                <th className="p-4 font-medium">Parent</th>
                <th className="p-4 font-medium">Phone</th>
                <th className="p-4 font-medium">Centre</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Next Follow Up</th>
                <th className="p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-gray-50">
                  <td className="p-4">{lead.child_name}</td>
                  <td className="p-4">{lead.parent_name}</td>
                  <td className="p-4">{lead.phone}</td>
                  <td className="p-4">{lead.preferred_centre}</td>
                  <td className="p-4">
                    <span className="inline-block px-2 py-1 bg-gray-100 rounded text-xs font-medium">
                      {lead.status}
                    </span>
                    {isOverdue(lead) && (
                      <span className="ml-2 inline-block px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-medium">
                        Overdue
                      </span>
                    )}
                  </td>
                  <td className="p-4">{formatKolkataTime(lead.next_follow_up_date)}</td>
                  <td className="p-4">
                    <Link to={`/leads/${lead.id}`} className="text-blue-600 hover:underline">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
              {leads.length === 0 && (
                <tr><td colSpan="7" className="p-4 text-center text-gray-500">No leads found.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center space-x-2">
          <button 
            disabled={page === 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Prev
          </button>
          <span className="py-1 px-2">Page {page} of {totalPages}</span>
          <button 
            disabled={page === totalPages}
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
