import { useState, useEffect } from 'react';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import api from '../../api';
import MetricCard from './MetricCard';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

export default function Dashboard() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      const response = await api.get('dashboard/');
      setMetrics(response.data);
    } catch (error) {
      console.error('Error fetching dashboard metrics', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Loading dashboard...</div>;
  if (!metrics) return <div>Error loading data.</div>;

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
      <h1 className="text-2xl font-bold">Dashboard</h1>
      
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
