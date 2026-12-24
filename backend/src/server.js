const pool = require('./db')
const express = require('express')
const cors = require('cors')
const app = express()
app.use(cors())
app.use(express.json())
app.get('/', (req, res) => {
    res.send("Welcome to DineFlow Backend!")
})
app.get('/about', (req, res) => {
    res.send("DineFlow is a Smart Restaurant Management System!")
})

app.get('/customers/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid customer ID"
            })
        }
        const data = await pool.query(
            `SELECT * FROM customers
             WHERE id = $1`,
            [id]
        )
        if (data.rows.length === 0) {
            return res.status(404).json({
                message: "Customer not found"
            })
        }
        return res.status(200).json({
            message: "Customer retrieved successfully",
            customer: data.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to retrieve customer"
        })
    }
})
app.put('/customers/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        const { name, phone, email } = req.body
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid customer id"
            })
        }
        if (!name || !phone) {
            return res.status(400).json({
                message: "Inavlid name or phone"
            })
        }
        const data = await pool.query(
            `UPDATE customers
            SET name = $1, phone = $2, email = $3
            WHERE id = $4
            RETURNING *`, [name, phone, email || null, id]
        )
        if (data.rows.length === 0) {
            return res.status(404).json({
                message: "customer not found"
            })
        }
        return res.status(200).json({
            message: "customer updated successfully",
            customer: data.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Internal server error"
        })
    }
})
app.delete('/customers/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "invalid customer id input"
            })
        }
        const data = await pool.query(
            `DELETE FROM customers
            WHERE id = $1
            RETURNING *`, [id]
        )
        if (data.rows.length === 0) {
            return res.status(404).json({
                message: "customer not found"
            })
        }
        return res.status(200).json({
            message: "customer deleted successfully!"
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Internal server error"
        })
    }
})
app.post('/customers', async (req, res) => {
    try {
        const { name, phone, email } = req.body
        if (!name || !phone) {
            return res.status(400).json({
                message: "Inavlid name or phone"
            })
        }
        const result = await pool.query(
            `INSERT INTO customers(restaurant_id, name, phone, email)
            VALUES ($1,$2,$3,$4)
            RETURNING *`, [1, name, phone, email || null]
        )
        res.status(201).json({
            message: "customer created successfully!",
            customer: result.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        res.status(500).json({
            message: "failed to create customer"
        })
    }
})



app.get('/reservations', async (req, res) => {
    try {
        const data = await pool.query(
            `SELECT
             r.*,
             c.name AS customer_name,
            c.phone AS customer_phone
            FROM reservations r
            LEFT JOIN customers c
            ON r.customer_id = c.id
            ORDER BY r.reservation_date, r.start_time`
        )

        return res.status(200).json({
            message: "Reservations retrieved successfully",
            reservations: data.rows
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to retrieve reservations"
        })
    }
})

app.get('/reservations/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid reservation ID"
            })
        }
        const data = await pool.query(
            `SELECT * FROM reservations
             WHERE id = $1`,
            [id]
        )
        if (data.rows.length === 0) {
            return res.status(404).json({
                message: "Reservation not found"
            })
        }
        return res.status(200).json({
            message: "Reservation retrieved successfully",
            reservation: data.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to retrieve reservation"
        })
    }
})
app.post('/reservations', async (req, res) => {
    try {
        const {
            customer_id,
            reservation_date,
            start_time,
            end_time,
            guest_count
        } = req.body
        if (
            !customer_id ||
            !reservation_date ||
            !start_time ||
            !end_time ||
            !guest_count
        ) {
            return res.status(400).json({
                message: "All reservation fields are required"
            })
        }
        if (
            !Number.isInteger(Number(customer_id)) ||
            Number(customer_id) <= 0 ||
            !Number.isInteger(Number(guest_count)) ||
            Number(guest_count) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid customer ID or guest count"
            })
        }
        if (start_time >= end_time) {
            return res.status(400).json({
                message: "End time must be after start time"
            })
        }
        const data = await pool.query(
            `INSERT INTO reservations
             (restaurant_id, customer_id, reservation_date,
              start_time, end_time, guest_count, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [
                1,
                Number(customer_id),
                reservation_date,
                start_time,
                end_time,
                Number(guest_count),
                'Confirmed'
            ]
        )
        return res.status(201).json({
            message: "Reservation created successfully",
            reservation: data.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to create reservation"
        })
    }
})
app.put('/reservations/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        const {
            customer_id,
            reservation_date,
            start_time,
            end_time,
            guest_count
        } = req.body
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid reservation ID"
            })
        }
        if (
            !customer_id ||
            !reservation_date ||
            !start_time ||
            !end_time ||
            !guest_count
        ) {
            return res.status(400).json({
                message: "All reservation fields are required"
            })
        }
        if (
            !Number.isInteger(Number(customer_id)) ||
            Number(customer_id) <= 0 ||
            !Number.isInteger(Number(guest_count)) ||
            Number(guest_count) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid customer ID or guest count"
            })
        }
        if (start_time >= end_time) {
            return res.status(400).json({
                message: "End time must be after start time"
            })
        }
        const data = await pool.query(
            `UPDATE reservations
             SET customer_id = $1,
                 reservation_date = $2,
                 start_time = $3,
                 end_time = $4,
                 guest_count = $5
             WHERE id = $6
             RETURNING *`,
            [
                Number(customer_id),
                reservation_date,
                start_time,
                end_time,
                Number(guest_count),
                id
            ]
        )
        if (data.rows.length === 0) {
            return res.status(404).json({
                message: "Reservation not found"
            })
        }
        return res.status(200).json({
            message: "Reservation updated successfully",
            reservation: data.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to update reservation"
        })
    }
})
app.delete('/reservations/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid reservation ID"
            })
        }
        const data = await pool.query(
            `DELETE FROM reservations
             WHERE id = $1
             RETURNING *`,
            [id]
        )
        if (data.rows.length === 0) {
            return res.status(404).json({
                message: "Reservation not found"
            })
        }
        return res.status(200).json({
            message: "Reservation deleted successfully",
            reservation: data.rows[0]
        })

    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to delete reservation"
        })
    }
})


// app.get('/queue', async (req, res) => {
//     try {
//         const data = await pool.query(
//             `SELECT
//                 q.*,
//                 c.name AS customer_name,
//                 c.phone AS customer_phone
//              FROM queue_entries q
//              JOIN customers c ON q.customer_id = c.id
//              ORDER BY q.joined_at ASC`
//         )
//         return res.status(200).json({
//             message: "Queue retrieved successfully",
//             queue: data.rows
//         })
//     } catch (error) {
//         console.error(error.message)

//         return res.status(500).json({
//             message: "Failed to retrieve queue"
//         })
//     }
// })
app.post('/queue', async (req, res) => {
    let transactionStarted = false;
    let client;
    try {
        client = await pool.connect()
        const { name, phone, email, party_size } = req.body
        if (!name || !phone || !party_size) {
            return res.status(400).json({
                message: "inavlid name, phone or party size"
            })
        }
        if (!Number.isInteger(Number(party_size)) || Number(party_size) <= 0) {
            return res.status(400).json({
                message: "invalid party size"
            })
        }
        await client.query('BEGIN')
        transactionStarted = true
        const customer = await client.query(
            `INSERT INTO customers (restaurant_id, name, phone, email)
            VALUES($1,$2,$3,$4) RETURNING *`, [1, name, phone, email || null]
        )
        const queueEntry = await client.query(
            `INSERT INTO queue_entries(restaurant_id, customer_id, party_size, status, joined_at)
            VALUES ($1,$2,$3,$4, NOW()) RETURNING*`, [1, customer.rows[0].id, Number(party_size), 'Waiting']
        )
        await client.query('COMMIT')
        transactionStarted = false
        return res.status(201).json({
            message: "Customer added to queue successfully",
            customer: customer.rows[0],
            queueEntry: queueEntry.rows[0]
        })
    } catch (error) {
        if (transactionStarted) {
            await client.query('ROLLBACK')
        }
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to add customer to the queue"
        })

    } finally {
        client.release()
    }
})

app.put('/queue/:id', async (req, res) => {
    let client
    let transactionStarted = false
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid queue ID"
            })
        }
        client = await pool.connect()
        await client.query('BEGIN')
        transactionStarted = true
        await client.query(
            `SELECT id FROM restaurants
             WHERE id = $1
             FOR UPDATE`,
            [1]
        )
        const queueEntry = await client.query(
            `SELECT * FROM queue_entries
             WHERE id = $1 AND restaurant_id = $2
             FOR UPDATE`,
            [id, 1]
        )
        if (queueEntry.rows.length === 0) {
            await client.query('ROLLBACK')
            transactionStarted = false
            return res.status(404).json({
                message: "Queue entry not found"
            })
        }
        if (queueEntry.rows[0].status !== 'Waiting') {
            await client.query('ROLLBACK')
            transactionStarted = false
            return res.status(409).json({
                message: "Customer is not waiting in the queue"
            })
        }
        const partySize = queueEntry.rows[0].party_size
        const table = await client.query(
            `SELECT * FROM restaurant_tables
             WHERE restaurant_id = $1
               AND capacity >= $2
               AND status = 'Available'
             ORDER BY capacity ASC, table_number ASC
             LIMIT 1
             FOR UPDATE`,
            [1, partySize]
        )
        if (table.rows.length === 0) {
            await client.query('ROLLBACK')
            transactionStarted = false
            return res.status(409).json({
                message: "No suitable table available"
            })
        }
        const tableId = table.rows[0].id
        await client.query(
            `UPDATE restaurant_tables
             SET status = 'Occupied'
             WHERE id = $1`,
            [tableId]
        )
        const updatedQueue = await client.query(
            `UPDATE queue_entries
             SET status = 'Seated',
                 table_id = $1,
                 seated_at = NOW()
             WHERE id = $2
             RETURNING *`,
            [tableId, id]
        )
        await client.query('COMMIT')
        transactionStarted = false
        return res.status(200).json({
            message: "Customer seated successfully",
            queueEntry: updatedQueue.rows[0],
            table: table.rows[0]
        })
    } catch (error) {
        if (transactionStarted) {
            await client.query('ROLLBACK')
        }
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to seat customer"
        })
    } finally {
        if (client) {
            client.release()
        }
    }
})
app.put('/queue/:id/complete', async (req, res) => {
    let client;
    let transactionStarted = false;
    try {
        client = await pool.connect()
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "invalid id"
            })
        }
        await client.query('BEGIN')
        transactionStarted = true;
        await client.query(
            `SELECT* FROM restaurants
            WHERE id = $1 
            FOR UPDATE`, [1]
        )
        const queueEntry = await client.query(
            `SELECT * from queue_entries
            WHERE id = $1 AND restaurant_id = $2 FOR UPDATE`, [id, 1]
        )
        if (queueEntry.rows.length === 0) {
            await client.query('ROLLBACK')
            transactionStarted = false
            return res.status(404).json({
                message: "Queue not found"
            })
        }
        const entry = queueEntry.rows[0]
        if (entry.status !== 'Seated' || !entry.table_id) {
            await client.query('ROLLBACK')
            transactionStarted = false;
            return res.status(409).json({
                message: "customer is not seated"
            })
        }
        await client.query(
            `UPDATE restaurant_tables
            SET status = 'Available'
            WHERE id = $1 AND restaurant_id = $2`, [entry.table_id, 1]
        )
        const updatedQueue = await client.query(
            `UPDATE queue_entries
             SET status = 'Completed',
                 completed_at = NOW()
             WHERE id = $1
             RETURNING *`,
            [id]
        )
        await client.query('COMMIT')
        transactionStarted = false;
        return res.status(200).json({
            message: "customer session completed and table Released",
            queueEntry: updatedQueue.rows[0]
        })
    } catch (error) {
        if (transactionStarted) {
            await client.query('ROLLBACK')
        }
        console.error(error.message)
        res.status(500).json({
            message: "Internal sever error"
        })
    } finally {
        if (client) {
            client.release()
        }
    }
})
app.delete('/queue/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid queue ID"
            })
        }
        const data = await pool.query(
            `DELETE FROM queue_entries
             WHERE id = $1
               AND restaurant_id = $2
               AND status = 'Waiting'
             RETURNING *`,
            [id, 1]
        )
        if (data.rows.length === 0) {
            return res.status(404).json({
                message: "Waiting queue entry not found"
            })
        }
        return res.status(200).json({
            message: "Queue entry removed successfully",
            queueEntry: data.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to remove queue entry"
        })
    }
})

const RESTAURANT_ID = 1

app.get('/tables', async (req, res) => {
    try {
        const data = await pool.query(
            `SELECT * FROM restaurant_tables
             WHERE restaurant_id = $1
             ORDER BY table_number ASC`,
            [RESTAURANT_ID]
        )
        return res.status(200).json({
            message: "Tables retrieved successfully",
            tables: data.rows
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to retrieve tables"
        })
    }
})

app.get('/tables/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid table ID"
            })
        }
        const data = await pool.query(
            `SELECT * FROM restaurant_tables
             WHERE id = $1 AND restaurant_id = $2`,
            [id, RESTAURANT_ID]
        )
        if (data.rows.length === 0) {
            return res.status(404).json({
                message: "Table not found"
            })
        }
        return res.status(200).json({
            message: "Table retrieved successfully",
            table: data.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to retrieve table"
        })
    }
})

app.post('/tables', async (req, res) => {
    try {
        const { table_number, capacity } = req.body
        if (
            !Number.isInteger(Number(table_number)) ||
            Number(table_number) <= 0 ||
            !Number.isInteger(Number(capacity)) ||
            Number(capacity) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid table number or capacity"
            })
        }
        const data = await pool.query(
            `INSERT INTO restaurant_tables
             (restaurant_id, table_number, capacity, status)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [
                RESTAURANT_ID,
                Number(table_number),
                Number(capacity),
                'Available'
            ]
        )
        return res.status(201).json({
            message: "Table created successfully",
            table: data.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        if (error.code === '23505') {
            return res.status(409).json({
                message: "Table number already exists"
            })
        }
        return res.status(500).json({
            message: "Failed to create table"
        })
    }
})
app.put('/tables/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        const { table_number, capacity } = req.body

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid table ID"
            })
        }
        if (
            !Number.isInteger(Number(table_number)) ||
            Number(table_number) <= 0 ||
            !Number.isInteger(Number(capacity)) ||
            Number(capacity) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid table number or capacity"
            })
        }
        const data = await pool.query(
            `UPDATE restaurant_tables
             SET table_number = $1,
                 capacity = $2
             WHERE id = $3
               AND restaurant_id = $4
               AND status = 'Available'
             RETURNING *`,
            [
                Number(table_number),
                Number(capacity),
                id,
                RESTAURANT_ID
            ]
        )
        if (data.rows.length === 0) {
            const existing = await pool.query(
                `SELECT id, status FROM restaurant_tables
                 WHERE id = $1 AND restaurant_id = $2`,
                [id, RESTAURANT_ID]
            )
            if (existing.rows.length === 0) {
                return res.status(404).json({
                    message: "Table not found"
                })
            }
            return res.status(409).json({
                message: "Cannot update an occupied table"
            })
        }
        return res.status(200).json({
            message: "Table updated successfully",
            table: data.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        if (error.code === '23505') {
            return res.status(409).json({
                message: "Table number already exists"
            })
        }
        return res.status(500).json({
            message: "Failed to update table"
        })
    }
})

app.delete('/tables/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid table ID"
            })
        }
        const data = await pool.query(
            `DELETE FROM restaurant_tables
             WHERE id = $1
               AND restaurant_id = $2
               AND status = 'Available'
             RETURNING *`,
            [id, RESTAURANT_ID]
        )
        if (data.rows.length === 0) {
            const existing = await pool.query(
                `SELECT id, status FROM restaurant_tables
                 WHERE id = $1 AND restaurant_id = $2`,
                [id, RESTAURANT_ID]
            )
            if (existing.rows.length === 0) {
                return res.status(404).json({
                    message: "Table not found"
                })
            }
            return res.status(409).json({
                message: "Cannot delete an occupied table"
            })
        }
        return res.status(200).json({
            message: "Table deleted successfully",
            table: data.rows[0]
        })

    } catch (error) {
        console.error(error.message)
        if (error.code === '23503') {
            return res.status(409).json({
                message: "Cannot delete this table because it is referenced by reservations or queue entries"
            })
        }
        return res.status(500).json({
            message: "Failed to delete table"
        })
    }
})
app.patch('/reservations/:id/status', async (req, res) => {
    try {
        const id = Number(req.params.id)
        const { status } = req.body
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid reservation ID"
            })
        }
        const allowedStatuses = ['Confirmed', 'Cancelled', 'Completed']
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid reservation status"
            })
        }
        const data = await pool.query(
            `UPDATE reservations
             SET status = $1
             WHERE id = $2 AND restaurant_id = $3
             RETURNING *`,
            [status, id, RESTAURANT_ID]
        )
        if (data.rows.length === 0) {
            return res.status(404).json({
                message: "Reservation not found"
            })
        }
        return res.status(200).json({
            message: "Reservation status updated successfully",
            reservation: data.rows[0]
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to update reservation status"
        })
    }
})
app.get('/queue', async (req, res) => {
    try {
        const status = req.query.status
        const page = req.query.page === undefined
            ? 1
            : Number(req.query.page)
        const limit = req.query.limit === undefined
            ? 10
            : Number(req.query.limit)
        if (
            !Number.isInteger(page) || page <= 0 ||
            !Number.isInteger(limit) || limit <= 0 || limit > 100
        ) {
            return res.status(400).json({
                message: "Invalid pagination parameters"
            })
        }
        const allowedStatuses = ['Waiting', 'Seated', 'Completed']
        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid queue status"
            })
        }
        const offset = (page - 1) * limit
        const values = [RESTAURANT_ID]
        let query = `
            SELECT
                q.*,
                c.name AS customer_name,
                c.phone AS customer_phone
            FROM queue_entries q
            JOIN customers c ON q.customer_id = c.id
            WHERE q.restaurant_id = $1
        `
        if (status) {
            values.push(status)
            query += ` AND q.status = $${values.length}`
        }
        values.push(limit, offset)
        query += `
            ORDER BY q.joined_at ASC
            LIMIT $${values.length - 1}
            OFFSET $${values.length}
        `
        const data = await pool.query(query, values)
        return res.status(200).json({
            message: "Queue retrieved successfully",
            page,
            limit,
            queue: data.rows
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to retrieve queue"
        })
    }
})
app.get('/customers', async (req, res) => {
    try {
        const search = req.query.search?.trim()
        const page = req.query.page === undefined
            ? 1
            : Number(req.query.page)
        const limit = req.query.limit === undefined
            ? 10
            : Number(req.query.limit)
        if (
            !Number.isInteger(page) || page <= 0 ||
            !Number.isInteger(limit) || limit <= 0 || limit > 100
        ) {
            return res.status(400).json({
                message: "Invalid pagination parameters"
            })
        }
        const offset = (page - 1) * limit
        const values = [RESTAURANT_ID]
        let query = `
            SELECT *
            FROM customers
            WHERE restaurant_id = $1
        `
        if (search) {
            values.push(`%${search}%`)

            query += `
                AND (
                    name ILIKE $${values.length}
                    OR phone ILIKE $${values.length}
                )
            `
        }
        values.push(limit, offset)
        query += `
            ORDER BY id ASC
            LIMIT $${values.length - 1}
            OFFSET $${values.length}
        `
        const data = await pool.query(query, values)
        return res.status(200).json({
            message: "Customers retrieved successfully",
            page,
            limit,
            customers: data.rows
        })
    } catch (error) {
        console.error(error.message)
        return res.status(500).json({
            message: "Failed to retrieve customers"
        })
    }
})
pool.query('SELECT NOW()').then((result) => {
    console.log(result.rows[0])
    console.log("Database connected successfully!")
}).catch((error) => {
    console.log("Database failed to connect")
    console.error(error.message)
})
app.listen(5000, () => {
    console.log("Server running on port 5000")
})