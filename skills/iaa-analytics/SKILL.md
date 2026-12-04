---
name: iaa-analytics
description: 设计合规可选激励广告与数据分析，检查收入、留存、成本和广告回调幂等。
---
# Workflow
1. Verify current platform rules, account permissions and SDK. Mock until real IDs are authorized.
2. Define event schema without unnecessary personal data. Distinguish test events from production.
3. Track consent, request, show, completed, canceled, error, grant; reward exactly once for eligible completed ads.
4. Keep free progression available. No deceptive ad UI, forced clicks, or fake ads represented as real.
5. Analyze cohort retention, valid impressions, net eCPM, ad ARPDAU, acquisition cost and actual revenue. Show denominators and periods. No fabricated metrics.
6. Compare revenue vs cash costs and total costs. Recommend product changes only from sufficient evidence.
