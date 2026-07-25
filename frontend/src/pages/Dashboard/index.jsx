import { useState, useEffect } from 'react';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import api from '../../api';
import MetricCard from './MetricCard';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

export default function Dashboard() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [centreFilter, setCentreFilter] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  useEffect(() => {
    fetchMetrics();
  }, [centreFilter, ownerFilter, startDate, endDate]);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const response = await api.get('dashboard/', {
        params: {
          preferred_centre: centreFilter,
          assigned_owner: ownerFilter,
          start_date: startDate,
          end_date: endDate
        }
      });
      setMetrics(response.data);
    } catch (error) {
      console.error('Error fetching dashboard metrics', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !metrics) return <div className="p-8 text-center text-gray-500">Loading dashboard...</div>;
  if (!metrics) return <div className="p-8 text-center text-red-500">Error loading data.</div>;

  const chartData = {
    labels: Object.keys(metrics.chart_data || {}),
    datasets: [
      {
        label: 'Leads by Status',
        data: Object.values(metrics.chart_data || {}),
        backgroundColor: '#3b82f6',
      },
    ],
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        {loading && <span className="text-sm text-gray-500">Updating...</span>}
      </div>

      <div className="flex space-x-4 mb-6 bg-gray-50 p-4 rounded-lg border">
        <select className="border rounded p-2 bg-white flex-1" value={centreFilter} onChange={e => setCentreFilter(e.target.value)}>
          <option value="">All Centres</option>
          <option value="Downtown">Downtown</option>
          <option value="Westside">Westside</option>
          <option value="East End">East End</option>
          <option value="North Hills">North Hills</option>
        </select>
        
        <select className="border rounded p-2 bg-white flex-1" value={ownerFilter} onChange={e => setOwnerFilter(e.target.value)}>
          <option value="">All Owners</option>
          <option value="Alice">Alice</option>
          <option value="Bob">Bob</option>
          <option value="Charlie">Charlie</option>
          <option value="Diana">Diana</option>
        </select>

        <div className="flex items-center space-x-2 flex-1">
          <span className="text-sm text-gray-600">From</span>
          <input type="date" className="border rounded p-2 bg-white w-full" value={startDate} onChange={e => setStartDate(e.target.value)} />
        </div>
        <div className="flex items-center space-x-2 flex-1">
          <span className="text-sm text-gray-600">To</span>
          <input type="date" className="border rounded p-2 bg-white w-full" value={endDate} onChange={e => setEndDate(e.target.value)} />
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard title="Active Leads" value={metrics.total_active} />
        <MetricCard title="Overdue Follow-ups" value={metrics.overdue_count} color="text-red-600" />
        <MetricCard title="Demos Scheduled" value={metrics.demos_scheduled} />
        <MetricCard title="Conversions" value={metrics.conversions} color="text-green-600" />
      </div>

      <div className="bg-white p-6 border rounded-lg shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Leads by Status</h2>
        <div className="h-64">
          <Bar 
            data={chartData} 
            options={{ maintainAspectRatio: false, plugins: { legend: { display: false } } }} 
          />
        </div>
      </div>
    </div>
  );
}
