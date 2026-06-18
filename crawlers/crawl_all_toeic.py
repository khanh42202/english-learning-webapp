import os
import sys
import time
import subprocess
import json
import argparse

# Force UTF-8 stdout to prevent Windows shell encoding errors
sys.stdout.reconfigure(encoding='utf-8')

# The 17 TOEIC tests discovered on Study4 and their expected titles
TEST_MAP = {
    224: "New Economy TOEIC Test 1",
    225: "New Economy TOEIC Test 2",
    226: "New Economy TOEIC Test 3",
    227: "New Economy TOEIC Test 4",
    228: "New Economy TOEIC Test 5",
    1209: "New Economy TOEIC Test 6",
    1214: "New Economy TOEIC Test 7",
    1211: "New Economy TOEIC Test 8",
    1212: "New Economy TOEIC Test 9",
    1213: "New Economy TOEIC Test 10",
    229: "Economy (old format) TOEIC 4 Test 1",
    230: "Economy (old format) TOEIC 4 Test 5",
    231: "Economy (old format) TOEIC 5 Test 3",
    232: "Economy (old format) TOEIC 5 Test 6",
    265: "Longman TOEIC (old format) Test 1",
    266: "Longman TOEIC (old format) Test 2",
    267: "Longman TOEIC (old format) Test 4"
}

DEFAULT_SESSION = 'pjvjig5xaifx5a48f7z3zwiavbcllhwk'
DEFAULT_CSRF = 'wpIQdzir8Bnf91eUjBw7f1LADg8aq2FMJa6Vd67JgmUlsCmG1mj9Or501beMciMq'

def get_existing_sources(output_path):
    if not os.path.exists(output_path):
        return set()
    try:
        with open(output_path, "r", encoding="utf-8") as f:
            data = json.load(f)
            sources = {q.get("source") for q in data if q.get("source")}
            return sources
    except Exception as e:
        print(f"[!] Error reading existing database to find sources: {e}")
        return set()

def crawl_all(sessionid, csrftoken, output_path):
    print("="*60)
    print("STARTING SMART BATCH CRAWL FOR TOEIC EXAMS")
    print(f"Output Database: {output_path}")
    print("="*60)
    
    script_dir = os.path.dirname(os.path.abspath(__file__))
    crawler_script = os.path.join(script_dir, "study4_crawler.py")
    
    existing_sources = get_existing_sources(output_path)
    print(f"[*] Found {len(existing_sources)} existing test sources in database:")
    for s in sorted(existing_sources):
        print(f"  - {s}")
        
    tests_to_crawl = []
    for test_id, expected_title in TEST_MAP.items():
        # Check if this expected title is already in the database
        # We also do a substring match just in case
        already_scraped = False
        for ex in existing_sources:
            if expected_title.lower() in ex.lower() or ex.lower() in expected_title.lower():
                already_scraped = True
                break
                
        if already_scraped:
            print(f"[Skip] Test ID {test_id} ({expected_title}) is already scraped.")
        else:
            tests_to_crawl.append((test_id, expected_title))
            
    print(f"\n[*] Total tests remaining to crawl: {len(tests_to_crawl)}/{len(TEST_MAP)}")
    if not tests_to_crawl:
        print("[+] All 17 tests are already in the database. Nothing to crawl!")
        return
        
    success_count = 0
    fail_count = 0
    
    for idx, (test_id, expected_title) in enumerate(tests_to_crawl, 1):
        print(f"\n[{idx}/{len(tests_to_crawl)}] Crawling remaining Test ID: {test_id} ({expected_title})...")
        
        args = [
            sys.executable,
            crawler_script,
            "--sessionid", sessionid,
            "--csrftoken", csrftoken,
            "--test_id", str(test_id),
            "--output", output_path
        ]
        
        try:
            result = subprocess.run(
                args,
                capture_output=True,
                text=True,
                encoding='utf-8',
                errors='ignore'
            )
            
            print(result.stdout)
            
            if result.returncode == 0:
                print(f"[+] Successfully crawled Test ID {test_id} ({expected_title})!")
                success_count += 1
            else:
                print(f"[!] Failed to crawl Test ID {test_id} (Exit code {result.returncode})")
                print("Error Details:")
                print(result.stderr)
                fail_count += 1
                
        except Exception as e:
            print(f"[!] Error running crawler for Test ID {test_id}: {e}")
            fail_count += 1
            
        # If there are more tests, wait 240 seconds (4 minutes) to satisfy Study4 rate limits
        if idx < len(tests_to_crawl):
            print("[*] Safe rate limit check: Sleeping for 240 seconds (4 minutes) before next crawl...")
            time.sleep(240)
            
    print("\n" + "="*60)
    print("SMART BATCH CRAWL COMPLETED")
    print(f"Success: {success_count}/{len(tests_to_crawl)}")
    print(f"Failed: {fail_count}/{len(tests_to_crawl)}")
    print("="*60)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Smart batch crawl remaining TOEIC exams from Study4")
    parser.add_argument("--sessionid", default=DEFAULT_SESSION, help="sessionid cookie")
    parser.add_argument("--csrftoken", default=DEFAULT_CSRF, help="csrftoken cookie")
    parser.add_argument("--output", default="data/toeic_questions.json", help="Path to output JSON database")
    
    args = parser.parse_args()
    
    # Resolve absolute paths
    root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    output_abs = os.path.join(root_dir, args.output)
    
    crawl_all(args.sessionid, args.csrftoken, output_abs)
