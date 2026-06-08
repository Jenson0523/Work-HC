#!/bin/bash
# ============================================================
# 助企腾飞 · 服务器环境一键安装脚本（Ubuntu 20.04 / 22.04）
# 用法：上传到服务器后执行  sudo bash deploy.sh
# 装：Node 20 + MySQL 8 + Nginx + PM2 + Certbot
# 装完后按《部署指南.md》继续：建库 → 填.env → init-db → pm2 → nginx → ssl
# ============================================================
set -e
echo "====== 助企腾飞 环境安装开始 ======"

# 1) Node.js 20
if ! command -v node &>/dev/null; then
  echo "[1/5] 安装 Node.js 20 ..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
else
  echo "[1/5] Node 已装: $(node -v)"
fi

# 2) MySQL 8
if ! command -v mysql &>/dev/null; then
  echo "[2/5] 安装 MySQL ..."
  sudo apt-get update && sudo apt-get install -y mysql-server
  sudo systemctl enable mysql && sudo systemctl start mysql
  echo "  ⚠️ 装完请手动执行 sudo mysql_secure_installation 设置 root 密码"
else
  echo "[2/5] MySQL 已装"
fi

# 3) Nginx
if ! command -v nginx &>/dev/null; then
  echo "[3/5] 安装 Nginx ..."
  sudo apt-get install -y nginx
  sudo systemctl enable nginx && sudo systemctl start nginx
else
  echo "[3/5] Nginx 已装"
fi

# 4) PM2
if ! command -v pm2 &>/dev/null; then
  echo "[4/5] 安装 PM2 ..."
  sudo npm install -g pm2
else
  echo "[4/5] PM2 已装"
fi

# 5) Certbot（Let's Encrypt 免费 SSL）
if ! command -v certbot &>/dev/null; then
  echo "[5/5] 安装 Certbot ..."
  sudo apt-get install -y certbot python3-certbot-nginx
else
  echo "[5/5] Certbot 已装"
fi

echo ""
echo "====== 环境安装完成 ======"
echo "node: $(node -v)   npm: $(npm -v)"
echo "下一步请看《部署指南.md》"
