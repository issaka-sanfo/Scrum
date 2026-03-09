import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { VelocityPoint } from "../../types";

interface VelocityChartProps {
  data: VelocityPoint[];
  avgVelocity: number;
}

export default function VelocityChart({ data, avgVelocity }: VelocityChartProps) {
  return (
    <div className="card p-6">
      <h3 className="text-lg font-semibold mb-2">Team Velocity</h3>
      <p className="text-sm text-gray-500 mb-4">Average: {avgVelocity.toFixed(1)} points/sprint</p>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="committed" fill="#93c5fd" name="Committed" />
            <Bar dataKey="completed" fill="#3b82f6" name="Completed" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
