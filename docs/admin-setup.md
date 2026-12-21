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

## Admin accounts and recovery

Apply the admin security migration before deploying the matching application. Existing owners retain access with mandatory 2FA. The Security page asks owners to verify with their authenticator before they can generate or revoke invitations, change login requirements, or disable accounts. The verification window is 15 minutes.

To add an admin, create an invitation for their email address and share the one-time code and `/admin/accept/` URL with them privately. The code expires in 48 hours. Recipients use an existing Supabase account or confirm their email for a new account. Confirming an email does not grant admin access until the matching invitation is accepted. New admins set up an authenticator at their first sign-in.

In Supabase Auth URL Configuration, set the production Site URL and allow `https://soulmarks-tattoos.vercel.app/admin/auth/callback/**` for the confirmation and recovery links. Keep the confirmation and recovery templates on the Supabase confirmation link flow. Configure custom SMTP for delivery to addresses outside the Supabase project team. Reset and confirmation links should be opened in the browser that requested them.

Making 2FA optional changes the login requirement for that account. It preserves the enrolled authenticator for owner security checks. Disabling an admin revokes their sessions, and the Security activity list records invitation and access changes.
