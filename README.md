# City Care Hospital – Bangladesh-style Website + Admin Portal

## Design and demo data
- Sky-blue and red colour theme across the public website and admin portal.
- Bangladesh-style sample doctor names and Saturday–Thursday sample schedules.
- Bangladesh locale (`bn-BD`), Dhaka time zone (`Asia/Dhaka`) and BDT currency setting.
- Doctor profiles and schedules are fictional demo entries, not real clinicians. Replace them with verified hospital information before publishing.

## What to do next
1. Download and extract this ZIP.
2. Open your GitHub repository `city-care` → **Add file → Upload files**. Upload/replace `index.html`, `portal.html`, `config.js`, `schema.sql`, and `README.md` in the same folder as your current `index.html`. Commit changes.
3. In Supabase → **Project Settings → API**, copy the `anon` / publishable public key. Put it in `config.js` as `supabaseAnonKey`. Keep the existing project URL. Never use a `service_role` or secret key in browser code.
4. In Supabase **SQL Editor**, run all of `schema.sql`.
5. In Supabase **Authentication → Users**, create your admin user. Copy its UUID and run the SQL below after replacing `USER_UUID`.
6. In GitHub **Settings → Pages**, choose your main branch and repository root (or the folder where these files live), then save.

Admin profile SQL:
```sql
insert into public.profiles(id,full_name,role)
values ('USER_UUID','City Care Administrator','admin')
on conflict(id) do update set role='admin';
```

Public website: `https://YOUR-USERNAME.github.io/city-care/`
Admin portal: `https://YOUR-USERNAME.github.io/city-care/portal.html`

## Before launch
- Demo doctors, schedules, services and contact details are placeholders. Replace with verified hospital details.
- Enter the real hospital address, Bangladesh mobile number (+880...), email, WhatsApp number and opening hours. Do not use invented contact information.
- Appointment form opens WhatsApp; it does not store or confirm appointments in the database.
- This is a starter project, not a certified hospital information system. Review database permissions, privacy, security, backups and workflows before storing real patient information.
