#!/usr/bin/env bash
set -euo pipefail

PORT="${1:-5000}"
FRONTEND_PORT="${2:-5173}"
FORWARD_URL="http://127.0.0.1:${PORT}/api/stripe/webhook"
ENV_FILE=".env"
BACKEND_PID=""
FRONTEND_PID=""

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${PROJECT_ROOT}"

if [[ ! -f "app.py" || ! -d "backend" ]]; then
  echo "Could not find project root files (app.py, backend/) at: ${PROJECT_ROOT}"
  exit 1
fi

if ! command -v stripe >/dev/null 2>&1; then
  echo "Stripe CLI is not installed. Install it first: https://docs.stripe.com/stripe-cli"
  exit 1
fi

if ! stripe config --list 2>/dev/null | grep -q "account_id"; then
  echo "Stripe CLI is not authenticated yet. Run: stripe login"
  exit 1
fi

if ! command -v curl >/dev/null 2>&1; then
  echo "curl is required but not found."
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "npm is required but not found. Install Node.js first."
  exit 1
fi

if [[ ! -f "${ENV_FILE}" ]]; then
  if [[ -f ".env.example" ]]; then
    cp .env.example "${ENV_FILE}"
    echo "Created ${ENV_FILE} from .env.example"
  else
    touch "${ENV_FILE}"
    echo "Created empty ${ENV_FILE}"
  fi
fi

echo "Fetching local webhook signing secret from Stripe CLI..."
if ! SECRET="$(stripe listen --print-secret --forward-to "${FORWARD_URL}" 2>&1 | awk '/whsec_/ {print $NF; exit}')"; then
  echo "Could not fetch webhook secret from Stripe CLI output."
  exit 1
fi

if [[ -z "${SECRET}" || "${SECRET}" != whsec_* ]]; then
  echo "Received invalid webhook secret from Stripe CLI: ${SECRET}"
  echo "Run 'stripe login' and try again."
  exit 1
fi

upsert_env_var() {
  local key="$1"
  local value="$2"

  if grep -qE "^${key}=" "${ENV_FILE}"; then
    sed -i.bak "s|^${key}=.*$|${key}=${value}|" "${ENV_FILE}"
  else
    printf "\n%s=%s\n" "${key}" "${value}" >> "${ENV_FILE}"
  fi
  rm -f "${ENV_FILE}.bak"
}

choose_python_cmd() {
  if [[ -x ".venv/bin/python" ]]; then
    echo ".venv/bin/python"
    return
  fi

  if command -v python3 >/dev/null 2>&1; then
    echo "python3"
    return
  fi

  if command -v python >/dev/null 2>&1; then
    echo "python"
    return
  fi

  echo ""
}

cleanup() {
  if [[ -n "${BACKEND_PID}" ]] && kill -0 "${BACKEND_PID}" >/dev/null 2>&1; then
    echo
    echo "Stopping local backend (PID ${BACKEND_PID})..."
    kill "${BACKEND_PID}" >/dev/null 2>&1 || true
  fi

  if [[ -n "${FRONTEND_PID}" ]] && kill -0 "${FRONTEND_PID}" >/dev/null 2>&1; then
    echo "Stopping local frontend (PID ${FRONTEND_PID})..."
    kill "${FRONTEND_PID}" >/dev/null 2>&1 || true
  fi
}

trap cleanup EXIT INT TERM

PYTHON_CMD="$(choose_python_cmd)"
if [[ -z "${PYTHON_CMD}" ]]; then
  echo "Python is not available. Install Python or create .venv first."
  exit 1
fi

echo "Ensuring APP_ENV=development in ${ENV_FILE}"
upsert_env_var "APP_ENV" "development"

echo "Setting local STRIPE_WEBHOOK_SECRET in ${ENV_FILE}"
upsert_env_var "STRIPE_WEBHOOK_SECRET" "${SECRET}"

echo "Using Python command: ${PYTHON_CMD}"
echo "Starting backend on port ${PORT}..."
"${PYTHON_CMD}" app.py >/dev/null 2>&1 &
BACKEND_PID=$!

echo "Waiting for backend health endpoint..."
for _ in $(seq 1 40); do
  if curl -sS "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

if ! curl -sS "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then
  echo "Backend failed to start on port ${PORT}."
  exit 1
fi

if [[ ! -d "web/node_modules" ]]; then
  echo "Installing frontend dependencies (first run only)..."
  (cd web && npm install) >/dev/null
fi

echo "Starting frontend on port ${FRONTEND_PORT}..."
(cd web && npm run dev -- --host 127.0.0.1 --port "${FRONTEND_PORT}") >/dev/null 2>&1 &
FRONTEND_PID=$!

echo "Waiting for frontend..."
for _ in $(seq 1 60); do
  if curl -sS "http://127.0.0.1:${FRONTEND_PORT}" >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

if ! curl -sS "http://127.0.0.1:${FRONTEND_PORT}" >/dev/null 2>&1; then
  echo "Frontend failed to start on port ${FRONTEND_PORT}."
  exit 1
fi

echo "Updated ${ENV_FILE} with STRIPE_WEBHOOK_SECRET=${SECRET}"
echo
echo "Backend is running (PID ${BACKEND_PID})."
echo "Frontend is running (PID ${FRONTEND_PID})."
echo "Local website: http://127.0.0.1:${FRONTEND_PORT}"
echo "Starting Stripe listener and forwarding to ${FORWARD_URL}"
echo "Press Ctrl+C to stop."
echo

exec stripe listen --forward-to "${FORWARD_URL}"
