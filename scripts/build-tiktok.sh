#!/bin/sh
# Ghép bộ lấy dữ liệu TikTok + phần chạy thành 1 file để dán vào Console (TikTok chặn tải mã từ ngoài)
cd "$(dirname "$0")" && cat tiktok.js tiktok-runner.part.js > tiktok-run.js
