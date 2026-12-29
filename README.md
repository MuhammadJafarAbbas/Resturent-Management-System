# Visakh Restaurant Management System

Phase 2: backend foundation, login, users, staff, roles and settings. The website and dashboard screens come in Phase 4 and 5.

## 1. Requirements (Windows 11)
- Node.js 20.19 or newer (LTS): https://nodejs.org
- MongoDB as a **replica set** (transactions need it). Use either option below.

**Option A, MongoDB Atlas (easiest):** create a free cluster, add a database user, allow your IP address, and copy the connection string. Put `visakh` as the database name before the `?`.

**Option B, local:** install MongoDB Community Server (as a service) and `mongosh`. Open `C:\Program Files\MongoDB\Server\<version>\bin\mongod.cfg` as administrator and add:

    replication:
      replSetName: rs0

Then in an **administrator** PowerShell:

    Restart-Service MongoDB
    mongosh --eval "rs.initiate()"

## 2. Install and configure

    cd visakh\server
    npm install
    Copy-Item .env.example .env
    node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
    notepad .env

Paste the printed value after `JWT_ACCESS_SECRET=`. With Atlas, replace `MONGO_URI`.
If PowerShell blocks npm, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

## 3. Run

    npm run seed
    npm run create-admin
    npm run dev

API: http://localhost:5000/api/v1/health

## 4. Test
Automated (**erases the test database** each run, so never point it at real data):

    npm test

With Atlas, first add `TEST_MONGO_URI=` to `.env`, using the database name `visakh_test`.

By hand, in a second PowerShell window:

    $api = "http://localhost:5000/api/v1"
    $body = @{ email = "you@example.com"; password = "your-password" } | ConvertTo-Json
    $login = Invoke-RestMethod "$api/auth/login" -Method Post -ContentType "application/json" -Body $body
    $h = @{ Authorization = "Bearer $($login.data.accessToken)" }
    Invoke-RestMethod "$api/roles" -Headers $h

In Postman, send the same requests and use the access token as a Bearer Token. It lasts 15 minutes.

## 5. Endpoints (prefix /api/v1)
| Method and path | Access | Purpose |
| --- | --- | --- |
| POST /auth/register | Public | Customer sign-up |
| POST /auth/login, /auth/refresh, /auth/logout | Public / cookie | Sessions |
| POST /auth/forgot-password, /auth/reset-password | Public | Password reset |
| GET, PATCH /users/me; PATCH /users/me/password | Logged in | Profile |
| GET, POST /staff; GET, PATCH, DELETE /staff/:id | staff.manage | Staff records |
| PATCH /staff/:id/status | staff.manage | Activate or deactivate |
| GET /roles | staff.manage | List roles |
| PATCH /roles/:id | roles.manage | Change permissions |
| GET /settings; PUT /settings | Public; settings.write | Restaurant settings |

Staff body: `name, email, password, role, phone, designation, salary, joinDate`. Money is in **paisa** (Rs 500 = 50000). Tax starts at 0%; set your own rate.

## 6. What each part does
- `server.js` connects to the database and starts; `app.js` sets up security.
- `routes/` maps URLs to permissions and validation.
- `controllers/` handle requests; `services/` hold the rules.
- `models/index.js` defines the collections used so far.
- `config/permissions.js` lists default roles.
- `seeds/` creates roles, settings and the first Super Admin.
