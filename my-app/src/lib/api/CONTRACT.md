# HTTP API contract

All bodies JSON. Types from `src/lib/domain/task.ts`. Errors: `{ "message": string }` with 400/404.

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/tasks?from=YYYY-MM-DD&to=YYYY-MM-DD` | – | `Task[]` (inclusive range, ordered by day, startMin) |
| POST | `/api/tasks` | `NewTaskInput` | `Task` (201) |
| PATCH | `/api/tasks/:id` | `UpdateTaskInput` (`TaskPatch` + optional `schedule`) | `MutationResult` |
| DELETE | `/api/tasks/:id` | – | `{ ok: true }` |
| POST | `/api/tasks/:id/log` | `LogTaskInput` | `MutationResult` |
| DELETE | `/api/tasks/:id/log` | – | `MutationResult` (unlog) |
| GET | `/api/tasks/:id/history` | – | `TaskHistory` |

## Rules

- Validation: title non-empty, `0 <= startMin < endMin <= 1440`, color in `CATEGORY_COLORS`, day `YYYY-MM-DD`.
- **Time edit cascade** (PATCH with startMin/endMin), planned by `planSchedule` in `src/lib/domain/schedule.ts`
  (shared with the client preview): `delta = newEnd - oldEnd`. With `schedule.shiftLater` (default `true`),
  every other task on the same day with `startMin >= oldEnd` shifts by `delta`, clamped to the day.
  The edited task may overlap anything (the user put it there). A shifted task that lands on a task that
  did not shift is a collision, handled by `schedule.overlap`: `'keep'` (default) leaves it overlapping;
  `'place-after'` moves it to start right after what it hits, keeping its length (later shifted tasks
  are pushed along). The UI previews collisions and asks before choosing. Write one `time_changes` row
  for the edited task (`reason='edit'`) and one per moved task (`reason='cascade'`, `sourceTaskId` =
  edited id). All in one transaction. Invalid `schedule` values are a 400.
- **Log** (POST log): applies `changes` (+ `pushToNextDay` = day + 1), sets `loggedAt`, writes one
  `task_logs` row with field-level before/after diff. Log never touches times and never writes `time_changes`.
- **Unlog** (DELETE log): clears `loggedAt` and writes a `task_logs` row with `action='unlog'` (logs have
  `action='log'`). Content changes made while logging are kept. 400 if the task is not logged.
- Time changes and logs live in separate tables: `task_logs`, `time_changes`.
