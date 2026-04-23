# Auth Implementation — TranscreveAI

## Done
- [x] better-auth 1.4.22 installed
- [x] auth.ts created (email, phone, 2FA, social providers)
- [x] auth-schema generated + migrated
- [x] schema.ts updated to re-export auth-schema
- [x] middleware/authentication.ts
- [x] API index.ts updated with auth handler + protected routes
- [x] src/web/lib/auth.ts (authClient)
- [x] hooks/useAuth.ts (useRequireAuth, useRedirectIfAuthed)
- [x] pages/sign-in.tsx (email, phone OTP, social, forgot pw, 2FA)
- [x] pages/sign-up.tsx (email, phone OTP, verify email)

## TODO
- [ ] pages/reset-password.tsx
- [ ] pages/configuracoes.tsx — update with auth settings: change pw, linked methods, 2FA toggle
- [ ] app.tsx — add new routes + protect existing ones
- [ ] Layout.tsx — add user avatar + logout button
- [ ] update index/historico/transcricao pages to use useRequireAuth
- [ ] build + test
- [ ] deliver
