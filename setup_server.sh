#!/bin/bash

# ==============================================================================
# AWS Lightsail Server Setup Script for massEPA Admin
# Run this script as root: sudo ./setup_server.sh
# ==============================================================================

# Ensure script is run as root
if [ "$EUID" -ne 0 ]; then
  echo "Error: Please run this script with sudo."
  exit 1
fi

set -e # Exit immediately if a command exits with a non-zero status

APP_DIR="/var/www/mepa-admin"
echo "=== Starting Server Bootstrap for massEPA Admin ==="
echo "Application directory: $APP_DIR"

# 1. Update package lists
echo "--> Updating system packages..."
apt-get update -y
apt-get upgrade -y

# 2. Install essential system dependencies
echo "--> Installing build essentials, python, nginx, and git..."
apt-get install -y build-essential python3 python3-pip python3-venv git curl nginx

# 3. Install Node.js (LTS Version 18)
echo "--> Installing Node.js 18..."
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt-get install -y nodejs

# Verify installations
echo "System versions:"
echo "Python: $(python3 --version)"
echo "Node: $(node --version)"
echo "NPM: $(npm --version)"
echo "Nginx: $(nginx -v 2>&1)"

# 4. Configure Python Virtual Environment for backend
echo "--> Setting up Python Virtual Environment..."
cd "$APP_DIR/backend"
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
if [ -f "requirements.txt" ]; then
  pip install -r requirements.txt
else
  echo "[WARNING] requirements.txt not found!"
fi
deactivate

# 5. Build Frontend Assets & Install Node dependencies
echo "--> Installing npm dependencies and building frontend..."
cd "$APP_DIR"
npm install
npm run build

# 6. Create Systemd Service for Backend
echo "--> Creating Systemd service for Backend API (port 8000)..."
cat <<EOF > /etc/systemd/system/mepa-backend.service
[Unit]
Description=massEPA Backend Service (FastAPI)
After=network.target

[Service]
User=ubuntu
WorkingDirectory=$APP_DIR/backend
ExecStart=$APP_DIR/backend/venv/bin/python run.py
Restart=always
Environment=PORT=8000

[Install]
WantedBy=multi-user.target
EOF

# 7. Create Systemd Service for Frontend Server
echo "--> Creating Systemd service for Frontend proxy server (port 3001)..."
cat <<EOF > /etc/systemd/system/mepa-frontend.service
[Unit]
Description=massEPA Frontend Express Service
After=network.target

[Service]
User=ubuntu
WorkingDirectory=$APP_DIR
ExecStart=/usr/bin/node dist/server.cjs
Restart=always
Environment=NODE_ENV=production
Environment=PORT=3001
Environment=BACKEND_URL=http://127.0.0.1:8000

[Install]
WantedBy=multi-user.target
EOF

# 8. Configure Nginx Reverse Proxy
echo "--> Configuring Nginx reverse proxy..."
rm -f /etc/nginx/sites-enabled/default

cat <<EOF > /etc/nginx/sites-available/mepa-admin
server {
    listen 80;
    listen [::]:80;
    server_name _; # Responds to all IP/domain hosts

    client_max_body_size 20M;

    # Proxy api calls directly to backend
    location /api/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    # Proxy all other static/frontend traffic
    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF

ln -sf /etc/nginx/sites-available/mepa-admin /etc/nginx/sites-enabled/

# 9. Reload Systemd, Enable and Start services
echo "--> Starting backend, frontend, and nginx services..."
systemctl daemon-reload

systemctl enable mepa-backend
systemctl restart mepa-backend

systemctl enable mepa-frontend
systemctl restart mepa-frontend

systemctl restart nginx

echo "=== Setup complete! massEPA Admin is now running and proxied via Nginx. ==="
