export default function Input({ label, ...props }) {
  return (
    <div>
      <label className="block text-sm text-gray-600 mb-1">{label}</label>
      <input className="w-full border rounded p-2 disabled:bg-gray-100" {...props} />
    </div>
  );
}
