# HTTP API contract

All bodies JSON. Types from `src/lib/domain/task.ts`. Errors: `{ "message": string }` with 400/404.

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/tasks?from=YYYY-MM-DD&to=YYYY-MM-DD` | – | `Task[]` (inclusive range, ordered by day, startMin) |
| POST | `/api/tasks` | `NewTaskInput` | `Task` (201) |
| PATCH | `/api/tasks/:id` | `TaskPatch` | `MutationResult` |
| DELETE | `/api/tasks/:id` | – | `{ ok: true }` |
| POST | `/api/tasks/:id/log` | `LogTaskInput` | `MutationResult` |
| GET | `/api/tasks/:id/history` | – | `TaskHistory` |

## Rules

- Validation: title non-empty, `0 <= startMin < endMin <= 1440`, color in `CATEGORY_COLORS`, day `YYYY-MM-DD`.
- **Time edit cascade** (PATCH with startMin/endMin): `delta = newEnd - oldEnd`. Every other task on the
  same day with `startMin >= oldEnd` shifts by `delta` (both start and end), clamped so end <= 1440.
  Write one `time_changes` row for the edited task (`reason='edit'`) and one per bumped task
  (`reason='cascade'`, `sourceTaskId` = edited id). All in one transaction.
- **Log** (POST log): applies `changes` (+ `pushToNextDay` = day + 1), sets `loggedAt`, writes one
  `task_logs` row with field-level before/after diff. Log never touches times and never writes `time_changes`.
- Time changes and logs live in separate tables: `task_logs`, `time_changes`.
