interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  color?: "default" | "green" | "red" | "yellow" | "blue" | "indigo";
}

const borderColors = {
  default: "border-gray-700",
  green: "border-green-800",
  red: "border-red-800",
  yellow: "border-yellow-800",
  blue: "border-blue-800",
  indigo: "border-indigo-800",
};

const valueColors = {
  default: "text-white",
  green: "text-green-400",
  red: "text-red-400",
  yellow: "text-yellow-400",
  blue: "text-blue-400",
  indigo: "text-indigo-400",
};

export default function MetricCard({ title, value, subtitle, color = "default" }: MetricCardProps) {
  return (
    <div className={`bg-gray-900 border ${borderColors[color]} rounded-xl p-4`}>
      <p className="text-gray-400 text-sm mb-1">{title}</p>
      <p className={`text-2xl font-bold ${valueColors[color]}`}>{value}</p>
      {subtitle && <p className="text-gray-500 text-xs mt-1">{subtitle}</p>}
    </div>
  );
}
