import ActivityChart from '../components/dashboard/ActivityChart'
import QueueOverview from '../components/dashboard/QueueOverview'
import TableManagement from '../components/dashboard/TableManagement'
import Reservations from '../components/dashboard/Reservations'
import { useState, useRef } from 'react'
const Dashboard = ({ dashboardRef, queueRef, tableRef, reservationsRef }) => {
    const [customers, setCustomers] = useState([
        { id: 1, name: 'Rahul', guests: 2, joinedAt: Date.now() - 12 * 60000, status: 'Waiting', seatedAt: null, tableNumber: null },
        { id: 2, name: 'Priya', guests: 4, joinedAt: Date.now() - 18 * 60000, status: 'Waiting', seatedAt: null, tableNumber: null },
        { id: 3, name: 'Arjun', guests: 3, joinedAt: Date.now() - 25 * 60000, status: 'Waiting', seatedAt: null, tableNumber: null },
    ])
    const [tables, setTables] = useState([
        { id: 1, number: 1, capacity: 2, status: 'Available', customerId: null },
        { id: 2, number: 2, capacity: 4, status: 'Occupied', customerId: null },
        { id: 3, number: 3, capacity: 6, status: 'Available', customerId: null },
        { id: 4, number: 4, capacity: 8, status: 'Available', customerId: null },
    ])
    const [reservations, setReservations] = useState([
        { id: 1, name: 'Rahul', guests: 4, date: '2026-12-15', time: '19:00', status: 'Confirmed', tableNumber: 2},
        { id: 2, name: 'Priya', guests: 2, date: '2026-12-15', time: '20:00', status: 'Pending', tableNumber: 1}
    ])
    const totalCustomers = customers.length
    const waitingCustomers = customers.filter((item) => {
        return item.status === 'Waiting'
    }).length
    const seatedCustomers = customers.filter((item) => {
        return item.status === 'Seated'
    }).length

    const occupiedTables = tables.filter((item) => {
        return item.status === 'Occupied'
    }).length
    const Statistics = [
        { stat: 'Total Customers', Quantity: totalCustomers },
        { stat: 'Waiting Queue', Quantity: waitingCustomers },
        { stat: 'Occupied Tables', Quantity: occupiedTables },
        { stat: 'Reservations', Quantity: reservations.length },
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
                <QueueOverview
                    customers={customers}
                    setCustomers={setCustomers}
                />
            </div>
            <div ref={tableRef}>
                <TableManagement
                    tables={tables}
                    setTables={setTables}
                    customers={customers}
                    setCustomers={setCustomers}
                />
            </div>
            <div ref={reservationsRef}>
                <Reservations
                    reservations={reservations}
                    setReservations={setReservations}
                    tables={tables}
                />
            </div>
        </div>
    )
}

export default Dashboard
