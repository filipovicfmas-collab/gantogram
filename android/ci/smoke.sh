#!/usr/bin/env bash
# Test aplikacije na emulatoru (izmišljeni podaci).
set -euxo pipefail
mkdir -p shots
adb install -r out/app-debug.apk
adb shell pm grant app.gantogram android.permission.POST_NOTIFICATIONS
adb logcat -c
adb shell am start -W -n app.gantogram/.MainActivity
sleep 8
adb exec-out screencap -p > shots/1-pocetak.png
status=0
node android/ci/e2e.mjs || status=$?
adb logcat -d > shots/logcat.txt || true
if grep -q "FATAL EXCEPTION" shots/logcat.txt; then grep -A40 "FATAL EXCEPTION" shots/logcat.txt; status=1; fi
grep -E "chromium.*CONSOLE|Uncaught" shots/logcat.txt | head -50 || true
exit $status
