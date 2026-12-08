# TAM Real Estate – Backend

Express.js API with a MySQL database. It serves property data to the React frontend.

---

## 1. What you need installed (one time)

| Tool | Why | Download |
|---|---|---|
| Node.js (LTS, version 18.11 or newer) | Runs the server | https://nodejs.org |
| MySQL Community Server 8.x | The database | https://dev.mysql.com/downloads/mysql/ |
| MySQL Workbench (optional) | A visual tool to run SQL | https://dev.mysql.com/downloads/workbench/ |
| VS Code (optional) | Editor | https://code.visualstudio.com |

**During MySQL setup:** choose "Developer Default" and set a **root password**. Write it down.
Keep the port at 3306.

Check Node is installed. Open PowerShell and run:

```powershell
node -v
npm -v
```

---

## 2. Project folder layout

Keep the backend and frontend side by side, inside one main folder:

```
TAM/
  frontend/      ← your React project (Real_Estate / TAM-Real-Estate-React)
  backend/       ← this folder
```

---

## 3. Create the database

**Option A – MySQL Workbench (easiest)**

1. Open MySQL Workbench and double-click your local connection (`Local instance MySQL80`).
2. Enter the root password.
3. Click **File → Open SQL Script…** and pick `backend/sql/schema.sql`.
4. Click the lightning bolt icon (**Execute**).
5. In the left panel, press refresh. You should see `tam_real_estate` with 10 tables.

**Option B – command line**

```powershell
cd C:\Users\User\Downloads\TAM\backend
mysql -u root -p < sql\schema.sql
```

(If `mysql` is not recognised, use Option A.)

---

## 4. Configure the backend

In the `backend` folder:

```powershell
copy .env.example .env
```

Open `.env` in VS Code or Notepad and set:

```
DB_PASSWORD=the_root_password_you_set
```

Leave the other values unchanged unless you know you need to.

---

## 5. Install and load the data

```powershell
cd backend
npm install
npm test
npm run seed
```

- `npm install` downloads the libraries (this creates the `node_modules` folder).
- `npm test` checks that the data mapping is correct. It should print `pass 8`.
- `npm run seed` copies the 21 properties from `seed/properties.json` into MySQL.
  You should see `Imported 21 properties`.

---

## 6. Start the server

```powershell
npm run dev
```

You should see:

```
API running at http://localhost:5000
MySQL connected
```

Keep this window open while you work. Stop it with `Ctrl + C`.

**Test it in your browser:**

| Address | What you should see |
|---|---|
| http://localhost:5000/api/health | `{"status":"ok","database":"connected"}` |
| http://localhost:5000/api/properties | JSON list of 21 properties |
| http://localhost:5000/api/properties/101 | One property (the SMR plot) |
| http://localhost:5000/api/properties?listingType=buy | Only buy listings |
| http://localhost:5000/api/properties?featured=true | Only featured listings |

---

## 7. Connect the frontend (next step)

The frontend still reads `properties.json`. Its switch to the API is the next step.
For now, just tell the frontend where the API is:

In the **frontend** folder, create a file named `.env` (same folder as `package.json`):

```
VITE_API_URL=http://localhost:5000/api
```

Restart the frontend (`npm run dev`) after creating it.

---

## 8. API reference

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Checks the server and database |
| GET | `/api/properties` | All public listings. Optional: `listingType`, `type`, `featured=true`, `q` (search name or location) |
| GET | `/api/properties/:id` | One listing by its id |

Responses use the same field names as the old `properties.json`, so the React pages keep working.

Admin endpoints (add, edit, delete, approve) come next, after the login is built.

---

## 9. Folder structure explained

```
backend/
  src/
    app.js               sets up Express, CORS, routes
    config/
      env.js             reads the .env file
      db.js              MySQL connection pool
    routes/              which URL goes to which function
    controllers/         reads the request, sends the response
    services/            SQL queries and data mapping
    middleware/          error handling
  scripts/
    seed.js              loads properties.json into MySQL
    seedRows.js          converts the JSON into table rows
  seed/properties.json   the 21 starter properties
  sql/schema.sql         creates the database tables
  tests/                 automatic checks (npm test)
```

**Layers, in one line each:** route → controller → service → database.
Each layer has one job, which keeps the code easy to change later.

---

## 10. Common problems

| Problem | Fix |
|---|---|
| `npm.ps1 cannot be loaded because running scripts is disabled` | Run once: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` then answer `Y` |
| `MySQL connection failed` | Start the MySQL service: press `Win + R`, type `services.msc`, find **MySQL80**, click **Start** |
| `Access denied for user 'root'` | `DB_PASSWORD` in `.env` is wrong |
| `Unknown database 'tam_real_estate'` | Run `schema.sql` first (step 3) |
| `Table ... doesn't exist` | Run `schema.sql` again, then `npm run seed` |
| `EADDRINUSE: port 5000` | Another program uses port 5000. Change `PORT` in `.env`, or close the other program |
| Changes to `.env` are not picked up | Stop the server (`Ctrl + C`) and run `npm run dev` again |
| Seed fails halfway | Nothing is saved (it runs in one transaction). Fix the problem and run `npm run seed` again |

---

## 11. Good practice (keeps the project "proper")

- **Never commit `.env`.** It holds your password. `.gitignore` already excludes it.
- **Use git from the start:**
  ```powershell
  cd backend
  git init
  git add .
  git commit -m "Initial backend: express, mysql, properties API"
  ```
- **Run `npm test` before each commit.**
- **Keep `schema.sql` as the single source of the database structure.** Any table change goes into that file, so the project can be rebuilt on any computer.
- **Back up the database** from MySQL Workbench (Server → Data Export) before big changes.

---

## 12. Roadmap

1. ✅ Public read API (this version)
2. Switch the frontend public pages (Home, Properties, Property Details) to this API
3. Admin login with JWT tokens
4. Admin add, edit, delete, approve, with image upload
5. Enquiry form saved to the database
6. Remove `properties.json` from the frontend once everything reads from the API
