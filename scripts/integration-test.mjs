import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import jwt from "jsonwebtoken";
import pg from "pg";

if (existsSync(".env")) process.loadEnvFile(".env");

const base = `http://127.0.0.1:${Number(process.env.PORT) || 3000}/api/v1`;
const marker = `eventhive-test-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const users = [];
const events = [];
const results = new Map();
const future = (hours = 48) => new Date(Date.now() + hours * 3600000).toISOString();
const past = () => new Date(Date.now() - 3600000).toISOString();

async function request(method, path, body, token, raw = false) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = raw ? token : `Bearer ${token}`;
  const response = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, json: await response.json() };
}

function check(name, response, status, message) {
  assert.equal(response.status, status, `${name}: status`);
  assert.equal(response.json.success, status < 400, `${name}: success`);
  if (message) assert.equal(response.json.message, message, `${name}: message`);
  if (message === "Validation Error") {
    assert.ok(Array.isArray(response.json.errors), `${name}: errors array`);
    assert.ok(response.json.errors.length > 0, `${name}: errors present`);
  }
  results.set(name, "PASS");
  return response.json.data;
}

function exactKeys(value, keys, label) {
  assert.deepEqual(Object.keys(value).sort(), [...keys].sort(), label);
}

function eventFields(event) {
  exactKeys(event, ["id", "title", "description", "category", "date", "location", "total_seats", "available_seats", "price", "organizer_id", "created_at", "updated_at"], "event fields");
  assert.match(event.price, /^\d+\.\d{2}$/);
  assert.ok(!Number.isNaN(Date.parse(event.created_at)));
  assert.ok(!Number.isNaN(Date.parse(event.updated_at)));
}

function bookingFields(booking) {
  exactKeys(booking, ["id", "event_id", "attendee_id", "tickets_booked", "total_price", "status", "created_at", "updated_at"], "booking fields");
  assert.match(booking.total_price, /^\d+\.\d{2}$/);
  assert.ok(!Number.isNaN(Date.parse(booking.created_at)));
  assert.ok(!Number.isNaN(Date.parse(booking.updated_at)));
}

async function signup(label, role) {
  const email = `${label}-${marker}@example.invalid`;
  const body = { name: label, email, password: "TestPassword123!" };
  if (role) body.role = role;
  const data = check(`signup ${label}`, await request("POST", "/auth/signup", body), 201, "User registered successfully");
  assert.ok(!("password" in data));
  assert.equal(data.role, role || "attendee");
  users.push(data.id);
  const login = check(`login ${label}`, await request("POST", "/auth/login", { email, password: body.password }), 200, "Login successful");
  assert.ok(!("password" in login.user));
  assert.equal(jwt.decode(login.token).id, data.id);
  assert.equal(jwt.decode(login.token).role, data.role);
  return { ...data, token: login.token, email };
}

async function makeEvent(owner, title, overrides = {}) {
  const body = { title: `${title} ${marker}`, description: "Integration event", category: "Music", date: future(), location: "Berlin", total_seats: 4, price: 12.5, ...overrides };
  const data = check(`create ${title}`, await request("POST", "/events", body, owner.token), 201, "Event created successfully");
  eventFields(data);
  assert.equal(data.available_seats, body.total_seats);
  assert.equal(data.organizer_id, owner.id);
  events.push(data.id);
  return data;
}

try {
  const organizer = await signup("organizer", "organizer");
  const otherOrganizer = await signup("other-organizer", "organizer");
  const attendee = await signup("attendee");
  const otherAttendee = await signup("other-attendee");

  const duplicate = await request("POST", "/auth/signup", { name: "Duplicate", email: attendee.email, password: "Password123!" });
  check("duplicate email", duplicate, 409, "Email already registered");
  check("invalid signup", await request("POST", "/auth/signup", { email: "bad" }), 400, "Validation Error");
  check("invalid login", await request("POST", "/auth/login", { email: "bad", password: "" }), 400, "Validation Error");
  const badPassword = await request("POST", "/auth/login", { email: attendee.email, password: "wrong" });
  const unknownEmail = await request("POST", "/auth/login", { email: `${marker}@example.invalid`, password: "wrong" });
  check("wrong password", badPassword, 401, "Invalid email or password");
  check("unknown email", unknownEmail, 401, "Invalid email or password");
  assert.equal(badPassword.json.message, unknownEmail.json.message);

  const raceEmail = `race-${marker}@example.invalid`;
  const raceBody = { name: "Race", email: raceEmail, password: "Password123!" };
  const race = await Promise.all([request("POST", "/auth/signup", raceBody), request("POST", "/auth/signup", raceBody)]);
  assert.deepEqual(race.map((r) => r.status).sort(), [201, 409]);
  users.push(race.find((r) => r.status === 201).json.data.id);
  results.set("concurrent signup", "PASS");

  check("missing token", await request("POST", "/events", {}, undefined), 401);
  check("invalid token", await request("POST", "/events", {}, "invalid"), 401);
  const expired = jwt.sign({ id: attendee.id, role: "attendee" }, process.env.JWT_SECRET, { expiresIn: -1 });
  check("expired token", await request("POST", "/events", {}, expired), 401);
  check("attendee create forbidden", await request("POST", "/events", {}, attendee.token), 403);
  check("malformed JSON", await fetch(`${base}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{" }).then(async (r) => ({ status: r.status, json: await r.json() })), 400, "Validation Error");

  const event = await makeEvent(organizer, "Alpha Show");
  const otherEvent = await makeEvent(otherOrganizer, "Other Show", { total_seats: 2, price: 3.25 });
  const dateChangeEvent = await makeEvent(organizer, "Date Change Show");
  check("raw JWT", await request("GET", "/bookings", undefined, attendee.token, true), 200, "Bookings retrieved successfully");
  const all = check("list events", await request("GET", "/events"), 200, "Events retrieved successfully");
  assert.ok(all.some((e) => e.id === event.id));
  all.forEach(eventFields);
  const searched = check("search title", await request("GET", `/events?search=${encodeURIComponent("aLpHa sHoW")}`), 200, "Events retrieved successfully");
  assert.ok(searched.some((e) => e.id === event.id));
  const descriptionSearch = check("search description", await request("GET", "/events?search=INTEGRATION%20EVENT"), 200, "Events retrieved successfully");
  assert.ok(descriptionSearch.some((e) => e.id === event.id));
  assert.deepEqual(check("empty search", await request("GET", "/events?search=unlikely-never-match-xyz"), 200, "Events retrieved successfully"), []);
  const detail = check("event detail", await request("GET", `/events/${event.id}`), 200, "Event retrieved successfully");
  exactKeys(detail.organizer, ["id", "name", "email"], "organizer fields");
  assert.equal(detail.organizer.id, organizer.id);
  check("missing event", await request("GET", "/events/2147483647"), 404);
  check("invalid event ID", await request("GET", "/events/nope"), 400);
  check("empty event update", await request("PATCH", `/events/${event.id}`, {}, organizer.token), 400, "Validation Error");
  check("invalid event update", await request("PATCH", `/events/${event.id}`, { available_seats: 99 }, organizer.token), 400, "Validation Error");
  check("event update forbidden", await request("PATCH", `/events/${event.id}`, { title: "No" }, attendee.token), 403);
  check("event delete forbidden", await request("DELETE", `/events/${event.id}`, undefined, attendee.token), 403);
  check("missing event before ownership", await request("DELETE", "/events/2147483647", undefined, attendee.token), 404);

  check("own event booking forbidden", await request("POST", "/bookings", { event_id: event.id, tickets_booked: 1 }, organizer.token), 403);
  check("missing event booking", await request("POST", "/bookings", { event_id: 2147483647, tickets_booked: 1 }, attendee.token), 404);
  const pastEvent = await makeEvent(organizer, "Past Show", { date: past() });
  check("past event booking", await request("POST", "/bookings", { event_id: pastEvent.id, tickets_booked: 1 }, attendee.token), 400);
  check("insufficient seats", await request("POST", "/bookings", { event_id: event.id, tickets_booked: 5 }, attendee.token), 400);

  const booked = check("attendee booking", await request("POST", "/bookings", { event_id: event.id, tickets_booked: 2 }, attendee.token), 201, "Tickets booked successfully");
  bookingFields(booked);
  assert.equal(booked.total_price, "25.00");
  assert.equal(booked.attendee_id, attendee.id);
  const organizerBooked = check("organizer booking", await request("POST", "/bookings", { event_id: otherEvent.id, tickets_booked: 1 }, organizer.token), 201, "Tickets booked successfully");
  bookingFields(organizerBooked);
  assert.equal(organizerBooked.total_price, "3.25");
  const dateChangeBooking = check("booking before date change", await request("POST", "/bookings", { event_id: dateChangeEvent.id, tickets_booked: 1 }, attendee.token), 201, "Tickets booked successfully");
  check("move event into past", await request("PATCH", `/events/${dateChangeEvent.id}`, { date: past() }, organizer.token), 200, "Event updated successfully");
  check("cancel after event date", await request("PATCH", `/bookings/${dateChangeBooking.id}/cancel`, undefined, attendee.token), 400);
  let latest = check("inventory after booking", await request("GET", `/events/${event.id}`), 200, "Event retrieved successfully");
  assert.equal(latest.available_seats, 2);
  check("confirmed booking blocks delete", await request("DELETE", `/events/${event.id}`, undefined, organizer.token), 400);
  check("capacity below sold", await request("PATCH", `/events/${event.id}`, { total_seats: 1 }, organizer.token), 400);
  const updated = check("owner event update", await request("PATCH", `/events/${event.id}`, { total_seats: 5, price: 20 }, organizer.token), 200, "Event updated successfully");
  eventFields(updated);
  assert.equal(updated.available_seats, 3);
  assert.equal(updated.price, "20.00");
  assert.ok(Date.parse(updated.updated_at) >= Date.parse(event.updated_at));

  const history = check("attendee booking history", await request("GET", "/bookings", undefined, attendee.token), 200, "Bookings retrieved successfully");
  const historyItem = history.find((b) => b.id === booked.id);
  exactKeys(historyItem, ["id", "event", "tickets_booked", "total_price", "status", "created_at"], "history fields");
  exactKeys(historyItem.event, ["id", "title", "date", "location"], "history event fields");
  assert.equal(historyItem.total_price, "25.00");
  const otherHistory = check("other user booking history", await request("GET", "/bookings", undefined, otherAttendee.token), 200, "Bookings retrieved successfully");
  assert.deepEqual(otherHistory, []);
  check("cancel other user forbidden", await request("PATCH", `/bookings/${booked.id}/cancel`, undefined, otherAttendee.token), 403);
  check("missing booking", await request("PATCH", "/bookings/2147483647/cancel", undefined, attendee.token), 404);
  check("invalid booking ID", await request("PATCH", "/bookings/nope/cancel", undefined, attendee.token), 400);

  const cancellation = check("cancel own booking", await request("PATCH", `/bookings/${booked.id}/cancel`, undefined, attendee.token), 200, "Booking cancelled successfully");
  bookingFields(cancellation);
  assert.equal(cancellation.status, "cancelled");
  assert.equal(cancellation.total_price, "25.00");
  check("cancel twice", await request("PATCH", `/bookings/${booked.id}/cancel`, undefined, attendee.token), 409);
  latest = check("inventory after cancellation", await request("GET", `/events/${event.id}`), 200, "Event retrieved successfully");
  assert.equal(latest.available_seats, 5);
  const cancelledHistory = check("cancelled booking history", await request("GET", "/bookings", undefined, attendee.token), 200, "Bookings retrieved successfully");
  assert.equal(cancelledHistory.find((b) => b.id === booked.id).status, "cancelled");
  assert.equal(check("delete with cancelled bookings", await request("DELETE", `/events/${event.id}`, undefined, organizer.token), 200, "Event deleted successfully"), null);
  assert.equal(check("owner delete event", await request("DELETE", `/events/${pastEvent.id}`, undefined, organizer.token), 200, "Event deleted successfully"), null);

  const raceEvent = await makeEvent(organizer, "One Seat", { total_seats: 1 });
  const bookingRace = await Promise.all([
    request("POST", "/bookings", { event_id: raceEvent.id, tickets_booked: 1 }, attendee.token),
    request("POST", "/bookings", { event_id: raceEvent.id, tickets_booked: 1 }, otherAttendee.token),
  ]);
  assert.deepEqual(bookingRace.map((r) => r.status).sort(), [201, 400]);
  results.set("concurrent booking", "PASS");
  const winner = bookingRace.find((r) => r.status === 201).json.data;
  const winnerToken = winner.attendee_id === attendee.id ? attendee.token : otherAttendee.token;
  const cancelRace = await Promise.all([
    request("PATCH", `/bookings/${winner.id}/cancel`, undefined, winnerToken),
    request("PATCH", `/bookings/${winner.id}/cancel`, undefined, winnerToken),
  ]);
  assert.deepEqual(cancelRace.map((r) => r.status).sort(), [200, 409]);
  results.set("concurrent cancellation", "PASS");
  latest = check("race inventory", await request("GET", `/events/${raceEvent.id}`), 200, "Event retrieved successfully");
  assert.equal(latest.available_seats, 1);

  console.log(`PASS ${results.size} checks`);
  for (const [name, result] of results) console.log(`${result} ${name}`);
} catch (error) {
  console.error(`FAIL ${error.message}`);
  process.exitCode = 1;
} finally {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    if (events.length) {
      await client.query("DELETE FROM bookings WHERE event_id = ANY($1::int[])", [events]);
      await client.query("DELETE FROM events WHERE id = ANY($1::int[])", [events]);
    }
    if (users.length) {
      await client.query("DELETE FROM bookings WHERE attendee_id = ANY($1::int[])", [users]);
      await client.query("DELETE FROM users WHERE id = ANY($1::int[])", [users]);
    }
    await client.query("COMMIT");
    console.log("Test records cleaned up");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(`Cleanup failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}
