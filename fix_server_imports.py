import os

def fix_imports():
    file_path = r'c:\Users\saisr\Documents\GitHub\NextGen_Careers\backend\server.js'
    import_line = "const Course = require('./models/Course');\n"
    target_line = "const Certification = require('./models/Certification');"
    
    if not os.path.exists(file_path):
        print(f"Error: {file_path} not found")
        return

    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()

    if import_line.strip() in content:
        print("Import already exists.")
        return

    if target_line in content:
        new_content = content.replace(target_line, target_line + "\n" + import_line)
        with open(file_path, 'w', encoding='utf-8', newline='') as f:
            f.write(new_content)
        print("Successfully updated server.js")
    else:
        print("Error: Target line not found in server.js")

if __name__ == '__main__':
    fix_imports()
