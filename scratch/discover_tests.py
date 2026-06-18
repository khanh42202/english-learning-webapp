import urllib.request
import urllib.parse
from lxml import html
import re

def discover():
    tests = {}
    
    # Let's crawl pages 1 to 15
    for page in range(1, 16):
        url = f"https://study4.com/tests/toeic/?page={page}"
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
            break
            
        tree = html.fromstring(content)
        links = tree.xpath("//div[contains(@class, 'testitem-wrapper')]/a")
        
        if not links:
            print(f"[-] No tests found on page {page}. Stopping pagination.")
            break
            
        page_added = 0
        for link in links:
            href = link.get('href')
            title_el = link.xpath(".//h2[contains(@class, 'testitem-title')]/text()")
            title = title_el[0].strip() if title_el else ""
            
            # Extract test ID from /tests/(\d+)/
            match = re.search(r'/tests/(\d+)/', href)
            if match:
                test_id = match.group(1)
                if test_id not in tests:
                    tests[test_id] = {
                        "id": test_id,
                        "title": title,
                        "url": f"https://study4.com{href}"
                    }
                    page_added += 1
                    
        print(f"[+] Page {page}: Found {len(links)} tests ({page_added} new)")
        
    print(f"\n[+] Total TOEIC tests discovered: {len(tests)}")
    for tid, info in sorted(tests.items(), key=lambda x: int(x[0])):
        print(f"ID: {tid} | Title: {info['title']} | URL: {info['url']}")

if __name__ == "__main__":
    discover()
