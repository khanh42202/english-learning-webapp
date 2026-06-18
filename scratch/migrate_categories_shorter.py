import json
import os
import shutil

SHORTER_MAPPING = {
    # Mappings from long bilingual names to concise ones
    "Đại từ quan hệ (Relative Pronouns)": "Đại từ quan hệ (Relative)",
    "Danh động từ & Động từ nguyên mẫu (Gerund & Infinitive)": "V-ing & To-V (Gerund & Inf)",
    "Từ loại: Danh từ (Word Form - Noun)": "Từ loại: Danh từ (Noun)",
    "Từ loại: Tính từ (Word Form - Adjective)": "Từ loại: Tính từ (Adj)",
    "Từ loại: Trạng từ (Word Form - Adverb)": "Từ loại: Trạng từ (Adv)",
    "Từ loại: Động từ (Word Form - Verb)": "Từ loại: Động từ (Verb)",
    "Cụm từ cố định (Collocation)": "Cụm từ (Collocation)",
    "So sánh trạng từ (Comparison - Adverb)": "So sánh trạng từ (Comparison)",
    "Liên từ chỉ nguyên nhân (Conjunctions - Cause)": "Liên từ: Nguyên nhân (Cause)",
    "Liên từ chỉ sự nhượng bộ (Conjunctions - Concession)": "Liên từ: Nhượng bộ (Concession)",
    "Liên từ chỉ thời gian (Conjunctions - Time)": "Liên từ: Thời gian (Time)",
    "Giới từ chỉ thời gian (Prepositions - Time)": "Giới từ: Thời gian (Time)",
    "Giới từ thương mại (Prepositions - Business)": "Giới từ: Thương mại (Business)",
    "Đại từ phản thân (Reflexive Pronouns)": "Đại từ phản thân (Reflexive)",
    "Thể giả định bị động (Passive Subjunctive)": "Giả định bị động (Passive Subj)",
    "Từ vựng & Cụm từ (Vocabulary & Collocation)": "Từ vựng & Cụm từ (Vocab & Colloc)",
    "Lựa chọn từ vựng (Vocabulary - Word Choice)": "Lựa chọn từ (Vocab Choice)",
    "Từ loại: Phân từ (Word Form - Participle)": "Từ loại: Phân từ (Participle)",
    "Inversion (Đảo ngữ)": "Đảo ngữ (Inversion)",
    "Infinitive / Gerund": "V-ing & To-V (Gerund & Inf)",
    "Verb Tense": "Thì động từ (Verb Tenses)"
}

def migrate():
    db_path = "data/toeic_questions.json"
    bak_path = "data/toeic_questions.json.migration_bak"
    
    if not os.path.exists(db_path):
        print("[!] Database not found.")
        return
        
    shutil.copyfile(db_path, bak_path)
    
    with open(db_path, "r", encoding="utf-8") as f:
        questions = json.load(f)
        
    updated = 0
    for q in questions:
        cat = q.get("category")
        if cat in SHORTER_MAPPING:
            q["category"] = SHORTER_MAPPING[cat]
            updated += 1
            
    print(f"[*] Updated {updated} questions to shorter bilingual category names.")
    
    with open(db_path, "w", encoding="utf-8") as f:
        json.dump(questions, f, indent=2, ensure_ascii=False)
        
    print("[+] Database migrated successfully!")

if __name__ == "__main__":
    migrate()
