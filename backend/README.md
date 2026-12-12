# KUI Club Backend

The backend REST API for the Kibabii University ICT (KUI) Club platform.

The platform supports the Department of Computing and Informatics community by providing services for academic resources, student projects, events, collaboration, and club administration.

## Features

The backend provides API services for:

- User registration, authentication, and email verification
- User profiles and department information
- Role-based access control and permissions
- Academic resources
- Student projects, comments, and ratings
- Project ideas and collaboration
- Discussions and question-and-answer functionality
- Groups and group membership
- Events and event registration
- Notifications
- Membership plans and checkout
- Trusted contributor registration and approval
- Administrative management and moderation


## Technology Stack

- PHP
- Laravel
- MySQL
- Laravel Sanctum
- REST API
- Composer


## Requirements

Before installing the project, ensure you have:

- PHP version supported by the project
- Composer
- MySQL
- Git
- A compatible web server or PHP development server

Check `composer.json` for the required PHP and Laravel versions.

## Installation

### 1. Clone the repository

```bash
git clone <repository-url>
```

Navigate into the project directory:

```bash
cd <project-directory>
```

### 2. Install dependencies

```bash
composer install
```

### 3. Configure environment variables

Copy the example environment file:

```bash
cp .env.example .env
```

On Windows Command Prompt, use:

```cmd
copy .env.example .env
```

Configure the required environment variables in `.env`.

### 4. Generate the application key

```bash
php artisan key:generate
```

### 5. Configure the database

Create or configure the MySQL database and update the database connection settings in `.env`.

Import the database file found at  `database/kui_club_db.sql` into your local MySQL server.
The database contains the schema and database objects required by the application, including required stored procedures, triggers, and views.
Use strictly above mentioned database since this applications does not provide all required migration files.

Follow the project's database setup instructions before running migrations.


### 6. Start the development server

```bash
php artisan serve
```

The application will normally be available at:

```text
http://127.0.0.1:8000
```

The API base path is:

```text
/api/v1
```

The default `MAIL_MAILER=failover` tries SMTP and writes verification or password reset messages to `storage/logs/laravel.log` if SMTP is unavailable. Open the verification URL from that log in the frontend to finish account setup. For inbox delivery, set `MAIL_USERNAME` and `MAIL_FROM_ADDRESS` to the sender's email address and `MAIL_PASSWORD` to its valid app password; for Gmail, use the 16-character app password without spaces. Keep credentials in `.env`, never in `.env.example` or source control.

## Environment Configuration

The following environment variables are commonly required:

| Variable | Description |
|---|---|
| APP_NAME | Application name |
| APP_ENV | Application environment |
| APP_DEBUG | Enable or disable debug mode |
| APP_URL | Backend application URL |
| FRONTEND_URL | Frontend application URL, if configured |
| DB_CONNECTION | Database driver |
| DB_HOST | Database host |
| DB_PORT | Database port |
| DB_DATABASE | Database name |
| DB_USERNAME | Database username |
| DB_PASSWORD | Database password |
| MAIL_* | Mail configuration |
| SANCTUM_* | Sanctum configuration, if applicable |

Refer to `.env.example` for the exact variables supported by this project.


## API Documentation

The API uses the `/api/v1` prefix.

Detailed endpoint documentation is available in:

- `docs/API_DOCUMENTATION.md` — readable endpoint reference
- `docs/openapi.yaml` — OpenAPI specification

The documentation describes endpoint paths, HTTP methods, authentication requirements, request parameters, request bodies, response formats, and error codes.

## Authentication

Protected API endpoints use Laravel Sanctum Bearer token authentication.

Include the access token in the request header:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
Accept: application/json
Content-Type: application/json
```

Public endpoints do not require an access token.

Some authenticated endpoints also require specific permissions. Refer to the API documentation for endpoint-level authorization requirements.

## API Response Format

Successful API responses use the following structure where applicable:

```json
{
  "success": true,
  "message": "Request completed successfully.",
  "data": {}
}
```

Error responses use the documented error structure and appropriate HTTP status codes.

Refer to the API documentation for validation errors, authentication errors, authorization errors, and pagination.

## Running Tests

Run the application's test suite:

```bash
php artisan test
```

Ensure the test environment is configured correctly before running tests.

## Useful Artisan Commands

Display registered API routes:

```bash
php artisan route:list --path=api
```

Clear the application configuration cache:

```bash
php artisan config:clear
```

Clear the application cache:

```bash
php artisan cache:clear
```

## Project Structure

```text
app/
├── Http/
│   ├── Controllers/
│   ├── Requests/
│   └── Middleware/
├── Models/
├── Services/
└── Support/

routes/
└── api.php

database/
├── migrations/
├── seeders/
└── factories/

docs/
├── API_DOCUMENTATION.md
└── openapi.yaml

tests/
```

The project follows a layered structure using controllers, Form Requests, and services to separate HTTP handling, validation, and business logic.

## Development Guidelines

- Follow the existing project architecture.
- Use Form Requests for request validation.
- Keep business logic in service classes where appropriate.
- Use the established API response conventions.
- Preserve existing database constraints and stored procedures.
- Do not expose sensitive information in API responses or logs.
- Add or update tests when introducing or modifying functionality.
- Update API documentation when endpoints change.

## Contributing

Contributions should follow the existing coding conventions and project architecture.

Before submitting changes:

1. Ensure the application runs correctly.
2. Run the relevant tests.
3. Update the API documentation when necessary.
4. Review the changes for sensitive information.

## License
MIT
