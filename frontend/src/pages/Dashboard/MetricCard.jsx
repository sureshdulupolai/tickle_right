export default function MetricCard({ title, value, color = "text-gray-900" }) {
  return (
    <div className="bg-white p-6 border rounded-lg shadow-sm">
      <div className="text-sm text-gray-500 mb-1">{title}</div>
      <div className={`text-3xl font-bold ${color}`}>{value}</div>
    </div>
  );
}
