# Security Specification - MX SPORTS eSports

## Data Invariants
1. A registration cannot exist without a reference to a valid tournament.
2. Only users with the 'admin' role can create or modify tournaments and matches.
3. A player can only register for a tournament that is in 'open' status.
4. Players can only see their own private profile information (email), but anyone can see public stats.
5. Match scores can only be updated by admins.

## The Dirty Dozen Payloads
1. **Identity Spoofing**: Player A tries to create a tournament (Admin action).
2. **Identity Spoofing**: Player A tries to register on behalf of Player B (incorrect captainUid).
3. **Identity Spoofing**: Anonymous user tries to read private user profile.
4. **State Shortcutting**: Player tries to register for a 'completed' tournament.
5. **State Shortcutting**: Player tries to update a match status to 'finished' with fake results.
6. **Resource Poisoning**: Using a 10KB string as a `tournamentId`.
7. **Resource Poisoning**: Adding 1000 members to a registration (exceeding limit).
8. **PII Leak**: Authenticated user tries to list all user emails.
9. **Relational Break**: Creating a registration for a non-existent tournament.
10. **Shadow Update**: Adding a field `isVerified: true` to a tournament update.
11. **Timestamp Spoofing**: Manually setting `createdAt` to a past date in a registration.
12. **Privilege Escalation**: User tries to update their own `role` to 'admin'.

## Test Runner (Logic Overview)
The `DRAFT_firestore.rules` will be evaluated against these scenarios. Tests will verify PERMISSION_DENIED for all malicious attempts.
