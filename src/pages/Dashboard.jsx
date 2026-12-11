import ActivityChart from '../components/dashboard/ActivityChart'
import QueueOverview from '../components/dashboard/QueueOverview'
import { useRef } from 'react'
const Dashboard = ({ dashboardRef, queueRef }) => {
    const Statistics = [
        { stat: 'Total Customers', Quantity: 128 },
        { stat: 'Waiting Queue', Quantity: 12 },
        { stat: 'Occupied Tables', Quantity: 18 },
        { stat: 'Reservations', Quantity: 16 },
    ]
    return (
        <div className="p-5 md:p-8">
            <div ref={dashboardRef} >
                <div className="mb-8">
                    <h1 className="text-2xl font-bold text-slate-800">
                        Dashboard
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Welcome back! Here's what's happening today.
                    </p>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    {Statistics.map((item) => {
                        return (
                            <div key={item.stat} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                                <h2 className="text-sm font-medium text-slate-500">
                                    {item.stat}
                                </h2>
                                <p className="mt-3 text-3xl font-bold text-slate-800">
                                    {item.Quantity}
                                </p>
                                <p className="mt-2 text-xs text-emerald-600">
                                    Today's overview
                                </p>
                            </div>
                        )
                    })}
                </div>
                <ActivityChart />
            </div>
            <div ref={queueRef}>
                <QueueOverview />
            </div>
        </div>
    )
}

export default Dashboard
