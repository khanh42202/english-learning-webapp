import urllib.request
import urllib.parse
from lxml import html
import re

def search(term):
    tests = {}
    url = f"https://study4.com/tests/?term={urllib.parse.quote(term)}"
    print(f"[*] Fetching {url}")
    req = urllib.request.Request(
        url,
        headers={
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
    )
    try:
        with urllib.request.urlopen(req) as resp:
            content = resp.read().decode('utf-8', errors='ignore')
    except Exception as e:
        print(f"[!] Error: {e}")
        return tests
        
    tree = html.fromstring(content)
    links = tree.xpath("//div[contains(@class, 'testitem-wrapper')]/a")
    
    for link in links:
        href = link.get('href')
        title_el = link.xpath(".//h2[contains(@class, 'testitem-title')]/text()")
        title = title_el[0].strip() if title_el else ""
        
        match = re.search(r'/tests/(\d+)/', href)
        if match:
            test_id = match.group(1)
            tests[test_id] = {
                "id": test_id,
                "title": title,
                "url": f"https://study4.com{href}"
            }
    return tests

if __name__ == "__main__":
    all_tests = {}
    for kw in ["ets", "toeic", "economy", "2023", "2024"]:
        results = search(kw)
        print(f"[+] Keyword '{kw}': Found {len(results)} tests")
        all_tests.update(results)
        
    print(f"\n[+] Total Unique tests discovered from search: {len(all_tests)}")
    for tid, info in sorted(all_tests.items(), key=lambda x: int(x[0])):
        print(f"ID: {tid} | Title: {info['title']} | URL: {info['url']}")
