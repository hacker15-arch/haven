@echo off

start cmd /k "cd artifacts\api-server ; npm run dev"

timeout /t 5 >nul

start cmd /k "cd artifacts\property-platform ; npm run dev"