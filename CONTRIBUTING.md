# Contributing

Thanks for helping improve Tutor Website.

## Before opening a change

1. Search the existing issues and pull requests.
2. Open an issue for substantial product or architecture changes so the approach can be discussed first.
3. Never commit `.env` files, credentials, production data, or exported user information.

## Local setup

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env

cd web
npm install
npm run dev
```

Run the Flask backend from another terminal:

```bash
source .venv/bin/activate
python app.py
```

## Checks

Before submitting a pull request, run:

```bash
cd web
npm run lint
npm run build
```

If your change affects the backend, also exercise the relevant API locally with `APP_ENV=testing` or a non-production database.

## Pull requests

- Keep each pull request focused on one coherent change.
- Explain what changed, why, and how it was verified.
- Add or update documentation when behavior or configuration changes.
- Do not include generated frontend builds, virtual environments, or dependency folders.
