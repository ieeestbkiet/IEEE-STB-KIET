# IEEE Student Branch Portfolio & Role-Based Admin System

A complete portfolio and management website for the **IEEE Student Branch** operating under the **Department of ECE / Electronics**. The project provides a public showcase for branch activities, events, dignitaries, research papers, social insights, sponsors, and recruitment, along with a role-based admin panel enabling complete autonomous management without requiring developer code changes.


## Directory Structure

```
IEEE-STB-KIET/
├── backend/                  # Node.js + Express REST API (TypeScript)
│   ├── src/
│   │   ├── config/           # MongoDB, Firebase Admin, Cloudinary config
│   │   ├── controllers/      # REST API resource controllers
│   │   ├── middleware/       # Firebase token verification & RBAC permission checks
│   │   ├── models/           # Mongoose schemas (SiteContent, Role, User, Event, etc.)
│   │   ├── routes/           # Express API route endpoints
│   │   ├── scripts/          # seedSuperAdmin.ts (ONLY seeds Super Admin, zero dummy data)
│   │   └── server.ts         # Express server entry point (Port 5000)
│   ├── .env.example
│   └── package.json
├── frontend/                 # Next.js 14 App Router (Public website & Member Dashboard)
│   ├── src/
│   │   ├── app/              # Home, Events, Team, Activities, Research, Social, Recruitment, Dashboard
│   │   ├── components/       # Dynamic Navbar, Footer, DevelopersCorner, EmptyState
│   │   ├── context/          # AuthContext (Firebase client auth & member profile)
│   │   └── lib/              # API fetcher & Firebase client SDK
│   ├── .env.example
│   └── package.json
└── admin/                    # Next.js 14 App Router (Admin & Lead Portals)
    ├── src/
    │   ├── app/              # Dashboard, Custom Role Builder, Sub-Admins, Content, Sections, etc.
    │   ├── components/       # AdminLayout, ImageUploadField, EmptyState
    │   ├── context/          # AuthContext (RBAC permission checks)
    │   └── lib/              # Authenticated API client
    ├── .env.example
    └── package.json
```


## Role-Based Access Control (RBAC) & Sub-Admin Workspaces

| Role | Access Scope |
| :--- | :--- |
| **Super Admin** | Full unrestricted control over website wording, section ordering/visibility, custom role builder, sub-admin accounts, and audit logs. |
| **Membership Lead** | Can toggle recruitment drives Open/Close, review applicant submissions, approve members, and generate membership records. |
| **Social Media Head** | Can upload "What's happening at IEEE" highlight cards with flyer photos, captions, and links to Instagram/LinkedIn. |
| **Research Lead** | Can publish research papers, authors, venues, DOI citations, and paper links. |
| **Secretary & Chairperson** | Can manage upcoming/past events, laboratory activities, student branch directory, and certificate uploads. |
| **Custom Roles** | Super Admin can define arbitrary roles with granular checkboxes (`view`, `create`, `edit`, `delete`, `publish`) per section. |

---

## Security & Verification

1. **Firebase ID Token Verification**: Validated on every protected request with `admin.auth().verifyIdToken()`.
2. **Server-Side Permissions**: Evaluated inside Express middleware before any database mutation occurs.
3. **Audit Ledger**: All administrative actions (`CREATE`, `UPDATE`, `DELETE`, `PUBLISH`, `TOGGLE_DRIVE`) are recorded with timestamps, user details, and change payloads.

