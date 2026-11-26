**Part 25 — Bangladesh Heritage Dataset Population & Bulk Data Import**

**Project Context**

I am developing **Heritage of Bangladesh — A Unified Digital Heritage, Tourism & Local Commerce Platform**, covering all 8 divisions and 64 districts of Bangladesh.

The project uses:

* Frontend: React.js + Vite

* Backend: Node.js + Express.js

* Database: MySQL

* API: REST API

* Authentication: JWT

* Maps: Leaflet

* Languages: Bengali and English

Parts 1–24 have established the system architecture, database design, website modules, security, multilingual support, and content verification framework.

**Your task is to implement Part 25: Populate the platform with structured Bangladesh heritage data and build a reliable bulk data import system.**

Do not rebuild existing modules. Extend the existing project.

**1. Objective**

Develop a structured data population and import system that allows administrators and authorized content managers to add, update, validate, review, and publish heritage information for all 8 divisions and 64 districts.

The system must support both:

* Manual content entry through the existing admin dashboard.

* Bulk content import using CSV and JSON files.

Accuracy, source attribution, and verification must be maintained throughout the process.

**2. Prepare the Initial Bangladesh Geographic Dataset**

Ensure the database contains exactly:

* 8 divisions of Bangladesh.

* 64 districts.

* Correct division-to-district relationships.

* Bengali and English names.

* Unique identifiers or slugs.

* Geographic information only when supported by reliable sources.

Validate that every district belongs to the correct division and that no district is duplicated.

Do not create duplicate geographic records for different languages.

**3. Populate District Heritage Information**

Prepare a structured content dataset for the following categories:

 1. District history.

 2. Geography and natural environment.

 3. Agriculture and agricultural products.

 4. Fruits and flowers.

 5. Birds and animals.

 6. Traditional and famous foods.

 7. Culture and traditions.

 8. Music, arts, and crafts.

 9. Historical places and landmarks.

10. Tourist attractions.

11. Local products and specialties.

12. Natural heritage.

Every record should support:

* Title in Bengali and English.

* Description in Bengali and English.

* Division and district association.

* Heritage category.

* Relevant images and image attribution.

* Source name and reference.

* Verification status.

* Publication status.

* Created and updated timestamps.

Do not invent historical facts, cultural traditions, local specialties, statistics, images, or sources.

If reliable information is unavailable, leave the field incomplete or mark it as requiring research.

**4. Build the Bulk Data Import System**

Create an admin interface that supports importing:

* CSV files.

* JSON files.

Include these capabilities:

* File selection and upload.

* File format validation.

* Preview imported records before submission.

* Column and field mapping.

* Required-field validation.

* Duplicate detection.

* Invalid district or category detection.

* Missing source detection.

* Bengali and English text validation.

* Import error reporting.

* Import history.

* Downloadable error reports.

* Import cancellation when safe.

Never directly publish imported records.

Imported records must enter the appropriate draft or review workflow.

**5. Build Data Validation and Duplicate Detection**

Before importing records, validate:

* Required titles and descriptions.

* Valid district and division references.

* Valid category identifiers.

* Supported language codes.

* Source and attribution information.

* Image references and file formats.

* Coordinate formats where applicable.

* Duplicate records.

* Invalid or inconsistent relationships.

Display errors with the affected row number and a clear explanation.

Allow administrators to correct errors and revalidate the file before importing.

**6. Integrate the Existing Content Verification System**

Connect imported records with the verification workflow developed in Part 24.

The workflow must be:

1. Administrator uploads a dataset.

2. System validates the records.

3. Administrator reviews the import preview.

4. Valid records are imported as drafts or submitted records.

5. Authorized reviewers examine the content and sources.

6. Reviewers approve, reject, or request corrections.

7. Only approved and published records become publicly visible.

Maintain source references, reviewer information, verification status, and content version history.

Do not automatically mark imported records as verified.

**7. Develop Admin Data Management Features**

Add the following functionality to the existing admin dashboard:

* District-wise content overview.

* Division-wise data coverage.

* Category-wise content coverage.

* Missing information reports.

* Records awaiting verification.

* Imported dataset history.

* Failed import reports.

* Draft and published record counts.

* Bengali and English translation completion.

* Source and image attribution completeness.

All displayed statistics must come from actual database records.

**8. Database and Backend Development**

Review the existing database structure before adding new tables.

Reuse existing heritage, geographic, source, verification, and audit-log tables wherever possible.

Add only the necessary supporting structures, such as:

* Import jobs.

* Import job records.

* Import error logs.

* Dataset metadata.

* Import activity history.

Develop secure REST APIs for:

* Uploading import files.

* Validating datasets.

* Previewing records.

* Confirming imports.

* Checking import status.

* Viewing import history.

* Downloading error reports.

* Correcting imported records.

Use transactions where appropriate. Ensure failed imports do not leave partially imported or inconsistent data.

**9. Data Sources and Research Rules**

Use trustworthy sources such as:

* Bangladesh government departments.

* Bangladesh Bureau of Statistics.

* District administration websites.

* Government tourism and cultural institutions.

* Academic research publications.

* Universities and research organizations.

* Recognized cultural and heritage organizations.

Maintain the original source and attribution for every factual record.

Do not scrape websites in violation of their terms or reuse copyrighted images without permission.

Do not generate artificial content to make districts appear complete.

**10. Testing Requirements**

Test the system using:

* A valid CSV dataset.

* A valid JSON dataset.

* A dataset containing duplicate records.

* A dataset with invalid district references.

* A dataset with missing sources.

* A dataset with incomplete Bengali translations.

* A dataset containing invalid coordinates.

* A dataset with malformed file contents.

* A dataset containing a mixture of valid and invalid records.

Verify that:

* Invalid records are clearly reported.

* Valid records can be imported safely.

* Failed imports do not corrupt existing data.

* Imported content is not automatically published.

* Verification rules from Part 24 are enforced.

* Only authorized administrators can import datasets.

* Import activity is recorded in audit logs.

**11. Documentation**

Create or update:

* DATA_IMPORT_GUIDE.md

* BANGLADESH_DATA_SCHEMA.md

* DATA_SOURCE_GUIDELINES.md

* CSV import template.

* JSON import template.

* API documentation.

* Import validation documentation.

Include example records, required fields, accepted formats, and common validation errors.

**12. Important Development Rules**

* First inspect the existing project and database.

* Do not recreate existing tables or modules unnecessarily.

* Do not break previously implemented functionality.

* Follow the existing architecture and coding conventions.

* Keep import processing secure and efficient.

* Protect existing database records from accidental overwrites.

* Use migrations for database changes.

* Do not use fake data in production.

* Clearly distinguish sample data from verified heritage information.

* Do not claim that all 64 districts have complete information unless the database confirms it.

**Expected Final Deliverables**

By the end of this part, the project should have:

 1. A validated geographic dataset covering all 8 divisions and 64 districts.

 2. A structured heritage data population system.

 3. CSV and JSON bulk import functionality.

 4. Import preview and validation.

 5. Duplicate detection and error reporting.

 6. Integration with the Part 24 verification workflow.

 7. Admin data coverage and import monitoring.

 8. Secure REST APIs and database support.

 9. Documentation and import templates.

10. Successful tests for valid and invalid datasets.

**Completion Condition**

Do not move to Part 26 automatically.

First complete the implementation, test all major import scenarios, summarize the files created or modified, explain how to use the import system, and list any remaining limitations.

**Stop after completing Part 25 and wait for my next instruction.**