# AWS Lightsail & PostgreSQL Deployment Guide

This guide provides clear, step-by-step instructions for deploying the **massEPA Admin** application on **AWS Lightsail** and connecting it to a high-performance **PostgreSQL** database (either AWS Lightsail Managed Database or AWS RDS).

---

## 1. Prerequisites
- An active AWS Account.
- Access to AWS Lightsail Console.
- SSH client (or you can use the built-in Lightsail web SSH client).
- The database migration script ([migrate_sqlite_to_pg.py](file:///m:/mEPA/mEpaAdmin/backend/migrate_sqlite_to_pg.py)) downloaded to your local computer.

---

## 2. Step 1: Provision the AWS Lightsail Instance

1. Open the [AWS Lightsail Console](https://lightsail.aws.amazon.com/).
2. Click **Create instance**.
3. Choose the **Instance location** nearest to your users (e.g., Frankfurt/Ireland for Europe).
4. Select the platform: **Linux/Unix**.
5. Select the blueprint: **OS Only** -> **Ubuntu 22.04 LTS**.
6. Select your Instance Plan:
   - **Recommended:** **$12 USD/month plan** (2 GB RAM, 1 vCPU, 60 GB SSD). 
   - *Note: Vite requires at least 2 GB of RAM during production compilation (`npm run build`).*
7. Name your instance (e.g., `mEPA-Admin-Server`).
8. Click **Create instance**.

### Configure Network & Firewall Rules:
1. Once the instance is running, click on it and select the **Networking** tab.
2. Under **Public IP**, click **Create static IP**. Attach it to your instance. This ensures your server IP doesn't change when restarted.
3. Scroll down to **IPv4 Firewall**. Add the following rules:
   - **SSH (Port 22):** Restricted to your IP address (recommended) or set to Anywhere.
   - **HTTP (Port 80):** Restrict to Anywhere.
   - **HTTPS (Port 443):** Restrict to Anywhere.
   - **Custom TCP (Port 8000):** Only needed for direct backend troubleshooting (otherwise handled via reverse proxy).

---

## 3. Step 2: Configure the PostgreSQL Database

You have two excellent choices for hosting PostgreSQL on AWS:

### Option A: AWS Lightsail Managed Database (Recommended for simplicity)
1. In the Lightsail console, click the **Databases** tab, then **Create database**.
2. Select **PostgreSQL 14** (or latest).
3. Choose the **Standard** size ($15/month tier provides dedicated resources).
4. Name your database (e.g., `mepa-db`).
5. Click **Create database**.
6. **VPC Peering (Critical):** 
   - Go to Lightsail Account Settings -> **Advanced** tab.
   - Enable VPC Peering for your region. This allows your server instance to access the managed database with ultra-low latency without exposing the database to the public internet.

### Option B: AWS RDS PostgreSQL (Recommended for scaling)
1. Go to the AWS RDS console.
2. Click **Create database**. Choose **Standard create** -> **PostgreSQL**.
3. Choose the **Free Tier** or **Production** template (e.g., `db.t4g.micro` or `db.t4g.small`).
4. Enter your DB credentials (make sure to store them safely).
5. Under **Connectivity**, place it in your default VPC.
6. Make sure **Public Access** is set to **No**.
7. Set up VPC Peering between the default Lightsail VPC and your RDS VPC to allow communication.

*Save the following credentials from your database:*
- **Host / Endpoint** (e.g., `db-xxxx.c12345.eu-west-1.rds.amazonaws.com` or Lightsail endpoint)
- **Port** (Default: `5432`)
- **Username** (e.g., `postgres` or `dbuser`)
- **Password**
- **Database Name** (e.g., `mepa_admin`)

---

## 4. Step 3: Run the Database Migration

Before setting up the server, run the migration script locally to copy the existing SQLite database data (including the `ep-online` table with 61k+ rows) to your new AWS PostgreSQL instance.

1. Ensure the PostgreSQL database is reachable from your local machine (you may temporarily need to enable public accessibility or whitelist your home IP in the database security group).
2. Configure your database connection string:
   ```env
   DATABASE_URL=postgresql://[USERNAME]:[PASSWORD]@[HOST]:5432/[DB_NAME]
   ```
3. Run the migration script from your local workspace:
   ```bash
   python backend/migrate_sqlite_to_pg.py
   ```
4. Verify that the table schema is created and all 61,525 rows in `ep-online` are fully migrated.
5. If you temporarily enabled public access to the DB, disable it now to secure the database.

---

## 5. Step 4: Deploy the Application with Automation

The script `setup_server.sh` is provided in the repository to automate installation of Nginx, Node.js, Python, PM2, system dependencies, virtual environments, and Systemd unit files.

### Copy Files & Config to Server:

Since you do not have a Git repository, you should copy the application files directly from your local machine to the server.

> [!WARNING]
> Do NOT upload the `node_modules`, `backend/venv`, or `dist` directories. These contain platform-specific binaries and built files that are optimized for your local machine, and uploading them will be extremely slow. The server setup script will automatically install dependencies and build the app directly on the server.

#### Step A: Prepare Directory on the Server
Connect to your Lightsail server via SSH and run:
```bash
sudo mkdir -p /var/www/mepa-admin
sudo chown -R ubuntu:ubuntu /var/www/mepa-admin
```

#### Step B: Transfer Files (Choose Option 1 or Option 2)

##### Option 1: Use an SFTP Client (Recommended & Easiest)
1. Download and open a visual SFTP client like **WinSCP** or **FileZilla**.
2. Set up a connection:
   - **Protocol:** SFTP
   - **Host name:** Your Lightsail Static IP
   - **Port:** `22`
   - **User name:** `ubuntu`
   - **Private key:** Select your Lightsail `.pem` key file (WinSCP can auto-convert it to `.ppk` format).
3. Connect and navigate to `/var/www/mepa-admin` on the remote server.
4. Drag and drop all files and folders from your local `M:\mEPA\mEpaAdmin` folder to the remote folder.
5. **Remember to exclude / skip uploading** the `node_modules`, `dist`, and `backend/venv` directories.

##### Option 2: Use SCP command line (PowerShell on your local machine)
Run this command from your local PowerShell terminal inside `M:\mEPA\mEpaAdmin` (replace the path to your `.pem` key and static IP):
```powershell
scp -i "C:\path\to\your-lightsail-key.pem" -r (Get-ChildItem -Path . -Exclude node_modules,venv,dist) ubuntu@<YOUR_STATIC_IP>:/var/www/mepa-admin/
```

---

#### Step C: Create the Production Environment Configuration files on the server:

#### Create backend `.env` (`/var/www/mepa-admin/backend/.env`):
```env
DATABASE_URL=postgresql://[DB_USER]:[DB_PASSWORD]@[DB_HOST]:5432/[DB_NAME]
SECRET_KEY=<YOUR_GENERATED_SECRET_KEY>
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=480
ALLOWED_ORIGINS=http://localhost:3001,http://YOUR_STATIC_IP,http://YOUR_DOMAIN.com
```

#### Create frontend `.env` (`/var/www/mepa-admin/.env`):
```env
PORT=3001
BACKEND_URL=http://127.0.0.1:8000
NODE_ENV=production
```

---

## 6. Step 5: Run the Server Setup Script

1. Make the script executable:
   ```bash
   chmod +x /var/www/mepa-admin/setup_server.sh
   ```
2. Execute the setup script:
   ```bash
   sudo /var/www/mepa-admin/setup_server.sh
   ```
3. The script will:
   - Install system updates.
   - Install Python 3, Node.js (v18+), Nginx, and git.
   - Set up the Python virtual environment and install requirements.
   - Setup a `systemd` daemon to run the Python backend API under port `8000`.
   - Build the frontend Vite application assets.
   - Setup a `systemd` service to run the Express proxy server on port `3001`.
   - Configure Nginx to forward HTTP traffic (port 80) to the Express frontend (port 3001).

---

## 7. Step 6: Configure Domain & SSL (Optional but Recommended)

Once the server is running, configure Let's Encrypt for automatic HTTPS:
1. Ensure your domain name (e.g. `mepa.example.com`) is pointing to your static Lightsail IP in your DNS dashboard.
2. Install Certbot:
   ```bash
   sudo apt install -y certbot python3-certbot-nginx
   ```
3. Request SSL certificate:
   ```bash
   sudo certbot --nginx -d mepa.example.com
   ```
4. Follow the prompt to enable automatic redirection to HTTPS. Nginx configuration will be updated automatically.

---

## 8. Step 7: Troubleshooting and Status Verification

Check system service status on the server:

- **Check Backend status:**
  ```bash
  sudo systemctl status mepa-backend
  ```
- **Check Frontend status:**
  ```bash
  sudo systemctl status mepa-frontend
  ```
- **Check Nginx status:**
  ```bash
  sudo systemctl status nginx
  ```
- **Check Backend Logs:**
  ```bash
  journalctl -u mepa-backend -f
  ```
- **Check Frontend Logs:**
  ```bash
  journalctl -u mepa-frontend -f
  ```
