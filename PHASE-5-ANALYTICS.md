# Phase 5 — Analytics and productivity intelligence

## Release

- Application version: **3.4.0**
- Storage schema: **6** (unchanged)
- Runtime dependencies: **none added**
- External services / APIs: **none added**

## Scope delivered

Phase 5 implements an evidence-led analytics layer in the existing Study workspace. It uses saved XENLYF records and does not create synthetic activity, a combined mastery score, predicted exam readiness, or a numeric daily target where the user has not configured one.

### 1. Study time and consistency

- Rolling 7-day study view with each day's saved duration, session count, study-active days, average time per active day and comparison with the immediately preceding 7-day period.
- Rolling 28-day time total, saved session count, active-day count, subject distribution and activity distribution.
- Only sessions with a positive finite duration and a valid date contribute to time metrics. Unassigned sessions remain visible. Invalid or empty sessions are excluded from totals.
- The percentage change is unavailable until the preceding period contains valid saved study time; it is not displayed as a fabricated zero baseline.

### 2. Planned versus actual time

- Planned duration is derived from valid timed Planner tasks in the 28-day window.
- Actual time is drawn only from saved sessions linked to those Planner task IDs.
- Timed tasks without at least one linked session are counted separately as unmatched. They are not assigned zero actual minutes, because the absence of a linked record does not prove that no work happened.
- The recorded / planned ratio can exceed 100% when saved linked time exceeds the planned duration. It describes the records; it is not an efficiency score.

### 3. Task execution and workload

- Four rolling seven-day buckets show task completion counts and percentages across a 28-day window. These are rolling buckets, not calendar weeks.
- Archived, intentionally skipped and split parent tasks are excluded. Only an explicit boolean `done: true` is counted as completed.
- Upcoming overlapping active time blocks are surfaced as an actionable warning.
- Active non-review tasks due in the next three days produce a deadline reminder. The recommendation identifies the nearest date but never changes task dates.

### 4. Learning outcomes

- Question practice shows attempted and solved counts, the derived solve rate, and recorded mistake categories over 28 days.
- Recall evidence shows the distribution of Again, Hard, Good and Easy ratings; ratings are not averaged into a mastery score.
- Known-total lecture coverage is shown separately and is explicitly all-time. Chapters configured as Unknown or Flexible are excluded from the planned lecture denominator.
- Practice-test results are grouped by subject over 90 days. Subject averages and first-to-latest percentage-point movement appear only from valid recorded results. Different test difficulty is not normalized, so changes are descriptive rather than proof of improved exam readiness.

### 5. User-defined goals

- Numeric progress is calculated only when both current and target values are present, nonblank, finite numbers and the target is positive.
- Milestone progress is calculated from milestones whose `done` field is the boolean `true`.
- Goals using different units remain separate. No aggregate goal score is calculated.
- Missing values remain unmeasured; blank strings are not coerced into zero progress.

### 6. Explainable next-step recommendations

The Study workspace can surface up to five deterministic recommendations based on:

- overdue Planner work and overdue reviews;
- reviews due today;
- overlapping active Planner time blocks in the next seven days;
- task deadlines in the next three days;
- the existing conservative weak-topic signals from Learning;
- dated practice retries without an already recorded retry child;
- upcoming exams without a recorded practice-test result;
- user-defined goal dates approaching within seven days or already passed, where progress is measurable.

Each recommendation states the evidence and links to the relevant workspace where supported. Ordering is a transparent rule order, not a prediction or optimization engine. Recommendations are capped at five, so lower-ranked suggestions may not appear when higher-priority conditions exist. Nothing is automatically completed, rescheduled, skipped or changed.

## Verification

A dedicated test suite `tests/run-phase5-analytics.mjs` covers:

- exact rolling date windows and previous-period comparison;
- invalid, empty and negative-duration study sessions;
- subject and activity allocation, including unassigned records;
- linked planned-versus-actual calculations and unmatched timed tasks;
- task completion percentages and exclusion of skipped work;
- practice-test validation and subject-specific trends;
- practice, mistake-category, recall and known-total lecture-coverage metrics;
- numeric and milestone goal progress, including blank inputs and strict completion flags;
- overdue work, due reviews, upcoming time overlaps, near-term task deadlines, weak-topic signals and retry de-duplication;
- rendered Study analytics and the stated evidence boundaries.

The full existing automated suite is also run on the release. Source syntax, JSON files, CSS parsing where the parser is available, service-worker cache / app version consistency and ZIP integrity are checked separately.

## Known limitations and remaining validation

- No real-browser visual run or physical desktop / tablet / phone device test is claimed for this release. Chromium did not start successfully in the available environment.
- Screen-reader testing, manual keyboard regression, formal WCAG 2.2 AA contrast assessment, performance profiling, Core Web Vitals measurement and a full security assessment remain open.
- The planned-versus-actual view only compares records explicitly linked by Planner task ID. It does not infer that an unlinked session belongs to a planned task.
- Practice-test percentages are not adjusted for differences in exam difficulty, topic mix or marking schemes.
- Goal analytics depend on the user maintaining their own current values and milestones; the app does not infer progress from unrelated records.
- Recommendations are deterministic heuristics over existing records. They are not machine learning and do not claim to forecast outcomes.

## Data compatibility

No database schema migration was introduced. Existing sessions, tasks, goals, practice records, test results, recalls, exams and reviews remain in the existing schema version 6. No saved record is bulk-rewritten by the analytics calculations.
