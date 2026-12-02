@echo off
chcp 65001 >nul
cd /d "%~dp0site"
echo ============================================
echo   正在启动本地网站 http://localhost:8000
echo   关闭这个「本地网站服务」小窗口 = 停止网站
echo ============================================
where python >nul 2>nul
if errorlevel 1 (
  echo [缺少 Python] 请先安装 Python 3 并勾选 Add to PATH
  echo 或改用：npx serve site
  pause
  exit /b
)
start "本地网站服务" /min cmd /c "python -m http.server 8000"
timeout /t 2 >nul
start "" "http://localhost:8000/index.html"
echo 浏览器已打开。若没自动打开，手动访问 http://localhost:8000/index.html
echo 记得在「设置 - 锁屏/桌面消息提醒」里点 ① 允许通知权限。
pause
