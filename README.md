# Anil Japrel — Portfolio

Responsive personal portfolio with an admin sign-in, editable introduction/about text, and administrator-only profile-photo upload.

## Admin setup (one-time)

This project uses Supabase for authentication, content storage, and profile-photo storage. The GitHub Pages site is static, so admin credentials must be configured in your own Supabase project.

1. Create a Supabase project at https://supabase.com/.
2. In **Project Settings → API**, copy the **Project URL** and **anon/public key**.
3. Open `config.js` and replace the two placeholders:
   - `YOUR_SUPABASE_PROJECT_URL`
   - `YOUR_SUPABASE_ANON_KEY`
   The anon/public key is intended for browser use. Never put a `service_role` key in this file or in GitHub.
4. In Supabase **Authentication → Users**, create your admin user with your own email and a strong password.
5. Open **SQL Editor**, run the complete contents of `supabase/schema.sql`.
6. In **Authentication → Users**, copy the UUID of the admin user you created. In SQL Editor run:
   ```sql
   insert into public.admin_users (user_id)
   values ('PASTE-YOUR-AUTH-USER-UUID-HERE');
   ```
7. Commit the updated `config.js` to the repository and wait for GitHub Pages deployment to finish.

## Using the admin panel

- Open the portfolio and choose **Admin Login**.
- Sign in using the Supabase admin email/password created above.
- Edit the hero introduction and About text.
- Choose a JPG, PNG, or WebP profile photo (maximum 5 MB), then select **Save changes**.
- The text and photo are published to the live portfolio after saving.

Only users whose Supabase user ID is registered in `public.admin_users` can edit content or upload photos. Public visitors can read the published content and view the profile photo.

## Publish

GitHub Pages is deployed through `.github/workflows/deploy.yml`. In repository **Settings → Pages**, set the source to **GitHub Actions**.

Live URL: https://aniljaprel.github.io/Anil-Portfolio/
