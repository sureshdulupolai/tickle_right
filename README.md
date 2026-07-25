# Centre Lead Tracker

A lightweight internal application to record enquiries, schedule follow-ups, and track conversions for Tickle Right learning centres.

## Technologies Used
*   **Frontend**: React.js, TailwindCSS
*   **Backend**: Django REST Framework (Python)
*   **Database**: MySQL

## Setup Instructions

### 1. Database Setup (MySQL)
Ensure MySQL is running. Create a database named `lead_tracker` (or modify `backend/backend/settings.py` DATABASES config to match your local setup).

```sql
CREATE DATABASE lead_tracker;
```

### 2. Backend Setup
Navigate to the `backend` directory.

```bash
cd backend
python -m venv venv
venv\Scripts\activate  # On Windows
pip install -r requirements.txt
python manage.py makemigrations leads
python manage.py migrate
```

**Seeding Data:**
To seed the database with realistic leads, run:
```bash
python manage.py seed_leads
```

**Run Server:**
```bash
python manage.py runserver
```

### 3. Frontend Setup
Navigate to the `frontend` directory.

```bash
cd frontend
npm install
npm run dev
```

The application should now be accessible at `http://localhost:5173` (or the port specified by Vite/React).

---

## Architecture Summary
*   **Frontend**: A React SPA with component-based architecture. Uses `react-router-dom` for routing. State management is handled primarily via React hooks. `chart.js` is used for visual summaries on the dashboard.
*   **Backend**: A Django application providing RESTful APIs. It utilizes Django REST Framework for generic viewsets and routers. Data validation is handled via DRF Serializers.
*   **Data Models**:
    *   `Lead`: Stores parent name, child details, contact info, preferred centre, owner, status, source, and flags (is_archived).
    *   `FollowUp`: Stores a foreign key to Lead, outcome, channel, notes, and the next follow-up date.

## API List
*   `GET /api/leads/`: List leads (supports pagination, filtering by status, centre, is_archived)
*   `POST /api/leads/`: Create a new lead
*   `GET /api/leads/{id}/`: Get specific lead details
*   `PUT /api/leads/{id}/`: Update a lead
*   `DELETE /api/leads/{id}/`: Permanently delete a lead
*   `POST /api/leads/{id}/archive/`: Soft delete (archive) a lead
*   `POST /api/leads/{id}/restore/`: Restore an archived lead
*   `POST /api/leads/{id}/revert-status/`: Revert a 'Converted' lead back to 'Contacted'
*   `GET /api/leads/export/`: Export filtered leads as CSV
*   `GET /api/dashboard/`: Get metrics and chart data
*   `POST /api/followups/`: Add a follow-up to a lead

## Known Limitations & Future Improvements
*   **Authentication**: Currently, there is no user authentication/authorization system (e.g., JWT, session auth). Any user can perform any action.
*   **Pagination**: The dashboard chart currently loads stats for all active leads. For very large datasets, this could be optimized or paginated on the backend.
*   **Validation**: Frontend validation relies on HTML5 native attributes. Could be improved with a library like Formik + Yup.

---

## Decision Log

| Issue Noticed | Assumption Made | Alternative Considered | Reason for Decision |
| :--- | :--- | :--- | :--- |
| **Handling Duplicate Phone Numbers** | The prompt requires preventing active leads with the same phone number and handling formats like `+91`, spaces, etc. I assumed that non-digit characters are irrelevant to the actual number. | Use an external library like `phonenumbers` to validate and parse phone numbers universally. | To keep the MVP lightweight and avoid external dependencies, I wrote a custom `get_canonical_phone` function in `serializers.py` that strips all non-digit characters and strictly compares the last 10 digits. |
| **Dashboard Chart Selection** | The spec asks for "one useful chart or visual summary. State why you selected it." | A line chart showing leads acquired over time. | I chose a **Bar Chart showing Leads by Status**. This gives sales owners immediate visibility into their funnel—they can quickly see how many leads are stuck in "New" vs. how many are "Demo Scheduled", helping them prioritize their day. |
| **Timezone Management (CSV vs UI)** | The UI needs Asia/Kolkata, but CSV export requires strict UTC ISO 8601 formatting. | Store dates in MySQL directly as Asia/Kolkata strings. | Storing localized strings makes querying impossible. I decided to store everything in UTC in MySQL (`USE_TZ=True`). The backend serves UTC. The frontend converts to `Asia/Kolkata` using `Intl.DateTimeFormat` for UI display. The backend explicitly forces `astimezone(datetime.timezone.utc).isoformat()` for the CSV export to meet the strict requirement. |

## Candidate-Specific Rule Implementation

**Rule Selected**: Last digit 0-2 (Add soft delete with restore for archived leads).
**Implementation**:
*   **Model**: Added an `is_archived` boolean field to the `Lead` model defaulting to `False`.
*   **API**: Added `/archive/` and `/restore/` custom actions on the `LeadViewSet`.
*   **Filtering**: By default, `LeadViewSet` filters out `is_archived=True` for list views, but allows retrieving specific archived leads by ID so the UI can still display them and offer the "Restore" button.
*   **UI**: The Lead List has a filter toggle to show Active vs. Archived leads. The Lead Detail page shows an "Archive" button for active leads and a "Restore" button for archived leads. An "Archived" badge is also displayed next to the lead name.
