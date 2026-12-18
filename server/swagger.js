const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Alumni Tracker API',
      version: '1.0.0',
      description: `
## 🎓 Alumni Tracker — RESTful API Documentation

API for Istanbul University Alumni Tracking and Management Platform (Management Information Systems / YBS).

### System Capabilities
- **API User Management**: RESTful JSON CRUD operations (\`GET\`, \`POST\`, \`PUT\`, \`PATCH\`, \`DELETE\`)
- **Web User Management**: Web view profile pages and form submission handlers
- **System Telemetry**: Real-time server diagnostics, CPU core metrics, memory thresholds, and uptime statistics
- **Utility Calculators**: Parameterized greeting and mathematical sum endpoints
- **Presentation Pages**: HTML static and dynamic view routing

### Data & Payload Formats
- REST API responses return standardized **JSON**
- Mutation endpoints (\`POST\`, \`PUT\`, \`PATCH\`) support **application/json**, **multipart/form-data**, and **application/x-www-form-urlencoded**

### HTTP Status Code Conventions
| Status Code | Description |
|:---|:---|
| **200 OK** | Request processed successfully |
| **201 Created** | New resource created and persisted successfully |
| **302 Found** | Web form submission redirect |
| **400 Bad Request** | Missing required fields or invalid input payload |
| **404 Not Found** | Target resource ID does not exist |
| **409 Conflict** | Business constraint violation (e.g. duplicate email) |
      `,
      contact: {
        name: 'Mehmet Raşid Ünlüel',
        url: 'https://github.com/mehmetrasid0'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: '/',
        description: 'Current server'
      }
    ],
    tags: [
      { name: 'Academics', description: 'YBS academic staff' },
      { name: 'API Users', description: 'RESTful API User CRUD endpoints (/api/users)' },
      { name: 'Web Users', description: 'Web client user profile view and form actions (/users)' },
      { name: 'API Announcements', description: 'RESTful API Announcement CRUD endpoints (/api/announcements)' },
      { name: 'Web Announcements', description: 'Web Announcement Management Interface and form actions (/announcements)' },
      { name: 'Health', description: 'System health diagnostic telemetry endpoints' },
      { name: 'Utility', description: 'Greeting and mathematical utility endpoints' },
      { name: 'Pages', description: 'Client HTML presentation page routes' },
      { name: 'Auth', description: 'Registration (e-mail OTP), login, password reset and session endpoints' },
      { name: 'Jobs', description: 'Job postings (public read, staff write)' },
      { name: 'Applications', description: 'Job applications (owner or staff)' },
      { name: 'Exports', description: 'Phase 9 CSV / PDF data export (admin & coordinator only)' }
    ],
    components: {
      schemas: {
        Academic: {
          type: 'object',
          required: ['name', 'title'],
          properties: {
            id: { type: 'integer', readOnly: true, example: 1 },
            name: { type: 'string', maxLength: 150, example: 'Rasim Özcan' },
            title: { type: 'string', maxLength: 60, example: 'Prof. Dr.' },
            duty: { type: 'string', nullable: true, example: 'Bölüm Başkanı' },
            profileUrl: { type: 'string', format: 'uri', nullable: true },
            sortOrder: { type: 'integer', example: 10 },
            projects: {
              type: 'array',
              items: { type: 'object', properties: { name: { type: 'string' }, support: { type: 'string' }, period: { type: 'string' }, role: { type: 'string' } } }
            }
          }
        },
        User: {
          type: 'object',
          description: 'Alumni profile joined with its login account (users 1:1 alumni_profiles). Responses carry both camelCase and snake_case keys for backward compatibility; the camelCase set is shown.',
          properties: {
            id: { type: 'string', format: 'uuid', description: 'alumni_profiles.id', example: '3f1c2a9e-8b7d-4c1e-9a55-0d2f6b7e1a10' },
            userId: { type: 'string', format: 'uuid', description: 'users.id (FK)', example: '9b2e4d1a-1c3f-4e8a-b0d2-7a6c5e4f3b21' },
            studentId: { type: 'string', nullable: true, example: '2021508001' },
            name: { type: 'string', description: 'alumni_profiles.full_name', example: 'Ahmet Yilmaz' },
            email: { type: 'string', format: 'email', example: 'ahmet@alumni.edu' },
            department: { type: 'string', example: 'Management Information Systems' },
            graduationYear: { type: 'integer', minimum: 1950, maximum: 2100, example: 2020 },
            degree: { type: 'string', enum: ['Associate', 'Bachelor', 'Master', 'PhD'], example: 'Bachelor' },
            company: { type: 'string', nullable: true, description: 'current_company', example: 'Trendyol' },
            jobTitle: { type: 'string', nullable: true, example: 'Software Engineer' },
            city: { type: 'string', nullable: true, example: 'Istanbul' },
            country: { type: 'string', example: 'Turkey' },
            linkedinUrl: { type: 'string', nullable: true, example: 'https://linkedin.com/in/ahmetyilmaz' },
            phone: { type: 'string', nullable: true, example: '+90 555 000 00 00' },
            bio: { type: 'string', nullable: true },
            avatarUrl: { type: 'string', nullable: true, example: '/uploads/avatars/abc.png' },
            skills: { type: 'array', items: { type: 'string' }, example: ['Node.js', 'PostgreSQL'] },
            userRole: { type: 'string', enum: ['student', 'alumni', 'coordinator', 'admin'], description: 'Records with the student role are returned to signed-in members only.', example: 'alumni' },
            openToQuestions: { type: 'boolean', description: 'Graduate agreed that members may write to them. Other members receive `email` only when this is true. Not returned to guests.', example: false },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        UserInput: {
          type: 'object',
          required: ['name', 'email', 'department', 'graduationYear'],
          properties: {
            name: { type: 'string', example: 'Ali Vural' },
            email: { type: 'string', format: 'email', example: 'ali@alumni.edu' },
            password: { type: 'string', format: 'password', description: 'Min. 8 characters' },
            studentId: { type: 'string', example: '2021508002' },
            department: { type: 'string', example: 'Management Information Systems' },
            graduationYear: { type: 'integer', example: 2023 },
            degree: { type: 'string', enum: ['Associate', 'Bachelor', 'Master', 'PhD'] },
            company: { type: 'string', example: 'SAP' },
            jobTitle: { type: 'string', example: 'Backend Developer' },
            city: { type: 'string', example: 'Istanbul' },
            country: { type: 'string', example: 'Turkey' },
            linkedinUrl: { type: 'string' },
            phone: { type: 'string' },
            bio: { type: 'string' },
            skills: { type: 'array', items: { type: 'string' } }
          }
        },
        UserPatch: {
          type: 'object',
          description: 'Any subset of UserInput fields',
          properties: {
            name: { type: 'string', example: 'Ahmet Yilmaz' },
            department: { type: 'string' },
            graduationYear: { type: 'integer', example: 2020 },
            company: { type: 'string', example: 'Google' },
            jobTitle: { type: 'string', example: 'Lead Software Engineer' },
            city: { type: 'string' },
            bio: { type: 'string' },
            skills: { type: 'array', items: { type: 'string' } }
          }
        },
        JobPosting: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            title: { type: 'string', maxLength: 120, example: 'Junior Backend Developer' },
            company_name: { type: 'string', example: 'Getir' },
            department: { type: 'string', nullable: true },
            location: { type: 'string', nullable: true, example: 'Istanbul' },
            employment_type: { type: 'string', enum: ['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance'] },
            work_mode: { type: 'string', enum: ['On-site', 'Hybrid', 'Remote'] },
            experience_level: { type: 'string', example: 'Mid-Level' },
            salary_range: { type: 'string', nullable: true },
            min_wage_multiplier: { type: 'number', nullable: true, example: 1.5 },
            process_duration: { type: 'string', nullable: true, example: '2-3 weeks' },
            description: { type: 'string', nullable: true },
            requirements: { type: 'string', nullable: true },
            skills: { type: 'array', items: { type: 'string' } },
            application_url: { type: 'string', nullable: true },
            contact_email: { type: 'string', nullable: true },
            deadline: { type: 'string', format: 'date', nullable: true },
            status: { type: 'string', enum: ['draft', 'active', 'closed', 'archived'] },
            views_count: { type: 'integer' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' }
          }
        },
        Application: {
          type: 'object',
          description: 'One application per (job_id, applicant_id)',
          properties: {
            id: { type: 'string', format: 'uuid' },
            job_id: { type: 'string', format: 'uuid' },
            applicant_id: { type: 'string', format: 'uuid' },
            resume_url: { type: 'string', nullable: true },
            cover_letter: { type: 'string', nullable: true },
            status: { type: 'string', enum: ['submitted', 'under_review', 'shortlisted', 'interview_scheduled', 'rejected', 'accepted', 'withdrawn'] },
            notes: { type: 'string', nullable: true, description: 'Staff-only review notes' },
            applied_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' }
          }
        },
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: { $ref: '#/components/schemas/User' }
          }
        },
        UsersListResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            count: { type: 'integer', example: 6 },
            data: {
              type: 'array',
              items: { $ref: '#/components/schemas/User' }
            }
          }
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            error: { type: 'string', example: 'Error message description' }
          }
        },
        Announcement: {
          type: 'object',
          required: ['title', 'content'],
          properties: {
            id: {
              type: 'integer',
              description: 'Auto-incremented unique announcement identifier',
              example: 1
            },
            title: {
              type: 'string',
              description: 'Title of the announcement',
              example: 'Annual Alumni Homecoming & Networking Gala 2026'
            },
            content: {
              type: 'string',
              description: 'Full body content and details of the announcement',
              example: 'Join us on the historic Beyazit Campus for the annual Istanbul University Alumni Reunion.'
            },
            category: {
              type: 'string',
              description: 'Classification category (Event, Career, Academic, Networking, General)',
              example: 'Event'
            },
            priority: {
              type: 'string',
              enum: ['low', 'medium', 'high', 'urgent'],
              description: 'Priority urgency level',
              example: 'high'
            },
            status: {
              type: 'string',
              enum: ['published', 'draft', 'archived'],
              description: 'Publication state',
              example: 'published'
            },
            author: {
              type: 'string',
              description: 'Author or issuing university department',
              example: 'Istanbul University Alumni Office'
            },
            targetAudience: {
              type: 'string',
              description: 'Intended target audience',
              example: 'All Alumni & Faculty'
            },
            pinned: {
              type: 'boolean',
              description: 'Whether announcement is pinned to top of listings',
              example: true
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              example: '2026-09-15T09:00:00.000Z'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              nullable: true,
              example: null
            }
          }
        },
        AnnouncementInput: {
          type: 'object',
          required: ['title', 'content'],
          properties: {
            title: {
              type: 'string',
              example: 'Alumni Mentorship Applications Now Open'
            },
            content: {
              type: 'string',
              example: 'Apply now to mentor final-year students in Management Information Systems.'
            },
            category: {
              type: 'string',
              example: 'Networking'
            },
            priority: {
              type: 'string',
              enum: ['low', 'medium', 'high', 'urgent'],
              example: 'high'
            },
            status: {
              type: 'string',
              enum: ['published', 'draft', 'archived'],
              example: 'published'
            },
            author: {
              type: 'string',
              example: 'Istanbul University Alumni Office'
            },
            targetAudience: {
              type: 'string',
              example: 'Alumni with 2+ Years Experience'
            },
            pinned: {
              type: 'boolean',
              example: false
            }
          }
        },
        AnnouncementPatch: {
          type: 'object',
          properties: {
            title: { type: 'string', example: 'Updated Title' },
            content: { type: 'string', example: 'Updated content body' },
            category: { type: 'string', example: 'Career' },
            priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'], example: 'urgent' },
            status: { type: 'string', enum: ['published', 'draft', 'archived'], example: 'published' },
            author: { type: 'string', example: 'YBS Career Center' },
            targetAudience: { type: 'string', example: 'Graduating Students' },
            pinned: { type: 'boolean', example: true }
          }
        },
        AnnouncementSuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: { $ref: '#/components/schemas/Announcement' }
          }
        },
        AnnouncementListResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            count: { type: 'integer', example: 5 },
            data: {
              type: 'array',
              items: { $ref: '#/components/schemas/Announcement' }
            }
          }
        }
      }
    },
    paths: {
      '/api/users': {
        get: {
          tags: ['API Users'],
          summary: 'List all alumni users',
          description: 'Retrieves all registered alumni users with optional keyword search and filtering.',
          parameters: [
            {
              name: 'q',
              in: 'query',
              required: false,
              description: 'Keyword search across name, email, company, and role',
              schema: { type: 'string', example: 'Google' }
            },
            {
              name: 'department',
              in: 'query',
              required: false,
              description: 'Filter alumni by academic department',
              schema: { type: 'string', example: 'Computer Engineering' }
            },
            {
              name: 'graduationYear',
              in: 'query',
              required: false,
              description: 'Filter alumni by graduation year',
              schema: { type: 'integer', example: 2020 }
            }
          ],
          responses: {
            '200': {
              description: 'Collection of alumni users retrieved successfully',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/UsersListResponse' }
                }
              }
            }
          }
        },
        post: {
          tags: ['API Users'],
          summary: 'Create a new alumnus user',
          description: 'Persists a new alumnus record into the data store. Mandatory fields are `name` and `email`. Duplicate emails are rejected.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/UserInput' }
              },
              'multipart/form-data': {
                schema: { $ref: '#/components/schemas/UserInput' }
              },
              'application/x-www-form-urlencoded': {
                schema: { $ref: '#/components/schemas/UserInput' }
              }
            }
          },
          responses: {
            '201': {
              description: 'Alumnus created successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean', example: true },
                      message: { type: 'string', example: 'User created successfully' },
                      data: { $ref: '#/components/schemas/User' }
                    }
                  }
                }
              }
            },
            '400': {
              description: 'Missing required fields or invalid input payload',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            },
            '409': {
              description: 'Email address is already registered',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            }
          }
        }
      },
      '/api/academics': {
        get: {
          tags: ['Academics'],
          summary: 'List the YBS academic staff',
          description: 'Public. Source: mis-iktisat.istanbul.edu.tr.',
          responses: { '200': { description: 'Staff list', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, count: { type: 'integer' }, data: { type: 'array', items: { $ref: '#/components/schemas/Academic' } } } } } } } }
        },
        post: {
          tags: ['Academics'],
          summary: 'Add a staff member (admin only)',
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Academic' } } } },
          responses: { '201': { description: 'Created' }, '400': { description: 'Invalid field' }, '401': { description: 'Not signed in' }, '403': { description: 'Not an admin' }, '409': { description: 'Name already exists' } }
        }
      },
      '/api/academics/{id}': {
        patch: {
          tags: ['Academics'],
          summary: 'Update a staff member (admin only)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Academic' } } } },
          responses: { '200': { description: 'Updated' }, '400': { description: 'Invalid field' }, '403': { description: 'Not an admin' }, '404': { description: 'Not found' } }
        },
        delete: {
          tags: ['Academics'],
          summary: 'Delete a staff member (admin only)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { '200': { description: 'Deleted' }, '403': { description: 'Not an admin' }, '404': { description: 'Not found' } }
        }
      },
      '/api/users/{id}': {
        get: {
          tags: ['API Users'],
          summary: 'Get alumnus by ID',
          description: 'Retrieves a single alumnus profile record matching the specified numeric ID.',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Alumni profile UUID',
            schema: { type: 'string', format: 'uuid' }
          }],
          responses: {
            '200': {
              description: 'Alumnus record found',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessResponse' } } }
            },
            '404': {
              description: 'Alumnus not found',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            }
          }
        },
        put: {
          tags: ['API Users'],
          summary: 'Fully replace an alumnus record',
          description: 'Replaces all attributes of the targeted user. Mandatory fields are `name` and `email`. Non-provided attributes will be set to null.',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Alumni profile UUID',
            schema: { type: 'string', format: 'uuid' }
          }],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/UserInput' } },
              'multipart/form-data': { schema: { $ref: '#/components/schemas/UserInput' } },
              'application/x-www-form-urlencoded': { schema: { $ref: '#/components/schemas/UserInput' } }
            }
          },
          responses: {
            '200': {
              description: 'Alumnus record updated successfully',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessResponse' } } }
            },
            '400': {
              description: 'Missing required fields or validation failure',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            },
            '404': {
              description: 'Alumnus not found',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            },
            '409': {
              description: 'Email conflict with another existing alumnus',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            }
          }
        },
        patch: {
          tags: ['API Users'],
          summary: 'Partially update an alumnus record',
          description: 'Updates only the supplied fields on the target alumnus while preserving all other values.',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Alumni profile UUID',
            schema: { type: 'string', format: 'uuid' }
          }],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/UserPatch' } },
              'multipart/form-data': { schema: { $ref: '#/components/schemas/UserPatch' } },
              'application/x-www-form-urlencoded': { schema: { $ref: '#/components/schemas/UserPatch' } }
            }
          },
          responses: {
            '200': {
              description: 'Alumnus record partially updated successfully',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessResponse' } } }
            },
            '400': {
              description: 'Validation error',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            },
            '404': {
              description: 'Alumnus not found',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            },
            '409': {
              description: 'Email conflict with another existing alumnus',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            }
          }
        },
        delete: {
          tags: ['API Users'],
          summary: 'Delete an alumnus record',
          description: 'Removes the alumnus record permanently by ID.',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Alumni profile UUID',
            schema: { type: 'string', format: 'uuid' }
          }],
          responses: {
            '200': {
              description: 'Alumnus record deleted successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean', example: true },
                      message: { type: 'string', example: 'User deleted successfully' },
                      data: { $ref: '#/components/schemas/User' }
                    }
                  }
                }
              }
            },
            '404': {
              description: 'Alumnus not found',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            }
          }
        }
      },
      '/users/create': {
        get: {
          tags: ['Web Users'],
          summary: 'Render new alumnus creation form view',
          description: 'Dispatches to UserController.create() to render the HTML registration form for adding a new alumnus.',
          responses: {
            '200': { description: 'Rendered HTML form view for creating an alumnus' }
          }
        }
      },
      '/users/{id}': {
        get: {
          tags: ['Web Users'],
          summary: 'Render alumnus HTML profile view',
          description: 'Dispatches to UserController.show() to render an HTML profile card for the target alumnus.',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Alumni profile UUID',
            schema: { type: 'string', format: 'uuid' }
          }],
          responses: {
            '200': { description: 'Rendered HTML profile page' },
            '404': { description: 'HTML error page when alumnus is not found' }
          }
        }
      },
      '/users/{id}/edit': {
        get: {
          tags: ['Web Users'],
          summary: 'Render alumnus edit form view',
          description: 'Dispatches to UserController.edit() to render a pre-populated HTML form for modifying the specified alumnus.',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Alumni profile UUID',
            schema: { type: 'string', format: 'uuid' }
          }],
          responses: {
            '200': { description: 'Rendered HTML edit form pre-filled with current alumni details' },
            '404': { description: 'HTML error view if alumnus is not found' }
          }
        }
      },
      '/users': {
        get: {
          tags: ['Web Users'],
          summary: 'Display alumni directory view (Listing)',
          description: 'Dispatches to UserController.index() to serve the interactive alumni directory HTML view (View Layer).',
          responses: {
            '200': {
              description: 'Rendered HTML presentation view listing all alumni records'
            }
          }
        },
        post: {
          tags: ['Web Users'],
          summary: 'Submit web form to create an alumnus (Creating)',
          description: 'Dispatches to UserController.store() to process browser form data, persist via User Model, and redirect to /users (View Layer).',
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': { schema: { $ref: '#/components/schemas/UserInput' } },
              'application/x-www-form-urlencoded': { schema: { $ref: '#/components/schemas/UserInput' } },
              'application/json': { schema: { $ref: '#/components/schemas/UserInput' } }
            }
          },
          responses: {
            '302': { description: 'Redirects to /users alumni directory view upon successful creation' },
            '400': { description: 'HTML error view on validation or missing required fields' },
            '409': { description: 'HTML error view on duplicate email conflict' }
          }
        }
      },
      '/users/{id}/update': {
        post: {
          tags: ['Web Users'],
          summary: 'Submit web form to update an alumnus',
          description: 'Dispatches to UserController.update() to process browser form updates and redirect to /users/{id}.',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Alumni profile UUID',
            schema: { type: 'string', format: 'uuid' }
          }],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': { schema: { $ref: '#/components/schemas/UserPatch' } },
              'application/x-www-form-urlencoded': { schema: { $ref: '#/components/schemas/UserPatch' } }
            }
          },
          responses: {
            '302': { description: 'Redirects to /users/{id} profile view' },
            '400': { description: 'HTML error page on update failure' }
          }
        }
      },
      '/users/{id}/delete': {
        post: {
          tags: ['Web Users'],
          summary: 'Web form action to delete an alumnus',
          description: 'Dispatches to UserController.destroy() to delete the alumnus and redirect to /users directory.',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Alumni profile UUID',
            schema: { type: 'string', format: 'uuid' }
          }],
          responses: {
            '302': { description: 'Redirects to /users directory upon deletion' },
            '404': { description: 'HTML error page if alumnus not found' }
          }
        }
      },
      '/api/announcements': {
        get: {
          tags: ['API Announcements'],
          summary: 'List all announcements',
          description: 'Retrieves all campus and alumni announcements with optional keyword search and filtering by category, status, and priority.',
          parameters: [
            {
              name: 'query',
              in: 'query',
              required: false,
              description: 'Keyword search across title, content, author, and category',
              schema: { type: 'string', example: 'Career' }
            },
            {
              name: 'category',
              in: 'query',
              required: false,
              description: 'Filter by category (Event, Career, Academic, Networking, General)',
              schema: { type: 'string', example: 'Event' }
            },
            {
              name: 'priority',
              in: 'query',
              required: false,
              description: 'Filter by priority level (low, medium, high, urgent)',
              schema: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] }
            },
            {
              name: 'status',
              in: 'query',
              required: false,
              description: 'Filter by publication status (published, draft, archived)',
              schema: { type: 'string', enum: ['published', 'draft', 'archived'] }
            }
          ],
          responses: {
            '200': {
              description: 'List of announcements retrieved successfully',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/AnnouncementListResponse' }
                }
              }
            },
            '500': {
              description: 'Server error',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            }
          }
        },
        post: {
          tags: ['API Announcements'],
          summary: 'Create a new announcement',
          description: 'Creates and persists a new announcement record in-memory.',
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/AnnouncementInput' } },
              'multipart/form-data': { schema: { $ref: '#/components/schemas/AnnouncementInput' } },
              'application/x-www-form-urlencoded': { schema: { $ref: '#/components/schemas/AnnouncementInput' } }
            }
          },
          responses: {
            '201': {
              description: 'Announcement created successfully',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/AnnouncementSuccessResponse' } }
              }
            },
            '400': {
              description: 'Validation failed or missing required fields',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            }
          }
        }
      },
      '/api/announcements/{id}': {
        get: {
          tags: ['API Announcements'],
          summary: 'Get announcement by ID',
          description: 'Retrieves a single announcement by its numeric identifier.',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Numeric announcement identifier',
            schema: { type: 'integer', example: 1 }
          }],
          responses: {
            '200': {
              description: 'Announcement retrieved successfully',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/AnnouncementSuccessResponse' } } }
            },
            '404': {
              description: 'Announcement not found',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
            }
          }
        },
        put: {
          tags: ['API Announcements'],
          summary: 'Fully update an announcement',
          description: 'Replaces all attributes of the target announcement (requires title and content).',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Numeric announcement identifier',
            schema: { type: 'integer', example: 1 }
          }],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/AnnouncementInput' } },
              'multipart/form-data': { schema: { $ref: '#/components/schemas/AnnouncementInput' } },
              'application/x-www-form-urlencoded': { schema: { $ref: '#/components/schemas/AnnouncementInput' } }
            }
          },
          responses: {
            '200': {
              description: 'Announcement updated successfully',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/AnnouncementSuccessResponse' } } }
            },
            '400': { description: 'Validation failed' },
            '404': { description: 'Announcement not found' }
          }
        },
        patch: {
          tags: ['API Announcements'],
          summary: 'Partially update an announcement',
          description: 'Modifies specific attributes of the target announcement.',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Numeric announcement identifier',
            schema: { type: 'integer', example: 1 }
          }],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/AnnouncementPatch' } },
              'multipart/form-data': { schema: { $ref: '#/components/schemas/AnnouncementPatch' } },
              'application/x-www-form-urlencoded': { schema: { $ref: '#/components/schemas/AnnouncementPatch' } }
            }
          },
          responses: {
            '200': {
              description: 'Announcement patched successfully',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/AnnouncementSuccessResponse' } } }
            },
            '400': { description: 'Invalid payload' },
            '404': { description: 'Announcement not found' }
          }
        },
        delete: {
          tags: ['API Announcements'],
          summary: 'Delete an announcement',
          description: 'Permanently removes the target announcement by numeric ID.',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Numeric announcement identifier',
            schema: { type: 'integer', example: 1 }
          }],
          responses: {
            '200': {
              description: 'Announcement deleted successfully',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/AnnouncementSuccessResponse' } } }
            },
            '404': { description: 'Announcement not found' }
          }
        }
      },
      '/announcements': {
        get: {
          tags: ['Web Announcements'],
          summary: 'Render Announcement Management Interface',
          description: 'Dispatches to AnnouncementController.index() to serve the interactive web management dashboard (announcements.html).',
          responses: {
            '200': { description: 'Rendered HTML Announcement Management Interface' }
          }
        },
        post: {
          tags: ['Web Announcements'],
          summary: 'Submit web form to create an announcement',
          description: 'Dispatches to AnnouncementController.store() to process browser form data, create announcement, and redirect to /announcements.',
          requestBody: {
            required: true,
            content: {
              'application/x-www-form-urlencoded': { schema: { $ref: '#/components/schemas/AnnouncementInput' } },
              'multipart/form-data': { schema: { $ref: '#/components/schemas/AnnouncementInput' } },
              'application/json': { schema: { $ref: '#/components/schemas/AnnouncementInput' } }
            }
          },
          responses: {
            '302': { description: 'Redirects to /announcements upon creation' },
            '400': { description: 'HTML error page on validation failure' }
          }
        }
      },
      '/announcements/create': {
        get: {
          tags: ['Web Announcements'],
          summary: 'Render announcement creation form view',
          description: 'Dispatches to AnnouncementController.create() to render the HTML form view for authoring an announcement.',
          responses: {
            '200': { description: 'Rendered HTML authoring form view' }
          }
        }
      },
      '/announcements/{id}': {
        get: {
          tags: ['Web Announcements'],
          summary: 'Render announcement detail view',
          description: 'Dispatches to AnnouncementController.show() to render an HTML presentation card for the specified announcement.',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Numeric announcement identifier',
            schema: { type: 'integer', example: 1 }
          }],
          responses: {
            '200': { description: 'Rendered HTML detail page' },
            '404': { description: 'HTML error page if announcement not found' }
          }
        }
      },
      '/announcements/{id}/edit': {
        get: {
          tags: ['Web Announcements'],
          summary: 'Render announcement edit form view',
          description: 'Dispatches to AnnouncementController.edit() to render a pre-populated HTML edit form for modifying the announcement.',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Numeric announcement identifier',
            schema: { type: 'integer', example: 1 }
          }],
          responses: {
            '200': { description: 'Rendered HTML edit form view' },
            '404': { description: 'HTML error page if announcement not found' }
          }
        }
      },
      '/announcements/{id}/update': {
        post: {
          tags: ['Web Announcements'],
          summary: 'Submit web form to update an announcement',
          description: 'Dispatches to AnnouncementController.update() to process browser form updates and redirect to /announcements/{id}.',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Numeric announcement identifier',
            schema: { type: 'integer', example: 1 }
          }],
          requestBody: {
            required: true,
            content: {
              'application/x-www-form-urlencoded': { schema: { $ref: '#/components/schemas/AnnouncementPatch' } },
              'multipart/form-data': { schema: { $ref: '#/components/schemas/AnnouncementPatch' } }
            }
          },
          responses: {
            '302': { description: 'Redirects to /announcements/{id} detail view upon update' },
            '400': { description: 'HTML error page on update failure' }
          }
        }
      },
      '/announcements/{id}/delete': {
        post: {
          tags: ['Web Announcements'],
          summary: 'Web form action to delete an announcement',
          description: 'Dispatches to AnnouncementController.destroy() to delete the announcement and redirect to /announcements.',
          parameters: [{
            name: 'id',
            in: 'path',
            required: true,
            description: 'Numeric announcement identifier',
            schema: { type: 'integer', example: 1 }
          }],
          responses: {
            '302': { description: 'Redirects to /announcements management interface upon deletion' },
            '404': { description: 'HTML error page if announcement not found' }
          }
        }
      },
      '/api/users/register/send-code': {
        post: { tags: ['Auth'], summary: 'Send a 6-digit verification code to an e-mail address (via Mailtrap)',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email'], properties: { email: { type: 'string', format: 'email' } } } } } },
          responses: { '200': { description: 'Code sent' }, '400': { description: 'Invalid e-mail' }, '409': { description: 'E-mail already registered' } } }
      },
      '/api/users/register': {
        post: { tags: ['Auth'], summary: 'Create an account (requires the e-mailed code)',
          requestBody: { required: true, content: { 'application/json': { schema: { allOf: [{ $ref: '#/components/schemas/UserInput' }, { type: 'object', required: ['password', 'code'], properties: { code: { type: 'string', example: '123456' } } }] } } } },
          responses: { '201': { description: 'Account created, session cookie set' }, '400': { description: 'Validation error or wrong/expired code' } } }
      },
      '/api/users/login': {
        post: { tags: ['Auth'], summary: 'Log in with e-mail and password',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', format: 'password' }, remember: { type: 'boolean' } } } } } },
          responses: { '200': { description: 'Logged in, HttpOnly session cookie set' }, '401': { description: 'Invalid credentials' } } }
      },
      '/api/users/logout': { post: { tags: ['Auth'], summary: 'Clear the session cookie', responses: { '200': { description: 'Logged out' } } } },
      '/api/users/me': { get: { tags: ['Auth'], summary: 'Current session user and profile', responses: { '200': { description: 'Session user' }, '401': { description: 'Not logged in' } } } },
      '/api/users/forgot-password': {
        post: { tags: ['Auth'], summary: 'E-mail a password reset code',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email'], properties: { email: { type: 'string', format: 'email' } } } } } },
          responses: { '200': { description: 'Generic response (does not reveal whether the account exists)' } } }
      },
      '/api/users/reset-password': {
        post: { tags: ['Auth'], summary: 'Set a new password with the e-mailed code',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email', 'code', 'password'], properties: { email: { type: 'string', format: 'email' }, code: { type: 'string' }, password: { type: 'string', format: 'password' } } } } } },
          responses: { '200': { description: 'Password updated' }, '400': { description: 'Wrong or expired code' } } }
      },
      '/api/users/me/email-code': {
        post: { tags: ['Auth'], summary: 'E-mail a code to the address the signed-in member wants to switch to',
          description: 'A member changes `email` with `PATCH /api/users/{id}` only by also sending `emailCode`, the code mailed here. Without it the update returns `400` with `code: "email_code_required"`. Admins correct other records without a code. OAuth sign-in links accounts by e-mail, so an unproven address would let someone take over another person\'s sign-in.',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email'], properties: { email: { type: 'string', format: 'email' } } } } } },
          responses: { '200': { description: 'Code sent, valid for 10 minutes' }, '400': { description: 'Invalid address' }, '401': { description: 'Login required' }, '409': { description: 'Address already used' }, '429': { description: 'Too many codes' }, '503': { description: 'Mail could not be sent' } } }
      },
      '/api/auth/providers': { get: { tags: ['Auth'], summary: 'Which social login providers (Google, GitHub) are configured', responses: { '200': { description: 'Provider availability map' } } } },
      '/api/jobs': {
        get: { tags: ['Jobs'], summary: 'List job postings (public)', responses: { '200': { description: 'Job list', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, data: { type: 'array', items: { $ref: '#/components/schemas/JobPosting' } } } } } } } } },
        post: { tags: ['Jobs'], summary: 'Create a job posting (coordinator/admin)',
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/JobPosting' } } } },
          responses: { '201': { description: 'Created' }, '400': { description: 'Validation error' }, '401': { description: 'Login required' }, '403': { description: 'Staff only' } } }
      },
      '/api/jobs/{id}': {
        get: { tags: ['Jobs'], summary: 'Get one job posting (public)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Job', content: { 'application/json': { schema: { $ref: '#/components/schemas/JobPosting' } } } }, '404': { description: 'Not found' } } },
        put: { tags: ['Jobs'], summary: 'Replace a job posting (coordinator/admin)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/JobPosting' } } } }, responses: { '200': { description: 'Updated' }, '403': { description: 'Staff only' } } },
        patch: { tags: ['Jobs'], summary: 'Partially update a job posting (coordinator/admin)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/JobPosting' } } } }, responses: { '200': { description: 'Updated' }, '403': { description: 'Staff only' } } },
        delete: { tags: ['Jobs'], summary: 'Delete a job posting (admin)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Deleted' }, '403': { description: 'Admin only' } } }
      },
      '/api/jobs/{id}/apply': {
        post: { tags: ['Jobs'], summary: 'Apply to a job as the logged-in user', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
          requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { resume_url: { type: 'string' }, cover_letter: { type: 'string' } } } } } },
          responses: { '201': { description: 'Application submitted' }, '401': { description: 'Login required' }, '409': { description: 'Already applied' } } }
      },
      '/api/applications': {
        get: { tags: ['Applications'], summary: 'List applications (alumni see their own, staff see all)', responses: { '200': { description: 'Application list', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, data: { type: 'array', items: { $ref: '#/components/schemas/Application' } } } } } } }, '401': { description: 'Login required' } } },
        post: { tags: ['Applications'], summary: 'Submit an application',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['job_id'], properties: { job_id: { type: 'string', format: 'uuid' }, resume_url: { type: 'string' }, cover_letter: { type: 'string' } } } } } },
          responses: { '201': { description: 'Created' }, '401': { description: 'Login required' }, '409': { description: 'Already applied' } } }
      },
      '/api/applications/{id}': {
        get: { tags: ['Applications'], summary: 'Get one application (owner or staff)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Application', content: { 'application/json': { schema: { $ref: '#/components/schemas/Application' } } } }, '403': { description: 'Not the owner' } } },
        put: { tags: ['Applications'], summary: 'Review an application: status/notes (coordinator/admin)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { status: { type: 'string' }, notes: { type: 'string' } } } } } }, responses: { '200': { description: 'Updated' }, '403': { description: 'Staff only' } } },
        patch: { tags: ['Applications'], summary: 'Partially update an application (coordinator/admin)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Updated' }, '403': { description: 'Staff only' } } },
        delete: { tags: ['Applications'], summary: 'Withdraw/delete an application (owner or admin)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Deleted' }, '403': { description: 'Not the owner' } } }
      },
      '/api/health': {
        get: {
          tags: ['Health'],
          summary: 'System health and telemetry status',
          description: 'Guests get status and timestamp only. For administrators it also returns real-time CPU per-core load, RAM usage, process metrics, OS telemetry, and server uptime. Classifies status as healthy, warning, or critical.',
          responses: {
            '200': {
              description: 'System health report',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      status: { type: 'string', enum: ['healthy', 'warning', 'critical'], example: 'healthy' },
                      timestamp: { type: 'string', format: 'date-time' },
                      checks: { type: 'array', items: { type: 'object' } },
                      server: { type: 'object' },
                      system: { type: 'object' },
                      memory: { type: 'object' },
                      cpu: { type: 'object' },
                      runtime: { type: 'object' }
                    }
                  }
                }
              }
            }
          }
        }
      },
      '/hello/{name}': {
        get: {
          tags: ['Utility'],
          summary: 'Greeting endpoint',
          description: 'Returns a greeting string parameterized with the supplied name.',
          parameters: [{
            name: 'name',
            in: 'path',
            required: true,
            description: 'Name to greet',
            schema: { type: 'string', example: 'Mehmet' }
          }],
          responses: {
            '200': {
              description: 'Greeting response',
              content: { 'text/plain': { schema: { type: 'string', example: 'Hello,Mehmet!' } } }
            }
          }
        }
      },
      '/sum/{number1}/{number2}': {
        get: {
          tags: ['Utility'],
          summary: 'Addition utility',
          description: 'Returns the numerical sum of two numbers provided as path parameters.',
          parameters: [
            {
              name: 'number1',
              in: 'path',
              required: true,
              description: 'First number',
              schema: { type: 'number', example: 5 }
            },
            {
              name: 'number2',
              in: 'path',
              required: true,
              description: 'Second number',
              schema: { type: 'number', example: 3 }
            }
          ],
          responses: {
            '200': {
              description: 'Summation result',
              content: { 'text/plain': { schema: { type: 'string', example: '8' } } }
            }
          }
        }
      },
      '/': {
        get: {
          tags: ['Pages'],
          summary: 'Application landing page',
          description: 'Serves the Alumni Tracker landing page view (index.html).',
          responses: { '200': { description: 'Landing page HTML' } }
        }
      },
      '/about': {
        get: {
          tags: ['Pages'],
          summary: 'About information page',
          description: 'Serves the institutional academic about page view (about.html).',
          responses: { '200': { description: 'About page HTML' } }
        }
      },
      '/alumni': {
        get: {
          tags: ['Pages'],
          summary: 'Alumni directory dashboard',
          description: 'Serves the interactive alumni directory dashboard view (alumni.html).',
          responses: { '200': { description: 'Alumni directory HTML' } }
        }
      },
      '/api/exports/alumni.{format}': {
        get: {
          tags: ['Exports'],
          summary: 'Export the alumni directory as CSV or PDF',
          description: 'Downloads the alumni directory as a file. Requires an admin or coordinator session (cookie or Bearer token). CSV has every profile field with a UTF-8 BOM; PDF is a landscape A4 table with the main columns. Filters match GET /api/users.',
          parameters: [
            { name: 'format', in: 'path', required: true, schema: { type: 'string', enum: ['csv', 'pdf'] } },
            { name: 'q', in: 'query', required: false, description: 'Keyword search across name, email, company, title and department', schema: { type: 'string' } },
            { name: 'department', in: 'query', required: false, schema: { type: 'string', example: 'Computer Engineering' } },
            { name: 'graduationYear', in: 'query', required: false, schema: { type: 'integer', example: 2020 } },
            { name: 'skill', in: 'query', required: false, schema: { type: 'string', example: 'Python' } },
            { name: 'delimiter', in: 'query', required: false, description: 'CSV only. `semicolon` gives ; separated output for Turkish-locale Excel', schema: { type: 'string', enum: ['comma', 'semicolon'] } }
          ],
          responses: {
            '200': {
              description: 'File download (Content-Disposition: attachment)',
              content: {
                'text/csv': { schema: { type: 'string' } },
                'application/pdf': { schema: { type: 'string', format: 'binary' } }
              }
            },
            '400': { description: 'Unsupported format' },
            '401': { description: 'Not signed in' },
            '403': { description: 'Signed in, but not admin or coordinator' }
          }
        }
      },
      '/api/exports/applications.{format}': {
        get: {
          tags: ['Exports'],
          summary: 'Export job applications as CSV or PDF',
          description: 'Downloads job applications joined with job posting and applicant profile. Requires an admin or coordinator session. Filters match GET /api/applications.',
          parameters: [
            { name: 'format', in: 'path', required: true, schema: { type: 'string', enum: ['csv', 'pdf'] } },
            { name: 'jobId', in: 'query', required: false, schema: { type: 'string', format: 'uuid' } },
            { name: 'applicantId', in: 'query', required: false, schema: { type: 'string', format: 'uuid' } },
            { name: 'status', in: 'query', required: false, schema: { type: 'string', enum: ['submitted', 'under_review', 'shortlisted', 'interview_scheduled', 'rejected', 'accepted', 'withdrawn'] } },
            { name: 'search', in: 'query', required: false, description: 'Keyword search across job title, company, applicant name and email', schema: { type: 'string' } },
            { name: 'delimiter', in: 'query', required: false, description: 'CSV only', schema: { type: 'string', enum: ['comma', 'semicolon'] } }
          ],
          responses: {
            '200': {
              description: 'File download (Content-Disposition: attachment)',
              content: {
                'text/csv': { schema: { type: 'string' } },
                'application/pdf': { schema: { type: 'string', format: 'binary' } }
              }
            },
            '400': { description: 'Unsupported format' },
            '401': { description: 'Not signed in' },
            '403': { description: 'Signed in, but not admin or coordinator' }
          }
        }
      }
    }
  },
  apis: []
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
