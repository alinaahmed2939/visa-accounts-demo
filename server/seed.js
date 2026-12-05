// Creates the tables and fills them with FAKE demo data.
// Runs automatically when the server starts and the database is empty.
// "npm run seed" deletes everything and loads the demo data again.
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { pool, today } = require('./db');

// Date 'YYYY-MM-DD' in the month that is `offset` months from now (0 = this month, -1 = last month).
// Days in the current month are never later than today.
function d(offset, day) {
  const [y, m, t] = today().split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1 + offset, 1));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  let dd = Math.min(day, lastDay);
  if (offset === 0) dd = Math.min(dd, t);
  first.setUTCDate(dd);
  return first.toISOString().slice(0, 10);
}
// A future due date: `days` after today
function future(days) {
  const dt = new Date(today() + 'T00:00:00Z');
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

const AGENTS = [
  ['Usman Tariq', '0300-1112233'],
  ['Hina Javed', '0321-4445566'],
  ['Bilal Ahmed', '0333-7778899'],
  ['Sana Iqbal', '0345-2223344'],
  ['Kamran Shah', '0312-5556677'],
];

// [name, phone, visa type, agent index, total fee, sale date, payments[]]
// payment: [type, amount, due date, received date or null]
function clients() {
  return [
    ['Ali Raza', '0301-0000001', 'Schengen Visit', 0, 350000, d(-2, 3), [
      ['Initial', 150000, d(-2, 3), d(-2, 3)], ['Remaining', 170000, d(-2, 20), d(-2, 22)], ['Insurance', 30000, d(-2, 20), d(-2, 22)]]],
    ['Ayesha Khan', '0301-0000002', 'UK Visit', 1, 280000, d(-2, 8), [
      ['Initial', 100000, d(-2, 8), d(-2, 8)], ['Remaining', 160000, d(-1, 5), d(-1, 6)], ['Insurance', 20000, d(-1, 5), d(-1, 6)]]],
    ['Hamza Malik', '0301-0000003', 'UK Student', 2, 650000, d(-2, 14), [
      ['Initial', 250000, d(-2, 14), d(-2, 15)], ['Remaining', 350000, d(-1, 25), d(-1, 28)], ['Insurance', 50000, future(10), null]]],
    ['Fatima Noor', '0301-0000004', 'Schengen Visit', 0, 360000, d(-2, 21), [
      ['Initial', 150000, d(-2, 21), d(-2, 21)], ['Remaining', 180000, d(0, 2), null], ['Insurance', 30000, d(0, 2), null]]],
    ['Zain Abbas', '0301-0000005', 'Canada Visit', 3, 420000, d(-1, 2), [
      ['Initial', 200000, d(-1, 2), d(-1, 3)], ['Remaining', 190000, d(0, 1), d(0, 1)], ['Insurance', 30000, d(0, 1), d(0, 1)]]],
    ['Maryam Siddiqui', '0301-0000006', 'UK Visit', 1, 290000, d(-1, 9), [
      ['Initial', 100000, d(-1, 9), d(-1, 9)], ['Remaining', 170000, future(5), null], ['Insurance', 20000, future(5), null]]],
    ['Imran Qureshi', '0301-0000007', 'Schengen Visit', 4, 340000, d(-1, 12), [
      ['Initial', 140000, d(-1, 12), d(-1, 13)], ['Remaining', 170000, d(-1, 30), null], ['Insurance', 30000, d(-1, 30), d(-1, 29)]]],
    ['Sara Ahmed', '0301-0000008', 'Dubai Work', 2, 220000, d(-1, 18), [
      ['Initial', 120000, d(-1, 18), d(-1, 18)], ['Remaining', 100000, d(0, 3), d(0, 3)]]],
    ['Usama Farooq', '0301-0000009', 'UK Student', 0, 680000, d(-1, 24), [
      ['Initial', 250000, d(-1, 24), d(-1, 24)], ['Remaining', 380000, future(20), null], ['Insurance', 50000, future(20), null]]],
    ['Nimra Aslam', '0301-0000010', 'Schengen Visit', 3, 355000, d(0, 1), [
      ['Initial', 150000, d(0, 1), d(0, 1)], ['Remaining', 175000, future(14), null], ['Insurance', 30000, future(14), null]]],
    ['Talha Hussain', '0301-0000011', 'Canada Visit', 1, 430000, d(0, 2), [
      ['Initial', 200000, d(0, 2), d(0, 2)], ['Remaining', 200000, future(25), null], ['Insurance', 30000, future(25), null]]],
    ['Hira Baig', '0301-0000012', 'UK Visit', 4, 285000, d(0, 3), [
      ['Initial', 100000, d(0, 3), null], ['Remaining', 165000, future(30), null], ['Insurance', 20000, future(30), null]]],
  ];
}

// [title, category, amount, month offset, day]
const EXPENSES = [
  ['Office rent', 'Rent', 120000, -2, 1], ['Staff salaries', 'Salaries', 250000, -2, 28], ['Electricity bill', 'Utilities', 28000, -2, 10],
  ['Facebook ads', 'Marketing', 40000, -2, 5], ['Embassy appointment fees', 'Visa fees', 60000, -2, 15],
  ['Office rent', 'Rent', 120000, -1, 1], ['Staff salaries', 'Salaries', 250000, -1, 28], ['Electricity bill', 'Utilities', 31000, -1, 10],
  ['Instagram ads', 'Marketing', 35000, -1, 7], ['Embassy appointment fees', 'Visa fees', 75000, -1, 16], ['Tea and refreshments', 'Other', 8000, -1, 20],
  ['Office rent', 'Rent', 120000, 0, 1], ['Internet bill', 'Utilities', 6000, 0, 2], ['Facebook ads', 'Marketing', 25000, 0, 3],
];

async function createTables(client) {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await client.query(sql);
}

async function loadDemoData(client) {
  const email = (process.env.ADMIN_EMAIL || 'owner@demo.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Demo@1234';
  const hash = await bcrypt.hash(password, 10);
  await client.query('INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)', ['Owner', email, hash]);

  const agentIds = [];
  for (const [name, phone] of AGENTS) {
    const r = await client.query('INSERT INTO agents (name, phone) VALUES ($1, $2) RETURNING id', [name, phone]);
    agentIds.push(r.rows[0].id);
  }
  for (const [name, phone, visa, agent, fee, saleDate, payments] of clients()) {
    const r = await client.query(
      'INSERT INTO clients (name, phone, visa_type, agent_id, total_fee, sale_date) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
      [name, phone, visa, agentIds[agent], fee, saleDate]
    );
    for (const [type, amount, due, received] of payments) {
      await client.query(
        'INSERT INTO payments (client_id, type, amount, due_date, status, received_date) VALUES ($1,$2,$3,$4,$5,$6)',
        [r.rows[0].id, type, amount, due, received ? 'Received' : 'Pending', received]
      );
    }
  }
  for (const [title, category, amount, offset, day] of EXPENSES) {
    await client.query('INSERT INTO expenses (title, category, amount, expense_date) VALUES ($1,$2,$3,$4)',
      [title, category, amount, d(offset, day)]);
  }
  console.log(`Demo data loaded. Owner login: ${email}`);
}

// Creates tables if needed. Loads demo data only when there is no user yet (or when reset is true).
async function setupDatabase({ reset = false } = {}) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (reset) await client.query('DROP TABLE IF EXISTS payments, clients, agents, expenses, users CASCADE');
    await createTables(client);
    const { rows } = await client.query('SELECT COUNT(*)::int AS n FROM users');
    if (rows[0].n === 0) await loadDemoData(client);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { setupDatabase };

// Run from the command line: node seed.js --reset
if (require.main === module) {
  setupDatabase({ reset: process.argv.includes('--reset') })
    .then(() => { console.log('Database ready.'); return pool.end(); })
    .catch((err) => { console.error('Seed failed:', err.message); process.exit(1); });
}
