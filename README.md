# 엘튜디오 (LTUDIO) 공식 사이트

[엘튜디오](https://ltudio.github.io/)의 한국어와 영어 공식 사이트다. 빌드 없이 배포하며 JavaScript를 꺼도 모든 본문과 링크를 이용할 수 있다. 게임 이름이 바뀌어도 아래 지원 및 정책 주소는 유지한다.

## 사이트 구성

- `index.html`과 `en/index.html`은 LTUDIO 워드마크, 스튜디오 소개(`#about`), 개발 중인 게임(`#games`), 고객지원 안내(`#contact`) 순서다. 게임별로 `article.game` 한 행에 플랫폼, 소개와 개발 상태를 표시한다. 출시가 확정되면 한영 페이지의 해당 행에 공식 제목, 스크린샷과 스토어 링크를 반영한다.
- 검정 배경과 골드 포인트, 글꼴은 `assets/tokens.css`의 `:root`에서 관리한다. Google Fonts에서 Space Grotesk, Staatliches, Noto Sans KR을 불러온다. 연결이 끊기면 시스템 글꼴로 표시한다.
- `assets/style.css`는 홈과 문서, 404 페이지의 공통 스타일과 반응형 레이아웃을 정의한다. 상단에서 언어를 바꾸면 같은 종류의 문서로 이동한다. 푸터에는 고객지원, 환불, 삭제 요청과 정책 링크가 있다.
- `assets/motion.js`는 모든 페이지에 스크롤 진행률을 표시하고 홈에서만 워드마크, 골드 와이어프레임, 티커와 섹션 등장 효과를 제어한다. 캔버스 색상과 CSS 모션의 시간·이징은 `assets/tokens.css`에서 조정한다. 캔버스가 화면 밖으로 나가거나 탭이 숨겨지면 렌더링을 멈춘다.
- 티커는 포인터를 올려 둔 동안 멈춘다. 기기의 동작 줄이기 설정(`prefers-reduced-motion: reduce`)을 켜면 정지된 도형과 티커를 표시하고 등장 효과와 포인터 움직임을 끈다. 탭이나 페이지로 돌아올 때도 현재 설정을 반영한다.

**현재는 출시 전 템플릿이다.** 공개 문의 이메일로 `ltudio.games@gmail.com`을 반영했다. `app-ads.txt`의 판매자 레코드와 상세 사업자 정보는 출시 전에 설정할 예정이다. 사업자 정보는 상호와 시 단위 소재지만 공개한다. 실제 연락처와 서비스별 데이터 처리 내용을 확인하기 전에는 스토어 심사나 통신판매업 신고에 제출하지 않는다.

| 용도 | 한국어 | English |
| --- | --- | --- |
| 개발자 웹사이트 | [홈](https://ltudio.github.io/) | [Home](https://ltudio.github.io/en/) |
| 개인정보처리방침 | [개인정보처리방침](https://ltudio.github.io/privacy/) | [Privacy Policy](https://ltudio.github.io/privacy/en/) |
| 이용약관 | [이용약관](https://ltudio.github.io/terms/) | [Terms of Service](https://ltudio.github.io/terms/en/) |
| 고객지원 | [고객지원](https://ltudio.github.io/support/) | [Support](https://ltudio.github.io/support/en/) |
| 계정 및 데이터 삭제 | [삭제 요청](https://ltudio.github.io/support/#data-deletion) | [Deletion request](https://ltudio.github.io/support/en/#data-deletion) |
| 결제와 환불 | [환불 안내](https://ltudio.github.io/support/#refunds) | [Refund guide](https://ltudio.github.io/support/en/#refunds) |

## 로컬 확인

저장소 루트에서 Python 3.12 표준 라이브러리로 실행한다.

```sh
python3.12 -B scripts/configure.py --check
python3 -m http.server 8000 --bind 127.0.0.1
```

브라우저로 [로컬 홈](http://127.0.0.1:8000/)을 열고 언어 전환, 문서 목차, 삭제 요청 링크와 [/404.html](http://127.0.0.1:8000/404.html)을 확인한다. 종료는 Ctrl+C다. 간단한 로컬 서버는 없는 URL에 GitHub Pages의 맞춤 404를 자동으로 보여주지 않는다. 404의 스타일과 복귀 링크는 중첩된 경로에서도 작동하도록 루트 기준이다.

`--check`는 파일을 바꾸지 않는다. 필수 파일, HTML 내부 링크와 앵커, 중복 ID, 관리 주석과 설정 일관성, 판매자 레코드를 확인한다. 공개 HTML에 `.example`이 남아 있으면 오류로 처리한다. 구조 오류는 종료 코드 1, 옵션 조합 오류는 2다. 미설정 값은 `WARN`과 해당 옵션을 표시하며 초안의 구조가 정상이면 0으로 끝난다. **출시 검수에서는 경고도 해결한다.** 외부 사이트 응답, 메일 수신, 번호의 진위, 법적 적합성은 자동 검증하지 않는다.

## 공개 값 설정

1. 고객지원 전용 Gmail을 만들고 외부 주소에서 테스트 메일을 보내 수신과 회신을 확인한다. 개인 계정이나 비밀번호를 입력하지 않는다.
2. AdMob의 **Apps → app-ads.txt → How to set up app-ads.txt**에서 계정 전용 한 줄을 복사한다. 두 번째 필드인 `pub-`와 숫자 16자리가 게시자 ID다. `ca-app-pub-`로 시작하는 앱 ID나 광고 단위 ID와 다르다. [AdMob 설정 안내](https://support.google.com/admob/answer/9363762)
3. 공개용 사업장 주소와 등록 정보를 확인한다. 아래 환경 변수에는 확인한 공개 값만 넣는다. 옵션은 한 번에 쓰거나 준비된 항목만 따로 실행할 수 있다. 빈 값은 거부한다.

```sh
python3.12 -B scripts/configure.py --cs-email "$CS_EMAIL"
python3.12 -B scripts/configure.py --admob-pub-id "$ADMOB_PUB_ID"
python3.12 -B scripts/configure.py \
  --business-address "$BUSINESS_ADDRESS" \
  --business-reg-no "$BUSINESS_REG_NO" \
  --ecommerce-reg-no "$ECOMMERCE_REG_NO"
python3.12 -B scripts/configure.py --check
```

- `--cs-email`은 한국어와 영어 개인정보처리방침 및 고객지원의 이메일 공개 안내를 일반 문의와 삭제 요청용 이메일 링크로 바꾼다. 삭제 메일의 제목은 언어에 맞게 채운다.
- `--admob-pub-id`는 주석 템플릿을 Google 직접 판매자 레코드 한 줄로 바꾼다. 결과를 콘솔 원문과 대조한다. 직접 편집할 때는 템플릿 줄 전체를 콘솔의 실제 한 줄로 교체한다. 이 도구는 Google 직접 판매자 한 줄만 관리한다.
- `--business-address`는 건물 번호를 포함한 공개 사업장 주소, `--business-reg-no`는 숫자 10자리 또는 3-2-5 형식, `--ecommerce-reg-no`는 연도-관할지역-일련번호 형식이다. ‘제’와 ‘호’는 생략할 수 있다. 404를 포함한 한영 푸터에 같은 사업장 주소를 넣는다.
- 설정값은 다시 바꿀 수 있다. HTML의 시작·종료 주석은 남겨 둔다. 교체 전에 입력값과 사이트 구조를 검사한다. 배포 전에 변경된 파일 전체를 확인한다.

## GitHub Pages 루트 배포

1. GitHub 개인 계정의 **Settings → Organizations → New organization**에서 조직 이름 `ltudio`를 확보한다. 이미 운영 중인 조직이라면 해당 소유권과 권한을 확인한다. [조직 만들기](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/creating-a-new-organization-from-scratch)
2. 소유자를 `ltudio`로 선택해 이름이 정확히 `ltudio.github.io`인 공개 저장소를 만든다. 다른 이름의 프로젝트 저장소에는 경로 접두사가 생긴다. [조직 사이트 만들기](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)
3. 공개할 파일만 검토해 `main` 브랜치 루트에 올린다. 루트에는 `index.html`, `404.html`, `app-ads.txt`가 있어야 한다. 미출시 자료, 개인 연락처, 인증 정보, 로컬 보고서와 캡처는 올리지 않는다. 공개 저장소는 과거 커밋도 누구나 볼 수 있다.
4. 저장소의 **Settings → Pages → Build and deployment**에서 **Deploy from a branch**, **main**, **/(root)**를 선택한 뒤 저장한다. 배포가 끝나면 HTTPS를 확인한다. [게시 소스 설정](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
5. 로그아웃 상태에서 표의 주소를 직접 열고 잘못된 중첩 경로에서 홈으로 복귀해 본다. [루트 app-ads.txt](https://ltudio.github.io/app-ads.txt)가 HTTP 200과 일반 텍스트로 실제 판매자 줄을 반환해야 한다. GitHub Pages는 정보와 지원 문서 용도로만 사용한다. 결제나 상거래를 주목적으로 하는 서비스는 [Pages 이용 제한](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)을 먼저 확인한다.

## 스토어와 광고 콘솔

- **Google Play Console**에서 앱을 선택하고 **Store presence → Store settings → Store listing contact details**의 웹사이트에 `https://ltudio.github.io/`, 이메일에 실제 CS 주소를 입력한다. **App content → Privacy policy**에 `https://ltudio.github.io/privacy/`를 넣고 앱 안에서도 공개한다. **App content → Data safety**의 계정 및 데이터 삭제 항목에 `https://ltudio.github.io/support/#data-deletion`을 입력한다. 영문 등록에는 표의 영문 주소를 사용한다. [사용자 데이터 정책](https://support.google.com/googleplay/android-developer/answer/10144311)과 [계정 삭제 요건](https://support.google.com/googleplay/android-developer/answer/13327111)을 확인한다.
- **App Store Connect**에서 **App Privacy → Privacy Policy URL**에 해당 언어의 방침 주소를 입력한다. 앱 버전별 **Support URL**은 고객지원, **Marketing URL**은 개발자 홈페이지로 연결한다. 지역별 URL과 실제 연락 수단을 확인한다. [앱 개인정보 설정](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy)과 [버전별 URL 항목](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/)을 참고한다.
- **AdMob**은 스토어에 등록된 개발자 웹사이트의 루트에서 `/app-ads.txt`를 찾는다. 스토어 웹사이트 칸에는 홈페이지를 입력한다. 배포 후 **Apps → app-ads.txt**에서 감지된 도메인과 판매자 ID, 크롤링 상태를 확인한다. 필요하면 **Check for updates**로 갱신을 요청한다. [상태 확인 방법](https://support.google.com/admob/answer/9788846)

## 출시 직전 체크리스트

- [ ] 공개 CS 메일의 일반 문의와 삭제 요청 링크로 실제 메일을 보내고 접수부터 본인 확인, 삭제 처리와 회신까지 점검한다. 개발자 표시명이 스토어와 일치하는지 확인한다.
- [ ] 계정을 만들 수 있으면 앱 안에서도 계정과 관련 데이터 삭제를 시작할 수 있게 구현한다. 웹 안내만으로 대체할 수 없다. [Google Play](https://support.google.com/googleplay/android-developer/answer/13327111)와 [Apple 계정 삭제 지침](https://developer.apple.com/support/offering-account-deletion-in-your-app/)을 확인한다.
- [ ] 출시 빌드의 실제 저장 방식, 계정, 결제, 아동 대상 여부, 광고 SDK와 동의 화면, 맞춤 광고 거부, iOS ATT, 서버와 백업 삭제 시점을 한영 문서와 대조한다. 수탁자, 제3자 제공, 국외 이전 국가·수신자·시기·방법·보유 기간과 근거 등은 적용 전에 구체화한다. Google Play Data safety와 App Store App Privacy 응답에 실제 SDK 동작까지 반영한다. [Google 광고 SDK 공개 항목](https://developers.google.com/admob/android/privacy/play-data-disclosure), [Apple ATT](https://developer.apple.com/documentation/apptrackingtransparency), [FTC 아동 보호 지침](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)
- [ ] 개인정보 보호 담당 부서와 실제 업무용 연락처, 권리 행사 경로 및 변경 고지일을 확인한다. 시행일을 바꾸면 한영 문서와 앱 안의 안내를 함께 수정한다. [개인정보 보호법 제30조](https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1006185717)
- [ ] 비상주 사업장 등 공개 가능한 정식 주소, 사업자등록번호, 통신판매업 신고번호를 출시 권한자의 확인 후 푸터에 반영한다. 자택 주소, 개인 휴대전화와 개인 이메일은 사용하지 않는다.
- [ ] 실제 판매 주체와 거래 방식에 따라 대표자 성명, 업무용 전화번호, 신고기관, 사업자정보 확인 링크 등 추가 표시 의무와 게시 위치를 검토한다. 이 초안은 실명과 개인 정보를 싣지 않는다. 필수 표시와 비공개 원칙이 충돌하면 판매를 시작하기 전에 적법한 공개 방식을 확정한다. 세 가지 푸터 옵션만으로 심사나 신고 요건이 충족되지는 않는다. [전자상거래법 제10조](https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029561823), [제13조](https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1029561825)
- [ ] 결제 화면에서 미성년자 고지, 청약철회 제한 표시와 시험 사용 등 조치를 확인한다. 환급과 법정 보존 절차도 실제 운영에 반영한다. [전자상거래법 제17조](https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1029561383), [제18조](https://www.law.go.kr/LSW/lsLawLinkInfo.do?chrClsCd=010202&lsJoLnkSeq=1000527285), [시행령 제6조](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1018638379)
