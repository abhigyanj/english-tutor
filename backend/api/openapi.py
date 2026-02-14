def build_openapi_v1_spec():
    return {
        "openapi": "3.1.0",
        "info": {
            "title": "Tutor Website API",
            "version": "1.0.0",
            "description": "Versioned public API for tutor discovery and session lifecycle.",
        },
        "servers": [{"url": "/api/v1"}],
        "paths": {
            "/health": {
                "get": {
                    "summary": "Health check",
                    "responses": {
                        "200": {
                            "description": "OK",
                        }
                    },
                }
            },
            "/tutors": {
                "get": {
                    "summary": "List tutors",
                    "responses": {"200": {"description": "Tutor list"}},
                },
                "post": {
                    "summary": "Create tutor profile",
                    "requestBody": {
                        "required": True,
                        "content": {
                            "application/json": {
                                "schema": {"$ref": "#/components/schemas/CreateTutorRequest"}
                            }
                        },
                    },
                    "responses": {
                        "201": {"description": "Tutor created"},
                        "400": {"description": "Validation error"},
                    },
                },
            },
            "/create-checkout-session": {
                "post": {
                    "summary": "Create Stripe checkout session",
                    "responses": {
                        "200": {"description": "Checkout URL returned"},
                    },
                }
            },
            "/redeem-session": {
                "post": {
                    "summary": "Redeem purchased session",
                    "requestBody": {
                        "required": True,
                        "content": {
                            "application/json": {
                                "schema": {"$ref": "#/components/schemas/RedeemSessionRequest"}
                            }
                        },
                    },
                    "responses": {
                        "200": {"description": "Redeemed"},
                        "400": {"description": "Validation or business error"},
                    },
                }
            },
            "/complete-session": {
                "post": {
                    "summary": "Complete previously redeemed session",
                    "requestBody": {
                        "required": True,
                        "content": {
                            "application/json": {
                                "schema": {"$ref": "#/components/schemas/CompleteSessionRequest"}
                            }
                        },
                    },
                    "responses": {
                        "200": {"description": "Completed"},
                        "400": {"description": "Validation or business error"},
                    },
                }
            },
            "/session-status/{id}": {
                "get": {
                    "summary": "Get session lifecycle status",
                    "parameters": [
                        {
                            "name": "id",
                            "in": "path",
                            "required": True,
                            "schema": {"type": "string"},
                        }
                    ],
                    "responses": {
                        "200": {"description": "Session status"},
                        "404": {"description": "Not found"},
                    },
                }
            },
            "/jobs/reminders/run": {
                "post": {
                    "summary": "Manually trigger reminder processor",
                    "responses": {
                        "200": {"description": "Reminder job summary"},
                    },
                }
            },
            "/openapi.json": {
                "get": {
                    "summary": "OpenAPI document",
                    "responses": {
                        "200": {"description": "OpenAPI spec"},
                    },
                }
            },
        },
        "components": {
            "schemas": {
                "CreateTutorRequest": {
                    "type": "object",
                    "required": ["name", "timezone", "email", "about", "content", "schedule"],
                    "properties": {
                        "name": {"type": "string"},
                        "timezone": {"type": "string"},
                        "email": {"type": "string"},
                        "about": {"type": "string"},
                        "content": {"type": "string"},
                        "schedule": {"type": "string"},
                    },
                },
                "RedeemSessionRequest": {
                    "type": "object",
                    "required": ["id", "tutor_id", "session_start"],
                    "properties": {
                        "id": {"type": "string"},
                        "tutor_id": {"type": "string"},
                        "notes": {"type": "string"},
                        "session_start": {"type": "string", "format": "date-time"},
                        "timezone_offset_minutes": {"type": "integer"},
                    },
                },
                "CompleteSessionRequest": {
                    "type": "object",
                    "required": ["id"],
                    "properties": {
                        "id": {"type": "string"},
                    },
                },
            }
        },
    }
