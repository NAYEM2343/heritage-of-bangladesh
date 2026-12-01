# PART 4: Project Initialization & Development Environment Setup

**Project:** Heritage of Bangladesh

You are continuing the development of **Heritage of Bangladesh**.

Parts 1–3 established:

* Project requirements and analysis.
* Complete system architecture.
* Preliminary MySQL database design and ER diagrams.

Now begin the actual development process.

Before making changes, review the previous documents and decisions. Maintain consistency with the original project requirements and approved architecture.

---

## 1. Development Environment

Prepare the development environment using the following technologies:

* **Frontend:**
  * React.js
  * Vite
  * JavaScript
  * CSS
  * React Router
* **Backend:**
  * Node.js
  * Express.js
  * JavaScript
* **Database:**
  * MySQL
* **Development Tools:**
  * Visual Studio Code
  * Git
  * GitHub
  * Postman

> **Note:** Do not introduce additional frameworks without a clear reason.

---

## 2. Create the Main Project Structure

Create a professional project directory named: `heritage-of-bangladesh`

Organize it into two primary applications:

* `frontend`
* `backend`

Also prepare suitable directories for:

* Documentation.
* Database scripts.
* Shared project resources, where appropriate.

---

## 3. Frontend Initialization

Initialize the React application using Vite.

Configure:

* React entry point.
* Main application component.
* Main CSS file.
* React Router.
* Basic application layout.
* Public and protected route organization.
* Environment variable support.

Create a clean folder structure for:

* `components`
* `pages`
* `layouts`
* `routes`
* `services`
* `hooks`
* `context`
* `assets`
* `styles`
* `utils`

> **Note:** Do not create the actual website pages yet.

---

## 4. Backend Initialization

Initialize the Node.js and Express.js backend. Create the basic server configuration.

Organize the backend into:

* `config`
* `controllers`
* `routes`
* `models`
* `middleware`
* `services`
* `validators`
* `utils`

Configure:

* Express server.
* JSON request handling.
* Environment configuration.
* Centralized error handling.
* Basic request logging.
* API route prefix such as `/api/v1`.
* Health-check endpoint.

> **Note:** Do not implement business logic yet.

---

## 5. MySQL Connection Preparation

Prepare the MySQL database configuration.

* Create the necessary configuration files for connecting the backend to MySQL.
* Use environment variables for:
  * Database host.
  * Database port.
  * Database name.
  * Database username.
  * Database password.
* Do not hardcode database credentials.
* Prepare a database connection test so that the backend can verify whether MySQL is accessible.
* Do not generate the complete database tables yet.

---

## 6. Environment Configuration

Create appropriate example environment files.

Include placeholders for:

* Application environment.
* Backend port.
* Frontend URL.
* Database credentials.
* JWT secret.
* Image upload configuration.
* Payment gateway configuration.

> **Security:** Never include real credentials or secrets in GitHub. Create a proper `.gitignore` file.

---

## 7. Basic Frontend and Backend Communication

Establish the initial connection between React and Express.

Configure:

* API base URL.
* CORS.
* A reusable API service.
* A basic test request.
* Proper error responses.

Verify that the frontend can communicate with the backend.

---

## 8. Git and GitHub Preparation

* Initialize Git.
* Create an appropriate `.gitignore`.
* Prepare a `README.md` containing:
  * Project title.
  * Project overview.
  * Technology stack.
  * Installation prerequisites.
  * Initial setup instructions.
  * Frontend startup command.
  * Backend startup command.
  * Environment configuration instructions.

> **Security:** Do not upload private environment files or credentials. Do not create or publish a GitHub repository without my authorization.

---

## 9. Initial Testing

Verify the following:

* \[ \] React frontend starts successfully.
* \[ \] Express backend starts successfully.
* \[ \] Backend health-check endpoint works.
* \[ \] MySQL connection can be tested.
* \[ \] Frontend can communicate with backend.
* \[ \] Environment variables load correctly.
* \[ \] Git ignores sensitive files.
* \[ \] Project folders follow the planned architecture.

Report any errors and fix them before declaring completion.

---

## 10. Required Deliverables

At the end of this part, provide:

 1. Complete project directory structure.
 2. Initialized React application.
 3. Initialized Express application.
 4. MySQL connection configuration.
 5. Environment example files.
 6. Git configuration.
 7. README documentation.
 8. Frontend-backend communication test.
 9. Initial testing results.
10. Instructions for running the project locally.

---

## STRICT DEVELOPMENT RULES

* Actually create the project files in the available development environment.
* Do not just describe how to create them.
* Do not start building the homepage.
* Do not create all database tables yet.
* Do not implement authentication yet.
* Do not implement business modules yet.
* Do not remove any planned features.
* Keep frontend and backend separated.
* Follow the architecture established in Part 2.
* Follow the database planning established in Part 3.
* Fix initialization errors before proceeding.
* Do not claim that a test passed unless it was actually executed.
* If you cannot access a terminal or file system, explain the limitation and provide the exact commands and files needed.
* **STOP after completing Part 4. Wait for my explicit instruction before starting Part 5.**