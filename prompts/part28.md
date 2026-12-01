**Part 28 — Production Deployment, Hosting & Server Configuration**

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

Parts 1–27 have established the application architecture, database, frontend, backend, platform modules, security, optimization, SEO, multilingual support, analytics, and system integration testing.

**Your task is to implement Part 28: Prepare and deploy the complete application to a production environment.**

The objective is to make the existing application accessible through a real domain with a properly configured production server.

**1. Objective**

Prepare the application for production deployment.

The production environment must include:

* Frontend hosting.

* Backend API hosting.

* MySQL database hosting.

* Domain and DNS configuration.

* HTTPS and SSL.

* Production environment variables.

* Secure server configuration.

* Image and file storage.

* Deployment automation.

* Backup and recovery preparation.

Do not rebuild the application or replace the existing technology stack.

**2. Select a Suitable Hosting Architecture**

Inspect the project and recommend an appropriate hosting architecture.

Consider:

**Frontend hosting**

Suitable options may include:

* Vercel.

* Netlify.

* Cloudflare Pages.

* VPS hosting with Nginx.

**Backend hosting**

Suitable options may include:

* VPS hosting.

* Render.

* Railway.

* Other reliable Node.js hosting services.

**Database hosting**

Use a reliable MySQL hosting solution or a properly configured MySQL server on a VPS.

Evaluate hosting options based on:

* Cost.

* Reliability.

* Scalability.

* Security.

* Bangladesh accessibility.

* Database compatibility.

* Backup options.

* Deployment complexity.

Choose one practical architecture and explain why it is appropriate.

Do not deploy to multiple hosting providers unnecessarily.

**3. Prepare the Production Frontend**

Configure the React + Vite frontend for production.

Implement:

* Production build configuration.

* Production API base URL.

* Environment-specific configuration.

* Asset optimization.

* Lazy loading.

* Correct routing fallback.

* SEO metadata.

* Error handling.

* Production source map policy.

* Browser caching.

* Compression where supported.

Ensure that:

* No localhost API URLs remain in production.

* Development-only settings are removed.

* API requests use HTTPS.

* Environment variables are not exposed accidentally.

* All major routes work after refreshing the browser.

Run the production build and fix all build errors.

**4. Prepare the Production Backend**

Configure the Node.js + Express backend.

Implement:

* Production startup configuration.

* Secure environment variables.

* Production database connection.

* Proper CORS configuration.

* Helmet and security headers.

* Rate limiting.

* Request size limits.

* Centralized error handling.

* Health-check endpoint.

* Structured logging.

* Graceful shutdown.

* Process restart strategy.

Use PM2 or the hosting provider's process manager where appropriate.

Ensure that the server does not expose stack traces or sensitive internal information to public users.

**5. Production MySQL Database Setup**

Prepare the production database.

Requirements:

* Create a dedicated production database.

* Create a restricted database user.

* Apply database migrations.

* Configure connection pooling.

* Enable appropriate indexes.

* Configure secure database access.

* Prevent public database exposure.

* Set appropriate character encoding and collation for Bengali and English.

* Configure database backups.

Use the correct timezone strategy and store timestamps consistently.

Never copy development credentials into production.

Do not overwrite existing production data during deployment.

**6. Domain, DNS and HTTPS Configuration**

Prepare the application for a custom domain.

Configure:

* Main website domain.

* API subdomain if appropriate.

* DNS A records or CNAME records.

* HTTPS.

* SSL certificates.

* HTTP-to-HTTPS redirection.

* Secure cookie settings where applicable.

* Correct frontend API configuration.

Use a real domain only when one has been provided or purchased.

If no domain is available, document the exact configuration steps without inventing a domain.

**7. Production Environment Variables**

Prepare separate development and production configurations.

Create or update:

* .env.example

* Production environment documentation.

* Environment variable validation.

Include appropriate variables for:

* Application environment.

* Frontend URL.

* Backend URL.

* Database host.

* Database port.

* Database name.

* Database username.

* Database password.

* JWT secrets.

* Refresh token configuration.

* File storage.

* Payment gateway credentials.

* Email provider credentials.

* Logging configuration.

Never commit real secrets to GitHub.

Ensure that frontend variables contain no private credentials.

**8. Image and File Storage**

Review the existing file-upload implementation.

Choose an appropriate production storage solution, such as:

* Cloudinary.

* Amazon S3-compatible storage.

* Another secure object storage provider.

* Properly secured server storage for small deployments.

Support the existing image and file requirements for:

* Heritage images.

* Destination galleries.

* User profile pictures.

* Community posts.

* Marketplace products.

* Travel memories.

Ensure:

* File type validation.

* File size limits.

* Secure access control.

* Safe file naming.

* Image optimization.

* Backup or recovery strategy.

* No publicly accessible private files.

Do not store large user uploads directly in MySQL unless the existing architecture specifically requires it.

**9. Payment and Third-Party Service Configuration**

Review integrations for:

* bKash.

* Nagad.

* Card payments.

* Email services.

* Maps.

* File storage.

* Other external APIs.

Configure production credentials only when officially provided.

Use sandbox mode for payment testing until live credentials and provider approval are available.

Verify payment webhooks and callback URLs.

Never claim that a payment method is live or operational without successful production configuration and testing.

**10. Deployment Automation**

Create a reliable deployment workflow.

If the project uses GitHub, configure GitHub Actions or an appropriate deployment pipeline.

The deployment process should include:

1. Code checkout.

2. Dependency installation.

3. Automated tests.

4. Frontend production build.

5. Backend validation.

6. Database migration preparation.

7. Deployment.

8. Health checks.

9. Deployment status reporting.

Do not automatically run destructive database operations during deployment.

Document how to deploy updates and roll back a failed release.

**11. Nginx and Server Configuration**

If using a VPS, configure Nginx as an appropriate reverse proxy.

Include:

* Frontend static file serving.

* Backend API proxying.

* HTTPS.

* Compression.

* Caching.

* Security headers.

* Request size limits.

* SPA route fallback.

* Proper access and error logging.

Configure firewall rules to expose only necessary ports.

Do not expose the MySQL port publicly.

**12. Monitoring and Logging**

Prepare production monitoring.

Track:

* Server availability.

* Backend health.

* Database connectivity.

* API errors.

* Application crashes.

* CPU and memory usage.

* Disk usage.

* Request performance.

* Failed background jobs.

* Payment integration errors.

Use an appropriate monitoring solution.

Configure error alerts where a notification provider is available.

Do not log passwords, JWTs, payment credentials, or private user information.

**13. Backup and Disaster Recovery**

Create a backup strategy for:

* MySQL database.

* User-uploaded files.

* Application configuration.

* Deployment configuration.

Include:

* Automated backup schedule.

* Backup retention policy.

* Secure backup storage.

* Restoration instructions.

* Recovery testing.

* Recovery objectives appropriate to the chosen hosting plan.

Do not assume that a backup is valid without testing restoration.

**14. Production Smoke Testing**

After deployment, test the actual public production environment.

Verify:

* Homepage availability.

* Navigation.

* Division and district pages.

* Heritage records.

* Global search.

* Leaflet map.

* Tourism pages.

* Itinerary planner.

* Guide directory.

* Marketplace.

* User registration and login.

* Community.

* My Bangladesh Journey.

* Notifications.

* Admin dashboard.

* Analytics.

* Bengali and English switching.

* Image uploads.

* Payment sandbox or configured payment flow.

Also test:

* HTTPS.

* DNS.

* API health.

* Database connectivity.

* Browser refresh on internal routes.

* Mobile responsiveness.

* Error handling.

Do not claim deployment success until the deployed website has been tested.

**15. Documentation**

Create or update:

* PRODUCTION_DEPLOYMENT_GUIDE.md

* HOSTING_ARCHITECTURE.md

* ENVIRONMENT_VARIABLES.md

* DOMAIN_DNS_SSL_GUIDE.md

* DATABASE_DEPLOYMENT_GUIDE.md

* BACKUP_AND_RECOVERY.md

* DEPLOYMENT_ROLLBACK_GUIDE.md

* PRODUCTION_SMOKE_TEST_REPORT.md

Include exact commands and configuration steps for the selected hosting architecture.

**Important Development Rules**

* Inspect the current repository before changing configurations.

* Preserve all existing functionality.

* Do not switch technology stacks unnecessarily.

* Do not expose production secrets.

* Do not commit .env files.

* Do not use development credentials in production.

* Do not perform destructive database migrations.

* Do not claim that a domain or service is configured if it is not.

* Do not claim live payments without official provider credentials and successful verification.

* Use a staging environment before production deployment when possible.

* Keep a rollback strategy ready.

**Expected Final Deliverables**

By the end of Part 28, provide:

 1. Selected hosting architecture.

 2. Production-ready frontend.

 3. Production-ready backend.

 4. Production MySQL configuration.

 5. Domain and DNS instructions.

 6. HTTPS and SSL configuration.

 7. Production environment configuration.

 8. Secure image and file storage.

 9. Deployment automation.

10. Server and reverse proxy configuration where applicable.

11. Monitoring and logging.

12. Backup and recovery strategy.

13. Production smoke-test results.

14. Complete deployment documentation.

**Completion Condition**

Complete the production preparation and deployment wherever the required accounts, credentials, domain, and hosting access are available.

If any external resource is unavailable, finish the configuration preparation and provide exact remaining setup instructions.

Clearly distinguish between:

* Implemented configuration.

* Successfully deployed services.

* Services awaiting credentials or activation.

* Tests that have passed.

* Tests that could not be performed.

**Do not start Part 29 automatically. Stop and wait for my next instruction.**