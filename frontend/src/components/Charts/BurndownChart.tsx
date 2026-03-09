import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { BurndownPoint } from "../../types";

interface BurndownChartProps {
  data: BurndownPoint[];
  totalPoints: number;
}

export default function BurndownChart({ data, totalPoints }: BurndownChartProps) {
  return (
    <div className="card p-6">
      <h3 className="text-lg font-semibold mb-4">Sprint Burndown</h3>
      <p className="text-sm text-gray-500 mb-4">Total: {totalPoints} story points</p>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="ideal"
              stroke="#94a3b8"
              strokeDasharray="5 5"
              name="Ideal"
              dot={false}
            />
            <Line type="monotone" dataKey="actual" stroke="#3b82f6" name="Actual" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
