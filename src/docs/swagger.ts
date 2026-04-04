import swaggerJsdoc from "swagger-jsdoc";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Finance Dashboard API",
      version: "1.0.0",
      description:
        "Role-based financial records management API. Supports Admin, Analyst, and Viewer roles with JWT authentication.",
    },
    servers: [
      {
        url: "http://localhost:3000/api/v1",
        description: "Local development server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter your JWT token obtained from /login",
        },
      },
      schemas: {
        // ─── Enums ───────────────────────────────────────────────
        Role: {
          type: "string",
          enum: ["ADMIN", "ANALYST", "VIEWER"],
        },
        Status: {
          type: "string",
          enum: ["ACTIVE", "INACTIVE"],
        },
        RecordType: {
          type: "string",
          enum: ["INCOME", "EXPENSE"],
        },

        // ─── User ────────────────────────────────────────────────
        User: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            name: { type: "string" },
            email: { type: "string", format: "email" },
            role: { $ref: "#/components/schemas/Role" },
            status: { $ref: "#/components/schemas/Status" },
            createdAt: { type: "string", format: "date-time" },
          },
        },

        // ─── Record ──────────────────────────────────────────────
        Record: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            userId: { type: "string", format: "uuid" },
            amount: { type: "number" },
            type: { $ref: "#/components/schemas/RecordType" },
            category: { type: "string" },
            date: { type: "string", format: "date-time" },
            description: { type: "string", nullable: true },
            currency: { type: "string", default: "INR" },
            isDeleted: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },

        // ─── Request Bodies ───────────────────────────────────────
        RegisterInput: {
          type: "object",
          required: ["name", "email", "password"],
          properties: {
            name: { type: "string", minLength: 3, example: "Ahmad Khan" },
            email: { type: "string", format: "email", example: "ahmad@example.com" },
            password: {
              type: "string",
              minLength: 8,
              example: "Password123",
              description: "Min 8 chars, at least one uppercase letter",
            },
          },
        },
        LoginInput: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email", example: "admin@finance.com" },
            password: { type: "string", example: "Admin1234" },
          },
        },
        CreateRecordInput: {
          type: "object",
          required: ["amount", "type", "category"],
          properties: {
            amount: { type: "number", minimum: 0.01, example: 5000 },
            type: { $ref: "#/components/schemas/RecordType" },
            category: { type: "string", example: "Salary" },
            date: { type: "string", format: "date", example: "2025-01-15" },
            description: { type: "string", example: "January salary credit" },
            currency: { type: "string", default: "INR", example: "INR" },
          },
        },
        UpdateRoleInput: {
          type: "object",
          required: ["role"],
          properties: {
            role: { $ref: "#/components/schemas/Role" },
          },
        },
        UpdateStatusInput: {
          type: "object",
          required: ["status"],
          properties: {
            status: { $ref: "#/components/schemas/Status" },
          },
        },

        // ─── Responses ────────────────────────────────────────────
        SuccessResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            message: { type: "string" },
            data: { type: "object" },
          },
        },
        ErrorResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string", example: "Error description" },
          },
        },
        ValidationErrorResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string", example: "Validation failed" },
            errors: { type: "object" },
          },
        },
      },
    },

    paths: {
      // ════════════════════════════════════════════════════════════
      // AUTH
      // ════════════════════════════════════════════════════════════
      "/register": {
        post: {
          tags: ["Auth"],
          summary: "Register a new user",
          description: "Creates a new user account with VIEWER role by default.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/RegisterInput" },
              },
            },
          },
          responses: {
            201: {
              description: "Account created successfully",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      success: { type: "boolean", example: true },
                      message: { type: "string", example: "Account created successfully" },
                      data: {
                        type: "object",
                        properties: {
                          user: { $ref: "#/components/schemas/User" },
                          token: { type: "string", example: "eyJhbGci..." },
                        },
                      },
                    },
                  },
                },
              },
            },
            400: { description: "Validation failed", content: { "application/json": { schema: { $ref: "#/components/schemas/ValidationErrorResponse" } } } },
            409: { description: "Email already registered", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },

      "/login": {
        post: {
          tags: ["Auth"],
          summary: "Login and get JWT token",
          description: "Returns a JWT token valid for 24 hours.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/LoginInput" },
              },
            },
          },
          responses: {
            200: {
              description: "Login successful",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      success: { type: "boolean", example: true },
                      data: {
                        type: "object",
                        properties: {
                          token: { type: "string", example: "eyJhbGci..." },
                          user: { $ref: "#/components/schemas/User" },
                        },
                      },
                    },
                  },
                },
              },
            },
            400: { description: "Validation failed", content: { "application/json": { schema: { $ref: "#/components/schemas/ValidationErrorResponse" } } } },
            401: { description: "Invalid credentials", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            403: { description: "Account inactive", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },

      // ════════════════════════════════════════════════════════════
      // USERS
      // ════════════════════════════════════════════════════════════
      "/users": {
        get: {
          tags: ["Users"],
          summary: "Get all users",
          description: "Returns a list of all users. Admin only.",
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: "List of users",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      success: { type: "boolean", example: true },
                      data: { type: "array", items: { $ref: "#/components/schemas/User" } },
                    },
                  },
                },
              },
            },
            401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            403: { description: "Insufficient role", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },

      "/users/{id}": {
        get: {
          tags: ["Users"],
          summary: "Get user by ID",
          description: "Returns a single user by ID. Admin only.",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string", format: "uuid" },
              description: "User UUID",
            },
          ],
          responses: {
            200: {
              description: "User found",
              content: { "application/json": { schema: { type: "object", properties: { success: { type: "boolean" }, data: { $ref: "#/components/schemas/User" } } } } },
            },
            401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            403: { description: "Insufficient role", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            404: { description: "User not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },

      "/users/{id}/role": {
        patch: {
          tags: ["Users"],
          summary: "Update user role",
          description: "Updates the role of a user. Admin only.",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string", format: "uuid" },
            },
          ],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/UpdateRoleInput" } } },
          },
          responses: {
            200: { description: "Role updated", content: { "application/json": { schema: { $ref: "#/components/schemas/SuccessResponse" } } } },
            400: { description: "Invalid role", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            403: { description: "Insufficient role", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },

      "/users/{id}/status": {
        patch: {
          tags: ["Users"],
          summary: "Update user status",
          description: "Activates or deactivates a user account. Admin only.",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string", format: "uuid" },
            },
          ],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/UpdateStatusInput" } } },
          },
          responses: {
            200: { description: "Status updated", content: { "application/json": { schema: { $ref: "#/components/schemas/SuccessResponse" } } } },
            400: { description: "Invalid status", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            403: { description: "Insufficient role", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },

      // ════════════════════════════════════════════════════════════
      // RECORDS
      // ════════════════════════════════════════════════════════════
      "/records": {
        post: {
          tags: ["Records"],
          summary: "Create a financial record",
          description: "Creates a new income or expense record. Admin and Analyst only.",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/CreateRecordInput" } } },
          },
          responses: {
            201: {
              description: "Record created",
              content: { "application/json": { schema: { type: "object", properties: { success: { type: "boolean" }, data: { $ref: "#/components/schemas/Record" } } } } },
            },
            400: { description: "Validation failed", content: { "application/json": { schema: { $ref: "#/components/schemas/ValidationErrorResponse" } } } },
            401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            403: { description: "Insufficient role", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
        get: {
          tags: ["Records"],
          summary: "Get all records",
          description: "Returns paginated records with optional filters. Admin sees all records. Analyst and Viewer see only their own.",
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: "type", in: "query", schema: { $ref: "#/components/schemas/RecordType" }, description: "Filter by record type" },
            { name: "category", in: "query", schema: { type: "string" }, description: "Filter by exact category name" },
            { name: "search", in: "query", schema: { type: "string" }, description: "Search across category and description (case-insensitive)" },
            { name: "from", in: "query", schema: { type: "string", format: "date" }, description: "Filter records from this date", example: "2025-01-01" },
            { name: "to", in: "query", schema: { type: "string", format: "date" }, description: "Filter records up to this date", example: "2025-01-31" },
            { name: "page", in: "query", schema: { type: "integer", default: 1 }, description: "Page number" },
            { name: "limit", in: "query", schema: { type: "integer", default: 10 }, description: "Results per page" },
          ],
          responses: {
            200: {
              description: "Paginated list of records",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      success: { type: "boolean" },
                      page: { type: "integer" },
                      limit: { type: "integer" },
                      data: { type: "array", items: { $ref: "#/components/schemas/Record" } },
                    },
                  },
                },
              },
            },
            401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },

      "/records/{id}": {
        get: {
          tags: ["Records"],
          summary: "Get record by ID",
          description: "Returns a single record. Non-admin users can only access their own records.",
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" }, description: "Record UUID" },
          ],
          responses: {
            200: { description: "Record found", content: { "application/json": { schema: { type: "object", properties: { success: { type: "boolean" }, data: { $ref: "#/components/schemas/Record" } } } } } },
            401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            403: { description: "Access denied — record belongs to another user", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            404: { description: "Record not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
        patch: {
          tags: ["Records"],
          summary: "Update a record",
          description: "Updates a financial record. Admin can update any record. Analyst can only update their own.",
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    amount: { type: "number", example: 6000 },
                    category: { type: "string", example: "Freelance" },
                    description: { type: "string", example: "Updated description" },
                    type: { $ref: "#/components/schemas/RecordType" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "Record updated", content: { "application/json": { schema: { type: "object", properties: { success: { type: "boolean" }, data: { $ref: "#/components/schemas/Record" } } } } } },
            401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            403: { description: "Access denied", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            404: { description: "Record not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
        delete: {
          tags: ["Records"],
          summary: "Soft delete a record",
          description: "Marks a record as deleted. Record is not removed from database. Admin only.",
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
          ],
          responses: {
            200: { description: "Record deleted", content: { "application/json": { schema: { $ref: "#/components/schemas/SuccessResponse" } } } },
            401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            403: { description: "Insufficient role", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            404: { description: "Record not found or already deleted", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },

      // ════════════════════════════════════════════════════════════
      // DASHBOARD
      // ════════════════════════════════════════════════════════════
      "/dashboard/summary": {
        get: {
          tags: ["Dashboard"],
          summary: "Get financial summary",
          description: "Returns total income, total expenses, and net balance. Admin sees platform-wide data. Others see their own.",
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: "Summary data",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      success: { type: "boolean", example: true },
                      data: {
                        type: "object",
                        properties: {
                          totalIncome: { type: "number", example: 50000 },
                          totalExpense: { type: "number", example: 12000 },
                          netBalance: { type: "number", example: 38000 },
                        },
                      },
                    },
                  },
                },
              },
            },
            401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },

      "/dashboard/by-category": {
        get: {
          tags: ["Dashboard"],
          summary: "Get totals by category",
          description: "Returns income and expense totals grouped by category and type.",
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: "Category breakdown",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      success: { type: "boolean" },
                      data: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            category: { type: "string", example: "Salary" },
                            type: { $ref: "#/components/schemas/RecordType" },
                            _sum: {
                              type: "object",
                              properties: {
                                amount: { type: "number", example: 50000 },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },

      "/dashboard/trends": {
        get: {
          tags: ["Dashboard"],
          summary: "Get monthly trends",
          description: "Returns income and expense totals grouped by month in YYYY-MM format.",
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: "Monthly trend data",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      success: { type: "boolean" },
                      data: {
                        type: "object",
                        additionalProperties: {
                          type: "object",
                          properties: {
                            income: { type: "number", example: 50000 },
                            expense: { type: "number", example: 12000 },
                          },
                        },
                        example: {
                          "2025-01": { income: 50000, expense: 12000 },
                          "2025-02": { income: 45000, expense: 9000 },
                        },
                      },
                    },
                  },
                },
              },
            },
            401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },

      "/dashboard/recent": {
        get: {
          tags: ["Dashboard"],
          summary: "Get recent transactions",
          description: "Returns the last N transactions ordered by date descending.",
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: "limit", in: "query", schema: { type: "integer", default: 5 }, description: "Number of recent records to return" },
          ],
          responses: {
            200: {
              description: "Recent transactions",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      success: { type: "boolean" },
                      data: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            id: { type: "string", format: "uuid" },
                            amount: { type: "number" },
                            type: { $ref: "#/components/schemas/RecordType" },
                            category: { type: "string" },
                            date: { type: "string", format: "date-time" },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },
    },
  },
  apis: [],
};

export const swaggerSpec = swaggerJsdoc(options);