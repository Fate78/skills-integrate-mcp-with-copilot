# Mergington High School Activities API

A super simple FastAPI application that allows students to view and sign up for extracurricular activities.

## Features

- View all available extracurricular activities
- Teacher login to sign up or unregister students

## Getting Started

1. Install the dependencies:

   ```
   pip install fastapi uvicorn
   ```

2. Configure teacher accounts in `teachers.json` (this local file is git-ignored).
   Start with `teachers.example.json` and generate a password hash from this
   directory:

   ```sh
   cp teachers.example.json teachers.json
   python - <<'PY'
   import getpass
   import json
   from pathlib import Path
   from app import hash_password

   username = input("Teacher username: ")
   password_hash = hash_password(getpass.getpass("Teacher password: "))
   Path("teachers.json").write_text(
       json.dumps({"teachers": [{"username": username, "password_hash": password_hash}]}, indent=2),
       encoding="utf-8",
   )
   PY
   ```

   Add further teacher entries to the `teachers` array as needed. Passwords
   are stored as salted PBKDF2 hashes, not plaintext. Keep `SESSION_SECRET`
   stable across production restarts so active sessions remain valid.

3. Run the application from this directory:

   ```
   uvicorn app:app --reload
   ```

   Set `SESSION_SECRET` to a long, random value before running in production.
   For HTTPS deployments, also set `COOKIE_SECURE=true`.

4. Open your browser and go to:
   - API documentation: http://localhost:8000/docs
   - Alternative documentation: http://localhost:8000/redoc
   - Activities website: http://localhost:8000/

## API Endpoints

| Method | Endpoint                                                          | Description                                                         |
| ------ | ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| GET    | `/activities`                                                     | Get all activities with their details and current participant count |
| GET    | `/auth/status`                                                     | Check whether the current browser is logged in as a teacher         |
| POST   | `/auth/login`                                                      | Sign in with a teacher username and password                         |
| POST   | `/auth/logout`                                                     | Sign out the current teacher                                        |
| POST   | `/activities/{activity_name}/signup?email=student@mergington.edu` | (Teacher only) Sign up a student                                    |
| DELETE | `/activities/{activity_name}/unregister?email=student@mergington.edu` | (Teacher only) Unregister a student                             |

## Data Model

The application uses a simple data model with meaningful identifiers:

1. **Activities** - Uses activity name as identifier:

   - Description
   - Schedule
   - Maximum number of participants allowed
   - List of student emails who are signed up

2. **Students** - Uses email as identifier:
   - Name
   - Grade level

All data is stored in memory, which means data will be reset when the server restarts.
