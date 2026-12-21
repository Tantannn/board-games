# 0002: Moves validate their arguments as untrusted input

Status: accepted · Date: 2026-12-21 · Revisit by: 2027-06-21

## Context
boardgame.io runs moves on the server with arguments sent by clients. TypeScript types on
move parameters are not checked at runtime; any client can send any JSON.

## Decision
Every move parameter is typed `unknown` and narrowed with guards (`isBundle`, `isVendorType`)
before use. Invalid input returns `INVALID_MOVE`, never throws.

## Alternatives rejected
- **zod schemas:** cleaner for big payloads; one more dependency for ~5 small shapes.
  Switch when a game's moves grow past a handful of fields.
- **Trust types:** a malformed bundle could throw mid-move or corrupt shared state.

## Consequences
Each new game repeats this pattern; client code keeps typed `XxxMoves` interfaces for
call sites, the server side stays `unknown`.
