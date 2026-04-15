@echo off
title Galaxy System Pro - Terminal Host
color 0b

echo =======================================================
echo          Galaxy System Pro - Discord Bot Host
echo =======================================================
echo.
echo [INFO] Cleaning up old bot instances...
taskkill /F /IM node.exe /T >nul 2>&1
echo.
REM التحقق مما إذا كان Node.js مثبتاً في الجهاز
node -v >nul 2>&1
IF %ERRORLEVEL% NEQ 0 (
    color 0c
    echo [خطأ] برنامج Node.js غير مثبت في جهازك!
    echo لكي يعمل البوت، يجب عليك تحميل وتثبيت Node.js من الرابط التالي:
    echo https://nodejs.org/
    echo.
    echo اضغط على أي زر لإغلاق النافذة...
    pause >nul
    exit
)

REM التحقق من وجود ملفات الاعتماد (مكتبة ديسكورد)
IF NOT EXIST "node_modules\" (
    echo [INFO] هذه هي المرة الأولى لتشغيل البوت.. جاري تحميل ملفات النظام (discord.js)
    call npm install
)

echo.
echo [INFO] جاري تشغيل بوت Galaxy System Pro...
echo =======================================================

:loop
node index.js
echo.
color 0e
echo [تحذير] توقف البوت عن العمل أو حدث خطأ! سيتم إعادة التشغيل تلقائياً بعد 5 ثوانٍ...
ping 127.0.0.1 -n 6 >nul
color 0b
goto loop
