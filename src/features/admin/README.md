# Admin feature organization

Admin routes stay thin and delegate reusable UI to domain folders. Each domain may own `components`, `hooks`, and `schemas`; cross-domain dashboard and table primitives live in `src/components/dashboard` and `src/components/common`.
