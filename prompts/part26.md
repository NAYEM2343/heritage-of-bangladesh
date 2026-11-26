**Part 26 — Platform Analytics, Insights & Reporting System**

**Project Context**

I am developing **Heritage of Bangladesh — A Unified Digital Heritage, Tourism & Local Commerce Platform**, covering all 8 divisions and 64 districts of Bangladesh.

The technology stack is:

* Frontend: React.js + Vite

* Backend: Node.js + Express.js

* Database: MySQL

* API: REST API

* Authentication: JWT

* Maps: Leaflet

* Languages: Bengali and English

Parts 1–25 have established the platform architecture, geographic and heritage systems, tourism, marketplace, user accounts, administration, security, multilingual support, content verification, and data import functionality.

**Your task is to implement Part 26: A comprehensive analytics, insights, and reporting system.**

Extend the existing platform. Do not rebuild previously completed modules.

**1. Objective**

Develop an analytics system that helps administrators understand platform performance, user activity, heritage content coverage, tourism engagement, marketplace activity, guide bookings, and community participation.

The system should convert actual platform data into meaningful charts, summaries, comparisons, and downloadable reports.

All analytics must be based on real database records. Never generate fake statistics.

**2. Admin Analytics Dashboard**

Create a dedicated analytics section inside the existing admin dashboard.

Include the following overview metrics:

* Total registered users.

* Active users.

* Total published heritage records.

* Total divisions and districts covered.

* Total tourist destinations.

* Total destination views.

* Total guide profiles and bookings.

* Total marketplace products and orders.

* Total community posts.

* Total district visits recorded by users.

* Pending content verification.

* Pending guide and seller applications.

Display:

* Summary cards.

* Line charts.

* Bar charts.

* Pie or doughnut charts where appropriate.

* Date-based comparisons.

* Division-wise and district-wise statistics.

* Category-wise content coverage.

Use an existing chart library if one is already installed. Otherwise, choose an appropriate lightweight chart library.

**3. Geographic Analytics**

Build a geographic analytics section covering all 8 divisions and 64 districts.

Include:

* Division-wise heritage content coverage.

* District-wise published heritage records.

* District-wise tourist destination counts.

* Most viewed districts.

* Most explored divisions.

* Districts with incomplete heritage information.

* Districts with missing Bengali or English translations.

* Districts with pending verification records.

Use the existing Leaflet map where geographic visualization is useful.

Provide filters for division, district, category, and date range.

Do not invent geographical statistics or display inaccurate boundaries.

**4. Tourism Analytics**

Develop a tourism analytics section that tracks:

* Destination page views.

* Most viewed destinations.

* Popular tourism categories.

* Popular divisions and districts.

* Destination search activity.

* Itinerary creation trends.

* Average destinations added to itineraries, when calculable.

* Guide booking requests.

* Booking acceptance and cancellation rates.

* Most requested guide locations.

Distinguish page views from unique visitors.

Do not claim a visitor physically traveled to a destination simply because they viewed its page.

**5. Marketplace Analytics**

Develop marketplace reports covering:

* Total listed products.

* Published and pending products.

* Total orders.

* Completed and cancelled orders.

* Sales revenue.

* Average order value.

* Best-selling products.

* Popular product categories.

* Seller activity.

* Orders by division and district.

* Payment method distribution.

* Refunds and failed payments, if supported by existing records.

Calculate financial metrics using verified payment and order records.

Clearly distinguish:

* Order value.

* Successfully paid amount.

* Refunded amount.

* Net revenue.

Never count pending or failed payments as completed sales.

Restrict seller-specific financial information to authorized roles.

**6. User Engagement Analytics**

Track platform engagement using actual events:

* User registrations.

* Active users over time.

* Returning users.

* Search activity.

* District page engagement.

* Destination page engagement.

* Community posts and comments.

* Likes and interactions.

* Personal journey updates.

* Visited district records.

Allow date filters such as:

* Today.

* Last 7 days.

* Last 30 days.

* Last 90 days.

* Custom date range.

Define each metric clearly. For example, specify how active users and returning users are calculated.

Avoid collecting unnecessary personal information.

**7. Heritage Content Quality Analytics**

Connect the analytics system with the Part 24 content verification framework and Part 25 data import system.

Show:

* Total heritage records.

* Verified records.

* Published records.

* Draft records.

* Rejected records.

* Records requiring correction.

* Records without reliable sources.

* Records with missing images.

* Translation completion rates.

* Content coverage by district.

* Import success and failure statistics.

Identify districts and categories that need more research.

Do not treat imported records as verified unless the existing verification workflow confirms their status.

**8. Guide and Community Analytics**

**Guide analytics**

Track:

* Total approved guides.

* Pending guide applications.

* Total booking requests.

* Accepted bookings.

* Rejected bookings.

* Cancelled bookings.

* Completed bookings.

* Guide ratings based on eligible reviews.

* Booking trends by location.

**Community analytics**

Track:

* Total posts.

* New posts over time.

* Comments and replies.

* Reported content.

* Moderation actions.

* Most active public discussion categories.

* Community participation by district.

Do not expose private user information or create rankings that reveal sensitive personal activity.

**9. Reporting and Export System**

Allow authorized administrators to generate reports using:

* Date range.

* Division.

* District.

* Content category.

* Tourism category.

* Marketplace category.

* Report type.

Support export formats:

* CSV.

* PDF, if an appropriate PDF library is available.

Include:

* Report title.

* Generation date.

* Selected filters.

* Relevant metrics.

* Tables and charts where appropriate.

* Clear descriptions of calculation methods.

Provide useful report types such as:

1. National Heritage Coverage Report.

2. Division and District Performance Report.

3. Tourism Engagement Report.

4. Marketplace Sales Report.

5. Guide Booking Report.

6. Community Activity Report.

7. Content Verification Report.

8. Data Import Report.

**10. Backend and Database Implementation**

Inspect the existing database before making changes.

Reuse existing records and tables wherever possible.

If necessary, implement an analytics event tracking system with suitable structures for:

* Event type.

* Event timestamp.

* Related entity.

* Optional authenticated user reference.

* Anonymous session identifier where appropriate.

* Minimal event metadata.

Create secure APIs for:

* Admin overview analytics.

* Geographic analytics.

* Tourism analytics.

* Marketplace analytics.

* User engagement analytics.

* Heritage quality analytics.

* Guide and community analytics.

* Report generation and export.

Use efficient SQL aggregation, indexes, pagination, and caching where appropriate.

Do not load entire database tables into the frontend to calculate statistics.

**11. Role-Based Analytics Access**

Apply existing role-based access control.

* Super administrators can access platform-wide analytics.

* Relevant administrators can access their assigned management areas.

* Sellers can access their own product and order analytics.

* Guides can access their own booking and review analytics.

* Ordinary users cannot access private administrative analytics.

Never allow users to retrieve another user's private analytics by changing an API parameter.

**12. Privacy, Accuracy and Security**

* Collect only necessary analytics information.

* Avoid storing passwords, payment credentials, or sensitive personal data in analytics events.

* Use aggregation and anonymization where appropriate.

* Apply retention policies for event records.

* Protect analytics endpoints with authorization.

* Validate all filters and date ranges.

* Prevent SQL injection.

* Avoid exposing private user activity.

* Do not fabricate missing historical analytics.

* Clearly indicate when a metric has insufficient data.

**13. UI/UX Requirements**

Follow the existing Part 5 design system.

The analytics interface must include:

* Responsive dashboard layout.

* Clear metric cards.

* Readable charts.

* Date and geographic filters.

* Loading and error states.

* Empty-state messages.

* Tooltips explaining metrics.

* Bengali and English interface support.

* Accessible chart summaries for screen readers.

Do not overcrowd the dashboard with unnecessary charts.

**14. Testing Requirements**

Test:

* Correct calculation of dashboard metrics.

* Division-wise and district-wise aggregation.

* Date filtering.

* Marketplace revenue calculations.

* Booking status calculations.

* Content verification statistics.

* Import success and failure statistics.

* CSV and PDF exports.

* Role-based access restrictions.

* Privacy protections.

* Performance with larger datasets.

* Empty database and missing data scenarios.

Compare dashboard results with direct database queries to confirm accuracy.

**15. Documentation**

Create or update:

* ANALYTICS_SYSTEM.md

* ANALYTICS_METRIC_DEFINITIONS.md

* REPORT_GENERATION_GUIDE.md

* ANALYTICS_API_DOCUMENTATION.md

Document every metric, calculation method, data source, permission requirement, and export procedure.

**Important Development Rules**

* First inspect the existing project and database.

* Reuse existing modules and records.

* Do not recreate previously implemented dashboards.

* Do not introduce unnecessary database duplication.

* Do not use fake analytics data in production.

* Do not count pending payments as revenue.

* Do not confuse page views with physical visits.

* Keep private user and seller information protected.

* Use actual database queries for all displayed statistics.

* Do not break any previously implemented functionality.

**Expected Final Deliverables**

By the end of Part 26, implement:

 1. Centralized admin analytics dashboard.

 2. Geographic analytics for all divisions and districts.

 3. Tourism analytics.

 4. Marketplace analytics.

 5. User engagement analytics.

 6. Heritage content quality analytics.

 7. Guide and community analytics.

 8. CSV and PDF report generation.

 9. Secure analytics APIs.

10. Role-based analytics permissions.

11. Responsive and bilingual analytics UI.

12. Testing and technical documentation.

**Completion Condition**

Complete the implementation and test the analytics calculations against actual database records.

Summarize the implemented features, modified files, available reports, metric definitions, and remaining limitations.

**Do not start Part 27 automatically. Stop and wait for my next instruction.**