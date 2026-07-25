import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api';
import { formatKolkataTime } from '../../utils/date';
import Input from './Input';
import Select from './Select';

export default function LeadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = id === 'new';

  const [lead, setLead] = useState({
    parent_name: '', child_name: '', child_age: '', phone: '', email: '', 
    preferred_centre: 'Downtown', source: 'Website', assigned_owner: 'Alice', 
    status: 'New', notes: ''
  });
  
  const [followUp, setFollowUp] = useState({
    channel: 'Phone', outcome: '', notes: '', next_follow_up_date: ''
  });

  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isNew) {
      fetchLead();
    }
  }, [id]);

  const fetchLead = async () => {
    try {
      setLoading(true);
      const res = await api.get(`leads/${id}/`);
      setLead(res.data);
    } catch (err) {
      setError('Failed to fetch lead details');
    } finally {
      setLoading(false);
    }
  };

  const handleLeadChange = (e) => {
    const { name, value } = e.target;
    setLead(prev => ({ ...prev, [name]: value }));
  };

  const validateLead = () => {
    if (!lead.child_name || !lead.child_name.trim()) return 'Child name is required.';
    if (!lead.parent_name || !lead.parent_name.trim()) return 'Parent name is required.';
    if (!lead.child_age || isNaN(lead.child_age) || lead.child_age <= 0 || lead.child_age > 18) {
      return 'Please enter a valid child age (1-18).';
    }
    const phoneRegex = /^[0-9]{10}$/;
    if (!lead.phone || !phoneRegex.test(lead.phone)) {
      return 'Please enter exactly a 10-digit phone number.';
    }
    if (lead.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(lead.email)) {
        return 'Please enter a valid email address.';
      }
    }
    return null;
  };

  const saveLead = async () => {
    const validationError = validateLead();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setError(null);
      if (isNew) {
        await api.post('leads/', lead);
        navigate('/leads');
      } else {
        await api.put(`leads/${id}/`, lead);
        fetchLead();
        alert('Lead updated successfully');
      }
    } catch (err) {
      if (err.response?.data) {
        const errors = Object.values(err.response.data).flat().join(', ');
        setError(errors);
      } else {
        setError('An error occurred while saving.');
      }
    }
  };

  const addFollowUp = async (e) => {
    e.preventDefault();
    if (!followUp.outcome.trim()) {
      setError('Follow-up outcome is required.');
      return;
    }
    if (!followUp.notes.trim()) {
      setError('Follow-up notes are required.');
      return;
    }
    try {
      await api.post('followups/', { ...followUp, lead: id });
      setFollowUp({ channel: 'Phone', outcome: '', notes: '', next_follow_up_date: '' });
      setError(null);
      fetchLead();
    } catch (err) {
      setError('Failed to add follow up');
    }
  };

  const archiveLead = async () => {
    if (window.confirm('Are you sure you want to archive this lead?')) {
      await api.post(`leads/${id}/archive/`);
      navigate('/leads');
    }
  };

  const restoreLead = async () => {
    if (window.confirm('Are you sure you want to restore this lead?')) {
      await api.post(`leads/${id}/restore/`);
      fetchLead();
      alert('Lead restored successfully!');
    }
  };

  const deleteLead = async () => {
    if (window.confirm('Are you sure you want to permanently delete this lead? This action cannot be undone.')) {
      try {
        await api.delete(`leads/${id}/`);
        navigate('/leads');
      } catch (err) {
        setError('Failed to delete lead');
      }
    }
  };

  const revertStatus = async () => {
    if (window.confirm('Are you sure you want to revert this lead to Contacted?')) {
      try {
        await api.post(`leads/${id}/revert-status/`);
        fetchLead();
        alert('Lead reverted to Contacted successfully!');
      } catch (err) {
        setError('Failed to revert status');
      }
    }
  };

  const getCurrentDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  if (loading) return <div className="p-8">Loading...</div>;

  const isClosed = ['Converted', 'Lost'].includes(lead.status);

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-4">
          <button onClick={() => navigate('/leads')} className="text-gray-500 hover:text-gray-700 font-medium text-lg">
            &larr; Back
          </button>
          <h1 className="text-2xl font-bold">{isNew ? 'New Lead' : lead.child_name} {lead.is_archived && <span className="text-sm font-normal bg-gray-200 px-2 py-1 rounded ml-2 text-gray-600">Archived</span>}</h1>
        </div>
        <div className="flex space-x-2">
          {!isNew && lead.status === 'Converted' && (
            <button onClick={revertStatus} className="px-4 py-2 bg-yellow-50 text-yellow-700 rounded hover:bg-yellow-100 border border-yellow-200 shadow">
              Revert Status
            </button>
          )}
          {!isNew && !lead.is_archived && (
            <button onClick={archiveLead} className="px-4 py-2 bg-red-50 text-red-600 rounded hover:bg-red-100 border border-red-200 shadow">
              Archive Lead
            </button>
          )}
          {!isNew && lead.is_archived && (
            <button onClick={restoreLead} className="px-4 py-2 bg-green-50 text-green-700 rounded hover:bg-green-100 border border-green-200">
              Restore Lead
            </button>
          )}
          {!isNew && (
            <button onClick={deleteLead} className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 shadow">
              Delete Lead
            </button>
          )}
        </div>
      </div>

      {error && <div className="p-4 bg-red-100 text-red-700 rounded">{error}</div>}

      <div className="bg-white p-6 border rounded-lg shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Lead Details</h2>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Child Name" name="child_name" placeholder="Enter child's full name" value={lead.child_name} onChange={handleLeadChange} disabled={isClosed && !isNew} />
          <Input label="Parent Name" name="parent_name" placeholder="Enter parent's full name" value={lead.parent_name} onChange={handleLeadChange} disabled={isClosed && !isNew} />
          <Input label="Child Age" name="child_age" type="number" min="1" max="18" placeholder="e.g. 5" value={lead.child_age} onChange={handleLeadChange} disabled={isClosed && !isNew} />
          <Input label="Phone (10 digits)" name="phone" type="tel" maxLength="10" pattern="[0-9]{10}" placeholder="9876543210" value={lead.phone} onChange={(e) => {
            const val = e.target.value.replace(/\D/g, '');
            handleLeadChange({ target: { name: 'phone', value: val } });
          }} disabled={isClosed && !isNew} />
          <Input label="Email" name="email" type="email" placeholder="example@email.com" value={lead.email || ''} onChange={handleLeadChange} disabled={isClosed && !isNew} />
          
          <Select label="Source" name="source" value={lead.source} onChange={handleLeadChange} disabled={isClosed && !isNew} options={['Website', 'Referral', 'Walk-in', 'Other']} />
          <Select label="Status" name="status" value={lead.status} onChange={handleLeadChange} disabled={isClosed && !isNew} options={['New', 'Contacted', 'Demo Scheduled', 'Demo Completed', 'Converted', 'Lost']} />
          <Select label="Centre" name="preferred_centre" value={lead.preferred_centre} onChange={handleLeadChange} disabled={isClosed && !isNew} options={['Downtown', 'Westside', 'East End', 'North Hills']} />
          <Select label="Owner" name="assigned_owner" value={lead.assigned_owner} onChange={handleLeadChange} disabled={isClosed && !isNew} options={['Alice', 'Bob', 'Charlie', 'Diana']} />
          
          <div className="col-span-2">
            <label className="block text-sm text-gray-600 mb-1">Notes</label>
            <textarea 
              name="notes"
              placeholder="Enter any additional notes or context about the lead..."
              value={lead.notes}
              onChange={handleLeadChange}
              className="w-full border rounded p-2 h-24"
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button onClick={saveLead} className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
            {isNew ? 'Create Lead' : 'Save Changes'}
          </button>
        </div>
      </div>

      {!isNew && (
        <div className="bg-white p-6 border rounded-lg shadow-sm">
          <h2 className="text-lg font-semibold mb-4">Follow-ups</h2>
          
          <form onSubmit={addFollowUp} className="mb-6 bg-gray-50 p-4 rounded-lg space-y-4 shadow-sm border">
            <h3 className="font-medium text-gray-700">Add Follow-up</h3>
            <div className="grid grid-cols-2 gap-4">
              <Select label="Channel" value={followUp.channel} onChange={e => setFollowUp({...followUp, channel: e.target.value})} options={['Phone', 'Email', 'In-person']} />
              <Input label="Outcome" placeholder="e.g. Discussed pricing, left voicemail" value={followUp.outcome} onChange={e => setFollowUp({...followUp, outcome: e.target.value})} required />
              <Input label="Next Follow-up Date" type="datetime-local" min={getCurrentDateTime()} value={followUp.next_follow_up_date} onChange={e => setFollowUp({...followUp, next_follow_up_date: e.target.value})} />
              <div className="col-span-2">
                <label className="block text-sm text-gray-600 mb-1">Notes</label>
                <textarea placeholder="Add detailed notes about the conversation..." value={followUp.notes} onChange={e => setFollowUp({...followUp, notes: e.target.value})} className="w-full border rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none" required />
              </div>
            </div>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 shadow">Add Entry</button>
          </form>

          <div className="space-y-4">
            {lead.follow_ups?.map(fu => (
              <div key={fu.id} className="border-l-4 border-blue-500 pl-4 py-2">
                <div className="flex justify-between">
                  <span className="font-medium">{fu.channel} - {fu.outcome}</span>
                  <span className="text-sm text-gray-500">{formatKolkataTime(fu.date_time)}</span>
                </div>
                <p className="text-gray-700 mt-1">{fu.notes}</p>
                {fu.next_follow_up_date && (
                  <div className="text-sm text-blue-600 mt-1">Next Follow-up: {formatKolkataTime(fu.next_follow_up_date)}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
