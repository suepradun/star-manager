@echo off
echo Starting Star Manager Web Server...
echo.
echo Access: http://localhost:3000
echo.
echo Features:
echo   - View all starred repositories
echo   - Search and filter repositories
echo   - Manage tags (click to select existing tags)
echo   - Edit notes
echo   - Export to Markdown
echo.
echo Press Ctrl+C to stop server
echo.
node dist/web-server.js
