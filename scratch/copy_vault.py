import os
import shutil

def copy_vault():
    src_vault = "./English_Learning"
    dest_notes = "notes"
    
    if not os.path.exists(src_vault):
        print(f"[!] Source vault not found at: {os.path.abspath(src_vault)}")
        return
        
    folders = ["01_GRAMMAR", "02_VOCAB_&_PHRASAL_VERBS", "03_MISTAKE_LOG"]
    
    os.makedirs(dest_notes, exist_ok=True)
    print(f"[*] Created destination folder: {os.path.abspath(dest_notes)}")
    
    for folder in folders:
        src_dir = os.path.join(src_vault, folder)
        dest_dir = os.path.join(dest_notes, folder)
        
        if os.path.exists(src_dir):
            if os.path.exists(dest_dir):
                print(f"[*] Removing existing destination folder: {dest_dir}")
                shutil.rmtree(dest_dir)
            print(f"[*] Copying {src_dir} -> {dest_dir}")
            shutil.copytree(src_dir, dest_dir)
        else:
            print(f"[!] Warning: Folder {folder} not found in source vault.")
            
    print("[+] All vault folders copied to the web app successfully!")

if __name__ == "__main__":
    copy_vault()
