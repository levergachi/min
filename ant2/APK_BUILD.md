# 개미시티 안드로이드 앱(APK) 만들기

지금은 **설정까지만** 되어 있어요. 실제 앱 파일은 아래 두 방법 중 하나로 만듭니다.

## 어떻게 움직이나
- 앱은 얇은 껍데기이고, 안에서 `https://levergachi.github.io/min/ant2/merge.html?src=apk` 를 그대로 엽니다(`ant2/app/capacitor.config.json` 의 `server.url`).
- 그래서 GitHub 에 게임을 올리면 **앱을 다시 설치하지 않아도** 새 내용이 보입니다.
- 앱을 다시 만들어야 하는 때: 아이콘, 앱 이름, 권한, 안드로이드 버전을 바꿀 때.
- 앱 안의 기록은 크롬이나 홈 화면 앱의 기록과 따로 저장됩니다. 옮길 때는 설정 › 계정·저장의 이어하기 코드를 씁니다.

## 방법 1. GitHub 에서 만들기(컴퓨터에 설치할 것 없음)
1. 저장소의 **Actions** 탭 → 왼쪽에서 **android-apk** → **Run workflow**.
2. 끝나면 그 실행 화면 아래 **Artifacts** 의 `antcity-debug-apk` 를 받습니다.
3. 압축을 풀어 `app-debug.apk` 를 폰에 옮기고 엽니다. '알 수 없는 앱 설치'를 한 번 허용해야 합니다.

이 파일은 시험용(debug)이라 스토어에는 올릴 수 없습니다.

## 방법 2. 내 컴퓨터에서 만들기
준비: **JDK 17**, **Node 20**, **Android Studio**(SDK Platform 34, Build-Tools 34). Capacitor 는 JDK 17 에 맞춰 6 버전으로 고정했습니다(7 버전부터는 JDK 21 이 필요).

```bash
cd ant2/app
npm install
npx cap add android        # android/ 폴더가 생깁니다. 저장소에는 올리지 않습니다
npx cap sync android
cd android && ./gradlew assembleDebug
# 결과: ant2/app/android/app/build/outputs/apk/debug/app-debug.apk
```

Android Studio 로 열려면 `npx cap open android`.

### 스토어용(release)
1. 서명 열쇠를 한 번만 만듭니다. **잃어버리면 같은 앱으로 업데이트할 수 없으니** 안전한 곳 두 군데에 보관하세요.
   ```bash
   keytool -genkeypair -v -keystore antcity.keystore -alias antcity -keyalg RSA -keysize 2048 -validity 10000
   ```
2. 열쇠 파일과 비밀번호는 **저장소에 절대 올리지 않습니다**(`ant2/app/.gitignore` 에 막아 두었습니다).
3. Android Studio 의 *Build › Generate Signed App Bundle / APK* 에서 만들거나, 명령으로:
   ```bash
   cd android && ./gradlew assembleRelease     # 결과: app/build/outputs/apk/release/
   cd android && ./gradlew bundleRelease       # 플레이스토어에 올리는 파일(.aab): app/build/outputs/bundle/release/
   ```

## 알아 둘 것
- Capacitor 문서는 `server.url` 을 **개발용으로 안내하고 출시용으로는 권하지 않습니다.** 시험 배포와 직접 설치에는 편하지만, 스토어 심사에서 '웹사이트를 감싸기만 한 앱'으로 거절될 수 있습니다. 출시할 때는 게임 파일을 `www/` 에 함께 넣는 방식으로 바꾸는 것을 검토하세요.
- 안드로이드·플레이스토어가 요구하는 SDK 버전은 해마다 올라갑니다. 출시 직전에 Google Play 의 '대상 API 수준' 안내를 확인하고, 필요하면 Capacitor 를 올리세요(그때는 JDK 도 함께).
- 스토어에 낼 때 더 필요한 것: 개인정보처리방침 주소, 데이터 보안 양식(닉네임·채팅·익명 번호), 콘텐츠 등급, 스크린샷. 광고와 결제는 지금 들어 있지 않습니다.
- 앱 이름 표시: 모의투자 게임이며 투자 권유가 아니고, 실제 주문이나 결제가 없습니다.
