import { useState } from 'react'
import { Armchair, CheckCircle } from 'lucide-react'
import { apiRequest } from '../../lib/api'
const TableManagement = ({ tables, setTables, customers, setCustomers }) => {
    const totalTables = tables.length
    const availableTables = tables.filter((item) => { return item.status === 'Available' }).length
    const occupiedTables = tables.filter((item) => { return item.status === 'Occupied' }).length
    const [selectedCustomer, setSelectedCustomer] = useState(null)
    const waitingCustomers = customers.filter((item) => {
        return item.status === 'Waiting'
    })
    const [allocatedTable, setAllocatedTable] = useState(null)

    const findTable = async (customer) => {
        if (!customer) return

        try {
            const data = await apiRequest(`/queue/${customer.id}`, {
                method: 'PUT'
            })

            const seatedEntry = data.queueEntry
            const allocatedTable = data.table

            setTables((prev) =>
                prev.map((table) =>
                    table.id === allocatedTable.id
                        ? { ...table, status: 'Occupied' }
                        : table
                )
            )

            setCustomers((prev) =>
                prev.map((item) =>
                    item.id === customer.id
                        ? {
                            ...item,
                            status: seatedEntry.status,
                            tableId: seatedEntry.table_id,
                            tableNumber: allocatedTable.table_number,
                            seatedAt: new Date(seatedEntry.seated_at).getTime()
                        }
                        : item
                )
            )

            setAllocatedTable({
                ...allocatedTable,
                number: allocatedTable.table_number
            })

            setSelectedCustomer(null)

        } catch (error) {
            alert(error.message)
        }
    }

    c
    const releaseTable = async (table) => {
        const customer = customers.find(
            (item) => item.tableId === table.id
        )

        if (!customer) {
            alert('Could not find the customer occupying this table.')
            return
        }

        try {
            await apiRequest(`/queue/${customer.id}/complete`, {
                method: 'PUT'
            })

            setTables((prev) =>
                prev.map((item) =>
                    item.id === table.id
                        ? { ...item, status: 'Available' }
                        : item
                )
            )

            setCustomers((prev) =>
                prev.map((item) =>
                    item.id === customer.id
                        ? {
                            ...item,
                            status: 'Completed',
                            tableId: null,
                            tableNumber: null
                        }
                        : item
                )
            )
        } catch (error) {
            alert(error.message)
        }
    }

    return (
        <div className="mt-8">
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-slate-800">
                    Table Management
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                    Monitor and manage restaurant tables.
                </p>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <p className="text-sm font-medium text-slate-500">Total Tables</p>
                    <h3 className="mt-3 text-3xl font-bold text-slate-800">
                        {totalTables}
                    </h3>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <p className="text-sm font-medium text-slate-500">Available Tables</p>
                    <h3 className="mt-3 text-3xl font-bold text-emerald-600">
                        {availableTables}
                    </h3>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <p className="text-sm font-medium text-slate-500">Occupied Tables</p>
                    <h3 className="mt-3 text-3xl font-bold text-rose-600">
                        {occupiedTables}
                    </h3>
                </div>
            </div>
            <div className="mt-8">
                <h3 className="mb-4 text-lg font-semibold text-slate-800">
                    All Tables
                </h3>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    {tables.map((item) => {
                        const assignedCustomer = customers.find((c) => {
                            return c.tableId === item.id
                        })
                        return (
                            <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-lg font-bold text-slate-800">
                                        Table {item.number}
                                    </h4>
                                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${item.status === 'Available'
                                        ? 'bg-emerald-100 text-emerald-700'
                                        : 'bg-orange-100 text-orange-700'
                                        }`}>
                                        {item.status}
                                    </span>
                                </div>
                                <div className="mt-5 flex items-center justify-between">
                                    <div>
                                        <p className="text-sm text-slate-500">Capacity</p>
                                        <p className="mt-1 font-semibold text-slate-800">
                                            {item.capacity} Guests
                                        </p>
                                        {assignedCustomer && (
                                            <p className="mt-2 text-sm font-medium text-emerald-600">
                                                Occupied by: {assignedCustomer.name}
                                            </p>
                                        )}

                                    </div>
                                    <div className="rounded-lg bg-slate-100 p-3">
                                        <Armchair className="text-slate-600" size={24} />
                                    </div>
                                </div>
                                <button
                                    onClick={() => {
                                        if (item.status === 'Occupied') {
                                            releaseTable(item)
                                        }
                                    }}
                                    disabled={item.status === 'Available'}
                                    className="mt-5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                                >
                                    {item.status === 'Available' ? 'Table Available' : 'Release Table'}
                                </button>
                            </div>
                        )
                    })}
                </div>
            </div>
            <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-slate-800">
                    Automatic Table Allocation
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                    Find the best available table for incoming customers.
                </p>
                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="flex-1">
                        <select
                            value={selectedCustomer?.id || ''}
                            onChange={(e) => {
                                const customer = waitingCustomers.find(
                                    (item) => item.id === Number(e.target.value)
                                )
                                setSelectedCustomer(customer || null)
                            }}
                            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="">Select a waiting customer</option>
                            {waitingCustomers.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.name} - {item.guests} guests
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        onClick={() => findTable(selectedCustomer)}
                        disabled={!selectedCustomer}
                        className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
                    >
                        Find Best Table
                    </button>
                </div>

                {allocatedTable && (
                    <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                        <div className="flex items-center gap-2">
                            <CheckCircle className="text-emerald-600" size={22} />
                            <h4 className="font-semibold text-emerald-800">
                                Table allocated successfully!
                            </h4>
                        </div>
                        <p className="mt-3 text-lg font-bold text-emerald-700">
                            Table {allocatedTable.number}
                        </p>
                        <p className="mt-1 text-sm text-emerald-700">
                            Capacity: {allocatedTable.capacity} guests
                        </p>
                    </div>
                )}
            </div>
        </div>
    )
}
export default TableManagement
