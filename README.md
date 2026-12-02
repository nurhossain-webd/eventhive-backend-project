# EventHive — Event & Ticket Booking API

EventHive is a modular RESTful backend application for managing events,
ticket reservations, and seat availability with secure authentication
and role-based authorization.

## Video Explanation

The following video explains two fundamental backend development concepts:

1. JWT Authentication Flow
2. Centralized Error Handling in Express

[Watch the Video Explanation — Google Drive](https://drive.google.com/drive/folders/1jjPI5QjK1D_gySNOsnNpgEYOiBTVgiMY?usp=sharing)

## Technologies Used

![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=flat&logo=express&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat&logo=postgresql&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=flat&logo=jsonwebtokens&logoColor=white)

- Node.js & Express.js 5
- TypeScript (Strict Mode)
- PostgreSQL & Neon
- Native PostgreSQL Driver (pg)
- JSON Web Token (JWT)
- bcrypt
- Zod 4

## Key Features

- Secure user registration and login
- JWT-based authentication
- Role-based access control
- Event creation, management and search
- Ticket booking and cancellation
- Automatic seat inventory management
- Transaction-based booking operations
- Protection against concurrent overbooking
- Request validation using Zod
- Centralized error handling
- Modular and layered architecture

## User Roles

| Role      | Permissions                                                     |
| --------- | --------------------------------------------------------------- |
| Attendee  | Browse events, book tickets, view and cancel own bookings       |
| Organizer | Manage own events and book tickets for other organizers' events |

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/nurhossain-webd/eventhive-backend-project.git
cd eventhive-backend-project
```

### 2. Install Dependencies

```bash
npm ci
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` in the project root and replace
its placeholder values.

```bash
cp .env.example .env
```

```env
PORT=3000
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secure_secret
JWT_EXPIRES_IN=7d
```

The application loads a local `.env` file when present.
Deployment-provided environment variables remain supported.

### 4. Start the Development Server

```bash
npm run dev
```

The application automatically initializes the required database tables
if they do not already exist.

The server is available at:

http://localhost:3000

### 5. Production Build

```bash
npm run build
npm start
```

## Available Scripts

| Command         | Description                          |
| --------------- | ------------------------------------ |
| `npm run dev`   | Start the development server         |
| `npm run build` | Compile TypeScript into JavaScript   |
| `npm start`     | Start the compiled application       |
| `npm test`      | Run the integration testing workflow |

The integration testing workflow requires a running server and database.
It creates and cleans up uniquely identified test records.

## API Endpoints

Base URL:

```
http://localhost:3000/api/v1
```

### Authentication

| Method | Endpoint       | Access |
| ------ | -------------- | ------ |
| POST   | `/auth/signup` | Public |
| POST   | `/auth/login`  | Public |

### Events

| Method | Endpoint      | Access      |
| ------ | ------------- | ----------- |
| POST   | `/events`     | Organizer   |
| GET    | `/events`     | Public      |
| GET    | `/events/:id` | Public      |
| PATCH  | `/events/:id` | Event Owner |
| DELETE | `/events/:id` | Event Owner |

Search events using:

```http
GET /api/v1/events?search=technology
```

### Bookings

| Method | Endpoint               | Access             |
| ------ | ---------------------- | ------------------ |
| POST   | `/bookings`            | Authenticated User |
| GET    | `/bookings`            | Authenticated User |
| PATCH  | `/bookings/:id/cancel` | Booking Owner      |

## Authentication

Protected endpoints require a valid JWT obtained from the login endpoint.

Both authorization header formats are supported:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

```http
Authorization: YOUR_JWT_TOKEN
```

The JWT payload contains the authenticated user's ID and role.

## Example API Requests

### Register a User

POST `/api/v1/auth/signup`

```json
{
  "name": "John Smith",
  "email": "john@example.com",
  "password": "securePassword123",
  "role": "attendee"
}
```

### Login

POST `/api/v1/auth/login`

```json
{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

### Create an Event

POST `/api/v1/events`

Requires an organizer's JWT.

```json
{
  "title": "TypeScript Workshop",
  "description": "A practical backend development workshop.",
  "category": "tech",
  "date": "2027-12-10T10:00:00.000Z",
  "location": "Cologne",
  "total_seats": 50,
  "price": 25.0
}
```

### Book Tickets

POST `/api/v1/bookings`

Requires a valid JWT.

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

## API Response Format

### Successful Response

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

The `data` field contains an object, an array, or null,
depending on the endpoint.

### Error Response

```json
{
  "success": false,
  "message": "Error description"
}
```

### Validation Error

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email address"
    }
  ]
}
```

## Database Design

The application uses three relational PostgreSQL tables.

| Table      | Description                                     |
| ---------- | ----------------------------------------------- |
| `users`    | User accounts, hashed passwords and roles       |
| `events`   | Event information, prices and seat availability |
| `bookings` | Ticket reservations and booking status          |

### Relationships

- One user can organize multiple events.
- One user can make multiple bookings.
- One event can have multiple bookings.

Database integrity is maintained using primary keys, foreign keys,
unique constraints and check constraints.

## Business Rules

- Organizers cannot book their own events.
- Tickets cannot be booked for past events.
- Bookings cannot exceed available seats.
- Ticket prices are calculated automatically.
- Cancelling a booking restores the reserved seats.
- Bookings cannot be cancelled after an event starts.
- Already cancelled bookings cannot be cancelled again.
- Events with confirmed bookings cannot be deleted.
- Event capacity cannot be reduced below confirmed ticket sales.
- Existing booking prices remain unchanged when event prices change.

## Project Structure

```
eventhive-backend-project/
├── src/
│   ├── config/
│   ├── database/
│   │   └── schema/
│   ├── middleware/
│   ├── modules/
│   │   ├── auth/
│   │   ├── events/
│   │   └── bookings/
│   ├── types/
│   ├── utils/
│   ├── app.ts
│   └── server.ts
├── scripts/
│   └── integration-test.mjs
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

## Architecture

EventHive follows a feature-based layered architecture:

```
Client Request
      ↓
Route
      ↓
Middleware & Validation
      ↓
Controller
      ↓
Service
      ↓
Repository
      ↓
PostgreSQL
```

Each layer has a dedicated responsibility, improving maintainability,
reusability and scalability.

## Security and Data Integrity

- Password hashing using bcrypt
- JWT authentication and authorization
- Parameterized SQL queries
- Runtime request validation
- Environment-based secret management
- PostgreSQL transactions and row-level locking
- Centralized error handling
