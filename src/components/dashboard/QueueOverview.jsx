import { useState, useEffect } from 'react'
import { apiRequest } from '../../lib/api'
const QueueOverview = ({ customers, setCustomers }) => {
    const [name, setName] = useState('')
    const [guests, setGuests] = useState('')
    const [phone, setPhone] = useState('')
    const [filter, setFilter] = useState('All')
    const addCustomer = async () => {
        if (name.trim() === '' || phone.trim() === '' || Number(guests) <= 0) {
            return
        }
        try {
            const data = await apiRequest('/queue', {
                method: 'POST',
                body: JSON.stringify({
                    name: name,
                    phone: phone,
                    party_size: Number(guests)
                })
            })
            const newCustomer = {
                id: data.queueEntry.id,
                name: data.customer.name,
                guests: data.queueEntry.party_size,
                joinedAt: new Date(data.queueEntry.joined_at).getTime(),
                status: data.queueEntry.status,
                seatedAt: null
            }
            setCustomers((prev) => [...prev, newCustomer])
            setName('')
            setPhone('')
            setGuests('')
        } catch (error) {
            alert(error.message)
        }
    }

    const removeCustomer = async (id) => {
        try {
            await apiRequest(`/queue/${id}`, {
                method: 'DELETE'
            })

            setCustomers((prev) =>
                prev.filter((item) => item.id !== id)
            )
        } catch (error) {
            alert(error.message)
        }
    }

    const updateStatus = async (id, status) => {
        try {
            const endpoint = status === 'Completed'
                ? `/queue/${id}/complete`
                : `/queue/${id}`

            const data = await apiRequest(endpoint, {
                method: 'PUT'
            })

            setCustomers((prev) =>
                prev.map((item) => {
                    if (item.id === id) {
                        return {
                            ...item,
                            status: data.queueEntry.status,
                            seatedAt: item.seatedAt || Date.now()
                        }
                    }
                    return item
                })
            )
        } catch (error) {
            alert(error.message)
        }
    }

    const filteredCustomers = customers.filter((item) => {
        if (filter === 'All') {
            return true;
        }
        return item.status === filter
    })
    const waitingCount = customers.filter((item) => { return item.status === 'Waiting' }).length
    const seatedCount = customers.filter((item) => { return item.status === 'Seated' }).length
    const completedCount = customers.filter((item) => { return item.status === 'Completed' }).length
    const [currentTime, setCurrentTime] = useState(Date.now())
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(Date.now())
        }, 60000)

        return () => clearInterval(timer)
    }, [])
    return (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row">
                <input
                    type="text"
                    placeholder="Customer name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-orange-500"
                />
                <input
                    type="tel"
                    placeholder="Phone number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-orange-500"
                />
                <input
                    type="number"
                    placeholder="Number of guests"
                    value={guests}
                    onChange={(e) => setGuests(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-orange-500 sm:w-52
                    "
                />
                <button
                    onClick={addCustomer}
                    className="rounded-lg bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-600"
                >
                    Add Customer
                </button>
            </div>
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-orange-100 bg-orange-50 p-4">
                    <p className="text-sm font-medium text-orange-600">Waiting</p>
                    <h2 className="mt-2 text-2xl font-bold text-orange-700">
                        {waitingCount}
                    </h2>
                </div>

                <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                    <p className="text-sm font-medium text-emerald-600">Seated</p>
                    <h2 className="mt-2 text-2xl font-bold text-emerald-700">
                        {seatedCount}
                    </h2>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm font-medium text-slate-600">Completed</p>
                    <h2 className="mt-2 text-2xl font-bold text-slate-700">
                        {completedCount}
                    </h2>
                </div>
            </div>
            <div className="mb-5 flex flex-wrap gap-2">

                {['All', 'Waiting', 'Seated', 'Completed'].map((item) => {
                    return (
                        <button
                            key={item}
                            onClick={() => setFilter(item)}
                            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${filter === item
                                ? 'bg-orange-500 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                        >
                            {item}
                        </button>
                    )
                })}
            </div>
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-bold text-slate-800">
                        Current Queue
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Customers currently waiting for a table
                    </p>
                </div>
                <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-600">
                    {customers.filter((item) => item.status === 'Waiting').length} Waiting
                </span>
            </div>
            <div className="space-y-3">
                {filteredCustomers.length === 0 && (
                    <div className="rounded-lg border border-dashed border-slate-300 p-10 text-center">
                        <h3 className="font-semibold text-slate-700">
                            No customers found
                        </h3>
                        <p className="mt-2 text-sm text-slate-500">
                            There are no customers in this category right now.
                        </p>
                    </div>
                )}
                {filteredCustomers.map((item) => {
                    return (
                        <div key={item.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-4 transition hover:bg-slate-50">
                            <div>
                                <h3 className="font-semibold text-slate-800">
                                    {item.name}
                                </h3>
                                <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${item.status === 'Waiting'
                                    ? 'bg-orange-100 text-orange-600'
                                    : item.status === 'Seated'
                                        ? 'bg-emerald-100 text-emerald-600'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}>
                                    {item.status}
                                </span>
                                <p className="mt-1 text-xs text-slate-500">
                                    Customer ID: #{item.id}
                                </p>
                            </div>
                            <div className="flex items-center gap-6 text-sm">
                                <div className="text-right">
                                    <p className="font-semibold text-slate-700">
                                        {item.guests}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        Guests
                                    </p>
                                </div>
                                {item.status === 'Waiting' &&
                                    <div className="min-w-16 text-right">
                                        <p className="font-semibold text-orange-600">
                                            {Math.floor(((item.seatedAt || currentTime) - item.joinedAt) / 60000)} min
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            Waiting
                                        </p>

                                    </div>
                                }
                                {item.status === 'Seated' && (
                                    <p className="text-sm text-emerald-600">
                                        Table {item.tableNumber}
                                    </p>
                                )}
                                <button
                                    onClick={() => removeCustomer(item.id)}
                                    className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
                                >
                                    Remove
                                </button>
                                {item.status === 'Seated' && (
                                    <button
                                        onClick={() => updateStatus(item.id, 'Completed')}
                                        className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200"
                                    >
                                        Complete
                                    </button>
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
export default QueueOverview
