import ActivityChart from '../components/dashboard/ActivityChart'
import QueueOverview from '../components/dashboard/QueueOverview'
import TableManagement from '../components/dashboard/TableManagement'
import Reservations from '../components/dashboard/Reservations'
import Customers from '../components/dashboard/Customers'
import { useState, useRef, useEffect } from 'react'
import { apiRequest } from '../lib/api'
const Dashboard = ({ dashboardRef, queueRef, tableRef, reservationsRef, customersRef }) => {
    const [customers, setCustomers] = useState([])
    useEffect(() => {
        async function loadQueue() {
            try {
                const data = await apiRequest('/queue?limit=100')
                const newCustomers = data.queue.map((entry) => ({
                    ...entry,
                    name: entry.customer_name,
                    guests: entry.party_size,
                    joinedAt: new Date(entry.joined_at).getTime(),
                    seatedAt: entry.seated_at
                        ? new Date(entry.seated_at).getTime()
                        : null,
                    tableId: entry.table_id,
                    tableNumber: entry.table_number
                }))
                setCustomers(newCustomers)
            } catch (error) {
                console.error(error.message)
            }
        }
        loadQueue()
    }, [])
    const [tables, setTables] = useState([])
    useEffect(() => {
        async function loadTables() {
            try {
                const data = await apiRequest('/tables')
                const newTables = data.tables.map((table) => {
                    return {
                        ...table,
                        number: table.table_number
                    }
                })
                setTables(newTables)
            } catch (error) {
                console.error(error.message)
            }
        }
        loadTables()
    }, [])
    const [reservations, setReservations] = useState([])

    useEffect(() => {
        console.log('Reservations useEffect started')

        async function loadReservations() {
            try {
                console.log('Calling reservations API...')

                const data = await apiRequest('/reservations')

                console.log('Full API response:', data)

                const newReservations = data.reservations.map((item) => ({
                    id: item.id,
                    customerId: item.customer_id,
                    name: item.customer_name,
                    phone: item.customer_phone,
                    guests: item.guest_count,
                    date: item.reservation_date.split('T')[0],
                    time: item.start_time.slice(0, 5),
                    endTime: item.end_time.slice(0, 5),
                    status: item.status
                }))
                console.log('Mapped reservations:', newReservations)

                setReservations(newReservations)
            } catch (error) {
                console.error('API ERROR:', error)
            }
        }

        loadReservations()
    }, [])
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
    console.log('Reservations count:', reservations.length)
    console.log(reservations)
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
            <div ref={customersRef}>
                <Customers />
            </div>
        </div>
    )
}

export default Dashboard
