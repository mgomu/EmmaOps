# TODOS — EmmaOps

## V2: Cost Intelligence Dashboard
**What:** Add cost configuration (payroll rate/hr, chemical cost/cycle) and cost formulas to the dashboard.
**Why:** V1 captures timing data. V2 multiplies time x rate to show actual costs per business unit. This is the stated goal of the project.
**Pros:** Dashboard goes from "avg time: 34 min" to "estimated cost: $X per order per business unit."
**Cons:** Requires the owner to know their actual rates (they may not until they observe a few weeks of data).
**Context:** After 2-4 weeks of v1 data collection, add a settings screen with payroll_rate_per_hour and chemical_cost_per_cycle. Update dashboard to multiply time-in-stage * rate and cycles * cost.
**Depends on:** V1 deployed and collecting data for 2+ weeks.
**Added:** 2026-03-31 by /plan-eng-review

## V2: Offline Queuing
**What:** Add offline queuing with sync-on-reconnect for stage transitions.
**Why:** WiFi drops in a laundry are realistic. V1 blocks transitions when offline, which means the operator can't work during brief outages.
**Pros:** System stays usable during 30-second WiFi drops.
**Cons:** Adds complexity: IndexedDB queue, conflict resolution, last-write-wins policy.
**Context:** Use the conditional transition guard (WHERE ended_at IS NULL) to handle conflicts on sync. Only queue stage transitions (not new orders, which require more data entry and are harder to do offline).
**Depends on:** V1 deployed. User feedback confirms WiFi reliability is an actual problem.
**Added:** 2026-03-31 by /plan-eng-review
