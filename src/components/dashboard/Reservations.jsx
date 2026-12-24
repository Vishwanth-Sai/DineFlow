import { useState } from 'react'
import { CalendarDays, Clock, Users, CheckCircle } from 'lucide-react'
import { apiRequest } from '../../lib/api'
const Reservations = ({ reservations, setReservations, tables }) => {
    console.log('RESERVATIONS COMPONENT RENDERED')
    const totalReservations = reservations.length
    const confirmedReservations = reservations.filter((item) => item.status === 'Confirmed').length
    const pendingReservations = reservations.filter((item) => item.status === 'Pending').length
    const cancelledReservations = reservations.filter((item) => item.status === 'Cancelled').length
    const [name, setName] = useState('')
    const [guests, setGuests] = useState('')
    const [date, setDate] = useState('')
    const [time, setTime] = useState('')
    const [category, setCategory] = useState('All')
    const [search, setSearch] = useState('')
    const [editId, setEditId] = useState(null)
    const [phone, setPhone] = useState('')
    const resetForm = () => {
        setName('')
        setGuests('')
        setDate('')
        setTime('')
        setEditId(null)
        setPhone('')
    }
    const findSuitableTable = (guestCount, newDate, newTime, currentId = null) => {
        const suitableTables = tables.filter((item) => {
            return item.capacity >= guestCount
        })
        suitableTables.sort((a, b) => a.capacity - b.capacity)
        for (let i = 0; i < suitableTables.length; i++) {
            if (!hasTimeConflict(newDate, newTime, suitableTables[i].number, currentId)) {
                return suitableTables[i]
            }
        }
        return null
    }
    const hasTimeConflict = (newDate, newTime, tableNumber, currentId = null) => {
        const newStart = new Date(`${newDate}T${newTime}`).getTime()
        const newEnd = newStart + 2 * 60 * 60 * 1000
        return reservations.some((item) => {
            if (item.id === currentId) return false
            if (item.status === 'Cancelled' || item.status === 'Completed') {
                return false
            }
            if (item.tableNumber !== tableNumber) {
                return false
            }
            const existingStart = new Date(`${item.date}T${item.time}`).getTime()
            const existingEnd = existingStart + 2 * 60 * 60 * 1000
            return newStart < existingEnd && newEnd > existingStart
        })
    }

    const addReservation = async () => {
        if (!name || !phone || !guests || !date || !time) {
            alert('Please fill all fields')
            return
        }

        if (!/^\d{10}$/.test(phone)) {
            alert('Enter a valid 10-digit phone number')
            return
        }

        if (!Number.isInteger(Number(guests)) || Number(guests) <= 0) {
            alert('Invalid guest count')
            return
        }

        const start = new Date(`${date}T${time}`)

        if (start < new Date()) {
            alert('Cannot book reservations in the past')
            return
        }

        const end = new Date(start.getTime() + 2 * 60 * 60 * 1000)
        const endTime = `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`

        try {
            if (editId !== null) {
                const current = reservations.find(
                    (item) => item.id === editId
                )

                await apiRequest(`/customers/${current.customerId}`, {
                    method: 'PUT',
                    body: JSON.stringify({ name, phone })
                })

                await apiRequest(`/reservations/${editId}`, {
                    method: 'PUT',
                    body: JSON.stringify({
                        customer_id: current.customerId,
                        reservation_date: date,
                        start_time: time,
                        end_time: endTime,
                        guest_count: Number(guests)
                    })
                })
            } else {
                const customerData = await apiRequest('/customers', {
                    method: 'POST',
                    body: JSON.stringify({ name, phone })
                })

                const reservationData = await apiRequest('/reservations', {
                    method: 'POST',
                    body: JSON.stringify({
                        customer_id: customerData.customer.id,
                        reservation_date: date,
                        start_time: time,
                        end_time: endTime,
                        guest_count: Number(guests)
                    })
                })

                const saved = reservationData.reservation

                setReservations((prev) => [
                    ...prev,
                    {
                        id: saved.id,
                        customerId: saved.customer_id,
                        name,
                        phone,
                        guests: saved.guest_count,
                        date,
                        time,
                        endTime,
                        status: saved.status
                    }
                ])
            }

            if (editId !== null) {
                setReservations((prev) =>
                    prev.map((item) =>
                        item.id === editId
                            ? {
                                ...item,
                                name,
                                phone,
                                guests: Number(guests),
                                date,
                                time,
                                endTime
                            }
                            : item
                    )
                )
            }

            resetForm()
        } catch (error) {
            alert(error.message)
        }
    }

    const editReservation = (item) => {
        setEditId(item.id)
        setName(item.name)
        setPhone(item.phone || '')
        setGuests(String(item.guests))
        setDate(item.date)
        setTime(item.time)
    }
    const filteredReservations = reservations.filter((reservation) => {
        const name = (reservation.name || '').toLowerCase()
        const phone = (reservation.phone || '').toLowerCase()

        return name.includes(search.toLowerCase()) ||
            phone.includes(search.toLowerCase())
    })
    const updateStatus = async (id, status) => {
        try {
            await apiRequest(`/reservations/${id}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ status })
            })

            setReservations((prev) =>
                prev.map((item) =>
                    item.id === id ? { ...item, status } : item
                )
            )
        } catch (error) {
            alert(error.message)
        }
    }
    const deleteReservation = async (id) => {
        const confirmDelete = window.confirm(
            'Are you sure you want to delete this reservation?'
        )

        if (!confirmDelete) return

        try {
            await apiRequest(`/reservations/${id}`, {
                method: 'DELETE'
            })

            setReservations((prev) =>
                prev.filter((item) => item.id !== id)
            )

            if (editId === id) {
                resetForm()
            }
        } catch (error) {
            alert(error.message)
        }
    }
    return (
        <div className="mt-8">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-5 text-lg font-bold text-slate-800">
                    {editId !== null ? 'Edit Reservation' : 'New Reservation'}
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <input
                        type="text"
                        placeholder="Customer name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-orange-500"
                    />
                    <input
                        type="tel"
                        placeholder="Customer phone"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-orange-500"
                    />
                    <input
                        type="number"
                        placeholder="Number of guests"
                        min="1"
                        value={guests}
                        onChange={(e) => setGuests(e.target.value)}
                        className="rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-orange-500"
                    />
                    <input
                        type="date"
                        value={date}
                        min={new Date().toLocaleDateString('en-CA')}
                        onChange={(e) => setDate(e.target.value)}
                        className="rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-orange-500"
                    />
                    <input
                        type="time"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-orange-500"
                    />
                </div>
                <div className="mt-5 flex flex-wrap gap-3">
                    <button
                        onClick={addReservation}
                        className="rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white transition hover:bg-orange-600"
                    >
                        {editId !== null ? 'Update Reservation' : 'Add Reservation'}
                    </button>
                    {editId !== null && (
                        <button
                            onClick={resetForm}
                            className="rounded-lg bg-slate-100 px-6 py-3 font-semibold text-slate-600 hover:bg-slate-200"
                        >
                            Cancel Editing
                        </button>
                    )}
                </div>
            </div>
            <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">
                            All Reservations
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Manage customer reservations.
                        </p>
                    </div>
                    <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-600">
                        {reservations.length} Reservations
                    </span>
                </div>
                <div className="mb-4">
                    <input
                        type="text"
                        placeholder="Search reservations by customer name..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-orange-500"
                    />
                </div>
                <div className="mb-5 flex flex-wrap gap-2">
                    {['All', 'Pending', 'Confirmed', 'Completed', 'Cancelled'].map((item) => (
                        <button
                            key={item}
                            onClick={() => setCategory(item)}
                            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${category === item
                                ? 'bg-orange-500 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                        >
                            {item}
                        </button>
                    ))}
                </div>
                <div className="space-y-3">
                    {filteredReservations.length === 0 && (
                        <div className="rounded-lg border border-dashed border-slate-300 p-10 text-center">
                            <h3 className="font-semibold text-slate-700">
                                No reservations found
                            </h3>
                            <p className="mt-2 text-sm text-slate-500">
                                No reservations in this category.
                            </p>
                        </div>
                    )}
                    {filteredReservations.map((item) => (
                        <div key={item.id} className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center">
                            <div>
                                <h3 className="font-semibold text-slate-800">
                                    {item.name}
                                </h3>
                                <p className="mt-1 text-sm text-slate-500">
                                    {item.guests} Guests
                                </p>
                                <p className="mt-1 text-sm text-slate-500">
                                    {item.date} at {item.time}
                                </p>
                                <p>Table {item.tableNumber || 'Not Assigned'}</p>
                                <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${item.status === 'Confirmed'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : item.status === 'Pending'
                                        ? 'bg-orange-100 text-orange-700'
                                        : item.status === 'Cancelled'
                                            ? 'bg-red-100 text-red-700'
                                            : 'bg-slate-100 text-slate-700'
                                    }`}>
                                    {item.status}
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <button
                                    onClick={() => editReservation(item)}
                                    className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-100"
                                >
                                    Edit
                                </button>
                                <button
                                    onClick={() => deleteReservation(item.id)}
                                    className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
                                >
                                    Delete
                                </button>
                                {item.status === 'Pending' && (
                                    <button
                                        onClick={() => updateStatus(item.id, 'Confirmed')}
                                        className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-600 hover:bg-emerald-100"
                                    >
                                        Confirm
                                    </button>
                                )}
                                {(item.status === 'Pending' || item.status === 'Confirmed') && (
                                    <button
                                        onClick={() => updateStatus(item.id, 'Cancelled')}
                                        className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
                                    >
                                        Cancel
                                    </button>
                                )}
                                {item.status === 'Confirmed' && (
                                    <button
                                        onClick={() => updateStatus(item.id, 'Completed')}
                                        className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200"
                                    >
                                        Complete
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-500">Total Reservations</p>
                        <CalendarDays size={20} className="text-orange-500" />
                    </div>
                    <h2 className="mt-3 text-2xl font-bold text-slate-800">
                        {totalReservations}
                    </h2>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-500">Confirmed</p>
                        <CheckCircle size={20} className="text-emerald-500" />
                    </div>
                    <h2 className="mt-3 text-2xl font-bold text-slate-800">
                        {confirmedReservations}
                    </h2>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-500">Pending</p>
                        <Clock size={20} className="text-orange-500" />
                    </div>
                    <h2 className="mt-3 text-2xl font-bold text-slate-800">
                        {pendingReservations}
                    </h2>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-500">Cancelled</p>
                        <Users size={20} className="text-red-500" />
                    </div>
                    <h2 className="mt-3 text-2xl font-bold text-slate-800">
                        {cancelledReservations}
                    </h2>
                </div>
            </div>
        </div>
    )
}
export default Reservations
