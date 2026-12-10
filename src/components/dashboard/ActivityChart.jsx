import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts'
const ActivityChart = () => {
  const data = [
    { time: '10 AM', customers: 12 },
    { time: '11 AM', customers: 18 },
    { time: '12 PM', customers: 35 },
    { time: '1 PM', customers: 52 },
    { time: '2 PM', customers: 40 },
    { time: '3 PM', customers: 25 },
    { time: '4 PM', customers: 30 },
    { time: '5 PM', customers: 45 },
  ]
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-800">
        Customer Activity
      </h2>
      <p className="mb-6 text-sm text-slate-500">
        Customer visits throughout the day
      </p>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="time" />
          <YAxis />
          <Tooltip />
          <Line
            type="monotone"
            dataKey="customers"
            stroke="#F97316"
            strokeWidth={3}
            dot={{ r: 4 }}
            activeDot={{ r: 7 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
export default ActivityChart
