# Security Policy

## Reporting a vulnerability

Please do not disclose security vulnerabilities in a public issue.

Use the repository's **Security → Report a vulnerability** flow on GitHub. Include the affected route or component, reproduction steps, potential impact, and any suggested mitigation. Avoid including real credentials, production user data, or destructive proof-of-concept payloads.

You can expect an initial acknowledgement within seven days. Confirmed issues will be prioritized according to their impact and exploitability.

## Secrets and test data

- Never commit `.env` files or credentials.
- Use placeholder values from `.env.example`.
- Use Stripe test mode and a non-production database for development.
- Remove or anonymize personal data before attaching logs, screenshots, exports, or database samples.
