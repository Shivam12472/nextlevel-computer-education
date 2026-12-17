# NEXT LEVEL COMPUTER EDUCATION — Complete Website Package

**Brand:** NEXT LEVEL COMPUTER EDUCATION (`Learn. Create. Grow.`)  
**Location:** Shivrampur, Chitrakoot, Uttar Pradesh, India  
**Typing Portal:** https://nextleveleducation.netlify.app/

## Features Included
- **Acode-Friendly Static Structure**: Pure HTML5, CSS3, and Vanilla JavaScript (`no Node.js / npm / Vite build step required`).
- **Official Logo Emblem**: Integrated in `assets/images/logo.svg` across navigation, footer, certificate, admit card, and ID card.
- **18 Initial Courses + Full Admin CRUD**: Add, edit, or delete courses live from the Admin Dashboard.
- **Editable Website Settings & Social Media Manager**: Edit brand text, hero content, contact details, MSME & ISO certification badges, and dynamically add/enable/remove social media links.
- **Certificate, Admit Card & ID Card Generators**: Clean A4 / print-ready layouts (`css/print.css`) with MSME & ISO badges and QR verification codes.
- **Typing Practice Integration**: Dedicated Typing Practice tab + direct link to `https://nextleveleducation.netlify.app/` (opens in a new tab).
- **Supabase (optional)**: run `database/setup.sql`; see steps below.

## Preview in Acode on Android
1. Extract the ZIP folder to your Android device storage.
2. Open the folder in **Acode**.
3. Tap the **Preview / Play** button in Acode to launch the local preview server.

## Deploy to Render or Netlify
- **Netlify**: Drag and drop the folder (or connect GitHub) with **Publish directory** set to `.` (root).
- **Render (Static Site)**: Create a **Static Site** with **Publish directory** set to `.` (no build command needed).

## Connect Supabase (real login and online data)
1. Create a Supabase project. In SQL Editor run `database/setup.sql`.
2. Authentication settings: turn OFF "Allow new users to sign up".
3. Authentication > Users: add your admin user, then run the last commented line of `setup.sql` with your email.
4. Put Project URL and anon key in `js/config.js`. Never use the service_role key.
5. For each student: add a user in Supabase, and save the same email on the student in Admin > Students.
6. Deploy, sign in as admin, save Website Settings once. This publishes your content online.

## Netlify Forms
In the Netlify dashboard enable form detection (Forms), then redeploy.
