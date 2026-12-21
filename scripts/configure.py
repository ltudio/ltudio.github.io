#!/usr/bin/env python3
"""Check the public static site or replace explicitly supplied publication values."""

import argparse
from html import escape, unescape
from html.parser import HTMLParser
from pathlib import Path
import re
import sys
from urllib.parse import quote, unquote, urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://ltudio.github.io/"
PAGES = ("index.html", "en/index.html", "404.html") + tuple(
    f"{section}/{lang}index.html"
    for section in ("privacy", "support", "terms")
    for lang in ("", "en/")
)
REQUIRED = PAGES + (
    ".gitignore", "README.md", "assets/tokens.css", "assets/style.css",
    "assets/motion.js", "app-ads.txt", "scripts/configure.py",
)
SELLER = "google.com, {}, DIRECT, f08c47fec0942fa0"
TEMPLATE = "# " + SELLER.format("<ADMOB_PUBLISHER_ID>")
FOOTER = ("business-address", "business-reg-no", "ecommerce-reg-no")
FIELDS = ("cs-email", "admob-pub-id", *FOOTER)


def validate(key, value):
    """Check format only. No network lookups or publication of input values."""
    if not value or not value.isprintable() or value.strip() != value:
        raise ValueError(f"--{key} 값이 비어 있거나 잘못된 공백이 있습니다.")
    if key == "cs-email":
        name, _, domain = value.partition("@")
        labels = domain.lower().split(".")
        if (len(value) > 254 or not re.fullmatch(r"[a-zA-Z0-9_+.-]{1,64}", name)
                or name.startswith(".") or name.endswith(".") or ".." in name
                or len(labels) < 2 or not re.fullmatch(r"[a-z]{2,63}", labels[-1])
                or labels[-1] in {"example", "test", "invalid", "localhost"}
                or ".".join(labels[-2:]) in {"example.com", "example.net", "example.org"}
                or any(not re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?", part)
                       for part in labels)):
            raise ValueError("실제 수신 가능한 공개 CS 이메일 주소를 입력하세요.")
    elif key == "admob-pub-id":
        if not re.fullmatch(r"pub-[0-9]{16}", value) or len(set(value[4:])) == 1:
            raise ValueError("AdMob 게시자 ID는 pub- 다음에 숫자 16자리가 필요합니다.")
    elif key == "business-address":
        if (len(value) > 180 or not re.search(r"[가-힣A-Za-z]", value)
                or not re.search(r"[0-9]", value) or any(c in value for c in "<>@")):
            raise ValueError("공개할 사업장 주소를 건물 번호까지 입력하세요.")
    elif key == "business-reg-no":
        if not re.fullmatch(r"[0-9]{3}-[0-9]{2}-[0-9]{5}|[0-9]{10}", value):
            raise ValueError("사업자등록번호는 숫자 10자리 또는 3-2-5 형식이어야 합니다.")
        digits = value.replace("-", "")
        if len(set(digits)) == 1:
            raise ValueError("사업자등록번호를 확인하세요.")
        value = f"{digits[:3]}-{digits[3:5]}-{digits[5:]}"
    elif key == "ecommerce-reg-no":
        match = re.fullmatch(r"(?:제\s*)?([0-9]{4}-[가-힣A-Za-z0-9]{2,25}-[0-9]{1,8})(?:\s*호)?", value)
        if not match:
            raise ValueError("통신판매업 신고번호는 연도-관할지역-일련번호 형식이어야 합니다.")
        value = match[1]
    return value


def field_html(key, value, english):
    if key in ("cs-email", "delete-email"):
        if value is None:
            status = ("Support email will be published alongside our first release." if english
                      else "문의 이메일은 첫 타이틀 출시와 함께 공개됩니다.")
            return f'<span class="pending">{status}</span>'
        href = "mailto:" + quote(value, safe="@+")
        if key == "delete-email":
            subject = "Account and data deletion request" if english else "계정 및 데이터 삭제 요청"
            href += "?subject=" + quote(subject)
        return f'<a href="{href}">{escape(value)}</a>'
    if value is None:
        if key != "business-address":
            return ""
        value = "Pyeongtaek, Gyeonggi-do" if english else "경기도 평택시"
    if key == "business-reg-no":
        value = ("Business registration " if english else "사업자등록번호 ") + value
    if key == "ecommerce-reg-no":
        value = "E-commerce registration " + value if english else f"통신판매업 신고번호 제{value}호"
    return f"<span>{escape(value)}</span>"


def update_html(filename, source, options, seen):
    english = "en" in Path(filename).parts
    keys = list(FOOTER)
    if filename.startswith(("support/", "privacy/")):
        keys.append("cs-email")
    if filename.startswith("support/"):
        keys.append("delete-email")
    for key in keys:
        option = "cs-email" if key == "delete-email" else key
        start, end = f"<!-- {key} -->", f"<!-- /{key} -->"
        if source.count(start) != 1 or source.count(end) != 1 or source.find(end) < source.find(start):
            raise ValueError(f"{filename}의 {key} 주석 쌍을 확인하세요.")
        before, _, rest = source.partition(start)
        old, _, after = rest.partition(end)
        value = options.get(option)
        if value is None and old != field_html(key, None, english):
            # Read back the displayed value and check the full HTML including mailto targets.
            text = unescape(re.sub(r"<[^>]+>", "", old))
            if key in ("business-reg-no", "ecommerce-reg-no"):
                text = text.rsplit(" ", 1)[-1]
            value = validate(option, text)
            if old != field_html(key, value, english):
                raise ValueError(f"{filename}의 {key} 내용과 링크가 일치하지 않습니다.")
        seen[option].add(value)
        source = before + start + field_html(key, value, english) + end + after
    expected = len(keys) - len(FOOTER) if None in seen["cs-email"] else 0
    if source.count(field_html("cs-email", None, english)) != expected:
        raise ValueError(f"{filename}의 CS 이메일 공개 안내를 확인하세요.")
    return source


def update_ads(source, publisher, seen):
    lines = source.splitlines()
    records = [line for line in lines if line.strip() and not line.lstrip().startswith("#")]
    if len(records) > 1 or (not records and lines.count(TEMPLATE) != 1):
        raise ValueError("app-ads.txt에는 주석 템플릿 또는 AdMob 판매자 한 줄이 필요합니다.")
    if records:
        record = records[0]
        match = re.fullmatch(r"google\.com,\s*(pub-[0-9]{16}),\s*DIRECT,\s*f08c47fec0942fa0", record)
        if not match:
            raise ValueError("app-ads.txt 판매자 줄을 AdMob에서 복사한 내용과 대조하세요.")
        current = validate("admob-pub-id", match[1])
    else:
        record, current = TEMPLATE, None
    seen["admob-pub-id"].add(publisher or current)
    if publisher is None:
        return source
    lines[lines.index(record)] = SELLER.format(publisher)
    return "\n".join(line for line in lines if line != TEMPLATE) + "\n"


class Page(HTMLParser):
    def __init__(self, filename, source):
        super().__init__()
        if ".example" in unescape(source).lower():
            raise ValueError(f"{filename}에 .example 문자열이 남아 있습니다.")
        self.filename = filename
        self.ids = set()
        self.urls = []
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key == "id":
                if not value or value in self.ids:
                    raise ValueError(f"{self.filename}에 비어 있거나 중복된 id가 있습니다.")
                self.ids.add(value)
            elif key in ("href", "src"):
                if not value:
                    raise ValueError(f"{self.filename}에 빈 {key}가 있습니다.")
                self.urls.append((self.getpos()[0], value))


def check_links(files, targets):
    pages = {name: Page(name, text) for name, text in files.items() if name.endswith(".html")}
    count = 0
    for name, page in pages.items():
        if name in ("support/index.html", "support/en/index.html") and "data-deletion" not in page.ids:
            raise ValueError(f"{name}에 #data-deletion이 없습니다.")
        for line, raw in page.urls:
            url = urlsplit(urljoin(ORIGIN + name, raw))
            if url.scheme == "mailto":
                validate("cs-email", unquote(url.path))
                continue
            if raw == "data:," or (url.scheme == "https" and url.netloc and url.hostname != "ltudio.github.io"):
                continue
            if url.scheme != "https" or url.netloc != "ltudio.github.io":
                raise ValueError(f"{name}:{line} 지원하지 않는 URL입니다.")
            path = unquote(url.path).lstrip("/")
            target = path + "index.html" if not path or path.endswith("/") else path
            if target not in targets or (url.fragment and (
                    target not in pages or unquote(url.fragment) not in pages[target].ids)):
                raise ValueError(f"{name}:{line} 내부 링크나 앵커를 찾을 수 없습니다. {raw}")
            count += 1
    print(f"OK  HTML {len(pages)}개, 내부 링크와 앵커 {count}개, 필수 파일 {len(REQUIRED)}개 확인")


def run(options):
    missing = [name for name in REQUIRED if not (ROOT / name).is_file()]
    if missing:
        raise ValueError("필수 파일 누락 " + ", ".join(missing))
    names = set(REQUIRED)
    for html in ROOT.rglob("*.html"):
        relative = html.relative_to(ROOT)
        if not any(part.startswith(".") or part in {"node_modules", "_site"} for part in relative.parts):
            names.add(relative.as_posix())
    originals = {name: (ROOT / name).read_text(encoding="utf-8") for name in sorted(names)}
    files = originals.copy()
    seen = {key: set() for key in FIELDS}
    for name in PAGES:
        files[name] = update_html(name, files[name], options, seen)
    files["app-ads.txt"] = update_ads(files["app-ads.txt"], options.get("admob-pub-id"), seen)
    for key, values in seen.items():
        if len(values) != 1:
            raise ValueError(f"--{key} 설정이 문서마다 다릅니다.")
    check_links(files, names)
    pending = [f"--{key}" for key, values in seen.items() if None in values]
    if pending:
        print("WARN  출시 전 교체할 자리표시자 " + ", ".join(pending))
    if options:
        changed = [name for name in files if files[name] != originals[name]]
        for name in changed:
            (ROOT / name).write_text(files[name], encoding="utf-8")
        print(f"OK  {len(changed)}개 파일 변경")


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--check", action="store_true", help="파일을 변경하지 않고 구조와 잔여 설정 검사")
    for key in FIELDS:
        parser.add_argument("--" + key, dest=key)
    args = vars(parser.parse_args())
    check = args.pop("check")
    supplied = {k: v for k, v in args.items() if v is not None}
    if check == bool(supplied):
        parser.error("--check 또는 하나 이상의 교체 옵션을 선택하세요.")
    try:
        run({key: validate(key, value) for key, value in supplied.items()})
    except (ValueError, OSError) as error:
        print(f"ERROR  {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
