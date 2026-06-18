import urllib.request
import urllib.parse
import http.cookiejar
import sys
import re
import os
import json
import argparse
from lxml import html

# Force UTF-8 stdout
sys.stdout.reconfigure(encoding='utf-8')

def classify_category(explanation):
    """
    Classify the grammar category based on Vietnamese keywords in the explanation.
    """
    exp_lower = explanation.lower()
    
    # Priority keywords check
    if any(k in exp_lower for k in ["so sánh", "hơn nhất", "bằng nhau", "càng... càng"]):
        return "So sánh (Comparison)"
    if any(k in exp_lower for k in ["giới từ", "preposition"]):
        return "Giới từ (Prepositions)"
    if any(k in exp_lower for k in ["mệnh đề quan hệ", "relative pronoun", "đại từ quan hệ"]):
        return "Đại từ quan hệ (Relative)"
    if any(k in exp_lower for k in ["liên từ", "conjunction", "mặc dù", "bởi vì", "since", "although", "despite"]):
        return "Liên từ (Conjunctions)"
    if any(k in exp_lower for k in ["thì ", "quá khứ", "tương lai", "hiện tại", "hoàn thành", "tiếp diễn"]):
        return "Thì động từ (Verb Tenses)"
    if any(k in exp_lower for k in ["bị động", "thụ động", "passive"]):
        return "Thể bị động (Passive Voice)"
    if any(k in exp_lower for k in ["giả định", "subjunctive"]):
        return "Thể giả định (Subjunctive)"
    if any(k in exp_lower for k in ["danh động từ", "gerund", "to-infinitive", "động từ nguyên mẫu", "v-ing", "to v"]):
        return "V-ing & To-V (Gerund & Inf)"
    if "danh từ" in exp_lower:
        return "Từ loại: Danh từ (Noun)"
    if "tính từ" in exp_lower:
        return "Từ loại: Tính từ (Adj)"
    if "trạng từ" in exp_lower:
        return "Từ loại: Trạng từ (Adv)"
    if "động từ" in exp_lower:
        return "Từ loại: Động từ (Verb)"
    if any(k in exp_lower for k in ["từ vựng", "dịch nghĩa", "nghĩa của từ"]):
        return "Từ vựng (Vocabulary)"
        
    return "Ngữ pháp khác (Other Grammar)"

def run_crawler(sessionid, csrftoken, test_id, test_name, output_path):
    # Extract numeric test ID from URL if a URL is provided
    id_match = re.search(r'/tests/(\d+)', str(test_id))
    if id_match:
        test_id = id_match.group(1)
        print(f"[+] Extracted Test ID {test_id} from URL.")

    print(f"[*] Starting crawler for Test ID: {test_id}")
    
    # Initialize Cookie Jar
    cookie_jar = http.cookiejar.CookieJar()
    cookie_processor = urllib.request.HTTPCookieProcessor(cookie_jar)
    opener = urllib.request.build_opener(cookie_processor)
    
    # Add initial cookies
    cookies = {
        'sessionid': sessionid,
        'csrftoken': csrftoken
    }
    for name, val in cookies.items():
        c = http.cookiejar.Cookie(
            version=0, name=name, value=val, port=None, port_specified=False,
            domain='study4.com', domain_specified=True, domain_initial_dot=True,
            path='/', path_specified=True, secure=True, expires=None,
            discard=True, comment=None, comment_url=None, rest={'HttpOnly': None}, rfc2109=False
        )
        cookie_jar.set_cookie(c)
        
    # 1. Fetch start page to extract Part 5 ID
    url_start = f"https://study4.com/tests/{test_id}/start/"
    print(f"[*] Fetching test start page: {url_start}")
    req_start = urllib.request.Request(
        url_start,
        headers={
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
    )
    
    try:
        with opener.open(req_start) as resp:
            start_html = resp.read().decode('utf-8', errors='ignore')
    except Exception as e:
        print(f"[!] Error fetching start page: {e}")
        return False
        
    tree_start = html.fromstring(start_html)
    
    # We always parse and submit the full test directly from the start page.
    # This is much more robust because the start page always contains all questions, the csrf token, and the uid.
    # We will filter Part 5 questions (101-130) from the results page.
    practice_html = start_html
    practice_tree = tree_start
    url_submit = f"https://study4.com/tests/{test_id}/finish/"
    part_id = None
    print("[*] Directly parsing start page for full test form.")
        
    csrf_inputs = practice_tree.xpath("//input[@name='csrfmiddlewaretoken']/@value")
    uid_inputs = practice_tree.xpath("//input[@name='uid']/@value")
    
    if not csrf_inputs or not uid_inputs:
        print("[!] Error: Could not find csrfmiddlewaretoken or uid. Session may be expired or page is not a practice test form.")
        return False
        
    csrf_token_practice = csrf_inputs[0]
    uid = uid_inputs[0]
    print(f"[+] Extracted Practice CSRF: {csrf_token_practice[:8]}... | UID: {uid}")
    
    # Find all question names to answer the first one
    q_names = sorted(list(set(practice_tree.xpath("//input[@type='radio']/@name"))))
    print(f"[*] Found {len(q_names)} total questions in this test form.")
    
    # Prepare form post data
    data = {
        'csrfmiddlewaretoken': csrf_token_practice,
        'uid': uid,
        'start_time': '0',
        'end_time': '0',
        'time_limit': '0',
        'timeleft_value': '0',
        'extra_data': ''
    }
    
    # Pull any hidden elements to match exactly what is needed (e.g. timeleft_value, time_limit, etc.)
    for inp in practice_tree.xpath("//form//input[@type='hidden']"):
        name = inp.get('name')
        val = inp.get('value', '')
        if name and name not in data:
            data[name] = val
            
    if q_names:
        first_q = q_names[0]
        data[first_q] = 'A' # Simulate answering first question
        print(f"[*] Simulating answer 'A' for question: {first_q}")
        
    post_data = urllib.parse.urlencode(data).encode('utf-8')
    print(f"[*] Submitting test completion: {url_submit}")
    
    # Intercept redirect to get result detail page
    class RedirectCapture(urllib.request.HTTPRedirectHandler):
        def http_error_302(self, req, fp, code, msg, headers):
            location = headers.get('Location')
            print(f"[+] Captured 302 redirect location: {location}")
            self.location = location
            return fp
            
    redirect_capture = RedirectCapture()
    opener_redirect = urllib.request.build_opener(cookie_processor, redirect_capture)
    
    # Set headers
    req_submit = urllib.request.Request(
        url_submit,
        data=post_data,
        headers={
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Referer': url_start if not part_id else f"https://study4.com/tests/{test_id}/practice/?part={part_id}",
            'Origin': 'https://study4.com'
        }
    )
    
    try:
        opener_redirect.open(req_submit)
    except Exception as e:
        print(f"[!] Error submitting test: {e}")
        return False
        
    redirect_url = getattr(redirect_capture, 'location', None)
    if not redirect_url:
        print("[!] Did not capture redirect Location. Attempting default results url...")
        return False
        
    # Standardize result details URL
    if not redirect_url.endswith('/'):
        redirect_url += '/'
    if not redirect_url.endswith('details/'):
        redirect_url += 'details/'
    if redirect_url.startswith('/'):
        url_details = 'https://study4.com' + redirect_url
    else:
        url_details = redirect_url
        
    print(f"[+] Navigating to solutions page: {url_details}")
    
    # 4. Fetch details page
    req_details = urllib.request.Request(
        url_details,
        headers={
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
    )
    
    try:
        with opener.open(req_details) as resp:
            details_html = resp.read().decode('utf-8', errors='ignore')
    except Exception as e:
        print(f"[!] Error fetching solutions page: {e}")
        return False
        
    # 5. Parse details page
    tree_details = html.fromstring(details_html)
    
    # Auto-detect test name if not provided
    if not test_name:
        title_el = tree_details.xpath("//title/text()")
        raw_title = title_el[0].strip() if title_el else ""
        test_name = raw_title
        test_name = re.sub(r'^(Kết quả thi:|Đáp án chi tiết:|Luyện tập:)\s*', '', test_name)
        test_name = re.sub(r'\s*([-|]\s*STUDY4)$', '', test_name)
        test_name = test_name.strip()
        if not test_name:
            test_name = f"Study4 Test {test_id}"
        print(f"[+] Auto-detected test name from page title: {test_name}")
    else:
        print(f"[*] Using provided test name: {test_name}")

    items = tree_details.xpath("//div[contains(@class, 'question-item-wrapper')]")
    print(f"[*] Found {len(items)} total question containers in details page.")
    
    if len(items) == 0:
        print("[!] No questions parsed. Verify cookies and credentials.")
        return False
        
    all_scraped = []
    
    for idx, item in enumerate(items):
        q_wrap = item.xpath(".//*[contains(@class, 'question-wrapper')]")
        if not q_wrap:
            continue
        q_wrap = q_wrap[0]
        
        # Question Number
        q_num_el = q_wrap.xpath(".//*[contains(@class, 'question-number')]/strong/text()")
        q_num_text = q_num_el[0].strip() if q_num_el else ""
        num_match = re.search(r'\d+', q_num_text)
        q_num = int(num_match.group(0)) if num_match else (idx + 1)
        
        # Question text
        q_text_el = q_wrap.xpath(".//*[contains(@class, 'question-text')]//text()")
        q_text = " ".join([t.strip() for t in q_text_el if t.strip()]).strip()
        q_text = re.sub(r'^(Câu\s+\d+|Question\s+\d+|\d+)[\.\s]*', '', q_text).strip()
        
        # Options
        labels = q_wrap.xpath(".//label[contains(@class, 'form-check-label')]//text()")
        raw_options = [l.strip() for l in labels if l.strip()]
        
        cleaned_options = []
        for o_idx, opt in enumerate(raw_options):
            if o_idx >= 4:
                break
            letter = ['A', 'B', 'C', 'D'][o_idx]
            cleaned_opt = re.sub(r'^[A-D][\.\)\s]+', '', opt).strip()
            cleaned_options.append(f"{letter}) {cleaned_opt}")
            
        if not cleaned_options:
            continue
            
        # Correct Answer
        ans_el = q_wrap.xpath(".//*[contains(@class, 'text-success')]/text()")
        correct_ans_raw = ans_el[0].strip() if ans_el else ""
        match_ans = re.search(r"Đáp án đúng:\s*([A-D])", correct_ans_raw)
        correct_letter = match_ans.group(1) if match_ans else ""
        
        correct_option = ""
        for opt in cleaned_options:
            if opt.startswith(f"{correct_letter})"):
                correct_option = opt
                break
                
        # Explanation
        exp_wrap = item.xpath(".//*[contains(@class, 'question-explanation-wrapper')]")
        explanation_text = ""
        if exp_wrap:
            exp_text_el = exp_wrap[0].xpath(".//text()")
            explanation_lines = []
            for line in exp_text_el:
                cleaned = line.strip()
                if cleaned and "Giải thích chi tiết đáp án" not in cleaned:
                    explanation_lines.append(cleaned)
            explanation_text = "\n".join(explanation_lines)
            
        if explanation_text and not explanation_text.startswith("Giải thích:"):
            explanation_text = "Giải thích: " + explanation_text
            
        category = classify_category(explanation_text)
        
        all_scraped.append({
            "num": q_num,
            "question": q_text,
            "options": cleaned_options,
            "answer": correct_option,
            "explanation": explanation_text,
            "category": category,
            "source": test_name
        })
        
    # Apply filtering for Part 5
    max_num = max([q["num"] for q in all_scraped]) if all_scraped else 0
    print(f"[*] Max question number parsed: {max_num}")
    
    scraped_list = []
    if max_num <= 30:
        scraped_list = all_scraped
        print("[*] Retained all questions (Part 5 only test).")
    else:
        scraped_list = [q for q in all_scraped if 101 <= q["num"] <= 130]
        print(f"[+] Filtered full test: Retained {len(scraped_list)} Part 5 questions (numbered 101 to 130).")
        
    # 6. Merge with database
    existing_questions = []
    if os.path.exists(output_path):
        try:
            with open(output_path, "r", encoding="utf-8") as f:
                existing_questions = json.load(f)
            print(f"[*] Loaded {len(existing_questions)} existing questions from database.")
        except Exception as e:
            print(f"[!] Error reading database JSON: {e}")
            
    # Find max numeric ID and store existing question texts to prevent duplicates
    max_id_num = 0
    existing_texts = set()
    for q in existing_questions:
        q_id = q.get("id", "")
        if q_id.startswith("toeic-p5-"):
            try:
                num = int(q_id.replace("toeic-p5-", ""))
                if num > max_id_num:
                    max_id_num = num
            except ValueError:
                pass
        clean_text = re.sub(r'\s+', ' ', q.get("question", "").lower().strip())
        existing_texts.add(clean_text)
        
    new_added = 0
    for sq in scraped_list:
        clean_sq_text = re.sub(r'\s+', ' ', sq["question"].lower().strip())
        if clean_sq_text in existing_texts:
            continue
            
        max_id_num += 1
        sq_entry = {
            "id": f"toeic-p5-{max_id_num}",
            "question": sq["question"],
            "options": sq["options"],
            "answer": sq["answer"],
            "explanation": sq["explanation"],
            "category": sq["category"],
            "source": sq["source"]
        }
        existing_questions.append(sq_entry)
        new_added += 1
        existing_texts.add(clean_sq_text)
        
    print(f"[+] Merged database: added {new_added} new questions. Total questions now: {len(existing_questions)}")
    
    # Write back to file
    try:
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(existing_questions, f, indent=2, ensure_ascii=False)
        print(f"[+] Database written successfully to {output_path}")
        return True
    except Exception as e:
        print(f"[!] Error writing database: {e}")
        return False

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Study4 HEADLESS TOEIC Part 5 Crawler")
    parser.add_argument("--sessionid", required=True, help="sessionid cookie")
    parser.add_argument("--csrftoken", required=True, help="csrftoken cookie")
    parser.add_argument("--test_id", required=True, help="Study4 test ID or test URL")
    parser.add_argument("--test_name", required=False, default=None, help="Name of the test (optional, auto-extracted if empty)")
    parser.add_argument("--output", default="data/toeic_questions.json", help="Path to output JSON database")
    
    args = parser.parse_args()
    
    success = run_crawler(args.sessionid, args.csrftoken, args.test_id, args.test_name, args.output)
    if success:
        sys.exit(0)
    else:
        sys.exit(1)
