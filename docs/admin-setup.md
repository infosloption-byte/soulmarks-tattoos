# Soulmarks admin foundation

The admin runs in the existing Next.js application and uses the same Vercel production deployment. It supports owner sign-in, app-based two-step verification, sign-out, and a private list of the existing public projects.

## Connect the production Supabase project

1. In the production Supabase project, apply [the owner migration](../supabase/migrations/20261220121209_soulmarks_owners.sql) once. It creates an owner allowlist whose only browser-accessible operation is reading the signed-in user’s own membership.
2. Disable public signup in Supabase Auth and keep authenticator-app enrollment and verification enabled. Create the owner in **Authentication → Users**. Set a strong, private password in Supabase. Take the owner's user UUID from that account.
3. Add the UUID through the Supabase SQL editor. Set the UUID in this statement to the account created in the previous step.

   ```sql
   insert into public.soulmarks_owners (user_id)
   values ('00000000-0000-0000-0000-000000000000')
   on conflict do nothing;
   ```

4. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in the existing Vercel project under **Production** and redeploy. Use the Supabase publishable key. The admin app does not use a service-role or secret key.
5. Open `/admin/`, sign in, scan the authenticator QR code and enter the generated code. Verify that signing out returns to the sign-in screen and that a repeat sign-in asks for an authenticator code.

Vercel Preview builds return 404 for the admin routes, even if Supabase settings are present. Production admin routes return 404 until both production settings are configured. To verify this state alongside the public routes, run the release smoke suite with `EXPECT_ADMIN_DISABLED=1`. Use `EXPECT_PREVIEW=1` as well for a Vercel preview.

## Access checks

Confirm that anonymous sessions reach the sign-in page, an authenticated account outside the allowlist cannot open the admin area, and an owner session at AAL1 must verify an authenticator code before viewing the dashboard. Check that the published portfolio remains public and that the root admin route and sign-in page return private, no-store responses.

To revoke someone’s admin access, remove their row from `public.soulmarks_owners`. The application checks membership on each protected request.

## Manage the portfolio

Open **Manage portfolio projects** after verifying your authenticator code. Create a draft or open an existing project for editing. Existing projects retain their public URLs when edited.

- Set the title, description, style, and studio-work or concept classification.
- Upload JPG, PNG or WebP images up to 12 MB and MP4 or WebM videos up to 50 MB. Files upload directly to a private Supabase Storage bucket.
- Add alt text for photos, captions as needed, a cover image and gallery order. A project can hold up to 24 media items.
- Use **Save draft** to keep edits private. Use **Publish** to update Works, the project page, the sitemap, and the portfolio data feeds. The admin can republish an archived project using the retained draft.
- **Archive project** removes the public listing, project page and media access for new requests. Previously issued signed media URLs expire within two minutes.
