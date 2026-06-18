import json
import os
import shutil

MAPPING = {
    # Direct English mappings
    "Comparison": "So sánh (Comparison)",
    "Prepositions": "Giới từ (Prepositions)",
    "Relative Pronouns": "Đại từ quan hệ (Relative Pronouns)",
    "Conjunctions": "Liên từ (Conjunctions)",
    "Verb Tenses": "Thì động từ (Verb Tenses)",
    "Passive Voice": "Thể bị động (Passive Voice)",
    "Subjunctive": "Thể giả định (Subjunctive)",
    "Gerund & Infinitive": "Danh động từ & Động từ nguyên mẫu (Gerund & Infinitive)",
    "Word Form (Noun)": "Từ loại: Danh từ (Word Form - Noun)",
    "Word Form (Adjective)": "Từ loại: Tính từ (Word Form - Adjective)",
    "Word Form (Adverb)": "Từ loại: Trạng từ (Word Form - Adverb)",
    "Word Form (Verb)": "Từ loại: Động từ (Word Form - Verb)",
    "TOEIC Vocabulary": "Từ vựng (Vocabulary)",
    "TOEIC Grammar": "Ngữ pháp khác (Other Grammar)",
    
    # Custom and sub-categories in the DB
    "Collocation": "Cụm từ cố định (Collocation)",
    "Comparison (Adverb)": "So sánh trạng từ (Comparison - Adverb)",
    "Conjunctions (Nguyên nhân)": "Liên từ chỉ nguyên nhân (Conjunctions - Cause)",
    "Conjunctions (Nhượng bộ)": "Liên từ chỉ sự nhượng bộ (Conjunctions - Concession)",
    "Conjunctions (Thời gian)": "Liên từ chỉ thời gian (Conjunctions - Time)",
    "Infinitive / Gerund": "Danh động từ & Động từ nguyên mẫu (Gerund & Infinitive)",
    "Inversion (Đảo ngữ)": "Đảo ngữ (Inversion)",
    "Parallel Structure": "Cấu trúc song hành (Parallel Structure)",
    "Participle": "Phân từ (Participle)",
    "Prepositions (Thương mại)": "Giới từ thương mại (Prepositions - Business)",
    "Prepositions (Thời gian)": "Giới từ chỉ thời gian (Prepositions - Time)",
    "Pronouns": "Đại từ (Pronouns)",
    "Pronouns (Reflexive)": "Đại từ phản thân (Reflexive Pronouns)",
    "Subjunctive (Bị động giả định)": "Thể giả định bị động (Passive Subjunctive)",
    "Subjunctive (Thể giả định)": "Thể giả định (Subjunctive)",
    "Verb Tense": "Thì động từ (Verb Tenses)",
    "Vocabulary": "Từ vựng (Vocabulary)",
    "Vocabulary & Collocation": "Từ vựng & Cụm từ (Vocabulary & Collocation)",
    "Vocabulary (Word Choice)": "Lựa chọn từ vựng (Vocabulary - Word Choice)",
    "Word Form (Participle)": "Từ loại: Phân từ (Word Form - Participle)"
}

def migrate():
    db_path = "data/toeic_questions.json"
    bak_path = "data/toeic_questions.json.migration_bak"
    
    if not os.path.exists(db_path):
        print("[!] Database not found. Nothing to migrate.")
        return
        
    print(f"[*] Backing up {db_path} to {bak_path}")
    shutil.copyfile(db_path, bak_path)
    
    with open(db_path, "r", encoding="utf-8") as f:
        questions = json.load(f)
        
    updated_count = 0
    skipped_count = 0
    
    for q in questions:
        cat = q.get("category")
        if cat in MAPPING:
            new_cat = MAPPING[cat]
            q["category"] = new_cat
            updated_count += 1
        else:
            skipped_count += 1
            
    print(f"[*] Done mapping. Updated {updated_count} questions. Skipped {skipped_count} questions.")
    
    with open(db_path, "w", encoding="utf-8") as f:
        json.dump(questions, f, indent=2, ensure_ascii=False)
        
    print("[+] Database migrated and saved successfully!")

if __name__ == "__main__":
    migrate()
